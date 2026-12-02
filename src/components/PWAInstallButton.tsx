import React, { useState } from 'react';
import { Download, Share, PlusSquare, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { haptics } from '../lib/haptics';
import { isNativeApp } from '../lib/apiConfig';
import { MobileBottomSheet } from './MobileBottomSheet';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isNativeApp()) {
    return null;
  }

  const handleInstallClick = async () => {
    haptics.medium();
    if (isInstallable) {
      const accepted = await install();
      if (accepted) haptics.success();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="min-h-[38px] px-3.5 rounded-2xl clay-btn-primary text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download size={14} />
          <span>Install</span>
        </button>
      ) : (
        <div className="rounded-3xl clay-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl clay-inset flex items-center justify-center shrink-0 text-[#C94B30] dark:text-[#F07A5B]">
              <Smartphone size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">Install JARVIS</p>
              <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
                {isIOS ? 'Add to Home Screen on iOS' : 'Home screen icon, offline & shortcuts'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleInstallClick}
            className="min-h-[44px] px-4 rounded-2xl clay-btn-primary font-semibold text-xs whitespace-nowrap shrink-0"
          >
            Install
          </button>
        </div>
      )}

      <MobileBottomSheet
        isOpen={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="Install JARVIS on iPhone"
        subtitle="Launch full-screen right from your home screen"
        footer={
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setShowIOSGuide(false);
            }}
            className="w-full min-h-[48px] rounded-2xl clay-btn-primary font-semibold text-sm"
          >
            Got it
          </button>
        }
      >
        <div className="space-y-3 py-1">
          <div className="flex items-start gap-3.5 p-3.5 rounded-2xl clay-card">
            <div className="w-9 h-9 rounded-xl clay-inset text-[#C94B30] dark:text-[#F07A5B] flex items-center justify-center shrink-0">
              <Share size={17} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">1. Tap the Share button</p>
              <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-relaxed">
                Look for the Share icon at the bottom of Safari&apos;s toolbar.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-3.5 rounded-2xl clay-card">
            <div className="w-9 h-9 rounded-xl clay-inset text-[#2C6769] dark:text-[#63BEB9] flex items-center justify-center shrink-0">
              <PlusSquare size={17} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">2. Select Add to Home Screen</p>
              <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-relaxed">
                Scroll down the share sheet, tap <strong className="text-[#1F1B18] dark:text-[#F4EEE6]">Add to Home Screen</strong>, then tap <strong className="text-[#1F1B18] dark:text-[#F4EEE6]">Add</strong>.
              </p>
            </div>
          </div>
        </div>
      </MobileBottomSheet>
    </>
  );
};
