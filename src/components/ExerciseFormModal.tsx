import React, { useState } from 'react';
import { CheckCircle2, Gauge, Pause, Play, X } from 'lucide-react';
import { getExerciseFormGuide } from '../data/exerciseGuides';
import { ExerciseDefinition } from '../types/fitness';
import { ExerciseAnimation } from './ExerciseAnimation';

interface ExerciseFormModalProps {
  exercise: ExerciseDefinition | null;
  onClose: () => void;
}

export const ExerciseFormModal: React.FC<ExerciseFormModalProps> = ({
  exercise,
  onClose,
}) => {
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 0.5>(1);

  if (!exercise) return null;

  const guide = getExerciseFormGuide(exercise.id, exercise.muscleGroup);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${exercise.name} Form Guide`}
    >
      <div className="flex max-h-[90vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-md sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-neutral-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-white">
              {exercise.name}
            </h2>
            <p className="mt-0.5 text-xs text-orange-400">{guide.focus}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
            aria-label="Close form guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-col items-center gap-3">
            <ExerciseAnimation
              exerciseId={exercise.id}
              muscleGroup={exercise.muscleGroup}
              exerciseName={exercise.name}
              size="lg"
              speed={speed}
              paused={paused}
            />

            {/* Playback Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-[#1A1A1A] px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-orange-500"
              >
                {paused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-orange-400" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-orange-400" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                  speed === 0.5
                    ? 'border-orange-500 bg-orange-500 text-black'
                    : 'border-neutral-700 bg-[#1A1A1A] text-white hover:border-orange-500'
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>{speed === 0.5 ? '0.5× Slow-Mo' : '1× Normal'}</span>
              </button>
            </div>
          </div>

          {/* Correct Form Cues */}
          <div className="space-y-2 rounded-xl border border-neutral-800 bg-black p-4">
            <div className="text-xs font-bold tracking-wider text-orange-400 uppercase">
              Correct Form Cues
            </div>
            <ul className="space-y-2">
              {guide.cues.map((cue, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-neutral-200 leading-relaxed">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-400" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-neutral-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-extrabold text-black transition hover:bg-orange-400"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
