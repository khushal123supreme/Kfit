import { DEFAULT_EXERCISES } from '../data/exercises';
import { createStarterRoutines } from '../data/seedData';
import {
  AppSettings,
  ExerciseDefinition,
  PersistedFitnessState,
  RoutineTemplate,
  UserProfile,
  WorkoutSession,
} from '../types/fitness';

export const STORAGE_KEY = 'kfit_v1_state';
export const CURRENT_SCHEMA_VERSION = 1;

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEFAULT_SETTINGS: AppSettings = {
  weightUnit: 'kg',
  weeklyGoal: 3,
  autoStartRestTimer: true,
  defaultRestSeconds: 90,
  soundEnabled: true,
  hapticsEnabled: true,
  autoShareSocial: true,
};

function mergeExercisesWithDefaults(saved: ExerciseDefinition[] | undefined): ExerciseDefinition[] {
  const byId = new Map<string, ExerciseDefinition>();
  for (const def of DEFAULT_EXERCISES) {
    byId.set(def.id, def);
  }
  if (Array.isArray(saved)) {
    for (const ex of saved) {
      if (ex && typeof ex.id === 'string' && typeof ex.name === 'string') {
        byId.set(ex.id, ex);
      }
    }
  }
  return Array.from(byId.values());
}

export function createDemoState(referenceDate: Date = new Date()): PersistedFitnessState {
  const nowIso = referenceDate.toISOString();
  return {
    version: CURRENT_SCHEMA_VERSION,
    profile: null,
    tutorialCompleted: false,
    exercises: [...DEFAULT_EXERCISES],
    routines: createStarterRoutines(nowIso),
    sessions: [],
    activeWorkout: null,
    settings: { ...DEFAULT_SETTINGS },
    seeded: true,
  };
}

export function createEmptyState(
  keepSettings?: Partial<AppSettings>,
  keepProfile: UserProfile | null = null
): PersistedFitnessState {
  return {
    version: CURRENT_SCHEMA_VERSION,
    profile: keepProfile,
    tutorialCompleted: false,
    exercises: [...DEFAULT_EXERCISES],
    routines: [],
    sessions: [],
    activeWorkout: null,
    settings: { ...DEFAULT_SETTINGS, ...keepSettings },
    seeded: false,
  };
}

function getBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function parseFitnessState(raw: string | null): PersistedFitnessState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedFitnessState>;
    if (!parsed || typeof parsed !== 'object') return null;

    const settings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
    };
    settings.weeklyGoal = Math.max(1, Math.min(7, Math.floor(settings.weeklyGoal || 3)));
    settings.defaultRestSeconds = Math.max(15, Math.min(600, Math.floor(settings.defaultRestSeconds || 90)));
    if (settings.weightUnit !== 'kg' && settings.weightUnit !== 'lbs') {
      settings.weightUnit = 'kg';
    }

    const routines: RoutineTemplate[] = Array.isArray(parsed.routines) ? parsed.routines : [];
    const sessions: WorkoutSession[] = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    const activeWorkout: WorkoutSession | null =
      parsed.activeWorkout && typeof parsed.activeWorkout === 'object'
        ? parsed.activeWorkout
        : null;

    const profile: UserProfile | null =
      parsed.profile &&
      typeof parsed.profile === 'object' &&
      typeof parsed.profile.heightCm === 'number' &&
      typeof parsed.profile.weightKg === 'number' &&
      typeof parsed.profile.age === 'number' &&
      parsed.profile.heightCm > 0 &&
      parsed.profile.weightKg > 0 &&
      parsed.profile.age > 0
        ? {
            name: typeof parsed.profile.name === 'string' ? parsed.profile.name : undefined,
            age: parsed.profile.age,
            heightCm: parsed.profile.heightCm,
            weightKg: parsed.profile.weightKg,
            sex:
              parsed.profile.sex === 'male' ||
              parsed.profile.sex === 'female' ||
              parsed.profile.sex === 'other'
                ? parsed.profile.sex
                : 'other',
            updatedAt:
              typeof parsed.profile.updatedAt === 'string'
                ? parsed.profile.updatedAt
                : new Date().toISOString(),
          }
        : null;

    return {
      version: CURRENT_SCHEMA_VERSION,
      profile,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      exercises: mergeExercisesWithDefaults(parsed.exercises),
      routines,
      sessions,
      activeWorkout,
      settings,
      seeded: Boolean(parsed.seeded),
    };
  } catch {
    return null;
  }
}

export function loadFitnessState(storage: StorageAdapter | null = getBrowserStorage()): PersistedFitnessState {
  if (!storage) return createDemoState();
  const raw = storage.getItem(STORAGE_KEY);
  const parsed = parseFitnessState(raw);
  if (parsed) return parsed;

  const initial = createDemoState();
  saveFitnessState(initial, storage);
  return initial;
}

export function saveFitnessState(
  state: PersistedFitnessState,
  storage: StorageAdapter | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function exportFitnessBackup(state: PersistedFitnessState): string {
  return JSON.stringify(
    {
      app: 'KFit',
      exportedAt: new Date().toISOString(),
      ...state,
    },
    null,
    2
  );
}

export function importFitnessBackup(jsonText: string): PersistedFitnessState {
  const parsed = parseFitnessState(jsonText);
  if (!parsed) {
    throw new Error('Invalid KFit backup file. Please select a valid JSON export.');
  }
  return parsed;
}

export const CLOUD_DELETES_KEY = 'kfit_v1_cloud_deletes';

export interface CloudDeleteTombstone {
  kind: 'workout' | 'routine';
  id: string;
  deletedAt: string;
}

export function loadCloudDeletes(
  storage: StorageAdapter | null = getBrowserStorage()
): CloudDeleteTombstone[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CLOUD_DELETES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CloudDeleteTombstone[]) : [];
  } catch {
    return [];
  }
}

export function saveCloudDeletes(
  items: CloudDeleteTombstone[],
  storage: StorageAdapter | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(CLOUD_DELETES_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function recordCloudDelete(
  kind: 'workout' | 'routine',
  id: string,
  storage: StorageAdapter | null = getBrowserStorage()
): void {
  const existing = loadCloudDeletes(storage).filter(
    (d) => !(d.kind === kind && d.id === id)
  );
  existing.push({ kind, id, deletedAt: new Date().toISOString() });
  saveCloudDeletes(existing, storage);
}
