import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Dumbbell,
  Flame,
  LayoutList,
  Play,
  Plus,
  RotateCcw,
  Save,
  Timer,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { useSocial } from '../context/SocialContext';
import {
  calculateEpley1RM,
  displayToKg,
  estimateWorkoutCalories,
  formatDurationClock,
  formatVolumeCompact,
  getExercisePersonalRecord,
  getPreviousSetPerformance,
  getSessionCompletedSetsCount,
  getSessionVolumeKg,
  kgToDisplay,
} from '../utils/metrics';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseAnimation } from './ExerciseAnimation';
import { ExerciseFormModal } from './ExerciseFormModal';
import { WorkoutPhotoPicker } from './WorkoutPhotoPicker';
import { ExerciseDefinition } from '../types/fitness';

const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180];

export const WorkoutLogger: React.FC = () => {
  const {
    state,
    setActiveTab,
    startBlankWorkout,
    startWorkoutFromRoutine,
    repeatWorkoutSession,
    updateActiveWorkoutName,
    updateActiveWorkoutNotes,
    addExerciseToActiveWorkout,
    removeExerciseFromActiveWorkout,
    updateExerciseRestSeconds,
    addSetToExercise,
    removeSetFromExercise,
    updateSet,
    toggleSetComplete,
    finishActiveWorkout,
    discardActiveWorkout,
    startRestTimer,
    saveSessionAsRoutine,
  } = useFitness();
  const { queueWorkoutForSocial } = useSocial();

  const unit = state.settings.weightUnit;
  const active = state.activeWorkout;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [showTimerPresets, setShowTimerPresets] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [saveAsRoutineFlag, setSaveAsRoutineFlag] = useState(false);
  const [shareSocialFlag, setShareSocialFlag] = useState(true);
  const [finishPhotoUrl, setFinishPhotoUrl] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [formGuideExercise, setFormGuideExercise] = useState<ExerciseDefinition | null>(null);

  // Live elapsed workout clock
  useEffect(() => {
    if (!active) {
      setElapsedSeconds(0);
      return;
    }
    const updateClock = () => {
      const startMs = new Date(active.startedAt).getTime();
      const diff = Number.isNaN(startMs) ? 0 : Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      setElapsedSeconds(diff);
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const exerciseMap = useMemo(
    () => new Map(state.exercises.map((e) => [e.id, e])),
    [state.exercises]
  );

  // Precompute historical PRs per exercise in the active workout
  const historicalPRs = useMemo(() => {
    const map = new Map<string, { maxWeightKg: number; maxEstimated1RMKg: number }>();
    if (!active) return map;
    for (const ex of active.exercises) {
      if (!map.has(ex.exerciseId)) {
        map.set(ex.exerciseId, getExercisePersonalRecord(state.sessions, ex.exerciseId));
      }
    }
    return map;
  }, [active, state.sessions]);

  const activeStats = useMemo(() => {
    if (!active) return { volumeKg: 0, completedSets: 0, prCount: 0, calories: 0 };
    const volumeKg = getSessionVolumeKg(active);
    const completedSets = getSessionCompletedSetsCount(active);
    const calories = estimateWorkoutCalories(
      active,
      state.exercises,
      state.profile,
      Math.max(60, elapsedSeconds)
    );
    let prCount = 0;

    for (const ex of active.exercises) {
      const pr = historicalPRs.get(ex.exerciseId);
      if (!pr || pr.maxWeightKg === 0) continue;
      for (const s of ex.sets) {
        if (!s.completed || s.isWarmup || s.weightKg <= 0 || s.reps <= 0) continue;
        const e1rm = calculateEpley1RM(s.weightKg, s.reps);
        if (s.weightKg > pr.maxWeightKg || e1rm > pr.maxEstimated1RMKg * 1.001) {
          prCount += 1;
        }
      }
    }

    return { volumeKg, completedSets, prCount, calories };
  }, [active, historicalPRs, state.exercises, state.profile, elapsedSeconds]);

  // Launcher screen when no workout is active
  if (!active) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold text-white sm:text-2xl">
                Workout Logger
              </h1>
              <p className="mt-1 text-sm text-neutral-400">
                Start a freestyle session or launch a saved routine with built-in rest timer.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startBlankWorkout()}
              className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-black transition hover:bg-orange-400 active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Start Empty Workout</span>
            </button>
          </div>
        </div>

        {/* Routines Quick-Launch */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-white uppercase">
              <LayoutList className="h-4 w-4 text-orange-400" />
              Start from Routine
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('routines')}
              className="text-xs font-semibold text-orange-400 hover:text-orange-300"
            >
              Manage Routines
            </button>
          </div>

          {state.routines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-6 text-center">
              <p className="text-sm text-neutral-400">No routines saved yet.</p>
              <button
                type="button"
                onClick={() => setActiveTab('routines')}
                className="mt-3 rounded-xl bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-orange-400 hover:bg-neutral-800"
              >
                Create a Routine Template
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {state.routines.map((routine) => (
                <div
                  key={routine.id}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 transition hover:border-neutral-700"
                >
                  <div>
                    <h3 className="text-base font-bold text-white">{routine.name}</h3>
                    {routine.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-neutral-400">
                        {routine.description}
                      </p>
                    )}
                    <ul className="mt-3 space-y-1 text-xs text-neutral-300">
                      {routine.exercises.slice(0, 4).map((re) => {
                        const def = exerciseMap.get(re.exerciseId);
                        return (
                          <li key={re.id} className="flex items-center justify-between gap-2">
                            <span className="truncate">{def?.name ?? 'Exercise'}</span>
                            <span className="shrink-0 text-neutral-500 tabular-nums">
                              {re.targetSets}×{re.targetReps}
                            </span>
                          </li>
                        );
                      })}
                      {routine.exercises.length > 4 && (
                        <li className="text-neutral-500">
                          +{routine.exercises.length - 4} more exercises
                        </li>
                      )}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => startWorkoutFromRoutine(routine.id)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500/15 py-2.5 text-xs font-bold text-orange-400 transition hover:bg-orange-500 hover:text-black"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Start Routine</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Repeat Recent */}
        {state.sessions.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-white uppercase">
              <RotateCcw className="h-4 w-4 text-orange-400" />
              Repeat a Recent Session
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {state.sessions.slice(0, 4).map((session) => (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => repeatWorkoutSession(session.id)}
                  className="flex items-center justify-between rounded-xl border border-neutral-800 bg-[#0D0D0D] px-4 py-3 text-left transition hover:border-orange-500"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">
                      {session.name}
                    </div>
                    <div className="mt-0.5 text-xs text-neutral-400 tabular-nums">
                      {session.exercises.length} exercises •{' '}
                      {formatVolumeCompact(getSessionVolumeKg(session), unit)}
                    </div>
                  </div>
                  <span className="ml-3 shrink-0 rounded-lg bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-400">
                    Repeat
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const handleOpenFinish = () => {
    setFinishNotes(active.notes ?? '');
    setSaveAsRoutineFlag(!active.routineId && active.exercises.length > 0);
    setShareSocialFlag(state.settings.autoShareSocial);
    setFinishPhotoUrl(null);
    setShowFinishModal(true);
  };

  const handleConfirmFinish = () => {
    const saved = finishActiveWorkout(finishNotes);
    if (saved && saveAsRoutineFlag) {
      saveSessionAsRoutine(saved.id, saved.name);
    }
    if (saved && shareSocialFlag) {
      queueWorkoutForSocial(saved, finishPhotoUrl);
    }
    setFinishPhotoUrl(null);
    setShowFinishModal(false);
    setActiveTab('dashboard');
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Sticky Active Workout Bar */}
      <div className="sticky top-0 z-20 -mx-3 border-b border-neutral-800 bg-black/95 px-3 py-3 sm:mx-0 sm:rounded-2xl sm:border sm:px-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={active.name}
              onChange={(e) => updateActiveWorkoutName(e.target.value)}
              aria-label="Workout name"
              className="w-full truncate rounded-lg bg-transparent text-base font-extrabold text-white focus:bg-[#0D0D0D] focus:px-2 focus:outline-none sm:text-lg"
            />
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400 tabular-nums">
              <span className="inline-flex items-center gap-1 text-orange-400 font-semibold">
                <Clock className="h-3.5 w-3.5" />
                {formatDurationClock(elapsedSeconds)}
              </span>
              <span>Volume: {formatVolumeCompact(activeStats.volumeKg, unit)}</span>
              <span className="inline-flex items-center gap-1 text-orange-400 font-semibold">
                <Flame className="h-3 w-3" />
                ~{activeStats.calories} kcal
              </span>
              <span>Sets: {activeStats.completedSets}</span>
              {activeStats.prCount > 0 && (
                <span className="inline-flex items-center gap-1 text-white font-bold">
                  <Trophy className="h-3 w-3 text-orange-400" />
                  {activeStats.prCount} PR{activeStats.prCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Manual Rest Timer Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowTimerPresets((v) => !v)}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 text-xs font-bold text-orange-400 transition hover:bg-orange-500/25"
              >
                <Timer className="h-4 w-4" />
                <span>Rest</span>
              </button>

              {showTimerPresets && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-neutral-700 bg-[#0D0D0D] p-2 z-30">
                  <div className="mb-1.5 px-1 text-[11px] font-semibold text-neutral-400">
                    Start Rest Timer
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[45, 60, 90, 120, 150, 180].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          startRestTimer(sec);
                          setShowTimerPresets(false);
                        }}
                        className="rounded-lg bg-[#1A1A1A] py-1.5 text-xs font-bold text-white hover:bg-orange-500 hover:text-black tabular-nums"
                      >
                        {sec < 60 ? `${sec}s` : `${sec / 60}m`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!confirmDiscard ? (
              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                className="flex h-9 items-center justify-center rounded-xl border border-neutral-700 bg-[#0D0D0D] px-3 text-xs font-semibold text-neutral-300 hover:border-orange-500 hover:text-orange-400"
              >
                Discard
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-xl border border-orange-500 bg-orange-500/15 px-2 py-1">
                <button
                  type="button"
                  onClick={() => {
                    discardActiveWorkout();
                    setConfirmDiscard(false);
                  }}
                  className="text-xs font-bold text-orange-400 hover:text-orange-300 px-1.5"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="text-neutral-400 hover:text-white"
                  aria-label="Cancel discard"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenFinish}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-orange-500 px-4 text-xs font-extrabold text-black transition hover:bg-orange-400 active:scale-95"
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>Finish</span>
            </button>
          </div>
        </div>
      </div>

      {/* Exercises List */}
      {active.exercises.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-8 text-center">
          <Dumbbell className="mx-auto h-10 w-10 text-neutral-600" />
          <h2 className="mt-3 text-base font-bold text-white">No exercises added yet</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Add your first exercise to start logging sets, reps, and weights.
          </p>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-extrabold text-black transition hover:bg-orange-400"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Exercise</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {active.exercises.map((wEx) => {
            const def = exerciseMap.get(wEx.exerciseId);
            const pr = historicalPRs.get(wEx.exerciseId);

            return (
              <div
                key={wEx.id}
                className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-3.5 sm:p-4"
              >
                {/* Exercise Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <ExerciseAnimation
                      exerciseId={wEx.exerciseId}
                      muscleGroup={def?.muscleGroup}
                      exerciseName={def?.name}
                      size="sm"
                      onClick={def ? () => setFormGuideExercise(def) : undefined}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-white">
                        {def?.name ?? 'Exercise'}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                        <span>{def?.muscleGroup}</span>
                        <span>•</span>
                        <span>{def?.equipment}</span>
                        {pr && pr.maxWeightKg > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-orange-400 tabular-nums">
                              PR: {kgToDisplay(pr.maxWeightKg, unit)} {unit}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center rounded-lg border border-neutral-700 bg-black px-2 py-1">
                      <Timer className="mr-1 h-3.5 w-3.5 text-orange-400" />
                      <select
                        value={wEx.restSeconds}
                        onChange={(e) =>
                          updateExerciseRestSeconds(wEx.id, Number(e.target.value))
                        }
                        aria-label={`Rest duration for ${def?.name ?? 'exercise'}`}
                        className="bg-transparent text-xs font-semibold text-white focus:outline-none tabular-nums"
                      >
                        {REST_OPTIONS.map((sec) => (
                          <option key={sec} value={sec} className="bg-[#0D0D0D]">
                            {sec}s rest
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeExerciseFromActiveWorkout(wEx.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-800 hover:text-orange-400"
                      title="Remove exercise"
                      aria-label={`Remove ${def?.name ?? 'exercise'}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Sets Table */}
                <div className="mt-3.5">
                  <div className="grid grid-cols-[40px_1fr_76px_64px_44px] items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase sm:grid-cols-[48px_1fr_104px_88px_48px] sm:gap-2">
                    <div className="text-center">Set</div>
                    <div>Previous</div>
                    <div className="text-center">{unit}</div>
                    <div className="text-center">Reps</div>
                    <div className="text-center">Done</div>
                  </div>

                  <div className="space-y-1.5">
                    {wEx.sets.map((set, idx) => {
                      const prevPerf = getPreviousSetPerformance(
                        state.sessions,
                        wEx.exerciseId,
                        idx
                      );
                      const displayWeight = kgToDisplay(set.weightKg, unit);
                      const isPR =
                        set.completed &&
                        !set.isWarmup &&
                        pr &&
                        pr.maxWeightKg > 0 &&
                        set.weightKg > 0 &&
                        set.reps > 0 &&
                        (set.weightKg > pr.maxWeightKg ||
                          calculateEpley1RM(set.weightKg, set.reps) > pr.maxEstimated1RMKg * 1.001);

                      return (
                        <div
                          key={set.id}
                          className={`grid grid-cols-[40px_1fr_76px_64px_44px] items-center gap-1.5 rounded-xl px-1 py-1.5 transition sm:grid-cols-[48px_1fr_104px_88px_48px] sm:gap-2 ${
                            set.completed
                              ? 'border border-orange-500/40 bg-orange-500/10'
                              : 'border border-transparent bg-black'
                          }`}
                        >
                          {/* Set # / Warmup Toggle */}
                          <button
                            type="button"
                            onClick={() =>
                              updateSet(wEx.id, set.id, { isWarmup: !set.isWarmup })
                            }
                            title="Tap to toggle Warmup (W) / Working set"
                            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums transition ${
                              set.isWarmup
                                ? 'bg-white text-black'
                                : set.completed
                                  ? 'bg-orange-500/20 text-orange-400'
                                  : 'bg-[#1A1A1A] text-neutral-300'
                            }`}
                          >
                            {set.isWarmup ? 'W' : set.setNumber}
                          </button>

                          {/* Previous Hint (tap to copy) */}
                          <div className="flex min-w-0 items-center gap-1.5">
                            {prevPerf ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSet(wEx.id, set.id, {
                                    weightKg: prevPerf.weightKg,
                                    reps: prevPerf.reps,
                                  })
                                }
                                className="truncate rounded-md px-1.5 py-1 text-left text-xs text-neutral-400 tabular-nums transition hover:bg-neutral-800 hover:text-white"
                                title="Tap to fill previous weight & reps"
                              >
                                {kgToDisplay(prevPerf.weightKg, unit)}×{prevPerf.reps}
                              </button>
                            ) : (
                              <span className="px-1.5 text-xs text-neutral-600">—</span>
                            )}
                            {isPR && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-orange-500 px-1.5 py-0.5 text-[10px] font-extrabold text-black">
                                <Flame className="h-2.5 w-2.5" />
                                PR
                              </span>
                            )}
                          </div>

                          {/* Weight Input */}
                          <input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            min="0"
                            value={displayWeight === 0 ? '' : displayWeight}
                            placeholder="0"
                            onChange={(e) => {
                              const raw = e.target.value;
                              const num = raw === '' ? 0 : parseFloat(raw);
                              updateSet(wEx.id, set.id, {
                                weightKg: displayToKg(Number.isNaN(num) ? 0 : num, unit),
                              });
                            }}
                            aria-label={`Set ${set.setNumber} weight in ${unit}`}
                            className="h-10 w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] text-center text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
                          />

                          {/* Reps Input */}
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={set.reps === 0 ? '' : set.reps}
                            placeholder="0"
                            onChange={(e) => {
                              const raw = e.target.value;
                              const num = raw === '' ? 0 : parseInt(raw, 10);
                              updateSet(wEx.id, set.id, {
                                reps: Number.isNaN(num) ? 0 : Math.max(0, num),
                              });
                            }}
                            aria-label={`Set ${set.setNumber} reps`}
                            className="h-10 w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] text-center text-sm font-bold text-white tabular-nums placeholder-neutral-600 focus:border-orange-500 focus:outline-none"
                          />

                          {/* Complete Set Button */}
                          <button
                            type="button"
                            onClick={() => toggleSetComplete(wEx.id, set.id)}
                            aria-label={`Mark set ${set.setNumber} ${
                              set.completed ? 'incomplete' : 'complete'
                            }`}
                            className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition active:scale-90 ${
                              set.completed
                                ? 'bg-orange-500 text-black'
                                : 'border border-neutral-700 bg-[#1A1A1A] text-neutral-400 hover:border-orange-500 hover:text-orange-400'
                            }`}
                          >
                            <Check className="h-4.5 w-4.5 stroke-[2.5]" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add / Remove Set Row */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => addSetToExercise(wEx.id)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-black py-2 text-xs font-bold text-white transition hover:border-neutral-600 hover:bg-[#1A1A1A]"
                    >
                      <Plus className="h-3.5 w-3.5 text-orange-400" />
                      <span>Add Set</span>
                    </button>
                    {wEx.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          removeSetFromExercise(wEx.id, wEx.sets[wEx.sets.length - 1].id)
                        }
                        className="rounded-xl border border-neutral-800 bg-black px-3 py-2 text-xs font-semibold text-neutral-400 transition hover:border-orange-500 hover:text-orange-400"
                      >
                        - Set
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Exercise & Notes */}
      {active.exercises.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-orange-500/50 bg-orange-500/10 py-3.5 text-sm font-bold text-orange-400 transition hover:bg-orange-500/20"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Exercise</span>
          </button>

          <textarea
            value={active.notes ?? ''}
            onChange={(e) => updateActiveWorkoutNotes(e.target.value)}
            placeholder="Session notes (how did lifts feel, cues for next time)..."
            rows={2}
            className="w-full rounded-2xl border border-neutral-800 bg-[#0D0D0D] px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
          />
        </div>
      )}

      {/* Exercise Picker Modal */}
      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(ex) => addExerciseToActiveWorkout(ex.id)}
        alreadyAddedIds={active.exercises.map((e) => e.exerciseId)}
      />

      <ExerciseFormModal
        exercise={formGuideExercise}
        onClose={() => setFormGuideExercise(null)}
      />

      {/* Finish Workout Summary Modal */}
      {showFinishModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Finish Workout Summary"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">Finish Workout?</h2>
                <p className="text-xs text-neutral-400">{active.name}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border border-neutral-800 bg-black p-3 text-center">
                <div className="text-[11px] text-neutral-400">Duration</div>
                <div className="mt-0.5 tabular-nums text-sm font-extrabold text-white">
                  {formatDurationClock(elapsedSeconds)}
                </div>
              </div>
              <div className="rounded-xl border border-neutral-800 bg-black p-3 text-center">
                <div className="text-[11px] text-neutral-400">Volume</div>
                <div className="mt-0.5 tabular-nums text-sm font-extrabold text-orange-400">
                  {formatVolumeCompact(activeStats.volumeKg, unit)}
                </div>
              </div>
              <div className="rounded-xl border border-neutral-800 bg-black p-3 text-center">
                <div className="text-[11px] text-neutral-400">Burned</div>
                <div className="mt-0.5 tabular-nums text-sm font-extrabold text-orange-400">
                  ~{activeStats.calories} kcal
                </div>
              </div>
              <div className="rounded-xl border border-neutral-800 bg-black p-3 text-center">
                <div className="text-[11px] text-neutral-400">Sets</div>
                <div className="mt-0.5 tabular-nums text-sm font-extrabold text-white">
                  {activeStats.completedSets}
                </div>
              </div>
            </div>

            {activeStats.completedSets === 0 && (
              <p className="mt-3 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 py-2 text-xs text-orange-300">
                Tip: Tap the checkmark on sets you completed so they count toward volume & PRs.
              </p>
            )}

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-neutral-300">
                Workout Notes
              </label>
              <textarea
                value={finishNotes}
                onChange={(e) => setFinishNotes(e.target.value)}
                rows={2}
                placeholder="Optional notes..."
                className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            {active.exercises.length > 0 && (
              <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-800 bg-black px-3 py-2.5 text-xs text-neutral-200">
                <input
                  type="checkbox"
                  checked={saveAsRoutineFlag}
                  onChange={(e) => setSaveAsRoutineFlag(e.target.checked)}
                  className="h-4 w-4 accent-orange-500"
                />
                <span>Also save this workout as a reusable Routine Template</span>
              </label>
            )}

            <label className="mt-2 flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-800 bg-black px-3 py-2.5 text-xs text-neutral-200">
              <input
                type="checkbox"
                checked={shareSocialFlag}
                onChange={(e) => setShareSocialFlag(e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              <span>Share to Social Feed (auto-posts as soon as online)</span>
            </label>

            {shareSocialFlag && (
              <div className="mt-3 rounded-xl border border-neutral-800 bg-[#121212] p-3">
                <div className="mb-2 text-[11px] font-bold tracking-wide text-neutral-300 uppercase">
                  Workout Photo (Optional)
                </div>
                <WorkoutPhotoPicker
                  photoDataUrl={finishPhotoUrl}
                  onChange={setFinishPhotoUrl}
                  compact
                />
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="rounded-xl px-4 py-2.5 text-xs font-semibold text-neutral-300 hover:bg-neutral-800"
              >
                Keep Logging
              </button>
              <button
                type="button"
                onClick={handleConfirmFinish}
                className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold text-black transition hover:bg-orange-400"
              >
                <Save className="h-4 w-4" />
                <span>Save Workout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
