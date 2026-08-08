import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { BranchInfo } from '../types';
import { INITIAL_BRANCHES } from '../lib/initialData';
import { sanitizeForFirestore } from '../firebase/utils';

export class BranchService {
  private static COLLECTION = 'branches';

  private static getDb() {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      firebase.init();
    }
    return firebase.getDb();
  }

  /**
   * Subscribe to real-time changes on the /branches collection
   */
  public static subscribeBranches(onUpdate: (branches: BranchInfo[]) => void): () => void {
    const db = this.getDb();
    if (!db) {
      onUpdate(INITIAL_BRANCHES);
      return () => {};
    }

    const colRef = collection(db, this.COLLECTION);
    return onSnapshot(
      colRef,
      async (snapshot) => {
        if (snapshot.empty) {
          // Seed initial branches if empty
          await this.seedInitialBranches();
          onUpdate(INITIAL_BRANCHES);
          return;
        }

        const branches: BranchInfo[] = snapshot.docs.map((d) => ({
          ...(d.data() as BranchInfo),
          id: d.id,
        }));
        onUpdate(branches && branches.length > 0 ? branches : INITIAL_BRANCHES);
      },
      (error) => {
        console.error('[BranchService] Realtime listener error:', error);
        onUpdate(INITIAL_BRANCHES);
      }
    );
  }

  /**
   * One-time fetch of all branches from Firestore
   */
  public static async getBranches(): Promise<BranchInfo[]> {
    const db = this.getDb();
    if (!db) return INITIAL_BRANCHES;

    try {
      const colRef = collection(db, this.COLLECTION);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        await this.seedInitialBranches();
        return INITIAL_BRANCHES;
      }
      return snapshot.docs.map((d) => ({ ...(d.data() as BranchInfo), id: d.id }));
    } catch (e) {
      console.error('[BranchService] getBranches error:', e);
      return INITIAL_BRANCHES;
    }
  }

  /**
   * Add or update a branch in Firestore
   */
  public static async saveBranch(branch: BranchInfo): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, branch.id);
      const cleanData = sanitizeForFirestore({
        ...branch,
        updatedAt: Date.now(),
      });
      await setDoc(docRef, cleanData, { merge: true });
    } catch (e) {
      console.error('[BranchService] saveBranch error:', e);
      throw e;
    }
  }

  /**
   * Save all branches at once
   */
  public static async saveBranches(branches: BranchInfo[]): Promise<void> {
    for (const b of branches) {
      await this.saveBranch(b);
    }
  }

  /**
   * Delete a branch from Firestore
   */
  public static async deleteBranch(branchId: string): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    try {
      const docRef = doc(db, this.COLLECTION, branchId);
      await deleteDoc(docRef);
    } catch (e) {
      console.error('[BranchService] deleteBranch error:', e);
      throw e;
    }
  }

  /**
   * Helper: Seeds initial branches if Firestore collection is empty
   */
  private static async seedInitialBranches(): Promise<void> {
    const db = this.getDb();
    if (!db) return;

    for (const branch of INITIAL_BRANCHES) {
      const docRef = doc(db, this.COLLECTION, branch.id);
      await setDoc(docRef, sanitizeForFirestore({ ...branch, createdAt: new Date().toISOString() }), { merge: true });
    }
  }
}
