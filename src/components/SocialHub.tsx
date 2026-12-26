import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudUpload,
  Dumbbell,
  Flame,
  Heart,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Video,
  WifiOff,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { useSocial } from '../context/SocialContext';
import { formatDurationClock, formatVolumeCompact } from '../utils/metrics';
import { UserProfileViewerModal } from './UserProfileViewerModal';

type SocialSubTab = 'feed' | 'formcheck' | 'people';

export const SocialHub: React.FC = () => {
  const { state } = useFitness();
  const {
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
    formChecks,
    formChecksLoading,
    loadFormChecks,
    uploadFormCheck,
    submitFormRating,
    deleteFormCheck,
  } = useSocial();

  const unit = state.settings.weightUnit;
  const [subTab, setSubTab] = useState<SocialSubTab>('feed');
  const [feedScope, setFeedScope] = useState<'all' | 'following'>('all');

  // Auth form states
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState(() => state.profile?.name ?? '');
  const [authMsg, setAuthMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Profile editor inline
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [shareMetricsDraft, setShareMetricsDraft] = useState(false);

  // Feed comments
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // People search & profile viewer modal
  const [peopleQuery, setPeopleQuery] = useState('');
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);

  // Form Check upload & rating
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [fcExerciseId, setFcExerciseId] = useState(state.exercises[0]?.id ?? 'ex-back-squat');
  const [fcCaption, setFcCaption] = useState('');
  const [fcFile, setFcFile] = useState<File | null>(null);
  const [fcUploading, setFcUploading] = useState(false);
  const [fcMsg, setFcMsg] = useState<string | null>(null);
  const [ratingDrafts, setRatingDrafts] = useState<
    Record<string, { stars: number; suggestion: string }>
  >({});

  useEffect(() => {
    if (!isOnline || !socialUser) return;
    if (subTab === 'feed') {
      void loadFeed(feedScope);
    } else if (subTab === 'formcheck') {
      void loadFormChecks();
    } else if (subTab === 'people') {
      void loadPeople();
    }
  }, [isOnline, socialUser, subTab, feedScope, loadFeed, loadFormChecks, loadPeople]);

  const filteredPeople = useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    return people.filter((p) => {
      if (!q) return true;
      return (
        p.username.toLowerCase().includes(q) ||
        p.display_name.toLowerCase().includes(q)
      );
    });
  }, [people, peopleQuery]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);

    if (authMode === 'signup') {
      const res = await signUpSocial({ email, password, username, displayName });
      if (res.error) {
        setAuthMsg({ type: 'err', text: res.error });
      } else if (res.needsEmailConfirmation) {
        setAuthMsg({
          type: 'ok',
          text: 'Account created! Check your email inbox to confirm, then sign in.',
        });
        setAuthMode('signin');
      }
    } else {
      const res = await signInSocial(email, password);
      if (res.error) {
        setAuthMsg({ type: 'err', text: res.error });
      }
    }
    setAuthBusy(false);
  };

  const handleUploadFormCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fcFile) {
      setFcMsg('Please select a short workout video (.mp4, .webm, or .mov).');
      return;
    }
    setFcUploading(true);
    setFcMsg(null);
    const ex = state.exercises.find((x) => x.id === fcExerciseId);
    const res = await uploadFormCheck({
      exerciseId: fcExerciseId,
      exerciseName: ex?.name ?? 'Workout Form',
      caption: fcCaption,
      file: fcFile,
    });
    setFcUploading(false);
    if (res.error) {
      setFcMsg(res.error);
    } else {
      setFcCaption('');
      setFcFile(null);
      setShowUploadForm(false);
    }
  };

  // Offline State Banner (Non-social tabs still work 100%!)
  if (!isOnline) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
            <WifiOff className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-white">You Are Offline</h1>
          <p className="mt-1.5 text-sm text-neutral-400">
            An internet connection is only needed for Social features (Feed, Friends & Form Check videos). Your workouts, routines, BMI & logs continue working normally offline.
          </p>

          {pendingPosts.length > 0 && (
            <div className="mt-4 rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-xs font-semibold text-orange-400">
              {pendingPosts.length} completed workout{pendingPosts.length === 1 ? '' : 's'} queued — will automatically post online as soon as you reconnect!
            </div>
          )}
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-10 text-center text-sm text-neutral-400">
        Connecting to KFit Social...
      </div>
    );
  }

  // Sign In / Sign Up Screen inside Social tab
  if (!socialUser) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-black">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">KFit Community</h1>
              <p className="text-xs text-neutral-400">
                Sign in to share workouts, add friends & get 10-star form feedback
              </p>
            </div>
          </div>

          {pendingPosts.length > 0 && (
            <div className="mt-4 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3.5 py-2.5 text-xs font-semibold text-orange-400">
              {pendingPosts.length} workout{pendingPosts.length === 1 ? '' : 's'} waiting in your outbox—sign in to auto-post!
            </div>
          )}

          {authMsg && (
            <div
              className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                authMsg.type === 'ok'
                  ? 'border border-orange-500/40 bg-orange-500/15 text-orange-300'
                  : 'border border-white/30 bg-white/10 text-white'
              }`}
            >
              {authMsg.text}
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 rounded-xl border border-neutral-800 bg-black p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setAuthMsg(null);
              }}
              className={`rounded-lg py-2 text-xs font-bold ${
                authMode === 'signin' ? 'bg-orange-500 text-black' : 'text-neutral-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setAuthMsg(null);
              }}
              className={`rounded-lg py-2 text-xs font-bold ${
                authMode === 'signup' ? 'bg-orange-500 text-black' : 'text-neutral-400'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
            {authMode === 'signup' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-300">
                    Username (@handle) *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="alex_lifts"
                    className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-300">
                    Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex"
                    className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-300">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-xl bg-orange-500 py-3 text-sm font-extrabold text-black transition hover:bg-orange-400 disabled:opacity-50"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'signup'
                  ? 'Join KFit Social'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Social Header & Sub-Tabs */}
      <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white sm:text-2xl">Social</h1>
              {socialProfile && (
                <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 text-xs font-bold text-orange-400">
                  @{socialProfile.username}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-neutral-400">
              {followingIds.length} following • {followerIds.length} follower
              {followerIds.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {socialProfile && (
              <button
                type="button"
                onClick={() => {
                  setBioDraft(socialProfile.bio ?? '');
                  setShareMetricsDraft(socialProfile.share_body_metrics);
                  setEditingBio((v) => !v);
                }}
                className="rounded-xl border border-neutral-700 bg-[#1A1A1A] px-3 py-1.5 text-xs font-semibold text-white hover:border-orange-500"
              >
                Edit Bio
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOutSocial()}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-800 bg-black text-neutral-400 hover:text-white"
              title="Sign out of Social"
              aria-label="Sign out of Social"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Inline Bio & Privacy Editor */}
        {editingBio && socialProfile && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-neutral-800 bg-black p-3.5">
            <input
              type="text"
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Write a short lifting bio..."
              maxLength={240}
              className="w-full rounded-lg border border-neutral-700 bg-[#0D0D0D] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-300">
              <input
                type="checkbox"
                checked={shareMetricsDraft}
                onChange={(e) => setShareMetricsDraft(e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              <span>Show my height, weight & BMI on my public profile</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBio(false)}
                className="px-3 py-1 text-xs text-neutral-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateSocialProfile({
                    bio: bioDraft,
                    share_body_metrics: shareMetricsDraft,
                  });
                  setEditingBio(false);
                }}
                className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-black"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {schemaError && (
          <div className="mt-3 rounded-xl border border-orange-500/40 bg-orange-500/10 p-3 text-xs text-orange-300">
            {schemaError}
          </div>
        )}

        {pendingPosts.length > 0 && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-orange-400">
              {pendingPosts.length} queued workout{pendingPosts.length === 1 ? '' : 's'} ready to sync
            </span>
            <button
              type="button"
              disabled={isSyncingPosts}
              onClick={() => void syncPendingPosts().then(() => loadFeed(feedScope))}
              className="flex items-center gap-1 rounded-lg bg-orange-500 px-3 py-1 text-xs font-extrabold text-black"
            >
              <RefreshCw className={`h-3 w-3 ${isSyncingPosts ? 'animate-spin' : ''}`} />
              <span>{isSyncingPosts ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        )}

        {/* Sub-tab Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-neutral-800 bg-black p-1">
          <button
            type="button"
            onClick={() => setSubTab('feed')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              subTab === 'feed' ? 'bg-orange-500 text-black' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => setSubTab('formcheck')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              subTab === 'formcheck'
                ? 'bg-orange-500 text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Form Check
          </button>
          <button
            type="button"
            onClick={() => setSubTab('people')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              subTab === 'people'
                ? 'bg-orange-500 text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Friends
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: WORKOUT FEED */}
      {subTab === 'feed' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex gap-1 rounded-xl border border-neutral-800 bg-[#0D0D0D] p-1">
              <button
                type="button"
                onClick={() => setFeedScope('all')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  feedScope === 'all' ? 'bg-white text-black' : 'text-neutral-400'
                }`}
              >
                Community
              </button>
              <button
                type="button"
                onClick={() => setFeedScope('following')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  feedScope === 'following' ? 'bg-white text-black' : 'text-neutral-400'
                }`}
              >
                Following
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadFeed(feedScope)}
              className="flex items-center gap-1 rounded-lg border border-neutral-800 bg-[#0D0D0D] px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:border-orange-500"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${feedLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {feedLoading && feedPosts.length === 0 ? (
            <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-8 text-center text-sm text-neutral-400">
              Loading feed...
            </div>
          ) : feedPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-8 text-center text-sm text-neutral-400">
              No workouts posted yet. Finish a workout (with Share enabled) or follow friends in the Friends tab!
            </div>
          ) : (
            feedPosts.map((post) => {
              const isOwn = post.user_id === socialUser.id;
              const dt = new Intl.DateTimeFormat('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              }).format(new Date(post.completed_at));
              const commentsOpen = openCommentsId === post.id;

              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingUserId(post.user_id)}
                      className="text-left group"
                    >
                      <div className="text-sm font-bold text-white group-hover:text-orange-400">
                        {post.author?.display_name ?? 'Athlete'}{' '}
                        <span className="text-xs font-semibold text-orange-400">
                          @{post.author?.username ?? 'user'}
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500">{dt}</div>
                    </button>

                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => void deletePost(post.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-800 hover:text-orange-400"
                        title="Delete shared post"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-white">{post.title}</h2>
                    {post.notes && (
                      <p className="mt-1 text-xs text-neutral-300 italic">"{post.notes}"</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs tabular-nums">
                    <span className="rounded-lg bg-black px-2.5 py-1 text-neutral-300">
                      {formatDurationClock(post.duration_seconds)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-black px-2.5 py-1 font-semibold text-white">
                      <Dumbbell className="h-3 w-3 text-orange-400" />
                      {formatVolumeCompact(Number(post.total_volume_kg), unit)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 px-2.5 py-1 font-bold text-orange-400">
                      <Flame className="h-3 w-3" />~{post.calories_burned} kcal
                    </span>
                    <span className="rounded-lg bg-black px-2.5 py-1 text-neutral-300">
                      {post.working_sets} sets
                    </span>
                  </div>

                  {post.exercises_json?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.exercises_json.slice(0, 4).map((ex, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-neutral-800 bg-black px-2 py-0.5 text-[11px] text-neutral-300"
                        >
                          {ex.sets.length}× {ex.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Like & Comment Bar */}
                  <div className="flex items-center gap-3 border-t border-neutral-800 pt-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleLike(post.id)}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                        post.liked_by_me
                          ? 'bg-orange-500 text-black'
                          : 'bg-black text-neutral-300 hover:text-white'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${post.liked_by_me ? 'fill-black' : ''}`}
                      />
                      <span className="tabular-nums">{post.likes_count ?? 0}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenCommentsId(commentsOpen ? null : post.id)
                      }
                      className="flex items-center gap-1.5 rounded-lg bg-black px-2.5 py-1.5 text-xs font-semibold text-neutral-300 hover:text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-orange-400" />
                      <span className="tabular-nums">
                        {post.comments?.length ?? 0} Comments
                      </span>
                    </button>
                  </div>

                  {/* Comments Thread */}
                  {commentsOpen && (
                    <div className="space-y-2 border-t border-neutral-800 pt-3">
                      {(post.comments ?? []).map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg bg-black px-3 py-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => setViewingUserId(c.user_id)}
                            className="font-bold text-orange-400 hover:underline"
                          >
                            @{c.author?.username ?? 'user'}
                          </button>
                          <span className="ml-2 text-neutral-200">{c.body}</span>
                        </div>
                      ))}

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const txt = commentDrafts[post.id] ?? '';
                          if (!txt.trim()) return;
                          const res = await addComment(post.id, txt);
                          if (!res.error) {
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                          }
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={commentDrafts[post.id] ?? ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Write a comment..."
                          className="flex-1 rounded-xl border border-neutral-700 bg-black px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="flex items-center justify-center rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-extrabold text-black"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* SUB-TAB 2: VIDEO FORM CHECK (1-10 STAR RATINGS & SUGGESTIONS) */}
      {subTab === 'formcheck' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4">
            <div>
              <h2 className="text-sm font-extrabold text-white">Video Form Check</h2>
              <p className="text-xs text-neutral-400">
                Post a lift video so friends can rate form out of 10 stars & share tips
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUploadForm((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold text-black"
            >
              <Video className="h-4 w-4" />
              <span>Post Video</span>
            </button>
          </div>

          {showUploadForm && (
            <form
              onSubmit={handleUploadFormCheck}
              className="space-y-3 rounded-2xl border border-orange-500/40 bg-[#0D0D0D] p-4"
            >
              <div className="text-xs font-bold tracking-wide text-orange-400 uppercase">
                Upload Form Check Clip (max 25 MB)
              </div>

              {fcMsg && (
                <div className="rounded-lg border border-white/30 bg-white/10 px-3 py-2 text-xs text-white">
                  {fcMsg}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-300">
                  Exercise
                </label>
                <select
                  value={fcExerciseId}
                  onChange={(e) => setFcExerciseId(e.target.value)}
                  className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-xs font-semibold text-white"
                >
                  {state.exercises.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-300">
                  Question / Note for Friends
                </label>
                <input
                  type="text"
                  value={fcCaption}
                  onChange={(e) => setFcCaption(e.target.value)}
                  placeholder="e.g. How is my squat depth & bar path?"
                  className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-xs text-white placeholder-neutral-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-300">
                  Select Video File (.mp4 / .webm / .mov)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => setFcFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-neutral-700 bg-black p-2 text-xs text-neutral-300"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadForm(false)}
                  className="px-3 py-1.5 text-xs text-neutral-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={fcUploading}
                  className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-extrabold text-black disabled:opacity-50"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>{fcUploading ? 'Uploading...' : 'Publish Clip'}</span>
                </button>
              </div>
            </form>
          )}

          {formChecksLoading && formChecks.length === 0 ? (
            <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-8 text-center text-sm text-neutral-400">
              Loading form check videos...
            </div>
          ) : formChecks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-8 text-center text-sm text-neutral-400">
              No form check videos yet. Post the first clip!
            </div>
          ) : (
            formChecks.map((fc) => {
              const ratings = fc.ratings ?? [];
              const avgStars =
                ratings.length > 0
                  ? (ratings.reduce((a, r) => a + r.stars, 0) / ratings.length).toFixed(1)
                  : null;
              const myRating = ratings.find((r) => r.user_id === socialUser.id);
              const draft = ratingDrafts[fc.id] ?? {
                stars: myRating?.stars ?? 8,
                suggestion: myRating?.suggestion ?? '',
              };

              return (
                <article
                  key={fc.id}
                  className="space-y-3 rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingUserId(fc.user_id)}
                      className="text-left"
                    >
                      <div className="text-sm font-bold text-white hover:text-orange-400">
                        {fc.author?.display_name ?? 'Athlete'}{' '}
                        <span className="text-xs font-semibold text-orange-400">
                          @{fc.author?.username ?? 'user'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-neutral-400">
                        {fc.exercise_name}
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 px-2.5 py-1 text-xs font-extrabold text-orange-400 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                        {avgStars ? `${avgStars} / 10 (${ratings.length})` : 'Unrated'}
                      </span>

                      {fc.user_id === socialUser.id && (
                        <button
                          type="button"
                          onClick={() => void deleteFormCheck(fc.id, fc.video_path)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-800 hover:text-orange-400"
                          title="Delete video"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {fc.caption && <p className="text-xs text-neutral-200">{fc.caption}</p>}

                  <video
                    src={fc.video_url}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-80 w-full rounded-xl border border-neutral-800 bg-black"
                  />

                  {/* 1-10 Star Rating & Suggestion Input */}
                  <div className="space-y-2.5 rounded-xl border border-neutral-800 bg-black p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">Rate Form (1–10 Stars)</span>
                      <span className="font-extrabold text-orange-400 tabular-nums">
                        {draft.stars} / 10
                      </span>
                    </div>

                    <div className="grid grid-cols-10 gap-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                        const active = num <= draft.stars;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() =>
                              setRatingDrafts((prev) => ({
                                ...prev,
                                [fc.id]: { ...draft, stars: num },
                              }))
                            }
                            aria-label={`Rate ${num} out of 10 stars`}
                            className={`flex h-8 items-center justify-center rounded-md border text-[11px] font-bold transition ${
                              active
                                ? 'border-orange-500 bg-orange-500 text-black'
                                : 'border-neutral-800 bg-[#0D0D0D] text-neutral-400'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draft.suggestion}
                        onChange={(e) =>
                          setRatingDrafts((prev) => ({
                            ...prev,
                            [fc.id]: { ...draft, suggestion: e.target.value },
                          }))
                        }
                        placeholder="Add a form suggestion (e.g. keep chest proud)..."
                        className="flex-1 rounded-xl border border-neutral-700 bg-[#0D0D0D] px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void submitFormRating(fc.id, draft.stars, draft.suggestion)
                        }
                        className="rounded-xl bg-orange-500 px-3.5 py-1.5 text-xs font-extrabold text-black hover:bg-orange-400"
                      >
                        {myRating ? 'Update' : 'Submit'}
                      </button>
                    </div>

                    {ratings.length > 0 && (
                      <div className="space-y-1.5 border-t border-neutral-800 pt-2">
                        {ratings.map((rt) => (
                          <div key={rt.id} className="text-xs">
                            <button
                              type="button"
                              onClick={() => setViewingUserId(rt.user_id)}
                              className="font-bold text-orange-400 hover:underline"
                            >
                              @{rt.author?.username ?? 'user'}
                            </button>
                            <span className="ml-2 font-bold text-white tabular-nums">
                              {rt.stars}/10★
                            </span>
                            {rt.suggestion && (
                              <span className="ml-2 text-neutral-300">{rt.suggestion}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* SUB-TAB 3: PEOPLE & FRIENDS */}
      {subTab === 'people' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={peopleQuery}
              onChange={(e) => setPeopleQuery(e.target.value)}
              placeholder="Search people by @username or name..."
              className="w-full rounded-xl border border-neutral-800 bg-[#0D0D0D] py-2.5 pr-3 pl-9 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {peopleLoading && people.length === 0 ? (
            <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-8 text-center text-sm text-neutral-400">
              Loading athletes...
            </div>
          ) : filteredPeople.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-8 text-center text-sm text-neutral-400">
              No matching profiles found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredPeople.map((person) => {
                const isMe = person.id === socialUser.id;
                const isFollowing = followingIds.includes(person.id);
                const isFollower = followerIds.includes(person.id);
                const isFriend = isFollowing && isFollower;

                return (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => setViewingUserId(person.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-white hover:text-orange-400">
                          {person.display_name}
                        </span>
                        {isFriend && (
                          <span className="shrink-0 rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold text-orange-400">
                            Friend
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-orange-400">
                        @{person.username}
                      </div>
                      {person.bio && (
                        <div className="mt-0.5 truncate text-[11px] text-neutral-400">
                          {person.bio}
                        </div>
                      )}
                    </button>

                    {!isMe && (
                      <button
                        type="button"
                        onClick={() =>
                          isFollowing ? unfollowUser(person.id) : followUser(person.id)
                        }
                        className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          isFollowing
                            ? 'border border-neutral-700 bg-black text-white hover:border-orange-500'
                            : 'bg-orange-500 text-black hover:bg-orange-400'
                        }`}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-orange-400" />
                            <span>Following</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>Follow</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <UserProfileViewerModal
        userId={viewingUserId}
        onClose={() => setViewingUserId(null)}
      />
    </div>
  );
};
