import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { CaptainUser } from '../types';
import { INITIAL_CAPTAINS } from '../lib/store';
import { sanitizeForFirestore } from '../firebase/utils';

export class CaptainService {
  private static COLLECTION = 'captains';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    let db = firebase.getDb();
    if (!db) {
      db = firebase.initSync();
    }
    if (!db) {
      throw new Error('فشل الاتصال بقاعدة بيانات Firebase (CaptainService)');
    }
    return db;
  }

  /**
   * Subscribe to real-time changes on /captains collection
   */
  public static subscribeCaptains(onUpdate: (captains: CaptainUser[]) => void): () => void {
    let db: any;
    try {
      db = this.getDb();
    } catch (e) {
      console.warn('[CaptainService] Deferred subscription until DB ready:', e);
      return () => {};
    }

    const colRef = collection(db, this.COLLECTION);
    return onSnapshot(
      colRef,
      async (snapshot) => {
        if (snapshot.empty) {
          await this.seedInitialCaptains();
          return;
        }

        const captains: CaptainUser[] = snapshot.docs.map((d) => ({
          ...(d.data() as CaptainUser),
          id: d.id,
        }));
        onUpdate(captains);
      },
      (error) => {
        console.error('[CaptainService] Realtime listener error:', error);
      }
    );
  }

  /**
   * Get all captains from Firestore
   */
  public static async getCaptains(): Promise<CaptainUser[]> {
    try {
      const db = this.getDb();
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        await this.seedInitialCaptains();
        return INITIAL_CAPTAINS;
      }
      return snapshot.docs.map((d) => ({ ...(d.data() as CaptainUser), id: d.id }));
    } catch (e) {
      console.error('[CaptainService] getCaptains error:', e);
      return INITIAL_CAPTAINS;
    }
  }

  /**
   * Save / Add a Captain user to Firestore
   */
  public static async saveCaptain(captain: CaptainUser): Promise<void> {
    const db = this.getDb();

    try {
      const docRef = doc(db, this.COLLECTION, captain.id);
      const cleanData = sanitizeForFirestore(captain);
      await setDoc(docRef, cleanData, { merge: true });
    } catch (e) {
      console.error('[CaptainService] saveCaptain error:', e);
      throw e;
    }
  }

  /**
   * Save list of captain users to Firestore
   */
  public static async saveCaptains(captains: CaptainUser[]): Promise<void> {
    for (const captain of captains) {
      await this.saveCaptain(captain);
    }
  }

  /**
   * Delete a captain from Firestore
   */
  public static async deleteCaptain(captainId: string): Promise<void> {
    const db = this.getDb();

    try {
      const docRef = doc(db, this.COLLECTION, captainId);
      await deleteDoc(docRef);
    } catch (e) {
      console.error('[CaptainService] deleteCaptain error:', e);
      throw e;
    }
  }

  /**
   * Seed initial captains if collection is empty
   */
  private static async seedInitialCaptains(): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    for (const captain of INITIAL_CAPTAINS) {
      const docRef = doc(db, this.COLLECTION, captain.id);
      await setDoc(docRef, sanitizeForFirestore(captain), { merge: true });
    }
  }
}
