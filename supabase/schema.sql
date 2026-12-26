-- KFit Social & Form Check Schema for Supabase
-- Run this entire script once in your Supabase Dashboard: SQL Editor -> New Query -> Run

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  bio text not null default '' check (char_length(bio) <= 240),
  height_cm numeric,
  weight_kg numeric,
  age integer,
  share_body_metrics boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Follows (Mutual follows = Friends)
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);

-- 3. Shared Workout Posts (Supports idempotent offline outbox sync)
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
  exercises_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, client_local_id)
);

create index if not exists idx_workout_posts_user_completed
  on public.workout_posts (user_id, completed_at desc);

create index if not exists idx_workout_posts_created
  on public.workout_posts (created_at desc);

-- 4. Likes
create table if not exists public.workout_likes (
  post_id uuid not null references public.workout_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 5. Comments
create table if not exists public.workout_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.workout_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_comments_post
  on public.workout_comments (post_id, created_at asc);

-- 6. Video Form Checks
create table if not exists public.form_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  caption text not null default '' check (char_length(caption) <= 300),
  video_path text not null,
  video_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_form_checks_created
  on public.form_checks (created_at desc);

-- 7. 1-10 Star Form Ratings + Suggestions
create table if not exists public.form_ratings (
  id uuid primary key default gen_random_uuid(),
  form_check_id uuid not null references public.form_checks(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 10),
  suggestion text not null default '' check (char_length(suggestion) <= 500),
  created_at timestamptz not null default now(),
  unique (form_check_id, user_id)
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.workout_posts enable row level security;
alter table public.workout_likes enable row level security;
alter table public.workout_comments enable row level security;
alter table public.form_checks enable row level security;
alter table public.form_ratings enable row level security;

-- RLS Policies (Authenticated users can read community; users own their writes)
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
create policy "profiles_insert" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update" on public.profiles
  for update to authenticated using (auth.uid() = id);

create policy "follows_select" on public.follows
  for select to authenticated using (true);
create policy "follows_insert" on public.follows
  for insert to authenticated with check (auth.uid() = follower_id);
create policy "follows_delete" on public.follows
  for delete to authenticated using (auth.uid() = follower_id);

create policy "workout_posts_select" on public.workout_posts
  for select to authenticated using (true);
create policy "workout_posts_insert" on public.workout_posts
  for insert to authenticated with check (auth.uid() = user_id);
create policy "workout_posts_update" on public.workout_posts
  for update to authenticated using (auth.uid() = user_id);
create policy "workout_posts_delete" on public.workout_posts
  for delete to authenticated using (auth.uid() = user_id);

create policy "workout_likes_select" on public.workout_likes
  for select to authenticated using (true);
create policy "workout_likes_insert" on public.workout_likes
  for insert to authenticated with check (auth.uid() = user_id);
create policy "workout_likes_delete" on public.workout_likes
  for delete to authenticated using (auth.uid() = user_id);

create policy "workout_comments_select" on public.workout_comments
  for select to authenticated using (true);
create policy "workout_comments_insert" on public.workout_comments
  for insert to authenticated with check (auth.uid() = user_id);
create policy "workout_comments_delete" on public.workout_comments
  for delete to authenticated using (auth.uid() = user_id);

create policy "form_checks_select" on public.form_checks
  for select to authenticated using (true);
create policy "form_checks_insert" on public.form_checks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "form_checks_delete" on public.form_checks
  for delete to authenticated using (auth.uid() = user_id);

create policy "form_ratings_select" on public.form_ratings
  for select to authenticated using (true);
create policy "form_ratings_insert" on public.form_ratings
  for insert to authenticated with check (auth.uid() = user_id);
create policy "form_ratings_update" on public.form_ratings
  for update to authenticated using (auth.uid() = user_id);
create policy "form_ratings_delete" on public.form_ratings
  for delete to authenticated using (auth.uid() = user_id);

-- 8. Storage Bucket for Form Check Videos (max 25MB per file)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'form-videos',
  'form-videos',
  true,
  26214400,
  array['video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do nothing;

create policy "form_videos_public_read" on storage.objects
  for select using (bucket_id = 'form-videos');

create policy "form_videos_auth_upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'form-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "form_videos_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'form-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
