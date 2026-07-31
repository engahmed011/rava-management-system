import React from 'react';
import { AlertTriangle, Trash2, X, RefreshCw } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = 'تأكيد الحذف (Delete)',
  cancelText = 'إلغاء (Cancel)',
  danger = true,
  isLoading = false,
  onConfirm,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        className="relative w-full max-w-md bg-[#0D0D0D] border-2 border-[#8B0000] rounded-3xl p-6 shadow-2xl text-slate-100"
        dir="rtl"
      >
        {/* Close Icon */}
        <button
          onClick={onClose}
          disabled={isLoading}
          className="absolute left-4 top-4 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="flex items-start gap-4 mb-4">
          <div className="p-3 bg-[#8B0000]/20 rounded-2xl border border-[#8B0000] text-[#B71C1C] shrink-0">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">{title}</h3>
            <p className="text-xs text-slate-400 font-bold mt-1">تأكيد الإجراء في نظام RAVA</p>
          </div>
        </div>

        {/* Message Content */}
        <div className="bg-[#1A1A1A] p-4 rounded-2xl border border-white/10 text-xs text-slate-300 font-medium leading-relaxed my-4 whitespace-pre-line">
          {message}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 font-bold text-xs rounded-2xl transition cursor-pointer border border-white/10"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 py-3 px-4 font-black text-xs rounded-2xl transition cursor-pointer shadow-lg flex items-center justify-center gap-2 border ${
              danger
                ? 'bg-[#8B0000] hover:bg-[#B71C1C] text-white border-[#8B0000]'
                : 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-600'
            }`}
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>جاري التنفيذ...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>{confirmText}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
