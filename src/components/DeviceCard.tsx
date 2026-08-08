import React from 'react';
import { Play, Pause, Wrench, ShieldAlert, Timer, Hash, Sparkles, Zap } from 'lucide-react';
import { GameDevice, AppCustomTexts } from '../types';
import { GAME_IMAGES } from '../lib/constants';

interface DeviceCardProps {
  device: GameDevice;
  onTap: (device: GameDevice) => void;
  onDoubleTap: (device: GameDevice) => void;
  appTexts: AppCustomTexts;
}

export const DeviceCard: React.FC<DeviceCardProps> = ({
  device,
  onTap,
  onDoubleTap,
  appTexts,
}) => {
  const isQuickGame =
    device.deviceType === 'quick_game' ||
    device.category === 'Quick Game' ||
    device.category === 'Car' ||
    device.category === 'Motor' ||
    device.id.toLowerCase().includes('car') ||
    device.id.toLowerCase().includes('motor');

  // Format seconds to MM:SS
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isWarningTime = !isQuickGame && device.active && !device.isPaused && device.time <= 60 && device.time > 0;
  const isFinishedTime = !isQuickGame && device.active && device.time <= 0;

  // Determine card image URL
  const bgImage = device.imageUrl || GAME_IMAGES[device.category] || GAME_IMAGES.General;

  // Determine Status color scheme & borders
  let borderStyle = 'border-2 border-[#8B0000]/20 hover:border-[#8B0000] shadow-md hover:shadow-xl';
  let cardBg = 'bg-white';
  let statusBadge = (
    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
      {isQuickGame ? 'جيم سريع' : 'جاهز / IDLE'}
    </span>
  );

  if (device.isStaffMode) {
    borderStyle = 'border-2 border-amber-500 shadow-lg';
    cardBg = 'bg-amber-50/30';
    statusBadge = (
      <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-white border border-amber-600">
        <Wrench className="w-3 h-3" />
        استاف / Staff
      </span>
    );
  } else if (!isQuickGame && device.active) {
    if (device.isPaused) {
      borderStyle = 'border-2 border-amber-500 shadow-lg';
      cardBg = 'bg-amber-50/20';
      statusBadge = (
        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-white border border-amber-600">
          <Pause className="w-3 h-3" />
          مؤقت / Paused
        </span>
      );
    } else if (isWarningTime || isFinishedTime) {
      borderStyle = 'border-2 border-red-600 shadow-xl animate-pulse';
      cardBg = 'bg-red-50';
      statusBadge = (
        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-red-600 text-white border border-red-700 shadow-md animate-bounce">
          <ShieldAlert className="w-3 h-3" />
          ينتهي الآن
        </span>
      );
    } else {
      borderStyle = 'border-2 border-[#8B0000] shadow-lg';
      cardBg = 'bg-red-50/30';
      statusBadge = (
        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#8B0000] text-white border border-red-900">
          <Play className="w-3 h-3 fill-current" />
          جاري اللعب
        </span>
      );
    }
  }

  return (
    <div
      onClick={() => onTap(device)}
      onContextMenu={(e) => {
        e.preventDefault();
        onDoubleTap(device);
      }}
      className={`group relative rounded-3xl ${borderStyle} ${cardBg} overflow-hidden transition-all duration-300 transform hover:-translate-y-1.5 cursor-pointer select-none flex flex-col justify-between`}
    >
      {/* Background Hero Game Image */}
      <div className="relative w-full aspect-[16/9] overflow-hidden border-b border-[#8B0000]/10 bg-slate-900">
        <img
          src={bgImage}
          alt={device.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {/* Dark subtle gradient overlay to keep top badges and bottom options button crystal clear without white blur */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/25 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1">
          <span className="text-[10px] font-black tracking-wider uppercase px-2.5 py-0.5 rounded-xl bg-white/95 text-[#8B0000] border border-[#8B0000]/30 shadow-md">
            {isQuickGame ? 'Quick Game' : 'Timer'}
          </span>
          {statusBadge}
        </div>

        {/* Options Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDoubleTap(device);
          }}
          className="absolute bottom-2 left-2.5 px-2.5 py-1 rounded-xl bg-white hover:bg-[#8B0000] text-[11px] text-[#8B0000] hover:text-white border border-[#8B0000]/30 transition flex items-center gap-1 shadow-md font-bold"
          title="خيارات الجهاز التفصيلية"
        >
          <Sparkles className="w-3 h-3" />
          خيارات
        </button>
      </div>

      {/* Main Body Info */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        {/* Game Name */}
        <div>
          <h3 className="text-base font-black text-[#8B0000] transition line-clamp-1 tracking-wide">
            {device.name || device.id}
          </h3>
          <p className="text-[11px] text-slate-600 font-bold mt-0.5">
            {isQuickGame ? 'جيم سريع (+1 لكل نقرة)' : `تايمر ${device.initialMinutes} دقيقة`}
          </p>
        </div>

        {/* Timer or Quick Game Display */}
        {!isQuickGame ? (
          <div className="bg-red-50/80 rounded-2xl p-3 border border-[#8B0000]/20 flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-2">
              <Timer
                className={`w-5 h-5 ${
                  device.active ? (device.isPaused ? 'text-amber-600' : 'text-[#8B0000]') : 'text-slate-400'
                }`}
              />
              <span className="text-2xl font-black tracking-widest text-[#8B0000] font-mono">
                {formatTime(device.time)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block font-bold">المتبقي</span>
              <span className="text-xs font-black text-[#8B0000]">
                {device.active ? (device.isPaused ? 'مؤقت' : 'نشط') : 'خامل'}
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50/90 rounded-2xl p-3 border border-amber-300 flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-1.5 text-amber-900">
              <Zap className="w-4 h-4 fill-amber-500 text-amber-600" />
              <span className="text-xs font-black">نمط الجيم السريع</span>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-xl bg-[#8B0000] text-white font-black shadow-sm">
              نقرة = +1 جيم
            </span>
          </div>
        )}

        {/* Bottom Bar: Counter & Quick Tap Label */}
        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
          <div className="flex items-center gap-1.5 bg-red-100/80 px-2.5 py-1 rounded-xl border border-[#8B0000]/20">
            <Hash className="w-3.5 h-3.5 text-[#8B0000]" />
            <span className="text-xs text-slate-600 font-bold">الأجيام:</span>
            <span className="text-sm font-black text-[#8B0000] font-mono">{device.count}</span>
          </div>

          <span className="text-[11px] font-black text-[#8B0000] group-hover:underline transition flex items-center gap-1">
            {isQuickGame ? (
              <span>+1 تسجيل جيم</span>
            ) : !device.active ? (
              appTexts.startGameLabel || 'بدء اللعب'
            ) : device.isPaused ? (
              appTexts.resumeGameLabel || 'استئناف'
            ) : (
              appTexts.pauseGameLabel || 'مؤقت'
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
