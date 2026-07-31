import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  QueryConstraint,
  onSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { FirebaseService } from './FirebaseService';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  };
}

export class FirestoreService {
  private static handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
    const auth = FirebaseService.getInstance().getAuth();
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth?.currentUser?.uid || null,
        email: auth?.currentUser?.email || null,
      },
      operationType,
      path,
    };
    console.error('[FirestoreService Error]:', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  }

  public static async getDocument<T = DocumentData>(collectionPath: string, docId: string): Promise<T | null> {
    const db = FirebaseService.getInstance().getDb();
    if (!db) return null;
    const fullPath = `${collectionPath}/${docId}`;
    try {
      const docRef = doc(db, collectionPath, docId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as T;
      }
      return null;
    } catch (err) {
      this.handleFirestoreError(err, OperationType.GET, fullPath);
    }
  }

  public static async getCollection<T = DocumentData>(
    collectionPath: string,
    constraints: QueryConstraint[] = []
  ): Promise<T[]> {
    const db = FirebaseService.getInstance().getDb();
    if (!db) return [];
    try {
      const colRef = collection(db, collectionPath);
      const q = query(colRef, ...constraints);
      const querySnap = await getDocs(q);
      return querySnap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
    } catch (err) {
      this.handleFirestoreError(err, OperationType.LIST, collectionPath);
    }
  }

  public static async setDocument<T extends object>(
    collectionPath: string,
    docId: string,
    data: T,
    merge = true
  ): Promise<void> {
    const db = FirebaseService.getInstance().getDb();
    if (!db) return;
    const fullPath = `${collectionPath}/${docId}`;
    try {
      const docRef = doc(db, collectionPath, docId);
      await setDoc(docRef, data, { merge });
    } catch (err) {
      this.handleFirestoreError(err, OperationType.WRITE, fullPath);
    }
  }

  public static async deleteDocument(collectionPath: string, docId: string): Promise<void> {
    const db = FirebaseService.getInstance().getDb();
    if (!db) return;
    const fullPath = `${collectionPath}/${docId}`;
    try {
      const docRef = doc(db, collectionPath, docId);
      await deleteDoc(docRef);
    } catch (err) {
      this.handleFirestoreError(err, OperationType.DELETE, fullPath);
    }
  }

  public static listenToCollection<T = DocumentData>(
    collectionPath: string,
    onNext: (data: T[]) => void,
    onError?: (err: Error) => void
  ): () => void {
    const db = FirebaseService.getInstance().getDb();
    if (!db) return () => {};

    const colRef = collection(db, collectionPath);
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
        onNext(items);
      },
      (error) => {
        if (onError) onError(error);
        this.handleFirestoreError(error, OperationType.GET, collectionPath);
      }
    );
  }
}
