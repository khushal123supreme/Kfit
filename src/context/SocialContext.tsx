import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { User } from '@supabase/supabase-js';
import {
  PendingSocialPost,
  SharedExerciseSummary,
  SocialProfile,
  supabase,
  UserRoutineRow,
  UserWorkoutRow,
  WorkoutCommentRow,
  WorkoutPostRow,
} from '../lib/supabase';
import { useFitness } from './FitnessContext';
import {
  estimateWorkoutCalories,
  getSessionCompletedSetsCount,
  getSessionVolumeKg,
} from '../utils/metrics';
import { dataUrlToJpegBlob } from '../utils/photo';
import { loadCloudDeletes, saveCloudDeletes } from '../utils/storage';
import {
  BiologicalSex,
  ExerciseDefinition,
  UserProfile,
  WorkoutSession,
} from '../types/fitness';

const PENDING_POSTS_KEY = 'kfit_v1_pending_social_posts';

function loadPendingPosts(): PendingSocialPost[] {
  try {
    const raw = window.localStorage.getItem(PENDING_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePendingPosts(posts: PendingSocialPost[]): void {
  try {
    window.localStorage.setItem(PENDING_POSTS_KEY, JSON.stringify(posts));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface SocialContextValue {
  isOnline: boolean;
  authLoading: boolean;
  socialUser: User | null;
  socialProfile: SocialProfile | null;
  pendingPosts: PendingSocialPost[];
  isSyncingPosts: boolean;
  cloudSyncStatus: CloudSyncStatus;
  lastCloudSyncAt: string | null;
  schemaError: string | null;

  // Auth & Profile
  signUpSocial: (input: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }) => Promise<{ needsEmailConfirmation?: boolean; error?: string }>;
  signInSocial: (email: string, password: string) => Promise<{ error?: string }>;
  signOutSocial: () => Promise<void>;
  updateSocialProfile: (patch: {
    display_name?: string;
    bio?: string;
    share_body_metrics?: boolean;
  }) => Promise<{ error?: string }>;

  // Offline Queue & Full Progress Sync
  queueWorkoutForSocial: (
    session: WorkoutSession,
    photoDataUrl?: string | null,
    notesOverride?: string
  ) => void;
  syncPendingPosts: () => Promise<number>;
  syncCloudProgress: () => Promise<void>;

  // Feed
  feedPosts: WorkoutPostRow[];
  feedLoading: boolean;
  loadFeed: (scope?: 'following' | 'all') => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  addComment: (postId: string, body: string) => Promise<{ error?: string }>;
  deletePost: (postId: string) => Promise<void>;

  // People / Friends & Profile Viewer
  people: SocialProfile[];
  followingIds: string[];
  followerIds: string[];
  peopleLoading: boolean;
  loadPeople: () => Promise<void>;
  followUser: (targetId: string) => Promise<void>;
  unfollowUser: (targetId: string) => Promise<void>;
  fetchUserHistory: (userId: string) => Promise<{
    profile: SocialProfile | null;
    posts: WorkoutPostRow[];
    error?: string;
  }>;
}

const SocialContext = createContext<SocialContextValue | null>(null);

export const SocialProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, mergeCloudBackup } = useFitness();

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [authLoading, setAuthLoading] = useState(true);
  const [socialUser, setSocialUser] = useState<User | null>(null);
  const [socialProfile, setSocialProfile] = useState<SocialProfile | null>(null);
  const [pendingPosts, setPendingPosts] = useState<PendingSocialPost[]>(() =>
    loadPendingPosts()
  );
  const [isSyncingPosts, setIsSyncingPosts] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('idle');
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [schemaError, setSchemaError] = useState<string | null>(null);

  const [feedPosts, setFeedPosts] = useState<WorkoutPostRow[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);

  const [people, setPeople] = useState<SocialProfile[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [followerIds, setFollowerIds] = useState<string[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);

  const hydratedUserIdRef = useRef<string | null>(null);
  const pullingCloudRef = useRef(false);
  const pushingCloudRef = useRef(false);
  const lastPushedFingerprintRef = useRef('');

  // Track online/offline transitions
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist pending social posts queue
  useEffect(() => {
    savePendingPosts(pendingPosts);
  }, [pendingPosts]);

  const ensureProfileForUser = useCallback(
    async (user: User) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        if (error.message.toLowerCase().includes('relation') || error.code === '42P01') {
          setSchemaError(
            'Database tables not created yet. Run the updated supabase/schema.sql in your Supabase SQL Editor.'
          );
        }
        return null;
      }

      setSchemaError(null);
      if (data) {
        const prof = data as SocialProfile;
        setSocialProfile(prof);
        return prof;
      }

      const meta = (user.user_metadata ?? {}) as {
        username?: string;
        display_name?: string;
      };
      const rawUsername = (
        meta.username ||
        user.email?.split('@')[0] ||
        `athlete_${user.id.slice(0, 6)}`
      )
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 20);

      const safeUsername =
        rawUsername.length >= 3 ? rawUsername : `${rawUsername}_${user.id.slice(0, 4)}`;

      const { data: inserted, error: insertErr } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            username: safeUsername,
            display_name: meta.display_name || state.profile?.name || safeUsername,
            bio: '',
            height_cm: state.profile?.heightCm ?? null,
            weight_kg: state.profile?.weightKg ?? null,
            age: state.profile?.age ?? null,
            sex: state.profile?.sex ?? null,
            weight_unit: state.settings.weightUnit,
            weekly_goal: state.settings.weeklyGoal,
            custom_exercises_json: state.exercises.filter((e) => e.isCustom),
            profile_updated_at: state.profile?.updatedAt ?? null,
            share_body_metrics: false,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (!insertErr && inserted) {
        const prof = inserted as SocialProfile;
        setSocialProfile(prof);
        return prof;
      }
      return null;
    },
    [state.profile, state.settings.weightUnit, state.settings.weeklyGoal, state.exercises]
  );

  // Initialize Supabase Auth session
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user ?? null;
      setSocialUser(user);
      if (user && navigator.onLine) {
        void ensureProfileForUser(user);
      }
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setSocialUser(user);
      if (user && navigator.onLine) {
        void ensureProfileForUser(user);
      } else if (!user) {
        hydratedUserIdRef.current = null;
        lastPushedFingerprintRef.current = '';
        setSocialProfile(null);
        setCloudSyncStatus('idle');
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [ensureProfileForUser]);

  // Phase 1: Pull full cloud progress (workouts, routines, profile, custom exercises) on sign-in
  const pullCloudProgress = useCallback(async () => {
    if (!isOnline || !socialUser || !socialProfile || pullingCloudRef.current) return;
    if (hydratedUserIdRef.current === socialUser.id) return;

    pullingCloudRef.current = true;
    setCloudSyncStatus('syncing');

    try {
      const [workoutsRes, routinesRes, profRes] = await Promise.all([
        supabase.from('user_workouts').select('*').eq('user_id', socialUser.id),
        supabase.from('user_routines').select('*').eq('user_id', socialUser.id),
        supabase.from('profiles').select('*').eq('id', socialUser.id).maybeSingle(),
      ]);

      const err = workoutsRes.error || routinesRes.error || profRes.error;
      if (err) {
        if (
          err.message.toLowerCase().includes('relation') ||
          err.code === '42P01' ||
          err.message.toLowerCase().includes('column')
        ) {
          setSchemaError(
            'Please run the latest supabase/schema.sql in Supabase SQL Editor to enable full workout & photo sync.'
          );
        }
        setCloudSyncStatus('error');
        return;
      }

      const wRows = (workoutsRes.data ?? []) as UserWorkoutRow[];
      const rRows = (routinesRes.data ?? []) as UserRoutineRow[];
      const prof = (profRes.data as SocialProfile | null) ?? socialProfile;

      const cloudSessions: WorkoutSession[] = [];
      const deletedSessionIds: string[] = [];
      for (const row of wRows) {
        if (row.deleted_at) {
          deletedSessionIds.push(row.client_local_id);
        } else if (row.session_json) {
          cloudSessions.push(row.session_json);
        }
      }

      const cloudRoutines = rRows
        .filter((r) => !r.deleted_at && r.routine_json)
        .map((r) => r.routine_json);
      const deletedRoutineIds = rRows
        .filter((r) => Boolean(r.deleted_at))
        .map((r) => r.client_local_id);

      let restoredProfile: UserProfile | null = null;
      if (prof.height_cm && prof.weight_kg && prof.age) {
        const sexVal: BiologicalSex =
          prof.sex === 'male' || prof.sex === 'female' || prof.sex === 'other'
            ? prof.sex
            : 'other';
        restoredProfile = {
          name: prof.display_name || undefined,
          age: Number(prof.age),
          heightCm: Number(prof.height_cm),
          weightKg: Number(prof.weight_kg),
          sex: sexVal,
          updatedAt: prof.profile_updated_at || prof.created_at || new Date().toISOString(),
        };
      }

      const customExercises = Array.isArray(prof.custom_exercises_json)
        ? (prof.custom_exercises_json as ExerciseDefinition[])
        : [];

      const settingsPatch =
        prof.weight_unit === 'kg' || prof.weight_unit === 'lbs' || prof.weekly_goal
          ? {
              ...(prof.weight_unit === 'kg' || prof.weight_unit === 'lbs'
                ? { weightUnit: prof.weight_unit as 'kg' | 'lbs' }
                : {}),
              ...(typeof prof.weekly_goal === 'number' && prof.weekly_goal >= 1
                ? { weeklyGoal: prof.weekly_goal }
                : {}),
            }
          : undefined;

      mergeCloudBackup({
        sessions: cloudSessions,
        deletedSessionIds,
        routines: cloudRoutines,
        deletedRoutineIds,
        customExercises,
        profile: restoredProfile,
        settingsPatch,
      });

      hydratedUserIdRef.current = socialUser.id;
      lastPushedFingerprintRef.current = '';
      setSchemaError(null);
      setLastCloudSyncAt(new Date().toISOString());
      setCloudSyncStatus('synced');
    } finally {
      pullingCloudRef.current = false;
    }
  }, [isOnline, socialUser, socialProfile, mergeCloudBackup]);

  useEffect(() => {
    if (isOnline && socialUser && socialProfile && hydratedUserIdRef.current !== socialUser.id) {
      void pullCloudProgress();
    }
  }, [isOnline, socialUser, socialProfile, pullCloudProgress]);

  // Phase 2: Push all local workouts, routines, tombstones & profile to Supabase whenever online
  const pushCloudProgress = useCallback(
    async (force = false) => {
      if (!isOnline || !socialUser || !socialProfile || pushingCloudRef.current) return;
      if (hydratedUserIdRef.current !== socialUser.id) return;

      const customExercises = state.exercises.filter((e) => e.isCustom);
      const pendingDeletes = loadCloudDeletes();
      const fingerprint = JSON.stringify({
        sessions: state.sessions,
        routines: state.routines,
        profile: state.profile,
        customExercises,
        weightUnit: state.settings.weightUnit,
        weeklyGoal: state.settings.weeklyGoal,
        pendingDeletes,
      });

      if (!force && fingerprint === lastPushedFingerprintRef.current) {
        return;
      }

      pushingCloudRef.current = true;
      setCloudSyncStatus('syncing');

      try {
        const nowIso = new Date().toISOString();

        // 1. Upsert active workouts
        if (state.sessions.length > 0) {
          const workoutRows = state.sessions.map((s) => ({
            user_id: socialUser.id,
            client_local_id: s.id,
            completed_at: s.completedAt ?? s.startedAt,
            session_json: s,
            updated_at: s.updatedAt ?? s.completedAt ?? s.startedAt ?? nowIso,
            deleted_at: null,
          }));
          const { error: wErr } = await supabase
            .from('user_workouts')
            .upsert(workoutRows, { onConflict: 'user_id,client_local_id' });
          if (wErr) throw wErr;
        }

        // 2. Upsert active routines
        if (state.routines.length > 0) {
          const routineRows = state.routines.map((r) => ({
            user_id: socialUser.id,
            client_local_id: r.id,
            routine_json: r,
            updated_at: r.updatedAt ?? r.createdAt ?? nowIso,
            deleted_at: null,
          }));
          const { error: rErr } = await supabase
            .from('user_routines')
            .upsert(routineRows, { onConflict: 'user_id,client_local_id' });
          if (rErr) throw rErr;
        }

        // 3. Apply pending offline deletions as tombstones
        if (pendingDeletes.length > 0) {
          const workoutDeletes = pendingDeletes.filter((d) => d.kind === 'workout');
          const routineDeletes = pendingDeletes.filter((d) => d.kind === 'routine');

          for (const wd of workoutDeletes) {
            await supabase
              .from('user_workouts')
              .update({ deleted_at: wd.deletedAt, updated_at: wd.deletedAt })
              .eq('user_id', socialUser.id)
              .eq('client_local_id', wd.id);
          }
          for (const rd of routineDeletes) {
            await supabase
              .from('user_routines')
              .update({ deleted_at: rd.deletedAt, updated_at: rd.deletedAt })
              .eq('user_id', socialUser.id)
              .eq('client_local_id', rd.id);
          }
          saveCloudDeletes([]);
        }

        // 4. Sync personal profile, body stats, settings & custom exercises
        const { error: pErr } = await supabase
          .from('profiles')
          .update({
            height_cm: state.profile?.heightCm ?? null,
            weight_kg: state.profile?.weightKg ?? null,
            age: state.profile?.age ?? null,
            sex: state.profile?.sex ?? null,
            weight_unit: state.settings.weightUnit,
            weekly_goal: state.settings.weeklyGoal,
            custom_exercises_json: customExercises,
            profile_updated_at: state.profile?.updatedAt ?? nowIso,
          })
          .eq('id', socialUser.id);
        if (pErr) throw pErr;

        lastPushedFingerprintRef.current = fingerprint;
        setLastCloudSyncAt(new Date().toISOString());
        setCloudSyncStatus('synced');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('relation') || msg.toLowerCase().includes('column')) {
          setSchemaError(
            'Please run the latest supabase/schema.sql in Supabase SQL Editor to enable full workout & photo sync.'
          );
        }
        setCloudSyncStatus('error');
      } finally {
        pushingCloudRef.current = false;
      }
    },
    [
      isOnline,
      socialUser,
      socialProfile,
      state.sessions,
      state.routines,
      state.profile,
      state.exercises,
      state.settings.weightUnit,
      state.settings.weeklyGoal,
    ]
  );

  // Auto-sync whenever workouts/routines/profile change or internet reconnects
  useEffect(() => {
    if (!isOnline || !socialUser || !socialProfile) return;
    if (hydratedUserIdRef.current !== socialUser.id) return;

    const timer = window.setTimeout(() => {
      void pushCloudProgress(false);
    }, 600);

    return () => window.clearTimeout(timer);
  }, [
    isOnline,
    socialUser,
    socialProfile,
    state.sessions,
    state.routines,
    state.profile,
    state.exercises,
    state.settings.weightUnit,
    state.settings.weeklyGoal,
    pushCloudProgress,
  ]);

  const queueWorkoutForSocial = useCallback(
    (session: WorkoutSession, photoDataUrl?: string | null, notesOverride?: string) => {
      const exMap = new Map(state.exercises.map((e) => [e.id, e]));
      const exercises: SharedExerciseSummary[] = session.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        name: exMap.get(ex.exerciseId)?.name ?? 'Exercise',
        sets: ex.sets
          .filter((s) => s.completed)
          .map((s, idx) => ({
            setNumber: idx + 1,
            weightKg: s.weightKg,
            reps: s.reps,
            isWarmup: s.isWarmup,
          })),
      }));

      const item: PendingSocialPost = {
        localSessionId: session.id,
        title: session.name,
        completedAt: session.completedAt ?? session.startedAt,
        durationSeconds: session.durationSeconds,
        totalVolumeKg: Math.round(getSessionVolumeKg(session)),
        caloriesBurned: estimateWorkoutCalories(session, state.exercises, state.profile),
        workingSets: getSessionCompletedSetsCount(session),
        notes: notesOverride !== undefined ? notesOverride : session.notes,
        photoDataUrl: photoDataUrl || undefined,
        exercises,
        queuedAt: new Date().toISOString(),
      };

      setPendingPosts((prev) => {
        const withoutDup = prev.filter((p) => p.localSessionId !== item.localSessionId);
        return [item, ...withoutDup];
      });
    },
    [state.exercises, state.profile]
  );

  const syncPendingPosts = useCallback(async (): Promise<number> => {
    if (!isOnline || !socialUser || !socialProfile || pendingPosts.length === 0) {
      return 0;
    }

    setIsSyncingPosts(true);
    let syncedCount = 0;
    const failed: PendingSocialPost[] = [];

    for (const post of pendingPosts) {
      let photoUrl: string | null = null;
      let photoPath: string | null = null;

      if (post.photoDataUrl) {
        try {
          const blob = dataUrlToJpegBlob(post.photoDataUrl);
          const filePath = `${socialUser.id}/${post.localSessionId}-${Date.now()}.jpg`;
          const { error: uploadErr } = await supabase.storage
            .from('workout-photos')
            .upload(filePath, blob, {
              contentType: 'image/jpeg',
              upsert: false,
            });
          if (!uploadErr) {
            const { data: urlData } = supabase.storage
              .from('workout-photos')
              .getPublicUrl(filePath);
            photoPath = filePath;
            photoUrl = urlData.publicUrl;
          }
        } catch {
          // Continue posting workout stats if photo conversion fails
        }
      }

      const payload: Record<string, unknown> = {
        user_id: socialUser.id,
        client_local_id: post.localSessionId,
        title: post.title,
        completed_at: post.completedAt,
        duration_seconds: post.durationSeconds,
        total_volume_kg: post.totalVolumeKg,
        calories_burned: post.caloriesBurned,
        working_sets: post.workingSets,
        notes: post.notes ?? null,
        exercises_json: post.exercises,
      };
      if (photoUrl) {
        payload.photo_url = photoUrl;
        payload.photo_path = photoPath;
      }

      const { error } = await supabase
        .from('workout_posts')
        .upsert(payload, { onConflict: 'user_id,client_local_id' });

      if (error) {
        failed.push(post);
      } else {
        syncedCount += 1;
      }
    }

    setPendingPosts(failed);
    setIsSyncingPosts(false);
    return syncedCount;
  }, [isOnline, socialUser, socialProfile, pendingPosts]);

  // Automatically flush offline social post outbox whenever online + signed in
  useEffect(() => {
    if (isOnline && socialUser && socialProfile && pendingPosts.length > 0 && !isSyncingPosts) {
      void syncPendingPosts();
    }
  }, [isOnline, socialUser, socialProfile, pendingPosts.length, isSyncingPosts, syncPendingPosts]);

  const syncCloudProgress = useCallback(async () => {
    if (!isOnline || !socialUser || !socialProfile) return;
    if (hydratedUserIdRef.current !== socialUser.id) {
      await pullCloudProgress();
    }
    await pushCloudProgress(true);
    await syncPendingPosts();
  }, [isOnline, socialUser, socialProfile, pullCloudProgress, pushCloudProgress, syncPendingPosts]);

  const signUpSocial = useCallback(
    async (input: {
      email: string;
      password: string;
      username: string;
      displayName: string;
    }) => {
      const cleanUsername = input.username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        return {
          error:
            'Username must be 3–24 characters using lowercase letters, numbers, or underscores.',
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            username: cleanUsername,
            display_name: input.displayName.trim() || cleanUsername,
          },
        },
      });

      if (error) return { error: error.message };

      if (!data.session) {
        return { needsEmailConfirmation: true };
      }

      if (data.user) {
        const prof = await ensureProfileForUser(data.user);
        if (!prof) {
          return {
            error:
              'Account created, but failed to save profile. Make sure supabase/schema.sql has been run.',
          };
        }
      }
      return {};
    },
    [ensureProfileForUser]
  );

  const signInSocial = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        await ensureProfileForUser(data.user);
      }
      return {};
    },
    [ensureProfileForUser]
  );

  const signOutSocial = useCallback(async () => {
    await supabase.auth.signOut();
    hydratedUserIdRef.current = null;
    lastPushedFingerprintRef.current = '';
    setSocialUser(null);
    setSocialProfile(null);
    setFeedPosts([]);
    setPeople([]);
    setCloudSyncStatus('idle');
    setLastCloudSyncAt(null);
  }, []);

  const updateSocialProfile = useCallback(
    async (patch: { display_name?: string; bio?: string; share_body_metrics?: boolean }) => {
      if (!socialUser || !isOnline) return { error: 'Internet connection required.' };
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', socialUser.id)
        .select('*')
        .single();

      if (error) return { error: error.message };
      if (data) setSocialProfile(data as SocialProfile);
      return {};
    },
    [socialUser, isOnline]
  );

  const loadPeople = useCallback(async () => {
    if (!isOnline || !socialUser) return;
    setPeopleLoading(true);

    const [profilesRes, followingRes, followersRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(80),
      supabase.from('follows').select('following_id').eq('follower_id', socialUser.id),
      supabase.from('follows').select('follower_id').eq('following_id', socialUser.id),
    ]);

    if (profilesRes.data) setPeople(profilesRes.data as SocialProfile[]);
    if (followingRes.data) {
      setFollowingIds(followingRes.data.map((r) => r.following_id as string));
    }
    if (followersRes.data) {
      setFollowerIds(followersRes.data.map((r) => r.follower_id as string));
    }
    setPeopleLoading(false);
  }, [isOnline, socialUser]);

  const loadFeed = useCallback(
    async (scope: 'following' | 'all' = 'all') => {
      if (!isOnline || !socialUser) return;
      setFeedLoading(true);

      let followingSet = new Set<string>(followingIds);
      if (scope === 'following') {
        const { data: fRows } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', socialUser.id);
        if (fRows) {
          followingSet = new Set(fRows.map((r) => r.following_id as string));
        }
        followingSet.add(socialUser.id);
      }

      const { data: postsData, error } = await supabase
        .from('workout_posts')
        .select('*')
        .order('completed_at', { ascending: false })
        .limit(50);

      if (error || !postsData) {
        setFeedLoading(false);
        return;
      }

      let rawPosts = postsData as WorkoutPostRow[];
      if (scope === 'following') {
        rawPosts = rawPosts.filter((p) => followingSet.has(p.user_id));
      }

      if (rawPosts.length === 0) {
        setFeedPosts([]);
        setFeedLoading(false);
        return;
      }

      const postIds = rawPosts.map((p) => p.id);
      const [profilesRes, likesRes, commentsRes] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('workout_likes').select('*').in('post_id', postIds),
        supabase
          .from('workout_comments')
          .select('*')
          .in('post_id', postIds)
          .order('created_at', { ascending: true }),
      ]);

      const profMap = new Map<string, SocialProfile>(
        ((profilesRes.data ?? []) as SocialProfile[]).map((p) => [p.id, p])
      );

      const likesByPost = new Map<string, Array<{ user_id: string }>>();
      for (const lk of (likesRes.data ?? []) as Array<{ post_id: string; user_id: string }>) {
        const arr = likesByPost.get(lk.post_id) ?? [];
        arr.push(lk);
        likesByPost.set(lk.post_id, arr);
      }

      const commentsByPost = new Map<string, WorkoutCommentRow[]>();
      for (const cm of (commentsRes.data ?? []) as WorkoutCommentRow[]) {
        const arr = commentsByPost.get(cm.post_id) ?? [];
        arr.push({ ...cm, author: profMap.get(cm.user_id) });
        commentsByPost.set(cm.post_id, arr);
      }

      const hydrated: WorkoutPostRow[] = rawPosts.map((p) => {
        const likes = likesByPost.get(p.id) ?? [];
        return {
          ...p,
          author: profMap.get(p.user_id),
          likes_count: likes.length,
          liked_by_me: likes.some((l) => l.user_id === socialUser.id),
          comments: commentsByPost.get(p.id) ?? [],
        };
      });

      setFeedPosts(hydrated);
      setFeedLoading(false);
    },
    [isOnline, socialUser, followingIds]
  );

  const toggleLike = useCallback(
    async (postId: string) => {
      if (!socialUser || !isOnline) return;
      const target = feedPosts.find((p) => p.id === postId);
      if (!target) return;
      const currentlyLiked = Boolean(target.liked_by_me);

      setFeedPosts((prev) =>
        prev.map((p) =>
          p.id !== postId
            ? p
            : {
                ...p,
                liked_by_me: !currentlyLiked,
                likes_count: Math.max(0, (p.likes_count ?? 0) + (currentlyLiked ? -1 : 1)),
              }
        )
      );

      if (currentlyLiked) {
        await supabase
          .from('workout_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', socialUser.id);
      } else {
        await supabase
          .from('workout_likes')
          .insert({ post_id: postId, user_id: socialUser.id });
      }
    },
    [socialUser, isOnline, feedPosts]
  );

  const addComment = useCallback(
    async (postId: string, body: string) => {
      if (!socialUser || !isOnline) return { error: 'Internet connection required.' };
      const clean = body.trim();
      if (!clean) return { error: 'Comment cannot be empty.' };

      const { data, error } = await supabase
        .from('workout_comments')
        .insert({ post_id: postId, user_id: socialUser.id, body: clean })
        .select('*')
        .single();

      if (error) return { error: error.message };
      if (data) {
        const newComment: WorkoutCommentRow = {
          ...(data as WorkoutCommentRow),
          author: socialProfile ?? undefined,
        };
        setFeedPosts((prev) =>
          prev.map((p) =>
            p.id !== postId
              ? p
              : { ...p, comments: [...(p.comments ?? []), newComment] }
          )
        );
      }
      return {};
    },
    [socialUser, isOnline, socialProfile]
  );

  const deletePost = useCallback(
    async (postId: string) => {
      if (!socialUser || !isOnline) return;
      const target = feedPosts.find((p) => p.id === postId);
      if (target?.photo_path) {
        await supabase.storage.from('workout-photos').remove([target.photo_path]);
      }
      const { error } = await supabase
        .from('workout_posts')
        .delete()
        .eq('id', postId)
        .eq('user_id', socialUser.id);
      if (!error) {
        setFeedPosts((prev) => prev.filter((p) => p.id !== postId));
      }
    },
    [socialUser, isOnline, feedPosts]
  );

  const followUser = useCallback(
    async (targetId: string) => {
      if (!socialUser || !isOnline || targetId === socialUser.id) return;
      setFollowingIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
      await supabase
        .from('follows')
        .insert({ follower_id: socialUser.id, following_id: targetId });
    },
    [socialUser, isOnline]
  );

  const unfollowUser = useCallback(
    async (targetId: string) => {
      if (!socialUser || !isOnline) return;
      setFollowingIds((prev) => prev.filter((id) => id !== targetId));
      await supabase
        .from('follows')
        .delete()
        .eq('follower_id', socialUser.id)
        .eq('following_id', targetId);
    },
    [socialUser, isOnline]
  );

  const fetchUserHistory = useCallback(
    async (userId: string) => {
      if (!isOnline || !socialUser) {
        return { profile: null, posts: [], error: 'Internet connection required.' };
      }

      const [profRes, postsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase
          .from('workout_posts')
          .select('*')
          .eq('user_id', userId)
          .order('completed_at', { ascending: false })
          .limit(30),
      ]);

      if (profRes.error) {
        return { profile: null, posts: [], error: profRes.error.message };
      }

      return {
        profile: (profRes.data as SocialProfile | null) ?? null,
        posts: (postsRes.data as WorkoutPostRow[]) ?? [],
      };
    },
    [isOnline, socialUser]
  );

  const value = useMemo<SocialContextValue>(
    () => ({
      isOnline,
      authLoading,
      socialUser,
      socialProfile,
      pendingPosts,
      isSyncingPosts,
      cloudSyncStatus,
      lastCloudSyncAt,
      schemaError,
      signUpSocial,
      signInSocial,
      signOutSocial,
      updateSocialProfile,
      queueWorkoutForSocial,
      syncPendingPosts,
      syncCloudProgress,
      feedPosts,
      feedLoading,
      loadFeed,
      toggleLike,
      addComment,
      deletePost,
      people,
      followingIds,
      followerIds,
      peopleLoading,
      loadPeople,
      followUser,
      unfollowUser,
      fetchUserHistory,
    }),
    [
      isOnline,
      authLoading,
      socialUser,
      socialProfile,
      pendingPosts,
      isSyncingPosts,
      cloudSyncStatus,
      lastCloudSyncAt,
      schemaError,
      signUpSocial,
      signInSocial,
      signOutSocial,
      updateSocialProfile,
      queueWorkoutForSocial,
      syncPendingPosts,
      syncCloudProgress,
      feedPosts,
      feedLoading,
      loadFeed,
      toggleLike,
      addComment,
      deletePost,
      people,
      followingIds,
      followerIds,
      peopleLoading,
      loadPeople,
      followUser,
      unfollowUser,
      fetchUserHistory,
    ]
  );

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
};

export function useSocial(): SocialContextValue {
  const ctx = useContext(SocialContext);
  if (!ctx) {
    throw new Error('useSocial must be used inside a SocialProvider');
  }
  return ctx;
}
