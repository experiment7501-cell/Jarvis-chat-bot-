import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Timer, X } from 'lucide-react';
import type { ActiveTimerItem } from '../types';
import { haptics } from '../lib/haptics';
import { playTimerAlarmChime } from '../lib/soundEffects';
import { EASE_OUT_EXPO } from '../lib/motion';

function formatRemainingCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface ActiveTimersBarProps {
  timers: ActiveTimerItem[];
  onMarkCompleted: (ids: string[]) => void;
  onDismiss: (id: string) => void;
}

/**
 * Isolated countdown bar so 1-second timer ticks ONLY re-render this small bar
 * instead of re-rendering the entire App / ChatWorkspace / VoiceHub tree.
 */
export const ActiveTimersBar: React.FC<ActiveTimersBarProps> = React.memo(
  ({ timers, onMarkCompleted, onDismiss }) => {
    const [nowTick, setNowTick] = useState(() => Date.now());

    useEffect(() => {
      if (timers.length === 0) return;
      const interval = window.setInterval(() => {
        const now = Date.now();
        setNowTick(now);
        const newlyDone = timers
          .filter((t) => !t.completed && t.endsAt <= now)
          .map((t) => t.id);
        if (newlyDone.length > 0) {
          haptics.success();
          playTimerAlarmChime();
          onMarkCompleted(newlyDone);
        }
      }, 1000);
      return () => window.clearInterval(interval);
    }, [timers, onMarkCompleted]);

    return (
      <AnimatePresence initial={false}>
        {timers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="shrink-0 overflow-hidden bg-[#F6F2EA] dark:bg-[#191512] border-b border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.09]"
          >
            <div className="px-3 sm:px-6 py-2">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-2">
                {timers.map((t) => {
                  const remaining = t.endsAt - nowTick;
                  return (
                    <div
                      key={t.id}
                      className={`rounded-2xl px-3 py-1.5 flex items-center gap-2 text-xs font-medium ${
                        t.completed
                          ? 'clay-btn-primary text-white'
                          : 'clay-card text-[#1F1B18] dark:text-[#F4EEE6]'
                      }`}
                    >
                      <Timer size={13} />
                      <span className="truncate max-w-[140px]">{t.label}</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {t.completed ? 'Done!' : formatRemainingCountdown(remaining)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          onDismiss(t.id);
                        }}
                        aria-label={`Dismiss ${t.label}`}
                        className="ml-0.5 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/12"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }
);

ActiveTimersBar.displayName = 'ActiveTimersBar';
