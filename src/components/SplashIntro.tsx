import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface SplashIntroProps {
  onFinish: () => void;
}

const ECG_PATH =
  'M 8 48 L 62 48 L 72 42 L 82 48 L 92 54 L 104 14 L 118 76 L 130 48 L 144 39 L 156 48 L 204 48 L 214 42 L 224 48 L 234 54 L 246 14 L 260 76 L 272 48 L 286 39 L 298 48 L 352 48';

export const SplashIntro: React.FC<SplashIntroProps> = ({ onFinish }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 2150);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, 2500);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className={`fixed inset-0 z-[90] flex cursor-pointer flex-col items-center justify-center bg-black px-6 transition-opacity duration-350 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-label="KFit loading animation"
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        {/* Heartbeat Monitor Graph */}
        <div className="w-full rounded-2xl border border-neutral-900 bg-black p-3">
          <svg
            viewBox="0 0 360 90"
            className="h-20 w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Subtle monitor grid lines */}
            <line x1="0" y1="22" x2="360" y2="22" stroke="#141414" strokeWidth="1" />
            <line x1="0" y1="48" x2="360" y2="48" stroke="#141414" strokeWidth="1" />
            <line x1="0" y1="74" x2="360" y2="74" stroke="#141414" strokeWidth="1" />

            {/* Faint base trace */}
            <path
              d={ECG_PATH}
              fill="none"
              stroke="#262626"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Animated running orange heartbeat graph */}
            <path
              d={ECG_PATH}
              fill="none"
              stroke="#F97316"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-ecg-draw"
            />
          </svg>
        </div>

        {/* KFit Logo & Name Reveal */}
        <div className="animate-kfit-reveal flex flex-col items-center gap-2.5 text-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-neutral-800 bg-black">
              <BrandLogo className="h-12 w-12" />
            </div>
            <span className="text-4xl font-black tracking-tight text-white">
              K<span className="text-orange-500">Fit</span>
            </span>
          </div>
          <p className="text-[11px] font-bold tracking-[0.22em] text-neutral-400 uppercase">
            Strength • Streaks • Form
          </p>
        </div>
      </div>
    </div>
  );
};
