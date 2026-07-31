import { FirebaseService } from './FirebaseService';
import { ConnectivityMonitor } from './ConnectivityMonitor';
import { OfflineQueueManager } from './OfflineQueueManager';
import { SyncStatusReport } from '../types';

export class SyncManager {
  private static instance: SyncManager | null = null;
  private isProcessing = false;
  private writeToFirestoreEnabled = false; // Strictly FALSE per pre-migration requirements (DO NOT WRITE ANY DATA TO FIRESTORE YET)

  private constructor() {
    this.initListeners();
  }

  public static getInstance(): SyncManager {
    if (!SyncManager.instance) {
      SyncManager.instance = new SyncManager();
    }
    return SyncManager.instance;
  }

  private initListeners(): void {
    ConnectivityMonitor.getInstance().subscribe((isOnline) => {
      if (isOnline && this.writeToFirestoreEnabled) {
        this.processQueue();
      }
    });
  }

  public enableFirestoreWrites(enable: boolean): void {
    this.writeToFirestoreEnabled = enable;
    console.log(`[SyncManager] Firestore write execution set to: ${enable}`);
  }

  public async processQueue(): Promise<void> {
    if (this.isProcessing) return;
    if (!ConnectivityMonitor.getInstance().isOnline()) return;

    // Do NOT write any data to Firestore yet per specification requirements
    if (!this.writeToFirestoreEnabled) {
      console.log('[SyncManager] Queue process skipped (Firestore write mode disabled for pre-migration phase).');
      return;
    }

    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      await firebase.init();
    }

    this.isProcessing = true;
    const queueManager = OfflineQueueManager.getInstance();
    const pendingJobs = queueManager.getPendingJobs();

    console.log(`[SyncManager] Sync Architecture Ready. Pending jobs in queue: ${pendingJobs.length}`);

    this.isProcessing = false;
  }

  public getStatusReport(): SyncStatusReport {
    const queue = OfflineQueueManager.getInstance().getQueue();
    const pending = queue.filter((j) => j.status === 'PENDING' || j.status === 'FAILED');
    const completed = queue.filter((j) => j.status === 'COMPLETED');
    const failed = queue.filter((j) => j.status === 'FAILED');

    return {
      isOnline: ConnectivityMonitor.getInstance().isOnline(),
      firebaseInitialized: FirebaseService.getInstance().isReady(),
      pendingJobsCount: pending.length,
      completedJobsCount: completed.length,
      failedJobsCount: failed.length,
      conflictsResolvedCount: 0,
      lastSyncTimestamp: Date.now(),
      lastError: null,
    };
  }
}
