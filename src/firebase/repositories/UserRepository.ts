import { IUserRepository } from './interfaces';
import { AdminUser } from '../../types';
import { RavaStore } from '../../lib/store';
import { OfflineQueueManager } from '../OfflineQueueManager';

export class UserRepository implements IUserRepository {
  async getAdmins(): Promise<AdminUser[]> {
    return RavaStore.getAdmins();
  }

  async saveAdmins(admins: AdminUser[]): Promise<void> {
    RavaStore.saveAdmins(admins);
    OfflineQueueManager.getInstance().enqueue('admins', 'UPSERT', 'all', admins);
  }

  async addAdmin(admin: AdminUser): Promise<void> {
    RavaStore.addAdmin(admin);
    OfflineQueueManager.getInstance().enqueue('admins', 'UPSERT', admin.id, admin);
  }

  async deleteAdmin(id: string): Promise<void> {
    RavaStore.deleteAdmin(id);
    OfflineQueueManager.getInstance().enqueue('admins', 'DELETE', id);
  }
}
