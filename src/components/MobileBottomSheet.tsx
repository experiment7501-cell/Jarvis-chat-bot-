import React, { useEffect, useMemo } from 'react';
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from 'motion/react';
import { X } from 'lucide-react';
import { haptics } from '../lib/haptics';

export interface OriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxHeightClass?: string;
  variant?: 'sheet' | 'water';
  originRect?: OriginRect | null;
}

/**
 * Lightweight pass-through wrappers kept for API compatibility.
 * Previously each child ran an independent Framer Motion spring variant on mount,
 * which caused 15+ simultaneous JS animation frames during Settings sheet open.
 * Rendering a single GPU-composited sheet layer eliminates that open/close jitter.
 */
export const WaterStaggerGroup: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => <div className={className}>{children}</div>;

export const WaterStaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => <div className={className}>{children}</div>;

const SHEET_EASE = [0.22, 1, 0.36, 1] as const;

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = React.memo(
  ({
    isOpen,
    onClose,
    title,
    subtitle,
    headerAction,
    footer,
    children,
    maxHeightClass = 'max-h-[86dvh]',
    variant = 'sheet',
    originRect = null,
  }) => {
    const dragControls = useDragControls();
    const prefersReduced = useReducedMotion();

    useEffect(() => {
      if (!isOpen) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          haptics.light();
          onClose();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.y > 90 || info.velocity.y > 420) {
        haptics.light();
        onClose();
      }
    };

    const dropletVector = useMemo(() => {
      if (typeof window === 'undefined') return { dx: 48, dy: -64 };
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isDesktop = vw >= 640;
      const sheetCenterX = vw / 2;
      const sheetCenterY = isDesktop ? vh / 2 : vh * 0.56;
      const btnCenterX = originRect ? originRect.x + originRect.width / 2 : vw - 36;
      const btnCenterY = originRect ? originRect.y + originRect.height / 2 : 28;
      return {
        dx: Math.round((btnCenterX - sheetCenterX) * 0.22),
        dy: Math.round((btnCenterY - sheetCenterY) * 0.22),
      };
    }, [originRect]);

    const isWater = variant === 'water';

    return (
      <AnimatePresence>
        {isOpen && (
          <div
            className={`fixed inset-0 z-[90] flex justify-center ${
              isWater
                ? 'items-end sm:items-center p-2.5 sm:p-4'
                : 'items-end sm:items-center sm:p-4'
            }`}
          >
            {/* Single Composited Backdrop Fade */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.18, ease: SHEET_EASE } }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: SHEET_EASE } }}
              onClick={() => {
                haptics.light();
                onClose();
              }}
              className={`absolute inset-0 transform-gpu ${
                isWater ? 'water-backdrop' : 'bg-[#1F1B18]/40 dark:bg-black/65'
              }`}
            />

            {/* Single Pure-GPU Transform + Opacity Sheet (Zero Per-Item Stagger Jank) */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : isWater
                    ? { x: dropletVector.dx, y: dropletVector.dy, scale: 0.94, opacity: 0 }
                    : { y: '100%', opacity: 0.98 }
              }
              animate={
                prefersReduced
                  ? { opacity: 1, transition: { duration: 0.12 } }
                  : isWater
                    ? {
                        x: 0,
                        y: 0,
                        scale: 1,
                        opacity: 1,
                        transition: { duration: 0.24, ease: SHEET_EASE },
                      }
                    : {
                        y: 0,
                        opacity: 1,
                        transition: { duration: 0.24, ease: SHEET_EASE },
                      }
              }
              exit={
                prefersReduced
                  ? { opacity: 0, transition: { duration: 0.1 } }
                  : isWater
                    ? {
                        x: dropletVector.dx,
                        y: dropletVector.dy,
                        scale: 0.94,
                        opacity: 0,
                        transition: { duration: 0.18, ease: SHEET_EASE },
                      }
                    : {
                        y: '100%',
                        opacity: 0.94,
                        transition: { duration: 0.2, ease: SHEET_EASE },
                      }
              }
              drag="y"
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.03, bottom: 0.5 }}
              onDragEnd={handleDragEnd}
              className={`relative w-full sm:max-w-lg flex flex-col overflow-hidden transform-gpu ${maxHeightClass} ${
                isWater
                  ? 'water-glass-sheet rounded-[28px]'
                  : 'bg-[#F6F2EA] dark:bg-[#191512] clay-card rounded-t-3xl sm:rounded-3xl'
              }`}
            >
              {/* Drag Handle + Header */}
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="touch-none select-none shrink-0 relative z-10"
              >
                <div className="w-full flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
                  <div className="w-10 h-1.5 rounded-full bg-[#1F1B18]/16 dark:bg-[#F4EEE6]/22" />
                </div>

                <div className="px-5 pt-2 pb-4 border-b border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.09] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-display font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                      {title}
                    </h2>
                    {subtitle && (
                      <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate mt-0.5">{subtitle}</p>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    {headerAction}
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        onClose();
                      }}
                      aria-label={`Close ${title}`}
                      className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0]"
                    >
                      <X size={19} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrollable Content with CSS Layout Containment */}
              <div
                className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar relative z-10"
                style={{ contain: 'layout style' }}
              >
                <div className={isWater ? 'space-y-4' : ''}>{children}</div>
              </div>

              {/* Pinned Safe-Area Footer */}
              {footer ? (
                <div
                  className="px-5 pt-3 border-t border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.09] bg-[#F6F2EA] dark:bg-[#191512] shrink-0 relative z-10"
                  style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)' }}
                >
                  {footer}
                </div>
              ) : (
                <div
                  className="shrink-0"
                  style={{ height: 'env(safe-area-inset-bottom, 0px)' }}
                />
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    );
  }
);

MobileBottomSheet.displayName = 'MobileBottomSheet';
