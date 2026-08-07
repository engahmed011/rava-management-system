import { doc, getDoc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { FirebaseService } from '../firebase/FirebaseService';
import { UserRole } from '../types';
import { sanitizeForFirestore } from '../firebase/utils';

export interface ActiveSession {
  userId: string;
  username: string;
  role: UserRole;
  branchId: string;
  loginTime: string;
  sessionId: string;
}

const SESSION_CACHE_KEY = 'rava_session_token_v2';
const COLLECTION = 'sessions';

export class SessionManager {
  private static getDb() {
    const firebase = FirebaseService.getInstance();
    if (!firebase.isReady()) {
      firebase.init();
    }
    return firebase.getDb();
  }

  /**
   * Subscribe to active session changes in Firestore
   */
  public static subscribeSession(
    userId: string,
    onUpdate: (session: ActiveSession | null) => void
  ): () => void {
    const db = this.getDb();
    if (!db || !userId) return () => {};

    const docRef = doc(db, COLLECTION, userId);
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          onUpdate(snap.data() as ActiveSession);
        } else {
          onUpdate(null);
        }
      },
      (error) => {
        console.error('[SessionManager] Listener error:', error);
      }
    );
  }

  /**
   * Loads current persistent session from Firestore or session cache
   */
  public static getSession(): ActiveSession | null {
    try {
      const raw = localStorage.getItem(SESSION_CACHE_KEY);
      if (raw) {
        const session: ActiveSession = JSON.parse(raw);
        if (session && session.username && session.role) {
          return session;
        }
      }
    } catch (e) {
      console.warn('[SessionManager] Error loading local session token:', e);
    }
    return null;
  }

  /**
   * Saves active session to Firestore and local token cache
   */
  public static async saveSession(
    sessionData: Omit<ActiveSession, 'sessionId' | 'loginTime'>
  ): Promise<ActiveSession> {
    const session: ActiveSession = {
      ...sessionData,
      sessionId: 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      loginTime: new Date().toISOString(),
    };

    // Store in local token cache for immediate page reload restoration
    try {
      localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(session));
    } catch (e) {
      console.warn('[SessionManager] Local cache warning:', e);
    }

    // Write session to Firestore
    const db = this.getDb();
    if (db) {
      try {
        const docRef = doc(db, COLLECTION, session.userId);
        await setDoc(docRef, sanitizeForFirestore(session), { merge: true });
      } catch (e) {
        console.error('[SessionManager] Firestore save session error:', e);
      }
    }

    return session;
  }

  /**
   * Removes active login session from Firestore and local cache
   */
  public static async clearSession(): Promise<void> {
    const current = this.getSession();
    
    try {
      localStorage.removeItem(SESSION_CACHE_KEY);
    } catch (e) {
      console.warn('[SessionManager] Local cache remove warning:', e);
    }

    if (current && current.userId) {
      const db = this.getDb();
      if (db) {
        try {
          const docRef = doc(db, COLLECTION, current.userId);
          await deleteDoc(docRef);
        } catch (e) {
          console.error('[SessionManager] Firestore clear session error:', e);
        }
      }
    }
  }

  /**
   * Closes active session if it belongs to a specific branch (for End Shift cleanup)
   */
  public static closeBranchSessions(branchId: string): { closed: number; remaining: number } {
    const current = this.getSession();
    let closedCount = 0;
    let remainingCount = 0;

    if (current) {
      if (current.branchId === branchId) {
        this.clearSession();
        closedCount = 1;
      } else {
        remainingCount = 1;
      }
    }
    return { closed: closedCount, remaining: remainingCount };
  }
}
