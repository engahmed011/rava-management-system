import React, { useState, useRef, useEffect } from 'react';
import {
  Building2,
  X,
  Plus,
  Trash2,
  Key,
  DollarSign,
  Clock,
  Send,
  UserPlus,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  Upload,
  Palette,
  Image as ImageIcon,
  RefreshCw,
  Sliders,
  Sparkles,
  Edit3,
  Save,
  AlertCircle,
  Check,
  FileSpreadsheet,
  Download,
  Calendar,
  Layers,
  CloudUpload,
  Database,
  Wifi,
  WifiOff,
  FileText,
} from 'lucide-react';
import { BranchInfo, CaptainUser, AdminUser, AppBranding, GameDevice, TelegramSettings, SyncStatusReport, AppCustomTexts } from '../types';
import { compressImage } from '../lib/imageUtils';
import { RavaStore } from '../lib/store';
import { LogService } from '../services/LogService';
import { CaptainService } from '../services/CaptainService';
import { UserService } from '../services/UserService';
import { SettingsService } from '../services/SettingsService';
import { ExcelExportService, ExportScope } from '../services/ExcelExportService';
import { ExcelReportView } from './ExcelReportModal';
import { TelegramService } from '../services/TelegramService';
import { FirebaseSyncService } from '../services/FirebaseSyncService';
import { RavaLogo } from './RavaLogo';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { DynamicTextManagement } from './DynamicTextManagement';

interface AdminSettingsModalProps {
  initialTab?: 'branches' | 'branding' | 'captains' | 'admins' | 'texts' | 'reports' | 'telegram' | 'sync';
  branches: BranchInfo[];
  currentBranchId: string;
  allGamesMap: Record<string, GameDevice[]>;
  branding?: AppBranding;
  appTexts?: AppCustomTexts;
  adminUser?: string;
  adminUserId?: string;
  onSaveBranches: (updated: BranchInfo[]) => void;
  onSaveGamesForBranch: (branchId: string, games: GameDevice[]) => void;
  onSaveBranding: (branding: AppBranding) => void;
  onSaveAppTexts?: (texts: AppCustomTexts) => void;
  onDeleteBranch?: (branchId: string, updatedBranches: BranchInfo[]) => void;
  onClose: () => void;
}

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({
  initialTab = 'branches',
  branches = [],
  currentBranchId,
  allGamesMap,
  branding,
  appTexts,
  adminUser = 'Super Admin',
  adminUserId = 'admin_master',
  onSaveBranches,
  onSaveGamesForBranch,
  onSaveBranding,
  onSaveAppTexts,
  onDeleteBranch,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'branches' | 'branding' | 'captains' | 'admins' | 'texts' | 'reports' | 'telegram' | 'sync'>(initialTab);
  const [appTextsState, setAppTextsState] = useState<AppCustomTexts>(() => appTexts || RavaStore.getAppTexts());

  const handleSaveAppTextsInternal = (updated: AppCustomTexts) => {
    RavaStore.saveAppTexts(updated);
    setAppTextsState(updated);
    if (onSaveAppTexts) {
      onSaveAppTexts(updated);
    }
  };

  // Firebase Sync State
  const [syncReport, setSyncReport] = useState<SyncStatusReport & { queue: any[] }>(() => FirebaseSyncService.getSyncReport());
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const refreshSyncReport = () => {
    setSyncReport(FirebaseSyncService.getSyncReport());
  };

  const handleManualSyncNow = async () => {
    setIsManualSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await FirebaseSyncService.triggerManualSync();
      setSyncReport(res);
      setSyncFeedback('✅ اكتملت عملية المزامنة مع كلاود Firebase بنجاح!');
    } catch (e: any) {
      setSyncFeedback(`❌ فشلت عملية المزامنة: ${e?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsManualSyncing(false);
      setTimeout(() => setSyncFeedback(null), 5000);
    }
  };

  const handleClearCompletedSyncJobs = () => {
    FirebaseSyncService.clearCompletedJobs();
    refreshSyncReport();
    setSyncFeedback('🧹 تم تنظيف مهام المزامنة المكتملة.');
    setTimeout(() => setSyncFeedback(null), 4000);
  };

  // Branch Management State
  const [branchList, setBranchList] = useState<BranchInfo[]>(branches || []);

  // Synchronize branchList with branches prop if branches updates in parent
  React.useEffect(() => {
    setBranchList(branches || []);
  }, [branches]);

  console.log('[DEBUG RENDER AdminSettingsModal] currentBranches =', branchList);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(currentBranchId || (branches && branches[0]?.id) || '');
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');

  // Captains State
  const [captains, setCaptains] = useState<CaptainUser[]>(() => RavaStore.getCaptains());
  const [newCapFullName, setNewCapFullName] = useState('');
  const [newCapUsername, setNewCapUsername] = useState('');
  const [newCapPassword, setNewCapPassword] = useState('');
  const [selectedCapBranches, setSelectedCapBranches] = useState<string[]>(['ALL']);

  // Captain Editing State
  const [editingCaptainId, setEditingCaptainId] = useState<string | null>(null);
  const [editCapFullName, setEditCapFullName] = useState('');
  const [editCapUsername, setEditCapUsername] = useState('');
  const [editCapPassword, setEditCapPassword] = useState('');
  const [editCapBranches, setEditCapBranches] = useState<string[]>(['ALL']);

  // Admins State
  const [admins, setAdmins] = useState<AdminUser[]>(() => RavaStore.getAdmins());
  const [newAdminFullName, setNewAdminFullName] = useState('');
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');

  // Admin Editing State
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [editAdminFullName, setEditAdminFullName] = useState('');
  const [editAdminUsername, setEditAdminUsername] = useState('');
  const [editAdminPassword, setEditAdminPassword] = useState('');

  // Processing & Feedback Banner State
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Excel Report State in Settings
  const [reportScope, setReportScope] = useState<ExportScope>('current_shift');
  const [reportBranchId, setReportBranchId] = useState<string>('ALL');
  const todayStr = new Date().toISOString().split('T')[0];
  const [reportStartDate, setReportStartDate] = useState<string>(todayStr);
  const [reportEndDate, setReportEndDate] = useState<string>(todayStr);
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);
  const [userFeedbackMsg, setUserFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Telegram Integration State
  const [telegramSettings, setTelegramSettings] = useState<TelegramSettings>(() => TelegramService.getSettings());
  const [tgBotToken, setTgBotToken] = useState<string>(telegramSettings.botToken);
  const [tgChatId, setTgChatId] = useState<string>(telegramSettings.chatId);
  const [tgEnabled, setTgEnabled] = useState<boolean>(telegramSettings.enabled);
  const [tgNotifyOnLogs, setTgNotifyOnLogs] = useState<boolean>(telegramSettings.notifyOnLogs);

  const [testCmd, setTestCmd] = useState<string>('/today');
  const [commandResultOutput, setCommandResultOutput] = useState<string>('');
  const [isTestingTgConnection, setIsTestingTgConnection] = useState<boolean>(false);
  const [isExecutingCmd, setIsExecutingCmd] = useState<boolean>(false);
  const [tgFeedbackMsg, setTgFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Realtime subscriptions for captains, admins, and telegram settings
  useEffect(() => {
    const unsubCap = CaptainService.subscribeCaptains((capList) => {
      if (capList && capList.length > 0) {
        setCaptains(capList);
      }
    });
    const unsubAdm = UserService.subscribeAdmins((adminList) => {
      if (adminList && adminList.length > 0) {
        setAdmins(adminList);
      }
    });
    const unsubTg = SettingsService.subscribeTelegramSettings((tg) => {
      if (tg) {
        setTelegramSettings(tg);
        setTgBotToken(tg.botToken || '');
        setTgChatId(tg.chatId || '');
        setTgEnabled(tg.enabled);
        setTgNotifyOnLogs(tg.notifyOnLogs);
      }
    });

    return () => {
      unsubCap();
      unsubAdm();
      unsubTg();
    };
  }, []);

  // Save Telegram Config
  const handleSaveTelegramConfig = async () => {
    setIsSavingUser(true);
    const updated: TelegramSettings = {
      ...telegramSettings,
      botToken: tgBotToken.trim(),
      chatId: tgChatId.trim(),
      enabled: tgEnabled,
      notifyOnLogs: tgNotifyOnLogs,
    };
    try {
      await SettingsService.saveTelegramSettings(updated);
      TelegramService.saveSettings(updated);
      setTelegramSettings(updated);

      LogService.createLog({
        action: 'UPDATE_TELEGRAM_SETTINGS',
        branchId: selectedBranchId,
        branchName: branchList.find((b) => b.id === selectedBranchId)?.name || '',
        userId: adminUserId,
        userName: adminUser,
        role: 'admin',
        details: `Telegram settings updated. Bot enabled: ${tgEnabled}`,
        notes: `تم حفظ إعدادات البوت Telegram وتفعيل التنبيهات: ${tgEnabled ? 'نعم' : 'لا'}`,
      });

      setTgFeedbackMsg({ type: 'success', text: 'تم حفظ إعدادات Telegram بنجاح!' });
    } catch (err: any) {
      console.error('[TELEGRAM CONFIG SAVE ERROR]', err);
      setTgFeedbackMsg({ type: 'error', text: `فشل حفظ إعدادات Telegram: ${err?.message || 'خطأ غير معروف'}` });
    } finally {
      setIsSavingUser(false);
      setTimeout(() => setTgFeedbackMsg(null), 4000);
    }
  };

  // Test Telegram Connection
  const handleTestTgConnection = async () => {
    setIsTestingTgConnection(true);
    setTgFeedbackMsg(null);

    const testMsg =
      `🧪 <b>[إشعار تجريبي من نظام RAVA]</b>\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `✅ تم الاتصال ببوت Telegram بنجاح!\n` +
      `👤 <b>المشرف:</b> ${adminUser}\n` +
      `🕒 <b>الوقت:</b> <code>${new Date().toLocaleString('ar-EG')}</code>\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `<i>نظام الإشعارات الآلية يعمل بنجاح وكفاءة.</i>`;

    const res = await TelegramService.sendMessage(testMsg, tgBotToken, tgChatId);
    setIsTestingTgConnection(false);

    if (res.ok) {
      setTgFeedbackMsg({ type: 'success', text: '✅ تم إرسال رسالة تجريبية بنجاح إلى قناة Telegram!' });
    } else {
      setTgFeedbackMsg({
        type: 'error',
        text: `❌ فشل الاتصال ببوت Telegram: ${res.description || 'تأكد من صحة التوكين ومعرف القناة'}`,
      });
    }
  };

  // Run Telegram Command
  const handleRunTgCommand = async () => {
    setIsExecutingCmd(true);
    try {
      const output = await TelegramService.processCommand(testCmd, selectedBranchId);
      setCommandResultOutput(output);
    } catch (e: any) {
      setCommandResultOutput(`❌ حدث خطأ أثناء تنفيذ الأمر: ${e?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsExecutingCmd(false);
    }
  };

  // Branding Customization State
  const [brandingState, setBrandingState] = useState<AppBranding>(
    branding || {
      appName: 'RAVA',
      appSubtitle: 'GAMING & ENTERTAINMENT CENTER',
      appIconUrl: '',
      splashLogoUrl: '',
      loginLogoUrl: '',
      primaryColor: '#8B0000',
      accentColor: '#8B0000',
      bgImageUrl: '',
      backgroundColor: '#FFFFFF',
    }
  );
  const [isSavingBranding, setIsSavingBranding] = useState<boolean>(false);
  const [brandingFeedbackMsg, setBrandingFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Confirm Delete Modal States
  const [deleteConfirmBranch, setDeleteConfirmBranch] = useState<BranchInfo | null>(null);
  const [deleteConfirmCaptain, setDeleteConfirmCaptain] = useState<CaptainUser | null>(null);
  const [deleteConfirmAdmin, setDeleteConfirmAdmin] = useState<AdminUser | null>(null);

  const appLogoInputRef = useRef<HTMLInputElement>(null);

  // Branding Upload (Draft Mode)
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetField: keyof AppBranding) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setBrandingFeedbackMsg({ type: 'error', text: 'حجم اللوجو كبير جداً، يرجى اختيار ملف أقل من 15 ميجابايت' });
        return;
      }
      try {
        const compressed = await compressImage(file, 300, 300, 0.65);
        setBrandingState((prev) => ({ ...prev, [targetField]: compressed }));
      } catch {
        setBrandingFeedbackMsg({ type: 'error', text: 'حدث خطأ أثناء معالجة صورة اللوجو' });
      }
    }
  };

  const handleUpdateBrandingField = (field: keyof AppBranding, val: string) => {
    setBrandingState((prev) => ({ ...prev, [field]: val }));
  };

  // Explicit Save Branding
  const handleSaveBrandingSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBranding(true);
    setBrandingFeedbackMsg(null);
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    try {
      RavaStore.saveAppBranding(brandingState);
      onSaveBranding(brandingState);

      LogService.createLog({
        action: 'BRANDING_UPDATE',
        branchId: selectedBranchId,
        branchName: branchList.find((b) => b.id === selectedBranchId)?.name || '',
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Updated app branding settings. App name: "${brandingState.appName}"`,
        notes: `تم حفظ وتحديث الهوية واللوجو للنظام بنجاح (${brandingState.appName})`,
      });

      setBrandingFeedbackMsg({ type: 'success', text: 'تم حفظ وتطبيق الهوية واللوجو بنجاح!' });
      setTimeout(() => setBrandingFeedbackMsg(null), 4000);
    } catch (err: any) {
      console.error('[SAVE BRANDING ERROR]', err);
      setBrandingFeedbackMsg({ type: 'error', text: `حدث خطأ أثناء حفظ الهوية: ${err?.message || 'خطأ غير معروف'}` });
    } finally {
      setIsSavingBranding(false);
    }
  };

  // Active Branch Edit Form State (Draft State)
  const activeBranch = (branchList || []).find((b) => b.id === selectedBranchId) || (branchList || [])[0];

  const [branchDraft, setBranchDraft] = useState<BranchInfo>(() => ({
    id: activeBranch?.id || '',
    name: activeBranch?.name || '',
    accessCode: activeBranch?.accessCode || '',
    chatId: activeBranch?.chatId || '',
    telegramToken: activeBranch?.telegramToken || '',
    price: activeBranch?.price ?? 120,
    standardMinutes: activeBranch?.standardMinutes ?? 10,
    manualAdjustment: activeBranch?.manualAdjustment ?? 0,
  }));

  const [isSavingBranch, setIsSavingBranch] = useState<boolean>(false);
  const [branchFeedbackMsg, setBranchFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Synchronize draft when selectedBranchId changes or branchList updates
  React.useEffect(() => {
    if (activeBranch) {
      setBranchDraft({
        id: activeBranch.id,
        name: activeBranch.name,
        accessCode: activeBranch.accessCode,
        chatId: activeBranch.chatId || '',
        telegramToken: activeBranch.telegramToken || '',
        price: activeBranch.price,
        standardMinutes: activeBranch.standardMinutes,
        manualAdjustment: activeBranch.manualAdjustment || 0,
      });
      setBranchFeedbackMsg(null);
    }
  }, [selectedBranchId, branchList]);

  // Handle Draft Branch Field Changes
  const handleUpdateBranchDraft = (field: keyof BranchInfo, val: any) => {
    setBranchDraft((prev) => ({ ...prev, [field]: val }));
  };

  // Explicit Save Branch Settings
  const handleSaveBranchSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranch) return;

    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    // Validation
    const trimmedName = branchDraft.name.trim();
    const trimmedCode = branchDraft.accessCode.trim();
    const validPrice = Math.max(0, Number(branchDraft.price) || 0);
    const validMinutes = Math.max(1, Number(branchDraft.standardMinutes) || 10);

    if (!trimmedName || !trimmedCode) {
      setBranchFeedbackMsg({ type: 'error', text: 'يرجى كتابة اسم الفرع وكود الدخول بشكل صحيح!' });
      return;
    }

    setIsSavingBranch(true);
    setBranchFeedbackMsg(null);

    try {
      const updatedBranch: BranchInfo = {
        ...activeBranch,
        name: trimmedName,
        accessCode: trimmedCode,
        price: validPrice,
        standardMinutes: validMinutes,
        chatId: branchDraft.chatId ? branchDraft.chatId.trim() : '',
        telegramToken: branchDraft.telegramToken ? branchDraft.telegramToken.trim() : '',
      };

      const updatedList = RavaStore.updateBranch(updatedBranch);
      setBranchList(updatedList);
      onSaveBranches(updatedList);

      LogService.createLog({
        action: 'BRANCH_UPDATE',
        branchId: updatedBranch.id,
        branchName: updatedBranch.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Updated branch settings for "${updatedBranch.name}". Price: ${validPrice} EGP, Standard Minutes: ${validMinutes}`,
        notes: `تم حفظ تعديلات وأسعار فرع (${updatedBranch.name}) بنجاح. السعر: EGP ${validPrice} - الوقت: ${validMinutes} دقيقة`,
      });

      setBranchFeedbackMsg({ type: 'success', text: `تم حفظ إعدادات وأسعار فرع "${updatedBranch.name}" بنجاح!` });
      setTimeout(() => setBranchFeedbackMsg(null), 4000);
    } catch (err: any) {
      console.error('[SAVE BRANCH ERROR]', err);
      setBranchFeedbackMsg({ type: 'error', text: `حدث خطأ أثناء حفظ بيانات الفرع: ${err?.message || 'خطأ غير معروف'}` });
    } finally {
      setIsSavingBranch(false);
    }
  };

  // 1. ADD BRANCH
  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    if (!newBranchName.trim() || !newBranchCode.trim()) {
      const errorMsg = 'يرجى إدخال اسم الفرع وكود الدخول الخاص به!';
      console.error('[BRANCH_CREATE_ERROR]', errorMsg);
      LogService.createLog({
        action: 'BRANCH_ERROR',
        branchId: '',
        branchName: newBranchName.trim() || '',
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation failed for Create Branch: ${errorMsg}`,
        notes: `فشل إنشاء الفرع: ${errorMsg}`,
      });
      setBranchFeedbackMsg({ type: 'error', text: errorMsg });
      return;
    }

    const newId = 'branch_' + Date.now();
    const createdBranch: BranchInfo = {
      id: newId,
      name: newBranchName.trim(),
      accessCode: newBranchCode.trim(),
      chatId: '',
      telegramToken: '',
      price: 120,
      standardMinutes: 10,
      manualAdjustment: 0,
    };

    try {
      // Store branch and generate default game sessions
      const updatedBranches = RavaStore.addBranch(createdBranch);
      setBranchList(updatedBranches);
      onSaveBranches(updatedBranches);

      // Get newly initialized games and update state map
      const newGames = RavaStore.getGamesForBranch(newId);
      onSaveGamesForBranch(newId, newGames);

      // Log BRANCH_CREATE
      LogService.createLog({
        action: 'BRANCH_CREATE',
        branchId: newId,
        branchName: createdBranch.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Branch "${createdBranch.name}" created with access code "${createdBranch.accessCode}"`,
        notes: `تم إنشاء فرع جديد (${createdBranch.name}) كود الدخول (${createdBranch.accessCode})`,
      });

      setSelectedBranchId(newId);
      setNewBranchName('');
      setNewBranchCode('');
      setBranchFeedbackMsg({ type: 'success', text: `تم إنشاء فرع "${createdBranch.name}" بنجاح!` });
    } catch (error: any) {
      const errorMsg = error?.message || 'Unknown error occurred while creating branch';
      const stack = error?.stack || '';
      console.error('[BRANCH_CREATE_ERROR]', error);
      LogService.createLog({
        action: 'BRANCH_ERROR',
        branchId: newId,
        branchName: createdBranch.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Error creating branch: ${errorMsg}`,
        notes: `فشل إنشاء الفرع: ${errorMsg}\nStack: ${stack}`,
      });
      setBranchFeedbackMsg({ type: 'error', text: `حدث خطأ أثناء إنشاء الفرع: ${errorMsg}` });
    }
  };

  // 2. DELETE BRANCH
  const handleDeleteBranch = (id: string) => {
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    if (branchList.length <= 1) {
      const errorMsg = 'لا يمكن حذف الفرع الوحيد في النظام!';
      console.error('[BRANCH_DELETE_ERROR]', errorMsg);
      LogService.createLog({
        action: 'BRANCH_ERROR',
        branchId: id,
        branchName: branchList.find((b) => b.id === id)?.name || id,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Failed to delete branch: ${errorMsg}`,
        notes: `فشل حذف الفرع: ${errorMsg}`,
      });
      setBranchFeedbackMsg({ type: 'error', text: errorMsg });
      return;
    }

    const target = branchList.find((b) => b.id === id);
    if (!target) return;

    setDeleteConfirmBranch(target);
  };

  const executeDeleteBranch = (id: string) => {
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';
    const target = branchList.find((b) => b.id === id);
    if (!target) return;

    try {
      const devicesCount = (allGamesMap[id] || RavaStore.getGamesForBranch(id) || []).length;
      const allCaptains = RavaStore.getCaptains();
      const assignedCaptainsCount = allCaptains.filter(
        (c) => c.allowedBranches.includes('ALL') || c.allowedBranches.includes(id)
      ).length;

      RavaStore.deleteBranch(id);
      const updatedBranches = branchList.filter((b) => b.id !== id);
      setBranchList(updatedBranches);

      if (onDeleteBranch) {
        onDeleteBranch(id, updatedBranches);
      } else {
        onSaveBranches(updatedBranches);
      }

      if (updatedBranches.length > 0) {
        setSelectedBranchId(updatedBranches[0].id);
      }

      LogService.createLog({
        action: 'BRANCH_DELETE',
        branchId: id,
        branchName: target.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Deleted branch "${target.name}". Number of devices: ${devicesCount}, Assigned captains: ${assignedCaptainsCount}`,
        notes: `تم حذف فرع (${target.name}) - عدد الأجهزة: ${devicesCount} - عدد الكباتن المخصصين: ${assignedCaptainsCount}`,
      });

      setBranchFeedbackMsg({ type: 'success', text: `تم حذف فرع "${target.name}" بجميع بياناته وأجهزته وجلساته بنجاح!` });
    } catch (error: any) {
      const errorMsg = error?.message || 'Unknown error occurred while deleting branch';
      console.error('[BRANCH_DELETE_ERROR]', error);
      LogService.createLog({
        action: 'BRANCH_ERROR',
        branchId: id,
        branchName: target.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Error deleting branch: ${errorMsg}`,
        notes: `فشل حذف الفرع: ${errorMsg}`,
      });
      setBranchFeedbackMsg({ type: 'error', text: `حدث خطأ أثناء حذف الفرع: ${errorMsg}` });
    } finally {
      setDeleteConfirmBranch(null);
    }
  };

  // Update Branch Settings
  const handleUpdateBranchField = (field: keyof BranchInfo, val: any) => {
    const target = branchList.find((b) => b.id === selectedBranchId);
    if (!target) return;
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    const oldValue = target[field];
    if (oldValue === val) return; // No change

    try {
      const updatedBranch = { ...target, [field]: val };
      const updatedList = RavaStore.updateBranch(updatedBranch);
      setBranchList(updatedList);
      onSaveBranches(updatedList);

      // Log BRANCH_UPDATE
      LogService.createLog({
        action: 'BRANCH_UPDATE',
        branchId: target.id,
        branchName: updatedBranch.name || target.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Updated field "${String(field)}" on branch "${target.name}". Previous: "${oldValue}", New: "${val}"`,
        notes: `تحديث حقل (${String(field)}) للفرع (${updatedBranch.name}): القيمة السابقة (${oldValue}) -> القيمة الجديدة (${val})`,
        oldValue: String(oldValue),
        newValue: String(val),
      });
    } catch (error: any) {
      const errorMsg = error?.message || 'Unknown error occurred while updating branch';
      const stack = error?.stack || '';
      console.error('[BRANCH_UPDATE_ERROR]', error);
      LogService.createLog({
        action: 'BRANCH_ERROR',
        branchId: target.id,
        branchName: target.name,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Error updating branch field "${String(field)}": ${errorMsg}`,
        notes: `فشل تعديل الفرع (${target.name}): ${errorMsg}\nStack: ${stack}`,
      });
    }
  };

  // 3. CAPTAINS MANAGEMENT
  const handleToggleCapBranchSelection = (branchId: string) => {
    if (branchId === 'ALL') {
      setSelectedCapBranches(['ALL']);
      return;
    }
    let updated = selectedCapBranches.filter((b) => b !== 'ALL');
    if (updated.includes(branchId)) {
      updated = updated.filter((b) => b !== branchId);
    } else {
      updated.push(branchId);
    }
    if (updated.length === 0) {
      updated = ['ALL'];
    }
    setSelectedCapBranches(updated);
  };

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setUserFeedbackMsg({ type, text });
    setTimeout(() => {
      setUserFeedbackMsg(null);
    }, 4000);
  };

  const handleExportSettingsExcel = () => {
    setUserFeedbackMsg(null);
    setIsExportingExcel(true);
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    try {
      const res = ExcelExportService.exportReport({
        scope: reportScope,
        startDate: reportStartDate,
        endDate: reportEndDate,
        branchId: reportBranchId,
      });

      if (res.success) {
        LogService.createLog({
          action: 'EXPORT_EXCEL_REPORT',
          branchId: reportBranchId,
          userId: adminId,
          userName: adminName,
          role: 'admin',
          details: `Excel Report exported from Settings. File: "${res.fileName}", Scope: "${reportScope}", BranchFilter: "${reportBranchId}", LogsCount: ${res.logsCount}`,
          notes: `تم تصدير تقرير إكسيل جديد (${res.fileName}) بالنطاق: ${reportScope} من شاشة الإعدادات بواسطة: ${adminName}`,
        });

        showFeedback('success', `تم تصدير تقرير Excel بنجاح! اسم الملف: (${res.fileName})`);
      }
    } catch (err: any) {
      console.error('[SETTINGS EXCEL EXPORT ERROR]', err);
      showFeedback('error', `خطأ أثناء تصدير ملف Excel: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleAddCaptain = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFeedbackMsg(null);
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    const fn = newCapFullName.trim();
    const u = newCapUsername.trim().toLowerCase();
    const p = newCapPassword.trim();

    if (!fn) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Full Name missing for new captain. Username entered: "${u}"`,
        notes: `خطأ التحقق: الاسم الكامل مفقود للكابتن الجديدة. اسم المستخدم المدخل: ${u}`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال الاسم الكامل للكابتن!');
      return;
    }
    if (!u) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: 'Validation Failed: Username missing for new captain.',
        notes: 'خطأ التحقق: اسم المستخدم مفقود للكابتن الجديد.',
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال اسم المستخدم للكابتن!');
      return;
    }
    if (u.length < 3 || u.includes(' ')) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Invalid username format "${u}". Must be 3+ chars without spaces.`,
        notes: `خطأ التحقق: اسم المستخدم "${u}" غير صالح (يجب أن يكون 3 أحرف على الأقل وبدون مسافات).`,
      });
      showFeedback('error', 'اسم المستخدم غير صالح: يجب أن يكون 3 أحرف على الأقل وبدون مسافات!');
      return;
    }
    if (!p) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password missing for new captain "${u}".`,
        notes: `خطأ التحقق: كلمة المرور مفقودة للكابتن جديد "${u}".`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال كلمة المرور للكابتن!');
      return;
    }
    if (p.length < 3) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password too short for new captain "${u}".`,
        notes: `خطأ التحقق: كلمة المرور قصيرة جداً للكابتن جديد "${u}".`,
      });
      showFeedback('error', 'كلمة المرور غير صالحة: يجب أن تكون 3 أحرف على الأقل!');
      return;
    }

    // Duplicate check
    const isCapDuplicate = captains.some((c) => c.username.toLowerCase() === u);
    const isAdminDuplicate = admins.some((a) => a.username.toLowerCase() === u) || u === 'ahmed';
    if (isCapDuplicate || isAdminDuplicate) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Duplicate username "${u}" already exists.`,
        notes: `خطأ التحقق: اسم المستخدم "${u}" مستخدم بالفعل.`,
      });
      showFeedback('error', `اسم المستخدم "${u}" مستخدم بالفعل لدى حساب آخر! يرجى اختيار اسم آخر.`);
      return;
    }

    setIsSavingUser(true);
    try {
      const newCap = await RavaStore.addCaptain({
        username: u,
        password: p,
        fullName: fn,
        allowedBranches: selectedCapBranches,
        active: true,
      });

      const updated = RavaStore.getCaptains();
      setCaptains(updated);
      setNewCapFullName('');
      setNewCapUsername('');
      setNewCapPassword('');
      setSelectedCapBranches(['ALL']);

      // Log CAPTAIN_CREATE
      LogService.createLog({
        action: 'CAPTAIN_CREATE',
        branchId: currentBranchId,
        userId: newCap.id,
        userName: u,
        role: 'captain',
        details: `Captain created. ID: ${newCap.id}, Username: "${u}", Full Name: "${fn}", Assigned Branches: ${JSON.stringify(selectedCapBranches)}, Created By: "${adminName}"`,
        notes: `تم إنشاء كابتن جديد (${fn}) اسم المستخدم (${u}) - بواسطة: ${adminName}`,
      });

      showFeedback('success', `تم إنشاء حساب الكابتن (${fn}) بنجاح وتأكيده في قاعدة البيانات!`);
    } catch (err: any) {
      console.error('[RAVA ADD CAPTAIN ERROR]', err, err?.message, err?.stack);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: CREATE CAPTAIN - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء إنشاء حساب الكابتن: ${err?.message || 'خطأ غير معروف'}\nStack: ${err?.stack || ''}`,
      });
      showFeedback('error', `حدث خطأ أثناء حفظ حساب الكابتن: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleStartEditCaptain = (cap: CaptainUser) => {
    setEditingCaptainId(cap.id);
    setEditCapFullName(cap.fullName);
    setEditCapUsername(cap.username);
    setEditCapPassword(cap.password);
    setEditCapBranches(cap.allowedBranches || ['ALL']);
  };

  const handleSaveEditCaptain = async (id: string) => {
    setUserFeedbackMsg(null);
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    const targetCap = captains.find((c) => c.id === id);
    const fn = editCapFullName.trim();
    const u = editCapUsername.trim().toLowerCase();
    const p = editCapPassword.trim();

    if (!fn) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Full Name missing on editing captain ID ${id}.`,
        notes: `خطأ التحقق: الاسم الكامل مفقود أثناء تعديل الكابتن (${id}).`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال الاسم الكامل للكابتن!');
      return;
    }
    if (!u) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Username missing on editing captain ID ${id}.`,
        notes: `خطأ التحقق: اسم المستخدم مفقود أثناء تعديل الكابتن (${id}).`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال اسم المستخدم!');
      return;
    }
    if (u.length < 3 || u.includes(' ')) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Invalid username format "${u}" on editing captain ID ${id}.`,
        notes: `خطأ التحقق: اسم المستخدم غير صالح أثناء تعديل الكابتن (${id}).`,
      });
      showFeedback('error', 'اسم المستخدم غير صالح: يجب أن يكون 3 أحرف على الأقل وبدون مسافات!');
      return;
    }
    if (!p) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password missing on editing captain ID ${id}.`,
        notes: `خطأ التحقق: كلمة المرور مفقودة أثناء تعديل الكابتن (${id}).`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال كلمة المرور!');
      return;
    }
    if (p.length < 3) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password too short on editing captain ID ${id}.`,
        notes: `خطأ التحقق: كلمة المرور قصيرة جداً أثناء تعديل الكابتن (${id}).`,
      });
      showFeedback('error', 'كلمة المرور غير صالحة: يجب أن تكون 3 أحرف على الأقل!');
      return;
    }

    const isCapDuplicate = captains.some((c) => c.id !== id && c.username.toLowerCase() === u);
    const isAdminDuplicate = admins.some((a) => a.username.toLowerCase() === u) || u === 'ahmed';
    if (isCapDuplicate || isAdminDuplicate) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Duplicate username "${u}" on editing captain ID ${id}.`,
        notes: `خطأ التحقق: اسم المستخدم "${u}" مكرر عند تعديل الكابتن.`,
      });
      showFeedback('error', `اسم المستخدم "${u}" مستخدم بالفعل لدى حساب آخر!`);
      return;
    }

    setIsSavingUser(true);
    try {
      const prevBranches = targetCap?.allowedBranches || [];
      await RavaStore.updateCaptain(id, {
        fullName: fn,
        username: u,
        password: p,
        allowedBranches: editCapBranches,
      });

      const updated = RavaStore.getCaptains();
      setCaptains(updated);
      setEditingCaptainId(null);

      // Log CAPTAIN_UPDATE
      LogService.createLog({
        action: 'CAPTAIN_UPDATE',
        branchId: currentBranchId,
        userId: id,
        userName: u,
        role: 'captain',
        details: `Captain updated. ID: ${id}, Username: "${u}", Previous Assigned Branches: ${JSON.stringify(prevBranches)}, New Assigned Branches: ${JSON.stringify(editCapBranches)}, Updated By: "${adminName}"`,
        notes: `تم تعديل بيانات الكابتن (${fn}) اسم المستخدم (${u}) - الفروع السابقة: ${JSON.stringify(prevBranches)} - الفروع الجديدة: ${JSON.stringify(editCapBranches)}`,
        oldValue: JSON.stringify({ fullName: targetCap?.fullName, username: targetCap?.username, allowedBranches: prevBranches }),
        newValue: JSON.stringify({ fullName: fn, username: u, allowedBranches: editCapBranches }),
      });

      showFeedback('success', `تم تحديث بيانات الكابتن (${fn}) بنجاح!`);
    } catch (err: any) {
      console.error('[RAVA EDIT CAPTAIN ERROR]', err, err?.message, err?.stack);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: UPDATE CAPTAIN - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء تعديل الكابتن: ${err?.message || 'خطأ غير معروف'}\nStack: ${err?.stack || ''}`,
      });
      showFeedback('error', `حدث خطأ أثناء تعديل بيانات الكابتن: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleToggleCaptainActive = async (id: string, currentActive: boolean) => {
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';
    const targetCap = captains.find((c) => c.id === id);

    setIsSavingUser(true);
    try {
      await RavaStore.updateCaptain(id, { active: !currentActive });
      const updated = RavaStore.getCaptains();
      setCaptains(updated);

      LogService.createLog({
        action: 'CAPTAIN_UPDATE',
        branchId: currentBranchId,
        userId: id,
        userName: targetCap?.username || id,
        role: 'captain',
        details: `Captain active state toggled. ID: ${id}, New active state: ${!currentActive}, Updated By: "${adminName}"`,
        notes: `تغيير حالة حساب الكابتن (${targetCap?.fullName || id}) إلى: ${!currentActive ? 'مفعل' : 'معطل'}`,
        oldValue: String(currentActive),
        newValue: String(!currentActive),
      });

      showFeedback('success', `تم ${!currentActive ? 'تفعيل' : 'تعطيل'} الحساب بنجاح!`);
    } catch (err: any) {
      console.error('[RAVA TOGGLE CAPTAIN ACTIVE ERROR]', err, err?.message, err?.stack);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: TOGGLE CAPTAIN ACTIVE - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء تغيير حالة الحساب: ${err?.message || 'خطأ غير معروف'}\nStack: ${err?.stack || ''}`,
      });
      showFeedback('error', `حدث خطأ أثناء تغيير حالة الحساب: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteCaptain = (id: string) => {
    const targetCap = captains.find((c) => c.id === id);
    if (targetCap) {
      setDeleteConfirmCaptain(targetCap);
    }
  };

  const executeDeleteCaptain = async (id: string) => {
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';
    const targetCap = captains.find((c) => c.id === id);
    if (!targetCap) return;

    setIsSavingUser(true);
    try {
      const assignedBranches = targetCap.allowedBranches || [];
      const capUsername = targetCap.username;

      await RavaStore.deleteCaptain(id);
      const updated = RavaStore.getCaptains();
      setCaptains(updated);

      LogService.createLog({
        action: 'CAPTAIN_DELETE',
        branchId: currentBranchId,
        userId: id,
        userName: capUsername,
        role: 'captain',
        details: `Captain deleted. ID: ${id}, Username: "${capUsername}", Assigned Branches: ${JSON.stringify(assignedBranches)}, Deleted By: "${adminName}"`,
        notes: `تم حذف حساب الكابتن (${targetCap.fullName}) اسم المستخدم (${capUsername}) - الفروع المخصصة: ${JSON.stringify(assignedBranches)} - تم الحذف بواسطة: ${adminName}`,
      });

      showFeedback('success', `تم حذف حساب الكابتن (${targetCap.fullName}) بنجاح!`);
    } catch (err: any) {
      console.error('[RAVA DELETE CAPTAIN ERROR]', err);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: DELETE CAPTAIN - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء حذف حساب الكابتن: ${err?.message || 'خطأ غير معروف'}`,
      });
      showFeedback('error', `فشل حذف حساب الكابتن: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
      setDeleteConfirmCaptain(null);
    }
  };

  // 4. ADMINS MANAGEMENT
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFeedbackMsg(null);
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    const fn = newAdminFullName.trim();
    const u = newAdminUsername.trim().toLowerCase();
    const p = newAdminPassword.trim();

    if (!fn) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: 'Validation Failed: Full Name missing for new admin.',
        notes: 'خطأ التحقق: الاسم الكامل مفقود للأدمن الجديد.',
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال الاسم الكامل للأدمن!');
      return;
    }
    if (!u) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: 'Validation Failed: Username missing for new admin.',
        notes: 'خطأ التحقق: اسم المستخدم مفقود للأدمن الجديد.',
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال اسم المستخدم للأدمن!');
      return;
    }
    if (u.length < 3 || u.includes(' ')) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Invalid username format "${u}".`,
        notes: `خطأ التحقق: اسم المستخدم "${u}" غير صالح للأدمن.`,
      });
      showFeedback('error', 'اسم المستخدم غير صالح: يجب أن يكون 3 أحرف على الأقل وبدون مسافات!');
      return;
    }
    if (!p) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password missing for new admin "${u}".`,
        notes: `خطأ التحقق: كلمة المرور مفقودة للأدمن الجديد "${u}".`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال كلمة المرور للأدمن!');
      return;
    }
    if (p.length < 3) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password too short for new admin "${u}".`,
        notes: `خطأ التحقق: كلمة المرور قصيرة جداً للأدمن الجديد "${u}".`,
      });
      showFeedback('error', 'كلمة المرور غير صالحة: يجب أن تكون 3 أحرف على الأقل!');
      return;
    }

    const isAdminDuplicate = admins.some((a) => a.username.toLowerCase() === u) || u === 'ahmed';
    const isCapDuplicate = captains.some((c) => c.username.toLowerCase() === u);
    if (isAdminDuplicate || isCapDuplicate) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Duplicate username "${u}" for new admin.`,
        notes: `خطأ التحقق: اسم المستخدم "${u}" مستخدم بالفعل.`,
      });
      showFeedback('error', `اسم المستخدم "${u}" مستخدم بالفعل! اختر اسماً آخر.`);
      return;
    }

    setIsSavingUser(true);
    try {
      const newAdmin = await RavaStore.addAdmin({
        username: u,
        password: p,
        fullName: fn,
      });

      const updated = RavaStore.getAdmins();
      setAdmins(updated);
      setNewAdminFullName('');
      setNewAdminUsername('');
      setNewAdminPassword('');

      // Log ADMIN_CREATE
      LogService.createLog({
        action: 'ADMIN_CREATE',
        branchId: currentBranchId,
        userId: newAdmin.id,
        userName: u,
        role: 'admin',
        details: `Admin created. ID: ${newAdmin.id}, Username: "${u}", Full Name: "${fn}", Assigned Branches: ["ALL"], Created By: "${adminName}"`,
        notes: `تم إنشاء حساب أدمن جديد (${fn}) اسم المستخدم (${u}) - بواسطة: ${adminName}`,
      });

      showFeedback('success', `تم إنشاء حساب الأدمن (${fn}) بنجاح وتأكيده في قاعدة البيانات!`);
    } catch (err: any) {
      console.error('[RAVA ADD ADMIN ERROR]', err, err?.message, err?.stack);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: CREATE ADMIN - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء إنشاء حساب الأدمن: ${err?.message || 'خطأ غير معروف'}\nStack: ${err?.stack || ''}`,
      });
      showFeedback('error', `حدث خطأ أثناء إنشاء حساب الأدمن: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleStartEditAdmin = (adm: AdminUser) => {
    setEditingAdminId(adm.id);
    setEditAdminFullName(adm.fullName);
    setEditAdminUsername(adm.username);
    setEditAdminPassword(adm.password);
  };

  const handleSaveEditAdmin = async (id: string) => {
    setUserFeedbackMsg(null);
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    const targetAdm = admins.find((a) => a.id === id);
    const fn = editAdminFullName.trim();
    const u = editAdminUsername.trim().toLowerCase();
    const p = editAdminPassword.trim();

    if (!fn) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Full Name missing on editing admin ID ${id}.`,
        notes: `خطأ التحقق: الاسم الكامل مفقود أثناء تعديل الأدمن (${id}).`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال الاسم الكامل للأدمن!');
      return;
    }
    if (!u) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Username missing on editing admin ID ${id}.`,
        notes: `خطأ التحقق: اسم المستخدم مفقود أثناء تعديل الأدمن (${id}).`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال اسم المستخدم للأدمن!');
      return;
    }
    if (u.length < 3 || u.includes(' ')) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Invalid username format "${u}" on editing admin ID ${id}.`,
        notes: `خطأ التحقق: اسم المستخدم غير صالح أثناء تعديل الأدمن (${id}).`,
      });
      showFeedback('error', 'اسم المستخدم غير صالح: يجب أن يكون 3 أحرف على الأقل وبدون مسافات!');
      return;
    }
    if (!p) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password missing on editing admin ID ${id}.`,
        notes: `خطأ التحقق: كلمة المرور مفقودة أثناء تعديل الأدمن (${id}).`,
      });
      showFeedback('error', 'الحقل المطلوب مفقود: يرجى إدخال كلمة المرور!');
      return;
    }
    if (p.length < 3) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Password too short on editing admin ID ${id}.`,
        notes: `خطأ التحقق: كلمة المرور قصيرة جداً أثناء تعديل الأدمن (${id}).`,
      });
      showFeedback('error', 'كلمة المرور غير صالحة: يجب أن تكون 3 أحرف على الأقل!');
      return;
    }

    const isAdminDuplicate = admins.some((a) => a.id !== id && a.username.toLowerCase() === u) || (u === 'ahmed' && admins.find((a) => a.id === id)?.username !== 'ahmed');
    const isCapDuplicate = captains.some((c) => c.username.toLowerCase() === u);
    if (isAdminDuplicate || isCapDuplicate) {
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Validation Failed: Duplicate username "${u}" on editing admin ID ${id}.`,
        notes: `خطأ التحقق: اسم المستخدم "${u}" مكرر عند تعديل الأدمن.`,
      });
      showFeedback('error', `اسم المستخدم "${u}" مستخدم بالفعل لدى حساب آخر!`);
      return;
    }

    setIsSavingUser(true);
    try {
      const prevVal = { fullName: targetAdm?.fullName, username: targetAdm?.username };
      await RavaStore.updateAdmin(id, {
        fullName: fn,
        username: u,
        password: p,
      });

      const updated = RavaStore.getAdmins();
      setAdmins(updated);
      setEditingAdminId(null);

      // Log ADMIN_UPDATE
      LogService.createLog({
        action: 'ADMIN_UPDATE',
        branchId: currentBranchId,
        userId: id,
        userName: u,
        role: 'admin',
        details: `Admin updated. ID: ${id}, Username: "${u}", Updated By: "${adminName}"`,
        notes: `تم تعديل بيانات الأدمن (${fn}) اسم المستخدم (${u}) - بواسطة: ${adminName}`,
        oldValue: JSON.stringify(prevVal),
        newValue: JSON.stringify({ fullName: fn, username: u }),
      });

      showFeedback('success', `تم تحديث حساب الأدمن (${fn}) بنجاح!`);
    } catch (err: any) {
      console.error('[RAVA EDIT ADMIN ERROR]', err, err?.message, err?.stack);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: UPDATE ADMIN - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء تعديل حساب الأدمن: ${err?.message || 'خطأ غير معروف'}\nStack: ${err?.stack || ''}`,
      });
      showFeedback('error', `حدث خطأ أثناء تعديل حساب الأدمن: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteAdmin = (id: string) => {
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    const targetAdm = admins.find((a) => a.id === id);
    if (!targetAdm) return;

    if (admins.length <= 1) {
      const reason = 'Cannot delete the last remaining Admin account in the system.';
      LogService.createLog({
        action: 'ADMIN_DELETE_BLOCKED',
        branchId: currentBranchId,
        userId: id,
        userName: targetAdm.username,
        role: 'admin',
        details: `Admin delete blocked for ID ${id} (${targetAdm.username}). Reason: ${reason}`,
        notes: `تم منع حذف الأدمن الوحيد (${targetAdm.username}). السبب: ${reason}`,
      });
      showFeedback('error', 'لا يمكن حذف حساب الأدمن الرئيسي الوحيد للنظام!');
      return;
    }

    setDeleteConfirmAdmin(targetAdm);
  };

  const executeDeleteAdmin = async (id: string) => {
    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';
    const targetAdm = admins.find((a) => a.id === id);
    if (!targetAdm) return;

    setIsSavingUser(true);
    try {
      const adminUsername = targetAdm.username;
      await RavaStore.deleteAdmin(id);
      const updated = RavaStore.getAdmins();
      setAdmins(updated);

      LogService.createLog({
        action: 'ADMIN_DELETE',
        branchId: currentBranchId,
        userId: id,
        userName: adminUsername,
        role: 'admin',
        details: `Admin deleted. ID: ${id}, Username: "${adminUsername}", Assigned Branches: ["ALL"], Deleted By: "${adminName}"`,
        notes: `تم حذف حساب الأدمن (${targetAdm.fullName}) اسم المستخدم (${adminUsername}) - بواسطة: ${adminName}`,
      });

      showFeedback('success', `تم حذف حساب الأدمن (${targetAdm.fullName}) بنجاح!`);
    } catch (err: any) {
      console.error('[RAVA DELETE ADMIN ERROR]', err);
      LogService.createLog({
        action: 'USER_ERROR',
        branchId: currentBranchId,
        userId: adminId,
        userName: adminName,
        role: 'admin',
        details: `Operation: DELETE ADMIN - Error: ${err?.message || 'Unknown error'}`,
        notes: `خطأ أثناء حذف حساب الأدمن: ${err?.message || 'خطأ غير معروف'}`,
      });
      showFeedback('error', `فشل حذف حساب الأدمن: ${err?.message || 'خطأ غير معروف'}`);
    } finally {
      setIsSavingUser(false);
      setDeleteConfirmAdmin(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fade-in" dir="rtl">
      <div className="bg-white border-2 border-[#8B0000] rounded-2xl sm:rounded-3xl w-[95%] max-w-5xl p-4 sm:p-6 shadow-2xl relative flex flex-col max-h-[92vh] text-slate-900">
        {/* Modal Top Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#8B0000] text-white flex items-center justify-center shadow-md shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#8B0000]">إعدادات الفروع والهوية والأفراد</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 font-bold">
                إدارة شاملة لجميع الفروع، اللوجو، حسابات الكباتن، والمدراء
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] min-w-[48px] p-2.5 rounded-2xl bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 mt-4 pb-2 border-b border-slate-200 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('branches')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'branches'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'bg-red-50 text-[#8B0000] hover:bg-red-100'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>إدارة الفروع والأسعار ({branchList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'branding'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'bg-red-50 text-[#8B0000] hover:bg-red-100'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>الهوية واللوجو</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('captains')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'captains'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'bg-red-50 text-[#8B0000] hover:bg-red-100'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>حسابات الكباتن ({captains.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admins')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'admins'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'bg-red-50 text-[#8B0000] hover:bg-red-100'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>حسابات المدراء ({admins.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('texts')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'texts'
                ? 'bg-amber-600 text-white shadow-md'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
            }`}
          >
            <FileText className="w-4 h-4 text-amber-700" />
            <span>📝 إدارة النصوص</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'reports'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تقارير Excel (التصدير)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('telegram')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'telegram'
                ? 'bg-sky-600 text-white shadow-md'
                : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>إشعارات البوت Telegram</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('sync');
              refreshSyncReport();
            }}
            className={`py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'sync'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200'
            }`}
          >
            <CloudUpload className="w-4 h-4" />
            <span>مزامنة Firebase & Offline Engine</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-6 my-2">
          {/* TAB 1: BRANCH MANAGEMENT */}
          {activeTab === 'branches' && (
            <div className="space-y-6">
              {/* Branch Selector & Add Branch Form */}
              <div className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-4">
                <h3 className="text-xs font-bold text-[#8B0000]">حدد الفرع المراد تعديل إعداداته:</h3>
                <div className="flex flex-wrap gap-2">
                  {branchList.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => setSelectedBranchId(b.id)}
                      className={`py-2.5 px-4 rounded-xl text-xs font-black flex items-center gap-2 transition cursor-pointer ${
                        selectedBranchId === b.id
                          ? 'bg-[#8B0000] text-white shadow-md'
                          : 'bg-white text-[#8B0000] border border-[#8B0000]/30 hover:bg-red-100'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{b.name}</span>
                    </button>
                  ))}
                </div>

                {/* Add Branch Inline Form */}
                <form
                  onSubmit={handleAddBranch}
                  className="pt-4 border-t border-[#8B0000]/20 flex flex-col sm:flex-row items-center gap-2.5"
                >
                  <input
                    type="text"
                    placeholder="اسم الفرع الجديد (مثلاً: فرع الشيخ زايد / المازة)"
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    className="flex-1 w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000] shadow-inner"
                  />
                  <input
                    type="text"
                    placeholder="كود الدخول (مثال: 5050)"
                    value={newBranchCode}
                    onChange={(e) => setNewBranchCode(e.target.value)}
                    className="w-full sm:w-44 bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-mono font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000] shadow-inner"
                  />
                  <button
                    type="submit"
                    className="w-full sm:w-auto py-2.5 px-5 bg-[#8B0000] hover:bg-[#6B0000] text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 transition cursor-pointer shadow-md border border-[#8B0000]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة فرع جديد</span>
                  </button>
                </form>
              </div>

              {/* Active Branch Settings Form */}
              {activeBranch && (
                <form onSubmit={handleSaveBranchSettings} className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#8B0000]/20">
                    <h3 className="text-sm font-black text-[#8B0000] flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-[#8B0000]" />
                      إعدادات الفرع الحالي: {activeBranch.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleDeleteBranch(activeBranch.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#8B0000] hover:bg-[#6B0000] text-white border border-[#8B0000] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف الفرع نهائيًا</span>
                    </button>
                  </div>

                  {branchFeedbackMsg && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                        branchFeedbackMsg.type === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-red-50 text-red-800 border-red-300'
                      }`}
                    >
                      {branchFeedbackMsg.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                      <span>{branchFeedbackMsg.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Branch Name */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1">
                        اسم الفرع (Rename Branch)
                      </label>
                      <input
                        type="text"
                        value={branchDraft.name}
                        onChange={(e) => handleUpdateBranchDraft('name', e.target.value)}
                        className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-[#8B0000]"
                      />
                    </div>

                    {/* Access Code */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1">
                        كود دخول الفرع (Change Access Code)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={branchDraft.accessCode}
                          onChange={(e) => handleUpdateBranchDraft('accessCode', e.target.value)}
                          className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-mono font-bold tracking-widest focus:outline-none focus:border-[#8B0000]"
                        />
                        <Key className="w-4 h-4 text-[#8B0000] absolute left-3 top-3" />
                      </div>
                    </div>

                    {/* Game Price */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1">
                        سعر الجيم للفرع (EGP / Game)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={branchDraft.price}
                          onChange={(e) => handleUpdateBranchDraft('price', e.target.value)}
                          className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-mono font-bold focus:outline-none focus:border-[#8B0000]"
                        />
                        <DollarSign className="w-4 h-4 text-[#8B0000] absolute left-3 top-3" />
                      </div>
                    </div>

                    {/* Standard Session Minutes */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1">
                        وقت الجلسة القياسي (بالدقائق)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={branchDraft.standardMinutes}
                          onChange={(e) => handleUpdateBranchDraft('standardMinutes', e.target.value)}
                          className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-mono font-bold focus:outline-none focus:border-[#8B0000]"
                        />
                        <Clock className="w-4 h-4 text-[#8B0000] absolute left-3 top-3" />
                      </div>
                    </div>

                    {/* Telegram Chat ID */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1">
                        معرف شات تيليجرام (Telegram Chat ID)
                      </label>
                      <input
                        type="text"
                        value={branchDraft.chatId}
                        onChange={(e) => handleUpdateBranchDraft('chatId', e.target.value)}
                        placeholder="-100xxxxxxx"
                        className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-[#8B0000]"
                      />
                    </div>

                    {/* Telegram Token */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1">
                        توكن البوت (Telegram Bot Token)
                      </label>
                      <input
                        type="password"
                        value={branchDraft.telegramToken}
                        onChange={(e) => handleUpdateBranchDraft('telegramToken', e.target.value)}
                        placeholder="bot123456:ABC-DEF..."
                        className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-[#8B0000]"
                      />
                    </div>
                  </div>

                  {/* Explicit Save Branch Settings Button */}
                  <div className="pt-3 border-t border-[#8B0000]/20 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingBranch}
                      className="py-3 px-6 bg-[#8B0000] hover:bg-[#6B0000] disabled:opacity-50 text-white font-black text-xs rounded-2xl transition cursor-pointer shadow-md flex items-center gap-2 border border-[#8B0000]"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingBranch ? 'جاري حفظ التعديلات...' : 'حفظ إعدادات وأسعار الفرع (SAVE)'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: BRANDING & LOGO */}
          {activeTab === 'branding' && (
            <form onSubmit={handleSaveBrandingSettings} className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#8B0000] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#8B0000]" />
                  تخصيص الهوية واللوجو لـ RAVA
                </h3>
                <button
                  type="submit"
                  disabled={isSavingBranding}
                  className="py-2.5 px-5 bg-[#8B0000] hover:bg-[#6B0000] disabled:opacity-50 text-white font-black text-xs rounded-xl transition cursor-pointer shadow-md flex items-center gap-2 border border-[#8B0000]"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingBranding ? 'جاري الحفظ...' : 'حفظ الهوية واللوجو (SAVE)'}</span>
                </button>
              </div>

              {brandingFeedbackMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                    brandingFeedbackMsg.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-red-50 text-red-800 border-red-300'
                  }`}
                >
                  {brandingFeedbackMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{brandingFeedbackMsg.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* App Name */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1">اسم التطبيق</label>
                  <input
                    type="text"
                    value={brandingState.appName}
                    onChange={(e) => handleUpdateBrandingField('appName', e.target.value)}
                    className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-black focus:outline-none focus:border-[#8B0000]"
                  />
                </div>

                {/* Subtitle */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1">العنوان الفرعي</label>
                  <input
                    type="text"
                    value={brandingState.appSubtitle}
                    onChange={(e) => handleUpdateBrandingField('appSubtitle', e.target.value)}
                    className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-bold focus:outline-none focus:border-[#8B0000]"
                  />
                </div>

                {/* Logo Upload Box */}
                <div className="md:col-span-2 p-4 bg-white border border-[#8B0000]/30 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-[#8B0000]">رفع شعار / لوجو التطبيق</h4>
                      <p className="text-[10px] text-slate-600 font-bold">يتم تحديثه في الهيدر وصفحة الدخول</p>
                    </div>
                    <input
                      type="file"
                      ref={appLogoInputRef}
                      accept="image/*"
                      onChange={(e) => handleLogoUpload(e, 'appIconUrl')}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => appLogoInputRef.current?.click()}
                      className="py-2 px-4 bg-[#8B0000] hover:bg-[#6B0000] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>اختيار صورة اللوجو</span>
                    </button>
                  </div>

                  {brandingState.appIconUrl && (
                    <div className="flex items-center gap-3 pt-2">
                      <img
                        src={brandingState.appIconUrl}
                        alt="Custom Logo"
                        className="w-12 h-12 object-contain rounded-xl border border-[#8B0000]/30 p-1 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateBrandingField('appIconUrl', '')}
                        className="text-xs text-[#8B0000] underline font-bold cursor-pointer"
                      >
                        إزالة اللوجو واسترجاع الشعار الافتراضي
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: CAPTAINS MANAGEMENT */}
          {activeTab === 'captains' && (
            <div className="space-y-6">
              {/* Feedback Banner */}
              {userFeedbackMsg && (
                <div
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
                    userFeedbackMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-red-50 border-red-300 text-red-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {userFeedbackMsg.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                    <span>{userFeedbackMsg.text}</span>
                  </div>
                  <button onClick={() => setUserFeedbackMsg(null)} className="p-1 hover:opacity-75">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Add Captain Form */}
              <form onSubmit={handleAddCaptain} className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-4">
                <h3 className="text-xs font-black text-[#8B0000] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#8B0000]" />
                  إنشاء حساب كابتن جديد وتحديد صلاحيات الفروع المتاحة له
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">الاسم الكامل *</label>
                    <input
                      type="text"
                      placeholder="مثال: كابتن محمد أحمد"
                      value={newCapFullName}
                      onChange={(e) => setNewCapFullName(e.target.value)}
                      required
                      className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">اسم المستخدم (Username) *</label>
                    <input
                      type="text"
                      placeholder="مثال: captain1"
                      value={newCapUsername}
                      onChange={(e) => setNewCapUsername(e.target.value)}
                      required
                      className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">كلمة المرور (Password) *</label>
                    <input
                      type="password"
                      placeholder="مثال: 123456"
                      value={newCapPassword}
                      onChange={(e) => setNewCapPassword(e.target.value)}
                      required
                      className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000]"
                    />
                  </div>
                </div>

                {/* Branch Selection Checkboxes */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    حدد الفروع المسموح للكابتن الدخول إليها:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCapBranchSelection('ALL')}
                      className={`py-1.5 px-3 rounded-xl text-xs font-extrabold border transition ${
                        selectedCapBranches.includes('ALL')
                          ? 'bg-[#8B0000] text-white border-[#8B0000]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      جميع الفروع (ALL)
                    </button>
                    {branchList.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleToggleCapBranchSelection(b.id)}
                        className={`py-1.5 px-3 rounded-xl text-xs font-extrabold border transition ${
                          selectedCapBranches.includes(b.id) && !selectedCapBranches.includes('ALL')
                            ? 'bg-[#8B0000] text-white border-[#8B0000]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="w-full py-3 bg-[#8B0000] hover:bg-[#6B0000] disabled:bg-slate-400 text-white font-black text-xs rounded-2xl transition cursor-pointer shadow-md border border-[#8B0000] flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSavingUser ? 'جاري الحفظ...' : 'حفظ وإنشاء حساب الكابتن'}</span>
                </button>
              </form>

              {/* Captains List Table */}
              <div className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-3">
                <h3 className="text-xs font-bold text-[#8B0000]">قائمة الكباتن الحالية:</h3>
                <div className="space-y-2">
                  {captains.map((cap) => {
                    const isEditing = editingCaptainId === cap.id;
                    if (isEditing) {
                      return (
                        <div key={cap.id} className="bg-white p-4 rounded-2xl border-2 border-[#8B0000] space-y-3 shadow-md">
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="font-extrabold text-xs text-[#8B0000]">تعديل حساب الكابتن</span>
                            <button onClick={() => setEditingCaptainId(null)} className="text-xs text-slate-500 font-bold">
                              إلغاء
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editCapFullName}
                              onChange={(e) => setEditCapFullName(e.target.value)}
                              placeholder="الاسم الكامل"
                              className="bg-slate-50 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold"
                            />
                            <input
                              type="text"
                              value={editCapUsername}
                              onChange={(e) => setEditCapUsername(e.target.value)}
                              placeholder="اسم المستخدم"
                              className="bg-slate-50 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold font-mono text-[#8B0000]"
                            />
                            <input
                              type="password"
                              value={editCapPassword}
                              onChange={(e) => setEditCapPassword(e.target.value)}
                              placeholder="كلمة المرور الجديدة"
                              className="bg-slate-50 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold"
                            />
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => handleSaveEditCaptain(cap.id)}
                              disabled={isSavingUser}
                              className="py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>حفظ التعديلات</span>
                            </button>
                            <button
                              onClick={() => setEditingCaptainId(null)}
                              className="py-2 px-4 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={cap.id}
                        className="bg-white p-3.5 rounded-2xl border border-[#8B0000]/20 flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-[#8B0000]">{cap.fullName}</span>
                            <span className="text-xs text-slate-600 font-mono">(@{cap.username})</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                                cap.active
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {cap.active ? 'مفعل' : 'معطل'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 font-bold mt-1">
                            الفروع المتاحة:{' '}
                            {cap.allowedBranches.includes('ALL')
                              ? 'جميع الفروع'
                              : cap.allowedBranches
                                  .map((id) => branchList.find((b) => b.id === id)?.name || id)
                                  .join('، ')}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStartEditCaptain(cap)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer border border-slate-200"
                            title="تعديل الحساب"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleCaptainActive(cap.id, cap.active)}
                            disabled={isSavingUser}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer border border-slate-300"
                          >
                            {cap.active ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                          </button>
                          <button
                            onClick={() => handleDeleteCaptain(cap.id)}
                            disabled={isSavingUser}
                            className="p-2 rounded-xl bg-red-100 hover:bg-red-200 text-[#8B0000] transition cursor-pointer"
                            title="حذف الحساب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADMINS MANAGEMENT */}
          {activeTab === 'admins' && (
            <div className="space-y-6">
              {/* Feedback Banner */}
              {userFeedbackMsg && (
                <div
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
                    userFeedbackMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-red-50 border-red-300 text-red-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {userFeedbackMsg.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                    <span>{userFeedbackMsg.text}</span>
                  </div>
                  <button onClick={() => setUserFeedbackMsg(null)} className="p-1 hover:opacity-75">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Add Admin Form */}
              <form onSubmit={handleAddAdmin} className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-4">
                <h3 className="text-xs font-black text-[#8B0000] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#8B0000]" />
                  إضافة أدمن رئيسي جديد بالنظام
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">الاسم الكامل *</label>
                    <input
                      type="text"
                      placeholder="الاسم الكامل للأدمن"
                      value={newAdminFullName}
                      onChange={(e) => setNewAdminFullName(e.target.value)}
                      required
                      className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">اسم المستخدم (Username) *</label>
                    <input
                      type="text"
                      placeholder="اسم المستخدم (Username)"
                      value={newAdminUsername}
                      onChange={(e) => setNewAdminUsername(e.target.value)}
                      required
                      className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-[#8B0000] font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">كلمة المرور (Password) *</label>
                    <input
                      type="password"
                      placeholder="كلمة المرور (Password)"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      required
                      className="w-full bg-white border border-[#8B0000]/30 rounded-2xl py-2.5 px-3.5 text-xs text-slate-900 font-bold placeholder-slate-400 focus:outline-none focus:border-[#8B0000]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="w-full py-3 bg-[#8B0000] hover:bg-[#6B0000] disabled:bg-slate-400 text-white font-black text-xs rounded-2xl transition cursor-pointer shadow-md border border-[#8B0000] flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSavingUser ? 'جاري الحفظ...' : 'حفظ وإنشاء حساب الأدمن'}</span>
                </button>
              </form>

              {/* Admin Accounts List */}
              <div className="bg-red-50/60 p-5 rounded-2xl border border-[#8B0000]/30 space-y-3">
                <h3 className="text-xs font-bold text-[#8B0000]">قائمة المدراء المخولين:</h3>
                <div className="space-y-2">
                  {admins.map((adm) => {
                    const isEditing = editingAdminId === adm.id;
                    if (isEditing) {
                      return (
                        <div key={adm.id} className="bg-white p-4 rounded-2xl border-2 border-[#8B0000] space-y-3 shadow-md">
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="font-extrabold text-xs text-[#8B0000]">تعديل حساب الأدمن</span>
                            <button onClick={() => setEditingAdminId(null)} className="text-xs text-slate-500 font-bold">
                              إلغاء
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editAdminFullName}
                              onChange={(e) => setEditAdminFullName(e.target.value)}
                              placeholder="الاسم الكامل"
                              className="bg-slate-50 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold"
                            />
                            <input
                              type="text"
                              value={editAdminUsername}
                              onChange={(e) => setEditAdminUsername(e.target.value)}
                              placeholder="اسم المستخدم"
                              className="bg-slate-50 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold font-mono text-[#8B0000]"
                            />
                            <input
                              type="password"
                              value={editAdminPassword}
                              onChange={(e) => setEditAdminPassword(e.target.value)}
                              placeholder="كلمة المرور الجديدة"
                              className="bg-slate-50 border border-slate-300 rounded-xl py-2 px-3 text-xs font-bold"
                            />
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => handleSaveEditAdmin(adm.id)}
                              disabled={isSavingUser}
                              className="py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>حفظ التعديلات</span>
                            </button>
                            <button
                              onClick={() => setEditingAdminId(null)}
                              className="py-2 px-4 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={adm.id}
                        className="bg-white p-3.5 rounded-2xl border border-[#8B0000]/20 flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-[#8B0000]">{adm.fullName}</span>
                            <span className="text-xs text-slate-600 font-mono">(@{adm.username})</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-red-100 text-[#8B0000]">
                              Super Admin
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStartEditAdmin(adm)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer border border-slate-200"
                            title="تعديل حساب الأدمن"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {admins.length > 1 && (
                            <button
                              onClick={() => handleDeleteAdmin(adm.id)}
                              disabled={isSavingUser}
                              className="p-2 rounded-xl bg-red-100 hover:bg-red-200 text-[#8B0000] transition cursor-pointer"
                              title="حذف حساب الأدمن"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DYNAMIC TEXT MANAGEMENT SYSTEM */}
          {activeTab === 'texts' && (
            <DynamicTextManagement
              appTexts={appTextsState}
              onSaveAppTexts={handleSaveAppTextsInternal}
            />
          )}

          {/* TAB 6: EXCEL REPORTING ENGINE */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-[#8B0000]/5 p-5 rounded-2xl border-2 border-[#8B0000]/30 space-y-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#8B0000] text-white flex items-center justify-center shadow-md">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">مركز التقارير (Reports Center)</h3>
                    <p className="text-xs text-slate-600 font-bold">
                      تصدير تقارير الألعاب وتقارير الكباتن وحماية البيانات
                    </p>
                  </div>
                </div>

                <ExcelReportView
                  branches={branches}
                  currentBranchId={currentBranchId}
                  adminUser={adminUser}
                  adminUserId={adminUserId}
                />
              </div>
            </div>
          )}

          {/* TAB 6: TELEGRAM NOTIFICATION SERVICE & BOT CONSOLE */}
          {activeTab === 'telegram' && (
            <div className="space-y-6">
              {/* Telegram Config Header Card */}
              <div className="bg-sky-50/80 p-5 rounded-2xl border-2 border-sky-600/30 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md">
                      <Send className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-sky-950">خدمة إشعارات وبوت Telegram الإداري</h3>
                      <p className="text-xs text-sky-800 font-bold">
                        ربط النظام ببوت Telegram لإرسال إشعارات فورية لكل عملية وتوفير أسرع أوامر استعلامية
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-black border ${
                      tgEnabled
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border-rose-300'
                    }`}
                  >
                    {tgEnabled ? '🟢 الخدمة مفعلة' : '🔴 الخدمة معطلة'}
                  </span>
                </div>

                {/* Feedback Banner */}
                {tgFeedbackMsg && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                      tgFeedbackMsg.type === 'success'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-rose-50 text-rose-900 border-rose-300'
                    }`}
                  >
                    {tgFeedbackMsg.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{tgFeedbackMsg.text}</span>
                  </div>
                )}

                {/* Main Settings Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-black text-sky-950 mb-1.5">
                      رمز البوت الفردي (Telegram Bot Token):
                    </label>
                    <input
                      type="text"
                      value={tgBotToken}
                      onChange={(e) => setTgBotToken(e.target.value)}
                      placeholder="e.g. 7891234567:AAH_RAVA_OFFICIAL_GAMING_BOT"
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-800 focus:ring-2 focus:ring-sky-600"
                    />
                    <p className="text-[10px] text-slate-500 mt-1 font-normal">
                      يمكنك الحصول عليه من @BotFather في تلجرام
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-sky-950 mb-1.5">
                      معرف القناة / المجموعة (Chat ID):
                    </label>
                    <input
                      type="text"
                      value={tgChatId}
                      onChange={(e) => setTgChatId(e.target.value)}
                      placeholder="e.g. @rava_gaming_hub_logs or -100123456789"
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-800 focus:ring-2 focus:ring-sky-600"
                    />
                    <p className="text-[10px] text-slate-500 mt-1 font-normal">
                      معرف القناة العام مثل @channel_name أو معرف الشات الرقمي
                    </p>
                  </div>
                </div>

                {/* Switches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tgEnabled}
                      onChange={(e) => setTgEnabled(e.target.checked)}
                      className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 cursor-pointer"
                    />
                    <span className="text-xs font-black text-slate-800">تفعيل نظام Telegram بالكامل</span>
                  </label>

                  <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tgNotifyOnLogs}
                      onChange={(e) => setTgNotifyOnLogs(e.target.checked)}
                      className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500 cursor-pointer"
                    />
                    <span className="text-xs font-black text-slate-800">إرسال إشعار تلقائي لكل سجل (Every Log)</span>
                  </label>
                </div>

                {/* Save and Test Buttons */}
                <div className="flex flex-wrap gap-2 pt-3">
                  <button
                    type="button"
                    onClick={handleSaveTelegramConfig}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>حفظ إعدادات البوت</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestTgConnection}
                    disabled={isTestingTgConnection}
                    className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isTestingTgConnection ? 'animate-spin' : ''}`} />
                    <span>{isTestingTgConnection ? 'جاري الاختبار...' : 'اختبار إرسال رسالة تجريبية'}</span>
                  </button>
                </div>
              </div>

              {/* Telegram Commands Console & Tester */}
              <div className="bg-slate-900 p-5 rounded-2xl text-slate-100 border border-slate-800 space-y-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    <h4 className="text-xs font-black text-slate-200 uppercase tracking-wide">
                      محاكي ومنفذ أوامر Telegram (Telegram Commands Engine)
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">7 Interactive Commands</span>
                </div>

                <p className="text-xs text-slate-400">
                  يدعم البوت الأوامر التفاعلية الآتية للاستعلام الفوري عن حالة المركز والإيرادات والجلسات:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <span className="text-sky-400 font-black font-mono">/today</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">ملخص اليوم والإيراد الكلي والجلسات</p>
                  </div>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <span className="text-sky-400 font-black font-mono">/sessions</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">تفاصيل الجلسات الشغالة والمكتملة</p>
                  </div>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <span className="text-sky-400 font-black font-mono">/revenue</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">تقرير تفصيلي بالإيراد المالي لكل فرع</p>
                  </div>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <span className="text-sky-400 font-black font-mono">/status</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">حالة النظام والسيرفر والأجهزة</p>
                  </div>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <span className="text-sky-400 font-black font-mono">/branches</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">قائمة الفروع وأكواد الشيفت والأجهزة</p>
                  </div>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <span className="text-sky-400 font-black font-mono">/captains</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">قائمة الكباتن المسجلين وحالاتهم</p>
                  </div>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 sm:col-span-2">
                    <span className="text-sky-400 font-black font-mono">/shift</span>
                    <p className="text-[10px] text-slate-300 mt-0.5">تقرير الشيفت الحالي النشط وأعداد الأجيام</p>
                  </div>
                </div>

                {/* Tester Console Input */}
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-black text-slate-300 block">اختر أمراً لاختباره ومعاينة المخرجات:</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={testCmd}
                      onChange={(e) => setTestCmd(e.target.value)}
                      className="flex-1 bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-sky-300 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="/today">/today — (ملخص اليوم والإيرادات)</option>
                      <option value="/sessions">/sessions — (حالة الجلسات النشطة)</option>
                      <option value="/revenue">/revenue — (تقرير الأرباح والإيراد)</option>
                      <option value="/status">/status — (حالة السيرفر والنظام)</option>
                      <option value="/branches">/branches — (قائمة الفروع والتفاصيل)</option>
                      <option value="/captains">/captains — (حسابات الكباتن)</option>
                      <option value="/shift">/shift — (تقرير الشيفت النشط)</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleRunTgCommand}
                      disabled={isExecutingCmd}
                      className="py-2.5 px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-xs transition cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
                    >
                      <span>{isExecutingCmd ? 'جاري التنفيذ...' : 'تنفيذ الأمر (Run)'}</span>
                    </button>
                  </div>
                </div>

                {/* Console Output Display */}
                {commandResultOutput && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-slate-400">معاينة نص الرسالة الصادرة لـ Telegram:</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (tgBotToken && tgChatId) {
                            TelegramService.sendMessage(commandResultOutput, tgBotToken, tgChatId);
                            setTgFeedbackMsg({ type: 'success', text: 'تم إرسال نتيجة الأمر بنجاح للقناة على تلجرام!' });
                          } else {
                            setTgFeedbackMsg({ type: 'error', text: 'يرجى التأكد من إدخال توكين البوت ومعرف الشات أولاً' });
                          }
                        }}
                        className="text-[10px] font-bold text-sky-400 hover:underline cursor-pointer"
                      >
                        إرسال نتيجة هذا الأمر فوراً إلى القناة 🚀
                      </button>
                    </div>
                    <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs font-mono text-emerald-400 whitespace-pre-wrap leading-relaxed overflow-x-auto dir-ltr text-left">
                      {commandResultOutput}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: FIREBASE SYNC LAYER & OFFLINE ENGINE REPORT */}
          {activeTab === 'sync' && (
            <div className="space-y-6">
              {/* Header Card */}
              <div className="bg-indigo-50/80 p-5 rounded-2xl border-2 border-indigo-600/30 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                      <CloudUpload className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-indigo-950">نظام المزامنة الآلية مع كلاود Firebase (Sync Layer)</h3>
                      <p className="text-xs text-indigo-800 font-bold">
                        تخزين Local Storage هو القاعدة الرئيسية (100% Offline App)، وتعمل Firebase كطبقة مزامنة خلفية.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black border flex items-center gap-1.5 ${
                        syncReport.isOnline
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      {syncReport.isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                      <span>{syncReport.isOnline ? 'الاتصال متوفر (Online)' : 'بدون إنترنت (Offline)'}</span>
                    </span>
                  </div>
                </div>

                {/* Feedback Notification Banner */}
                {syncFeedback && (
                  <div className="p-3 rounded-xl bg-indigo-900 text-indigo-100 text-xs font-bold flex items-center gap-2 shadow-inner">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{syncFeedback}</span>
                  </div>
                )}

                {/* Status Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold block">حالة الاتصال بـ Firebase:</span>
                    <span className="text-xs font-black text-indigo-900 flex items-center gap-1 mt-0.5">
                      <Database className="w-3.5 h-3.5 text-indigo-600" />
                      {syncReport.firebaseInitialized ? 'متصل وجاهز' : 'غير متصل / مؤجل'}
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold block">مهام الانتظار (Pending Queue):</span>
                    <span className="text-xs font-black text-amber-600 mt-0.5 block">
                      {syncReport.pendingJobsCount} عملية مؤجلة
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold block">المكتملة (Completed Jobs):</span>
                    <span className="text-xs font-black text-emerald-600 mt-0.5 block">
                      {syncReport.completedJobsCount} عملية ناجحة
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold block">النزاعات المحلولة (Conflicts):</span>
                    <span className="text-xs font-black text-indigo-600 mt-0.5 block">
                      {syncReport.conflictsResolvedCount} حالة تم حفظ أحدثها
                    </span>
                  </div>
                </div>

                {/* Sync Action Controls */}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleManualSyncNow}
                    disabled={isManualSyncing}
                    className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isManualSyncing ? 'animate-spin' : ''}`} />
                    <span>{isManualSyncing ? 'جاري المزامنة...' : 'مزامنة فورية الآن (Sync Now)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      refreshSyncReport();
                      setSyncFeedback('🔄 تم تحديث تقرير المزامنة الحالي.');
                      setTimeout(() => setSyncFeedback(null), 3000);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4 text-indigo-300" />
                    <span>تحديث تقرير الحالة</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearCompletedSyncJobs}
                    className="py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-black text-xs shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
                    <span>تنظيف السجلات القديمة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(syncReport, null, 2));
                      const downloadAnchor = document.createElement('a');
                      downloadAnchor.setAttribute('href', dataStr);
                      downloadAnchor.setAttribute('download', `rava_firebase_sync_report_${Date.now()}.json`);
                      document.body.appendChild(downloadAnchor);
                      downloadAnchor.click();
                      downloadAnchor.remove();
                    }}
                    className="py-2.5 px-4 rounded-xl bg-indigo-100 hover:bg-indigo-200 text-indigo-900 border border-indigo-300 font-black text-xs shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 text-indigo-700" />
                    <span>تصدير تقرير المزامنة JSON</span>
                  </button>
                </div>
              </div>

              {/* Sync Queue Breakdown & Audit Table */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                      طابور مهام المزامنة (Sync Jobs Queue) — {syncReport.queue.length} عنصر
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    آخر عملية مزامنة ناجحة:{' '}
                    {syncReport.lastSyncTimestamp ? new Date(syncReport.lastSyncTimestamp).toLocaleTimeString('ar-EG') : 'لم تتم بعد'}
                  </span>
                </div>

                {syncReport.queue.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                    <p className="text-xs font-black text-slate-700">طابور المزامنة فارغ بالكامل!</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      جميع التعديلات المحلية مزامنة ومحفوظة بنجاح في قاعدة بيانات Local Storage و Firebase.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                    <table className="w-full text-right dir-rtl">
                      <thead>
                        <tr className="bg-slate-100 text-[11px] font-black text-slate-700 border-b border-slate-200">
                          <th className="p-3">نوع الكيان (Entity)</th>
                          <th className="p-3">نوع الإجراء</th>
                          <th className="p-3">حالة العملية</th>
                          <th className="p-3">التوقيت الزمنى</th>
                          <th className="p-3">إعادة المحاولة</th>
                          <th className="p-3">ملاحظات / الأخطاء</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs font-bold text-slate-800">
                        {syncReport.queue.map((job) => (
                          <tr key={job.id} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-mono text-indigo-950">{job.entity}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                  job.action === 'UPSERT'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {job.action}
                              </span>
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                  job.status === 'COMPLETED'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : job.status === 'PENDING'
                                    ? 'bg-amber-100 text-amber-800 animate-pulse'
                                    : job.status === 'CONFLICT_RESOLVED'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {job.status}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-[10px] text-slate-500">
                              {new Date(job.timestamp).toLocaleTimeString('ar-EG')}
                            </td>
                            <td className="p-3 font-mono text-slate-600">{job.retryCount || 0}</td>
                            <td className="p-3 text-[11px] text-slate-500 max-w-xs truncate">
                              {job.error || 'لا توجد أخطاء'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="pt-4 border-t border-slate-200">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer border border-slate-300"
          >
            إغلاق نافذة الإعدادات
          </button>
        </div>

        {/* Delete Branch Confirmation Modal */}
        <ConfirmDeleteModal
          isOpen={!!deleteConfirmBranch}
          title="تأكيد حذف الفرع"
          message={`هل أنت متأكد من حذف فرع "${deleteConfirmBranch?.name || ''}" بجميع أجهزته، وجلساته، وسجلاته، وإعداداته نهائيًا؟\nلا يمكن التراجع عن هذا الإجراء.`}
          confirmText="حذف الفرع نهائياً"
          onConfirm={() => deleteConfirmBranch && executeDeleteBranch(deleteConfirmBranch.id)}
          onClose={() => setDeleteConfirmBranch(null)}
        />

        {/* Delete Captain Confirmation Modal */}
        <ConfirmDeleteModal
          isOpen={!!deleteConfirmCaptain}
          title="تأكيد حذف حساب الكابتن"
          message={`هل أنت متأكد من حذف حساب الكابتن "${deleteConfirmCaptain?.fullName || ''}"؟\nسيتم إزالة صلاحيات هذا الكابتن وسجلاته.`}
          confirmText="حذف حساب الكابتن"
          onConfirm={() => deleteConfirmCaptain && executeDeleteCaptain(deleteConfirmCaptain.id)}
          onClose={() => setDeleteConfirmCaptain(null)}
        />

        {/* Delete Admin Confirmation Modal */}
        <ConfirmDeleteModal
          isOpen={!!deleteConfirmAdmin}
          title="تأكيد حذف حساب الأدمن"
          message={`هل أنت متأكد من حذف حساب الأدمن "${deleteConfirmAdmin?.fullName || ''}"؟\nسيتم إزالة كافة صلاحياته من النظام.`}
          confirmText="حذف حساب الأدمن"
          onConfirm={() => deleteConfirmAdmin && executeDeleteAdmin(deleteConfirmAdmin.id)}
          onClose={() => setDeleteConfirmAdmin(null)}
        />
      </div>
    </div>
  );
};
