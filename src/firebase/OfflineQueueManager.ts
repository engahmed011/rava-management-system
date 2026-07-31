import { SyncJob, SyncEntityType } from '../types';

const QUEUE_STORAGE_KEY = 'rava_offline_sync_queue_v1';

export class OfflineQueueManager {
  private static instance: OfflineQueueManager | null = null;

  private constructor() {}

  public static getInstance(): OfflineQueueManager {
    if (!OfflineQueueManager.instance) {
      OfflineQueueManager.instance = new OfflineQueueManager();
    }
    return OfflineQueueManager.instance;
  }

  public getQueue(): SyncJob[] {
    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error('[OfflineQueueManager] Failed to load queue:', e);
    }
    return [];
  }

  public saveQueue(queue: SyncJob[]): void {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.error('[OfflineQueueManager] Failed to save queue:', e);
    }
  }

  public enqueue(
    entity: SyncEntityType,
    action: 'UPSERT' | 'DELETE',
    entityId?: string,
    payload?: any
  ): SyncJob {
    const newJob: SyncJob = {
      id: 'job_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      entity,
      action,
      entityId,
      payload: payload !== undefined ? JSON.parse(JSON.stringify(payload)) : null,
      timestamp: Date.now(),
      status: 'PENDING',
      retryCount: 0,
    };

    const current = this.getQueue();
    // Overwrite duplicate pending mutations for same entity & entityId
    const filtered = current.filter(
      (j) => !(j.status === 'PENDING' && j.entity === entity && j.entityId === entityId)
    );

    filtered.push(newJob);
    this.saveQueue(filtered);
    console.log(`[OfflineQueueManager] Enqueued sync job for ${entity}:${entityId || 'all'}`);
    return newJob;
  }

  public updateJob(job: SyncJob): void {
    const queue = this.getQueue();
    const idx = queue.findIndex((j) => j.id === job.id);
    if (idx !== -1) {
      queue[idx] = job;
      this.saveQueue(queue);
    }
  }

  public getPendingJobs(): SyncJob[] {
    return this.getQueue().filter((j) => j.status === 'PENDING' || j.status === 'FAILED');
  }

  public clearCompleted(): void {
    const queue = this.getQueue();
    const remaining = queue.filter((j) => j.status === 'PENDING' || j.status === 'FAILED');
    this.saveQueue(remaining);
  }
}
