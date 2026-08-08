import React, { useState, useRef } from 'react';
import { X, Plus, Upload, Trash2, RefreshCw, Gamepad2 } from 'lucide-react';
import { compressImage } from '../lib/imageUtils';

interface AddGameModalProps {
  onAddGames: (
    gamesData: Array<{
      name: string;
      imageUrl: string;
      category: 'Timer' | 'Quick Game';
    }>
  ) => void;
  onClose: () => void;
}

export const AddGameModal: React.FC<AddGameModalProps> = ({ onAddGames, onClose }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Timer' | 'Quick Game'>('Timer');
  const [uploadedImage, setUploadedImage] = useState<string>('');
  const [imageError, setImageError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setImageError('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 15 ميجابايت');
        return;
      }
      setImageError('');
      try {
        const compressed = await compressImage(file, 300, 300, 0.65);
        setUploadedImage(compressed);
      } catch {
        setImageError('حدث خطأ أثناء معالجة الصورة');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setIsSubmitting(true);
    try {
      onAddGames([
        {
          name: trimmedName,
          imageUrl: uploadedImage || '',
          category,
        },
      ]);
      onClose();
    } catch (err) {
      console.error('[ADD GAME ERROR]', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      dir="rtl"
    >
      <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden text-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#8B0000] flex items-center justify-center shadow-md text-white">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#8B0000] tracking-wide">إضافة جهاز جديد</h3>
              <p className="text-xs text-slate-600 font-semibold">إضافة جهاز واحد للفرع</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* 1. Device Name */}
          <div>
            <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
              اسم الجهاز (Device Name)
            </label>
            <input
              type="text"
              required
              placeholder="مثال: جهاز تايمر 01"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-3 px-4 text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-inner"
              autoFocus
            />
          </div>

          {/* 2. Category Selector */}
          <div>
            <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
              تصنيف الجهاز (Device Category)
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'Timer' | 'Quick Game')}
              className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-2.5 px-3.5 text-xs font-black text-slate-900 focus:outline-none transition cursor-pointer"
            >
              <option value="Timer">Timer (تايمر)</option>
              <option value="Quick Game">Quick Game (جيم سريع)</option>
            </select>
          </div>

          {/* 3. Upload Image */}
          <div>
            <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
              صورة الجهاز (اختياري)
            </label>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {imageError && (
              <p className="text-xs font-bold text-red-600 bg-red-50 p-2 rounded-xl border border-red-200 mb-2">
                {imageError}
              </p>
            )}

            {uploadedImage ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#8B0000]/30 bg-red-50/50 p-2.5 flex items-center justify-between shadow-sm">
                <img
                  src={uploadedImage}
                  alt="Uploaded Game"
                  className="w-14 h-14 object-cover rounded-xl border border-[#8B0000]/30"
                />
                <div className="flex-1 px-3">
                  <p className="text-xs font-bold text-emerald-700">تم اختيار الصورة بنجاح</p>
                  <p className="text-[10px] text-slate-600">ستطبق الصورة مباشرة على الجهاز</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 rounded-xl bg-red-100 text-[#8B0000] text-xs transition cursor-pointer"
                    title="تغيير الصورة"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadedImage('')}
                    className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-[#8B0000] border border-slate-300 transition cursor-pointer"
                    title="حذف الصورة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 border-2 border-dashed border-[#8B0000]/30 hover:border-[#8B0000] rounded-2xl bg-red-50/30 hover:bg-red-50 text-slate-700 hover:text-[#8B0000] transition flex flex-col items-center justify-center gap-1.5 cursor-pointer shadow-inner group"
              >
                <div className="p-2 rounded-full bg-red-100 border border-[#8B0000]/30 group-hover:scale-110 transition">
                  <Upload className="w-5 h-5 text-[#8B0000]" />
                </div>
                <span className="text-xs font-bold">اضغط هنا لاختيار صورة للجهاز من معرض الصور</span>
              </button>
            )}
          </div>

          {/* 4. Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition cursor-pointer"
            >
              إلغاء (Cancel)
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="flex-1 py-3 rounded-2xl bg-[#8B0000] hover:bg-[#6B0000] disabled:bg-slate-400 text-white font-black text-xs shadow-md flex items-center justify-center gap-2 transition cursor-pointer border border-[#8B0000]"
            >
              <Plus className="w-4 h-4" />
              <span>{isSubmitting ? 'جاري الإضافة...' : 'إضافة الجهاز'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
