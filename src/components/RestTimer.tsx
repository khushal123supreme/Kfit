import React from 'react';
import { Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { formatDurationClock } from '../utils/metrics';

export const RestTimer: React.FC = () => {
  const { restTimer, adjustRestTimer, togglePauseRestTimer, stopRestTimer } = useFitness();

  if (!restTimer.isActive) return null;

  const progressPct =
    restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (restTimer.remainingSeconds / restTimer.totalSeconds) * 100))
      : 0;

  return (
    <div
      className="fixed right-3 bottom-20 left-3 z-40 mx-auto max-w-md md:right-6 md:bottom-6 md:left-auto md:w-96"
      role="region"
      aria-label="Rest Timer"
    >
      <div className="overflow-hidden rounded-2xl border border-orange-500 bg-[#0D0D0D]">
        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-neutral-800">
          <div
            className="h-full bg-orange-500 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
          {/* Left: Timer icon & countdown */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
              <Timer className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="tabular-nums text-xl font-extrabold tracking-tight text-white">
                  {formatDurationClock(restTimer.remainingSeconds)}
                </span>
                {restTimer.isPaused && (
                  <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold text-orange-400 uppercase">
                    Paused
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-neutral-400">
                {restTimer.exerciseName ? `Rest • ${restTimer.exerciseName}` : 'Rest Timer'}
              </p>
            </div>
          </div>

          {/* Right: Quick Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjustRestTimer(-15)}
              className="flex h-9 items-center gap-0.5 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2 text-xs font-semibold text-white transition hover:border-neutral-500 active:scale-95"
              title="Subtract 15 seconds"
            >
              <Minus className="h-3 w-3" />
              <span>15s</span>
            </button>
            <button
              type="button"
              onClick={() => adjustRestTimer(15)}
              className="flex h-9 items-center gap-0.5 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2 text-xs font-semibold text-white transition hover:border-neutral-500 active:scale-95"
              title="Add 15 seconds"
            >
              <Plus className="h-3 w-3" />
              <span>15s</span>
            </button>
            <button
              type="button"
              onClick={togglePauseRestTimer}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-black transition hover:bg-orange-400 active:scale-95"
              aria-label={restTimer.isPaused ? 'Resume timer' : 'Pause timer'}
            >
              {restTimer.isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={stopRestTimer}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1A1A1A] text-neutral-400 transition hover:bg-neutral-800 hover:text-white active:scale-95"
              aria-label="Skip rest timer"
              title="Skip rest"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
