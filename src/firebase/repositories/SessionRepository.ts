import { ISessionRepository } from './interfaces';
import { SessionManager, ActiveSession } from '../../services/SessionManager';

export class SessionRepository implements ISessionRepository {
  async getActiveSession(): Promise<ActiveSession | null> {
    return SessionManager.getSession();
  }

  async saveSession(session: ActiveSession): Promise<void> {
    SessionManager.saveSession(session);
  }

  async clearSession(): Promise<void> {
    SessionManager.clearSession();
  }

  async closeBranchSessions(branchId: string): Promise<void> {
    SessionManager.closeBranchSessions(branchId);
  }
}
