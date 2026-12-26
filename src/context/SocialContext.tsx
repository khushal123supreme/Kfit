import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { User } from '@supabase/supabase-js';
import {
  FormCheckRow,
  FormRatingRow,
  PendingSocialPost,
  SharedExerciseSummary,
  SocialProfile,
  supabase,
  WorkoutCommentRow,
  WorkoutPostRow,
} from '../lib/supabase';
import { useFitness } from './FitnessContext';
import {
  estimateWorkoutCalories,
  getSessionCompletedSetsCount,
  getSessionVolumeKg,
} from '../utils/metrics';
import { WorkoutSession } from '../types/fitness';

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
    // Ignore storage errors
  }
}

interface SocialContextValue {
  isOnline: boolean;
  authLoading: boolean;
  socialUser: User | null;
  socialProfile: SocialProfile | null;
  pendingPosts: PendingSocialPost[];
  isSyncingPosts: boolean;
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

  // Offline Queue & Sync
  queueWorkoutForSocial: (session: WorkoutSession) => void;
  syncPendingPosts: () => Promise<number>;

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

  // Form Checks (Video + 1-10 Star Ratings & Suggestions)
  formChecks: FormCheckRow[];
  formChecksLoading: boolean;
  loadFormChecks: () => Promise<void>;
  uploadFormCheck: (input: {
    exerciseId: string;
    exerciseName: string;
    caption: string;
    file: File;
  }) => Promise<{ error?: string }>;
  submitFormRating: (
    formCheckId: string,
    stars: number,
    suggestion: string
  ) => Promise<{ error?: string }>;
  deleteFormCheck: (formCheckId: string, videoPath: string) => Promise<void>;
}

const SocialContext = createContext<SocialContextValue | null>(null);

export const SocialProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useFitness();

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
  const [schemaError, setSchemaError] = useState<string | null>(null);

  const [feedPosts, setFeedPosts] = useState<WorkoutPostRow[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);

  const [people, setPeople] = useState<SocialProfile[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [followerIds, setFollowerIds] = useState<string[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);

  const [formChecks, setFormChecks] = useState<FormCheckRow[]>([]);
  const [formChecksLoading, setFormChecksLoading] = useState(false);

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

  // Persist pending outbox queue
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
            'Database tables not created yet. Run supabase/schema.sql in your Supabase SQL Editor.'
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

      // Create profile from user_metadata if missing (e.g., after email confirmation)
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
    [state.profile]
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
        setSocialProfile(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [ensureProfileForUser]);

  // Keep body metrics synced to social profile if share_body_metrics is enabled
  useEffect(() => {
    if (!isOnline || !socialUser || !socialProfile || !state.profile) return;
    if (!socialProfile.share_body_metrics) return;

    const needsUpdate =
      socialProfile.height_cm !== state.profile.heightCm ||
      socialProfile.weight_kg !== state.profile.weightKg ||
      socialProfile.age !== state.profile.age;

    if (!needsUpdate) return;

    void supabase
      .from('profiles')
      .update({
        height_cm: state.profile.heightCm,
        weight_kg: state.profile.weightKg,
        age: state.profile.age,
      })
      .eq('id', socialUser.id)
      .then(({ data }) => {
        if (data) {
          setSocialProfile((prev) =>
            prev
              ? {
                  ...prev,
                  height_cm: state.profile!.heightCm,
                  weight_kg: state.profile!.weightKg,
                  age: state.profile!.age,
                }
              : prev
          );
        }
      });
  }, [isOnline, socialUser, socialProfile, state.profile]);

  const queueWorkoutForSocial = useCallback(
    (session: WorkoutSession) => {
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
        notes: session.notes,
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
      const { error } = await supabase.from('workout_posts').upsert(
        {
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
        },
        { onConflict: 'user_id,client_local_id' }
      );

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

  // Automatically flush offline outbox whenever online + signed in
  useEffect(() => {
    if (isOnline && socialUser && socialProfile && pendingPosts.length > 0 && !isSyncingPosts) {
      void syncPendingPosts();
    }
  }, [isOnline, socialUser, socialProfile, pendingPosts.length, isSyncingPosts, syncPendingPosts]);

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
    setSocialUser(null);
    setSocialProfile(null);
    setFeedPosts([]);
    setPeople([]);
    setFormChecks([]);
  }, []);

  const updateSocialProfile = useCallback(
    async (patch: {
      display_name?: string;
      bio?: string;
      share_body_metrics?: boolean;
    }) => {
      if (!socialUser) return { error: 'Not signed in.' };
      const payload: Record<string, unknown> = { ...patch };
      if (patch.share_body_metrics && state.profile) {
        payload.height_cm = state.profile.heightCm;
        payload.weight_kg = state.profile.weightKg;
        payload.age = state.profile.age;
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', socialUser.id)
        .select('*')
        .single();

      if (error) return { error: error.message };
      if (data) setSocialProfile(data as SocialProfile);
      return {};
    },
    [socialUser, state.profile]
  );

  const loadPeople = useCallback(async () => {
    if (!isOnline || !socialUser) return;
    setPeopleLoading(true);

    const [profilesRes, followsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('follows').select('*'),
    ]);

    if (profilesRes.data) {
      setPeople(profilesRes.data as SocialProfile[]);
    }

    if (followsRes.data) {
      const fList = followsRes.data as Array<{ follower_id: string; following_id: string }>;
      setFollowingIds(
        fList.filter((f) => f.follower_id === socialUser.id).map((f) => f.following_id)
      );
      setFollowerIds(
        fList.filter((f) => f.following_id === socialUser.id).map((f) => f.follower_id)
      );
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

      const postsQuery = supabase
        .from('workout_posts')
        .select('*')
        .order('completed_at', { ascending: false })
        .limit(50);

      const { data: postsData, error } = await postsQuery;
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

      const enriched = rawPosts.map((post) => {
        const likes = likesByPost.get(post.id) ?? [];
        return {
          ...post,
          author: profMap.get(post.user_id),
          likes_count: likes.length,
          liked_by_me: likes.some((l) => l.user_id === socialUser.id),
          comments: commentsByPost.get(post.id) ?? [],
        };
      });

      setFeedPosts(enriched);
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
      const { error } = await supabase
        .from('workout_posts')
        .delete()
        .eq('id', postId)
        .eq('user_id', socialUser.id);
      if (!error) {
        setFeedPosts((prev) => prev.filter((p) => p.id !== postId));
      }
    },
    [socialUser, isOnline]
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

  const loadFormChecks = useCallback(async () => {
    if (!isOnline || !socialUser) return;
    setFormChecksLoading(true);

    const { data: fcData, error } = await supabase
      .from('form_checks')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);

    if (error || !fcData) {
      setFormChecksLoading(false);
      return;
    }

    const rows = fcData as FormCheckRow[];
    if (rows.length === 0) {
      setFormChecks([]);
      setFormChecksLoading(false);
      return;
    }

    const fcIds = rows.map((r) => r.id);
    const [profilesRes, ratingsRes] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase
        .from('form_ratings')
        .select('*')
        .in('form_check_id', fcIds)
        .order('created_at', { ascending: false }),
    ]);

    const profMap = new Map<string, SocialProfile>(
      ((profilesRes.data ?? []) as SocialProfile[]).map((p) => [p.id, p])
    );

    const ratingsByFc = new Map<string, FormRatingRow[]>();
    for (const rt of (ratingsRes.data ?? []) as FormRatingRow[]) {
      const arr = ratingsByFc.get(rt.form_check_id) ?? [];
      arr.push({ ...rt, author: profMap.get(rt.user_id) });
      ratingsByFc.set(rt.form_check_id, arr);
    }

    setFormChecks(
      rows.map((fc) => ({
        ...fc,
        author: profMap.get(fc.user_id),
        ratings: ratingsByFc.get(fc.id) ?? [],
      }))
    );
    setFormChecksLoading(false);
  }, [isOnline, socialUser]);

  const uploadFormCheck = useCallback(
    async (input: {
      exerciseId: string;
      exerciseName: string;
      caption: string;
      file: File;
    }) => {
      if (!socialUser || !isOnline) {
        return { error: 'Internet connection and sign-in required to upload videos.' };
      }

      const maxBytes = 25 * 1024 * 1024;
      if (input.file.size > maxBytes) {
        return { error: 'Video must be 25 MB or smaller (try a 15–30 second clip).' };
      }

      const ext = input.file.name.split('.').pop()?.toLowerCase() || 'mp4';
      const filePath = `${socialUser.id}/${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('form-videos')
        .upload(filePath, input.file, {
          contentType: input.file.type || 'video/mp4',
          upsert: false,
        });

      if (uploadErr) return { error: uploadErr.message };

      const { data: urlData } = supabase.storage.from('form-videos').getPublicUrl(filePath);
      const { error: insertErr } = await supabase.from('form_checks').insert({
        user_id: socialUser.id,
        exercise_id: input.exerciseId,
        exercise_name: input.exerciseName,
        caption: input.caption.trim(),
        video_path: filePath,
        video_url: urlData.publicUrl,
      });

      if (insertErr) return { error: insertErr.message };
      await loadFormChecks();
      return {};
    },
    [socialUser, isOnline, loadFormChecks]
  );

  const submitFormRating = useCallback(
    async (formCheckId: string, stars: number, suggestion: string) => {
      if (!socialUser || !isOnline) {
        return { error: 'Internet connection required to rate form.' };
      }
      const safeStars = Math.max(1, Math.min(10, Math.round(stars)));
      const { error } = await supabase.from('form_ratings').upsert(
        {
          form_check_id: formCheckId,
          user_id: socialUser.id,
          stars: safeStars,
          suggestion: suggestion.trim(),
        },
        { onConflict: 'form_check_id,user_id' }
      );

      if (error) return { error: error.message };
      await loadFormChecks();
      return {};
    },
    [socialUser, isOnline, loadFormChecks]
  );

  const deleteFormCheck = useCallback(
    async (formCheckId: string, videoPath: string) => {
      if (!socialUser || !isOnline) return;
      await supabase.storage.from('form-videos').remove([videoPath]);
      const { error } = await supabase
        .from('form_checks')
        .delete()
        .eq('id', formCheckId)
        .eq('user_id', socialUser.id);
      if (!error) {
        setFormChecks((prev) => prev.filter((f) => f.id !== formCheckId));
      }
    },
    [socialUser, isOnline]
  );

  const value = useMemo<SocialContextValue>(
    () => ({
      isOnline,
      authLoading,
      socialUser,
      socialProfile,
      pendingPosts,
      isSyncingPosts,
      schemaError,
      signUpSocial,
      signInSocial,
      signOutSocial,
      updateSocialProfile,
      queueWorkoutForSocial,
      syncPendingPosts,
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
      formChecks,
      formChecksLoading,
      loadFormChecks,
      uploadFormCheck,
      submitFormRating,
      deleteFormCheck,
    }),
    [
      isOnline,
      authLoading,
      socialUser,
      socialProfile,
      pendingPosts,
      isSyncingPosts,
      schemaError,
      signUpSocial,
      signInSocial,
      signOutSocial,
      updateSocialProfile,
      queueWorkoutForSocial,
      syncPendingPosts,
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
      formChecks,
      formChecksLoading,
      loadFormChecks,
      uploadFormCheck,
      submitFormRating,
      deleteFormCheck,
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
