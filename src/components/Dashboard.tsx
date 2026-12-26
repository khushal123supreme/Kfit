import React, { useMemo } from 'react';
import {
  Activity,
  Award,
  Calendar,
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import {
  computeStreakStats,
  estimateWorkoutCalories,
  formatDurationClock,
  formatVolumeCompact,
  getMuscleGroupDistribution,
  getSessionCompletedSetsCount,
  getSessionVolumeKg,
  getWeeklyVolumeSeries,
} from '../utils/metrics';
import { VolumeChart } from './VolumeChart';
import { BMIGauge } from './BMIGauge';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface DashboardProps {
  onEditProfile: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onEditProfile }) => {
  const {
    state,
    setActiveTab,
    startBlankWorkout,
    startWorkoutFromRoutine,
    repeatWorkoutSession,
  } = useFitness();

  const unit = state.settings.weightUnit;

  const streak = useMemo(
    () => computeStreakStats(state.sessions, state.settings.weeklyGoal),
    [state.sessions, state.settings.weeklyGoal]
  );

  const weeklySeries = useMemo(
    () => getWeeklyVolumeSeries(state.sessions, unit, 8),
    [state.sessions, unit]
  );

  const thisWeekVolKg = weeklySeries[weeklySeries.length - 1]?.volumeKg ?? 0;
  const lastWeekVolKg = weeklySeries[weeklySeries.length - 2]?.volumeKg ?? 0;
  const weekDeltaPct =
    lastWeekVolKg > 0
      ? Math.round(((thisWeekVolKg - lastWeekVolKg) / lastWeekVolKg) * 100)
      : null;

  const muscleSplit = useMemo(
    () => getMuscleGroupDistribution(state.sessions, state.exercises, 30),
    [state.sessions, state.exercises]
  );

  const totalSets30d = useMemo(
    () => muscleSplit.reduce((acc, m) => acc + m.sets, 0),
    [muscleSplit]
  );

  const recentSessions = useMemo(() => state.sessions.slice(0, 4), [state.sessions]);
  const goalPct = Math.min(100, Math.round((streak.currentWeekCount / streak.weeklyGoal) * 100));

  return (
    <div className="space-y-5">
      {/* Hero Weekly Streak & Quick Start Banner */}
      <section className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Streak Stats */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-400">
                <Flame className="h-3.5 w-3.5 fill-orange-500/30" />
                {streak.currentStreakWeeks} Week Streak
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-black px-3 py-1 text-xs font-medium text-neutral-300">
                <Trophy className="h-3.5 w-3.5 text-orange-400" />
                Best: {streak.bestStreakWeeks} wk{streak.bestStreakWeeks === 1 ? '' : 's'}
              </span>
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {streak.currentWeekCount >= streak.weeklyGoal
                  ? 'Weekly goal crushed!'
                  : `${streak.weeklyGoal - streak.currentWeekCount} more workout${
                      streak.weeklyGoal - streak.currentWeekCount === 1 ? '' : 's'
                    } to keep your streak`}
              </h1>
              <p className="mt-1 text-sm text-neutral-400">
                This week:{' '}
                <span className="font-semibold text-white tabular-nums">
                  {streak.currentWeekCount} / {streak.weeklyGoal}
                </span>{' '}
                sessions completed
              </p>
            </div>

            {/* Mon-Sun Day Pills + Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                {DAY_LABELS.map((label, idx) => {
                  const done = streak.currentWeekDays[idx];
                  return (
                    <div
                      key={idx}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition ${
                        done
                          ? 'bg-orange-500 text-black'
                          : 'border border-neutral-800 bg-black text-neutral-500'
                      }`}
                      title={done ? 'Workout completed' : 'No workout logged'}
                    >
                      {label}
                    </div>
                  );
                })}
              </div>
              <div className="h-1.5 max-w-xs overflow-hidden rounded-full bg-neutral-800">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-300"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:items-end">
            {state.activeWorkout ? (
              <button
                type="button"
                data-tour="start-workout"
                onClick={() => setActiveTab('workout')}
                className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-black transition hover:bg-orange-400 active:scale-[0.98]"
              >
                <Activity className="h-4 w-4" />
                <span>Resume Active Workout</span>
              </button>
            ) : (
              <button
                type="button"
                data-tour="start-workout"
                onClick={() => startBlankWorkout()}
                className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-black transition hover:bg-orange-400 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-black" />
                <span>Start Empty Workout</span>
              </button>
            )}

            {state.routines.length > 0 && !state.activeWorkout && (
              <div className="flex flex-wrap gap-1.5 lg:justify-end">
                {state.routines.slice(0, 2).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => startWorkoutFromRoutine(r.id)}
                    className="rounded-lg border border-neutral-800 bg-[#1A1A1A] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-orange-500 hover:text-orange-400"
                  >
                    ▶ {r.name.split('—')[0].trim()}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-400">
            <span>This Week Volume</span>
            <Dumbbell className="h-4 w-4 text-orange-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="tabular-nums text-2xl font-extrabold text-white">
              {formatVolumeCompact(thisWeekVolKg, unit)}
            </span>
            {weekDeltaPct !== null && (
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                  weekDeltaPct >= 0
                    ? 'bg-orange-500/15 text-orange-400'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {weekDeltaPct >= 0 ? '+' : ''}
                {weekDeltaPct}% vs last wk
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-400">
            <span>Total Workouts</span>
            <Calendar className="h-4 w-4 text-white" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="tabular-nums text-2xl font-extrabold text-white">
              {streak.totalWorkouts}
            </span>
            <span className="text-xs text-neutral-400">
              {state.routines.length} routine{state.routines.length === 1 ? '' : 's'} saved
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-400">
            <span>Working Sets (30d)</span>
            <Award className="h-4 w-4 text-orange-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="tabular-nums text-2xl font-extrabold text-white">
              {totalSets30d}
            </span>
            <span className="text-xs text-neutral-400">
              {muscleSplit[0] ? `Top: ${muscleSplit[0].muscleGroup}` : 'No sets yet'}
            </span>
          </div>
        </div>
      </div>

      {/* BMI Speedometer & Weekly Volume Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
        <BMIGauge onEditProfile={onEditProfile} />
        <VolumeChart />
      </div>

      {/* Bottom Grid: Muscle Split + Recent Workouts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Muscle Split */}
        <section className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white sm:text-base">
              30-Day Muscle Split
            </h2>
            <span className="text-xs text-neutral-400">{totalSets30d} total sets</span>
          </div>

          {muscleSplit.length === 0 ? (
            <p className="mt-6 text-center text-sm text-neutral-400">
              Complete a workout to track muscle distribution.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {muscleSplit.slice(0, 5).map((item) => {
                const pct = totalSets30d > 0 ? Math.round((item.sets / totalSets30d) * 100) : 0;
                return (
                  <div key={item.muscleGroup} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{item.muscleGroup}</span>
                      <span className="tabular-nums text-neutral-400">
                        {item.sets} sets ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-black">
                      <div
                        className="h-full rounded-full bg-orange-500"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Workouts */}
        <section className="rounded-2xl border border-neutral-800 bg-[#0D0D0D] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white sm:text-base">Recent Workouts</h2>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="flex items-center gap-0.5 text-xs font-semibold text-orange-400 hover:text-orange-300"
            >
              <span>All Logs</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <p className="mt-6 text-center text-sm text-neutral-400">
              No completed workouts yet. Tap Start Empty Workout above!
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {recentSessions.map((session) => {
                const volKg = getSessionVolumeKg(session);
                const setsCount = getSessionCompletedSetsCount(session);
                const kcal = estimateWorkoutCalories(
                  session,
                  state.exercises,
                  state.profile
                );
                const dateLabel = new Intl.DateTimeFormat('en-US', {
                  month: 'short',
                  day: 'numeric',
                }).format(new Date(session.completedAt ?? session.startedAt));

                return (
                  <li
                    key={session.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">
                        {session.name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-neutral-400 tabular-nums">
                        <span>{dateLabel}</span>
                        <span>•</span>
                        <span>{formatVolumeCompact(volKg, unit)}</span>
                        <span>•</span>
                        <span className="font-semibold text-orange-400">~{kcal} kcal</span>
                        <span>•</span>
                        <span>{setsCount} sets</span>
                        <span>•</span>
                        <span>{formatDurationClock(session.durationSeconds)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => repeatWorkoutSession(session.id)}
                      className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-neutral-700 bg-[#1A1A1A] px-2.5 text-xs font-semibold text-white transition hover:border-orange-500 hover:text-orange-400"
                      title="Repeat this workout"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Repeat</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
