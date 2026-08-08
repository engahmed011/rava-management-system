import React, { useState, useRef } from 'react';
import {
  X,
  ArrowRightLeft,
  Wrench,
  MinusCircle,
  Trash2,
  XCircle,
  Clock,
  Upload,
  Image as ImageIcon,
  Play,
  Pause,
  Gamepad2,
} from 'lucide-react';
import { GameDevice, UserRole, AppCustomTexts } from '../types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { compressImage } from '../lib/imageUtils';

interface OptionsModalProps {
  device: GameDevice;
  allDevices: GameDevice[];
  standardMinutes: number;
  role: UserRole;
  appTexts: AppCustomTexts;
  onClose: () => void;
  onUpdateGameTime: (deviceId: string, mins: number, isStaff: boolean) => void;
  onSwitchDevice: (sourceId: string, targetId: string) => void;
  onRequestCancelGame: (deviceId: string) => void;
  onRequestStaffMode: (deviceId: string) => void;
  onRequestDeductCount: (deviceId: string) => void;
  onDeleteDevice: (deviceId: string) => void;
  onUpdateDeviceImage?: (deviceId: string, imageUrl: string) => void;
  onUpdateDeviceName?: (deviceId: string, newName: string) => void;
  onOpenTransferSessionModal?: (device: GameDevice) => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  device,
  allDevices,
  standardMinutes,
  role,
  appTexts,
  onClose,
  onUpdateGameTime,
  onSwitchDevice,
  onRequestCancelGame,
  onRequestStaffMode,
  onRequestDeductCount,
  onDeleteDevice,
  onUpdateDeviceImage,
  onUpdateDeviceName,
  onOpenTransferSessionModal,
}) => {
  const [selectedSwitchTarget, setSelectedSwitchTarget] = useState<string>('');
  const [editingName, setEditingName] = useState<string>(device.name || device.id);
  const [isSavingName, setIsSavingName] = useState<boolean>(false);
  const [nameSaveSuccess, setNameSaveSuccess] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editingName.trim();
    if (!trimmed || !onUpdateDeviceName) return;

    setIsSavingName(true);
    setNameSaveSuccess(false);
    try {
      onUpdateDeviceName(device.id, trimmed);
      setNameSaveSuccess(true);
      setTimeout(() => setNameSaveSuccess(false), 2500);
    } catch (err) {
      console.error('[SAVE DEVICE NAME ERROR]', err);
    } finally {
      setIsSavingName(false);
    }
  };

  // Available unoccupied devices for switching
  const switchableTargets = allDevices.filter(
    (d) => d.id !== device.id && !d.active && !d.isStaffMode
  );

  const handleApplyPresetMinutes = (mins: number) => {
    onUpdateGameTime(device.id, mins, false);
    onClose();
  };

  const handleConfirmSwitch = () => {
    if (!selectedSwitchTarget) return;
    onSwitchDevice(device.id, selectedSwitchTarget);
    onClose();
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setImageError('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 15 ميجابايت');
        return;
      }
      setImageError('');
      try {
        const compressed = await compressImage(file, 300, 300, 0.65);
        if (onUpdateDeviceImage) {
          onUpdateDeviceImage(device.id, compressed);
        }
      } catch {
        setImageError('حدث خطأ أثناء معالجة الصورة');
      }
    }
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" dir="rtl">
      <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh] text-slate-900">
        {/* Modal Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            {device.imageUrl && (
              <img
                src={device.imageUrl}
                alt={device.name}
                className="w-12 h-12 rounded-xl object-cover border border-[#8B0000]/30"
              />
            )}
            <div>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-red-100 text-[#8B0000] border border-[#8B0000]/30">
                {device.category}
              </span>
              <h2 className="text-xl font-black text-[#8B0000] mt-0.5">{device.name || device.id}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto py-4 space-y-5 flex-1 pr-1">
          {/* Active Session Timer Info */}
          {device.active && (
            <div className="bg-red-50/90 p-4 rounded-2xl border border-[#8B0000]/30 flex items-center justify-between shadow-inner">
              <div>
                <span className="text-xs font-bold text-slate-600 block">الوقت المتبقي للجلسة الحالية</span>
                <span className="text-2xl font-black font-mono text-[#8B0000]">
                  ⏱️ {formatTime(device.time)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] bg-[#8B0000] text-white px-2.5 py-1 rounded-xl font-bold block">
                  {device.isPaused ? 'جلسة مؤقتة' : 'جلسة نشطة'}
                </span>
              </div>
            </div>
          )}

          {/* ADMIN ONLY: Quick Preset Durations */}
          {role === 'admin' && (
            <div>
              <h3 className="text-xs font-black text-[#8B0000] mb-2.5 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#8B0000]" />
                تحديد توقيت الجلسة السريع (مباشر)
              </h3>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[10, 15, 20, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => handleApplyPresetMinutes(mins)}
                    className="py-2.5 px-2 rounded-xl bg-white border-2 border-[#8B0000]/30 hover:border-[#8B0000] hover:bg-[#8B0000] hover:text-white text-[#8B0000] font-black text-xs transition cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-sm"
                  >
                    <span>{mins}</span>
                    <span className="text-[9px]">دقيقة</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TRANSFER SESSION (Allowed for Both Captain & Admin on Active Session) */}
          {device.active && onOpenTransferSessionModal && (
            <div className="bg-red-50/90 p-4 rounded-2xl border-2 border-[#8B0000]/40 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#8B0000] flex items-center justify-center text-white shrink-0">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-[#8B0000]">تحويل الجلسة (Transfer Session)</h4>
                  <p className="text-[10px] text-slate-600 font-bold">
                    نقل الجلسة الحالية والوقت والعداد بالكامل إلى جهاز خامل آخر بالفرع
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTransferSessionModal(device);
                }}
                className="px-4 py-2.5 bg-[#8B0000] hover:bg-[#6B0000] text-white font-black text-xs rounded-xl transition cursor-pointer shadow-md flex items-center gap-1.5 shrink-0"
              >
                <span>تحويل الجلسة</span>
              </button>
            </div>
          )}

          {/* ADMIN ONLY: Switch Device (Transfer session to another physical device) */}
          {role === 'admin' && (
            <div className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 space-y-3">
              <h3 className="text-xs font-black text-[#8B0000] flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-[#8B0000]" />
                {appTexts.switchGameLabel || 'تبديل الجهاز (نقل الجلسة لـ جهاز آخر)'}
              </h3>

              {switchableTargets.length > 0 ? (
                <div className="flex items-center gap-2">
                  <select
                    value={selectedSwitchTarget}
                    onChange={(e) => setSelectedSwitchTarget(e.target.value)}
                    className="flex-1 bg-white border border-[#8B0000]/30 rounded-xl py-2 px-3 text-xs text-slate-900 focus:outline-none focus:border-[#8B0000] font-bold"
                  >
                    <option value="">اختر الجهاز البديل النظيف...</option>
                    {switchableTargets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name || target.id} ({target.category})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleConfirmSwitch}
                    disabled={!selectedSwitchTarget}
                    className="py-2 px-4 bg-[#8B0000] hover:bg-[#6B0000] disabled:opacity-40 text-white text-xs font-black rounded-xl transition cursor-pointer shadow-sm border border-[#8B0000]"
                  >
                    تأكيد النقل
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-600 font-bold">
                  لا توجد أجهزة خاملة متوفرة حالياً للتحويل إليها
                </p>
              )}
            </div>
          )}

          {/* ADMIN ONLY: Edit Game Name */}
          {role === 'admin' && onUpdateDeviceName && (
            <form onSubmit={handleSaveName} className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#8B0000] flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-[#8B0000]" />
                  تعديل اسم الجهاز (Edit Game Name)
                </h3>
                {nameSaveSuccess && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-lg border border-emerald-300">
                    ✓ تم حفظ الاسم بنجاح!
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  placeholder="اسم الجهاز الجديد..."
                  className="flex-1 bg-white border border-[#8B0000]/30 rounded-xl py-2 px-3 text-xs text-slate-900 font-bold focus:outline-none focus:border-[#8B0000]"
                />
                <button
                  type="submit"
                  disabled={isSavingName || !editingName.trim() || editingName.trim() === (device.name || device.id)}
                  className="py-2 px-4 bg-[#8B0000] hover:bg-[#6B0000] disabled:opacity-40 text-white text-xs font-black rounded-xl transition cursor-pointer shadow-sm border border-[#8B0000] flex items-center gap-1.5"
                >
                  {isSavingName ? 'جاري الحفظ...' : 'حفظ الاسم (SAVE)'}
                </button>
              </div>
            </form>
          )}

          {/* ADMIN ONLY: Upload/Change Device Image */}
          {role === 'admin' && onUpdateDeviceImage && (
            <div className="bg-red-50/80 p-4 rounded-2xl border border-[#8B0000]/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#8B0000]" />
                <div>
                  <h4 className="text-xs font-black text-[#8B0000]">صورة الجهاز الحالية</h4>
                  <p className="text-[10px] text-slate-600 font-bold">يمكنك استبدال أو حذف الصورة مباشرة</p>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
              />

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 bg-[#8B0000] hover:bg-[#6B0000] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>رفع صورة جديدة</span>
              </button>
            </div>
          )}

          {/* Special Actions Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* ADMIN ONLY: Staff Mode */}
            {role === 'admin' && (
              <button
                onClick={() => {
                  onClose();
                  onRequestStaffMode(device.id);
                }}
                className="p-3 rounded-2xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 font-black text-xs flex items-center justify-between transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-700" />
                  <span>{appTexts.staffModeLabel || 'وضع الاستاف (Staff)'}</span>
                </div>
                <span className="text-[10px] bg-amber-200 px-2 py-0.5 rounded-md text-amber-900 font-bold">
                  سبب وملاحظات
                </span>
              </button>
            )}

            {/* Cancel Game (Allowed for Captain & Admin) */}
            <button
              onClick={() => {
                onClose();
                onRequestCancelGame(device.id);
              }}
              className="p-3 rounded-2xl bg-red-50 border border-[#8B0000]/30 hover:bg-red-100 text-[#8B0000] font-black text-xs flex items-center justify-between transition cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-[#8B0000]" />
                <span>{appTexts.cancelGameLabel || 'إلغاء الجلسة'}</span>
              </div>
              <span className="text-[10px] bg-red-100 px-2 py-0.5 rounded-md text-[#8B0000] font-bold">
                مطلوب سبب
              </span>
            </button>

            {/* ADMIN ONLY: Deduct Game Count (-1) */}
            {role === 'admin' && (
              <button
                onClick={() => {
                  onClose();
                  onRequestDeductCount(device.id);
                }}
                className="p-3 rounded-2xl bg-slate-100 border border-slate-300 hover:bg-slate-200 text-slate-900 font-black text-xs flex items-center justify-between transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <MinusCircle className="w-4 h-4 text-slate-700" />
                  <span>خصم جيم واحد (-1)</span>
                </div>
                <span className="text-xs font-mono font-black text-[#8B0000]">{device.count}</span>
              </button>
            )}

            {/* ADMIN ONLY: Delete Device */}
            {role === 'admin' && (
              <>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-3 rounded-2xl bg-red-100 border border-red-300 hover:bg-red-200 text-[#8B0000] font-black text-xs flex items-center justify-between transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-[#8B0000]" />
                    <span>حذف الجهاز من الفرع</span>
                  </div>
                  <span className="text-[10px] bg-white px-2 py-0.5 rounded-md font-bold">Admin Only</span>
                </button>

                <ConfirmDeleteModal
                  isOpen={showDeleteConfirm}
                  title="تأكيد حذف الجهاز"
                  message={`هل أنت متأكد من حذف الجهاز "${device.name || device.id}" (ID: ${device.id}) نهائياً؟\nسيتم حذف التايمرات والجلسة الحالية وتفريغ البيانات فوراً.`}
                  confirmText="تأكيد حذف الجهاز"
                  onConfirm={() => {
                    onDeleteDevice(device.id);
                    setShowDeleteConfirm(false);
                    onClose();
                  }}
                  onClose={() => setShowDeleteConfirm(false)}
                />
              </>
            )}
          </div>
        </div>

        {/* Modal Bottom Close */}
        <div className="pt-4 border-t border-slate-200">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer border border-slate-300"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};
