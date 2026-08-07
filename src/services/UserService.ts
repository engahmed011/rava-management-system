import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { AdminUser } from '../types';
import { INITIAL_ADMINS } from '../lib/store';
import { sanitizeForFirestore } from '../firebase/utils';

export class UserService {
  private static COLLECTION = 'users';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      firebase.init();
    }
    return firebase.getDb();
  }

  /**
   * Subscribe to real-time changes on /users (admins) collection
   */
  public static subscribeAdmins(onUpdate: (admins: AdminUser[]) => void): () => void {
    const db = this.getDb();
    if (!db) return () => {};

    const colRef = collection(db, this.COLLECTION);
    return onSnapshot(
      colRef,
      async (snapshot) => {
        if (snapshot.empty) {
          await this.seedInitialAdmins();
          return;
        }

        const admins: AdminUser[] = snapshot.docs.map((d) => ({
          ...(d.data() as AdminUser),
          id: d.id,
        }));
        onUpdate(admins);
      },
      (error) => {
        console.error('[UserService] Realtime listener error:', error);
      }
    );
  }

  /**
   * Get all admin users from Firestore
   */
  public static async getAdmins(): Promise<AdminUser[]> {
    const db = this.getDb();
    if (!db) return INITIAL_ADMINS;

    try {
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        await this.seedInitialAdmins();
        return INITIAL_ADMINS;
      }
      return snapshot.docs.map((d) => ({ ...(d.data() as AdminUser), id: d.id }));
    } catch (e) {
      console.error('[UserService] getAdmins error:', e);
      return INITIAL_ADMINS;
    }
  }

  /**
   * Save / Add an Admin user to Firestore
   */
  public static async saveAdmin(admin: AdminUser): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, admin.id);
      const cleanData = sanitizeForFirestore(admin);
      await setDoc(docRef, cleanData, { merge: true });
    } catch (e) {
      console.error('[UserService] saveAdmin error:', e);
      throw e;
    }
  }

  /**
   * Save list of admin users to Firestore
   */
  public static async saveAdmins(admins: AdminUser[]): Promise<void> {
    for (const admin of admins) {
      await this.saveAdmin(admin);
    }
  }

  /**
   * Delete an admin user from Firestore
   */
  public static async deleteAdmin(adminId: string): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, adminId);
      await deleteDoc(docRef);
    } catch (e) {
      console.error('[UserService] deleteAdmin error:', e);
      throw e;
    }
  }

  /**
   * Seed initial admin user if collection is empty
   */
  private static async seedInitialAdmins(): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    for (const admin of INITIAL_ADMINS) {
      const docRef = doc(db, this.COLLECTION, admin.id);
      await setDoc(docRef, sanitizeForFirestore(admin), { merge: true });
    }
  }
}
