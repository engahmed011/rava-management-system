import {
  BranchInfo,
  GameDevice,
  AdminUser,
  CaptainUser,
  ActivityLog,
  AppCustomTexts,
  AppBranding,
  TelegramSettings,
  ShiftArchive,
} from '../../types';
import { ActiveSession } from '../../services/SessionManager';

export interface IBranchRepository {
  getAll(): Promise<BranchInfo[]>;
  getById(id: string): Promise<BranchInfo | null>;
  save(branch: BranchInfo): Promise<void>;
  saveAll(branches: BranchInfo[]): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface IGameRepository {
  getGamesForBranch(branchId: string): Promise<GameDevice[]>;
  saveGamesForBranch(branchId: string, games: GameDevice[]): Promise<void>;
  deleteBranchGames(branchId: string): Promise<void>;
}

export interface IUserRepository {
  getAdmins(): Promise<AdminUser[]>;
  saveAdmins(admins: AdminUser[]): Promise<void>;
  addAdmin(admin: AdminUser): Promise<void>;
  deleteAdmin(id: string): Promise<void>;
}

export interface ICaptainRepository {
  getCaptains(): Promise<CaptainUser[]>;
  saveCaptains(captains: CaptainUser[]): Promise<void>;
  addCaptain(captain: CaptainUser): Promise<void>;
  deleteCaptain(id: string): Promise<void>;
}

export interface ISessionRepository {
  getActiveSession(): Promise<ActiveSession | null>;
  saveSession(session: ActiveSession): Promise<void>;
  clearSession(): Promise<void>;
  closeBranchSessions(branchId: string): Promise<void>;
}

export interface IReportRepository {
  getShiftArchives(): Promise<ShiftArchive[]>;
  addShiftArchive(archive: ShiftArchive): Promise<void>;
}

export interface ISettingsRepository {
  getAppTexts(): Promise<AppCustomTexts>;
  saveAppTexts(texts: AppCustomTexts): Promise<void>;
  getAppBranding(): Promise<AppBranding>;
  saveAppBranding(branding: AppBranding): Promise<void>;
  getTelegramSettings(): Promise<TelegramSettings>;
  saveTelegramSettings(settings: TelegramSettings): Promise<void>;
}

export interface ILogRepository {
  getLogs(): Promise<ActivityLog[]>;
  addLog(log: ActivityLog): Promise<void>;
  deleteLog(id: string): Promise<void>;
  clearAllLogs(): Promise<void>;
}
