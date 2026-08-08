import React from 'react';
import { Store, ChevronRight, LogOut } from 'lucide-react';
import { BranchInfo } from '../types';

interface BranchSelectionProps {
  adminName: string;
  branches: BranchInfo[];
  onSelectBranch: (branchId: string) => void;
  onLogout: () => void;
}

export const BranchSelection: React.FC<BranchSelectionProps> = ({
  adminName,
  branches = [],
  onSelectBranch,
  onLogout,
}) => {
  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white p-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between bg-[#1E1E1E] border border-white/10 rounded-2xl p-5 dir-rtl">
          <div>
            <h2 className="text-xl font-bold text-white">مرحباً {adminName || 'الأدمن'}</h2>
            <p className="text-xs text-neutral-400">اختر الفرع لمتابعة إدارة الأجهزة وإحصائيات الشيفت</p>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 text-xs bg-red-950/60 border border-red-800/60 hover:bg-red-900/60 text-red-200 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>

        <div className="space-y-3">
          {(branches || []).map((b) => (
            <button
              key={b.id}
              onClick={() => onSelectBranch(b.id)}
              className="w-full bg-[#1E1E1E] hover:bg-[#282828] border border-[#B71C1C]/40 hover:border-[#B71C1C] rounded-2xl p-5 flex items-center justify-between transition-all duration-200 group text-right dir-rtl cursor-pointer shadow-lg shadow-black/40"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#B71C1C]/15 border border-[#B71C1C]/30 rounded-xl group-hover:scale-105 transition-transform">
                  <Store className="w-6 h-6 text-[#B71C1C]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-[#B71C1C] transition-colors">
                    {b.name} ({b.id})
                  </h3>
                  <p className="text-xs text-neutral-400">كود الدخول: {b.accessCode}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-neutral-500 group-hover:text-white transition-colors rotate-180" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
