import {
  collection,
  doc,
  getDocs,
  setDoc,
  query,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { ShiftArchive } from '../types';
import { sanitizeForFirestore } from '../firebase/utils';

export class ReportService {
  private static COLLECTION = 'reports';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      firebase.init();
    }
    return firebase.getDb();
  }

  /**
   * Subscribe to real-time updates on /reports
   */
  public static subscribeReports(onUpdate: (reports: ShiftArchive[]) => void): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const colRef = collection(db, this.COLLECTION);
    const q = query(colRef, orderBy('createdAt', 'desc'));

    return onSnapshot(
      q,
      (snapshot) => {
        const reports: ShiftArchive[] = snapshot.docs.map((d) => ({
          ...(d.data() as ShiftArchive),
          id: d.id,
        }));
        onUpdate(reports);
      },
      (error) => {
        // Fallback without orderBy if index is building
        console.warn('[ReportService] Ordered query notice, falling back to unordered listener:', error);
        return onSnapshot(colRef, (snapshot) => {
          const reports: ShiftArchive[] = snapshot.docs
            .map((d) => ({ ...(d.data() as ShiftArchive), id: d.id }))
            .sort((a, b) => new Date(b.closedAt || b.startDate || 0).getTime() - new Date(a.closedAt || a.startDate || 0).getTime());
          onUpdate(reports);
        });
      }
    );
  }

  /**
   * Fetch shift reports / archives
   */
  public static async getShiftArchives(branchId?: string): Promise<ShiftArchive[]> {
    const db = this.getDb();
    if (!db) return [];

    try {
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      let reports: ShiftArchive[] = snapshot.docs.map((d) => ({
        ...(d.data() as ShiftArchive),
        id: d.id,
      }));

      if (branchId && branchId !== 'ALL') {
        reports = reports.filter((r) => r.branchId === branchId);
      }

      return reports.sort(
        (a, b) => new Date(b.closedAt || b.startDate || 0).getTime() - new Date(a.closedAt || a.startDate || 0).getTime()
      );
    } catch (e) {
      console.error('[ReportService] getShiftArchives error:', e);
      return [];
    }
  }

  /**
   * Add a shift archive report directly to Firestore
   */
  public static async addShiftArchive(archive: ShiftArchive): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, archive.id);
      const cleanData = sanitizeForFirestore({
        ...archive,
        createdAt: new Date().toISOString(),
      });
      await setDoc(docRef, cleanData, { merge: true });
    } catch (e) {
      console.error('[ReportService] addShiftArchive error:', e);
      throw e;
    }
  }
}
