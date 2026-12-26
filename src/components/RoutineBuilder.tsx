import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  LayoutList,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { ExerciseDefinition, MuscleGroup, RoutineExercise, RoutineTemplate } from '../types/fitness';
import { displayToKg, kgToDisplay } from '../utils/metrics';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseAnimation } from './ExerciseAnimation';
import { ExerciseFormModal } from './ExerciseFormModal';

interface DraftExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg?: number;
  restSeconds: number;
}

export const RoutineBuilder: React.FC = () => {
  const {
    state,
    startWorkoutFromRoutine,
    saveRoutine,
    duplicateRoutine,
    deleteRoutine,
  } = useFitness();

  const unit = state.settings.weightUnit;
  const exerciseMap = useMemo(
    () => new Map(state.exercises.map((e) => [e.id, e])),
    [state.exercises]
  );

  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftExercises, setDraftExercises] = useState<DraftExercise[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formGuideExercise, setFormGuideExercise] = useState<ExerciseDefinition | null>(null);

  const openNewRoutine = () => {
    setEditingRoutineId(null);
    setDraftName('');
    setDraftDescription('');
    setDraftExercises([]);
    setIsEditorOpen(true);
  };

  const openEditRoutine = (routine: RoutineTemplate) => {
    setEditingRoutineId(routine.id);
    setDraftName(routine.name);
    setDraftDescription(routine.description);
    setDraftExercises(
      routine.exercises.map((ex: RoutineExercise) => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        targetSets: ex.targetSets,
        targetReps: ex.targetReps,
        targetWeightKg: ex.targetWeightKg,
        restSeconds: ex.restSeconds,
      }))
    );
    setIsEditorOpen(true);
  };

  const handleMoveExercise = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draftExercises.length) return;
    const copy = [...draftExercises];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setDraftExercises(copy);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || draftExercises.length === 0) return;
    saveRoutine({
      id: editingRoutineId ?? undefined,
      name: draftName,
      description: draftDescription,
      exercises: draftExercises,
    });
    setIsEditorOpen(false);
  };

  const getRoutineMuscleTags = (routine: RoutineTemplate): MuscleGroup[] => {
    const seen = new Set<MuscleGroup>();
    for (const re of routine.exercises) {
      const def = exerciseMap.get(re.exerciseId);
      if (def) seen.add(def.muscleGroup);
    }
    return Array.from(seen).slice(0, 3);
  };

  const estimateDurationMinutes = (routine: RoutineTemplate): number => {
    let totalSec = 0;
    for (const re of routine.exercises) {
      totalSec += re.targetSets * (40 + (re.restSeconds || 90));
    }
    return Math.max(10, Math.round(totalSec / 60));
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-white sm:text-2xl">
            <LayoutList className="h-5 w-5 text-orange-400" />
            <span>Routine Builder</span>
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Build, organize, and launch reusable workout templates with target sets, reps & rest.
          </p>
        </div>

        <button
          type="button"
          data-tour="new-routine"
          onClick={openNewRoutine}
          className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-extrabold text-black transition hover:bg-orange-400 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>New Routine</span>
        </button>
      </div>

      {/* Routine Cards */}
      {state.routines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-10 text-center">
          <LayoutList className="mx-auto h-10 w-10 text-neutral-600" />
          <h2 className="mt-3 text-base font-bold text-white">No routines created yet</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Create your first split (e.g. Push, Pull, Full Body) to start workouts in one tap.
          </p>
          <button
            type="button"
            onClick={openNewRoutine}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-extrabold text-black"
          >
            <Plus className="h-4 w-4" />
            <span>Create First Routine</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {state.routines.map((routine) => {
            const muscles = getRoutineMuscleTags(routine);
            const estMins = estimateDurationMinutes(routine);
            const totalSets = routine.exercises.reduce((acc, e) => acc + e.targetSets, 0);

            return (
              <div
                key={routine.id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 transition hover:border-neutral-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-white">{routine.name}</h2>
                    <span className="shrink-0 rounded-lg bg-black px-2 py-1 text-[11px] font-semibold text-neutral-400 tabular-nums">
                      ~{estMins}m
                    </span>
                  </div>

                  {routine.description && (
                    <p className="mt-1 text-xs text-neutral-400 line-clamp-2">
                      {routine.description}
                    </p>
                  )}

                  {/* Muscle Badges */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {muscles.map((m) => (
                      <span
                        key={m}
                        className="rounded-md bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-400"
                      >
                        {m}
                      </span>
                    ))}
                    <span className="rounded-md bg-neutral-800 px-2 py-0.5 text-[11px] font-medium text-neutral-300 tabular-nums">
                      {totalSets} sets
                    </span>
                  </div>

                  {/* Exercise Preview */}
                  <ul className="mt-3.5 space-y-1.5 border-t border-neutral-800 pt-3">
                    {routine.exercises.map((re) => {
                      const def = exerciseMap.get(re.exerciseId);
                      return (
                        <li
                          key={re.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate font-medium text-neutral-200">
                            {def?.name ?? 'Exercise'}
                          </span>
                          <span className="shrink-0 text-neutral-400 tabular-nums">
                            {re.targetSets}×{re.targetReps}
                            {re.targetWeightKg && re.targetWeightKg > 0
                              ? ` @ ${kgToDisplay(re.targetWeightKg, unit)}${unit}`
                              : ''}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Card Actions */}
                <div className="mt-4 space-y-2 border-t border-neutral-800 pt-3">
                  <button
                    type="button"
                    onClick={() => startWorkoutFromRoutine(routine.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-2.5 text-xs font-extrabold text-black transition hover:bg-orange-400 active:scale-[0.98]"
                  >
                    <Play className="h-3.5 w-3.5 fill-black" />
                    <span>Start Workout</span>
                  </button>

                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => openEditRoutine(routine)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#1A1A1A] py-1.5 text-xs font-semibold text-neutral-200 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateRoutine(routine.id)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#1A1A1A] py-1.5 text-xs font-semibold text-neutral-200 hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Duplicate</span>
                    </button>
                    {confirmDeleteId === routine.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          deleteRoutine(routine.id);
                          setConfirmDeleteId(null);
                        }}
                        className="flex flex-1 items-center justify-center rounded-lg bg-orange-500/20 py-1.5 text-xs font-bold text-orange-400"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(routine.id)}
                        className="flex h-8 w-9 items-center justify-center rounded-lg bg-[#1A1A1A] text-neutral-400 hover:text-orange-400"
                        aria-label={`Delete ${routine.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Routine Modal */}
      {isEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingRoutineId ? 'Edit Routine' : 'Create Routine'}
        >
          <form
            onSubmit={handleSave}
            className="flex max-h-[90vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-2xl sm:rounded-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5">
              <h2 className="text-base font-extrabold text-white">
                {editingRoutineId ? 'Edit Routine Template' : 'Create Routine Template'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-300">
                    Routine Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g. Upper Body Strength A"
                    className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm font-semibold text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-300">
                    Focus / Description
                  </label>
                  <input
                    type="text"
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    placeholder="Optional notes (e.g. Heavy compounds + arm pump)"
                    className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2 text-sm text-neutral-200 placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Exercises inside Routine */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wide text-neutral-300 uppercase">
                    Exercises ({draftExercises.length})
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

                {draftExercises.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="w-full rounded-xl border border-dashed border-neutral-700 bg-black py-8 text-center text-sm text-neutral-400 hover:border-orange-500 hover:text-orange-400"
                  >
                    + Tap to add exercises to this routine
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    {draftExercises.map((item, idx) => {
                      const def = exerciseMap.get(item.exerciseId);
                      const weightDisplay = item.targetWeightKg
                        ? kgToDisplay(item.targetWeightKg, unit)
                        : '';

                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-neutral-800 bg-black p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <ExerciseAnimation
                                exerciseId={item.exerciseId}
                                muscleGroup={def?.muscleGroup}
                                exerciseName={def?.name}
                                size="sm"
                                onClick={def ? () => setFormGuideExercise(def) : undefined}
                              />
                              <div className="min-w-0">
                                <div className="truncate text-sm font-bold text-white">
                                  {idx + 1}. {def?.name ?? 'Exercise'}
                                </div>
                                <div className="text-[11px] text-neutral-500">
                                  {def?.muscleGroup} • {def?.equipment}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveExercise(idx, -1)}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-800 disabled:opacity-30"
                                aria-label="Move up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draftExercises.length - 1}
                                onClick={() => handleMoveExercise(idx, 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-800 disabled:opacity-30"
                                aria-label="Move down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftExercises((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  )
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-800 hover:text-orange-400"
                                aria-label="Remove exercise"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-2.5 grid grid-cols-4 gap-2">
                            <div>
                              <label className="mb-1 block text-[10px] font-semibold text-neutral-400 uppercase">
                                Sets
                              </label>
                              <input
                                type="number"
                                min="1"
                                max="20"
                                value={item.targetSets}
                                onChange={(e) => {
                                  const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                                  setDraftExercises((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id ? { ...x, targetSets: v } : x
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] px-2 py-1.5 text-center text-xs font-bold text-white tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] font-semibold text-neutral-400 uppercase">
                                Reps
                              </label>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                value={item.targetReps}
                                onChange={(e) => {
                                  const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                                  setDraftExercises((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id ? { ...x, targetReps: v } : x
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] px-2 py-1.5 text-center text-xs font-bold text-white tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] font-semibold text-neutral-400 uppercase">
                                Target ({unit})
                              </label>
                              <input
                                type="number"
                                step="any"
                                min="0"
                                placeholder="—"
                                value={weightDisplay}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const v =
                                    raw === ''
                                      ? undefined
                                      : displayToKg(parseFloat(raw) || 0, unit);
                                  setDraftExercises((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id ? { ...x, targetWeightKg: v } : x
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] px-2 py-1.5 text-center text-xs font-bold text-white tabular-nums placeholder-neutral-600"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] font-semibold text-neutral-400 uppercase">
                                Rest
                              </label>
                              <select
                                value={item.restSeconds}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setDraftExercises((prev) =>
                                    prev.map((x) =>
                                      x.id === item.id ? { ...x, restSeconds: v } : x
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] px-1.5 py-1.5 text-center text-xs font-bold text-white tabular-nums"
                              >
                                {[30, 45, 60, 90, 120, 150, 180].map((s) => (
                                  <option key={s} value={s}>
                                    {s}s
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-neutral-800 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!draftName.trim() || draftExercises.length === 0}
                className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2 text-xs font-extrabold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                <span>Save Routine</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(ex) =>
          setDraftExercises((prev) => [
            ...prev,
            {
              id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              exerciseId: ex.id,
              targetSets: 3,
              targetReps: 10,
              restSeconds: state.settings.defaultRestSeconds,
            },
          ])
        }
        alreadyAddedIds={draftExercises.map((e) => e.exerciseId)}
      />

      <ExerciseFormModal
        exercise={formGuideExercise}
        onClose={() => setFormGuideExercise(null)}
      />
    </div>
  );
};
