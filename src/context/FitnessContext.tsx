import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  AppTab,
  EquipmentType,
  ExerciseDefinition,
  MuscleGroup,
  PersistedFitnessState,
  RestTimerState,
  RoutineExercise,
  RoutineTemplate,
  UserProfile,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
} from '../types/fitness';
import {
  createDemoState,
  createEmptyState,
  exportFitnessBackup,
  importFitnessBackup,
  loadFitnessState,
  saveFitnessState,
} from '../utils/storage';
import { getPreviousSetPerformance } from '../utils/metrics';
import { playRestCompleteSound, triggerHapticPulse } from '../utils/sound';

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface FitnessContextValue {
  state: PersistedFitnessState;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  restTimer: RestTimerState;

  // Workout Logger Actions
  startBlankWorkout: (name?: string) => void;
  startWorkoutFromRoutine: (routineId: string) => void;
  repeatWorkoutSession: (sessionId: string) => void;
  updateActiveWorkoutName: (name: string) => void;
  updateActiveWorkoutNotes: (notes: string) => void;
  addExerciseToActiveWorkout: (exerciseId: string) => void;
  removeExerciseFromActiveWorkout: (workoutExerciseId: string) => void;
  updateExerciseRestSeconds: (workoutExerciseId: string, seconds: number) => void;
  addSetToExercise: (workoutExerciseId: string) => void;
  removeSetFromExercise: (workoutExerciseId: string, setId: string) => void;
  updateSet: (
    workoutExerciseId: string,
    setId: string,
    patch: Partial<Pick<WorkoutSet, 'weightKg' | 'reps' | 'isWarmup'>>
  ) => void;
  toggleSetComplete: (workoutExerciseId: string, setId: string) => void;
  finishActiveWorkout: (notes?: string) => WorkoutSession | null;
  discardActiveWorkout: () => void;

  // Rest Timer Actions
  startRestTimer: (seconds: number, exerciseName?: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  togglePauseRestTimer: () => void;
  stopRestTimer: () => void;

  // Exercise Library Actions
  createCustomExercise: (
    name: string,
    muscleGroup: MuscleGroup,
    equipment: EquipmentType
  ) => ExerciseDefinition;

  // Routine Actions
  saveRoutine: (routine: {
    id?: string;
    name: string;
    description: string;
    exercises: Array<Omit<RoutineExercise, 'id'> & { id?: string }>;
  }) => RoutineTemplate;
  duplicateRoutine: (routineId: string) => RoutineTemplate | null;
  deleteRoutine: (routineId: string) => void;
  saveSessionAsRoutine: (sessionId: string, routineName?: string) => RoutineTemplate | null;

  // History Actions
  updateWorkoutSession: (updatedSession: WorkoutSession) => void;
  deleteWorkoutSession: (sessionId: string) => void;

  // Profile & Settings Actions
  saveProfile: (profile: Omit<UserProfile, 'updatedAt'>) => void;
  setTutorialCompleted: (completed: boolean) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => void;
  resetDemoData: () => void;
  clearAllData: () => void;
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

const INITIAL_TIMER: RestTimerState = {
  isActive: false,
  isPaused: false,
  totalSeconds: 90,
  remainingSeconds: 0,
  endTimeMs: null,
  exerciseName: undefined,
};

export const FitnessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedFitnessState>(() => loadFitnessState());
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [restTimer, setRestTimer] = useState<RestTimerState>(INITIAL_TIMER);

  // Persist to localStorage whenever state changes
  useEffect(() => {
    saveFitnessState(state);
  }, [state]);

  // Timestamp-accurate rest timer ticker
  useEffect(() => {
    if (!restTimer.isActive || restTimer.isPaused || !restTimer.endTimeMs) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((restTimer.endTimeMs! - Date.now()) / 1000));
      if (remaining <= 0) {
        if (state.settings.soundEnabled) {
          playRestCompleteSound();
        }
        if (state.settings.hapticsEnabled) {
          triggerHapticPulse();
        }
        setRestTimer(INITIAL_TIMER);
      } else {
        setRestTimer((prev) =>
          prev.remainingSeconds === remaining ? prev : { ...prev, remainingSeconds: remaining }
        );
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [
    restTimer.isActive,
    restTimer.isPaused,
    restTimer.endTimeMs,
    state.settings.soundEnabled,
    state.settings.hapticsEnabled,
  ]);

  const startRestTimer = useCallback((seconds: number, exerciseName?: string) => {
    const safeSec = Math.max(5, Math.round(seconds));
    setRestTimer({
      isActive: true,
      isPaused: false,
      totalSeconds: safeSec,
      remainingSeconds: safeSec,
      endTimeMs: Date.now() + safeSec * 1000,
      exerciseName,
    });
  }, []);

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    setRestTimer((prev) => {
      if (!prev.isActive) return prev;
      const nextRemaining = Math.max(5, prev.remainingSeconds + deltaSeconds);
      const nextTotal = Math.max(nextRemaining, prev.totalSeconds + (deltaSeconds > 0 ? deltaSeconds : 0));
      return {
        ...prev,
        remainingSeconds: nextRemaining,
        totalSeconds: nextTotal,
        endTimeMs: prev.isPaused ? null : Date.now() + nextRemaining * 1000,
      };
    });
  }, []);

  const togglePauseRestTimer = useCallback(() => {
    setRestTimer((prev) => {
      if (!prev.isActive) return prev;
      if (prev.isPaused) {
        return {
          ...prev,
          isPaused: false,
          endTimeMs: Date.now() + prev.remainingSeconds * 1000,
        };
      }
      const remaining = prev.endTimeMs
        ? Math.max(1, Math.ceil((prev.endTimeMs - Date.now()) / 1000))
        : prev.remainingSeconds;
      return {
        ...prev,
        isPaused: true,
        remainingSeconds: remaining,
        endTimeMs: null,
      };
    });
  }, []);

  const stopRestTimer = useCallback(() => {
    setRestTimer(INITIAL_TIMER);
  }, []);

  const startBlankWorkout = useCallback((name?: string) => {
    const nowIso = new Date().toISOString();
    const defaultName =
      name?.trim() ||
      `Workout — ${new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}`;

    setState((prev) => ({
      ...prev,
      activeWorkout: {
        id: uid('wo'),
        name: defaultName,
        startedAt: nowIso,
        durationSeconds: 0,
        exercises: [],
      },
    }));
    setActiveTab('workout');
  }, []);

  const startWorkoutFromRoutine = useCallback((routineId: string) => {
    setState((prev) => {
      const routine = prev.routines.find((r) => r.id === routineId);
      if (!routine) return prev;

      const nowIso = new Date().toISOString();
      const exercises: WorkoutExercise[] = routine.exercises.map((re) => {
        const sets: WorkoutSet[] = Array.from({ length: Math.max(1, re.targetSets) }, (_, idx) => {
          const lastPerf = getPreviousSetPerformance(prev.sessions, re.exerciseId, idx);
          return {
            id: uid('set'),
            setNumber: idx + 1,
            weightKg: lastPerf?.weightKg ?? re.targetWeightKg ?? 0,
            reps: lastPerf?.reps ?? re.targetReps ?? 8,
            completed: false,
          };
        });
        return {
          id: uid('wex'),
          exerciseId: re.exerciseId,
          restSeconds: re.restSeconds || prev.settings.defaultRestSeconds,
          sets,
        };
      });

      const updatedRoutines = prev.routines.map((r) =>
        r.id === routineId ? { ...r, lastUsedAt: nowIso } : r
      );

      return {
        ...prev,
        routines: updatedRoutines,
        activeWorkout: {
          id: uid('wo'),
          name: routine.name,
          routineId: routine.id,
          startedAt: nowIso,
          durationSeconds: 0,
          exercises,
        },
      };
    });
    setActiveTab('workout');
  }, []);

  const repeatWorkoutSession = useCallback((sessionId: string) => {
    setState((prev) => {
      const source = prev.sessions.find((s) => s.id === sessionId);
      if (!source) return prev;
      const nowIso = new Date().toISOString();

      const exercises: WorkoutExercise[] = source.exercises.map((ex) => ({
        id: uid('wex'),
        exerciseId: ex.exerciseId,
        restSeconds: ex.restSeconds || prev.settings.defaultRestSeconds,
        sets: ex.sets.map((s, idx) => ({
          id: uid('set'),
          setNumber: idx + 1,
          weightKg: s.weightKg,
          reps: s.reps,
          completed: false,
          isWarmup: s.isWarmup,
        })),
      }));

      return {
        ...prev,
        activeWorkout: {
          id: uid('wo'),
          name: source.name,
          routineId: source.routineId,
          startedAt: nowIso,
          durationSeconds: 0,
          exercises,
        },
      };
    });
    setActiveTab('workout');
  }, []);

  const updateActiveWorkoutName = useCallback((name: string) => {
    setState((prev) =>
      prev.activeWorkout
        ? { ...prev, activeWorkout: { ...prev.activeWorkout, name } }
        : prev
    );
  }, []);

  const updateActiveWorkoutNotes = useCallback((notes: string) => {
    setState((prev) =>
      prev.activeWorkout
        ? { ...prev, activeWorkout: { ...prev.activeWorkout, notes } }
        : prev
    );
  }, []);

  const addExerciseToActiveWorkout = useCallback((exerciseId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      const lastPerf = getPreviousSetPerformance(prev.sessions, exerciseId, 0);
      const newExercise: WorkoutExercise = {
        id: uid('wex'),
        exerciseId,
        restSeconds: prev.settings.defaultRestSeconds,
        sets: [
          {
            id: uid('set'),
            setNumber: 1,
            weightKg: lastPerf?.weightKg ?? 0,
            reps: lastPerf?.reps ?? 10,
            completed: false,
          },
          {
            id: uid('set'),
            setNumber: 2,
            weightKg: lastPerf?.weightKg ?? 0,
            reps: lastPerf?.reps ?? 10,
            completed: false,
          },
          {
            id: uid('set'),
            setNumber: 3,
            weightKg: lastPerf?.weightKg ?? 0,
            reps: lastPerf?.reps ?? 10,
            completed: false,
          },
        ],
      };

      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: [...prev.activeWorkout.exercises, newExercise],
        },
      };
    });
  }, []);

  const removeExerciseFromActiveWorkout = useCallback((workoutExerciseId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.filter((e) => e.id !== workoutExerciseId),
        },
      };
    });
  }, []);

  const updateExerciseRestSeconds = useCallback((workoutExerciseId: string, seconds: number) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((e) =>
            e.id === workoutExerciseId ? { ...e, restSeconds: seconds } : e
          ),
        },
      };
    });
  }, []);

  const addSetToExercise = useCallback((workoutExerciseId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((ex) => {
            if (ex.id !== workoutExerciseId) return ex;
            const lastSet = ex.sets[ex.sets.length - 1];
            const nextSet: WorkoutSet = {
              id: uid('set'),
              setNumber: ex.sets.length + 1,
              weightKg: lastSet?.weightKg ?? 0,
              reps: lastSet?.reps ?? 10,
              completed: false,
            };
            return { ...ex, sets: [...ex.sets, nextSet] };
          }),
        },
      };
    });
  }, []);

  const removeSetFromExercise = useCallback((workoutExerciseId: string, setId: string) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((ex) => {
            if (ex.id !== workoutExerciseId) return ex;
            const filtered = ex.sets
              .filter((s) => s.id !== setId)
              .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
            return { ...ex, sets: filtered };
          }),
        },
      };
    });
  }, []);

  const updateSet = useCallback(
    (
      workoutExerciseId: string,
      setId: string,
      patch: Partial<Pick<WorkoutSet, 'weightKg' | 'reps' | 'isWarmup'>>
    ) => {
      setState((prev) => {
        if (!prev.activeWorkout) return prev;
        return {
          ...prev,
          activeWorkout: {
            ...prev.activeWorkout,
            exercises: prev.activeWorkout.exercises.map((ex) => {
              if (ex.id !== workoutExerciseId) return ex;
              return {
                ...ex,
                sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
              };
            }),
          },
        };
      });
    },
    []
  );

  const toggleSetComplete = useCallback(
    (workoutExerciseId: string, setId: string) => {
      if (!state.activeWorkout) return;
      const targetEx = state.activeWorkout.exercises.find((e) => e.id === workoutExerciseId);
      const targetSet = targetEx?.sets.find((s) => s.id === setId);
      if (!targetEx || !targetSet) return;

      const nextCompleted = !targetSet.completed;
      const def = state.exercises.find((d) => d.id === targetEx.exerciseId);

      setState((prev) => {
        if (!prev.activeWorkout) return prev;
        return {
          ...prev,
          activeWorkout: {
            ...prev.activeWorkout,
            exercises: prev.activeWorkout.exercises.map((ex) => {
              if (ex.id !== workoutExerciseId) return ex;
              return {
                ...ex,
                sets: ex.sets.map((s) =>
                  s.id === setId ? { ...s, completed: nextCompleted } : s
                ),
              };
            }),
          },
        };
      });

      if (nextCompleted && state.settings.autoStartRestTimer) {
        startRestTimer(
          targetEx.restSeconds || state.settings.defaultRestSeconds,
          def?.name
        );
      }
    },
    [state.activeWorkout, state.exercises, state.settings.autoStartRestTimer, state.settings.defaultRestSeconds, startRestTimer]
  );

  const finishActiveWorkout = useCallback((notes?: string): WorkoutSession | null => {
    if (!state.activeWorkout) return null;
    const now = new Date();
    const startedMs = new Date(state.activeWorkout.startedAt).getTime();
    const durationSeconds = Math.max(
      60,
      Math.round((now.getTime() - (Number.isNaN(startedMs) ? now.getTime() : startedMs)) / 1000)
    );

    const cleanedExercises = state.activeWorkout.exercises
      .map((ex) => ({
        ...ex,
        sets: ex.sets.filter((s) => s.completed),
      }))
      .filter((ex) => ex.sets.length > 0);

    const savedSession: WorkoutSession = {
      ...state.activeWorkout,
      name: state.activeWorkout.name.trim() || 'Workout Session',
      completedAt: now.toISOString(),
      durationSeconds,
      notes: notes !== undefined ? notes : state.activeWorkout.notes,
      exercises:
        cleanedExercises.length > 0 ? cleanedExercises : state.activeWorkout.exercises,
    };

    setState((prev) => ({
      ...prev,
      activeWorkout: null,
      sessions: [savedSession, ...prev.sessions],
    }));

    stopRestTimer();
    return savedSession;
  }, [state.activeWorkout, stopRestTimer]);

  const discardActiveWorkout = useCallback(() => {
    setState((prev) => ({ ...prev, activeWorkout: null }));
    stopRestTimer();
  }, [stopRestTimer]);

  const createCustomExercise = useCallback(
    (name: string, muscleGroup: MuscleGroup, equipment: EquipmentType): ExerciseDefinition => {
      const created: ExerciseDefinition = {
        id: uid('ex-custom'),
        name: name.trim(),
        muscleGroup,
        equipment,
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        exercises: [created, ...prev.exercises],
      }));
      return created;
    },
    []
  );

  const saveRoutine = useCallback(
    (input: {
      id?: string;
      name: string;
      description: string;
      exercises: Array<Omit<RoutineExercise, 'id'> & { id?: string }>;
    }): RoutineTemplate => {
      const nowIso = new Date().toISOString();
      const existing = input.id ? state.routines.find((r) => r.id === input.id) : undefined;
      const normalizedExercises: RoutineExercise[] = input.exercises.map((ex) => ({
        id: ex.id || uid('re'),
        exerciseId: ex.exerciseId,
        targetSets: Math.max(1, ex.targetSets),
        targetReps: Math.max(1, ex.targetReps),
        targetWeightKg: ex.targetWeightKg,
        restSeconds: Math.max(15, ex.restSeconds || state.settings.defaultRestSeconds),
      }));

      const resultRoutine: RoutineTemplate = existing
        ? {
            ...existing,
            name: input.name.trim() || 'Untitled Routine',
            description: input.description.trim(),
            exercises: normalizedExercises,
            updatedAt: nowIso,
          }
        : {
            id: uid('routine'),
            name: input.name.trim() || 'Untitled Routine',
            description: input.description.trim(),
            exercises: normalizedExercises,
            createdAt: nowIso,
            updatedAt: nowIso,
          };

      setState((prev) => ({
        ...prev,
        routines: existing
          ? prev.routines.map((r) => (r.id === existing.id ? resultRoutine : r))
          : [resultRoutine, ...prev.routines],
      }));

      return resultRoutine;
    },
    [state.routines, state.settings.defaultRestSeconds]
  );

  const duplicateRoutine = useCallback((routineId: string): RoutineTemplate | null => {
    const src = state.routines.find((r) => r.id === routineId);
    if (!src) return null;
    const nowIso = new Date().toISOString();
    const copy: RoutineTemplate = {
      ...src,
      id: uid('routine'),
      name: `${src.name} (Copy)`,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastUsedAt: undefined,
      exercises: src.exercises.map((e) => ({ ...e, id: uid('re') })),
    };
    setState((prev) => ({
      ...prev,
      routines: [copy, ...prev.routines],
    }));
    return copy;
  }, [state.routines]);

  const deleteRoutine = useCallback((routineId: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.filter((r) => r.id !== routineId),
    }));
  }, []);

  const saveSessionAsRoutine = useCallback(
    (sessionId: string, routineName?: string): RoutineTemplate | null => {
      const session = state.sessions.find((s) => s.id === sessionId);
      if (!session) return null;
      const nowIso = new Date().toISOString();
      const created: RoutineTemplate = {
        id: uid('routine'),
        name: routineName?.trim() || session.name,
        description: `Saved from workout on ${new Date(session.completedAt ?? session.startedAt).toLocaleDateString()}`,
        createdAt: nowIso,
        updatedAt: nowIso,
        exercises: session.exercises.map((ex) => {
          const workingSets = ex.sets.filter((s) => !s.isWarmup);
          const firstSet = workingSets[0] ?? ex.sets[0];
          return {
            id: uid('re'),
            exerciseId: ex.exerciseId,
            targetSets: Math.max(1, workingSets.length || ex.sets.length || 3),
            targetReps: firstSet?.reps || 10,
            targetWeightKg: firstSet?.weightKg,
            restSeconds: ex.restSeconds || state.settings.defaultRestSeconds,
          };
        }),
      };
      setState((prev) => ({
        ...prev,
        routines: [created, ...prev.routines],
      }));
      return created;
    },
    [state.sessions, state.settings.defaultRestSeconds]
  );

  const updateWorkoutSession = useCallback((updatedSession: WorkoutSession) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === updatedSession.id ? updatedSession : s
      ),
    }));
  }, []);

  const deleteWorkoutSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  const saveProfile = useCallback((profileInput: Omit<UserProfile, 'updatedAt'>) => {
    const saved: UserProfile = {
      ...profileInput,
      name: profileInput.name?.trim() || undefined,
      age: Math.max(10, Math.min(120, Math.round(profileInput.age))),
      heightCm: Math.max(80, Math.min(260, Math.round(profileInput.heightCm * 10) / 10)),
      weightKg: Math.max(25, Math.min(350, Math.round(profileInput.weightKg * 10) / 10)),
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      profile: saved,
    }));
  }, []);

  const setTutorialCompleted = useCallback((completed: boolean) => {
    setState((prev) => ({
      ...prev,
      tutorialCompleted: completed,
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const exportBackupJson = useCallback(() => exportFitnessBackup(state), [state]);

  const importBackupJson = useCallback((jsonText: string) => {
    const imported = importFitnessBackup(jsonText);
    setState(imported);
  }, []);

  const resetDemoData = useCallback(() => {
    setState(createDemoState());
    stopRestTimer();
  }, [stopRestTimer]);

  const clearAllData = useCallback(() => {
    setState((prev) => createEmptyState(prev.settings));
    stopRestTimer();
  }, [stopRestTimer]);

  const value = useMemo<FitnessContextValue>(
    () => ({
      state,
      activeTab,
      setActiveTab,
      restTimer,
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
      adjustRestTimer,
      togglePauseRestTimer,
      stopRestTimer,
      createCustomExercise,
      saveRoutine,
      duplicateRoutine,
      deleteRoutine,
      saveSessionAsRoutine,
      updateWorkoutSession,
      deleteWorkoutSession,
      saveProfile,
      setTutorialCompleted,
      updateSettings,
      exportBackupJson,
      importBackupJson,
      resetDemoData,
      clearAllData,
    }),
    [
      state,
      activeTab,
      restTimer,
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
      adjustRestTimer,
      togglePauseRestTimer,
      stopRestTimer,
      createCustomExercise,
      saveRoutine,
      duplicateRoutine,
      deleteRoutine,
      saveSessionAsRoutine,
      updateWorkoutSession,
      deleteWorkoutSession,
      saveProfile,
      setTutorialCompleted,
      updateSettings,
      exportBackupJson,
      importBackupJson,
      resetDemoData,
      clearAllData,
    ]
  );

  return <FitnessContext.Provider value={value}>{children}</FitnessContext.Provider>;
};

export function useFitness(): FitnessContextValue {
  const ctx = useContext(FitnessContext);
  if (!ctx) {
    throw new Error('useFitness must be used inside a FitnessProvider');
  }
  return ctx;
}
