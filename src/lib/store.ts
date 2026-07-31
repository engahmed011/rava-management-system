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
import { LogService } from '../services/LogService';
import { FirebaseSyncService } from '../services/FirebaseSyncService';
import { BranchSyncManager } from '../firebase/BranchSyncManager';

const STORE_KEY_BRANCHES = 'rava_branches_v2';
const STORE_KEY_GAMES = 'rava_games_v2'; // Record<branchId, GameDevice[]>
const STORE_KEY_LOGS = 'rava_activity_logs_v2';
const STORE_KEY_TEXTS = 'rava_app_texts_v2';
const STORE_KEY_BRANDING = 'rava_app_branding_v3';
const STORE_KEY_CAPTAINS = 'rava_captains_v2';
const STORE_KEY_ADMINS = 'rava_admins_v2';
const STORE_KEY_TELEGRAM = 'rava_telegram_config_v1';
const STORE_KEY_SHIFT_ARCHIVES = 'rava_shift_archives_v2';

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
  // Load branches
  static getBranches(): BranchInfo[] {
    const raw = localStorage.getItem(STORE_KEY_BRANCHES);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.warn('Failed to parse branches:', e);
      }
    }
    this.saveBranches(INITIAL_BRANCHES);
    return INITIAL_BRANCHES;
  }

  static saveBranches(branches: BranchInfo[]): void {
    console.log('[LOCAL STORAGE] Saving...');
    localStorage.setItem(STORE_KEY_BRANCHES, JSON.stringify(branches));
    console.log('[LOCAL STORAGE] Saved Successfully');
    console.log('[LOCAL STORAGE] Reloading...');
    try {
      FirebaseSyncService.enqueueSyncJob('branches', 'UPSERT', 'all_branches', branches);
    } catch (e) {
      console.warn('Failed to enqueue branch sync job:', e);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  static addBranch(branch: BranchInfo): BranchInfo[] {
    const current = this.getBranches();
    const updated = [...current, branch];
    this.saveBranches(updated);

    // Sync to Firestore via BranchSyncManager
    BranchSyncManager.getInstance().syncAddBranch(branch);

    // Initialize default games/sessions collection for new branch
    const defaultGames: GameDevice[] = [
      {
        id: `${branch.id}_dev_1`,
        name: 'PS5 Room 01 (VIP)',
        category: 'PS5',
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
        name: 'PS5 Room 02',
        category: 'PS5',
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
        name: 'Racing Rig 01',
        category: 'Car',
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
        name: 'Moto Simulator 01',
        category: 'Motor',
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

    this.saveGamesForBranch(branch.id, defaultGames);
    return updated;
  }

  static updateBranch(branch: BranchInfo): BranchInfo[] {
    const current = this.getBranches();
    const updated = current.map((b) => (b.id === branch.id ? branch : b));
    this.saveBranches(updated);
    BranchSyncManager.getInstance().syncEditBranch(branch);
    return updated;
  }

  static deleteBranch(branchId: string): BranchInfo[] {
    console.log('[DEBUG] Delete button clicked');
    console.log('[DEBUG] Branch ID =', branchId);
    console.log('[DEBUG] Calling deleteBranch()');
    console.log('Before Delete', localStorage.getItem(STORE_KEY_BRANCHES));
    console.log('Before Delete (RAVA_BRANCHES)', localStorage.getItem('RAVA_BRANCHES'));

    try {
      // 1. Get current branches and locate target
      const current = this.getBranches();
      console.log('[DEBUG] currentBranches before delete =', current);
      const targetBranch = current.find((b) => b.id === branchId);

      if (!targetBranch) {
        console.warn('[DEBUG] Branch not found in RavaStore:', branchId);
      } else {
        console.log('[DEBUG] Branch found =', targetBranch.name);
      }

      // Filter out deleted branch from branch list
      const updated = current.filter((b) => b.id !== branchId);
      this.saveBranches(updated);
      BranchSyncManager.getInstance().syncDeleteBranch(branchId);
      console.log('After Delete', localStorage.getItem(STORE_KEY_BRANCHES));
      console.log('After Delete (RAVA_BRANCHES)', localStorage.getItem('RAVA_BRANCHES'));
      console.log('[DEBUG] Validation passed & Branch list updated in Local Storage. Remaining branches count =', updated.length);

      // 2. Delete ALL game sessions and devices associated with deleted branch
      console.log('[DEBUG] Removing games for branch ID =', branchId);
      const rawGames = localStorage.getItem(STORE_KEY_GAMES);
      if (rawGames) {
        try {
          const parsed = JSON.parse(rawGames);
          if (parsed[branchId]) {
            delete parsed[branchId];
            localStorage.setItem(STORE_KEY_GAMES, JSON.stringify(parsed));
            console.log('[DEBUG] Successfully removed games collection for branch', branchId);
          }
        } catch (e: any) {
          console.error('[RAVA DELETE GAMES ERROR]', e, e?.message, e?.stack);
        }
      }

      // 3. Remove/Clean up logs & reports references for this branch
      console.log('[DEBUG] Removing reports and logs for branch ID =', branchId);
      const rawLogs = localStorage.getItem(STORE_KEY_LOGS);
      if (rawLogs) {
        try {
          const parsedLogs: ActivityLog[] = JSON.parse(rawLogs);
          // Filter logs to remove branch-specific activity or keep system audit logs
          const filteredLogs = parsedLogs.filter((l) => l.branchId !== branchId);
          localStorage.setItem(STORE_KEY_LOGS, JSON.stringify(filteredLogs));
          console.log('[DEBUG] Filtered activity logs for deleted branch');
        } catch (e: any) {
          console.error('[RAVA DELETE LOGS ERROR]', e, e?.message, e?.stack);
        }
      }

      // 4. Clean up Captains references to this branch
      console.log('[DEBUG] Removing captain permissions for branch ID =', branchId);
      const captains = this.getCaptains();
      const updatedCaptains = captains.map((c) => {
        if (!c.allowedBranches || c.allowedBranches.includes('ALL')) return c;
        const filtered = c.allowedBranches.filter((id) => id !== branchId);
        return {
          ...c,
          allowedBranches: filtered.length > 0 ? filtered : ['ALL'],
        };
      });
      this.saveCaptains(updatedCaptains);
      console.log('[DEBUG] Updated captain permissions in Local Storage');

      // 5. Log the deletion activity
      console.log('[DEBUG] Saving Local Storage');
      this.addLog({
        user: 'الأدمن (System Admin)',
        branchId: branchId,
        action: 'DELETE_BRANCH',
        notes: `تم حذف فرع "${targetBranch?.name || branchId}" بجميع أجهزته وجلساته وتكوينائه نهائيًا.`,
      });

      console.log('[DEBUG] Updating UI');
      console.log('[DEBUG] Delete completed successfully');
      return updated;
    } catch (error: any) {
      console.error('[RAVA DELETE ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  // Captain Users
  static getCaptains(): CaptainUser[] {
    const raw = localStorage.getItem(STORE_KEY_CAPTAINS);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.warn('Failed to parse captains:', e);
      }
    }
    this.saveCaptains(INITIAL_CAPTAINS);
    return INITIAL_CAPTAINS;
  }

  static saveCaptains(captains: CaptainUser[]): void {
    console.log('[LOCAL STORAGE] Saving...');
    localStorage.setItem(STORE_KEY_CAPTAINS, JSON.stringify(captains));
    console.log('[LOCAL STORAGE] Saved Successfully');
    console.log('[LOCAL STORAGE] Reloading...');
    try {
      FirebaseSyncService.enqueueSyncJob('captains', 'UPSERT', 'all_captains', captains);
    } catch (e) {
      console.warn('Failed to enqueue captains sync job:', e);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  static addCaptain(data: Omit<CaptainUser, 'id' | 'createdAt'>): CaptainUser[] {
    console.log('[DEBUG] Calling RavaStore.addCaptain() with data:', data);
    try {
      const captains = this.getCaptains();
      const newCap: CaptainUser = {
        ...data,
        id: 'cap_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        createdAt: new Date().toISOString(),
      };
      const updated = [...captains, newCap];
      this.saveCaptains(updated);
      console.log('[DEBUG] Captain created successfully, new count:', updated.length);
      return updated;
    } catch (error: any) {
      console.error('[RAVA ADD CAPTAIN ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  static updateCaptain(id: string, data: Partial<CaptainUser>): CaptainUser[] {
    console.log('[DEBUG] Calling RavaStore.updateCaptain() for ID:', id, 'data:', data);
    try {
      const captains = this.getCaptains();
      const updated = captains.map((c) => (c.id === id ? { ...c, ...data } : c));
      this.saveCaptains(updated);
      console.log('[DEBUG] Captain updated successfully');
      return updated;
    } catch (error: any) {
      console.error('[RAVA UPDATE CAPTAIN ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  static deleteCaptain(id: string): CaptainUser[] {
    console.log('[DEBUG] Calling RavaStore.deleteCaptain() for ID:', id);
    try {
      const captains = this.getCaptains();
      const updated = captains.filter((c) => c.id !== id);
      this.saveCaptains(updated);
      console.log('[DEBUG] Captain deleted successfully, remaining count:', updated.length);
      return updated;
    } catch (error: any) {
      console.error('[RAVA DELETE CAPTAIN ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  // Additional Admins
  static getAdmins(): AdminUser[] {
    try {
      const raw = localStorage.getItem(STORE_KEY_ADMINS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e: any) {
      console.error('[RAVA GET ADMINS ERROR]', e, e?.message, e?.stack);
    }
    this.saveAdmins(INITIAL_ADMINS);
    return INITIAL_ADMINS;
  }

  static saveAdmins(admins: AdminUser[]): void {
    console.log('[LOCAL STORAGE] Saving...');
    try {
      localStorage.setItem(STORE_KEY_ADMINS, JSON.stringify(admins));
      console.log('[LOCAL STORAGE] Saved Successfully');
      console.log('[LOCAL STORAGE] Reloading...');
      FirebaseSyncService.enqueueSyncJob('admins', 'UPSERT', 'all_admins', admins);
    } catch (e: any) {
      console.error('[RAVA SAVE ADMINS ERROR]', e, e?.message, e?.stack);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  static addAdmin(data: Omit<AdminUser, 'id' | 'createdAt' | 'role'>): AdminUser[] {
    console.log('[DEBUG] Calling RavaStore.addAdmin() with data:', data);
    try {
      const admins = this.getAdmins();
      const newAdmin: AdminUser = {
        ...data,
        id: 'admin_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        role: 'admin',
        createdAt: new Date().toISOString(),
      };
      const updated = [...admins, newAdmin];
      this.saveAdmins(updated);
      console.log('[DEBUG] Admin created successfully, new count:', updated.length);
      return updated;
    } catch (error: any) {
      console.error('[RAVA ADD ADMIN ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  static deleteAdmin(id: string): AdminUser[] {
    console.log('[DEBUG] Calling RavaStore.deleteAdmin() for ID:', id);
    try {
      const admins = this.getAdmins();
      const updated = admins.filter((a) => a.id !== id);
      this.saveAdmins(updated);
      console.log('[DEBUG] Admin deleted successfully, remaining count:', updated.length);
      return updated;
    } catch (error: any) {
      console.error('[RAVA DELETE ADMIN ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  static updateAdmin(id: string, data: Partial<AdminUser>): AdminUser[] {
    console.log('[DEBUG] Calling RavaStore.updateAdmin() for ID:', id, 'data:', data);
    try {
      const admins = this.getAdmins();
      const updated = admins.map((a) => (a.id === id ? { ...a, ...data } : a));
      this.saveAdmins(updated);
      console.log('[DEBUG] Admin updated successfully');
      return updated;
    } catch (error: any) {
      console.error('[RAVA UPDATE ADMIN ERROR]', error, error?.message, error?.stack);
      throw error;
    }
  }

  // Load games for a specific branch
  static getGamesForBranch(branchId: string): GameDevice[] {
    const raw = localStorage.getItem(STORE_KEY_GAMES);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[branchId]) {
          return parsed[branchId];
        }
      } catch (e) {
        console.error('Failed to parse games:', e);
      }
    }
    const defaults = INITIAL_GAMES_PER_BRANCH[branchId] || INITIAL_GAMES_PER_BRANCH['branch_1'];
    this.saveGamesForBranch(branchId, defaults);
    return defaults;
  }

  static saveGamesForBranch(branchId: string, games: GameDevice[]): void {
    console.log('[LOCAL STORAGE] Saving...');
    const raw = localStorage.getItem(STORE_KEY_GAMES);
    let allGames: Record<string, GameDevice[]> = {};
    if (raw) {
      try {
        allGames = JSON.parse(raw);
      } catch (e) {
        console.error(e);
      }
    }
    allGames[branchId] = games;
    localStorage.setItem(STORE_KEY_GAMES, JSON.stringify(allGames));
    console.log('[LOCAL STORAGE] Saved Successfully');
    console.log('[LOCAL STORAGE] Reloading...');
    try {
      FirebaseSyncService.enqueueSyncJob('games', 'UPSERT', branchId, { branchId, devices: games });
    } catch (e) {
      console.warn('Failed to enqueue games sync job:', e);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  // Load all games across all branches (for admin dashboard calculations)
  static getAllGamesMap(): Record<string, GameDevice[]> {
    const raw = localStorage.getItem(STORE_KEY_GAMES);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_GAMES_PER_BRANCH;
  }

  // Activity Logs
  static getLogs(): ActivityLog[] {
    return LogService.getLogs();
  }

  static addLog(log: any): ActivityLog {
    return LogService.createLog(log);
  }

  // Custom App Texts
  static getAppTexts(): AppCustomTexts {
    const rawNew = localStorage.getItem('RAVA_TEXT_SETTINGS');
    const rawOld = localStorage.getItem(STORE_KEY_TEXTS);
    const raw = rawNew || rawOld;
    if (raw) {
      try {
        return { ...DEFAULT_APP_TEXTS, ...JSON.parse(raw) };
      } catch (e) {
        console.error(e);
      }
    }
    return DEFAULT_APP_TEXTS;
  }

  static saveAppTexts(texts: AppCustomTexts): void {
    console.log('[LOCAL STORAGE] Saving...');
    const json = JSON.stringify(texts);
    localStorage.getItem('RAVA_TEXT_SETTINGS');
    localStorage.setItem('RAVA_TEXT_SETTINGS', json);
    localStorage.setItem(STORE_KEY_TEXTS, json);
    console.log('[LOCAL STORAGE] Saved Successfully');
    console.log('[LOCAL STORAGE] Reloading...');
    try {
      FirebaseSyncService.enqueueSyncJob('texts', 'UPSERT', 'app_texts', texts);
    } catch (e) {
      console.warn('Failed to enqueue texts sync job:', e);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  // Branding Settings
  static getAppBranding(): AppBranding {
    const raw = localStorage.getItem(STORE_KEY_BRANDING);
    if (raw) {
      try {
        return { ...DEFAULT_APP_BRANDING, ...JSON.parse(raw) };
      } catch (e) {
        console.error('Failed to parse app branding:', e);
      }
    }
    return DEFAULT_APP_BRANDING;
  }

  static saveAppBranding(branding: AppBranding): void {
    console.log('[LOCAL STORAGE] Saving...');
    localStorage.setItem(STORE_KEY_BRANDING, JSON.stringify(branding));
    console.log('[LOCAL STORAGE] Saved Successfully');
    console.log('[LOCAL STORAGE] Reloading...');
    try {
      FirebaseSyncService.enqueueSyncJob('branding', 'UPSERT', 'app_branding', branding);
    } catch (e) {
      console.warn('Failed to enqueue branding sync job:', e);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  // Telegram Settings
  static getTelegramSettings(): TelegramSettings {
    const raw = localStorage.getItem(STORE_KEY_TELEGRAM);
    if (raw) {
      try {
        return { ...DEFAULT_TELEGRAM_SETTINGS, ...JSON.parse(raw) };
      } catch (e) {
        console.error('Failed to parse telegram settings:', e);
      }
    }
    return DEFAULT_TELEGRAM_SETTINGS;
  }

  static saveTelegramSettings(settings: TelegramSettings): void {
    console.log('[LOCAL STORAGE] Saving...');
    localStorage.setItem(STORE_KEY_TELEGRAM, JSON.stringify(settings));
    console.log('[LOCAL STORAGE] Saved Successfully');
    console.log('[LOCAL STORAGE] Reloading...');
    try {
      FirebaseSyncService.enqueueSyncJob('telegram', 'UPSERT', 'telegram_settings', settings);
    } catch (e) {
      console.warn('Failed to enqueue telegram sync job:', e);
    }
    console.log('[LOCAL STORAGE] Reload Complete');
  }

  // Shift Archives
  static getShiftArchives(branchId?: string): ShiftArchive[] {
    const raw = localStorage.getItem(STORE_KEY_SHIFT_ARCHIVES);
    if (raw) {
      try {
        const archives: ShiftArchive[] = JSON.parse(raw);
        if (Array.isArray(archives)) {
          if (branchId && branchId !== 'ALL') {
            return archives.filter((a) => a.branchId === branchId);
          }
          return archives;
        }
      } catch (e) {
        console.error('Failed to parse shift archives:', e);
      }
    }
    return [];
  }

  static addShiftArchive(archive: ShiftArchive): ShiftArchive[] {
    const current = this.getShiftArchives();
    const updated = [archive, ...current].slice(0, 100);
    try {
      localStorage.setItem(STORE_KEY_SHIFT_ARCHIVES, JSON.stringify(updated));
    } catch (e) {
      console.warn('[RavaStore] Failed to save shift archives to localStorage:', e);
    }
    return updated;
  }
}
