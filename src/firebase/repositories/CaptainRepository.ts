import { ICaptainRepository } from './interfaces';
import { CaptainUser } from '../../types';
import { RavaStore } from '../../lib/store';
import { OfflineQueueManager } from '../OfflineQueueManager';

export class CaptainRepository implements ICaptainRepository {
  async getCaptains(): Promise<CaptainUser[]> {
    return RavaStore.getCaptains();
  }

  async saveCaptains(captains: CaptainUser[]): Promise<void> {
    RavaStore.saveCaptains(captains);
    OfflineQueueManager.getInstance().enqueue('captains', 'UPSERT', 'all', captains);
  }

  async addCaptain(captain: CaptainUser): Promise<void> {
    RavaStore.addCaptain(captain);
    OfflineQueueManager.getInstance().enqueue('captains', 'UPSERT', captain.id, captain);
  }

  async deleteCaptain(id: string): Promise<void> {
    RavaStore.deleteCaptain(id);
    OfflineQueueManager.getInstance().enqueue('captains', 'DELETE', id);
  }
}
