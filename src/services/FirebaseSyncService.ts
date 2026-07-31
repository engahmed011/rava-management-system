import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, deleteDoc, getDoc, Firestore } from 'firebase/firestore';
import { SyncJob, SyncEntityType, SyncStatusReport } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

const STORAGE_KEY_SYNC_JOBS = 'rava_sync_jobs_v1';
const STORAGE_KEY_SYNC_STATS = 'rava_sync_stats_v1';

export class FirebaseSyncService {
  private static app: FirebaseApp | null = null;
  private static db: Firestore | null = null;
  private static isInitialized = false;
  private static isSyncing = false;
  private static syncIntervalTimer: any = null;

  private static stats = {
    completedJobsCount: 0,
    failedJobsCount: 0,
    conflictsResolvedCount: 0,
    lastSyncTimestamp: null as number | null,
    lastError: null as string | null,
  };

  /**
   * Initializes Firebase app & Firestore database if online
   */
  public static init(): void {
    if (this.isInitialized) return;

    try {
      if (!getApps().length) {
        this.app = initializeApp({
          apiKey: firebaseConfig.apiKey,
          authDomain: firebaseConfig.authDomain,
          projectId: firebaseConfig.projectId,
          storageBucket: firebaseConfig.storageBucket,
          messagingSenderId: firebaseConfig.messagingSenderId,
          appId: firebaseConfig.appId,
        });
      } else {
        this.app = getApp();
      }

      const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
      this.db = getFirestore(this.app, dbId);
      this.isInitialized = true;

      // Restore stored stats
      this.loadStoredStats();

      // Setup window connectivity listeners
      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
          console.log('[FirebaseSyncService] Network status: ONLINE. Triggering automatic sync.');
          this.processSyncQueue();
        });
        window.addEventListener('offline', () => {
          console.log('[FirebaseSyncService] Network status: OFFLINE. Sync jobs will queue locally.');
        });
      }

      // Start periodic background sync worker (every 12 seconds)
      if (!this.syncIntervalTimer) {
        this.syncIntervalTimer = setInterval(() => {
          if (navigator.onLine) {
            this.processSyncQueue();
          }
        }, 12000);
      }

      // Initial immediate background check
      if (navigator.onLine) {
        setTimeout(() => this.processSyncQueue(), 1000);
      }
    } catch (err: any) {
      console.warn('[FirebaseSyncService] Firebase init deferred or failed:', err);
      this.stats.lastError = err?.message || 'Firebase init error';
    }
  }

  /**
   * Enqueues a new local change SyncJob.
   * Runs 100% in background, never blocking the calling method.
   */
  public static enqueueSyncJob(
    entity: SyncEntityType,
    action: 'UPSERT' | 'DELETE',
    entityId?: string,
    payload?: any
  ): SyncJob {
    const newJob: SyncJob = {
      id: 'sync_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      entity,
      action,
      entityId,
      payload: payload !== undefined ? JSON.parse(JSON.stringify(payload)) : null,
      timestamp: Date.now(),
      status: 'PENDING',
      retryCount: 0,
    };

    const currentJobs = this.getStoredJobs();
    
    // Deduplicate / overwrite older pending job for the exact same entity & entityId if present
    const filteredJobs = currentJobs.filter((j) => {
      if (j.status === 'PENDING' && j.entity === entity && j.entityId === entityId) {
        return false; // replace with newest local mutation
      }
      return true;
    });

    filteredJobs.push(newJob);
    this.saveStoredJobs(filteredJobs);

    // If online, kick off non-blocking sync worker
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      Promise.resolve().then(() => this.processSyncQueue());
    }

    return newJob;
  }

  /**
   * Core worker that processes all pending Sync Jobs in order
   */
  public static async processSyncQueue(): Promise<void> {
    if (this.isSyncing) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    this.init();

    if (!this.db) {
      console.warn('[FirebaseSyncService] Firestore DB not available for sync');
      return;
    }

    this.isSyncing = true;
    let jobs = this.getStoredJobs();
    const pendingJobs = jobs.filter((j) => j.status === 'PENDING' || j.status === 'FAILED');

    if (pendingJobs.length === 0) {
      this.isSyncing = false;
      return;
    }

    console.log(`[FirebaseSyncService] Processing ${pendingJobs.length} sync jobs...`);

    for (const job of pendingJobs) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) break;

      try {
        job.status = 'SYNCING';
        this.updateSingleJobInStorage(job);

        const collectionName = job.entity; // e.g. 'branches', 'games', etc.
        const docId = job.entityId || 'default';
        const docRef = doc(this.db, collectionName, docId);

        if (job.action === 'DELETE') {
          await deleteDoc(docRef);
          job.status = 'COMPLETED';
          this.stats.completedJobsCount++;
        } else {
          // Conflict Detection: check existing remote document timestamp
          const remoteSnap = await getDoc(docRef);
          let hasConflict = false;

          if (remoteSnap.exists()) {
            const remoteData = remoteSnap.data();
            const remoteUpdatedAt = remoteData?.updatedAt || remoteData?._updatedAt;

            if (remoteUpdatedAt && typeof remoteUpdatedAt === 'number' && remoteUpdatedAt > job.timestamp) {
              // Remote document is strictly newer than local job timestamp -> CONFLICT DETECTED
              hasConflict = true;
            }
          }

          if (hasConflict) {
            console.warn(
              `[FirebaseSyncService] Conflict detected for ${job.entity}/${job.entityId}! Remote data is newer. Preserving remote data.`
            );
            job.status = 'CONFLICT_RESOLVED';
            job.error = 'Remote data is newer than local change timestamp. Kept remote.';
            this.stats.conflictsResolvedCount++;
          } else {
            // Local data is newer or remote doesn't exist -> UPSERT
            const dataToUpload = {
              ...(typeof job.payload === 'object' && job.payload !== null ? job.payload : { data: job.payload }),
              updatedAt: job.timestamp,
              _syncedAt: Date.now(),
            };

            await setDoc(docRef, dataToUpload, { merge: true });
            job.status = 'COMPLETED';
            this.stats.completedJobsCount++;
          }
        }

        this.stats.lastSyncTimestamp = Date.now();
        this.stats.lastError = null;
      } catch (err: any) {
        console.warn(`[FirebaseSyncService] Job ${job.id} failed:`, err);
        job.status = 'FAILED';
        job.retryCount = (job.retryCount || 0) + 1;
        job.error = err?.message || 'Sync failed';
        this.stats.failedJobsCount++;
        this.stats.lastError = err?.message || 'Sync error';
      }

      this.updateSingleJobInStorage(job);
    }

    this.saveStoredStats();
    this.isSyncing = false;
  }

  /**
   * Generates a comprehensive Synchronization Report
   */
  public static getSyncReport(): SyncStatusReport & { queue: SyncJob[] } {
    const jobs = this.getStoredJobs();
    const pending = jobs.filter((j) => j.status === 'PENDING' || j.status === 'FAILED');

    return {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      firebaseInitialized: this.isInitialized && !!this.db,
      pendingJobsCount: pending.length,
      completedJobsCount: this.stats.completedJobsCount,
      failedJobsCount: this.stats.failedJobsCount,
      conflictsResolvedCount: this.stats.conflictsResolvedCount,
      lastSyncTimestamp: this.stats.lastSyncTimestamp,
      lastError: this.stats.lastError,
      queue: jobs,
    };
  }

  /**
   * Manually triggers immediate queue flush
   */
  public static async triggerManualSync(): Promise<SyncStatusReport & { queue: SyncJob[] }> {
    await this.processSyncQueue();
    return this.getSyncReport();
  }

  /**
   * Clears completed and resolved jobs from storage
   */
  public static clearCompletedJobs(): void {
    const jobs = this.getStoredJobs();
    const activeOnly = jobs.filter((j) => j.status === 'PENDING' || j.status === 'FAILED');
    this.saveStoredJobs(activeOnly);
  }

  /**
   * Helper: Read jobs array from Local Storage
   */
  public static getStoredJobs(): SyncJob[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SYNC_JOBS);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error('[FirebaseSyncService] Error parsing sync jobs:', e);
    }
    return [];
  }

  /**
   * Helper: Write jobs array to Local Storage
   */
  private static saveStoredJobs(jobs: SyncJob[]): void {
    try {
      localStorage.setItem(STORAGE_KEY_SYNC_JOBS, JSON.stringify(jobs));
    } catch (e) {
      console.error('[FirebaseSyncService] Error saving sync jobs:', e);
    }
  }

  private static updateSingleJobInStorage(job: SyncJob): void {
    const jobs = this.getStoredJobs();
    const idx = jobs.findIndex((j) => j.id === job.id);
    if (idx !== -1) {
      jobs[idx] = job;
      this.saveStoredJobs(jobs);
    }
  }

  private static loadStoredStats(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SYNC_STATS);
      if (raw) {
        this.stats = { ...this.stats, ...JSON.parse(raw) };
      }
    } catch (e) {
      console.warn('Failed to load sync stats:', e);
    }
  }

  private static saveStoredStats(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SYNC_STATS, JSON.stringify(this.stats));
    } catch (e) {
      console.warn('Failed to save sync stats:', e);
    }
  }
}
