import { createClient } from '@supabase/supabase-js';
import { ExerciseDefinition, RoutineTemplate, WorkoutSession } from '../types/fitness';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://ddvfxlfzzovmtbujmrbr.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_4424WPXr1qFunusgEpn6Cg_e7GxkErB';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface SocialProfile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  height_cm: number | null;
  weight_kg: number | null;
  age: number | null;
  sex?: string | null;
  weight_unit?: string | null;
  weekly_goal?: number | null;
  custom_exercises_json?: ExerciseDefinition[];
  profile_updated_at?: string | null;
  share_body_metrics: boolean;
  created_at: string;
}

export interface SharedExerciseSummary {
  exerciseId: string;
  name: string;
  sets: Array<{
    setNumber: number;
    weightKg: number;
    reps: number;
    isWarmup?: boolean;
  }>;
}

export interface WorkoutPostRow {
  id: string;
  user_id: string;
  client_local_id: string;
  title: string;
  completed_at: string;
  duration_seconds: number;
  total_volume_kg: number;
  calories_burned: number;
  working_sets: number;
  notes: string | null;
  photo_url?: string | null;
  photo_path?: string | null;
  exercises_json: SharedExerciseSummary[];
  created_at: string;
  author?: SocialProfile;
  likes_count?: number;
  liked_by_me?: boolean;
  comments?: WorkoutCommentRow[];
}

export interface WorkoutCommentRow {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author?: SocialProfile;
}

export interface PendingSocialPost {
  localSessionId: string;
  title: string;
  completedAt: string;
  durationSeconds: number;
  totalVolumeKg: number;
  caloriesBurned: number;
  workingSets: number;
  notes?: string;
  photoDataUrl?: string;
  exercises: SharedExerciseSummary[];
  queuedAt: string;
}

export interface UserWorkoutRow {
  id: string;
  user_id: string;
  client_local_id: string;
  completed_at: string;
  session_json: WorkoutSession;
  updated_at: string;
  deleted_at: string | null;
}

export interface UserRoutineRow {
  id: string;
  user_id: string;
  client_local_id: string;
  routine_json: RoutineTemplate;
  updated_at: string;
  deleted_at: string | null;
}
