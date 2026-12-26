-- KFit Cloud Sync, Workout Photos & Social Schema for Supabase
-- Safe to re-run in Supabase Dashboard: SQL Editor -> New Query -> Run

-- Remove legacy heavy video form-check tables & policies if migrating from earlier version
drop table if exists public.form_ratings cascade;
drop table if exists public.form_checks cascade;
drop policy if exists "form_videos_public_read" on storage.objects;
drop policy if exists "form_videos_auth_upload" on storage.objects;
drop policy if exists "form_videos_owner_delete" on storage.objects;

-- 1. Profiles (also syncs personal body stats, settings & custom exercises across devices)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  bio text not null default '' check (char_length(bio) <= 240),
  height_cm numeric,
  weight_kg numeric,
  age integer,
  sex text,
  weight_unit text default 'kg',
  weekly_goal integer default 3,
  custom_exercises_json jsonb not null default '[]'::jsonb,
  profile_updated_at timestamptz,
  share_body_metrics boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists sex text;
alter table public.profiles add column if not exists weight_unit text default 'kg';
alter table public.profiles add column if not exists weekly_goal integer default 3;
alter table public.profiles add column if not exists custom_exercises_json jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists profile_updated_at timestamptz;

-- 2. Private Cloud Backup: User Workouts (restores full workout logs on any device)
create table if not exists public.user_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_local_id text not null,
  completed_at timestamptz not null,
  session_json jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, client_local_id)
);

create index if not exists idx_user_workouts_user_updated
  on public.user_workouts (user_id, updated_at desc);

-- 3. Private Cloud Backup: User Routines (restores custom workout templates on any device)
create table if not exists public.user_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_local_id text not null,
  routine_json jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, client_local_id)
);

create index if not exists idx_user_routines_user_updated
  on public.user_routines (user_id, updated_at desc);

-- 4. Follows (Mutual follows = Friends)
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);

-- 5. Shared Workout Feed Posts (Supports idempotent offline outbox sync & workout photos)
create table if not exists public.workout_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_local_id text not null,
  title text not null,
  completed_at timestamptz not null,
  duration_seconds integer not null default 0,
  total_volume_kg numeric not null default 0,
  calories_burned integer not null default 0,
  working_sets integer not null default 0,
  notes text,
  photo_url text,
  photo_path text,
  exercises_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, client_local_id)
);

alter table public.workout_posts add column if not exists photo_url text;
alter table public.workout_posts add column if not exists photo_path text;

create index if not exists idx_workout_posts_user_completed
  on public.workout_posts (user_id, completed_at desc);

create index if not exists idx_workout_posts_created
  on public.workout_posts (created_at desc);

-- 6. Likes
create table if not exists public.workout_likes (
  post_id uuid not null references public.workout_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 7. Comments
create table if not exists public.workout_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.workout_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_comments_post
  on public.workout_comments (post_id, created_at asc);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.user_workouts enable row level security;
alter table public.user_routines enable row level security;
alter table public.follows enable row level security;
alter table public.workout_posts enable row level security;
alter table public.workout_likes enable row level security;
alter table public.workout_comments enable row level security;

-- RLS Policies (Idempotent)
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
  for update to authenticated using (auth.uid() = id);

-- Private user_workouts: ONLY the owner can read/write their full workout backup
drop policy if exists "user_workouts_select" on public.user_workouts;
create policy "user_workouts_select" on public.user_workouts
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "user_workouts_insert" on public.user_workouts;
create policy "user_workouts_insert" on public.user_workouts
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "user_workouts_update" on public.user_workouts;
create policy "user_workouts_update" on public.user_workouts
  for update to authenticated using (auth.uid() = user_id);
drop policy if exists "user_workouts_delete" on public.user_workouts;
create policy "user_workouts_delete" on public.user_workouts
  for delete to authenticated using (auth.uid() = user_id);

-- Private user_routines: ONLY the owner can read/write their custom routines
drop policy if exists "user_routines_select" on public.user_routines;
create policy "user_routines_select" on public.user_routines
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "user_routines_insert" on public.user_routines;
create policy "user_routines_insert" on public.user_routines
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "user_routines_update" on public.user_routines;
create policy "user_routines_update" on public.user_routines
  for update to authenticated using (auth.uid() = user_id);
drop policy if exists "user_routines_delete" on public.user_routines;
create policy "user_routines_delete" on public.user_routines
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "follows_select" on public.follows;
create policy "follows_select" on public.follows
  for select to authenticated using (true);
drop policy if exists "follows_insert" on public.follows;
create policy "follows_insert" on public.follows
  for insert to authenticated with check (auth.uid() = follower_id);
drop policy if exists "follows_delete" on public.follows;
create policy "follows_delete" on public.follows
  for delete to authenticated using (auth.uid() = follower_id);

drop policy if exists "workout_posts_select" on public.workout_posts;
create policy "workout_posts_select" on public.workout_posts
  for select to authenticated using (true);
drop policy if exists "workout_posts_insert" on public.workout_posts;
create policy "workout_posts_insert" on public.workout_posts
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "workout_posts_update" on public.workout_posts;
create policy "workout_posts_update" on public.workout_posts
  for update to authenticated using (auth.uid() = user_id);
drop policy if exists "workout_posts_delete" on public.workout_posts;
create policy "workout_posts_delete" on public.workout_posts
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "workout_likes_select" on public.workout_likes;
create policy "workout_likes_select" on public.workout_likes
  for select to authenticated using (true);
drop policy if exists "workout_likes_insert" on public.workout_likes;
create policy "workout_likes_insert" on public.workout_likes
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "workout_likes_delete" on public.workout_likes;
create policy "workout_likes_delete" on public.workout_likes
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "workout_comments_select" on public.workout_comments;
create policy "workout_comments_select" on public.workout_comments
  for select to authenticated using (true);
drop policy if exists "workout_comments_insert" on public.workout_comments;
create policy "workout_comments_insert" on public.workout_comments
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "workout_comments_delete" on public.workout_comments;
create policy "workout_comments_delete" on public.workout_comments
  for delete to authenticated using (auth.uid() = user_id);

-- 8. Storage Bucket for Compressed Workout Photos (max 2MB per photo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'workout-photos',
  'workout-photos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "workout_photos_public_read" on storage.objects;
create policy "workout_photos_public_read" on storage.objects
  for select using (bucket_id = 'workout-photos');

drop policy if exists "workout_photos_auth_upload" on storage.objects;
create policy "workout_photos_auth_upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'workout-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "workout_photos_owner_delete" on storage.objects;
create policy "workout_photos_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'workout-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
