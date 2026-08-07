import { IBranchRepository } from './interfaces';
import { BranchInfo } from '../../types';
import { BranchService } from '../../services/BranchService';

export class BranchRepository implements IBranchRepository {
  async getAll(): Promise<BranchInfo[]> {
    return BranchService.getBranches();
  }

  async getById(id: string): Promise<BranchInfo | null> {
    const branches = await BranchService.getBranches();
    return branches.find((b) => b.id === id) || null;
  }

  async save(branch: BranchInfo): Promise<void> {
    await BranchService.saveBranch(branch);
  }

  async saveAll(branches: BranchInfo[]): Promise<void> {
    await BranchService.saveBranches(branches);
  }

  async delete(id: string): Promise<void> {
    await BranchService.deleteBranch(id);
  }
}
