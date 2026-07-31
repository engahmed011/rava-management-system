import React, { useState } from 'react';
import { AlertTriangle, X, Send } from 'lucide-react';
import { CANCEL_REASONS } from '../lib/constants';

interface CancelReasonDialogProps {
  deviceId: string;
  deviceName: string;
  onConfirm: (reason: string, notes: string) => void;
  onClose: () => void;
}

export const CancelReasonDialog: React.FC<CancelReasonDialogProps> = ({
  deviceId,
  deviceName,
  onConfirm,
  onClose,
}) => {
  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const isOther = selectedReason.startsWith('Other');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isOther && !notes.trim()) {
      setError('يرجى كتابة الملاحظات/السبب عند اختيار "سبب آخر" (مطلوبة)');
      return;
    }

    onConfirm(selectedReason, notes.trim());
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" dir="rtl">
      <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden text-slate-900">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 border border-[#8B0000]/30 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-[#8B0000]" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#8B0000]">إلغاء جلسة اللعب</h3>
              <p className="text-xs text-slate-600 font-bold">الجهاز: {deviceName || deviceId}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-100 border border-[#8B0000] text-[#8B0000] text-xs font-extrabold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              اختر سبب إلغاء الجلسة (مطلوب)
            </label>
            <div className="space-y-2">
              {CANCEL_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition cursor-pointer ${
                    selectedReason === reason
                      ? 'bg-red-50 border-[#8B0000] text-[#8B0000] font-black'
                      : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-[#8B0000]/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancelReason"
                    value={reason}
                    checked={selectedReason === reason}
                    onChange={() => setSelectedReason(reason)}
                    className="accent-[#8B0000]"
                  />
                  <span className="text-xs">{reason}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Notes Input Field */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              الملاحظات والتفاصيل {isOther && <span className="text-[#8B0000]">* (مطلوبة)</span>}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isOther ? 'اكتب تفاصيل السبب بوضوح هنا...' : 'أي ملاحظات إضافية (اختياري)'}
              className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-xl p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition resize-none font-bold"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs hover:bg-slate-200 transition border border-slate-300"
            >
              تراجع / إغلاق
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#8B0000] hover:bg-[#6B0000] text-white font-black text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer border border-[#8B0000]"
            >
              <Send className="w-4 h-4" />
              <span>تأكيد إلغاء الجلسة</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
