import { IReportRepository } from './interfaces';
import { ShiftArchive } from '../../types';
import { RavaStore } from '../../lib/store';

export class ReportRepository implements IReportRepository {
  async getShiftArchives(): Promise<ShiftArchive[]> {
    return RavaStore.getShiftArchives();
  }

  async addShiftArchive(archive: ShiftArchive): Promise<void> {
    RavaStore.addShiftArchive(archive);
  }
}
