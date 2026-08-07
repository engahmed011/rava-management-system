import {
  GameDevice,
  BranchInfo,
  ActivityLog,
  AppCustomTexts,
  CaptainUser,
  AdminUser,
  AppBranding,
  TelegramSettings,
  ShiftArchive,
  DEFAULT_APP_TEXTS,
  DEFAULT_APP_BRANDING,
  DEFAULT_TELEGRAM_SETTINGS,
} from '../types';
import { INITIAL_BRANCHES, INITIAL_GAMES_PER_BRANCH } from './initialData';
import { BranchService } from '../services/BranchService';
import { GameService } from '../services/GameService';
import { UserService } from '../services/UserService';
import { CaptainService } from '../services/CaptainService';
import { ReportService } from '../services/ReportService';
import { SettingsService } from '../services/SettingsService';
import { LogService } from '../services/LogService';

export const INITIAL_CAPTAINS: CaptainUser[] = [
  {
    id: 'captain_1',
    username: 'captain',
    password: '123',
    fullName: 'كابتن الشيفت الرئيسي',
    allowedBranches: ['ALL'],
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'captain_2',
    username: 'captain1',
    password: '123',
    fullName: 'كابتن فرع مدينة نصر',
    allowedBranches: ['branch_1'],
    active: true,
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_ADMINS: AdminUser[] = [
  {
    id: 'admin_master',
    username: 'ahmed',
    password: '488650',
    fullName: 'الأدمن الرئيسي (Ahmed)',
    role: 'admin',
    createdAt: new Date().toISOString(),
  },
];

export class RavaStore {
  // Branches
  static getBranches(): BranchInfo[] {
    // Synchronous fallback returned immediately; real-time listener updates state in components
    BranchService.getBranches();
    return INITIAL_BRANCHES;
  }

  static async getBranchesAsync(): Promise<BranchInfo[]> {
    return BranchService.getBranches();
  }

  static saveBranches(branches: BranchInfo[]): void {
    BranchService.saveBranches(branches);
  }

  static addBranch(branch: BranchInfo): BranchInfo[] {
    BranchService.saveBranch(branch);

    // Initialize default games/sessions for new branch in Firestore
    const defaultGames: GameDevice[] = [
      {
        id: `${branch.id}_dev_1`,
        name: 'جهاز تايمر 01 (VIP)',
        deviceType: 'timer',
        category: 'Timer',
        active: false,
        isPaused: false,
        isStaffMode: false,
        count: 0,
        time: branch.standardMinutes * 60,
        initialMinutes: branch.standardMinutes,
        endTime: null,
        lastCountedMinute: 0,
      },
      {
        id: `${branch.id}_dev_2`,
        name: 'جهاز تايمر 02',
        deviceType: 'timer',
        category: 'Timer',
        active: false,
        isPaused: false,
        isStaffMode: false,
        count: 0,
        time: branch.standardMinutes * 60,
        initialMinutes: branch.standardMinutes,
        endTime: null,
        lastCountedMinute: 0,
      },
      {
        id: `${branch.id}_dev_3`,
        name: 'جهاز جيم سريع 1',
        deviceType: 'quick_game',
        category: 'Quick Game',
        active: false,
        isPaused: false,
        isStaffMode: false,
        count: 0,
        time: branch.standardMinutes * 60,
        initialMinutes: branch.standardMinutes,
        endTime: null,
        lastCountedMinute: 0,
      },
      {
        id: `${branch.id}_dev_4`,
        name: 'جهاز جيم سريع 2',
        deviceType: 'quick_game',
        category: 'Quick Game',
        active: false,
        isPaused: false,
        isStaffMode: false,
        count: 0,
        time: branch.standardMinutes * 60,
        initialMinutes: branch.standardMinutes,
        endTime: null,
        lastCountedMinute: 0,
      },
    ];

    GameService.saveGamesForBranch(branch.id, defaultGames);
    return [branch];
  }

  static updateBranch(branch: BranchInfo): void {
    BranchService.saveBranch(branch);
  }

  static deleteBranch(branchId: string): void {
    BranchService.deleteBranch(branchId);
    GameService.deleteGamesForBranch(branchId);

    this.addLog({
      user: 'الأدمن (System Admin)',
      branchId: branchId,
      action: 'DELETE_BRANCH',
      notes: `تم حذف الفرع بجميع أجهزته وجلساته نهائيًا من قاعدة البيانات.`,
    });
  }

  // Captain Users
  static getCaptains(): CaptainUser[] {
    CaptainService.getCaptains();
    return INITIAL_CAPTAINS;
  }

  static async getCaptainsAsync(): Promise<CaptainUser[]> {
    return CaptainService.getCaptains();
  }

  static saveCaptains(captains: CaptainUser[]): void {
    CaptainService.saveCaptains(captains);
  }

  static addCaptain(data: Omit<CaptainUser, 'id' | 'createdAt'>): CaptainUser {
    const newCap: CaptainUser = {
      ...data,
      id: 'cap_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      createdAt: new Date().toISOString(),
    };
    CaptainService.saveCaptain(newCap);
    return newCap;
  }

  static updateCaptain(id: string, data: Partial<CaptainUser>): void {
    CaptainService.getCaptains().then((captains) => {
      const target = captains.find((c) => c.id === id);
      if (target) {
        CaptainService.saveCaptain({ ...target, ...data });
      }
    });
  }

  static deleteCaptain(id: string): void {
    CaptainService.deleteCaptain(id);
  }

  // Admin Users
  static getAdmins(): AdminUser[] {
    UserService.getAdmins();
    return INITIAL_ADMINS;
  }

  static async getAdminsAsync(): Promise<AdminUser[]> {
    return UserService.getAdmins();
  }

  static saveAdmins(admins: AdminUser[]): void {
    UserService.saveAdmins(admins);
  }

  static addAdmin(data: Omit<AdminUser, 'id' | 'createdAt' | 'role'>): AdminUser {
    const newAdmin: AdminUser = {
      ...data,
      id: 'admin_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    UserService.saveAdmin(newAdmin);
    return newAdmin;
  }

  static deleteAdmin(id: string): void {
    UserService.deleteAdmin(id);
  }

  static updateAdmin(id: string, data: Partial<AdminUser>): void {
    UserService.getAdmins().then((admins) => {
      const target = admins.find((a) => a.id === id);
      if (target) {
        UserService.saveAdmin({ ...target, ...data });
      }
    });
  }

  // Games per branch
  static getGamesForBranch(branchId: string): GameDevice[] {
    GameService.getGamesForBranch(branchId);
    return INITIAL_GAMES_PER_BRANCH[branchId] || INITIAL_GAMES_PER_BRANCH['branch_1'] || [];
  }

  static async getGamesForBranchAsync(branchId: string): Promise<GameDevice[]> {
    return GameService.getGamesForBranch(branchId);
  }

  static saveGamesForBranch(branchId: string, games: GameDevice[]): void {
    GameService.saveGamesForBranch(branchId, games);
  }

  static getAllGamesMap(): Record<string, GameDevice[]> {
    GameService.getAllGamesMap();
    return INITIAL_GAMES_PER_BRANCH;
  }

  static async getAllGamesMapAsync(): Promise<Record<string, GameDevice[]>> {
    return GameService.getAllGamesMap();
  }

  // Activity Logs
  static getLogs(): ActivityLog[] {
    LogService.getLogs();
    return [];
  }

  static addLog(log: any): ActivityLog {
    return LogService.createLog(log);
  }

  // Custom App Texts
  static getAppTexts(): AppCustomTexts {
    SettingsService.getAppTexts();
    return DEFAULT_APP_TEXTS;
  }

  static saveAppTexts(texts: AppCustomTexts): void {
    SettingsService.saveAppTexts(texts);
  }

  // Branding Settings
  static getAppBranding(): AppBranding {
    SettingsService.getAppBranding();
    return DEFAULT_APP_BRANDING;
  }

  static saveAppBranding(branding: AppBranding): void {
    SettingsService.saveAppBranding(branding);
  }

  // Telegram Settings
  static getTelegramSettings(): TelegramSettings {
    SettingsService.getTelegramSettings();
    return DEFAULT_TELEGRAM_SETTINGS;
  }

  static saveTelegramSettings(settings: TelegramSettings): void {
    SettingsService.saveTelegramSettings(settings);
  }

  // Shift Archives
  static getShiftArchives(branchId?: string): ShiftArchive[] {
    ReportService.getShiftArchives(branchId);
    return [];
  }

  static addShiftArchive(archive: ShiftArchive): void {
    ReportService.addShiftArchive(archive);
  }
}
