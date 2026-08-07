import { getDefaultTextsMap } from './lib/textCatalog';

export type UserRole = 'admin' | 'captain';

export interface AdminUser {
  id: string;
  username: string;
  password: string;
  fullName: string;
  role: 'admin';
  createdAt: string;
}

export interface CaptainUser {
  id: string;
  username: string;
  password: string;
  fullName: string;
  allowedBranches: string[]; // branch IDs or ['ALL']
  active: boolean;
  createdAt: string;
}

export type DeviceType = 'timer' | 'quick_game';

export interface GameDevice {
  id: string;
  name: string;
  imageUrl?: string;
  deviceType: DeviceType;
  category: 'Timer' | 'Quick Game' | string;
  active: boolean;
  isPaused: boolean;
  isStaffMode: boolean;
  staffReason?: string;
  staffNotes?: string;
  count: number;
  time: number; // remaining seconds
  initialMinutes: number;
  endTime: number | null; // ms timestamp
  lastCountedMinute: number;
  priceOverride?: number;
  lastQuickGameAt?: string;
}

export interface BranchInfo {
  id: string;
  name: string;
  accessCode: string;
  chatId: string;
  telegramToken: string;
  price: number; // default 120 EGP
  standardMinutes: number; // default 10 mins
  manualAdjustment: number;
  createdAt?: string | number;
  updatedAt?: number;
  updatedBy?: string;
  deviceId?: string;
  version?: number;
}

export interface ActivityLog {
  id: string;
  timestamp: string; // ISO date
  action: string;
  branchId: string;
  branchName: string;
  userId: string;
  userName: string;
  role: string;
  deviceId?: string;
  deviceName?: string;
  details?: string;
  notes?: string;
  // Backward compatibility optional fields
  dateStr?: string;
  timeStr?: string;
  user?: string;
  oldValue?: string;
  newValue?: string;
}

export interface AppCustomTexts {
  appName: string;
  appSubtitle: string;
  loginButtonText: string;
  codePlaceholder: string;
  startGameLabel: string;
  pauseGameLabel: string;
  resumeGameLabel: string;
  stopGameLabel: string;
  cancelGameLabel: string;
  switchGameLabel: string;
  staffModeLabel: string;
  shiftEndButtonText: string;
  adminDashboardTitle: string;
  voiceAlert60s: string;
  voiceAlert30s: string;
  voiceAlertFinished: string;
  // Custom Excel & Report Titles
  dailySheetTitle?: string;
  weeklySheetTitle?: string;
  monthlySheetTitle?: string;
  captainMonthlySheetTitle?: string;
  captainQuarterlySheetTitle?: string;
  captainYearlySheetTitle?: string;
  // Customizable Report Names
  gameDailyReportTitle?: string;
  gameWeeklyReportTitle?: string;
  gameMonthlyReportTitle?: string;
  captainDailyReportTitle?: string;
  captainMonthlyReportTitle?: string;
  captainQuarterlyReportTitle?: string;
  captainYearlyReportTitle?: string;
  [key: string]: string | undefined;
}

export interface ShiftArchive {
  id: string;
  branchId: string;
  branchName: string;
  closedBy: string;
  closedAt: string; // ISO String
  startDate: string;
  endDate: string;
  totalRevenue: number;
  totalSessions: number;
  timerSessionsCount?: number;
  quickGameClicksCount?: number;
  totalGameCount: number;
  cancelledSessions: number;
  cancellationReasons: Record<string, number>;
  staffSessions: number;
  runningSessions: number;
}

export interface AppBranding {
  appName: string;
  appSubtitle: string;
  appIconUrl: string;
  splashLogoUrl: string;
  loginLogoUrl: string;
  primaryColor: string; // default #8B0000 (Deep Red)
  accentColor: string;  // default #B71C1C (Crimson Red)
  bgImageUrl?: string;
  backgroundColor: string; // default #0D0D0D (Matte Black)
}

export interface TelegramSettings {
  enabled: boolean;
  botToken: string;
  chatId: string;
  notifyOnLogs: boolean;
  parseMode: 'HTML' | 'MarkdownV2';
  autoCommandsEnabled: boolean;
}

export type SyncEntityType = 'branches' | 'games' | 'captains' | 'admins' | 'branding' | 'texts' | 'telegram' | 'logs';

export interface SyncJob {
  id: string;
  entity: SyncEntityType;
  action: 'UPSERT' | 'DELETE';
  entityId?: string;
  payload: any;
  timestamp: number;
  status: 'PENDING' | 'SYNCING' | 'COMPLETED' | 'FAILED' | 'CONFLICT_RESOLVED';
  retryCount: number;
  error?: string;
}

export interface SyncStatusReport {
  isOnline: boolean;
  firebaseInitialized: boolean;
  pendingJobsCount: number;
  completedJobsCount: number;
  failedJobsCount: number;
  conflictsResolvedCount: number;
  lastSyncTimestamp: number | null;
  lastError: string | null;
}

export const DEFAULT_TELEGRAM_SETTINGS: TelegramSettings = {
  enabled: true,
  botToken: '',
  chatId: '',
  notifyOnLogs: true,
  parseMode: 'HTML',
  autoCommandsEnabled: true,
};

export const DEFAULT_APP_BRANDING: AppBranding = {
  appName: 'RAVA',
  appSubtitle: 'GAMING & ENTERTAINMENT CENTER',
  appIconUrl: '',
  splashLogoUrl: '',
  loginLogoUrl: '',
  primaryColor: '#8B0000',
  accentColor: '#8B0000',
  bgImageUrl: '',
  backgroundColor: '#FFFFFF',
};

export const DEFAULT_APP_TEXTS: AppCustomTexts = {
  ...getDefaultTextsMap(),
  appName: 'RAVA',
  appSubtitle: 'GAMING & ENTERTAINMENT CENTER',
  loginButtonText: 'دخول النظام / LOGIN',
  codePlaceholder: 'أدخل كود الفرع للشيفت أو كود الأدمن',
  startGameLabel: 'بدء الجلسة',
  pauseGameLabel: 'إيقاف مؤقت',
  resumeGameLabel: 'استئناف',
  stopGameLabel: 'إيقاف وإنهاء',
  cancelGameLabel: 'إلغاء الجلسة',
  switchGameLabel: 'تبديل الجهاز',
  staffModeLabel: 'تفعيل وضع الاستاف',
  shiftEndButtonText: 'إنهاء الشيفت وتصفير العدادات',
  adminDashboardTitle: 'لوحة تحكم الأدمن الشاملة',
  voiceAlert60s: '60 seconds remaining',
  voiceAlert30s: '30 seconds remaining',
  voiceAlertFinished: 'game session finished',
  dailySheetTitle: 'Daily Checkpoint',
  weeklySheetTitle: 'Weekly Report',
  monthlySheetTitle: 'Monthly Report',
  captainMonthlySheetTitle: 'Captain Monthly',
  captainQuarterlySheetTitle: 'Captain Quarterly',
  captainYearlySheetTitle: 'Captain Yearly',
  gameDailyReportTitle: 'تقرير الألعاب اليومي',
  gameWeeklyReportTitle: 'تقرير الألعاب الأسبوعي',
  gameMonthlyReportTitle: 'تقرير الألعاب الشهري',
  captainDailyReportTitle: 'تقرير الكابتن اليومي',
  captainMonthlyReportTitle: 'تقرير الكابتن الشهري',
  captainQuarterlyReportTitle: 'تقرير الكابتن الربع سنوي',
  captainYearlyReportTitle: 'تقرير الكابتن السنوي',
};
