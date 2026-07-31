import { ActivityLog } from '../types';
import { TelegramService } from './TelegramService';
import { FirebaseSyncService } from './FirebaseSyncService';

export const RAVA_LOGS_STORAGE_KEY = 'RAVA_LOGS';

export interface CreateLogInput {
  id?: string;
  timestamp?: string;
  action: string;
  branchId?: string;
  branchName?: string;
  userId?: string;
  userName?: string;
  role?: string;
  deviceId?: string;
  deviceName?: string;
  details?: string;
  notes?: string;
  oldValue?: string;
  newValue?: string;
}

export class LogService {
  /**
   * Retrieves all logs from local storage key RAVA_LOGS
   */
  static getLogs(): ActivityLog[] {
    try {
      const raw = localStorage.getItem(RAVA_LOGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('[LogService] Failed to read logs from localStorage:', e);
    }
    return [];
  }

  /**
   * Creates a new activity log entry and persists it in RAVA_LOGS
   */
  static createLog(data: CreateLogInput): ActivityLog {
    const logs = this.getLogs();
    const now = new Date();
    const isoTimestamp = data.timestamp || now.toISOString();

    const newLog: ActivityLog = {
      id: data.id || 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      timestamp: isoTimestamp,
      action: data.action,
      branchId: data.branchId || '',
      branchName: data.branchName || '',
      userId: data.userId || '',
      userName: data.userName || '',
      role: data.role || 'captain',
      deviceId: data.deviceId,
      deviceName: data.deviceName,
      details: data.details,
      notes: data.notes,
      oldValue: data.oldValue,
      newValue: data.newValue,
      // Compatibility fields
      dateStr: isoTimestamp.split('T')[0],
      timeStr: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      user: data.userName || data.userId || 'User',
    };

    let updated = [newLog, ...logs].slice(0, 500); // keep last 500 logs by default
    try {
      localStorage.setItem(RAVA_LOGS_STORAGE_KEY, JSON.stringify(updated));
      FirebaseSyncService.enqueueSyncJob('logs', 'UPSERT', newLog.id, newLog);
    } catch (e: any) {
      console.warn('[LogService] localStorage setItem failed, attempting auto-pruning quota recovery:', e);
      // QuotaExceededError recovery: aggressively prune older logs until setItem succeeds
      try {
        while (updated.length > 50) {
          updated = updated.slice(0, Math.floor(updated.length * 0.7));
          try {
            localStorage.setItem(RAVA_LOGS_STORAGE_KEY, JSON.stringify(updated));
            console.log(`[LogService] Quota recovery successful after pruning to ${updated.length} logs.`);
            break;
          } catch (innerErr) {
            // continue trimming
          }
        }
        FirebaseSyncService.enqueueSyncJob('logs', 'UPSERT', newLog.id, newLog);
      } catch (recoveryErr) {
        console.error('[LogService] Critical quota error, failed to save log to localStorage:', recoveryErr);
      }
    }

    // Fire and forget Telegram Notification (Never interrupts application)
    try {
      Promise.resolve().then(() => {
        TelegramService.notifyLog(newLog).catch((err) => {
          console.warn('[LogService] Non-fatal Telegram notify error:', err);
        });
      });
    } catch (err) {
      console.warn('[LogService] Failed to dispatch Telegram notify task:', err);
    }

    return newLog;
  }

  /**
   * Deletes a log by ID from RAVA_LOGS
   */
  static deleteLog(id: string): ActivityLog[] {
    const logs = this.getLogs();
    const updated = logs.filter((log) => log.id !== id);
    try {
      localStorage.setItem(RAVA_LOGS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('[LogService] Failed to delete log from RAVA_LOGS:', e);
    }
    return updated;
  }

  /**
   * Clears all logs from RAVA_LOGS
   */
  static clearLogs(): void {
    try {
      localStorage.removeItem(RAVA_LOGS_STORAGE_KEY);
    } catch (e) {
      console.error('[LogService] Failed to clear RAVA_LOGS:', e);
    }
  }
}
