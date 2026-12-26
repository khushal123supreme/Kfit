export type WeightUnit = 'kg' | 'lbs';
export type BiologicalSex = 'male' | 'female' | 'other';

export interface UserProfile {
  name?: string;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: BiologicalSex;
  updatedAt: string;
}

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Legs'
  | 'Shoulders'
  | 'Arms'
  | 'Core'
  | 'Cardio';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Machine'
  | 'Cable'
  | 'Bodyweight'
  | 'Kettlebell'
  | 'Cardio';

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  isCustom?: boolean;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg?: number;
  restSeconds: number;
}

export interface RoutineTemplate {
  id: string;
  name: string;
  description: string;
  exercises: RoutineExercise[];
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
}

export interface WorkoutSet {
  id: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
  isWarmup?: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes?: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  name: string;
  routineId?: string;
  startedAt: string;
  completedAt?: string;
  updatedAt?: string;
  durationSeconds: number;
  notes?: string;
  exercises: WorkoutExercise[];
}

export interface AppSettings {
  weightUnit: WeightUnit;
  weeklyGoal: number;
  autoStartRestTimer: boolean;
  defaultRestSeconds: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  autoShareSocial: boolean;
}

export interface RestTimerState {
  isActive: boolean;
  isPaused: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  endTimeMs: number | null;
  exerciseName?: string;
}

export type AppTab = 'dashboard' | 'workout' | 'routines' | 'history' | 'social';

export interface PersistedFitnessState {
  version: number;
  profile: UserProfile | null;
  tutorialCompleted: boolean;
  exercises: ExerciseDefinition[];
  routines: RoutineTemplate[];
  sessions: WorkoutSession[];
  activeWorkout: WorkoutSession | null;
  settings: AppSettings;
  seeded: boolean;
}
