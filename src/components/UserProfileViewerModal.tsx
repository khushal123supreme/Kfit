import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { useSocial } from '../context/SocialContext';
import { SocialProfile, WorkoutPostRow } from '../lib/supabase';
import {
  calculateBMI,
  formatDurationClock,
  formatVolumeCompact,
  getBMICategory,
  kgToDisplay,
} from '../utils/metrics';

interface UserProfileViewerModalProps {
  userId: string | null;
  onClose: () => void;
}

export const UserProfileViewerModal: React.FC<UserProfileViewerModalProps> = ({
  userId,
  onClose,
}) => {
  const { state } = useFitness();
  const {
    socialUser,
    followingIds,
    followerIds,
    followUser,
    unfollowUser,
    fetchUserHistory,
  } = useSocial();

  const unit = state.settings.weightUnit;
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [posts, setPosts] = useState<WorkoutPostRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    setError(null);

    fetchUserHistory(userId).then((res) => {
      if (!active) return;
      setProfile(res.profile);
      setPosts(res.posts);
      if (res.error) setError(res.error);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userId, fetchUserHistory]);

  if (!userId) return null;

  const isMe = socialUser?.id === userId;
  const isFollowing = followingIds.includes(userId);
  const isFollower = followerIds.includes(userId);
  const isMutualFriend = isFollowing && isFollower;

  const totalVolumeKg = posts.reduce((acc, p) => acc + Number(p.total_volume_kg || 0), 0);
  const totalKcal = posts.reduce((acc, p) => acc + Number(p.calories_burned || 0), 0);

  const bmi =
    profile?.share_body_metrics && profile.weight_kg && profile.height_cm
      ? calculateBMI(Number(profile.weight_kg), Number(profile.height_cm))
      : null;
  const bmiCat = bmi ? getBMICategory(bmi) : null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-black/85 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="User Profile and Workout History"
    >
      <div className="flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-neutral-800 bg-[#0D0D0D] sm:max-w-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-white">
              {profile ? profile.display_name : 'Athlete Profile'}
            </h2>
            {profile && (
              <p className="text-xs font-semibold text-orange-400">@{profile.username}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
            aria-label="Close profile viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-neutral-400">
              Loading athlete profile & workout history...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-orange-500/40 bg-orange-500/10 p-4 text-xs text-orange-300">
              {error}
            </div>
          ) : !profile ? (
            <div className="py-10 text-center text-sm text-neutral-400">
              Profile not found.
            </div>
          ) : (
            <>
              {/* Profile Summary */}
              <div className="rounded-2xl border border-neutral-800 bg-black p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-white">
                        {profile.display_name}
                      </span>
                      {isMutualFriend && (
                        <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-400">
                          Friend
                        </span>
                      )}
                    </div>
                    {profile.bio && (
                      <p className="text-xs text-neutral-300">{profile.bio}</p>
                    )}
                    {profile.share_body_metrics &&
                      profile.height_cm &&
                      profile.weight_kg && (
                        <div className="pt-1 text-xs text-neutral-400 tabular-nums">
                          {profile.height_cm} cm •{' '}
                          {kgToDisplay(Number(profile.weight_kg), unit)} {unit}
                          {profile.age ? ` • Age ${profile.age}` : ''}
                          {bmi && bmiCat ? ` • BMI ${bmi.toFixed(1)} (${bmiCat.label})` : ''}
                        </div>
                      )}
                  </div>

                  {!isMe && (
                    <button
                      type="button"
                      onClick={() =>
                        isFollowing ? unfollowUser(profile.id) : followUser(profile.id)
                      }
                      className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                        isFollowing
                          ? 'border border-neutral-700 bg-[#1A1A1A] text-white hover:border-orange-500'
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

                {/* Stats */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-neutral-800 bg-[#0D0D0D] p-2.5 text-center">
                    <div className="text-[10px] text-neutral-400 uppercase">Workouts</div>
                    <div className="mt-0.5 text-sm font-extrabold text-white tabular-nums">
                      {posts.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-neutral-800 bg-[#0D0D0D] p-2.5 text-center">
                    <div className="text-[10px] text-neutral-400 uppercase">Volume</div>
                    <div className="mt-0.5 text-sm font-extrabold text-orange-400 tabular-nums">
                      {formatVolumeCompact(totalVolumeKg, unit)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-neutral-800 bg-[#0D0D0D] p-2.5 text-center">
                    <div className="text-[10px] text-neutral-400 uppercase">Calories</div>
                    <div className="mt-0.5 text-sm font-extrabold text-white tabular-nums">
                      {totalKcal.toLocaleString()} kcal
                    </div>
                  </div>
                </div>
              </div>

              {/* Workout History */}
              <div className="space-y-2.5">
                <h3 className="flex items-center gap-2 text-xs font-bold tracking-wider text-neutral-400 uppercase">
                  <Calendar className="h-3.5 w-3.5 text-orange-400" />
                  <span>Workout History ({posts.length})</span>
                </h3>

                {posts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-neutral-800 bg-black p-6 text-center text-xs text-neutral-400">
                    No shared workouts yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {posts.map((post) => {
                      const isExpanded = expandedPostId === post.id;
                      const dt = new Intl.DateTimeFormat('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }).format(new Date(post.completed_at));

                      return (
                        <div
                          key={post.id}
                          className="rounded-xl border border-neutral-800 bg-black p-3.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPostId(isExpanded ? null : post.id)
                            }
                            className="flex w-full items-start justify-between gap-2 text-left"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-white">
                                {post.title}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-neutral-400 tabular-nums">
                                <span>{dt}</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDurationClock(post.duration_seconds)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-white font-semibold">
                                  <Dumbbell className="h-3 w-3 text-orange-400" />
                                  {formatVolumeCompact(Number(post.total_volume_kg), unit)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-orange-400 font-semibold">
                                  <Flame className="h-3 w-3" />
                                  ~{post.calories_burned} kcal
                                </span>
                              </div>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 shrink-0 text-neutral-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="mt-3 space-y-2 border-t border-neutral-800 pt-3">
                              {post.photo_url && (
                                <img
                                  src={post.photo_url}
                                  alt={`${post.title} photo`}
                                  className="max-h-72 w-full rounded-xl border border-neutral-800 object-cover"
                                />
                              )}
                              {post.notes && (
                                <p className="text-xs text-neutral-300 italic">
                                  "{post.notes}"
                                </p>
                              )}
                              {post.exercises_json?.map((ex, i) => (
                                <div
                                  key={`${ex.exerciseId}-${i}`}
                                  className="rounded-lg border border-neutral-800 bg-[#0D0D0D] p-2.5"
                                >
                                  <div className="text-xs font-bold text-white">
                                    {ex.name}
                                  </div>
                                  <div className="mt-1 space-y-0.5">
                                    {ex.sets.map((s, si) => (
                                      <div
                                        key={si}
                                        className="flex justify-between text-[11px] text-neutral-300 tabular-nums"
                                      >
                                        <span className="text-neutral-500">
                                          {s.isWarmup ? 'Warmup' : `Set ${s.setNumber}`}
                                        </span>
                                        <span>
                                          {kgToDisplay(s.weightKg, unit)} {unit} × {s.reps}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
