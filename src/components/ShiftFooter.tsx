import React, { useState } from 'react';
import {
  Send,
  Plus,
  Minus,
  Calculator,
  DollarSign,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { UserRole, AppCustomTexts } from '../types';

interface ShiftFooterProps {
  role: UserRole;
  branchName: string;
  captainName: string;
  totalCount: number;
  manualAdjustment: number;
  currentPrice: number;
  onManualAdjust: (val: number) => void;
  onEndShiftTelegram: () => Promise<void>;
  appTexts: AppCustomTexts;
}

export const ShiftFooter: React.FC<ShiftFooterProps> = ({
  role,
  branchName,
  captainName,
  totalCount,
  manualAdjustment,
  currentPrice,
  onManualAdjust,
  onEndShiftTelegram,
  appTexts,
}) => {
  const [isSending, setIsSending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const totalRevenue = Math.max(0, totalCount * currentPrice);

  const handleConfirmEndShift = async () => {
    setIsSending(true);
    await onEndShiftTelegram();
    setIsSending(false);
    setShowConfirm(false);
  };

  return (
    <footer className="bg-white border-t-2 border-[#8B0000] sticky bottom-0 z-30 p-4 shadow-lg text-slate-900" dir="rtl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* If Admin: Show Branch, Total Games & Total Revenue Summary */}
        {role === 'admin' ? (
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
            <div className="bg-red-50/90 px-4 py-2.5 rounded-2xl border border-[#8B0000]/30 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#8B0000] flex items-center justify-center text-white">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] text-slate-600 font-bold uppercase">إجمالي أجيام الشيفت</div>
                <div className="text-xl font-black text-[#8B0000] font-mono">{totalCount} جيم</div>
              </div>
            </div>

            <div className="bg-red-50/90 px-4 py-2.5 rounded-2xl border border-[#8B0000]/30 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#8B0000] flex items-center justify-center text-white">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] text-slate-600 font-bold uppercase">
                  إجمالي الإيراد ({currentPrice} EGP / جيم)
                </div>
                <div className="text-xl font-black text-[#8B0000] font-mono">
                  EGP {totalRevenue.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Captain view: Hide revenue and count, show active branch status */
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#8B0000] flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-black text-[#8B0000]">{branchName}</div>
              <div className="text-[10px] text-slate-600 font-bold">لوحة تحكم الكابتن: {captainName || 'شيفت مفعل'}</div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {/* Admin only manual adjust controls */}
          {role === 'admin' && (
            <div className="flex items-center gap-1 bg-red-50 px-2 py-1 rounded-2xl border border-[#8B0000]/30">
              <span className="text-[11px] text-slate-700 font-bold px-2">تعديل يدوي:</span>
              <button
                type="button"
                onClick={() => onManualAdjust(-1)}
                className="w-8 h-8 rounded-xl bg-white border border-[#8B0000]/40 text-[#8B0000] hover:bg-red-100 font-black flex items-center justify-center transition cursor-pointer"
                title="خصم جيم يدوي"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono font-black text-xs text-[#8B0000]">
                {manualAdjustment > 0 ? `+${manualAdjustment}` : manualAdjustment}
              </span>
              <button
                type="button"
                onClick={() => onManualAdjust(1)}
                className="w-8 h-8 rounded-xl bg-white border border-[#8B0000]/40 text-[#8B0000] hover:bg-red-100 font-black flex items-center justify-center transition cursor-pointer"
                title="إضافة جيم يدوي"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* End Shift Button */}
          {!showConfirm ? (
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              className="min-h-[48px] py-3 px-5 bg-[#8B0000] hover:bg-[#6B0000] text-white font-black text-xs sm:text-sm rounded-2xl shadow-md flex items-center justify-center gap-2 transition cursor-pointer border border-[#8B0000] active:scale-95 w-full md:w-auto"
            >
              <Send className="w-4 h-4" />
              <span>{appTexts.shiftEndButtonText || 'إنهاء الشيفت وتصفير العدادات'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 animate-fade-in w-full md:w-auto">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="min-h-[48px] py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer border border-slate-300 hover:bg-slate-200 min-w-[70px] active:scale-95"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmEndShift}
                disabled={isSending}
                className="min-h-[48px] py-2.5 px-4 bg-[#8B0000] hover:bg-[#6B0000] text-white text-xs sm:text-sm font-black rounded-xl shadow-md flex items-center justify-center gap-2 transition cursor-pointer border border-[#8B0000] active:scale-95 flex-1 md:flex-initial"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSending ? 'جاري الإرسال...' : 'تأكيد التصفير والإرسال لتيليجرام'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
