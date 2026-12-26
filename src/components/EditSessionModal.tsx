import React, { useMemo, useState } from 'react';
import { Check, Plus, Save, Trash2, X } from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { WorkoutExercise, WorkoutSession, WorkoutSet } from '../types/fitness';
import { displayToKg, kgToDisplay } from '../utils/metrics';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseAnimation } from './ExerciseAnimation';

interface EditSessionModalProps {
  session: WorkoutSession | null;
  onClose: () => void;
}

function toDatetimeLocalValue(isoString: string): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const EditSessionModal: React.FC<EditSessionModalProps> = ({ session, onClose }) => {
  const { state, updateWorkoutSession } = useFitness();
  const unit = state.settings.weightUnit;

  const exerciseMap = useMemo(
    () => new Map(state.exercises.map((e) => [e.id, e])),
    [state.exercises]
  );

  const [name, setName] = useState(() => session?.name ?? '');
  const [dateTimeLocal, setDateTimeLocal] = useState(() =>
    session ? toDatetimeLocalValue(session.completedAt ?? session.startedAt) : ''
  );
  const [durationMinutes, setDurationMinutes] = useState(() =>
    session ? Math.max(1, Math.round(session.durationSeconds / 60)) : 45
  );
  const [notes, setNotes] = useState(() => session?.notes ?? '');
  const [exercises, setExercises] = useState<WorkoutExercise[]>(() =>
    session
      ? session.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) => ({ ...s })),
        }))
      : []
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  if (!session) return null;

  const handleUpdateSet = (
    wExId: string,
    setId: string,
    patch: Partial<WorkoutSet>
  ) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== wExId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
      )
    );
  };

  const handleAddSet = (wExId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== wExId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: uid('set'),
              setNumber: ex.sets.length + 1,
              weightKg: last?.weightKg ?? 0,
              reps: last?.reps ?? 10,
              completed: true,
            },
          ],
        };
      })
    );
  };

  const handleRemoveSet = (wExId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== wExId) return ex;
        return {
          ...ex,
          sets: ex.sets
            .filter((s) => s.id !== setId)
            .map((s, idx) => ({ ...s, setNumber: idx + 1 })),
        };
      })
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDate = dateTimeLocal ? new Date(dateTimeLocal) : new Date(session.completedAt ?? session.startedAt);
    const completedDate = Number.isNaN(parsedDate.getTime())
      ? new Date(session.completedAt ?? session.startedAt)
      : parsedDate;
    const durationSec = Math.max(60, Math.round(durationMinutes * 60));
    const startedDate = new Date(completedDate.getTime() - durationSec * 1000);

    updateWorkoutSession({
      ...session,
      name: name.trim() || 'Workout Session',
      startedAt: startedDate.toISOString(),
      completedAt: completedDate.toISOString(),
      durationSeconds: durationSec,
      notes: notes.trim() || undefined,
      exercises,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Logged Workout"
    >
      <form
        onSubmit={handleSave}
        className="flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-2xl sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5">
          <h2 className="text-base font-extrabold text-white">Edit Logged Workout</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
            aria-label="Close edit modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Workout Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2 text-sm font-semibold text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Date & Time
              </label>
              <input
                type="datetime-local"
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Duration (min)
              </label>
              <input
                type="number"
                min="1"
                max="600"
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))
                }
                className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-sm font-bold text-white tabular-nums focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Exercises & Sets */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-neutral-300 uppercase">
                Exercises & Sets
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-400 hover:bg-orange-500/25"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Exercise</span>
              </button>
            </div>

            {exercises.map((wEx) => {
              const def = exerciseMap.get(wEx.exerciseId);
              return (
                <div
                  key={wEx.id}
                  className="rounded-xl border border-neutral-800 bg-black p-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ExerciseAnimation
                        exerciseId={wEx.exerciseId}
                        muscleGroup={def?.muscleGroup}
                        exerciseName={def?.name}
                        size="sm"
                      />
                      <div className="truncate text-sm font-bold text-white">
                        {def?.name ?? 'Exercise'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExercises((prev) => prev.filter((x) => x.id !== wEx.id))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-800 hover:text-orange-400"
                      aria-label={`Remove ${def?.name ?? 'exercise'}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="grid grid-cols-[36px_1fr_1fr_36px_28px] gap-1.5 px-1 text-[10px] font-semibold text-neutral-500 uppercase">
                      <div className="text-center">Set</div>
                      <div className="text-center">{unit}</div>
                      <div className="text-center">Reps</div>
                      <div className="text-center">Done</div>
                      <div />
                    </div>

                    {wEx.sets.map((set) => {
                      const weightDisp = kgToDisplay(set.weightKg, unit);
                      return (
                        <div
                          key={set.id}
                          className="grid grid-cols-[36px_1fr_1fr_36px_28px] items-center gap-1.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSet(wEx.id, set.id, { isWarmup: !set.isWarmup })
                            }
                            title="Toggle Warmup"
                            className={`h-8 rounded-lg text-xs font-bold tabular-nums ${
                              set.isWarmup
                                ? 'bg-white text-black'
                                : 'bg-[#1A1A1A] text-neutral-300'
                            }`}
                          >
                            {set.isWarmup ? 'W' : set.setNumber}
                          </button>

                          <input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            min="0"
                            value={weightDisp === 0 ? '' : weightDisp}
                            placeholder="0"
                            onChange={(e) => {
                              const num =
                                e.target.value === '' ? 0 : parseFloat(e.target.value);
                              handleUpdateSet(wEx.id, set.id, {
                                weightKg: displayToKg(Number.isNaN(num) ? 0 : num, unit),
                              });
                            }}
                            className="h-9 w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] text-center text-xs font-bold text-white tabular-nums focus:border-orange-500 focus:outline-none"
                          />

                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={set.reps === 0 ? '' : set.reps}
                            placeholder="0"
                            onChange={(e) => {
                              const num =
                                e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                              handleUpdateSet(wEx.id, set.id, {
                                reps: Number.isNaN(num) ? 0 : Math.max(0, num),
                              });
                            }}
                            className="h-9 w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] text-center text-xs font-bold text-white tabular-nums focus:border-orange-500 focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSet(wEx.id, set.id, { completed: !set.completed })
                            }
                            aria-label="Toggle set completed"
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              set.completed
                                ? 'bg-orange-500 text-black'
                                : 'border border-neutral-700 bg-[#0D0D0D] text-neutral-500'
                            }`}
                          >
                            <Check className="h-4 w-4 stroke-[2.5]" />
                          </button>

                          <button
                            type="button"
                            disabled={wEx.sets.length <= 1}
                            onClick={() => handleRemoveSet(wEx.id, set.id)}
                            className="flex h-8 w-7 items-center justify-center rounded text-neutral-500 hover:text-orange-400 disabled:opacity-25"
                            aria-label="Remove set"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSet(wEx.id)}
                    className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg border border-neutral-800 bg-[#0D0D0D] py-1.5 text-xs font-semibold text-neutral-300 hover:border-neutral-700"
                  >
                    <Plus className="h-3.5 w-3.5 text-orange-400" />
                    <span>Add Set</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-300">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Optional workout notes..."
              className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-neutral-800 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2 text-xs font-extrabold text-black transition hover:bg-orange-400"
          >
            <Save className="h-4 w-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(ex) =>
          setExercises((prev) => [
            ...prev,
            {
              id: uid('wex'),
              exerciseId: ex.id,
              restSeconds: state.settings.defaultRestSeconds,
              sets: [
                {
                  id: uid('set'),
                  setNumber: 1,
                  weightKg: 0,
                  reps: 10,
                  completed: true,
                },
              ],
            },
          ])
        }
        alreadyAddedIds={exercises.map((e) => e.exerciseId)}
      />
    </div>
  );
};
