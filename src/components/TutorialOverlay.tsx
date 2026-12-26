import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, X } from 'lucide-react';
import { AppTab } from '../types/fitness';

interface TutorialOverlayProps {
  isOpen: boolean;
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onComplete: () => void;
}

interface TourStep {
  id: string;
  targetSelector: string;
  requiredTab: AppTab;
  title: string;
  instruction: string;
  actionHint: string;
  allowRealClick?: boolean;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'start-workout',
    targetSelector: '[data-tour="start-workout"]',
    requiredTab: 'dashboard',
    title: '1. Start a Workout',
    instruction:
      'Press this button anytime to start a freestyle workout, log sets, reps & weights, and auto-run your rest timer.',
    actionHint: 'Tap the highlighted button or Next',
  },
  {
    id: 'set-profile',
    targetSelector: '[data-tour="set-profile"]',
    requiredTab: 'dashboard',
    title: '2. Body Profile & BMI Meter',
    instruction:
      'Set your height, weight, and age here to light up the 3-zone BMI speedometer (Yellow, Green, Red) and personalized calories burned.',
    actionHint: 'Tap the highlighted button or Next',
  },
  {
    id: 'nav-workout',
    targetSelector: '[data-tour="nav-workout"]',
    requiredTab: 'dashboard',
    title: '3. Open Workout Logger',
    instruction:
      'Press the Workout tab to launch saved routines, add exercises with animated form guides, and track live calories.',
    actionHint: 'Press Workout to continue',
    allowRealClick: true,
  },
  {
    id: 'nav-routines',
    targetSelector: '[data-tour="nav-routines"]',
    requiredTab: 'workout',
    title: '4. Open Routine Builder',
    instruction:
      'Press the Routines tab to view your splits and save custom workout templates for one-tap launching.',
    actionHint: 'Press Routines to continue',
    allowRealClick: true,
  },
  {
    id: 'new-routine',
    targetSelector: '[data-tour="new-routine"]',
    requiredTab: 'routines',
    title: '5. Create Custom Templates',
    instruction:
      'Tap New Routine to pick exercises, set target sets/reps/rest, and tap any exercise animation to check proper form.',
    actionHint: 'Tap the highlighted button or Next',
  },
  {
    id: 'nav-history',
    targetSelector: '[data-tour="nav-history"]',
    requiredTab: 'routines',
    title: '6. Review, Edit & Delete Logs',
    instruction:
      'Press Logs anytime to see every finished workout with calories burned, and edit sets or delete sessions whenever you want.',
    actionHint: 'Press Logs to continue',
    allowRealClick: true,
  },
  {
    id: 'nav-social',
    targetSelector: '[data-tour="nav-social"]',
    requiredTab: 'history',
    title: '7. Social Feed, Photos & Cloud Sync',
    instruction:
      'Sign in under Social to back up all your workouts and routines automatically across devices, follow friends, and share workout photos from your camera or gallery.',
    actionHint: 'Press Social or Finish Tour',
    allowRealClick: true,
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(selector: string): HTMLElement | null {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return null;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const step = TOUR_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const advanceStep = useCallback(() => {
    if (isLast) {
      onChangeTab('dashboard');
      onComplete();
    } else {
      setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
    }
  }, [isLast, onChangeTab, onComplete]);

  // Ensure the required tab is active for the current step
  useEffect(() => {
    if (!isOpen || !step) return;
    if (activeTab !== step.requiredTab) {
      onChangeTab(step.requiredTab);
    }
  }, [isOpen, step, activeTab, onChangeTab]);

  // Measure highlighted target element and scroll into view when needed
  useLayoutEffect(() => {
    if (!isOpen || !step) return;

    let rafId = 0;
    const measure = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const el = findVisibleTarget(step.targetSelector);
      if (el) {
        const r = el.getBoundingClientRect();
        const pad = 6;
        setTargetRect({
          top: Math.max(0, r.top - pad),
          left: Math.max(0, r.left - pad),
          width: r.width + pad * 2,
          height: r.height + pad * 2,
        });
      } else {
        setTargetRect(null);
      }
    };

    const el = findVisibleTarget(step.targetSelector);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 64 || r.bottom > window.innerHeight - 64) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    measure();
    const timer1 = window.setTimeout(measure, 120);
    const timer2 = window.setTimeout(measure, 350);

    const onResizeOrScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);

    return () => {
      window.clearTimeout(timer1);
      window.clearTimeout(timer2);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    };
  }, [isOpen, step, activeTab]);

  // Allow clicking the real highlighted nav button on interactive nav steps
  useEffect(() => {
    if (!isOpen || !step || !step.allowRealClick) return;
    const el = findVisibleTarget(step.targetSelector);
    if (!el) return;

    const handleTargetClick = () => {
      window.setTimeout(() => {
        advanceStep();
      }, 60);
    };

    el.addEventListener('click', handleTargetClick);
    return () => el.removeEventListener('click', handleTargetClick);
  }, [isOpen, step, activeTab, advanceStep]);

  if (!isOpen || !step) return null;

  const box = targetRect ?? {
    top: viewport.h / 2 - 24,
    left: viewport.w / 2 - 60,
    width: 120,
    height: 48,
  };

  const boxRight = Math.min(viewport.w, box.left + box.width);
  const boxBottom = Math.min(viewport.h, box.top + box.height);
  const targetCenterX = box.left + box.width / 2;
  const targetCenterY = box.top + box.height / 2;

  // Decide tooltip placement (above if target is in lower half, below if in upper half)
  const cardWidth = Math.min(340, viewport.w - 24);
  const placeAbove = targetCenterY > viewport.h * 0.52;
  const arrowLength = 34;
  const cardLeft = Math.max(
    12,
    Math.min(viewport.w - cardWidth - 12, targetCenterX - cardWidth / 2)
  );

  // Clamp arrow tip horizontally within the card bounds so arrow stays attached
  const arrowX = Math.max(cardLeft + 24, Math.min(cardLeft + cardWidth - 24, targetCenterX));
  const cardApproxTop = placeAbove
    ? Math.max(12, box.top - arrowLength - 188)
    : Math.min(viewport.h - 205, boxBottom + arrowLength);

  const dimBackdropStyle: React.CSSProperties = {
    backgroundColor: 'rgba(0, 0, 0, 0.74)',
    backdropFilter: 'grayscale(100%) brightness(0.65)',
    WebkitBackdropFilter: 'grayscale(100%) brightness(0.65)',
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label="KFit Interactive Tutorial"
    >
      {/* 4 Desaturated/Dimmed Panels forming a full-saturation cutout around the target */}
      <div
        className="pointer-events-auto fixed top-0 right-0 left-0"
        style={{ height: `${box.top}px`, ...dimBackdropStyle }}
      />
      <div
        className="pointer-events-auto fixed right-0 bottom-0 left-0"
        style={{ top: `${boxBottom}px`, ...dimBackdropStyle }}
      />
      <div
        className="pointer-events-auto fixed left-0"
        style={{
          top: `${box.top}px`,
          height: `${boxBottom - box.top}px`,
          width: `${box.left}px`,
          ...dimBackdropStyle,
        }}
      />
      <div
        className="pointer-events-auto fixed right-0"
        style={{
          top: `${box.top}px`,
          height: `${boxBottom - box.top}px`,
          left: `${boxRight}px`,
          ...dimBackdropStyle,
        }}
      />

      {/* Highlight Frame around the live full-color target button */}
      {targetRect && (
        <div
          onClick={step.allowRealClick ? undefined : advanceStep}
          className={`fixed rounded-xl border-2 border-orange-500 ${
            step.allowRealClick ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
          }`}
          style={{
            top: `${box.top}px`,
            left: `${box.left}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
          }}
        />
      )}

      {/* Directional Arrow SVG pointing straight from Tooltip Card to Highlighted Button */}
      {targetRect && (
        <svg
          className="pointer-events-none fixed inset-0 h-full w-full"
          aria-hidden="true"
        >
          {placeAbove ? (
            <g>
              <line
                x1={arrowX}
                y1={box.top - arrowLength}
                x2={targetCenterX}
                y2={box.top - 7}
                stroke="#F97316"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <polygon
                points={`${targetCenterX},${box.top - 3} ${targetCenterX - 7},${box.top - 14} ${targetCenterX + 7},${box.top - 14}`}
                fill="#F97316"
              />
            </g>
          ) : (
            <g>
              <line
                x1={arrowX}
                y1={boxBottom + arrowLength}
                x2={targetCenterX}
                y2={boxBottom + 7}
                stroke="#F97316"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <polygon
                points={`${targetCenterX},${boxBottom + 3} ${targetCenterX - 7},${boxBottom + 14} ${targetCenterX + 7},${boxBottom + 14}`}
                fill="#F97316"
              />
            </g>
          )}
        </svg>
      )}

      {/* Game-style Callout Card */}
      <div
        className="pointer-events-auto fixed rounded-2xl border-2 border-orange-500 bg-[#0D0D0D] p-4"
        style={{
          width: `${cardWidth}px`,
          left: `${cardLeft}px`,
          ...(placeAbove
            ? { bottom: `${Math.max(12, viewport.h - box.top + arrowLength)}px` }
            : { top: `${Math.max(12, cardApproxTop)}px` }),
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-extrabold tracking-wider text-orange-400 uppercase">
              Tutorial • {stepIdx + 1} / {TOUR_STEPS.length}
            </div>
            <h2 className="mt-0.5 text-base font-extrabold text-white">{step.title}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeTab('dashboard');
              onComplete();
            }}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <span>Skip</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-neutral-200">{step.instruction}</p>

        <div className="mt-2.5 inline-block rounded-md bg-orange-500/15 px-2.5 py-1 text-[11px] font-bold text-orange-400">
          {step.actionHint}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-neutral-800 pt-3">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="flex items-center gap-1 rounded-xl border border-neutral-800 bg-black px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-neutral-600 disabled:opacity-30"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={advanceStep}
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-extrabold text-black transition hover:bg-orange-400"
          >
            {isLast ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Finish Tour</span>
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
