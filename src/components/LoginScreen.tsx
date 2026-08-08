import React, { useState } from 'react';
import { ShieldCheck, Lock, Building2, ChevronRight, KeyRound, UserCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { SUPER_ADMIN_CREDENTIALS } from '../lib/constants';
import { BranchInfo, AppCustomTexts, CaptainUser, AppBranding } from '../types';
import { RavaStore } from '../lib/store';
import { LogService } from '../services/LogService';
import { RavaLogo } from './RavaLogo';
import { VersionService } from '../services/VersionService';

interface LoginScreenProps {
  branches: BranchInfo[];
  appTexts: AppCustomTexts;
  branding?: AppBranding;
  onAdminLogin: () => void;
  onCaptainLogin: (branch: BranchInfo, captain: CaptainUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  branches = [],
  appTexts,
  branding,
  onAdminLogin,
  onCaptainLogin,
}) => {
  const [activeTab, setActiveTab] = useState<'captain' | 'admin'>('captain');
  const [captainStep, setCaptainStep] = useState<1 | 2>(1);

  // Captain login state
  const [captainUser, setCaptainUser] = useState('');
  const [captainPass, setCaptainPass] = useState('');
  const [authenticatedCaptain, setAuthenticatedCaptain] = useState<CaptainUser | null>(null);
  const [accessCode, setAccessCode] = useState('');

  // Admin login state
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');

  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Validate Captain Credentials
  const handleCaptainStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const u = captainUser.trim();
    const p = captainPass.trim();

    if (!u || !p) {
      const err = 'الرجاء إدخال اسم المستخدم وكلمة المرور للكابتن';
      setErrorMsg(err);
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: '',
        userId: '',
        userName: u || 'Guest',
        role: 'captain',
        details: `Login Validation Error: Missing ${!u ? 'username' : 'password'}.`,
        notes: `خطأ تسجيل الدخول: الحقل المطلوب مفقود (${!u ? 'اسم المستخدم' : 'كلمة المرور'}).`,
      });
      return;
    }

    let captains = RavaStore.getCaptains();
    let matched = captains.find(
      (c) => c.username.toLowerCase() === u.toLowerCase() && c.password === p && c.active
    );

    if (!matched) {
      // Try async fetch from Firestore in case real-time cache hasn't loaded yet
      captains = await RavaStore.getCaptainsAsync();
      matched = captains.find(
        (c) => c.username.toLowerCase() === u.toLowerCase() && c.password === p && c.active
      );
    }

    if (matched) {
      setAuthenticatedCaptain(matched);
      setCaptainStep(2);
      setErrorMsg('');
    } else {
      const err = 'اسم المستخدم أو كلمة المرور غير صحيحة للكابتن!';
      setErrorMsg(err);
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: '',
        userId: '',
        userName: u,
        role: 'captain',
        details: `Login Validation Error: Invalid credentials provided for captain "${u}".`,
        notes: `خطأ تسجيل الدخول: اسم المستخدم أو كلمة المرور غير صحيحة للكابتن (${u}).`,
      });
    }
  };

  // Step 2: Validate Branch Access Code or Selection
  const handleCaptainStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const code = accessCode.trim();
    if (!code) {
      const err = 'الرجاء إدخال كود الفرع أو اختياره من القائمة المتاحة';
      setErrorMsg(err);
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: '',
        userId: authenticatedCaptain?.id || '',
        userName: authenticatedCaptain?.username || 'Captain',
        role: 'captain',
        details: 'Login Validation Error: Branch access code missing.',
        notes: 'خطأ تسجيل الدخول: كود الفرع مفقود.',
      });
      return;
    }

    const matchedBranch = (branches || []).find((b) => b.accessCode === code);
    if (!matchedBranch) {
      const err = 'كود الفرع غير صحيح! تأكد من الكود المعتمد للفرع';
      setErrorMsg(err);
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: '',
        userId: authenticatedCaptain?.id || '',
        userName: authenticatedCaptain?.username || 'Captain',
        role: 'captain',
        details: `Login Validation Error: Invalid branch access code "${code}".`,
        notes: `خطأ تسجيل الدخول: كود الفرع (${code}) غير صحيح.`,
      });
      return;
    }

    // Check if captain is allowed for this branch
    if (authenticatedCaptain) {
      const allowed =
        authenticatedCaptain.allowedBranches.includes('ALL') ||
        authenticatedCaptain.allowedBranches.includes(matchedBranch.id);

      if (!allowed) {
        const err = `غير مسموح لكابتن "${authenticatedCaptain.fullName}" بالوصول إلى فرع ${matchedBranch.name}`;
        setErrorMsg(err);
        LogService.createLog({
          action: 'USER_VALIDATION_ERROR',
          branchId: matchedBranch.id,
          branchName: matchedBranch.name,
          userId: authenticatedCaptain.id,
          userName: authenticatedCaptain.username,
          role: 'captain',
          details: `Login Validation Error: Captain "${authenticatedCaptain.username}" not authorized for branch "${matchedBranch.name}".`,
          notes: `خطأ تسجيل الدخول: الكابتن (${authenticatedCaptain.username}) غير مسموح له بالوصول للفرع (${matchedBranch.name}).`,
        });
        return;
      }

      onCaptainLogin(matchedBranch, authenticatedCaptain);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const u = adminUser.trim().toLowerCase();
    const p = adminPass.trim();

    if (!u || !p) {
      const err = 'الرجاء إدخال اسم المستخدم وكلمة المرور للأدمن';
      setErrorMsg(err);
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: '',
        userId: '',
        userName: u || 'Guest Admin',
        role: 'admin',
        details: `Login Validation Error: Missing ${!u ? 'username' : 'password'} for Admin login.`,
        notes: `خطأ تسجيل الدخول: الحقل المطلوب مفقود عند دخول الأدمن (${!u ? 'اسم المستخدم' : 'كلمة المرور'}).`,
      });
      return;
    }

    // Check master admin credentials
    if (u === SUPER_ADMIN_CREDENTIALS.username.toLowerCase() && p === SUPER_ADMIN_CREDENTIALS.password) {
      onAdminLogin();
      return;
    }

    // Check additional created admins
    let admins = RavaStore.getAdmins();
    let matched = admins.find((a) => a.username.toLowerCase() === u && a.password === p);

    if (!matched) {
      // Try async fetch from Firestore in case real-time cache hasn't loaded yet
      admins = await RavaStore.getAdminsAsync();
      matched = admins.find((a) => a.username.toLowerCase() === u && a.password === p);
    }

    if (matched) {
      onAdminLogin();
    } else {
      const err = 'اسم المستخدم أو كلمة المرور غير صحيحة للأدمن!';
      setErrorMsg(err);
      LogService.createLog({
        action: 'USER_VALIDATION_ERROR',
        branchId: '',
        userId: '',
        userName: u,
        role: 'admin',
        details: `Login Validation Error: Invalid admin credentials for username "${u}".`,
        notes: `خطأ تسجيل الدخول: بيانات اعتماء الأدمن (${u}) غير صحيحة.`,
      });
    }
  };

  // Calculate allowed branches for current captain
  const allowedBranchList = (branches || []).filter((b) => {
    if (!authenticatedCaptain) return false;
    return (
      authenticatedCaptain.allowedBranches.includes('ALL') ||
      authenticatedCaptain.allowedBranches.includes(b.id)
    );
  });

  return (
    <div
      className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans"
      dir="rtl"
    >
      {/* Main Container Card */}
      <div className="w-full max-w-md bg-white border-2 border-[#8B0000] rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="mb-3 transform hover:scale-105 transition duration-300">
            <RavaLogo
              customUrl={branding?.loginLogoUrl || branding?.appIconUrl}
              size="lg"
              glow={false}
            />
          </div>
          <h1 className="text-3xl font-black tracking-widest text-[#8B0000]">
            {branding?.appName || appTexts.appName || 'RAVA'}
          </h1>
          <p className="text-xs text-[#8B0000] font-bold tracking-[0.2em] mt-1 uppercase">
            {branding?.appSubtitle || appTexts.appSubtitle || 'GAMING & ENTERTAINMENT CENTER'}
          </p>
        </div>

        {/* Tab Selector */}
        <div className="grid grid-cols-2 gap-1 bg-red-50 p-1.5 rounded-2xl mb-6 border border-[#8B0000]/30">
          <button
            type="button"
            onClick={() => {
              setActiveTab('captain');
              setCaptainStep(1);
              setErrorMsg('');
            }}
            className={`py-2.5 px-4 rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'captain'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'text-[#8B0000] hover:bg-red-100'
            }`}
          >
            <Building2 className="w-4 h-4" />
            دخول الكابتن
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setErrorMsg('');
            }}
            className={`py-2.5 px-4 rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-[#8B0000] text-white shadow-md'
                : 'text-[#8B0000] hover:bg-red-100'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Super Admin
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-red-100 border border-[#8B0000] text-[#8B0000] text-xs font-bold text-center animate-shake shadow-sm">
            {errorMsg}
          </div>
        )}

        {/* Tab 1: Captain Flow */}
        {activeTab === 'captain' && (
          <>
            {captainStep === 1 ? (
              /* Step 1: Captain Username & Password */
              <form onSubmit={handleCaptainStep1} className="space-y-4">
                <div className="bg-red-50 border border-[#8B0000]/30 p-2.5 rounded-2xl text-xs text-[#8B0000] text-center mb-2 font-bold">
                  الخطوة 1 من 2: أدخل بيانات حساب الكابتن
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    اسم مستخدم الكابتن (Captain Username)
                  </label>
                  <input
                    type="text"
                    value={captainUser}
                    onChange={(e) => setCaptainUser(e.target.value)}
                    placeholder="مثال: captain"
                    className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-inner font-bold"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    كلمة المرور (Captain Password)
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={captainPass}
                      onChange={(e) => setCaptainPass(e.target.value)}
                      placeholder="••••••"
                      className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-inner font-bold"
                    />
                    <Lock className="w-4 h-4 text-[#8B0000] absolute left-3 top-3.5" />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-4 bg-[#8B0000] hover:bg-[#6B0000] text-white font-black rounded-2xl shadow-md flex items-center justify-center gap-2 text-sm transition cursor-pointer border border-[#8B0000]"
                >
                  <span>متابعة للفرع المطلوب</span>
                  <ChevronRight className="w-4 h-4 rotate-180" />
                </button>
              </form>
            ) : (
              /* Step 2: Branch Selection / Access Code */
              <div className="space-y-4 animate-fade-in">
                <div className="bg-red-50 border border-[#8B0000]/30 p-3 rounded-2xl flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#8B0000] font-bold">
                    <UserCheck className="w-4 h-4" />
                    <span>الكابتن: {authenticatedCaptain?.fullName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCaptainStep(1);
                      setErrorMsg('');
                    }}
                    className="text-xs text-[#8B0000] underline font-bold cursor-pointer flex items-center gap-1"
                  >
                    <span>تغيير الحساب</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {/* Direct Selection of Allowed Branches */}
                {allowedBranchList.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-xs font-extrabold text-[#8B0000]">
                      اختر الفرع المراد البدء به مباشرة:
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {allowedBranchList.map((branch) => (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => {
                            if (authenticatedCaptain) {
                              onCaptainLogin(branch, authenticatedCaptain);
                            }
                          }}
                          className="w-full p-3 bg-red-50 hover:bg-red-100 border border-[#8B0000]/30 rounded-2xl flex items-center justify-between transition cursor-pointer group shadow-sm"
                        >
                          <div className="flex items-center gap-2.5">
                            <Building2 className="w-4 h-4 text-[#8B0000]" />
                            <span className="text-xs font-black text-[#8B0000]">{branch.name}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] font-bold text-[#8B0000]">
                            <span>دخول الشيفت</span>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#8B0000]" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Access Code Input */}
                <form onSubmit={handleCaptainStep2} className="pt-2 border-t border-slate-200 space-y-3">
                  <label className="block text-xs font-bold text-slate-700">
                    أو ادخل كود الفرع يدويًا (Branch Access Code)
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      placeholder={appTexts.codePlaceholder || 'أدخل كود الفرع (مثال: 1010)'}
                      className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-3 px-4 text-center text-xl tracking-widest text-[#8B0000] placeholder-slate-400 focus:outline-none transition shadow-inner font-mono font-bold"
                    />
                    <KeyRound className="w-5 h-5 text-[#8B0000] absolute left-3 top-3.5" />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-white hover:bg-red-50 text-[#8B0000] font-black rounded-2xl border-2 border-[#8B0000] flex items-center justify-center gap-2 text-xs transition cursor-pointer"
                  >
                    <span>تأكيد بالكود</span>
                    <ChevronRight className="w-4 h-4 rotate-180" />
                  </button>
                </form>
              </div>
            )}
          </>
        )}

        {/* Tab 2: Admin Login */}
        {activeTab === 'admin' && (
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                اسم مستخدم الأدمن (Admin Username)
              </label>
              <input
                type="text"
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
                placeholder="ahmed"
                className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-inner font-bold"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                كلمة المرور (Admin Password)
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="••••••"
                  className="w-full bg-slate-50 border border-[#8B0000]/30 focus:border-[#8B0000] rounded-2xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-inner font-bold"
                />
                <Lock className="w-4 h-4 text-[#8B0000] absolute left-3 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-4 bg-[#8B0000] hover:bg-[#6B0000] text-white font-black rounded-2xl shadow-md flex items-center justify-center gap-2 text-sm transition cursor-pointer border border-[#8B0000]"
            >
              <span>تسجيل دخول الأدمن</span>
              <ShieldCheck className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="mt-6 text-center border-t border-slate-200 pt-4">
          <p className="text-[11px] text-[#8B0000] font-bold tracking-wider">
            RAVA Gaming Management System {VersionService.getVersion()} &bull; Secure Enterprise
          </p>
        </div>
      </div>
    </div>
  );
};
