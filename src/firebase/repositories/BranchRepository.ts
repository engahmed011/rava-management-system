import { IBranchRepository } from './interfaces';
import { BranchInfo } from '../../types';
import { RavaStore } from '../../lib/store';
import { BranchSyncManager } from '../BranchSyncManager';

export class BranchRepository implements IBranchRepository {
  async getAll(): Promise<BranchInfo[]> {
    return RavaStore.getBranches();
  }

  async getById(id: string): Promise<BranchInfo | null> {
    const branches = RavaStore.getBranches();
    return branches.find((b) => b.id === id) || null;
  }

  async save(branch: BranchInfo): Promise<void> {
    const branches = RavaStore.getBranches();
    const idx = branches.findIndex((b) => b.id === branch.id);
    if (idx !== -1) {
      RavaStore.updateBranch(branch);
      await BranchSyncManager.getInstance().syncEditBranch(branch);
    } else {
      RavaStore.addBranch(branch);
      await BranchSyncManager.getInstance().syncAddBranch(branch);
    }
  }

  async saveAll(branches: BranchInfo[]): Promise<void> {
    RavaStore.saveBranches(branches);
    for (const b of branches) {
      await BranchSyncManager.getInstance().syncEditBranch(b);
    }
  }

  async delete(id: string): Promise<void> {
    RavaStore.deleteBranch(id);
    await BranchSyncManager.getInstance().syncDeleteBranch(id);
  }
}
