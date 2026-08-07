import { IReportRepository } from './interfaces';
import { ShiftArchive } from '../../types';
import { ReportService } from '../../services/ReportService';

export class ReportRepository implements IReportRepository {
  async getShiftArchives(branchId?: string): Promise<ShiftArchive[]> {
    return ReportService.getShiftArchives(branchId);
  }

  async addShiftArchive(archive: ShiftArchive): Promise<void> {
    await ReportService.addShiftArchive(archive);
  }
}
