import { UserRole } from '../types';

export interface ActiveSession {
  userId: string;
  username: string;
  role: UserRole;
  branchId: string;
  loginTime: string;
  sessionId: string;
}

const SESSION_KEY = 'rava_active_session_v1';

export class SessionManager {
  /**
   * Loads current persistent login session from Local Storage
   */
  static getSession(): ActiveSession | null {
    console.log('[SESSION] Loading Session...');
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const session: ActiveSession = JSON.parse(raw);
        if (session && session.username && session.role) {
          console.log(
            `[SESSION] Session Found: ${session.username} (${session.role}) branch: ${session.branchId}`
          );
          console.log('[SESSION] Session Restored');
          return session;
        }
      }
    } catch (e) {
      console.warn('[SESSION] Error loading session:', e);
    }
    console.log('[SESSION] No Active Session Found');
    return null;
  }

  /**
   * Saves a active login session immediately to Local Storage
   */
  static saveSession(sessionData: Omit<ActiveSession, 'sessionId' | 'loginTime'>): ActiveSession {
    console.log('[LOCAL STORAGE] Saving...');
    const session: ActiveSession = {
      ...sessionData,
      sessionId: 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      loginTime: new Date().toISOString(),
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      console.log('[LOCAL STORAGE] Saved Successfully');
      console.log(
        `[SESSION] Session Saved for user ${session.username} (${session.role}) on branch ${session.branchId}`
      );
    } catch (e) {
      console.error('[LOCAL STORAGE] Failed to save session:', e);
    }
    return session;
  }

  /**
   * Removes active login session for logout or branch end shift
   */
  static clearSession(): void {
    console.log('[LOCAL STORAGE] Saving...');
    try {
      localStorage.removeItem(SESSION_KEY);
      console.log('[LOCAL STORAGE] Saved Successfully');
      console.log('[SESSION] Session Removed');
    } catch (e) {
      console.error('[LOCAL STORAGE] Failed to clear session:', e);
    }
  }

  /**
   * Closes active session if it belongs to a specific branch (for End Shift cleanup)
   */
  static closeBranchSessions(branchId: string): { closed: number; remaining: number } {
    console.log(`[END SHIFT] Branch: ${branchId}`);
    const current = this.getSession();
    let closedCount = 0;
    let remainingCount = 0;

    if (current) {
      const sessionsFound = 1;
      console.log(`[END SHIFT] Sessions Found: ${sessionsFound}`);
      if (current.branchId === branchId) {
        this.clearSession();
        closedCount = 1;
        console.log(`[END SHIFT] Sessions Closed: ${closedCount}`);
      } else {
        remainingCount = 1;
        console.log(`[END SHIFT] Sessions Closed: 0`);
      }
    } else {
      console.log(`[END SHIFT] Sessions Found: 0`);
      console.log(`[END SHIFT] Sessions Closed: 0`);
    }
    console.log(`[END SHIFT] Remaining Active Sessions: ${remainingCount}`);
    return { closed: closedCount, remaining: remainingCount };
  }
}
