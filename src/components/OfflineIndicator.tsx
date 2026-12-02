import React from 'react';
import { WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -24, opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 z-[80] px-4 py-2 rounded-2xl clay-card text-[#1F1B18] dark:text-[#F4EEE6] text-xs font-medium flex items-center gap-2 whitespace-nowrap"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 58px)' }}
        >
          <WifiOff size={14} className="text-[#C94B30] dark:text-[#F07A5B] shrink-0" />
          <span>Offline · Cached history available</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
