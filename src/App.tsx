import React, { useState, useEffect, useRef } from 'react';
import {
  GameDevice,
  DeviceType,
  BranchInfo,
  UserRole,
  ActivityLog,
  AppCustomTexts,
  AppBranding,
  CaptainUser,
} from './types';
import { RavaStore } from './lib/store';
import { INITIAL_BRANCHES } from './lib/initialData';
import { LogService } from './services/LogService';
import { TelegramService } from './services/TelegramService';
import { FirebaseSyncService } from './services/FirebaseSyncService';
import { ExcelExportService } from './services/ExcelExportService';
import { ReportService } from './services/ReportService';
import { SessionManager } from './services/SessionManager';
import { VersionService } from './services/VersionService';
import { BranchService } from './services/BranchService';
import { GameService } from './services/GameService';
import { SettingsService } from './services/SettingsService';
import { FirebaseService, BranchSyncManager } from './firebase';
import { tts } from './lib/tts';
import { sendTelegramMessage, formatTelegramEvent } from './lib/telegram';

import { SplashScreen } from './components/SplashScreen';
import { LoginScreen } from './components/LoginScreen';
import { Header } from './components/Header';
import { DeviceGrid } from './components/DeviceGrid';
import { OptionsModal } from './components/OptionsModal';
import { TransferSessionModal } from './components/TransferSessionModal';
import { CancelReasonDialog } from './components/CancelReasonDialog';
import { StaffModeDialog } from './components/StaffModeDialog';
import { ShiftFooter } from './components/ShiftFooter';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminSettingsModal } from './components/AdminSettingsModal';
import { AddGameModal } from './components/AddGameModal';
import { AppTextsModal } from './components/AppTextsModal';

export default function App() {
  // Splash Screen State
  const [showSplash, setShowSplash] = useState<boolean>(true);

  // Persistent Session & User Auth State
  const [user, setUser] = useState<string | null>(() => {
    const sess = SessionManager.getSession();
    return sess ? sess.username : null;
  });
  const [role, setRole] = useState<UserRole>(() => {
    const sess = SessionManager.getSession();
    return sess ? sess.role : 'captain';
  });
  const [activeBranchId, setActiveBranchId] = useState<string>(() => {
    const sess = SessionManager.getSession();
    return sess ? sess.branchId : 'branch_1';
  });

  // Master Data State
  const [branches, setBranches] = useState<BranchInfo[]>(() => RavaStore.getBranches() || INITIAL_BRANCHES);
  const [allGamesMap, setAllGamesMap] = useState<Record<string, GameDevice[]>>(() =>
    RavaStore.getAllGamesMap()
  );
  const [logs, setLogs] = useState<ActivityLog[]>(() => RavaStore.getLogs());
  const [appTexts, setAppTexts] = useState<AppCustomTexts>(() => RavaStore.getAppTexts());
  const [branding, setBranding] = useState<AppBranding>(() => RavaStore.getAppBranding());

  // Active Branch Devices
  const activeBranch = (branches || []).find((b) => b.id === activeBranchId) || (branches || [])[0] || INITIAL_BRANCHES[0];
  const devices = allGamesMap[activeBranchId] || RavaStore.getGamesForBranch(activeBranchId);

  // UI Modals & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [selectedDeviceForOptions, setSelectedDeviceForOptions] = useState<GameDevice | null>(null);
  const [showDashboard, setShowDashboard] = useState<boolean>(false);
  const [showAdminSettings, setShowAdminSettings] = useState<boolean>(false);
  const [adminSettingsTab, setAdminSettingsTab] = useState<'branches' | 'branding' | 'captains' | 'admins' | 'texts' | 'reports' | 'telegram' | 'sync'>('branches');
  const [showAddGame, setShowAddGame] = useState<boolean>(false);
  const [showAppTextsModal, setShowAppTextsModal] = useState<boolean>(false);

  // Active Dialog Targets
  const [cancelDialogDevice, setCancelDialogDevice] = useState<GameDevice | null>(null);
  const [staffDialogDevice, setStaffDialogDevice] = useState<GameDevice | null>(null);
  const [transferSessionDevice, setTransferSessionDevice] = useState<GameDevice | null>(null);

  // Ref to track spoken alerts
  const spokenAlertsRef = useRef<Set<string>>(new Set());

  // Startup Initialization & Realtime Subscriptions
  useEffect(() => {
    try {
      VersionService.init();
      FirebaseService.getInstance().init();
      console.log('[RAVA] Initializing Firebase-First Cloud Architecture for project rava-a2298...');

      // 1. Realtime listener for Branches
      const unsubBranches = BranchService.subscribeBranches((updatedBranches) => {
        setBranches(updatedBranches && updatedBranches.length > 0 ? updatedBranches : INITIAL_BRANCHES);
      });

      // 2. Realtime listener for Games/Devices across branches
      const unsubGames = GameService.subscribeAllGames((updatedGamesMap) => {
        setAllGamesMap(updatedGamesMap);
      });

      // 3. Realtime listener for Activity Logs
      const unsubLogs = LogService.subscribeLogs((updatedLogs) => {
        setLogs(updatedLogs);
      });

      // 4. Realtime listener for App Texts
      const unsubTexts = SettingsService.subscribeAppTexts((updatedTexts) => {
        setAppTexts(updatedTexts);
      });

      // 5. Realtime listener for App Branding
      const unsubBranding = SettingsService.subscribeAppBranding((updatedBranding) => {
        setBranding(updatedBranding);
      });

      TelegramService.initCheckpointScheduler();

      return () => {
        unsubBranches();
        unsubGames();
        unsubLogs();
        unsubTexts();
        unsubBranding();
      };
    } catch (startupErr: any) {
      console.error('[RAVA STARTUP ERROR]', startupErr, startupErr?.message, startupErr?.stack);
      setShowSplash(false);
    }
  }, []);

  // Save active devices directly to Firestore on change
  const updateActiveBranchDevices = (
    updater: (prev: GameDevice[]) => GameDevice[]
  ) => {
    setAllGamesMap((prevMap) => {
      const currentDevices = prevMap[activeBranchId] || [];
      const nextDevices = updater(currentDevices);
      GameService.saveGamesForBranch(activeBranchId, nextDevices);
      return {
        ...prevMap,
        [activeBranchId]: nextDevices,
      };
    });
  };

  // Main 1-second interval timer loop for active sessions
  useEffect(() => {
    const interval = setInterval(() => {
      setAllGamesMap((prevMap) => {
        const currentDevices = prevMap[activeBranchId] || [];
        const now = Date.now();
        let changed = false;

        const updated = currentDevices.map((device) => {
          if (!device.active || device.isPaused) return device;

          const isInstant =
            device.category === 'Car' ||
            device.category === 'Motor' ||
            device.id.toLowerCase().includes('car') ||
            device.id.toLowerCase().includes('motor');
          if (isInstant) return device;

          let displayTime = device.time;
          if (device.endTime) {
            displayTime = Math.max(0, Math.floor((device.endTime - now) / 1000));
          } else {
            displayTime = Math.max(0, device.time - 1);
          }

          // Calculate games passed
          const totalSecondsPassed = device.initialMinutes * 60 - displayTime;
          const minutesPassed = Math.floor(totalSecondsPassed / 60);
          let newCount = device.count;
          let newLastCounted = device.lastCountedMinute;

          const stdMins = activeBranch ? activeBranch.standardMinutes : 10;
          if (minutesPassed >= newLastCounted + stdMins) {
            newCount += 1;
            newLastCounted += stdMins;
            changed = true;
          }

          // Voice Alerts
          if (!soundMuted) {
            if (displayTime <= 60 && displayTime > 30) {
              const alertKey = `${device.id}_60s`;
              if (!spokenAlertsRef.current.has(alertKey)) {
                tts.speak(`${device.name || device.id} ${appTexts.voiceAlert60s || '60 seconds remaining'}`);
                spokenAlertsRef.current.add(alertKey);
              }
            } else if (displayTime <= 30 && displayTime > 0) {
              const alertKey = `${device.id}_30s`;
              if (!spokenAlertsRef.current.has(alertKey)) {
                tts.speak(`${device.name || device.id} ${appTexts.voiceAlert30s || '30 seconds remaining'}`);
                spokenAlertsRef.current.add(alertKey);
              }
            } else if (displayTime <= 0 && device.active) {
              const alertKey = `${device.id}_finished`;
              if (!spokenAlertsRef.current.has(alertKey)) {
                tts.speak(`${device.name || device.id} ${appTexts.voiceAlertFinished || 'finished'}`);
                spokenAlertsRef.current.add(alertKey);
              }
            }
          }

          // Auto complete session at 0 seconds
          let isStillActive = device.active;
          let finalEndTime = device.endTime;
          if (displayTime <= 0) {
            if (device.active) {
              LogService.createLog({
                action: 'End Session',
                branchId: activeBranchId,
                branchName: activeBranch?.name || '',
                userId: user || 'SYSTEM',
                userName: user || 'System Timer',
                role: role || 'system',
                deviceId: device.id,
                deviceName: device.name || device.id,
                details: `Session ended for ${device.name || device.id}`,
                notes: `انتهاء الجلسة للجهاز (${device.name || device.id})`,
              });
            }
            isStillActive = false;
            finalEndTime = null;
            displayTime = stdMins * 60;
            changed = true;
          }

          if (displayTime !== device.time || newCount !== device.count) {
            changed = true;
          }

          return {
            ...device,
            time: displayTime,
            count: newCount,
            lastCountedMinute: newLastCounted,
            active: isStillActive,
            endTime: finalEndTime,
          };
        });

        if (changed) {
          GameService.saveGamesForBranch(activeBranchId, updated);
          return { ...prevMap, [activeBranchId]: updated };
        }
        return prevMap;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeBranchId, soundMuted, activeBranch, appTexts]);

  // Handle Logins
  const handleAdminLoginSuccess = () => {
    const adminUser = 'Super Admin (ahmed)';
    setUser(adminUser);
    setRole('admin');

    SessionManager.saveSession({
      userId: 'admin_master',
      username: adminUser,
      role: 'admin',
      branchId: activeBranchId,
    });

    // LogService automatically triggers Telegram notification via TelegramService.notifyLog
    LogService.createLog({
      action: 'ADMIN_LOGIN',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: 'admin_master',
      userName: adminUser,
      role: 'admin',
      details: 'Super Admin logged into system',
      notes: 'دخول الأدمن الرئيسي للنظام بنجاح',
    });
    setLogs(LogService.getLogs());
  };

  const handleCaptainLoginSuccess = (branch: BranchInfo, captain?: CaptainUser) => {
    const captainName = captain?.fullName || captain?.username
      ? `Captain ${captain.fullName || captain.username}`
      : `Captain (${branch.name})`;
    setUser(captainName);
    setRole('captain');
    setActiveBranchId(branch.id);

    SessionManager.saveSession({
      userId: captain?.id || branch.id,
      username: captainName,
      role: 'captain',
      branchId: branch.id,
    });

    // Hide any admin screens
    setShowDashboard(false);
    setShowAdminSettings(false);
    setShowAddGame(false);
    setShowAppTextsModal(false);

    // LogService automatically triggers Telegram notification via TelegramService.notifyLog
    LogService.createLog({
      action: 'CAPTAIN_LOGIN',
      branchId: branch.id,
      branchName: branch.name,
      userId: captain?.id || branch.id,
      userName: captainName,
      role: 'captain',
      details: `Captain logged in for branch ${branch.name}`,
      notes: `دخول الكابتن ${captainName} عبر حساب الفرع (${branch.name})`,
    });
    setLogs(LogService.getLogs());
  };

  // Device Single Tap (Timer start/pause/resume OR Quick Game click)
  const handleTapDevice = (device: GameDevice) => {
    const isQuickGame =
      device.deviceType === 'quick_game' ||
      device.category === 'Quick Game' ||
      device.category === 'Car' ||
      device.category === 'Motor' ||
      device.id.toLowerCase().includes('car') ||
      device.id.toLowerCase().includes('motor');

    if (isQuickGame) {
      const updatedCount = device.count + 1;
      const nowIso = new Date().toISOString();

      updateActiveBranchDevices((prev) =>
        prev.map((d) =>
          d.id === device.id
            ? {
                ...d,
                count: updatedCount,
                deviceType: 'quick_game',
                category: 'Quick Game',
                lastQuickGameAt: nowIso,
              }
            : d
        )
      );

      LogService.createLog({
        action: 'QUICK_GAME_CLICK',
        branchId: activeBranchId,
        branchName: activeBranch?.name || '',
        userId: user || '',
        userName: user || '',
        role: role,
        deviceId: device.id,
        deviceName: device.name || device.id,
        details: `Quick Game click for ${device.name || device.id}. New count: ${updatedCount}`,
        notes: `تسجيل جيم سريع (+1) بضغطة زر للجهاز (${device.name || device.id}) - الإجمالي: ${updatedCount}`,
      });
      setLogs(LogService.getLogs());

      if (!soundMuted) {
        tts.speak(`${device.name || device.id} جيم ${updatedCount}`);
      }
      return;
    }

    const stdMins = activeBranch ? activeBranch.standardMinutes : 10;

    if (!device.active) {
      LogService.createLog({
        action: 'Start Session',
        branchId: activeBranchId,
        branchName: activeBranch?.name || '',
        userId: user || '',
        userName: user || '',
        role: role,
        deviceId: device.id,
        deviceName: device.name || device.id,
        details: `Started ${stdMins} min session for ${device.name || device.id}`,
        notes: `بدء جلسة جديدة للجهاز (${device.name || device.id}) لمدة ${stdMins} دقيقة`,
      });
    } else if (!device.isPaused) {
      LogService.createLog({
        action: 'Pause Session',
        branchId: activeBranchId,
        branchName: activeBranch?.name || '',
        userId: user || '',
        userName: user || '',
        role: role,
        deviceId: device.id,
        deviceName: device.name || device.id,
        details: `Paused session for ${device.name || device.id}`,
        notes: `إيقاف مؤقت للجلسة للجهاز (${device.name || device.id})`,
      });
    } else {
      LogService.createLog({
        action: 'Resume Session',
        branchId: activeBranchId,
        branchName: activeBranch?.name || '',
        userId: user || '',
        userName: user || '',
        role: role,
        deviceId: device.id,
        deviceName: device.name || device.id,
        details: `Resumed session for ${device.name || device.id}`,
        notes: `استئناف الجلسة للجهاز (${device.name || device.id})`,
      });
    }
    setLogs(LogService.getLogs());

    updateActiveBranchDevices((prev) =>
      prev.map((d) => {
        if (d.id !== device.id) return d;

        if (!d.active) {
          return {
            ...d,
            active: true,
            isPaused: false,
            isStaffMode: false,
            time: stdMins * 60,
            initialMinutes: stdMins,
            endTime: Date.now() + stdMins * 60 * 1000,
            lastCountedMinute: 0,
          };
        } else if (!d.isPaused) {
          return { ...d, isPaused: true };
        } else {
          return {
            ...d,
            isPaused: false,
            endTime: Date.now() + d.time * 1000,
          };
        }
      })
    );
  };

  // Device Options Double Tap
  const handleDoubleTapDevice = (device: GameDevice) => {
    setSelectedDeviceForOptions(device);
  };

  // Update Preset Game Time
  const handleUpdateGameTime = (deviceId: string, mins: number, isStaff: boolean) => {
    const targetDev = devices.find((d) => d.id === deviceId);
    LogService.createLog({
      action: 'Start Session',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || '',
      userName: user || '',
      role: role,
      deviceId: deviceId,
      deviceName: targetDev?.name || deviceId,
      details: `Started ${mins} min session for ${targetDev?.name || deviceId}`,
      notes: `بدء جلسة مخصصة للجهاز (${targetDev?.name || deviceId}) لمدة ${mins} دقيقة`,
    });
    setLogs(LogService.getLogs());

    updateActiveBranchDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        return {
          ...d,
          active: true,
          isPaused: false,
          isStaffMode: isStaff,
          time: mins * 60,
          initialMinutes: mins,
          endTime: Date.now() + mins * 60 * 1000,
          lastCountedMinute: 0,
        };
      })
    );
  };

  // Switch Device (نقل الجلسة)
  const handleSwitchDevice = (sourceId: string, targetId: string) => {
    const sourceDev = devices.find((d) => d.id === sourceId);
    const targetDev = devices.find((d) => d.id === targetId);

    if (!sourceDev || !targetDev) return;

    updateActiveBranchDevices((prev) =>
      prev.map((d) => {
        if (d.id === targetId) {
          return {
            ...d,
            active: sourceDev.active,
            isPaused: sourceDev.isPaused,
            isStaffMode: sourceDev.isStaffMode,
            time: sourceDev.time,
            initialMinutes: sourceDev.initialMinutes,
            endTime: sourceDev.endTime,
            lastCountedMinute: sourceDev.lastCountedMinute,
            count: d.count + sourceDev.count,
          };
        }
        if (d.id === sourceId) {
          const stdMins = activeBranch ? activeBranch.standardMinutes : 10;
          return {
            ...d,
            active: false,
            isPaused: false,
            isStaffMode: false,
            time: stdMins * 60,
            endTime: null,
            count: 0,
            lastCountedMinute: 0,
          };
        }
        return d;
      })
    );

    // Activity Log & Telegram
    LogService.createLog({
      action: 'Transfer Session',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || '',
      userName: user || '',
      role: role,
      deviceId: sourceId,
      deviceName: sourceDev.name || sourceDev.id,
      details: `Switched session from ${sourceDev.name || sourceDev.id} to ${targetDev.name || targetDev.id}`,
      notes: `نقل الجلسة والعداد من (${sourceDev.name || sourceDev.id}) إلى (${
        targetDev.name || targetDev.id
      })`,
    });
    setLogs(LogService.getLogs());

    const msg = formatTelegramEvent({
      type: 'SWITCH_GAME',
      branchName: activeBranch?.name,
      user: user || 'Captain',
      details: `تم تبديل الجلسة من [${sourceDev.name || sourceDev.id}] إلى [${
        targetDev.name || targetDev.id
      }]`,
    });
    sendTelegramMessage(activeBranch?.telegramToken, activeBranch?.chatId, msg);
  };

  // Confirm Cancel Game (with mandatory reason & notes)
  const handleConfirmCancelGame = (reason: string, notes: string) => {
    if (!cancelDialogDevice) return;
    const deviceId = cancelDialogDevice.id;
    const devName = cancelDialogDevice.name || deviceId;

    const stdMins = activeBranch ? activeBranch.standardMinutes : 10;

    updateActiveBranchDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              active: false,
              isPaused: false,
              isStaffMode: false,
              time: stdMins * 60,
              endTime: null,
            }
          : d
      )
    );

    // Add Log & Send Telegram via LogService
    LogService.createLog({
      action: 'Cancel Session',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || '',
      userName: user || '',
      role: role,
      deviceId: deviceId,
      deviceName: devName,
      details: `Session cancelled for ${devName}. Reason: ${reason}`,
      notes: `إلغاء الجلسة للجهاز (${devName}) - السبب: ${reason} - الملاحظات: ${notes}`,
    });
    setLogs(LogService.getLogs());

    setCancelDialogDevice(null);
  };

  // Confirm Staff Mode (with mandatory reason & notes)
  const handleConfirmStaffMode = (reason: string, notes: string) => {
    if (!staffDialogDevice) return;
    const deviceId = staffDialogDevice.id;
    const devName = staffDialogDevice.name || deviceId;

    updateActiveBranchDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              active: true,
              isPaused: false,
              isStaffMode: true,
              staffReason: reason,
              staffNotes: notes,
            }
          : d
      )
    );

    RavaStore.addLog({
      user: user || 'Captain',
      branchId: activeBranchId,
      action: 'STAFF_MODE',
      notes: `تفعيل وضع الاستاف للجهاز (${devName}) - السبب: ${reason} - الملاحظات: ${notes}`,
    });
    setLogs(RavaStore.getLogs());

    setStaffDialogDevice(null);
  };

  // Session Transfer (Captain & Admin allowed)
  const handleTransferSession = (sourceId: string, targetId: string) => {
    const sourceDev = devices.find((d) => d.id === sourceId);
    const targetDev = devices.find((d) => d.id === targetId);

    if (!sourceDev || !targetDev) return;

    const stdMins = activeBranch ? activeBranch.standardMinutes : 10;

    updateActiveBranchDevices((prev) =>
      prev.map((d) => {
        if (d.id === targetId) {
          return {
            ...d,
            active: sourceDev.active,
            isPaused: sourceDev.isPaused,
            isStaffMode: sourceDev.isStaffMode,
            time: sourceDev.time,
            initialMinutes: sourceDev.initialMinutes,
            endTime: sourceDev.endTime,
            lastCountedMinute: sourceDev.lastCountedMinute,
            count: sourceDev.count,
          };
        }
        if (d.id === sourceId) {
          return {
            ...d,
            active: false,
            isPaused: false,
            isStaffMode: false,
            time: stdMins * 60,
            endTime: null,
            count: 0,
            lastCountedMinute: 0,
          };
        }
        return d;
      })
    );

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeStr = `${hours}:${minutes}`;

    const captainDisplayName = user || 'Captain Ahmed';
    const oldName = sourceDev.name || sourceDev.id;
    const newName = targetDev.name || targetDev.id;

    const logNotes = `Session transferred from ${oldName} to ${newName} by ${captainDisplayName} at ${timeStr}.`;

    // Save log locally
    LogService.createLog({
      action: 'Transfer Session',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || '',
      userName: captainDisplayName,
      role: role,
      deviceId: sourceId,
      deviceName: oldName,
      details: `Session transferred from ${oldName} to ${newName}`,
      notes: logNotes,
    });
    setLogs(LogService.getLogs());

    setTransferSessionDevice(null);
  };

  // Deduct Count (-1)
  const handleDeductCount = (deviceId: string) => {
    updateActiveBranchDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, count: Math.max(0, d.count - 1) } : d))
    );

    RavaStore.addLog({
      user: user || 'Captain',
      branchId: activeBranchId,
      action: 'DEDUCT_COUNT',
      notes: `خصم جيم واحد (-1) للجهاز (${deviceId})`,
    });
    setLogs(RavaStore.getLogs());
  };

  // Delete Device
  const handleDeleteDevice = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    const devName = target?.name || deviceId;

    const updatedDevices = devices.filter((d) => d.id !== deviceId);

    updateActiveBranchDevices(() => updatedDevices);

    if (selectedDeviceForOptions?.id === deviceId) {
      setSelectedDeviceForOptions(null);
    }

    LogService.createLog({
      action: 'GAME_DELETE',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || 'admin',
      userName: user || 'Super Admin',
      role: role,
      deviceId: deviceId,
      deviceName: devName,
      details: `Device ${devName} (ID: ${deviceId}) permanently deleted from branch "${activeBranch?.name}"`,
      notes: `تم حذف الجهاز (${devName}) نهائياً وتفريغ المكان والعدادات بالكامل.`,
    });
    setLogs(LogService.getLogs());
  };

  // Update Device Name
  const handleUpdateDeviceName = (deviceId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;

    const target = devices.find((d) => d.id === deviceId);
    const oldName = target?.name || deviceId;

    updateActiveBranchDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, name: trimmed } : d))
    );

    LogService.createLog({
      action: 'GAME_UPDATE',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || 'admin',
      userName: user || 'Super Admin',
      role: role,
      deviceId: deviceId,
      deviceName: trimmed,
      details: `Game name updated from "${oldName}" to "${trimmed}"`,
      notes: `تم تعديل اسم الجهاز من (${oldName}) إلى (${trimmed})`,
      oldValue: oldName,
      newValue: trimmed,
    });
    setLogs(LogService.getLogs());

    setSelectedDeviceForOptions((prev) => (prev && prev.id === deviceId ? { ...prev, name: trimmed } : prev));
  };

  // Update Device Image
  const handleUpdateDeviceImage = (deviceId: string, imageUrl: string) => {
    const target = devices.find((d) => d.id === deviceId);
    const devName = target?.name || deviceId;

    updateActiveBranchDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, imageUrl } : d))
    );

    LogService.createLog({
      action: 'GAME_UPDATE',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || 'admin',
      userName: user || 'Super Admin',
      role: role,
      deviceId: deviceId,
      deviceName: devName,
      details: `Device image updated for ${devName}`,
      notes: `تم تغيير صورة الجهاز (${devName}) بنجاح`,
    });
    setLogs(LogService.getLogs());

    setSelectedDeviceForOptions((prev) => (prev && prev.id === deviceId ? { ...prev, imageUrl } : prev));
  };

  // Add Game (Single Device Creation)
  const handleAddGames = (
    gamesData: Array<{
      name: string;
      imageUrl: string;
      category?: 'Timer' | 'Quick Game' | string;
    }>
  ) => {
    const stdMins = activeBranch ? activeBranch.standardMinutes : 10;
    const newDevices: GameDevice[] = gamesData.map((g, index) => {
      const category = g.category === 'Quick Game' ? 'Quick Game' : 'Timer';
      const deviceType: DeviceType = category === 'Quick Game' ? 'quick_game' : 'timer';
      return {
        id: `dev_${Date.now()}_${index}_${Math.random().toString(36).substring(2, 6)}`,
        name: g.name,
        deviceType,
        category,
        imageUrl: g.imageUrl || '',
        active: false,
        isPaused: false,
        isStaffMode: false,
        count: 0,
        time: stdMins * 60,
        initialMinutes: stdMins,
        endTime: null,
        lastCountedMinute: 0,
      };
    });

    updateActiveBranchDevices((prev) => [...prev, ...newDevices]);

    const addedNames = newDevices.map((d) => d.name).join(', ');

    LogService.createLog({
      action: 'GAME_ADDED',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || 'admin',
      userName: user || 'Super Admin',
      role: role,
      details: `Added new device to branch "${activeBranch?.name}": ${addedNames}`,
      notes: `تم إضافة جهاز جديد (${addedNames}) بتصنيف (${newDevices[0]?.category || 'Timer'}) للفرع.`,
    });
    setLogs(LogService.getLogs());
  };

  // Manual Adjust (+1 / -1)
  const handleManualAdjust = (val: number) => {
    const updatedBranches = (branches || []).map((b) =>
      b.id === activeBranchId
        ? { ...b, manualAdjustment: b.manualAdjustment + val }
        : b
    );
    setBranches(updatedBranches);
    RavaStore.saveBranches(updatedBranches);

    RavaStore.addLog({
      user: user || 'Captain',
      branchId: activeBranchId,
      action: 'MANUAL_ADJUSTMENT',
      notes: `تعديل الأجيام يدوياً بـ (${val > 0 ? '+' + val : val})`,
    });
    setLogs(RavaStore.getLogs());
  };

  // End Shift Telegram, Auto Excel Generation & Reset
  const handleEndShiftTelegram = async () => {
    const isCaptain = role !== 'admin';
    const stdPrice = activeBranch ? activeBranch.price : 120;
    const adj = activeBranch ? activeBranch.manualAdjustment : 0;

    const timerDevices = devices.filter((d) => d.deviceType === 'timer' || d.category === 'Timer');
    const quickDevices = devices.filter((d) => d.deviceType === 'quick_game' || d.category === 'Quick Game');

    const timerCount = timerDevices.reduce((sum, d) => sum + (d.count || 0), 0);
    const quickCount = quickDevices.reduce((sum, d) => sum + (d.count || 0), 0);
    const totalCount = adj + timerCount + quickCount;
    const totalRevenue = totalCount * stdPrice;

    const currentBranchLogs = logs.filter((l) => l.branchId === activeBranchId);
    const cancelledCount = currentBranchLogs.filter((l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session').length;
    const staffCount = currentBranchLogs.filter((l) => l.action === 'STAFF_MODE' || l.action === 'Staff Mode').length;
    const runningCount = devices.filter((d) => d.active).length;

    // 1. Generate Daily Shift Excel report (Skip direct file download for Captain, download immediately for Admin)
    let reportFileName = '';
    try {
      const result = ExcelExportService.exportReport({
        scope: 'daily',
        branchId: activeBranchId,
        captainName: user || 'Captain',
        skipDownload: isCaptain,
      });
      reportFileName = result.fileName;
    } catch (e) {
      console.warn('Auto Excel export failed on shift close:', e);
    }

    // 2. Send Enhanced Telegram End Shift Summary Report with per-game stats & report reference
    if (activeBranch) {
      try {
        await TelegramService.sendEndShiftReport({
          branch: activeBranch,
          devices: devices,
          logs: currentBranchLogs,
          closedBy: user || 'Captain',
          reportFileName: reportFileName,
          isCaptain: isCaptain,
        });
      } catch (err) {
        console.warn('Telegram End Shift report failed to send:', err);
      }
    }

    // 3. Archive shift in Firestore via ReportService
    try {
      await ReportService.addShiftArchive({
        id: 'shift_arc_' + Date.now(),
        branchId: activeBranchId,
        branchName: activeBranch?.name || 'الفرع الرئيسي',
        closedBy: user || 'Captain',
        closedAt: new Date().toISOString(),
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        totalRevenue: totalRevenue,
        totalSessions: totalCount + cancelledCount,
        timerSessionsCount: timerCount,
        quickGameClicksCount: quickCount,
        totalGameCount: totalCount,
        cancelledSessions: cancelledCount,
        cancellationReasons: {},
        staffSessions: staffCount,
        runningSessions: runningCount,
      });
    } catch (e) {
      console.warn('Shift archive failed:', e);
    }

    // 4. Reset current branch devices
    const stdMins = activeBranch ? activeBranch.standardMinutes : 10;
    updateActiveBranchDevices((prev) =>
      prev.map((d) => ({
        ...d,
        count: 0,
        active: false,
        isPaused: false,
        isStaffMode: false,
        time: stdMins * 60,
        endTime: null,
      }))
    );

    // 5. Reset manual adjustment
    const updatedBranches = (branches || []).map((b) =>
      b.id === activeBranchId ? { ...b, manualAdjustment: 0 } : b
    );
    setBranches(updatedBranches);
    RavaStore.saveBranches(updatedBranches);

    // 6. Log SHIFT_END (Closes current shift & starts completely NEW Daily Report; Weekly/Monthly continue)
    LogService.createLog({
      action: 'SHIFT_END',
      branchId: activeBranchId,
      branchName: activeBranch?.name || '',
      userId: user || '',
      userName: user || '',
      role: role,
      details: JSON.stringify({
        revenue: `${totalRevenue.toLocaleString()} EGP`,
        sessionsCount: totalCount,
        cancelledSessions: cancelledCount,
        staffSessions: staffCount,
        duration: 'شيفت كامل',
      }),
      notes: `تصفير العدادات وإنهاء الشيفت وأرشفة التقرير. الإيراد: EGP ${totalRevenue}`,
    });
    setLogs(LogService.getLogs());

    // 7. Close sessions for the current branch only
    SessionManager.closeBranchSessions(activeBranchId);
    if (!SessionManager.getSession()) {
      setUser(null);
      setRole('captain');
    }
  };

  // Total shift games count
  const manualAdj = activeBranch ? activeBranch.manualAdjustment : 0;
  const currentPrice = activeBranch ? activeBranch.price : 120;
  const totalCount = manualAdj + devices.reduce((sum, d) => sum + (d.count || 0), 0);

  // Filter devices by search query
  const filteredDevices = devices.filter(
    (d) =>
      d.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.name && d.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  console.log('[DEBUG RENDER App] currentBranches =', branches);

  // 0. Render Splash Screen
  if (showSplash) {
    return (
      <SplashScreen
        branding={branding}
        onFinished={() => setShowSplash(false)}
      />
    );
  }

  // 1. Render Login Screen if not logged in
  if (!user) {
    return (
      <LoginScreen
        branches={branches}
        appTexts={appTexts}
        branding={branding}
        onAdminLogin={handleAdminLoginSuccess}
        onCaptainLogin={handleCaptainLoginSuccess}
      />
    );
  }

  // 2. Main Render
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between font-sans">
      {/* Top Header Navigation */}
      <Header
        branchName={activeBranch?.name || 'الفرع الرئيسي'}
        role={role}
        searchQuery={searchQuery}
        branches={branches}
        activeBranchId={activeBranchId}
        branding={branding}
        onSelectBranch={(bId) => setActiveBranchId(bId)}
        onSearchChange={setSearchQuery}
        onOpenDashboard={() => setShowDashboard(true)}
        onOpenAdminSettings={(tab) => {
          setAdminSettingsTab((tab as any) || 'branches');
          setShowAdminSettings(true);
        }}
        onOpenAppTextsModal={() => setShowAppTextsModal(true)}
        onOpenAddGame={() => setShowAddGame(true)}
        onLogout={() => {
          const isAdm = role === 'admin';
          LogService.createLog({
            action: isAdm ? 'ADMIN_LOGOUT' : 'CAPTAIN_LOGOUT',
            branchId: activeBranchId,
            branchName: activeBranch?.name || '',
            userId: user || '',
            userName: user || '',
            role: role,
            details: `User "${user}" (${role}) logged out from branch "${activeBranch?.name || activeBranchId}"`,
            notes: `تسجيل خروج المستخدم (${user}) دور (${role})`,
          });
          setLogs(LogService.getLogs());
          SessionManager.clearSession();
          setUser(null);
          setRole('captain');
        }}
        soundMuted={soundMuted}
        onToggleSound={() => setSoundMuted(!soundMuted)}
        appTexts={appTexts}
      />

      {/* Main Interactive Device Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto pb-6">
        <DeviceGrid
          devices={filteredDevices}
          onTapDevice={handleTapDevice}
          onDoubleTapDevice={handleDoubleTapDevice}
          appTexts={appTexts}
        />
      </main>

      {/* Shift Footer Bar */}
      <ShiftFooter
        role={role}
        branchName={activeBranch?.name || ''}
        captainName={user}
        totalCount={totalCount}
        manualAdjustment={manualAdj}
        currentPrice={currentPrice}
        onManualAdjust={handleManualAdjust}
        onEndShiftTelegram={handleEndShiftTelegram}
        appTexts={appTexts}
      />

      {/* Options Modal */}
      {selectedDeviceForOptions && (
        <OptionsModal
          device={selectedDeviceForOptions}
          allDevices={devices}
          standardMinutes={activeBranch ? activeBranch.standardMinutes : 10}
          role={role}
          appTexts={appTexts}
          onClose={() => setSelectedDeviceForOptions(null)}
          onUpdateGameTime={handleUpdateGameTime}
          onSwitchDevice={handleSwitchDevice}
          onRequestCancelGame={(devId) => {
            const dev = devices.find((d) => d.id === devId);
            if (dev) setCancelDialogDevice(dev);
          }}
          onRequestStaffMode={(devId) => {
            const dev = devices.find((d) => d.id === devId);
            if (dev) setStaffDialogDevice(dev);
          }}
          onRequestDeductCount={handleDeductCount}
          onDeleteDevice={handleDeleteDevice}
          onUpdateDeviceName={handleUpdateDeviceName}
          onUpdateDeviceImage={handleUpdateDeviceImage}
          onOpenTransferSessionModal={(dev) => setTransferSessionDevice(dev)}
        />
      )}

      {/* Session Transfer Modal */}
      {transferSessionDevice && (
        <TransferSessionModal
          sourceDevice={transferSessionDevice}
          branchName={activeBranch?.name || ''}
          captainName={user}
          allBranchDevices={devices}
          onClose={() => setTransferSessionDevice(null)}
          onConfirmTransfer={handleTransferSession}
        />
      )}

      {/* Cancel Reason Dialog */}
      {cancelDialogDevice && (
        <CancelReasonDialog
          deviceId={cancelDialogDevice.id}
          deviceName={cancelDialogDevice.name || cancelDialogDevice.id}
          onConfirm={handleConfirmCancelGame}
          onClose={() => setCancelDialogDevice(null)}
        />
      )}

      {/* Staff Mode Dialog */}
      {staffDialogDevice && (
        <StaffModeDialog
          deviceId={staffDialogDevice.id}
          deviceName={staffDialogDevice.name || staffDialogDevice.id}
          onConfirm={handleConfirmStaffMode}
          onClose={() => setStaffDialogDevice(null)}
        />
      )}

      {/* Admin Dashboard */}
      {role === 'admin' && showDashboard && (
        <AdminDashboard
          branches={branches}
          allGamesMap={allGamesMap}
          logs={logs}
          onClose={() => setShowDashboard(false)}
        />
      )}

      {/* Admin Branch Settings & Branding Modal */}
      {role === 'admin' && showAdminSettings && (
        <AdminSettingsModal
          initialTab={adminSettingsTab}
          branches={branches}
          currentBranchId={activeBranchId}
          allGamesMap={allGamesMap}
          branding={branding}
          appTexts={appTexts}
          adminUser={user || 'Super Admin'}
          adminUserId="admin_master"
          onSaveBranches={(updated) => {
            setBranches(updated);
            RavaStore.saveBranches(updated);
            setLogs(LogService.getLogs());
          }}
          onSaveGamesForBranch={(bId, gms) => {
            setAllGamesMap((prev) => ({ ...prev, [bId]: gms }));
            RavaStore.saveGamesForBranch(bId, gms);
          }}
          onSaveBranding={(updatedBranding) => {
            setBranding(updatedBranding);
            RavaStore.saveAppBranding(updatedBranding);
          }}
          onSaveAppTexts={(updatedTexts) => {
            setAppTexts(updatedTexts);
            RavaStore.saveAppTexts(updatedTexts);
          }}
          onDeleteBranch={(deletedBranchId, updatedBranches) => {
            console.log('[DEBUG] Parent App.tsx onDeleteBranch triggered for branch ID:', deletedBranchId);
            setBranches(updatedBranches);
            RavaStore.saveBranches(updatedBranches);
            setAllGamesMap((prev) => {
              const copy = { ...prev };
              delete copy[deletedBranchId];
              return copy;
            });
            if (activeBranchId === deletedBranchId) {
              const nextBranchId = updatedBranches.length > 0 ? updatedBranches[0].id : 'branch_1';
              console.log('[DEBUG] Active branch was deleted. Switching active branch to:', nextBranchId);
              setActiveBranchId(nextBranchId);
            }
            setLogs(LogService.getLogs());
            console.log('[DEBUG] App state refresh complete after branch deletion.');
          }}
          onClose={() => setShowAdminSettings(false)}
        />
      )}

      {/* Add New Game Modal */}
      {role === 'admin' && showAddGame && (
        <AddGameModal onAddGames={handleAddGames} onClose={() => setShowAddGame(false)} />
      )}

      {/* Dynamic App Texts Modal */}
      {role === 'admin' && showAppTextsModal && (
        <AppTextsModal
          appTexts={appTexts}
          onSaveAppTexts={(updated) => {
            setAppTexts(updated);
            RavaStore.saveAppTexts(updated);
          }}
          onClose={() => setShowAppTextsModal(false)}
        />
      )}
    </div>
  );
}
