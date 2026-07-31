import { ActivityLog, TelegramSettings, BranchInfo, GameDevice } from '../types';
import { RavaStore } from '../lib/store';

export interface TelegramResponse {
  ok: boolean;
  messageId?: number;
  description?: string;
}

export class TelegramService {
  /**
   * Retrieves active Telegram settings from RavaStore
   */
  static getSettings(): TelegramSettings {
    return RavaStore.getTelegramSettings();
  }

  /**
   * Saves Telegram settings to RavaStore
   */
  static saveSettings(settings: TelegramSettings): void {
    RavaStore.saveTelegramSettings(settings);
  }

  /**
   * Core low-level method to send message via Telegram Bot API.
   * Completely safe and non-blocking — catches all network errors.
   */
  static async sendMessage(
    text: string,
    overrideToken?: string,
    overrideChatId?: string,
    parseMode: 'HTML' | 'MarkdownV2' = 'HTML'
  ): Promise<TelegramResponse> {
    try {
      const settings = this.getSettings();
      const token = (overrideToken && overrideToken.trim()) || settings.botToken;
      const chatId = (overrideChatId && overrideChatId.trim()) || settings.chatId;

      if (!token || !chatId) {
        return {
          ok: false,
          description: 'Telegram Bot Token or Chat ID is missing.',
        };
      }

      const url = `https://api.telegram.org/bot${encodeURIComponent(token.trim())}/sendMessage`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId.trim(),
          text,
          parse_mode: parseMode,
          disable_web_page_preview: true,
        }),
      });

      const data = await response.json();

      if (data.ok) {
        return {
          ok: true,
          messageId: data.result?.message_id,
        };
      } else {
        console.warn('[TelegramService] Telegram API Error Response:', data);
        return {
          ok: false,
          description: data.description || 'Failed to send Telegram message',
        };
      }
    } catch (error: any) {
      console.error('[TelegramService] Network or Execution Exception:', error);
      return {
        ok: false,
        description: error?.message || 'Network exception while contacting Telegram API',
      };
    }
  }

  /**
   * Formats and notifies allowed ActivityLog entries to Telegram.
   * Strictly limits to ONE notification per supported event and rejects duplicate/forbidden events.
   */
  static async notifyLog(log: ActivityLog): Promise<TelegramResponse> {
    try {
      const settings = this.getSettings();
      if (!settings.enabled || !settings.notifyOnLogs) {
        return { ok: false, description: 'Telegram notifications are disabled in settings' };
      }

      const actionUpper = (log.action || '').toUpperCase();

      // Explicitly reject forbidden events (Start/Pause/Resume/End Session, adjustments, etc.)
      const isShiftClosed =
        actionUpper.includes('SHIFT_END') || actionUpper.includes('END_SHIFT') || actionUpper.includes('CLOSE_SHIFT');

      if (
        actionUpper.includes('START') ||
        actionUpper.includes('PAUSE') ||
        actionUpper.includes('RESUME') ||
        (actionUpper.includes('END') && !isShiftClosed) ||
        actionUpper.includes('STOP') ||
        actionUpper.includes('VALIDATION_ERROR') ||
        actionUpper.includes('DEDUCT') ||
        actionUpper.includes('IMAGE') ||
        actionUpper.includes('ADJUSTMENT') ||
        actionUpper.includes('TEXT') ||
        actionUpper.includes('TRANSFER') ||
        actionUpper.includes('SWITCH')
      ) {
        return { ok: true, description: 'Event excluded from Telegram notifications by policy.' };
      }

      const isLogin = actionUpper.includes('LOGIN');
      const isLogout = actionUpper.includes('LOGOUT');
      const isCancelSession = actionUpper.includes('CANCEL') || actionUpper.includes('إلغاء');
      const isManagement =
        actionUpper.includes('ADMIN') ||
        actionUpper.includes('CAPTAIN') ||
        actionUpper.includes('BRANCH') ||
        actionUpper.includes('CREATE_USER') ||
        actionUpper.includes('UPDATE_USER') ||
        actionUpper.includes('DELETE_USER');
      const isCriticalError = actionUpper.includes('CRITICAL') || actionUpper.includes('FATAL');

      if (!isLogin && !isLogout && !isCancelSession && !isShiftClosed && !isManagement && !isCriticalError) {
        return { ok: true, description: 'Action not in Telegram whitelist' };
      }

      const nowStr = log.timeStr || (log.timestamp ? new Date(log.timestamp).toLocaleTimeString('ar-EG') : new Date().toLocaleTimeString('ar-EG'));
      const branchDisplay = log.branchName || log.branchId || 'الفرع الرئيسي';
      const userDisplay = log.userName || log.user || log.userId || 'المستخدم';

      let text = '';

      if (isLogin) {
        text =
          `🔐 <b>RAVA Login</b>\n\n` +
          `👤 <b>User:</b> ${this.escapeHTML(userDisplay)}\n` +
          `🏢 <b>Branch:</b> ${this.escapeHTML(branchDisplay)}\n` +
          `🎭 <b>Role:</b> ${this.escapeHTML(log.role || 'Captain')}\n` +
          `🕒 <b>Login Time:</b> <code>${nowStr}</code>\n\n` +
          `✅ Login completed successfully.`;
      } else if (isLogout) {
        text =
          `🚪 <b>RAVA Logout</b>\n\n` +
          `👤 <b>User:</b> ${this.escapeHTML(userDisplay)}\n` +
          `🏢 <b>Branch:</b> ${this.escapeHTML(branchDisplay)}\n` +
          `🎭 <b>Role:</b> ${this.escapeHTML(log.role || 'Captain')}\n` +
          `🕒 <b>Logout Time:</b> <code>${nowStr}</code>`;
      } else if (isCancelSession) {
        let reason = log.details || 'سبب غير محدد';
        let notes = log.notes || 'لا يوجد';

        if (notes.includes('السبب:')) {
          const parts = notes.split('السبب:');
          if (parts[1]) {
            const reasonAndNotes = parts[1].split('الملاحظات:');
            reason = reasonAndNotes[0] ? reasonAndNotes[0].trim() : reason;
            if (reasonAndNotes[1]) notes = reasonAndNotes[1].trim();
          }
        }

        text =
          `❌ <b>Session Cancelled</b>\n\n` +
          `👤 <b>Captain:</b> ${this.escapeHTML(userDisplay)}\n` +
          `🏢 <b>Branch:</b> ${this.escapeHTML(branchDisplay)}\n` +
          `🎮 <b>Device:</b> ${this.escapeHTML(log.deviceName || log.deviceId || '-')}\n` +
          `🕒 <b>Time:</b> <code>${nowStr}</code>\n\n` +
          `<b>Reason:</b> ${this.escapeHTML(reason)}\n` +
          `<b>Notes:</b> ${this.escapeHTML(notes)}`;
      } else if (isShiftClosed) {
        // Shift end report is handled with full game statistics via sendEndShiftReport in handleEndShiftTelegram.
        // Return ok to prevent duplicate simple message.
        return { ok: true, description: 'Shift closing report sent via sendEndShiftReport' };
      } else if (isManagement) {
        text =
          `👥 <b>RAVA Management Alert</b>\n\n` +
          `👤 <b>User:</b> ${this.escapeHTML(userDisplay)}\n` +
          `🏢 <b>Branch:</b> ${this.escapeHTML(branchDisplay)}\n` +
          `🛠 <b>Action:</b> ${this.escapeHTML(log.action)}\n` +
          `🕒 <b>Time:</b> <code>${nowStr}</code>`;
      } else if (isCriticalError) {
        text =
          `⚠️ <b>Critical System Error</b>\n\n` +
          `🏢 <b>Branch:</b> ${this.escapeHTML(branchDisplay)}\n` +
          `💬 <b>Details:</b> ${this.escapeHTML(log.details || log.notes || 'خطأ غير معروف')}\n` +
          `🕒 <b>Time:</b> <code>${nowStr}</code>`;
      }

      // Check if branch has custom token / chat ID
      let branchToken = '';
      let branchChatId = '';
      if (log.branchId) {
        const branches = RavaStore.getBranches();
        const branch = branches.find((b) => b.id === log.branchId);
        if (branch && branch.telegramToken && branch.chatId) {
          branchToken = branch.telegramToken;
          branchChatId = branch.chatId;
        }
      }

      return await this.sendMessage(text, branchToken, branchChatId, settings.parseMode);
    } catch (err) {
      console.error('[TelegramService] Error formatting or delivering log notification:', err);
      return { ok: false, description: 'Exception in notifyLog' };
    }
  }

  // Checkpoint scheduler reference
  private static checkpointTimer: any = null;

  /**
   * Generates and delivers the enhanced End Shift Telegram Summary report
   */
  static async sendEndShiftReport(options: {
    branch: BranchInfo;
    devices: GameDevice[];
    logs: ActivityLog[];
    closedBy: string;
    reportFileName?: string;
    isCaptain?: boolean;
  }): Promise<TelegramResponse> {
    const { branch, devices, logs, closedBy, reportFileName, isCaptain } = options;

    const branchLogs = logs.filter((l) => !l.branchId || l.branchId === branch.id);

    // Build stats per game device in the active branch
    const deviceStats = devices.map((d) => {
      const gameCount = d.count || 0;
      const devicePrice = d.priceOverride || branch.price || 120;
      const revenue = gameCount * devicePrice;

      const devLogs = branchLogs.filter((l) => l.deviceId === d.id || l.deviceName === d.name);
      const cancelledCount = devLogs.filter(
        (l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session'
      ).length;
      const staffCount =
        devLogs.filter((l) => l.action === 'STAFF_MODE' || l.action === 'Staff Mode').length +
        (d.isStaffMode ? 1 : 0);
      const startCount = devLogs.filter(
        (l) => l.action === 'START_GAME' || l.action === 'Start Session' || l.action === 'Start Game'
      ).length;
      const totalSessions = Math.max(startCount, gameCount + cancelledCount + staffCount);

      const playedTimeMins = gameCount * (d.initialMinutes || branch.standardMinutes || 10);
      let playedTimeStr = `${playedTimeMins} دقيقة`;
      if (playedTimeMins >= 60) {
        const hrs = Math.floor(playedTimeMins / 60);
        const mins = playedTimeMins % 60;
        playedTimeStr = `${playedTimeMins} دقيقة (${hrs}س ${mins}د)`;
      }

      return {
        id: d.id,
        name: d.name,
        gameCount,
        revenue,
        cancelledCount,
        staffCount,
        totalSessions,
        playedTimeStr,
      };
    });

    // Sort games: Highest Game Count -> Lowest Game Count. Tie-breaker: Revenue
    const sortedDevices = [...deviceStats].sort((a, b) => {
      if (b.gameCount !== a.gameCount) {
        return b.gameCount - a.gameCount;
      }
      return b.revenue - a.revenue;
    });

    // Determine Top Game
    const topGame = sortedDevices[0];
    const topGameName = topGame ? topGame.name : 'لا يوجد';
    const topGameCount = topGame ? topGame.gameCount : 0;
    const topGameRevenue = topGame ? topGame.revenue : 0;

    // Build per-game summary blocks
    const gameBlocks = sortedDevices.map((d) => {
      return (
        `🎮 <b>${this.escapeHTML(d.name)}</b>\n` +
        `• الجلسات: ${d.totalSessions}\n` +
        `• عدد الجيمات: ${d.gameCount}\n` +
        `• الإيراد: ${d.revenue.toLocaleString()} جنيه\n` +
        `• الإلغاء: ${d.cancelledCount}\n` +
        `• Staff: ${d.staffCount}\n` +
        `• الوقت الملعوب: ${d.playedTimeStr}`
      );
    });

    // Calculate overall shift totals
    const manualAdj = branch.manualAdjustment || 0;
    const totalDevicesCount = devices.length;
    const totalShiftGames = manualAdj + devices.reduce((sum, d) => sum + (d.count || 0), 0);
    const totalShiftRevenue = totalShiftGames * branch.price;
    const totalShiftCancelled = branchLogs.filter(
      (l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session'
    ).length;
    const totalShiftStaff = branchLogs.filter(
      (l) => l.action === 'STAFF_MODE' || l.action === 'Staff Mode'
    ).length;
    const totalShiftSessions =
      deviceStats.reduce((sum, d) => sum + d.totalSessions, 0) + (manualAdj > 0 ? manualAdj : 0);

    const dateStr = new Date().toLocaleString('ar-EG');

    const topGameBlock =
      `🏆 <b>أفضل لعبة اليوم</b>\n` +
      `<b>${this.escapeHTML(topGameName)}</b>\n` +
      `<code>${topGameCount} جيم</code>\n` +
      `<code>${topGameRevenue.toLocaleString()} جنيه</code>`;

    const summaryBlock =
      `📋 <b>[ملخص الشيفت - SHIFT SUMMARY]</b>\n` +
      `• عدد الأجهزة: ${totalDevicesCount}\n` +
      `• عدد الجلسات: ${totalShiftSessions}\n` +
      `• عدد الجيمات: ${totalShiftGames}\n` +
      `• عدد الإلغاءات: ${totalShiftCancelled}\n` +
      `• عدد جلسات Staff: ${totalShiftStaff}\n` +
      `• إجمالي الإيراد: ${totalShiftRevenue.toLocaleString()} جنيه\n` +
      `• أفضل لعبة: ${this.escapeHTML(topGameName)}`;

    const headerTitle = isCaptain
      ? `📊 <b>Shift Closed Successfully / تم إغلاق الشيفت بنجاح</b>`
      : `🏁 <b>[تقرير نهاية الشيفت - END SHIFT REPORT]</b>`;

    const refLine = reportFileName
      ? `📁 <b>رابط/مرجع التقرير:</b> <code>${this.escapeHTML(reportFileName)}</code>\n`
      : '';

    const fullMessage =
      `${headerTitle}\n` +
      `🏢 <b>الفرع:</b> ${this.escapeHTML(branch.name)}\n` +
      `👤 <b>الكابتن:</b> ${this.escapeHTML(closedBy)}\n` +
      `🕒 <b>وقت الشيفت:</b> <code>${dateStr}</code>\n` +
      `${refLine}` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${gameBlocks.join('\n\n────────────────────\n\n')}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${topGameBlock}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${summaryBlock}`;

    const token = branch.telegramToken;
    const chatId = branch.chatId;

    return await this.sendMessage(fullMessage, token, chatId, 'HTML');
  }

  /**
   * Initializes background scheduler for 20:00, 22:00, and 00:00 automatic Telegram checkpoints
   */
  static initCheckpointScheduler(): void {
    if (this.checkpointTimer) return;

    this.checkpointTimer = setInterval(() => {
      try {
        this.checkAndSendCheckpoint();
      } catch (e) {
        console.warn('[TelegramService] Checkpoint timer error:', e);
      }
    }, 30000); // Check every 30s

    // Check immediately on load
    this.checkAndSendCheckpoint();
  }

  /**
   * Checks current time and triggers checkpoint summary if at 20:00, 22:00, or 00:00
   */
  static checkAndSendCheckpoint(): void {
    const settings = this.getSettings();
    if (!settings.enabled) return;

    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();

    // Hours 20 (8 PM), 22 (10 PM), 0 (12 AM midnight)
    if ((hours === 20 || hours === 22 || hours === 0) && minutes <= 2) {
      const todayISO = now.toISOString().split('T')[0];
      const key = `RAVA_CHECKPOINT_SENT_${todayISO}_${hours}`;

      if (localStorage.getItem(key)) {
        return; // Already sent for this checkpoint hour today
      }

      localStorage.setItem(key, new Date().toISOString());
      this.sendCheckpointSummary();
    }
  }

  /**
   * Formats and delivers checkpoint summary per branch to Telegram
   */
  static async sendCheckpointSummary(): Promise<void> {
    const branches = RavaStore.getBranches();
    const allGamesMap = RavaStore.getAllGamesMap();
    const logs = RavaStore.getLogs();

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:00`;
    const todayISO = now.toISOString().split('T')[0];

    const todayLogs = logs.filter((l) => (l.dateStr || l.timestamp?.split('T')[0]) === todayISO);

    for (const branch of branches) {
      const branchGames = allGamesMap[branch.id] || [];
      const branchLogs = todayLogs.filter((l) => l.branchId === branch.id);

      const runningSessions = branchGames.filter((g) => g.active).length;
      const completedCount = branchGames.reduce((acc, g) => acc + (g.count || 0), 0) + (branch.manualAdjustment || 0);

      const cancelLogs = branchLogs.filter((l) => l.action === 'CANCEL_GAME' || l.action === 'Cancel Session');
      const cancelledCount = cancelLogs.length;

      const totalSessions = completedCount + cancelledCount + runningSessions;

      // Group cancellation reasons
      const reasonCounts: Record<string, number> = {};
      cancelLogs.forEach((l) => {
        let r = l.notes || l.details || 'سبب غير محدد';
        if (r.includes('السبب:')) {
          const parts = r.split('السبب:');
          if (parts[1]) {
            r = parts[1].split('-')[0].trim();
          }
        }
        reasonCounts[r] = (reasonCounts[r] || 0) + 1;
      });

      const reasonLines = Object.keys(reasonCounts).length > 0
        ? Object.entries(reasonCounts).map(([reason, count]) => `${reason} : ${count}`).join('\n')
        : 'لا يوجد';

      const loginLogs = branchLogs.filter((l) => l.action === 'CAPTAIN_LOGIN' || l.action === 'LOGIN');
      const activeCaptains = Array.from(new Set(loginLogs.map((l) => l.userName || l.user || 'كابتن'))).join(', ') || 'كابتن الشيفت';

      const revenue = completedCount * branch.price;

      const text =
        `📊 <b>RAVA Checkpoint</b>\n\n` +
        `<b>Time:</b> <code>${timeStr}</code>\n` +
        `<b>Branch:</b> ${this.escapeHTML(branch.name)}\n` +
        `<b>Total Sessions:</b> ${totalSessions}\n` +
        `<b>Completed Sessions:</b> ${completedCount}\n` +
        `<b>Cancelled Sessions:</b> ${cancelledCount}\n\n` +
        `<b>Cancellation Reasons:</b>\n${reasonLines}\n\n` +
        `<b>Running Sessions:</b> ${runningSessions}\n` +
        `<b>Active Captains:</b> ${this.escapeHTML(activeCaptains)}\n` +
        `<b>Revenue Until Now:</b> ${revenue.toLocaleString()} EGP`;

      const token = branch.telegramToken;
      const chatId = branch.chatId;

      await this.sendMessage(text, token, chatId, 'HTML');
    }
  }

  /**
   * Translates ActivityLog into a clean, professional HTML message
   */
  private static formatLogToHTML(log: ActivityLog): string {
    const action = (log.action || '').toUpperCase();
    const nowStr = log.timestamp
      ? new Date(log.timestamp).toLocaleString('ar-EG')
      : new Date().toLocaleString('ar-EG');

    let badge = '📌';
    let actionTitle = log.action;

    if (action.includes('LOGIN')) {
      badge = '🔐';
      actionTitle = 'تسجيل دخول للنظام (Login)';
    } else if (action.includes('LOGOUT')) {
      badge = '🚪';
      actionTitle = 'تسجيل خروج (Logout)';
    } else if (action.includes('CREATE_BRANCH') || action.includes('ADD_BRANCH')) {
      badge = '🏢';
      actionTitle = 'إضافة فرع جديد (Branch Created)';
    } else if (action.includes('UPDATE_BRANCH') || action.includes('EDIT_BRANCH')) {
      badge = '✏️';
      actionTitle = 'تعديل بيانات فرع (Branch Edited)';
    } else if (action.includes('DELETE_BRANCH')) {
      badge = '🗑️';
      actionTitle = 'حذف فرع (Branch Deleted)';
    } else if (action.includes('CREATE_USER') || action.includes('ADD_CAPTAIN') || action.includes('ADD_ADMIN')) {
      badge = '👤';
      actionTitle = 'إنشاء حساب مستخدم جديد (User Created)';
    } else if (action.includes('EDIT_USER') || action.includes('UPDATE_CAPTAIN') || action.includes('UPDATE_ADMIN')) {
      badge = '🛠️';
      actionTitle = 'تعديل حساب مستخدم (User Updated)';
    } else if (action.includes('DELETE_USER') || action.includes('DELETE_CAPTAIN') || action.includes('DELETE_ADMIN')) {
      badge = '❌';
      actionTitle = 'حذف حساب مستخدم (User Deleted)';
    } else if (action.includes('START_GAME') || action.includes('START SESSION')) {
      badge = '▶️';
      actionTitle = 'بدء جلسة جديدة (Session Started)';
    } else if (action.includes('PAUSE_GAME') || action.includes('PAUSE SESSION')) {
      badge = '⏸️';
      actionTitle = 'إيقاف مؤقت للجلسة (Session Paused)';
    } else if (action.includes('RESUME_GAME') || action.includes('RESUME SESSION')) {
      badge = '▶️';
      actionTitle = 'استئناف الجلسة (Session Resumed)';
    } else if (action.includes('STOP_GAME') || action.includes('END SESSION')) {
      badge = '🏁';
      actionTitle = 'إنهاء الجلسة (Session Ended)';
    } else if (action.includes('CANCEL_GAME') || action.includes('CANCEL SESSION')) {
      badge = '🚫';
      actionTitle = 'إلغاء الجلسة (Session Cancelled)';
    } else if (action.includes('TRANSFER') || action.includes('SWITCH')) {
      badge = '🔄';
      actionTitle = 'تحويل الجهاز (Session Transferred)';
    } else if (action.includes('STAFF_MODE') || action.includes('STAFF')) {
      badge = '🛡️';
      actionTitle = 'تفعيل وضع الاستاف (Staff Mode)';
    } else if (action.includes('SHIFT_END') || action.includes('END SHIFT')) {
      badge = '📊';
      actionTitle = 'إغلاق الشيفت وتصفيته (Shift Closed)';
    } else if (action.includes('ERROR')) {
      badge = '⚠️';
      actionTitle = 'تنبيه خطأ بالنظام (System Error)';
    }

    const branchDisplay = log.branchName || log.branchId || 'المركز الرئيسي';
    const userDisplay = log.userName || log.user || log.userId || 'النظام';
    const deviceDisplay = log.deviceName || log.deviceId ? `\n🎮 <b>الجهاز:</b> <code>${log.deviceName || log.deviceId}</code>` : '';
    const detailsDisplay = log.details ? `\n💬 <b>التفاصيل:</b> ${this.escapeHTML(log.details)}` : '';
    const notesDisplay = log.notes ? `\n📝 <b>ملاحظات:</b> ${this.escapeHTML(log.notes)}` : '';

    return (
      `<b>${badge} [إشعار RAVA - ${this.escapeHTML(actionTitle)}]</b>\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `🏢 <b>الفرع:</b> ${this.escapeHTML(branchDisplay)}\n` +
      `👤 <b>المستخدم:</b> ${this.escapeHTML(userDisplay)} (${log.role || 'captain'})${deviceDisplay}\n` +
      `🕒 <b>الوقت:</b> <code>${nowStr}</code>` +
      `${detailsDisplay}` +
      `${notesDisplay}\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `<i>نظام إدارة RAVA Gaming Centers Auto-Notifier</i>`
    );
  }

  /**
   * Command Processor for Telegram Bot Commands:
   * /today, /sessions, /revenue, /status, /branches, /captains, /shift
   */
  static async processCommand(rawCommand: string, branchId: string = 'ALL'): Promise<string> {
    const cleanCmd = rawCommand.trim().toLowerCase().split(' ')[0];

    const todayStr = new Date().toISOString().split('T')[0];
    const branches = RavaStore.getBranches();
    const allGamesMap = RavaStore.getAllGamesMap();
    const logs = RavaStore.getLogs();
    const captains = RavaStore.getCaptains();

    switch (cleanCmd) {
      case '/today': {
        const todayLogs = logs.filter((l) => (l.dateStr || l.timestamp?.split('T')[0]) === todayStr);
        let totalRev = 0;
        let totalSessions = 0;
        let activeDevices = 0;

        branches.forEach((b) => {
          const games = allGamesMap[b.id] || [];
          games.forEach((g) => {
            if (g.active) activeDevices++;
            const count = (g.count || 0) + (b.manualAdjustment || 0);
            totalSessions += count;
            totalRev += count * b.price;
          });
        });

        return (
          `📊 <b>[تقرير اليوم - TODAY SUMMARY]</b>\n` +
          `📅 <b>التاريخ:</b> <code>${todayStr}</code>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `💰 <b>إجمالي الإيرادات اليومية:</b> <code>${totalRev.toLocaleString()} EGP</code>\n` +
          `🎮 <b>إجمالي عدد الجلسات:</b> <code>${totalSessions} جلسة</code>\n` +
          `🔥 <b>الجلسات النشطة الآن:</b> <code>${activeDevices} جهاز</code>\n` +
          `📝 <b>عدد العمليات المسجلة اليوم:</b> <code>${todayLogs.length} عملية</code>\n` +
          `🏢 <b>الفروع المغطاة:</b> <code>${branches.length} فرع</code>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `<i>استخدم /sessions أو /revenue أو /shift لمزيد من التفاصيل</i>`
        );
      }

      case '/sessions': {
        let activeCount = 0;
        let pausedCount = 0;
        let completedSessions = 0;

        const sessionLines: string[] = [];

        branches.forEach((b) => {
          const games = allGamesMap[b.id] || [];
          games.forEach((g) => {
            completedSessions += g.count || 0;
            if (g.active) {
              if (g.isPaused) pausedCount++;
              else activeCount++;

              const minsLeft = Math.floor((g.time || 0) / 60);
              sessionLines.push(`• <b>${g.name}</b> (${b.name}): <code>${minsLeft} دقيقة متبقية</code> ${g.isPaused ? '⏸️ (موقف)' : '▶️ (شغال)'}`);
            }
          });
        });

        const activeListText = sessionLines.length > 0 ? sessionLines.join('\n') : 'لا توجد جلسات نشطة حالياً.';

        return (
          `🎮 <b>[حالة الجلسات - SESSIONS STATUS]</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `▶️ <b>نشطة حالياً:</b> <code>${activeCount}</code>\n` +
          `⏸️ <b>موقوفة مؤقتاً:</b> <code>${pausedCount}</code>\n` +
          `✅ <b>جلسات مكتملة اليوم:</b> <code>${completedSessions}</code>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `<b>تفاصيل الجلسات النشطة:</b>\n${activeListText}\n` +
          `━━━━━━━━━━━━━━━━━━`
        );
      }

      case '/revenue': {
        let overallTotal = 0;
        const branchRevenueLines: string[] = [];

        branches.forEach((b) => {
          const games = allGamesMap[b.id] || [];
          const bSessions = games.reduce((acc, g) => acc + (g.count || 0), 0) + b.manualAdjustment;
          const bRev = bSessions * b.price;
          overallTotal += bRev;

          branchRevenueLines.push(`• <b>${b.name}:</b> <code>${bRev.toLocaleString()} EGP</code> (${bSessions} جلسة)`);
        });

        return (
          `💰 <b>[تقرير الإيرادات - REVENUE REPORT]</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `💵 <b>الإيراد الإجمالي الكلي:</b> <code>${overallTotal.toLocaleString()} EGP</code>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `<b>تفاصيل الإيراد حسب الفرع:</b>\n` +
          `${branchRevenueLines.join('\n')}\n` +
          `━━━━━━━━━━━━━━━━━━`
        );
      }

      case '/status': {
        let totalDevices = 0;
        let activeDevices = 0;
        branches.forEach((b) => {
          const games = allGamesMap[b.id] || [];
          totalDevices += games.length;
          activeDevices += games.filter((g) => g.active).length;
        });

        const settings = this.getSettings();
        const botStatus = settings.enabled ? '🟢 متصل ونشط' : '🔴 معطل';

        return (
          `⚡ <b>[حالة النظام - SYSTEM STATUS]</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `🖥️ <b>حالة السيرفر:</b> <code>Online 🟢</code>\n` +
          `🤖 <b>البوت Telegram:</b> <code>${botStatus}</code>\n` +
          `🏢 <b>الفروع النشطة:</b> <code>${branches.length}</code>\n` +
          `🎮 <b>إجمالي الأجهزة:</b> <code>${totalDevices}</code> (${activeDevices} قيد التشغيل)\n` +
          `👨‍✈️ <b>الكباتن المسجلون:</b> <code>${captains.length} كابتن</code>\n` +
          `🕒 <b>الوقت الحالي:</b> <code>${new Date().toLocaleString('ar-EG')}</code>\n` +
          `━━━━━━━━━━━━━━━━━━`
        );
      }

      case '/branches': {
        const lines = branches.map((b) => {
          const games = allGamesMap[b.id] || [];
          const activeG = games.filter((g) => g.active).length;
          return (
            `🏢 <b>${b.name}</b> (ID: <code>${b.id}</code>)\n` +
            `🔑 <b>كود الشيفت:</b> <code>${b.accessCode}</code>\n` +
            `💲 <b>سعر الجلسة المعياري:</b> <code>${b.price} EGP</code> (${b.standardMinutes} دقيقة)\n` +
            `🎮 <b>الأجهزة:</b> <code>${games.length}</code> جهاز (${activeG} شغال حالياً)\n`
          );
        });

        return (
          `🏢 <b>[قائمة الفروع - BRANCHES LIST]</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `${lines.join('------------------\n')}` +
          `━━━━━━━━━━━━━━━━━━`
        );
      }

      case '/captains': {
        const lines = captains.map((c) => {
          const branchNames = c.allowedBranches.includes('ALL')
            ? 'كافة الفروع'
            : c.allowedBranches.map((id) => branches.find((b) => b.id === id)?.name || id).join(', ');
          return (
            `👨‍✈️ <b>${c.fullName}</b> (@${c.username})\n` +
            `🏛️ <b>الفروع:</b> ${branchNames}\n` +
            `🟢 <b>الحالة:</b> ${c.active ? 'مفعل' : 'معطل'}\n`
          );
        });

        return (
          `👨‍✈️ <b>[قائمة الكباتن - CAPTAINS LIST]</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `${lines.join('------------------\n')}` +
          `━━━━━━━━━━━━━━━━━━`
        );
      }

      case '/shift': {
        const shiftLines = branches.map((b) => {
          const games = allGamesMap[b.id] || [];
          const count = games.reduce((acc, g) => acc + (g.count || 0), 0) + b.manualAdjustment;
          const rev = count * b.price;
          const activeCount = games.filter((g) => g.active).length;

          return (
            `📍 <b>${b.name}:</b>\n` +
            `   - الجلسات المسجلة: <code>${count}</code>\n` +
            `   - الإيراد الحالي: <code>${rev.toLocaleString()} EGP</code>\n` +
            `   - الأجهزة الشغالة: <code>${activeCount}</code>`
          );
        });

        return (
          `📑 <b>[تقرير الشيفت الحالى - CURRENT SHIFT REPORT]</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `${shiftLines.join('\n\n')}\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `<i>إنهاء الشيفت يتم من خلال لوحة الأدمن أو زر إنهاء الشيفت</i>`
        );
      }

      default: {
        return (
          `❓ <b>[أمر غير معروف - UNKNOWN COMMAND]</b>\n\n` +
          `الأوامر المتاحة داخل بوت RAVA:\n` +
          `• <b>/today</b> - ملخص العمليات والإيرادات اليومية\n` +
          `• <b>/sessions</b> - متابعة الجلسات النشطة والمكتملة\n` +
          `• <b>/revenue</b> - تفاصيل الإيرادات المالية لكل فرع\n` +
          `• <b>/status</b> - حالة السيرفر والأجهزة والنظام\n` +
          `• <b>/branches</b> - بيانات وكواد الفروع المسجلة\n` +
          `• <b>/captains</b> - قائمة الكباتن المسجلين بالنظام\n` +
          `• <b>/shift</b> - تقرير الشيفت الحالي النشط`
        );
      }
    }
  }

  /**
   * Helper safely encodes string for HTML parse mode in Telegram
   */
  private static escapeHTML(str: string): string {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
