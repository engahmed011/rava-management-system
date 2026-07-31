import React, { useState } from 'react';
import {
  X,
  TrendingUp,
  DollarSign,
  Gamepad2,
  Building2,
  Wrench,
  AlertTriangle,
  History,
  Search,
  FileSpreadsheet,
} from 'lucide-react';
import { BranchInfo, ActivityLog, GameDevice } from '../types';
import { ExcelReportModal } from './ExcelReportModal';

interface AdminDashboardProps {
  branches: BranchInfo[];
  allGamesMap: Record<string, GameDevice[]>;
  logs: ActivityLog[];
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  branches,
  allGamesMap,
  logs,
  onClose,
}) => {
  const [filterBranch, setFilterBranch] = useState<string>('ALL');
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [searchLogUser, setSearchLogUser] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');
  const [showExcelModal, setShowExcelModal] = useState<boolean>(false);

  // Calculate totals across branches or for selected branch
  let totalGamesToday = 0;
  let totalRevenueToday = 0;
  let totalStaffSessions = 0;
  let totalCancelledGames = 0;

  const branchRevenueMap: Record<string, { games: number; revenue: number }> = {};

  branches.forEach((branch) => {
    const branchGames = allGamesMap[branch.id] || [];
    const count = branchGames.reduce((acc, g) => acc + (g.count || 0), 0) + branch.manualAdjustment;
    const rev = count * branch.price;

    branchRevenueMap[branch.id] = { games: count, revenue: rev };

    if (filterBranch === 'ALL' || filterBranch === branch.id) {
      totalGamesToday += count;
      totalRevenueToday += rev;
    }
  });

  // Calculate Staff sessions and Cancelled games from logs
  logs.forEach((log) => {
    if (filterBranch !== 'ALL' && log.branchId !== filterBranch) return;
    if (log.action === 'STAFF_MODE') totalStaffSessions++;
    if (log.action === 'CANCEL_GAME') totalCancelledGames++;
  });

  // Filter Activity Logs
  const filteredLogs = logs.filter((log) => {
    if (filterBranch !== 'ALL' && log.branchId !== filterBranch) return false;
    if (filterAction !== 'ALL' && log.action !== filterAction) return false;
    if (filterDate && !log.dateStr.includes(filterDate)) return false;
    if (
      searchLogUser &&
      !log.user.toLowerCase().includes(searchLogUser.toLowerCase()) &&
      !(log.notes || '').toLowerCase().includes(searchLogUser.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fade-in" dir="rtl">
      <div className="bg-white border-2 border-[#8B0000] rounded-2xl sm:rounded-3xl w-[95%] max-w-5xl p-4 sm:p-6 shadow-2xl relative flex flex-col max-h-[92vh] text-slate-900">
        {/* Dashboard Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-slate-200 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#8B0000] flex items-center justify-center text-white shadow-md shrink-0">
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#8B0000]">لوحة تحكم وتحليلات RAVA الشاملة</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 font-bold">
                تقارير الإيرادات، كفاءة الفروع، وسجل العمليات لحظة بلحظة
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowExcelModal(true)}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md hover:shadow-emerald-600/30 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>تصدير تقارير Excel</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] min-w-[48px] p-2.5 rounded-2xl bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer active:scale-95"
              title="إغلاق"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Main Dashboard Content */}
        <div className="overflow-y-auto py-6 space-y-6 flex-1 pr-1">
          {/* Top Branch Selector Selector Bar */}
          <div className="bg-red-50/80 p-3.5 rounded-2xl border-2 border-[#8B0000]/30 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#8B0000]" />
              <span className="text-xs font-black text-[#8B0000]">اختر الفرع المراد عرض بياناته وتحليلاته:</span>
            </div>

            <div className="w-full sm:w-auto relative z-20">
              <select
                value={filterBranch}
                onChange={(e) => setFilterBranch(e.target.value)}
                disabled={branches.length <= 1}
                className="w-full sm:w-64 bg-white border-2 border-[#8B0000] text-xs text-[#8B0000] font-black rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-[#8B0000]/30 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed shadow-sm transition"
                aria-label="محدد الفروع في لوحة التحليلات"
              >
                {branches.length === 0 ? (
                  <option value="" disabled>
                    لا توجد فروع متاحة
                  </option>
                ) : (
                  <>
                    <option value="ALL">جميع الفروع (كافة البيانات الشاملة)</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.id === filterBranch ? ' ★ (محدد حالياً)' : ''}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Metrics Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Today Revenue */}
            <div className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-700 font-bold">إيراد اليوم التقديري</span>
                <DollarSign className="w-5 h-5 text-[#8B0000]" />
              </div>
              <div className="text-2xl font-black text-[#8B0000] font-mono">
                EGP {totalRevenueToday.toLocaleString()}
              </div>
              <p className="text-[10px] text-slate-600 mt-1 font-bold">لكافة الفروع النشطة</p>
            </div>

            {/* Total Games Today */}
            <div className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-700 font-bold">أجيام اليوم</span>
                <Gamepad2 className="w-5 h-5 text-[#8B0000]" />
              </div>
              <div className="text-2xl font-black text-[#8B0000] font-mono">
                {totalGamesToday} جيم
              </div>
              <p className="text-[10px] text-slate-600 mt-1 font-bold">جميع الأجهزة المحسوبة</p>
            </div>

            {/* Staff Sessions */}
            <div className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-700 font-bold">جلسات الاستاف</span>
                <Wrench className="w-5 h-5 text-[#8B0000]" />
              </div>
              <div className="text-2xl font-black text-[#8B0000] font-mono">
                {totalStaffSessions} جلسة
              </div>
              <p className="text-[10px] text-slate-600 mt-1 font-bold">صيانة واختبار</p>
            </div>

            {/* Cancelled Games */}
            <div className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-700 font-bold">الألعاب الملغاة</span>
                <AlertTriangle className="w-5 h-5 text-[#8B0000]" />
              </div>
              <div className="text-2xl font-black text-[#8B0000] font-mono">
                {totalCancelledGames} عملية
              </div>
              <p className="text-[10px] text-slate-600 mt-1 font-bold">مسجلة بالأسباب</p>
            </div>
          </div>

          {/* Revenue Breakdown Per Branch */}
          <div className="bg-white p-5 rounded-2xl border-2 border-[#8B0000]/20 space-y-4 shadow-sm">
            <h3 className="text-sm font-black text-[#8B0000] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#8B0000]" />
              مقارنة الإيرادات والأجيام لكل فرع (Revenue Per Branch)
            </h3>
            <div className="space-y-3">
              {branches.map((b) => {
                const data = branchRevenueMap[b.id] || { games: 0, revenue: 0 };
                const pct =
                  totalRevenueToday > 0
                    ? Math.round((data.revenue / totalRevenueToday) * 100)
                    : 0;

                return (
                  <div key={b.id} className="bg-red-50/60 p-3 rounded-xl border border-[#8B0000]/20 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#8B0000]">{b.name}</span>
                      <span className="font-mono font-black text-[#8B0000]">
                        EGP {data.revenue.toLocaleString()} ({data.games} جيم)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#8B0000] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity Log */}
          <div className="bg-white p-5 rounded-2xl border-2 border-[#8B0000]/20 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h3 className="text-sm font-black text-[#8B0000] flex items-center gap-2">
                <History className="w-4 h-4 text-[#8B0000]" />
                سجل النشاطات والعمليات (Activity Log)
              </h3>
              <span className="text-xs text-[#8B0000] font-mono font-bold">{filteredLogs.length} سجل</span>
            </div>

            {/* Filter Controls Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              {/* Branch Filter */}
              <select
                value={filterBranch}
                onChange={(e) => setFilterBranch(e.target.value)}
                className="bg-slate-50 border border-[#8B0000]/30 text-xs text-slate-900 font-bold rounded-xl py-2 px-3 focus:outline-none"
              >
                <option value="ALL">جميع الفروع</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              {/* Action Filter */}
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="bg-slate-50 border border-[#8B0000]/30 text-xs text-slate-900 font-bold rounded-xl py-2 px-3 focus:outline-none"
              >
                <option value="ALL">جميع الأحداث</option>
                <option value="CANCEL_GAME">إلغاء جلسة</option>
                <option value="STAFF_MODE">وضع الاستاف</option>
                <option value="SWITCH_GAME">تبديل جهاز</option>
                <option value="SHIFT_END">إنهاء شيفت</option>
                <option value="DELETE_BRANCH">حذف فرع</option>
              </select>

              {/* User / Notes Search */}
              <div className="relative">
                <input
                  type="text"
                  value={searchLogUser}
                  onChange={(e) => setSearchLogUser(e.target.value)}
                  placeholder="بحث بالمستخدم أو الملاحظات..."
                  className="w-full bg-slate-50 border border-[#8B0000]/30 text-xs text-slate-900 font-bold rounded-xl py-2 pr-8 pl-3 focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-[#8B0000] absolute right-2.5 top-2.5" />
              </div>

              {/* Date Filter */}
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-slate-50 border border-[#8B0000]/30 text-xs text-slate-900 font-bold rounded-xl py-2 px-3 focus:outline-none"
              />
            </div>

            {/* Log Table */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-red-50/50 border border-[#8B0000]/20 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-[#8B0000]">{log.action}</span>
                        <span className="text-[10px] text-[#8B0000] bg-red-100 px-2 py-0.5 rounded font-bold">
                          {log.branchId}
                        </span>
                        <span className="text-slate-800 font-bold">{log.user}</span>
                      </div>
                      {log.notes && (
                        <p className="text-[11px] text-slate-600 mt-1 italic font-semibold">"{log.notes}"</p>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 font-bold whitespace-nowrap">
                      {log.dateStr} &bull; {log.timeStr}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center py-6 text-xs text-slate-500 font-bold">لا توجد سجلات مطابقة للفلاتر</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer border border-slate-300"
          >
            إغلاق لوحة التحليلات
          </button>
        </div>

        {/* Excel Report Modal */}
        {showExcelModal && (
          <ExcelReportModal
            branches={branches}
            currentBranchId={filterBranch !== 'ALL' ? filterBranch : 'branch_1'}
            onClose={() => setShowExcelModal(false)}
          />
        )}
      </div>
    </div>
  );
};
