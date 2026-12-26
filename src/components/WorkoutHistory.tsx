import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Edit3,
  Flame,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { useSocial } from '../context/SocialContext';
import { WorkoutSession } from '../types/fitness';
import {
  estimateWorkoutCalories,
  formatDurationClock,
  formatVolumeCompact,
  getSessionCompletedSetsCount,
  getSessionVolumeKg,
  kgToDisplay,
} from '../utils/metrics';
import { EditSessionModal } from './EditSessionModal';
import { ExerciseAnimation } from './ExerciseAnimation';
import { WorkoutPhotoPicker } from './WorkoutPhotoPicker';

export const WorkoutHistory: React.FC = () => {
  const {
    state,
    repeatWorkoutSession,
    saveSessionAsRoutine,
    deleteWorkoutSession,
  } = useFitness();
  const { queueWorkoutForSocial, isOnline } = useSocial();

  const unit = state.settings.weightUnit;
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingSession, setEditingSession] = useState<WorkoutSession | null>(null);
  const [sharingSession, setSharingSession] = useState<WorkoutSession | null>(null);
  const [sharePhotoUrl, setSharePhotoUrl] = useState<string | null>(null);
  const [shareCaption, setShareCaption] = useState('');
  const [savedToastId, setSavedToastId] = useState<string | null>(null);
  const [sharedToastId, setSharedToastId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(state.exercises.map((e) => [e.id, e])),
    [state.exercises]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...state.sessions].sort(
      (a, b) =>
        new Date(b.completedAt ?? b.startedAt).getTime() -
        new Date(a.completedAt ?? a.startedAt).getTime()
    );

    if (!q) return sorted;
    return sorted.filter((s) => {
      if (s.name.toLowerCase().includes(q)) return true;
      return s.exercises.some((ex) =>
        (exerciseMap.get(ex.exerciseId)?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.sessions, query, exerciseMap]);

  const handleSaveAsRoutine = (sessionId: string) => {
    const created = saveSessionAsRoutine(sessionId);
    if (created) {
      setSavedToastId(sessionId);
      window.setTimeout(() => setSavedToastId(null), 2200);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-white sm:text-2xl">
            <Calendar className="h-5 w-5 text-orange-400" />
            <span>Workout Logs</span>
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            {state.sessions.length} logged workout{state.sessions.length === 1 ? '' : 's'} — view, edit, or delete anytime
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by workout or lift..."
            className="w-full rounded-xl border border-neutral-700 bg-black py-2 pr-3 pl-9 text-sm text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
          />
        </div>
      </div>

      {filteredSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 bg-[#0D0D0D] p-10 text-center text-sm text-neutral-400">
          {state.sessions.length === 0
            ? 'No completed workouts yet. Finish a workout to see it here.'
            : `No workouts match "${query}".`}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((session) => {
            const isExpanded = expandedId === session.id;
            const volKg = getSessionVolumeKg(session);
            const setsCount = getSessionCompletedSetsCount(session);
            const kcal = estimateWorkoutCalories(
              session,
              state.exercises,
              state.profile
            );
            const dt = new Date(session.completedAt ?? session.startedAt);
            const dateStr = new Intl.DateTimeFormat('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }).format(dt);

            return (
              <article
                key={session.id}
                className="overflow-hidden rounded-2xl border border-neutral-800 bg-[#0D0D0D]"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : session.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-base font-bold text-white">
                          {session.name}
                        </h2>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-neutral-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400 tabular-nums">
                        <span>{dateStr}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-neutral-500" />
                          {formatDurationClock(session.durationSeconds)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-white font-semibold">
                          <Dumbbell className="h-3 w-3 text-orange-400" />
                          {formatVolumeCompact(volKg, unit)}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/15 px-2 py-0.5 font-bold text-orange-400">
                          <Flame className="h-3 w-3" />
                          ~{kcal} kcal
                        </span>
                        <span>{setsCount} working sets</span>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSharingSession(session);
                          setSharePhotoUrl(null);
                          setShareCaption(session.notes ?? '');
                        }}
                        className="flex h-8 items-center gap-1 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2.5 text-xs font-semibold text-white hover:border-orange-500 hover:text-orange-400"
                        title="Share workout to Social Feed"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">
                          {sharedToastId === session.id
                            ? isOnline
                              ? 'Posted!'
                              : 'Queued!'
                            : 'Share'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingSession(session)}
                        className="flex h-8 items-center gap-1 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2.5 text-xs font-semibold text-white hover:border-orange-500 hover:text-orange-400"
                        title="Edit logged workout"
                        aria-label={`Edit ${session.name}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => repeatWorkoutSession(session.id)}
                        className="flex h-8 items-center gap-1 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2.5 text-xs font-semibold text-white hover:border-orange-500 hover:text-orange-400"
                        title="Repeat workout"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Repeat</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveAsRoutine(session.id)}
                        className="flex h-8 items-center gap-1 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2.5 text-xs font-semibold text-white hover:border-orange-500 hover:text-orange-400"
                        title="Save as Routine template"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">
                          {savedToastId === session.id ? 'Saved!' : 'Save Routine'}
                        </span>
                      </button>

                      {confirmDeleteId === session.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              deleteWorkoutSession(session.id);
                              setConfirmDeleteId(null);
                            }}
                            className="flex h-8 items-center rounded-lg bg-orange-500 px-2.5 text-xs font-bold text-black"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="flex h-8 items-center rounded-lg bg-neutral-800 px-2 text-xs text-neutral-300 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(session.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-800 hover:text-orange-400"
                          aria-label={`Delete ${session.name}`}
                          title="Delete logged workout"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsed Exercise Chips */}
                  {!isExpanded && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {session.exercises.map((ex) => {
                        const def = exerciseMap.get(ex.exerciseId);
                        const completed = ex.sets.filter((s) => s.completed).length;
                        return (
                          <span
                            key={ex.id}
                            className="rounded-lg bg-black px-2.5 py-1 text-[11px] text-neutral-300"
                          >
                            {completed}× {def?.name ?? 'Exercise'}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Expanded Set Breakdown */}
                {isExpanded && (
                  <div className="border-t border-neutral-800 bg-black p-4 space-y-3">
                    {session.notes && (
                      <p className="rounded-xl border border-neutral-800 bg-[#0D0D0D] px-3 py-2 text-xs text-neutral-300 italic">
                        "{session.notes}"
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {session.exercises.map((ex) => {
                        const def = exerciseMap.get(ex.exerciseId);
                        return (
                          <div
                            key={ex.id}
                            className="rounded-xl border border-neutral-800 bg-[#0D0D0D] p-3"
                          >
                            <div className="flex items-center gap-2.5">
                              <ExerciseAnimation
                                exerciseId={ex.exerciseId}
                                muscleGroup={def?.muscleGroup}
                                exerciseName={def?.name}
                                size="sm"
                              />
                              <div className="text-xs font-bold text-white">
                                {def?.name ?? 'Exercise'}
                              </div>
                            </div>
                            <div className="mt-2 space-y-1">
                              {ex.sets.map((s) => (
                                <div
                                  key={s.id}
                                  className="flex items-center justify-between text-xs tabular-nums"
                                >
                                  <span className="text-neutral-400">
                                    {s.isWarmup ? 'Warmup' : `Set ${s.setNumber}`}
                                  </span>
                                  <span className="font-semibold text-neutral-200">
                                    {kgToDisplay(s.weightKg, unit)} {unit} × {s.reps} reps
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {editingSession && (
        <EditSessionModal
          key={editingSession.id}
          session={editingSession}
          onClose={() => setEditingSession(null)}
        />
      )}

      {sharingSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Share Workout to Social"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-white">Share to Social Feed</h2>
                <p className="text-xs text-neutral-400">{sharingSession.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSharingSession(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-300">
                  Workout Photo (Camera or Gallery)
                </label>
                <WorkoutPhotoPicker
                  photoDataUrl={sharePhotoUrl}
                  onChange={setSharePhotoUrl}
                  compact
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-300">
                  Caption / Notes (Optional)
                </label>
                <textarea
                  value={shareCaption}
                  onChange={(e) => setShareCaption(e.target.value)}
                  rows={2}
                  placeholder="How did the session feel?"
                  className="w-full rounded-xl border border-neutral-700 bg-black px-3 py-2 text-xs text-white placeholder-neutral-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSharingSession(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  queueWorkoutForSocial(sharingSession, sharePhotoUrl, shareCaption);
                  const id = sharingSession.id;
                  setSharingSession(null);
                  setSharedToastId(id);
                  window.setTimeout(() => setSharedToastId(null), 2200);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-extrabold text-black hover:bg-orange-400"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{isOnline ? 'Post to Feed' : 'Queue Offline'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
