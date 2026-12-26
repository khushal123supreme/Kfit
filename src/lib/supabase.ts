import { createClient } from '@supabase/supabase-js';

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

export interface FormRatingRow {
  id: string;
  form_check_id: string;
  user_id: string;
  stars: number;
  suggestion: string;
  created_at: string;
  author?: SocialProfile;
}

export interface FormCheckRow {
  id: string;
  user_id: string;
  exercise_id: string;
  exercise_name: string;
  caption: string;
  video_path: string;
  video_url: string;
  created_at: string;
  author?: SocialProfile;
  ratings?: FormRatingRow[];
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
  exercises: SharedExerciseSummary[];
  queuedAt: string;
}
