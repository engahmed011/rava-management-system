import React from 'react';

interface RavaLogoProps {
  customUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'splash';
  className?: string;
  glow?: boolean;
}

export const RavaLogo: React.FC<RavaLogoProps> = ({
  customUrl,
  size = 'md',
  className = '',
  glow = true,
}) => {
  const sizeMap = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-base',
    xl: 'w-24 h-24 text-xl',
    splash: 'w-36 h-36 text-3xl',
  };

  const selectedSize = sizeMap[size] || sizeMap.md;

  if (customUrl) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-2xl overflow-hidden border border-red-800/40 bg-black/60 shadow-xl ${selectedSize} ${className}`}
      >
        {glow && (
          <div className="absolute inset-0 bg-red-600/20 blur-md pointer-events-none rounded-2xl" />
        )}
        <img
          src={customUrl}
          alt="RAVA Logo"
          className="w-full h-full object-contain p-1 z-10"
        />
      </div>
    );
  }

  // High-End Precision SVG / Vector RAVA Emblem (Metallic Silver + Deep Crimson Red)
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl ${selectedSize} ${className}`}
    >
      {/* Glow aura */}
      {glow && (
        <div className="absolute -inset-1 bg-gradient-to-r from-red-800 via-rose-600 to-red-900 rounded-3xl blur-md opacity-60 animate-pulse pointer-events-none" />
      )}

      {/* Outer emblem shield container */}
      <div className="relative w-full h-full bg-gradient-to-b from-[#1a0808] via-[#0d0404] to-[#150505] border-2 border-red-800/60 rounded-2xl flex items-center justify-center shadow-2xl overflow-hidden group">
        {/* Subtle metallic diagonal sheen */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-slate-400/10 to-transparent pointer-events-none" />

        {/* Vector SVG Emblem */}
        <svg
          viewBox="0 0 200 200"
          className="w-4/5 h-4/5 z-10 drop-shadow-[0_4px_12px_rgba(183,28,28,0.8)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="ravaRed" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D32F2F" />
              <stop offset="50%" stopColor="#8B0000" />
              <stop offset="100%" stopColor="#4A0000" />
            </linearGradient>
            <linearGradient id="silverMetal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="darkGloss" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#B71C1C" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#0D0D0D" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Hexagon / Diamond Shield Backdrop */}
          <path
            d="M100 15 L175 55 L175 145 L100 185 L25 145 L25 55 Z"
            fill="url(#darkGloss)"
            stroke="url(#silverMetal)"
            strokeWidth="4"
          />

          {/* Inner Sharp V Emblem / Wings */}
          <path
            d="M50 70 L100 135 L150 70 L125 70 L100 105 L75 70 Z"
            fill="url(#ravaRed)"
            stroke="#FF5252"
            strokeWidth="1.5"
          />

          {/* Controller / Crown Apex Accent */}
          <path
            d="M70 45 L100 30 L130 45 L115 50 L100 40 L85 50 Z"
            fill="url(#silverMetal)"
          />

          {/* Central RAVA Text emblem */}
          <text
            x="100"
            y="160"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="26"
            fontWeight="900"
            letterSpacing="4"
            fontFamily="sans-serif"
            style={{ textShadow: '0px 2px 8px rgba(0,0,0,0.9)' }}
          >
            RAVA
          </text>
        </svg>
      </div>
    </div>
  );
};
