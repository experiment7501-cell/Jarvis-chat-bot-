import React from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { haptics } from '../lib/haptics';

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxHeightClass?: string;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  children,
  maxHeightClass = 'max-h-[86dvh]',
}) => {
  const dragControls = useDragControls();

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 95 || info.velocity.y > 450) {
      haptics.light();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4">
          {/* Warm Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              haptics.light();
              onClose();
            }}
            className="absolute inset-0 bg-[#1F1B18]/40 backdrop-blur-sm"
          />

          {/* Sculpted Cotton Clay Sheet */}
          <motion.div
            initial={{ y: '100%', opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.92 }}
            transition={{ type: 'spring', damping: 32, stiffness: 360 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            className={`relative w-full sm:max-w-lg cotton-canvas clay-card rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden ${maxHeightClass}`}
          >
            {/* Drag Handle + Header (Swipe Down Zone) */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="touch-none select-none shrink-0"
            >
              <div className="w-full flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
                <div className="w-10 h-1.5 rounded-full bg-[#1F1B18]/15" />
              </div>

              <div className="px-5 pt-2 pb-4 border-b border-[#1F1B18]/[0.08] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-display font-semibold text-[#1F1B18] truncate">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-xs text-[#6B6259] truncate mt-0.5">{subtitle}</p>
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
                    className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148]"
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar">
              {children}
            </div>

            {/* Pinned Safe-Area Footer */}
            {footer && (
              <div
                className="px-5 pt-3 border-t border-[#1F1B18]/[0.08] bg-[#F6F2EA] shrink-0"
                style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)' }}
              >
                {footer}
              </div>
            )}
            {!footer && (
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
};
