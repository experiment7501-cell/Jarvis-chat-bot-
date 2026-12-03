import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';

export interface ClaySelectOption<T extends string | number> {
  value: T;
  label: string;
  badge?: string;
}

interface ClaySelectProps<T extends string | number> {
  value: T;
  options: ReadonlyArray<ClaySelectOption<T>>;
  onChange: (value: NoInfer<T>) => void;
  ariaLabel: string;
  compact?: boolean;
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

export function ClaySelect<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  compact = false,
  className = '',
}: ClaySelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(280, options.length * 44 + 16);
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const menuWidth = Math.min(window.innerWidth - 24, Math.max(rect.width, 196));
    const maxLeft = window.innerWidth - menuWidth - 12;
    const clampedLeft = Math.max(12, Math.min(rect.left, maxLeft));

    const top = openUpward
      ? Math.max(12, rect.top - estimatedHeight - 6)
      : Math.min(window.innerHeight - estimatedHeight - 12, rect.bottom + 6);

    setCoords({
      top,
      left: clampedLeft,
      width: menuWidth,
      openUpward,
    });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) return;
    const onResizeOrScroll = () => computePosition();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, computePosition]);

  const handleToggle = () => {
    haptics.light();
    setOpen((prev) => !prev);
  };

  const handleSelect = (nextValue: T) => {
    haptics.light();
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const menuPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && coords && (
              <div className="fixed inset-0 z-[220]" aria-hidden={false}>
                {/* Dismiss scrim */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 bg-[#1F1B18]/18 dark:bg-black/40"
                />

                {/* Theme-synced Claymorphic Popover Menu */}
                <motion.div
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel}
                  initial={{
                    opacity: 0,
                    scale: 0.96,
                    y: coords.openUpward ? 6 : -6,
                  }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: 0.96,
                    y: coords.openUpward ? 4 : -4,
                  }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  style={{
                    position: 'fixed',
                    top: coords.top,
                    left: coords.left,
                    width: coords.width,
                  }}
                  className="rounded-2xl bg-[#FBF8F3] dark:bg-[#231E1A] border border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 p-1.5 shadow-[0_14px_34px_rgba(31,27,24,0.16),0_2px_8px_rgba(31,27,24,0.08)] dark:shadow-[0_16px_38px_rgba(0,0,0,0.55),0_2px_10px_rgba(0,0,0,0.35)] transform-gpu will-change-transform"
                >
                  <div className="space-y-0.5 max-h-[260px] overflow-y-auto custom-scrollbar">
                    {options.map((opt) => {
                      const isSelected = opt.value === value;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(opt.value)}
                          className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-[#DC5537]/12 dark:bg-[#F07A5B]/16 text-[#B63E23] dark:text-[#F5A087] font-semibold'
                              : 'text-[#1F1B18] dark:text-[#F4EEE6] hover:bg-[#1F1B18]/[0.045] dark:hover:bg-[#F4EEE6]/[0.06] font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs truncate">{opt.label}</span>
                            {opt.badge && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-md shrink-0 ${
                                  isSelected
                                    ? 'bg-[#DC5537]/15 dark:bg-[#F07A5B]/20 text-[#B63E23] dark:text-[#F5A087]'
                                    : 'bg-[#EDE7DC] dark:bg-[#2F2722] text-[#6B6259] dark:text-[#A89C8E]'
                                }`}
                              >
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <Check
                              size={14}
                              className="shrink-0 text-[#C94B30] dark:text-[#F07A5B]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        onClick={handleToggle}
        className={`w-full ${
          compact ? 'min-h-[38px]' : 'min-h-[40px]'
        } rounded-xl bg-[#FCFBF8] dark:bg-[#1B1714] border transition-colors px-2.5 flex items-center justify-between gap-1.5 text-left outline-none ${
          open
            ? 'border-[#C94B30]/55 dark:border-[#F07A5B]/60'
            : 'border-[#1F1B18]/10 dark:border-[#F4EEE6]/14 hover:border-[#1F1B18]/20 dark:hover:border-[#F4EEE6]/24'
        } ${className}`}
      >
        <span className="text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6] truncate">
          {selectedOption?.label}
          {selectedOption?.badge ? ` · ${selectedOption.badge}` : ''}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={SPRING_SNAPPY}
          className="text-[#7A7066] dark:text-[#9A8E80] shrink-0 flex items-center"
        >
          <ChevronDown size={14} />
        </motion.span>
      </button>
      {menuPortal}
    </>
  );
}
