import React, { useState, useRef } from 'react';
import {
  Search,
  Save,
  RotateCcw,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Filter,
  Eye,
  Tag,
  Sparkles,
  Info,
} from 'lucide-react';
import { AppCustomTexts, DEFAULT_APP_TEXTS } from '../types';
import {
  DEFAULT_TEXT_CATALOG,
  CATEGORY_LABELS,
  TextCategory,
  TextDefinition,
  getDefaultTextsMap,
} from '../lib/textCatalog';

interface DynamicTextManagementProps {
  appTexts: AppCustomTexts;
  onSaveAppTexts: (texts: AppCustomTexts) => void;
  onClose?: () => void;
}

export const DynamicTextManagement: React.FC<DynamicTextManagementProps> = ({
  appTexts,
  onSaveAppTexts,
}) => {
  const [formData, setFormData] = useState<AppCustomTexts>(() => ({
    ...getDefaultTextsMap(),
    ...appTexts,
  }));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Count modified entries comparing formData with DEFAULT_APP_TEXTS
  const modifiedCount = DEFAULT_TEXT_CATALOG.filter(
    (item) => (formData[item.key] || item.defaultText) !== item.defaultText
  ).length;

  const handleFieldChange = (key: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
    setFeedback(null);
  };

  // Save changes explicitly
  const handleSaveChanges = () => {
    try {
      onSaveAppTexts(formData);
      setFeedback({
        type: 'success',
        message: 'تم حفظ كافة التغييرات بنجاح وتحديث كافة نصوص النظام في Local Storage (RAVA_TEXT_SETTINGS)!',
      });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: `حدث خطأ أثناء حفظ التغييرات: ${err?.message || 'خطأ غير معروف'}`,
      });
    }
  };

  // Reset to defaults
  const handleConfirmResetDefaults = () => {
    const defaultTextsMap = getDefaultTextsMap();
    const resetData: AppCustomTexts = {
      ...DEFAULT_APP_TEXTS,
      ...defaultTextsMap,
    };
    setFormData(resetData);
    onSaveAppTexts(resetData);
    setShowResetConfirm(false);
    setFeedback({
      type: 'success',
      message: 'تمت استعادة كافة النصوص والرسائل الافتراضية بنجاح!',
    });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Export JSON file
  const handleExportJSON = () => {
    try {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(formData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `rava_text_settings_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setFeedback({
        type: 'success',
        message: 'تم تصدير ملف JSON لنصوص النظام بنجاح!',
      });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: `فشل تصدير الملف: ${err?.message || 'خطأ غير معروف'}`,
      });
    }
  };

  // Import JSON file
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (typeof parsed !== 'object' || parsed === null) {
          throw new Error('محتوى الملف غير صالح');
        }

        const merged = {
          ...getDefaultTextsMap(),
          ...parsed,
        };

        setFormData(merged);
        setFeedback({
          type: 'success',
          message: 'تم استيراد النصوص من الملف بنجاح! اضغط على "حفظ التغييرات" لتطبيقه على النظام.',
        });
      } catch (err: any) {
        setFeedback({
          type: 'error',
          message: `فشل قراءة ملف JSON: ${err?.message || 'تأكد من اختيار ملف JSON صحيح'}`,
        });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Filter Catalog Items based on category and search query
  const filteredCatalog = DEFAULT_TEXT_CATALOG.filter((item) => {
    const matchesCategory = activeCategory === 'ALL' || item.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesCategory;

    const currentVal = (formData[item.key] || '').toLowerCase();
    const defaultVal = item.defaultText.toLowerCase();
    const keyName = item.key.toLowerCase();
    const labelName = item.label.toLowerCase();

    const matchesSearch =
      currentVal.includes(q) || defaultVal.includes(q) || keyName.includes(q) || labelName.includes(q);

    return matchesCategory && matchesSearch;
  });

  // Calculate items count per category
  const getCategoryCount = (catKey: string) => {
    if (catKey === 'ALL') return DEFAULT_TEXT_CATALOG.length;
    return DEFAULT_TEXT_CATALOG.filter((i) => i.category === catKey).length;
  };

  return (
    <div className="space-y-6 text-slate-900" dir="rtl">
      {/* Hidden File Input for JSON Import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportJSON}
        accept=".json,application/json"
        className="hidden"
      />

      {/* Top Banner & Control Actions */}
      <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-xl space-y-4 border-2 border-[#8B0000]/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#8B0000] text-white flex items-center justify-center shadow-lg shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white">📝 نظام إدارة النصوص الديناميكية (RAVA Texts Engine)</h2>
                {modifiedCount > 0 && (
                  <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full shadow">
                    {modifiedCount} نصوص معدلة
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 font-bold mt-1">
                تعديل كافة نصوص، أزرار، عناوين، رسائل وتنبيهات النظام مع المعاينة المباشرة وتخزينها محلياً (RAVA_TEXT_SETTINGS)
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveChanges}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg hover:shadow-emerald-600/30 transition cursor-pointer flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>💾 حفظ التغييرات</span>
            </button>

            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الافتراضي</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer flex items-center gap-1.5"
              title="تصدير جميع النصوص كملف JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer flex items-center gap-1.5"
              title="استيراد نصوص من ملف JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>استيراد JSON</span>
            </button>
          </div>
        </div>

        {/* Stats Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800">
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 text-center">
            <div className="text-[10px] text-slate-400 font-bold">إجمالي النصوص المستخرجة</div>
            <div className="text-sm font-black text-emerald-400">{DEFAULT_TEXT_CATALOG.length} نصاً</div>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 text-center">
            <div className="text-[10px] text-slate-400 font-bold">الأقسام والفئات</div>
            <div className="text-sm font-black text-sky-400">8 فئات رئيسية</div>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 text-center">
            <div className="text-[10px] text-slate-400 font-bold">النصوص المعدلة حالياً</div>
            <div className="text-sm font-black text-amber-400">{modifiedCount} نصوص</div>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 text-center">
            <div className="text-[10px] text-slate-400 font-bold">مفتاح التخزين المحرز</div>
            <div className="text-[11px] font-mono font-bold text-slate-300">RAVA_TEXT_SETTINGS</div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-black flex items-center justify-between gap-3 shadow-md animate-fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold underline opacity-70 hover:opacity-100"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Search & Filtering Bar */}
      <div className="space-y-3">
        {/* Instant Search Bar */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 بحث فوري في كافة النصوص التفاعلية بالكلمة أو المفتاح (Type keyword or key name to filter)..."
            className="w-full bg-white border-2 border-slate-300 text-xs font-black rounded-2xl pr-11 pl-10 py-3 text-slate-900 focus:outline-none focus:border-[#8B0000] shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-full"
            >
              مسح
            </button>
          )}
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveCategory('ALL')}
            className={`py-2 px-3.5 rounded-xl text-xs font-black transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeCategory === 'ALL'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>الجميع ({getCategoryCount('ALL')})</span>
          </button>

          {(Object.keys(CATEGORY_LABELS) as TextCategory[]).map((catKey) => {
            const info = CATEGORY_LABELS[catKey];
            const count = getCategoryCount(catKey);
            const isActive = activeCategory === catKey;
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => setActiveCategory(catKey)}
                className={`py-2 px-3.5 rounded-xl text-xs font-black transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#8B0000] text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <span>{info.icon}</span>
                <span>{info.name.split(' (')[0]}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Entries Catalog Grid */}
      {filteredCatalog.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-300 space-y-2">
          <Info className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-sm font-black text-slate-700">لم يتم العثور على نصوص مطابقة للبحث</h4>
          <p className="text-xs text-slate-500 font-bold">جرب كتابة كلمات أخرى أو تغيير الفئة المحددة</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-1">
            <span>عرض {filteredCatalog.length} نصاً ديناميكياً</span>
            <span>كل تعديل يظهر مباشرة في صندوق المعايرة المباشرة أسفله</span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {filteredCatalog.map((item) => {
              const currentVal = formData[item.key] ?? item.defaultText;
              const isModified = currentVal !== item.defaultText;
              const categoryInfo = CATEGORY_LABELS[item.category];

              return (
                <div
                  key={item.key}
                  className={`p-5 rounded-2xl border-2 transition shadow-sm space-y-4 bg-white ${
                    isModified
                      ? 'border-amber-400/80 bg-amber-50/20 shadow-md'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Header info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{categoryInfo?.icon || '📌'}</span>
                      <h4 className="text-xs font-black text-slate-900">{item.label}</h4>
                      {isModified && (
                        <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                          مُعدّل
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg self-start sm:self-auto">
                      <Tag className="w-3 h-3" />
                      <span>{item.key}</span>
                    </div>
                  </div>

                  {/* 3-Step Dynamic Editing Stack: Original -> Edit -> Live Preview */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Step 1: Original Text */}
                    <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <label className="block text-[11px] font-black text-slate-500 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>1. النص الأصلي (Original Text):</span>
                      </label>
                      <div className="text-xs font-bold text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 select-all min-h-[42px] flex items-center">
                        {item.defaultText}
                      </div>
                    </div>

                    {/* Step 2: Editable Field */}
                    <div className="space-y-1 bg-blue-50/60 p-3 rounded-xl border border-blue-200/80">
                      <label className="block text-[11px] font-black text-blue-900 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        <span>2. حقل التعديل (Editable Field):</span>
                      </label>

                      {item.inputType === 'textarea' ? (
                        <textarea
                          rows={2}
                          value={currentVal}
                          onChange={(e) => handleFieldChange(item.key, e.target.value)}
                          className="w-full bg-white border-2 border-blue-400/60 rounded-lg p-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-[#8B0000] resize-y"
                        />
                      ) : (
                        <input
                          type="text"
                          value={currentVal}
                          onChange={(e) => handleFieldChange(item.key, e.target.value)}
                          className="w-full bg-white border-2 border-blue-400/60 rounded-lg p-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-[#8B0000]"
                        />
                      )}
                    </div>

                    {/* Step 3: Live Preview */}
                    <div className="space-y-1 bg-emerald-50/60 p-3 rounded-xl border border-emerald-200/80 flex flex-col justify-between">
                      <label className="block text-[11px] font-black text-emerald-900 flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>3. المعاينة المباشرة (Live Preview):</span>
                      </label>

                      <div className="bg-white p-2.5 rounded-lg border border-emerald-300 min-h-[42px] flex items-center justify-center shadow-inner text-center">
                        {item.category === 'buttons' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#8B0000] text-white text-xs font-black shadow-sm">
                            {currentVal || item.defaultText}
                          </span>
                        ) : item.category === 'section_titles' ? (
                          <span className="text-xs font-black text-[#8B0000] border-b-2 border-[#8B0000] pb-0.5">
                            {currentVal || item.defaultText}
                          </span>
                        ) : item.category === 'telegram' ? (
                          <span className="text-[11px] font-bold text-sky-900 bg-sky-50 px-2.5 py-1 rounded-md border border-sky-200">
                            {currentVal || item.defaultText}
                          </span>
                        ) : (
                          <span className="text-xs font-black text-slate-900">
                            {currentVal || item.defaultText}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Bottom Save Bar */}
      <div className="sticky bottom-2 z-20 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border-2 border-[#8B0000] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Save className="w-5 h-5 text-emerald-400 animate-pulse" />
          <span className="text-xs font-bold text-slate-200">
            {modifiedCount > 0
              ? `لديك (${modifiedCount}) نصوص معدلة بحاجة للحفظ`
              : 'جميع النصوص متطابقة مع التغييرات المعتمدة'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleSaveChanges}
          className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg hover:shadow-emerald-600/40 transition cursor-pointer flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>💾 حفظ التغييرات الآن</span>
        </button>
      </div>

      {/* Confirmation Modal for Reset Defaults */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in" dir="rtl">
          <div className="bg-white border-2 border-[#8B0000] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shrink-0">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">تأكيد استعادة النصوص الافتراضية</h3>
                <p className="text-xs text-slate-500 font-bold">إعادة الضبط لجميع نصوص وتسميات النظام</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 font-bold bg-amber-50 p-3 rounded-xl border border-amber-200">
              سيتم استعادة كافة النصوص والرسائل والأزرار والعناوين الافتراضية الأصلية للنظام. هل أنت متأكد من رغبتك في الاستمرار؟
            </p>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                إلغاء
              </button>

              <button
                type="button"
                onClick={handleConfirmResetDefaults}
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>نعم، استعادة الافتراضي</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
