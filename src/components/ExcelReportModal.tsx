import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Calendar,
  Building2,
  Download,
  CheckCircle2,
  ShieldAlert,
  Lock,
  Gamepad2,
  User,
  Users,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BranchInfo, CaptainUser } from '../types';
import { ExcelExportService, ExportScope } from '../services/ExcelExportService';
import { LogService } from '../services/LogService';
import { RavaStore } from '../lib/store';

export interface ExcelReportViewProps {
  branches: BranchInfo[];
  currentBranchId?: string;
  adminUser?: string;
  adminUserId?: string;
}

export const ExcelReportView: React.FC<ExcelReportViewProps> = ({
  branches = [],
  currentBranchId = 'branch_1',
  adminUser,
  adminUserId,
}) => {
  const captains: CaptainUser[] = RavaStore.getCaptains();
  const appTexts = RavaStore.getAppTexts();

  const [selectedBranchId, setSelectedBranchId] = useState<string>(currentBranchId);
  const [selectedCaptainId, setSelectedCaptainId] = useState<string>('');

  const [pendingCaptainScope, setPendingCaptainScope] = useState<ExportScope | null>(null);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPasswordText, setShowPasswordText] = useState<boolean>(false);
  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const selectedBranch = (branches || []).find((b) => b.id === selectedBranchId) || (branches || [])[0];
  const selectedCaptain = captains.find((c) => c.id === selectedCaptainId) || null;

  // Direct Game Report Export
  const handleExportGameReport = (scope: ExportScope) => {
    setFeedback(null);
    setIsExporting(true);

    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';

    try {
      const result = ExcelExportService.exportReport({
        scope,
        branchId: selectedBranchId,
      });

      if (result.success) {
        LogService.createLog({
          action: 'EXPORT_EXCEL_REPORT',
          branchId: selectedBranchId,
          userId: adminId,
          userName: adminName,
          role: 'admin',
          details: `Game Report exported. Scope: "${scope}", File: "${result.fileName}"`,
          notes: `تم تصدير ${result.fileName} بنجاح للفرع ${selectedBranch?.name || selectedBranchId}`,
        });

        setFeedback({
          type: 'success',
          message: `تم تصدير التقرير بنجاح! اسم الملف: (${result.fileName})`,
        });
      }
    } catch (err: any) {
      console.error('[EXCEL EXPORT ERROR]', err);
      setFeedback({
        type: 'error',
        message: `حدث خطأ أثناء تصدير التقرير: ${err?.message || 'خطأ غير معروف'}`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Open Password Modal for Captain Report
  const handleTriggerCaptainReport = (scope: ExportScope) => {
    if (!selectedCaptain) return;
    setPendingCaptainScope(scope);
    setPasswordInput('');
    setShowPasswordText(false);
    setFeedback(null);
    setShowPasswordModal(true);
  };

  // Execute Password Verification & Export for Captain Report
  const handleConfirmCaptainPassword = () => {
    if (!pendingCaptainScope || !selectedCaptain) return;

    if (passwordInput !== '388224') {
      setFeedback({
        type: 'error',
        message: 'كلمة السر غير صحيحة',
      });
      setShowPasswordModal(false);
      return;
    }

    setIsExporting(true);
    setShowPasswordModal(false);

    const adminName = adminUser || 'Super Admin';
    const adminId = adminUserId || 'admin_master';
    const capName = selectedCaptain.fullName || selectedCaptain.username;

    try {
      const result = ExcelExportService.exportReport({
        scope: pendingCaptainScope,
        branchId: selectedBranchId,
        captainId: selectedCaptain.id,
        captainName: capName,
        password: passwordInput,
      });

      if (result.success) {
        LogService.createLog({
          action: 'EXPORT_EXCEL_REPORT',
          branchId: selectedBranchId,
          userId: adminId,
          userName: adminName,
          role: 'admin',
          details: `Captain Report exported for "${capName}". Scope: "${pendingCaptainScope}", File: "${result.fileName}"`,
          notes: `تم تصدير تقرير الكابتن (${capName}) بنجاح (${result.fileName})`,
        });

        setFeedback({
          type: 'success',
          message: `تم تصدير تقرير الكابتن (${capName}) بنجاح! اسم الملف: (${result.fileName})`,
        });
      }
    } catch (err: any) {
      console.error('[EXCEL EXPORT ERROR]', err);
      const errMsg = err?.message?.includes('PASSWORD_INCORRECT')
        ? 'كلمة السر غير صحيحة'
        : `حدث خطأ أثناء التصدير: ${err?.message || 'خطأ غير معروف'}`;

      setFeedback({
        type: 'error',
        message: errMsg,
      });
    } finally {
      setIsExporting(false);
      setPendingCaptainScope(null);
      setPasswordInput('');
      setShowPasswordText(false);
    }
  };

  return (
    <div className="space-y-5 text-slate-900" dir="rtl">
      {/* Branch Selector Bar */}
      <div className="bg-red-50/80 p-3.5 rounded-2xl border border-[#8B0000]/30 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#8B0000]" />
          <span className="text-xs font-black text-[#8B0000]">الفرع المفتوح حالياً للتقرير (Active Branch):</span>
        </div>
        <select
          value={selectedBranchId}
          onChange={(e) => setSelectedBranchId(e.target.value)}
          className="w-full sm:w-64 bg-white border-2 border-[#8B0000] text-xs text-[#8B0000] font-black rounded-xl p-2.5 focus:outline-none"
        >
          {(branches || []).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} {b.id === currentBranchId ? ' ★ (الفرع الحالي)' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Feedback Message */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-black flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* SECTION 1: 🎮 Game Reports */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <Gamepad2 className="w-5 h-5 text-[#8B0000]" />
          <h3 className="text-sm font-black text-slate-900">🎮 تقارير الألعاب (Game Reports)</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* 1. Daily Game Report */}
          <button
            type="button"
            onClick={() => handleExportGameReport('game_daily')}
            disabled={isExporting}
            className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                {appTexts.gameDailyReportTitle || 'تقرير الألعاب اليومي'}
              </span>
              <Clock className="w-4 h-4 text-[#8B0000]" />
            </div>
            <p className="text-[11px] text-slate-500 font-bold">
              جدول ألعاب الشيفت اليومي للفرع
            </p>
          </button>

          {/* 2. Weekly Game Report */}
          <button
            type="button"
            onClick={() => handleExportGameReport('game_weekly')}
            disabled={isExporting}
            className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                {appTexts.gameWeeklyReportTitle || 'تقرير الألعاب الأسبوعي'}
              </span>
              <Calendar className="w-4 h-4 text-[#8B0000]" />
            </div>
            <p className="text-[11px] text-slate-500 font-bold">
              دورة الأسبوع من السبت إلى الجمعة
            </p>
          </button>

          {/* 3. Monthly Game Report */}
          <button
            type="button"
            onClick={() => handleExportGameReport('game_monthly')}
            disabled={isExporting}
            className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                {appTexts.gameMonthlyReportTitle || 'تقرير الألعاب الشهري'}
              </span>
              <Calendar className="w-4 h-4 text-[#8B0000]" />
            </div>
            <p className="text-[11px] text-slate-500 font-bold">
              دورة الشهر المحاسبي (3 إلى 2)
            </p>
          </button>
        </div>
      </div>

      {/* SECTION 2: 👤 Captain Reports */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <User className="w-5 h-5 text-[#8B0000]" />
          <h3 className="text-sm font-black text-slate-900">👤 تقارير الكباتن (Captain Reports)</h3>
        </div>

        {/* Captain Selector Dropdown */}
        <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
          <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#8B0000]" />
            <span>اختر الكابتن لإنشاء التقارير الخاصة به (Select Captain):</span>
          </label>
          <select
            value={selectedCaptainId}
            onChange={(e) => {
              setSelectedCaptainId(e.target.value);
              setFeedback(null);
            }}
            className="w-full bg-white border-2 border-[#8B0000]/40 text-xs text-slate-900 font-black rounded-xl p-2.5 focus:outline-none focus:border-[#8B0000]"
          >
            <option value="">-- اختر الكابتن من القائمة (Select Captain) --</option>
            {captains.map((cap) => (
              <option key={cap.id} value={cap.id}>
                {cap.fullName || cap.username} ({cap.username})
              </option>
            ))}
          </select>
        </div>

        {/* Conditional Display of Captain Reports */}
        {!selectedCaptain ? (
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 text-center space-y-1">
            <Lock className="w-5 h-5 text-amber-600 mx-auto" />
            <p className="text-xs font-bold text-amber-900">
              يرجى اختيار كابتن من القائمة أعلاه أولاً لعرض وتصدير تقارير الكابتن
            </p>
            <p className="text-[11px] text-amber-700">
              تتطلب تقارير الكباتن تحديد حساب الكابتن وإدخال كلمة السر
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-300">
                الكابتن المحدد: {selectedCaptain.fullName || selectedCaptain.username}
              </span>
              <span className="text-[11px] text-slate-500 font-bold">يتطلب كلمة السر</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 1. Daily Captain Report */}
              <button
                type="button"
                onClick={() => handleTriggerCaptainReport('captain_daily')}
                disabled={isExporting}
                className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                    📅 {appTexts.captainDailyReportTitle || 'تقرير الكابتن اليومي'}
                  </span>
                  <Lock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-[11px] text-slate-500 font-bold">
                  سجل الدخول والجلسات اليومية للكابتن
                </p>
              </button>

              {/* 2. Monthly Captain Report */}
              <button
                type="button"
                onClick={() => handleTriggerCaptainReport('captain_monthly')}
                disabled={isExporting}
                className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                    🗓 {appTexts.captainMonthlyReportTitle || 'تقرير الكابتن الشهري'}
                  </span>
                  <Lock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-[11px] text-slate-500 font-bold">
                  سجل أيام العمل ودخول الكابتن (3 إلى 2)
                </p>
              </button>

              {/* 3. Quarterly Captain Report */}
              <button
                type="button"
                onClick={() => handleTriggerCaptainReport('captain_quarterly')}
                disabled={isExporting}
                className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                    📆 {appTexts.captainQuarterlyReportTitle || 'تقرير الكابتن الربع سنوي'}
                  </span>
                  <Lock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-[11px] text-slate-500 font-bold">
                  دورة الربع السنوي المحاسبية للكابتن
                </p>
              </button>

              {/* 4. Yearly Captain Report */}
              <button
                type="button"
                onClick={() => handleTriggerCaptainReport('captain_yearly')}
                disabled={isExporting}
                className="p-4 rounded-2xl border-2 border-slate-200 hover:border-[#8B0000] bg-slate-50 hover:bg-red-50/50 transition cursor-pointer text-right flex flex-col justify-between space-y-2 group shadow-sm disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 group-hover:text-[#8B0000]">
                    📈 {appTexts.captainYearlyReportTitle || 'تقرير الكابتن السنوي'}
                  </span>
                  <Lock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-[11px] text-slate-500 font-bold">
                  سجل الأداء السنوي الشامل للكابتن
                </p>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Password Verification Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">تأكيد كلمة السر لتقارير الكباتن</h3>
                <p className="text-[11px] text-slate-600 font-bold">خاص للكباتن وحماية البيانات</p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">أدخل كلمة السر</label>
              <div className="relative flex items-center">
                <input
                  type={showPasswordText ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoFocus
                  placeholder="أدخل كلمة السر"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmCaptainPassword();
                  }}
                  className="w-full bg-slate-50 border border-slate-300 text-center text-sm font-mono font-black rounded-xl p-2.5 pl-10 focus:outline-none focus:border-[#8B0000]"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordText(!showPasswordText)}
                  className="absolute left-3 p-1 text-slate-400 hover:text-slate-600 transition cursor-pointer focus:outline-none"
                  title={showPasswordText ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                >
                  {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordInput('');
                  setShowPasswordText(false);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmCaptainPassword}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تأكيد وتصدير</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export interface ExcelReportModalProps {
  branches: BranchInfo[];
  currentBranchId?: string;
  adminUser?: string;
  adminUserId?: string;
  onClose: () => void;
}

export const ExcelReportModal: React.FC<ExcelReportModalProps> = ({
  branches = [],
  currentBranchId = 'branch_1',
  adminUser,
  adminUserId,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in" dir="rtl">
      <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative flex flex-col max-h-[90vh] text-slate-900">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">مركز التقارير (Reports Center)</h2>
              <p className="text-xs text-slate-600 font-bold mt-0.5">
                توليد تقارير Excel محلياً للفرع أو تحديد الكابتن للمصنّفات الخاصة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content View */}
        <div className="overflow-y-auto py-5 flex-1 pr-1">
          <ExcelReportView
            branches={branches}
            currentBranchId={currentBranchId}
            adminUser={adminUser}
            adminUserId={adminUserId}
          />
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
