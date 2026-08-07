import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { ActivityLog } from '../types';
import { TelegramService } from './TelegramService';
import { sanitizeForFirestore } from '../firebase/utils';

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
  user?: string;
}

export class LogService {
  private static COLLECTION = 'logs';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      firebase.init();
    }
    return firebase.getDb();
  }

  /**
   * Subscribe to real-time activity logs from Firestore
   */
  public static subscribeLogs(onUpdate: (logs: ActivityLog[]) => void): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const colRef = collection(db, this.COLLECTION);
    const q = query(colRef, orderBy('timestamp', 'desc'));

    return onSnapshot(
      q,
      (snapshot) => {
        const logs: ActivityLog[] = snapshot.docs.map((d) => ({
          ...(d.data() as ActivityLog),
          id: d.id,
        }));
        onUpdate(logs);
      },
      (error) => {
        console.warn('[LogService] Unordered fallback listener:', error);
        return onSnapshot(colRef, (snapshot) => {
          const logs: ActivityLog[] = snapshot.docs
            .map((d) => ({ ...(d.data() as ActivityLog), id: d.id }))
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          onUpdate(logs);
        });
      }
    );
  }

  /**
   * Retrieves logs from Firestore
   */
  public static async getLogs(): Promise<ActivityLog[]> {
    const db = this.getDb();
    if (!db) return [];

    try {
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      return snapshot.docs
        .map((d) => ({ ...(d.data() as ActivityLog), id: d.id }))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (e) {
      console.error('[LogService] getLogs error:', e);
      return [];
    }
  }

  /**
   * Creates a new activity log entry and persists it directly in Firestore /logs
   */
  public static createLog(data: CreateLogInput): ActivityLog {
    const now = new Date();
    const isoTimestamp = data.timestamp || now.toISOString();

    const newLog: ActivityLog = {
      id: data.id || 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      timestamp: isoTimestamp,
      action: data.action,
      branchId: data.branchId || '',
      branchName: data.branchName || '',
      userId: data.userId || '',
      userName: data.userName || data.user || '',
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
      user: data.userName || data.user || data.userId || 'User',
    };

    // Save directly to Firestore (fire-and-forget promise with error handling)
    const db = this.getDb();
    if (db) {
      const docRef = doc(db, this.COLLECTION, newLog.id);
      setDoc(docRef, sanitizeForFirestore(newLog), { merge: true }).catch((err) => {
        console.error('[LogService] Failed to save log to Firestore:', err);
      });
    }

    // Fire Telegram Notification
    try {
      Promise.resolve().then(() => {
        TelegramService.notifyLog(newLog).catch((err) => {
          console.warn('[LogService] Telegram notify notice:', err);
        });
      });
    } catch (err) {
      console.warn('[LogService] Telegram notify dispatch error:', err);
    }

    return newLog;
  }

  /**
   * Deletes a log by ID from Firestore
   */
  public static async deleteLog(id: string): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, id);
      await deleteDoc(docRef);
    } catch (e) {
      console.error('[LogService] deleteLog error:', e);
    }
  }

  /**
   * Clears all logs from Firestore
   */
  public static async clearLogs(): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      for (const d of snapshot.docs) {
        await deleteDoc(doc(db, this.COLLECTION, d.id));
      }
    } catch (e) {
      console.error('[LogService] clearLogs error:', e);
    }
  }
}
