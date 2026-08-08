import React, { useState, useEffect } from 'react';
import {
  Search,
  Volume2,
  VolumeX,
  Settings,
  PlusCircle,
  LogOut,
  ShieldCheck,
  Building2,
  BarChart3,
  FileText,
  Menu,
  X,
  FileSpreadsheet,
  Users,
  Palette,
  Send,
  UserCheck,
  Bell,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { UserRole, AppCustomTexts, BranchInfo, AppBranding } from '../types';
import { RavaLogo } from './RavaLogo';
import { VersionService } from '../services/VersionService';

interface HeaderProps {
  branchName: string;
  role: UserRole;
  searchQuery: string;
  branches?: BranchInfo[];
  activeBranchId?: string;
  branding?: AppBranding;
  onSelectBranch?: (branchId: string) => void;
  onSearchChange: (q: string) => void;
  onOpenDashboard: () => void;
  onOpenAdminSettings: (tab?: string) => void;
  onOpenAppTextsModal: () => void;
  onOpenAddGame: () => void;
  onLogout: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  appTexts: AppCustomTexts;
}

export const Header: React.FC<HeaderProps> = ({
  branchName,
  role,
  searchQuery,
  branches = [],
  activeBranchId,
  branding,
  onSelectBranch,
  onSearchChange,
  onOpenDashboard,
  onOpenAdminSettings,
  onOpenAppTextsModal,
  onOpenAddGame,
  onLogout,
  soundMuted,
  onToggleSound,
  appTexts,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close drawer on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  const handleNavClick = (action: () => void) => {
    action();
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <header className="bg-white border-b-2 border-[#8B0000] sticky top-0 z-30 px-3 sm:px-4 py-2.5 sm:py-3 shadow-md text-slate-900" dir="rtl">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2.5 md:gap-3">
          {/* Top Row: Mobile Hamburger Header & Desktop Branding */}
          <div className="flex items-center justify-between w-full md:w-auto gap-3">
            {/* Left/Right Branding & Hamburger Toggle */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Mobile Hamburger Button */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="md:hidden min-h-[48px] min-w-[48px] p-2.5 rounded-2xl bg-red-50 hover:bg-red-100 border-2 border-[#8B0000]/40 text-[#8B0000] flex items-center justify-center transition cursor-pointer shadow-sm active:scale-95"
                aria-label="القائمة الرئيسية"
                title="القائمة الرئيسية"
              >
                <Menu className="w-6 h-6 stroke-[2.5]" />
              </button>

              <RavaLogo customUrl={branding?.appIconUrl} size="md" glow={false} />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-black tracking-wider text-[#8B0000]">
                    {branding?.appName || appTexts.appName || 'RAVA'}
                  </h1>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-[#8B0000] border border-[#8B0000]/30">
                    {VersionService.getVersion()}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {role === 'admin' ? (
                    onSelectBranch ? (
                      <div className="relative inline-block">
                        <select
                          value={activeBranchId || ''}
                          onChange={(e) => e.target.value && onSelectBranch(e.target.value)}
                          disabled={(branches || []).length <= 1}
                          className="text-xs text-[#8B0000] font-black bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border-2 border-[#8B0000]/40 focus:outline-none focus:border-[#8B0000] cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed shadow-sm transition relative z-10"
                          aria-label="اختر الفرع النشط"
                        >
                          {(branches || []).length === 0 ? (
                            <option value="" disabled>
                              لا توجد فروع متاحة
                            </option>
                          ) : (
                            (branches || []).map((b) => (
                              <option
                                key={b.id}
                                value={b.id}
                                className={b.id === activeBranchId ? 'font-bold bg-red-100 text-[#8B0000]' : 'text-slate-900'}
                              >
                                {b.name} {b.id === activeBranchId ? ' (الفرع النشط ★)' : ''}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-[#8B0000] font-bold bg-red-50 px-2.5 py-0.5 rounded-lg border border-[#8B0000]/30">
                        <Building2 className="w-3.5 h-3.5 text-[#8B0000]" />
                        {branches.length === 0 ? 'لا توجد فروع متاحة' : branchName}
                      </span>
                    )
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-[#8B0000] font-bold bg-red-50 px-2.5 py-0.5 rounded-lg border border-[#8B0000]/30">
                      <Building2 className="w-3.5 h-3.5 text-[#8B0000]" />
                      {branchName}
                    </span>
                  )}

                  {role === 'admin' ? (
                    <span className="flex items-center gap-1 text-[11px] text-[#8B0000] font-bold bg-red-100 px-2 py-0.5 rounded-lg border border-[#8B0000]/20">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#8B0000]" />
                      Super Admin
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#8B0000] font-bold bg-red-100 px-2 py-0.5 rounded-lg border border-[#8B0000]/20">
                      Captain
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Actions Right Side */}
            <div className="flex items-center gap-1.5 md:hidden">
              <button
                type="button"
                onClick={onToggleSound}
                className={`min-h-[44px] min-w-[44px] p-2 rounded-xl border transition cursor-pointer flex items-center justify-center ${
                  soundMuted
                    ? 'bg-red-100 border-[#8B0000] text-[#8B0000]'
                    : 'bg-white border-[#8B0000]/40 text-[#8B0000] hover:bg-red-50'
                }`}
                title="تنبيهات الصوت"
              >
                {soundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[44px] min-w-[44px] p-2 rounded-xl bg-[#8B0000] border border-[#8B0000] text-white hover:bg-[#6B0000] cursor-pointer flex items-center justify-center"
                title="تسجيل الخروج"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="w-full md:w-72 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="بحث عن جهاز..."
              className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-xl py-2.5 pr-9 pl-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-inner font-bold"
            />
            <Search className="w-4 h-4 text-[#8B0000] absolute right-3 top-3" />
          </div>

          {/* Desktop Navigation & Admin Tools */}
          <div className="hidden md:flex items-center gap-2">
            {/* Sound Toggle */}
            <button
              type="button"
              onClick={onToggleSound}
              className={`p-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                soundMuted
                  ? 'bg-red-100 border-[#8B0000] text-[#8B0000]'
                  : 'bg-white border-[#8B0000]/30 text-[#8B0000] hover:bg-red-50'
              }`}
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{soundMuted ? 'مكتوم' : 'صوت مفعل'}</span>
            </button>

            {/* Admin Tools */}
            {role === 'admin' && (
              <>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#8B0000] text-[#8B0000] hover:bg-red-50 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <BarChart3 className="w-4 h-4 text-[#8B0000]" />
                  <span>اللوحة والتقارير</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAdminSettings()}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#8B0000] text-[#8B0000] hover:bg-red-50 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Settings className="w-4 h-4 text-[#8B0000]" />
                  <span>إعدادات الفروع والهوية</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAppTextsModal}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#8B0000] text-[#8B0000] hover:bg-red-50 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <FileText className="w-4 h-4 text-[#8B0000]" />
                  <span>تعديل النصوص</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAddGame}
                  className="px-3.5 py-2 rounded-xl bg-[#8B0000] hover:bg-[#6B0000] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>إضافة جهاز</span>
                </button>
              </>
            )}

            {/* Logout */}
            <button
              type="button"
              onClick={onLogout}
              className="p-2.5 rounded-xl bg-red-50 border border-[#8B0000]/30 text-[#8B0000] hover:bg-[#8B0000] hover:text-white transition cursor-pointer"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" dir="rtl">
          {/* Backdrop Blur Overlay */}
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-fade-in"
          />

          {/* Slide Drawer Content */}
          <div className="fixed top-0 right-0 h-full w-[88%] max-w-xs bg-white text-slate-900 z-50 shadow-2xl flex flex-col border-l-4 border-[#8B0000] animate-slide-in">
            {/* Drawer Header */}
            <div className="p-4 bg-gradient-to-l from-red-50 to-white border-b-2 border-[#8B0000]/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <RavaLogo customUrl={branding?.appIconUrl} size="sm" glow={false} />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-[#8B0000]">
                      {branding?.appName || appTexts.appName || 'RAVA'}
                    </h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-[#8B0000] border border-[#8B0000]/30">
                      {VersionService.getVersion()}
                    </span>
                  </div>
                  <span className="text-xs text-slate-600 font-bold">
                    {role === 'admin' ? 'Super Admin Mode' : 'Captain Mode'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="min-h-[48px] min-w-[48px] p-2.5 rounded-2xl bg-red-100 hover:bg-red-200 text-[#8B0000] flex items-center justify-center transition cursor-pointer"
                title="إغلاق القائمة"
              >
                <X className="w-6 h-6 stroke-[2.5]" />
              </button>
            </div>

            {/* Branch Selection Card inside Drawer */}
            <div className="p-4 bg-red-50/50 border-b border-slate-200">
              <label className="text-xs font-black text-[#8B0000] block mb-1.5">
                الفرع النشط حالياً:
              </label>
              {role === 'admin' && onSelectBranch ? (
                <select
                  value={activeBranchId || ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      onSelectBranch(e.target.value);
                      setIsMobileMenuOpen(false);
                    }
                  }}
                  className="w-full text-xs text-[#8B0000] font-black bg-white px-3 py-2.5 rounded-xl border-2 border-[#8B0000]/40 focus:outline-none focus:border-[#8B0000] cursor-pointer shadow-sm min-h-[44px]"
                >
                  {(branches || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.id === activeBranchId ? ' (الفرع النشط ★)' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#8B0000] font-bold bg-white px-3 py-2.5 rounded-xl border border-[#8B0000]/30">
                  <Building2 className="w-4 h-4 text-[#8B0000]" />
                  <span>{branchName}</span>
                </div>
              )}
            </div>

            {/* Scrollable Navigation List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <div className="text-[11px] font-black text-slate-600 uppercase tracking-wider px-2 mb-1">
                قائمة النافيجيشن الرئيسية
              </div>

              {/* 1. لوحة التحكم والتحليلات */}
              <button
                type="button"
                onClick={() => handleNavClick(onOpenDashboard)}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
              >
                <div className="w-8 h-8 rounded-xl bg-red-100 text-[#8B0000] flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <span>لوحة التحكم والتحليلات</span>
              </button>

              {role === 'admin' && (
                <>
                  {/* 2. التقارير والشيفتات */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(() => onOpenAdminSettings('reports'))}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <span>التقارير وسجل الشيفتات</span>
                  </button>

                  {/* 3. تقارير الكباتن */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(() => onOpenAdminSettings('captains'))}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <span>تقارير وحسابات الكباتن</span>
                  </button>

                  {/* 4. إعدادات الفروع */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(() => onOpenAdminSettings('branches'))}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span>إعدادات الفروع والأجهزة</span>
                  </button>

                  {/* 5. المستخدمون والمسؤولين */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(() => onOpenAdminSettings('admins'))}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <span>المستخدمون والمشرفون</span>
                  </button>

                  {/* 6. تحرير النصوص والرسائل */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(onOpenAppTextsModal)}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span>تعديل النصوص والرسائل</span>
                  </button>

                  {/* 7. الهوية والتليجرام */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(() => onOpenAdminSettings('branding'))}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-50 hover:bg-red-50 text-slate-800 hover:text-[#8B0000] font-bold text-sm flex items-center gap-3 transition border border-slate-200 hover:border-[#8B0000]/40 text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-800 flex items-center justify-center shrink-0">
                      <Palette className="w-4 h-4" />
                    </div>
                    <span>إعدادات الهوية والتليجرام</span>
                  </button>

                  {/* 8. إضافة جهاز جديد */}
                  <button
                    type="button"
                    onClick={() => handleNavClick(onOpenAddGame)}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#8B0000] hover:bg-[#6B0000] text-white font-black text-sm flex items-center gap-3 transition shadow-md text-right active:scale-98"
                  >
                    <div className="w-8 h-8 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                      <PlusCircle className="w-5 h-5" />
                    </div>
                    <span>إضافة جهاز جديد</span>
                  </button>
                </>
              )}

              <hr className="my-3 border-slate-200" />

              {/* Sound Alert Toggle inside Drawer */}
              <button
                type="button"
                onClick={onToggleSound}
                className={`w-full min-h-[48px] px-4 py-3 rounded-2xl border font-bold text-sm flex items-center justify-between transition cursor-pointer ${
                  soundMuted
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  {soundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  <span>تنبيهات الصوت:</span>
                </div>
                <span className="font-black px-2.5 py-1 rounded-lg bg-white shadow-xs text-xs">
                  {soundMuted ? 'مكتوم 🔇' : 'مفعل 🔊'}
                </span>
              </button>
            </div>

            {/* Drawer Footer with Logout Button */}
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => handleNavClick(onLogout)}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-red-100 hover:bg-[#8B0000] text-[#8B0000] hover:text-white border border-[#8B0000]/30 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-sm active:scale-98"
              >
                <LogOut className="w-5 h-5" />
                <span>تسجيل الخروج من الحساب</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

