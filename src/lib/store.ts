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
  private static cachedCaptains: CaptainUser[] = INITIAL_CAPTAINS;
  private static cachedAdmins: AdminUser[] = INITIAL_ADMINS;
  private static cachedTelegramSettings: TelegramSettings = DEFAULT_TELEGRAM_SETTINGS;
  private static cachedAppBranding: AppBranding = DEFAULT_APP_BRANDING;
  private static cachedAppTexts: AppCustomTexts = DEFAULT_APP_TEXTS;
  private static isListenersInitialized = false;

  public static initListeners(): void {
    if (this.isListenersInitialized) return;
    this.isListenersInitialized = true;

    CaptainService.subscribeCaptains((caps) => {
      if (caps && caps.length > 0) {
        this.cachedCaptains = caps;
      }
    });

    UserService.subscribeAdmins((adms) => {
      if (adms && adms.length > 0) {
        this.cachedAdmins = adms;
      }
    });

    SettingsService.subscribeTelegramSettings((tg) => {
      if (tg) {
        this.cachedTelegramSettings = tg;
      }
    });

    SettingsService.subscribeAppBranding((b) => {
      if (b) {
        this.cachedAppBranding = b;
      }
    });

    SettingsService.subscribeAppTexts((t) => {
      if (t) {
        this.cachedAppTexts = t;
      }
    });
  }

  public static setCachedCaptains(caps: CaptainUser[]): void {
    if (caps && caps.length > 0) {
      this.cachedCaptains = caps;
    }
  }

  public static setCachedAdmins(adms: AdminUser[]): void {
    if (adms && adms.length > 0) {
      this.cachedAdmins = adms;
    }
  }

  public static setCachedTelegram(tg: TelegramSettings): void {
    if (tg) {
      this.cachedTelegramSettings = tg;
    }
  }

  // Branches
  static getBranches(): BranchInfo[] {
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
    this.initListeners();
    return this.cachedCaptains;
  }

  static async getCaptainsAsync(): Promise<CaptainUser[]> {
    this.initListeners();
    try {
      const caps = await CaptainService.getCaptains();
      if (caps && caps.length > 0) {
        this.cachedCaptains = caps;
      }
      return this.cachedCaptains;
    } catch (e) {
      console.error('[RavaStore] getCaptainsAsync error:', e);
      return this.cachedCaptains;
    }
  }

  static async saveCaptains(captains: CaptainUser[]): Promise<void> {
    await CaptainService.saveCaptains(captains);
    this.cachedCaptains = captains;
  }

  static async addCaptain(data: Omit<CaptainUser, 'id' | 'createdAt'>): Promise<CaptainUser> {
    const newCap: CaptainUser = {
      ...data,
      id: 'cap_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      createdAt: new Date().toISOString(),
    };
    await CaptainService.saveCaptain(newCap);
    if (!this.cachedCaptains.some((c) => c.id === newCap.id)) {
      this.cachedCaptains = [...this.cachedCaptains, newCap];
    } else {
      this.cachedCaptains = this.cachedCaptains.map((c) => (c.id === newCap.id ? newCap : c));
    }
    return newCap;
  }

  static async updateCaptain(id: string, data: Partial<CaptainUser>): Promise<void> {
    const target = this.cachedCaptains.find((c) => c.id === id);
    if (target) {
      const updated = { ...target, ...data };
      await CaptainService.saveCaptain(updated);
      this.cachedCaptains = this.cachedCaptains.map((c) => (c.id === id ? updated : c));
    } else {
      const caps = await CaptainService.getCaptains();
      const found = caps.find((c) => c.id === id);
      if (found) {
        const updated = { ...found, ...data };
        await CaptainService.saveCaptain(updated);
        this.cachedCaptains = caps.map((c) => (c.id === id ? updated : c));
      }
    }
  }

  static async deleteCaptain(id: string): Promise<void> {
    await CaptainService.deleteCaptain(id);
    this.cachedCaptains = this.cachedCaptains.filter((c) => c.id !== id);
  }

  // Admin Users
  static getAdmins(): AdminUser[] {
    this.initListeners();
    return this.cachedAdmins;
  }

  static async getAdminsAsync(): Promise<AdminUser[]> {
    this.initListeners();
    try {
      const adms = await UserService.getAdmins();
      if (adms && adms.length > 0) {
        this.cachedAdmins = adms;
      }
      return this.cachedAdmins;
    } catch (e) {
      console.error('[RavaStore] getAdminsAsync error:', e);
      return this.cachedAdmins;
    }
  }

  static async saveAdmins(admins: AdminUser[]): Promise<void> {
    await UserService.saveAdmins(admins);
    this.cachedAdmins = admins;
  }

  static async addAdmin(data: Omit<AdminUser, 'id' | 'createdAt' | 'role'>): Promise<AdminUser> {
    const newAdmin: AdminUser = {
      ...data,
      id: 'admin_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    await UserService.saveAdmin(newAdmin);
    if (!this.cachedAdmins.some((a) => a.id === newAdmin.id)) {
      this.cachedAdmins = [...this.cachedAdmins, newAdmin];
    } else {
      this.cachedAdmins = this.cachedAdmins.map((a) => (a.id === newAdmin.id ? newAdmin : a));
    }
    return newAdmin;
  }

  static async updateAdmin(id: string, data: Partial<AdminUser>): Promise<void> {
    const target = this.cachedAdmins.find((a) => a.id === id);
    if (target) {
      const updated = { ...target, ...data };
      await UserService.saveAdmin(updated);
      this.cachedAdmins = this.cachedAdmins.map((a) => (a.id === id ? updated : a));
    } else {
      const adms = await UserService.getAdmins();
      const found = adms.find((a) => a.id === id);
      if (found) {
        const updated = { ...found, ...data };
        await UserService.saveAdmin(updated);
        this.cachedAdmins = adms.map((a) => (a.id === id ? updated : a));
      }
    }
  }

  static async deleteAdmin(id: string): Promise<void> {
    await UserService.deleteAdmin(id);
    this.cachedAdmins = this.cachedAdmins.filter((a) => a.id !== id);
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
    this.initListeners();
    return this.cachedAppTexts;
  }

  static async saveAppTexts(texts: AppCustomTexts): Promise<void> {
    this.cachedAppTexts = texts;
    await SettingsService.saveAppTexts(texts);
  }

  // Branding Settings
  static getAppBranding(): AppBranding {
    this.initListeners();
    return this.cachedAppBranding;
  }

  static async saveAppBranding(branding: AppBranding): Promise<void> {
    this.cachedAppBranding = branding;
    await SettingsService.saveAppBranding(branding);
  }

  // Telegram Settings
  static getTelegramSettings(): TelegramSettings {
    this.initListeners();
    return this.cachedTelegramSettings;
  }

  static async saveTelegramSettings(settings: TelegramSettings): Promise<void> {
    this.cachedTelegramSettings = settings;
    await SettingsService.saveTelegramSettings(settings);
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
