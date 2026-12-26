import { ExerciseDefinition } from '../types/fitness';

export const DEFAULT_EXERCISES: ExerciseDefinition[] = [
  // Chest
  { id: 'ex-bench-press', name: 'Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell' },
  { id: 'ex-incline-db-press', name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbell' },
  { id: 'ex-cable-fly', name: 'Cable Chest Fly', muscleGroup: 'Chest', equipment: 'Cable' },
  { id: 'ex-push-up', name: 'Push-Up', muscleGroup: 'Chest', equipment: 'Bodyweight' },
  { id: 'ex-chest-dip', name: 'Weighted Chest Dip', muscleGroup: 'Chest', equipment: 'Bodyweight' },

  // Back
  { id: 'ex-deadlift', name: 'Conventional Deadlift', muscleGroup: 'Back', equipment: 'Barbell' },
  { id: 'ex-barbell-row', name: 'Barbell Bent-Over Row', muscleGroup: 'Back', equipment: 'Barbell' },
  { id: 'ex-pull-up', name: 'Pull-Up', muscleGroup: 'Back', equipment: 'Bodyweight' },
  { id: 'ex-lat-pulldown', name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable' },
  { id: 'ex-seated-cable-row', name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable' },
  { id: 'ex-db-row', name: 'Single-Arm Dumbbell Row', muscleGroup: 'Back', equipment: 'Dumbbell' },

  // Legs
  { id: 'ex-back-squat', name: 'Barbell Back Squat', muscleGroup: 'Legs', equipment: 'Barbell' },
  { id: 'ex-rdl', name: 'Romanian Deadlift', muscleGroup: 'Legs', equipment: 'Barbell' },
  { id: 'ex-leg-press', name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine' },
  { id: 'ex-bulgarian-split-squat', name: 'Bulgarian Split Squat', muscleGroup: 'Legs', equipment: 'Dumbbell' },
  { id: 'ex-leg-curl', name: 'Seated Leg Curl', muscleGroup: 'Legs', equipment: 'Machine' },
  { id: 'ex-leg-extension', name: 'Leg Extension', muscleGroup: 'Legs', equipment: 'Machine' },
  { id: 'ex-calf-raise', name: 'Standing Calf Raise', muscleGroup: 'Legs', equipment: 'Machine' },

  // Shoulders
  { id: 'ex-ohp', name: 'Overhead Barbell Press', muscleGroup: 'Shoulders', equipment: 'Barbell' },
  { id: 'ex-db-shoulder-press', name: 'Seated Dumbbell Press', muscleGroup: 'Shoulders', equipment: 'Dumbbell' },
  { id: 'ex-lateral-raise', name: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Dumbbell' },
  { id: 'ex-face-pull', name: 'Cable Face Pull', muscleGroup: 'Shoulders', equipment: 'Cable' },

  // Arms
  { id: 'ex-dumbbell-curl', name: 'Dumbbell Bicep Curl', muscleGroup: 'Arms', equipment: 'Dumbbell' },
  { id: 'ex-barbell-curl', name: 'Barbell Bicep Curl', muscleGroup: 'Arms', equipment: 'Barbell' },
  { id: 'ex-hammer-curl', name: 'Dumbbell Hammer Curl', muscleGroup: 'Arms', equipment: 'Dumbbell' },
  { id: 'ex-tricep-pushdown', name: 'Rope Tricep Pushdown', muscleGroup: 'Arms', equipment: 'Cable' },
  { id: 'ex-skullcrusher', name: 'EZ-Bar Skullcrusher', muscleGroup: 'Arms', equipment: 'Barbell' },

  // Core
  { id: 'ex-hanging-leg-raise', name: 'Hanging Leg Raise', muscleGroup: 'Core', equipment: 'Bodyweight' },
  { id: 'ex-cable-crunch', name: 'Cable Woodchop / Crunch', muscleGroup: 'Core', equipment: 'Cable' },
  { id: 'ex-plank', name: 'Weighted Plank (reps = sec)', muscleGroup: 'Core', equipment: 'Bodyweight' },

  // Cardio
  { id: 'ex-kb-swing', name: 'Kettlebell Swing', muscleGroup: 'Cardio', equipment: 'Kettlebell' },
  { id: 'ex-sled-push', name: 'Sled Push / Conditioning', muscleGroup: 'Cardio', equipment: 'Cardio' },
];
