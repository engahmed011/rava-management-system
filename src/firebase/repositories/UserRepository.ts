import { IUserRepository } from './interfaces';
import { AdminUser } from '../../types';
import { UserService } from '../../services/UserService';

export class UserRepository implements IUserRepository {
  async getAdmins(): Promise<AdminUser[]> {
    return UserService.getAdmins();
  }

  async saveAdmins(admins: AdminUser[]): Promise<void> {
    await UserService.saveAdmins(admins);
  }

  async addAdmin(admin: AdminUser): Promise<void> {
    await UserService.saveAdmin(admin);
  }

  async deleteAdmin(id: string): Promise<void> {
    await UserService.deleteAdmin(id);
  }
}
