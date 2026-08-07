import { ICaptainRepository } from './interfaces';
import { CaptainUser } from '../../types';
import { CaptainService } from '../../services/CaptainService';

export class CaptainRepository implements ICaptainRepository {
  async getCaptains(): Promise<CaptainUser[]> {
    return CaptainService.getCaptains();
  }

  async saveCaptains(captains: CaptainUser[]): Promise<void> {
    await CaptainService.saveCaptains(captains);
  }

  async addCaptain(captain: CaptainUser): Promise<void> {
    await CaptainService.saveCaptain(captain);
  }

  async deleteCaptain(id: string): Promise<void> {
    await CaptainService.deleteCaptain(id);
  }
}
