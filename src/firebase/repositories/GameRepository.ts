import { IGameRepository } from './interfaces';
import { GameDevice } from '../../types';
import { RavaStore } from '../../lib/store';
import { OfflineQueueManager } from '../OfflineQueueManager';

export class GameRepository implements IGameRepository {
  async getGamesForBranch(branchId: string): Promise<GameDevice[]> {
    return RavaStore.getGamesForBranch(branchId);
  }

  async saveGamesForBranch(branchId: string, games: GameDevice[]): Promise<void> {
    RavaStore.saveGamesForBranch(branchId, games);
    OfflineQueueManager.getInstance().enqueue('games', 'UPSERT', branchId, { branchId, devices: games });
  }

  async deleteBranchGames(branchId: string): Promise<void> {
    OfflineQueueManager.getInstance().enqueue('games', 'DELETE', branchId);
  }
}
