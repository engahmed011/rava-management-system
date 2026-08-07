import { IGameRepository } from './interfaces';
import { GameDevice } from '../../types';
import { GameService } from '../../services/GameService';

export class GameRepository implements IGameRepository {
  async getGamesForBranch(branchId: string): Promise<GameDevice[]> {
    return GameService.getGamesForBranch(branchId);
  }

  async saveGamesForBranch(branchId: string, games: GameDevice[]): Promise<void> {
    await GameService.saveGamesForBranch(branchId, games);
  }

  async deleteBranchGames(branchId: string): Promise<void> {
    await GameService.deleteGamesForBranch(branchId);
  }
}
