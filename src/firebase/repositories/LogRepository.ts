import { ILogRepository } from './interfaces';
import { ActivityLog } from '../../types';
import { LogService } from '../../services/LogService';

export class LogRepository implements ILogRepository {
  async getLogs(): Promise<ActivityLog[]> {
    return LogService.getLogs();
  }

  async addLog(log: ActivityLog): Promise<void> {
    LogService.createLog(log);
  }

  async deleteLog(id: string): Promise<void> {
    await LogService.deleteLog(id);
  }

  async clearAllLogs(): Promise<void> {
    await LogService.clearLogs();
  }
}
