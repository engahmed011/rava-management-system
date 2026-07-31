import React, { useState } from 'react';
import { X, ArrowRightLeft, Check, AlertCircle, ShieldCheck } from 'lucide-react';
import { GameDevice } from '../types';

interface TransferSessionModalProps {
  sourceDevice: GameDevice;
  branchName: string;
  captainName: string;
  allBranchDevices: GameDevice[];
  onClose: () => void;
  onConfirmTransfer: (sourceId: string, targetId: string) => void;
}

export const TransferSessionModal: React.FC<TransferSessionModalProps> = ({
  sourceDevice,
  branchName,
  captainName,
  allBranchDevices,
  onClose,
  onConfirmTransfer,
}) => {
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');

  // FILTER CONDITIONS STRICTLY ENFORCED:
  // 1. Same Branch only (allBranchDevices contains only current branch's devices)
  // 2. Status = Idle only (!d.active && !d.isPaused)
  // 3. Exclude current device (d.id !== sourceDevice.id)
  const idleDevicesInBranch = allBranchDevices.filter(
    (d) => !d.active && !d.isPaused && d.id !== sourceDevice.id
  );

  // 4. Same device category (if applicable)
  const sameCategoryIdle = idleDevicesInBranch.filter(
    (d) => d.category === sourceDevice.category
  );

  // Display devices matching same category first if available, else show all idle in branch
  const eligibleDevices = sameCategoryIdle.length > 0 ? sameCategoryIdle : idleDevicesInBranch;

  // Format time MM:SS
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleConfirm = () => {
    if (!selectedTargetId) return;
    onConfirmTransfer(sourceDevice.id, selectedTargetId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      dir="rtl"
    >
      <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh] text-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-100 border border-[#8B0000]/30 flex items-center justify-center text-[#8B0000]">
              <ArrowRightLeft className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-red-100 text-[#8B0000] border border-[#8B0000]/30">
                تحويل الجلسة النشطة (Transfer Session)
              </span>
              <h2 className="text-lg font-black text-[#8B0000] mt-0.5">
                {sourceDevice.name || sourceDevice.id}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="overflow-y-auto py-4 space-y-5 flex-1 pr-1">
          {/* Active Session Transfer Summary Card */}
          <div className="bg-red-50/90 border border-[#8B0000]/30 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">الجهاز الحالي (المصدر):</span>
              <span className="text-sm font-black text-[#8B0000] bg-white px-3 py-1 rounded-xl border border-[#8B0000]/30 shadow-sm">
                🎮 {sourceDevice.name || sourceDevice.id} ({sourceDevice.category})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">الوقت المتبقي للجلسة:</span>
              <span className="text-sm font-black font-mono text-[#8B0000] bg-white px-3 py-1 rounded-xl border border-[#8B0000]/30 shadow-sm">
                ⏱️ {formatTime(sourceDevice.time)}
              </span>
            </div>
            {sourceDevice.currentGameName && (
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">اللعبة الحالية:</span>
                <span className="text-xs font-black text-[#8B0000]">
                  {sourceDevice.currentGameName}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 pt-2 border-t border-[#8B0000]/20 text-[11px] font-bold text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#8B0000] shrink-0" />
              <span>
                سيتم نقل الجلسة بالكامل (الوقت، العداد، والحساب) إلى الجهاز الجديد مع تصفير الجهاز القديم.
              </span>
            </div>
          </div>

          {/* List of Eligible Idle Destination Devices */}
          <div>
            <label className="block text-xs font-black text-[#8B0000] mb-2.5 flex items-center justify-between">
              <span>اختر الجهاز البديل (الأجهزة الخاملة المتاحة بالفرع):</span>
              {sameCategoryIdle.length > 0 && (
                <span className="text-[10px] bg-red-100 text-[#8B0000] px-2 py-0.5 rounded-lg border border-[#8B0000]/30 font-bold">
                  فئة {sourceDevice.category}
                </span>
              )}
            </label>

            {eligibleDevices.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1">
                {eligibleDevices.map((target) => {
                  const isSelected = selectedTargetId === target.id;
                  const isSameCat = target.category === sourceDevice.category;
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => setSelectedTargetId(target.id)}
                      className={`p-3 rounded-2xl border-2 text-right transition cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'border-[#8B0000] bg-red-100/90 text-[#8B0000] shadow-md font-black'
                          : 'border-slate-200 bg-white hover:border-[#8B0000]/50 text-slate-800 font-bold'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span className="text-xs font-black">
                          🎮 {target.name || target.id}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[9px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-300 font-bold">
                            {target.category}
                          </span>
                          <span className="text-[9px] text-emerald-700 font-black">
                            • خامل ومتاح
                          </span>
                        </div>
                      </div>
                      {isSelected && <Check className="w-5 h-5 text-[#8B0000] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-center space-y-1">
                <AlertCircle className="w-6 h-6 text-amber-600 mx-auto" />
                <p className="text-xs font-black text-amber-900">
                  لا توجد أجهزة خاملة متاح التحويل إليها حالياً في هذا الفرع ({branchName}).
                </p>
                <p className="text-[10px] text-amber-700 font-bold">
                  جميع الأجهزة الأخرى مشغولة أو قيد التشغيل.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="pt-4 border-t border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer border border-slate-300"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedTargetId}
            className="flex-1 py-3 rounded-xl bg-[#8B0000] hover:bg-[#6B0000] disabled:opacity-40 text-white font-black text-xs transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>تأكيد تحويل الجلسة</span>
          </button>
        </div>
      </div>
    </div>
  );
};
