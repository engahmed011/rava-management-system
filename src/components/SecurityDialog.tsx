import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { SUPER_ADMIN_CREDENTIALS } from '../lib/constants';

interface SecurityDialogProps {
  title: string;
  deviceId: string;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export const SecurityDialog: React.FC<SecurityDialogProps> = ({
  title,
  deviceId,
  onConfirm,
  onClose,
}) => {
  const [code, setCode] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    setError('');
    if (code.trim() !== SUPER_ADMIN_CREDENTIALS.password) {
      setError('كود الأدمن غير صحيح!');
      return;
    }
    if (!reason.trim()) {
      setError('برجاء كتابة سبب الإجراء لتوثيقه على التلجرام');
      return;
    }

    onConfirm(reason.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" dir="rtl">
      <div className="w-full max-w-sm bg-white border-2 border-[#8B0000] rounded-3xl p-5 shadow-2xl space-y-4 text-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-[#8B0000]">
            <ShieldCheck className="w-5 h-5" />
            <h3 className="text-base font-black text-[#8B0000]">{title}</h3>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-700 font-bold">
          تأكيد الإجراء للجهاز <span className="text-[#8B0000] font-black">{deviceId}</span>. يتطلب
          كود الأدمن مع السبب لإرسال إشعار أمان على التلجرام.
        </p>

        {error && <p className="text-xs text-[#8B0000] font-bold bg-red-100 p-2 rounded-xl border border-[#8B0000]/30">{error}</p>}

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-800 font-bold mb-1">كود الأدمن / Admin Code</label>
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="أدخل كود الأدمن"
              className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-xl px-3 py-2 text-sm text-slate-900 font-bold focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-800 font-bold mb-1">السبب / Reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="اكتب سبب طلب الإلغاء أو تعديل الوقت..."
              className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-xl px-3 py-2 text-sm text-slate-900 font-bold focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={handleConfirm}
            className="flex-1 bg-[#8B0000] hover:bg-[#6B0000] text-white font-black py-2.5 rounded-xl text-xs transition-all cursor-pointer border border-[#8B0000]"
          >
            تأكيد وإرسال التلجرام
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-all cursor-pointer border border-slate-300"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
