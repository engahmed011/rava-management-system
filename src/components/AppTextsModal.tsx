import React from 'react';
import { X, FileText } from 'lucide-react';
import { AppCustomTexts } from '../types';
import { DynamicTextManagement } from './DynamicTextManagement';

interface AppTextsModalProps {
  appTexts: AppCustomTexts;
  onSaveAppTexts: (texts: AppCustomTexts) => void;
  onClose: () => void;
}

export const AppTextsModal: React.FC<AppTextsModalProps> = ({
  appTexts,
  onSaveAppTexts,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in" dir="rtl">
      <div className="bg-slate-50 border-2 border-[#8B0000] rounded-3xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl relative flex flex-col max-h-[92vh] text-slate-900 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#8B0000] text-white flex items-center justify-center shadow-md">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#8B0000]">محرر نصوص وتسميات الواجهة الديناميكية (RAVA Dynamic Text System)</h2>
              <p className="text-xs text-slate-600 font-bold">تعديل كافة نصوص وأزرار وعناوين وتنبيهات النظام مع المعاينة الفورية (RAVA_TEXT_SETTINGS)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-slate-200 text-slate-700 hover:bg-slate-300 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Text Engine Content */}
        <div className="overflow-y-auto py-4 flex-1 pr-1 space-y-4">
          <DynamicTextManagement
            appTexts={appTexts}
            onSaveAppTexts={(updated) => {
              onSaveAppTexts(updated);
            }}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  );
};
