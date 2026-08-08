import {
  doc,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from './FirebaseService';
import { ConnectivityMonitor } from './ConnectivityMonitor';
import { OfflineQueueManager } from './OfflineQueueManager';
import { BranchInfo } from '../types';
import { RavaStore } from '../lib/store';

export type BranchChangeListener = (branches: BranchInfo[]) => void;

export class BranchSyncManager {
  private static instance: BranchSyncManager | null = null;
  private unsubscribeSnapshot: (() => void) | null = null;
  private listeners: Set<BranchChangeListener> = new Set();
  private isSyncingQueue = false;

  private constructor() {}

  public static getInstance(): BranchSyncManager {
    if (!BranchSyncManager.instance) {
      BranchSyncManager.instance = new BranchSyncManager();
    }
    return BranchSyncManager.instance;
  }

  public subscribe(listener: BranchChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(branches: BranchInfo[]): void {
    this.listeners.forEach((l) => {
      try {
        l(branches);
      } catch (e) {
        console.error('[BranchSyncManager] Listener error:', e);
      }
    });
  }

  /**
   * Main initialization method for Branch Phase 3 Migration & Synchronization
   */
  public async init(): Promise<void> {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      await firebase.init();
    }

    const db = firebase.getDb();
    if (!db) {
      console.warn('[BranchSync] Firestore DB unavailable. Offline Local Storage active.');
      return;
    }

    console.log('[BranchSync] Initializing RAVA Firebase Phase 3 (Branches Only)...');

    try {
      // 1. First Start Initial Migration / Conflict Check
      await this.syncInitialBranches();

      // 2. Setup Realtime Listener on 'branches' collection
      this.startRealtimeListener();

      // 3. Monitor Connectivity for auto flushing offline queue
      ConnectivityMonitor.getInstance().subscribe((isOnline) => {
        if (isOnline) {
          console.log('[BranchSync] Connection active. Flushing offline queue...');
          this.flushOfflineQueue();
        }
      });
    } catch (err) {
      console.error('[BranchSync] Initialization error:', err);
    }
  }

  /**
   * Initial sync & conflict resolution for branches
   */
  private async syncInitialBranches(): Promise<void> {
    const firebase = FirebaseService.getInstance();
    const db = firebase.getDb();
    if (!db) return;

    try {
      const colRef = collection(db, 'branches');
      const snapshot = await getDocs(colRef);
      const localBranches = RavaStore.getBranches();

      if (snapshot.empty) {
        console.log('[BranchSync] Firestore branches collection is empty. Performing initial migration from Local Storage...');
        const updatedLocals: BranchInfo[] = [];

        for (const localB of localBranches) {
          const enrichedBranch: BranchInfo = {
            ...localB,
            createdAt: localB.createdAt || new Date().toISOString(),
            updatedAt: localB.updatedAt || Date.now(),
            updatedBy: localB.updatedBy || 'system_init',
            deviceId: localB.deviceId || 'browser_client',
            version: localB.version || 1,
          };

          await setDoc(doc(db, 'branches', localB.id), enrichedBranch, { merge: true });
          updatedLocals.push(enrichedBranch);
        }

        this.saveLocalBranchesSilently(updatedLocals);
        console.log(`[BranchSync] Initial Migration Complete: Uploaded ${updatedLocals.length} local branches to Firestore.`);
      } else {
        console.log(`[BranchSync] Firestore contains ${snapshot.docs.length} branch document(s). Comparing data...`);
        const remoteMap = new Map<string, BranchInfo>();
        snapshot.docs.forEach((d) => {
          remoteMap.set(d.id, d.data() as BranchInfo);
        });

        const localMap = new Map<string, BranchInfo>();
        localBranches.forEach((b) => localMap.set(b.id, b));

        const mergedMap = new Map<string, BranchInfo>();

        // Process remote branches
        for (const [id, remoteB] of remoteMap.entries()) {
          const localB = localMap.get(id);
          if (!localB) {
            console.log(`[BranchSync] Syncing new branch from remote to local: "${remoteB.name}" (${id})`);
            mergedMap.set(id, remoteB);
          } else {
            // Compare timestamps
            const remoteTime = typeof remoteB.updatedAt === 'number' ? remoteB.updatedAt : 0;
            const localTime = typeof localB.updatedAt === 'number' ? localB.updatedAt : 0;

            if (remoteTime > localTime) {
              console.log(
                `[BranchSync Conflict] Branch "${remoteB.name}" (${id}): Remote (updatedAt: ${remoteTime}) > Local (updatedAt: ${localTime}). Winning: REMOTE`
              );
              mergedMap.set(id, remoteB);
            } else if (localTime > remoteTime) {
              console.log(
                `[BranchSync Conflict] Branch "${localB.name}" (${id}): Local (updatedAt: ${localTime}) > Remote (updatedAt: ${remoteTime}). Winning: LOCAL`
              );
              mergedMap.set(id, localB);
              await setDoc(doc(db, 'branches', id), localB, { merge: true });
            } else {
              mergedMap.set(id, { ...localB, ...remoteB });
            }
          }
        }

        // Process local branches missing in remote
        for (const [id, localB] of localMap.entries()) {
          if (!mergedMap.has(id)) {
            console.log(`[BranchSync] Uploading local branch "${localB.name}" (${id}) to Firestore...`);
            const enriched: BranchInfo = {
              ...localB,
              createdAt: localB.createdAt || new Date().toISOString(),
              updatedAt: localB.updatedAt || Date.now(),
              updatedBy: localB.updatedBy || 'system',
              deviceId: localB.deviceId || 'browser_client',
              version: localB.version || 1,
            };
            mergedMap.set(id, enriched);
            await setDoc(doc(db, 'branches', id), enriched, { merge: true });
          }
        }

        const finalBranches = Array.from(mergedMap.values());
        this.saveLocalBranchesSilently(finalBranches);
        console.log(`[BranchSync] Data migration & conflict resolution complete. Active branches count: ${finalBranches.length}`);
      }
    } catch (e) {
      console.warn('[BranchSync] Failed initial branch sync:', e);
    }
  }

  /**
   * Realtime Firestore listener for 'branches'
   */
  private startRealtimeListener(): void {
    const firebase = FirebaseService.getInstance();
    const db = firebase.getDb();
    if (!db) return;

    if (this.unsubscribeSnapshot) {
      this.unsubscribeSnapshot();
    }

    const colRef = collection(db, 'branches');
    this.unsubscribeSnapshot = onSnapshot(
      colRef,
      (snapshot) => {
        if (snapshot.metadata.hasPendingWrites) {
          // Skip local uncommitted writes echo
          return;
        }

        const remoteBranches: BranchInfo[] = snapshot.docs.map((d) => d.data() as BranchInfo);
        if (!remoteBranches || remoteBranches.length === 0) return;

        const currentLocals = RavaStore.getBranches() || [];
        let shouldUpdate = false;

        if (remoteBranches.length !== currentLocals.length) {
          shouldUpdate = true;
        } else {
          for (const rBranch of remoteBranches) {
            const lBranch = currentLocals.find((b) => b.id === rBranch.id);
            if (
              !lBranch ||
              lBranch.updatedAt !== rBranch.updatedAt ||
              lBranch.name !== rBranch.name ||
              lBranch.price !== rBranch.price ||
              lBranch.standardMinutes !== rBranch.standardMinutes
            ) {
              shouldUpdate = true;
              break;
            }
          }
        }

        if (shouldUpdate) {
          console.log('[BranchSync Realtime] Realtime Firestore update received for branches. Refreshing Local Storage & UI...');
          this.saveLocalBranchesSilently(remoteBranches);
          this.notifyListeners(remoteBranches);
        }
      },
      (error) => {
        console.warn('[BranchSync Realtime] Snapshot listener notice:', error);
      }
    );
  }

  /**
   * Helper: save to Local Storage without triggering recursive sync
   */
  private saveLocalBranchesSilently(branches: BranchInfo[]): void {
    try {
      localStorage.setItem('RAVA_BRANCHES', JSON.stringify(branches));
      localStorage.setItem('rava_branches', JSON.stringify(branches));
    } catch (e) {
      console.error('[BranchSync] Failed to save local branches silently:', e);
    }
  }

  /**
   * Called when a branch is added locally
   */
  public async syncAddBranch(branch: BranchInfo, user?: string): Promise<void> {
    const enriched: BranchInfo = {
      ...branch,
      createdAt: branch.createdAt || new Date().toISOString(),
      updatedAt: Date.now(),
      updatedBy: user || 'admin',
      deviceId: 'browser_client',
      version: 1,
    };

    if (ConnectivityMonitor.getInstance().isOnline()) {
      try {
        const db = FirebaseService.getInstance().getDb();
        if (db) {
          await setDoc(doc(db, 'branches', enriched.id), enriched, { merge: true });
          console.log(`[BranchSync] Branch ADD synced to Firestore: "${enriched.name}" (${enriched.id})`);
          return;
        }
      } catch (e) {
        console.warn('[BranchSync] Direct Firestore write failed for ADD. Enqueueing offline job.', e);
      }
    }

    // Queue for offline upload
    OfflineQueueManager.getInstance().enqueue('branches', 'UPSERT', enriched.id, enriched);
  }

  /**
   * Called when a branch is edited locally
   */
  public async syncEditBranch(branch: BranchInfo, user?: string): Promise<void> {
    const enriched: BranchInfo = {
      ...branch,
      updatedAt: Date.now(),
      updatedBy: user || 'admin',
      deviceId: 'browser_client',
      version: (branch.version || 1) + 1,
    };

    if (ConnectivityMonitor.getInstance().isOnline()) {
      try {
        const db = FirebaseService.getInstance().getDb();
        if (db) {
          await setDoc(doc(db, 'branches', enriched.id), enriched, { merge: true });
          console.log(`[BranchSync] Branch EDIT synced to Firestore: "${enriched.name}" (${enriched.id})`);
          return;
        }
      } catch (e) {
        console.warn('[BranchSync] Direct Firestore write failed for EDIT. Enqueueing offline job.', e);
      }
    }

    // Queue for offline upload
    OfflineQueueManager.getInstance().enqueue('branches', 'UPSERT', enriched.id, enriched);
  }

  /**
   * Called when a branch is deleted locally
   */
  public async syncDeleteBranch(branchId: string): Promise<void> {
    if (ConnectivityMonitor.getInstance().isOnline()) {
      try {
        const db = FirebaseService.getInstance().getDb();
        if (db) {
          await deleteDoc(doc(db, 'branches', branchId));
          console.log(`[BranchSync] Branch DELETE synced to Firestore: branchId="${branchId}"`);
          return;
        }
      } catch (e) {
        console.warn('[BranchSync] Direct Firestore delete failed. Enqueueing offline job.', e);
      }
    }

    // Queue for offline deletion
    OfflineQueueManager.getInstance().enqueue('branches', 'DELETE', branchId);
  }

  /**
   * Flush offline queue when network becomes available
   */
  public async flushOfflineQueue(): Promise<void> {
    if (this.isSyncingQueue) return;
    const queueManager = OfflineQueueManager.getInstance();
    const pending = queueManager.getPendingJobs().filter((j) => j.entity === 'branches');
    if (pending.length === 0) return;

    this.isSyncingQueue = true;
    console.log(`[BranchSync] Flushing ${pending.length} pending offline branch operations...`);
    const db = FirebaseService.getInstance().getDb();
    if (!db) {
      this.isSyncingQueue = false;
      return;
    }

    for (const job of pending) {
      try {
        if (job.action === 'DELETE') {
          if (job.entityId) {
            await deleteDoc(doc(db, 'branches', job.entityId));
          }
        } else {
          if (job.payload && job.payload.id) {
            await setDoc(doc(db, 'branches', job.payload.id), job.payload, { merge: true });
          }
        }
        job.status = 'COMPLETED';
        queueManager.updateJob(job);
      } catch (e: any) {
        console.error(`[BranchSync] Failed to process queued job ${job.id}:`, e);
        job.status = 'FAILED';
        job.error = e?.message || 'Flush error';
        queueManager.updateJob(job);
      }
    }
    queueManager.clearCompleted();
    this.isSyncingQueue = false;
  }
}
