import React from 'react';
import { GameDevice, AppCustomTexts } from '../types';
import { DeviceCard } from './DeviceCard';
import { Gamepad2 } from 'lucide-react';

interface DeviceGridProps {
  devices: GameDevice[];
  onTapDevice: (device: GameDevice) => void;
  onDoubleTapDevice: (device: GameDevice) => void;
  appTexts: AppCustomTexts;
}

export const DeviceGrid: React.FC<DeviceGridProps> = ({
  devices,
  onTapDevice,
  onDoubleTapDevice,
  appTexts,
}) => {
  if (devices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-slate-500 bg-white rounded-3xl border-2 border-[#8B0000]/20 my-8 shadow-md">
        <Gamepad2 className="w-16 h-16 text-[#8B0000] mb-4 animate-bounce" />
        <h3 className="text-lg font-bold text-[#8B0000]">لا توجد أجهزة مطابقة للبحث</h3>
        <p className="text-xs text-slate-600 mt-1">تأكد من اسم الجهاز أو أضف جهازاً جديداً من لوحة الأدمن</p>
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
      {devices.map((device) => (
        <DeviceCard
          key={device.id}
          device={device}
          onTap={onTapDevice}
          onDoubleTap={onDoubleTapDevice}
          appTexts={appTexts}
        />
      ))}
    </div>
  );
};
