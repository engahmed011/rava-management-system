import React, { useEffect, useState } from 'react';
import { RavaLogo } from './RavaLogo';
import { AppBranding } from '../types';

interface SplashScreenProps {
  branding: AppBranding;
  onFinished: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ branding, onFinished }) => {
  const [fadeOut, setFadeOut] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Progress bar animation
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 5;
      });
    }, 60);

    // Trigger fade out after 2 seconds
    const timer = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => {
        onFinished();
      }, 500); // match animation duration
    }, 2200);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [onFinished]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-slate-900 transition-opacity duration-500 overflow-hidden ${
        fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Central Logo Box */}
      <div className="relative z-10 flex flex-col items-center text-center p-8 max-w-sm w-full animate-fade-in bg-white border-2 border-[#8B0000] rounded-3xl shadow-2xl">
        <div className="mb-6 transform hover:scale-105 transition duration-500">
          <RavaLogo
            customUrl={branding.splashLogoUrl || branding.appIconUrl}
            size="splash"
            glow={false}
          />
        </div>

        {/* App Title */}
        <h1 className="text-4xl font-black tracking-widest uppercase mb-1 text-[#8B0000]">
          {branding.appName || 'RAVA'}
        </h1>

        {/* App Subtitle */}
        <p className="text-xs font-bold text-[#8B0000] tracking-[0.25em] uppercase mb-8">
          {branding.appSubtitle || 'GAMING & ENTERTAINMENT CENTER'}
        </p>

        {/* Loading Bar matching Red Theme */}
        <div className="w-full bg-red-50 rounded-full h-3 p-0.5 border border-[#8B0000]/40 shadow-inner relative overflow-hidden mb-3">
          <div
            className="h-full rounded-full transition-all duration-150 ease-out bg-[#8B0000]"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>

        <div className="flex items-center justify-between w-full text-[10px] text-slate-600 font-mono font-bold tracking-wider">
          <span>INITIALIZING SYSTEM...</span>
          <span className="text-[#8B0000]">{progress}%</span>
        </div>
      </div>

      {/* Bottom Footer Credits */}
      <div className="absolute bottom-6 text-[10px] text-[#8B0000] font-mono tracking-widest uppercase font-bold">
        RAVA ENTERPRISE GAMING ENGINE &bull; v3.0
      </div>
    </div>
  );
};
