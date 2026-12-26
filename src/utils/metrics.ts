import {
  ExerciseDefinition,
  MuscleGroup,
  UserProfile,
  WeightUnit,
  WorkoutSession,
} from '../types/fitness';

export const KG_TO_LBS = 2.2046226218;

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function kgToDisplay(weightKg: number, unit: WeightUnit): number {
  if (unit === 'kg') return roundToOneDecimal(weightKg);
  return roundToOneDecimal(weightKg * KG_TO_LBS);
}

export function displayToKg(displayWeight: number, unit: WeightUnit): number {
  if (!Number.isFinite(displayWeight) || displayWeight < 0) return 0;
  if (unit === 'kg') return displayWeight;
  return displayWeight / KG_TO_LBS;
}

export function formatWeight(weightKg: number, unit: WeightUnit): string {
  return `${kgToDisplay(weightKg, unit)} ${unit}`;
}

export function convertVolumeKg(volumeKg: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(volumeKg);
  return Math.round(volumeKg * KG_TO_LBS);
}

export function formatVolumeCompact(volumeKg: number, unit: WeightUnit): string {
  const val = convertVolumeKg(volumeKg, unit);
  if (val >= 10000) {
    return `${(val / 1000).toFixed(1)}k ${unit}`;
  }
  return `${val.toLocaleString()} ${unit}`;
}

export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export function getSessionVolumeKg(session: WorkoutSession): number {
  let total = 0;
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      if (set.completed && !set.isWarmup && set.weightKg > 0 && set.reps > 0) {
        total += set.weightKg * set.reps;
      }
    }
  }
  return total;
}

export function getSessionCompletedSetsCount(session: WorkoutSession): number {
  let count = 0;
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      if (set.completed && !set.isWarmup) count += 1;
    }
  }
  return count;
}

export function getWeekStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(date: Date): string {
  return formatLocalDateKey(getWeekStart(date));
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export interface StreakStats {
  currentStreakWeeks: number;
  bestStreakWeeks: number;
  currentWeekCount: number;
  weeklyGoal: number;
  currentWeekDays: boolean[]; // Mon (0) -> Sun (6)
  totalWorkouts: number;
}

export function computeStreakStats(
  sessions: WorkoutSession[],
  weeklyGoal: number,
  referenceDate: Date = new Date()
): StreakStats {
  const safeGoal = Math.max(1, Math.min(7, Math.floor(weeklyGoal)));
  const weekCounts = new Map<string, number>();
  const currentWeekStart = getWeekStart(referenceDate);
  const currentWeekKey = formatLocalDateKey(currentWeekStart);
  const currentWeekDays = [false, false, false, false, false, false, false];

  const completedSessions = sessions.filter((s) => Boolean(s.completedAt || s.startedAt));

  for (const session of completedSessions) {
    const dt = new Date(session.completedAt ?? session.startedAt);
    if (Number.isNaN(dt.getTime())) continue;
    const wKey = getWeekKey(dt);
    weekCounts.set(wKey, (weekCounts.get(wKey) ?? 0) + 1);

    if (wKey === currentWeekKey) {
      const dayIdx = (dt.getDay() + 6) % 7; // Mon=0 .. Sun=6
      currentWeekDays[dayIdx] = true;
    }
  }

  const currentWeekCount = weekCounts.get(currentWeekKey) ?? 0;

  // Current streak: include current week if goal already met, otherwise start from previous week
  let cursor = currentWeekCount >= safeGoal ? currentWeekStart : addDays(currentWeekStart, -7);
  let currentStreakWeeks = 0;

  while (true) {
    const key = formatLocalDateKey(cursor);
    const count = weekCounts.get(key) ?? 0;
    if (count >= safeGoal) {
      currentStreakWeeks += 1;
      cursor = addDays(cursor, -7);
    } else {
      break;
    }
  }

  // Best streak across all recorded weeks
  let bestStreakWeeks = currentStreakWeeks;
  if (weekCounts.size > 0) {
    const sortedWeekKeys = Array.from(weekCounts.keys()).sort();
    const earliestParts = sortedWeekKeys[0].split('-').map(Number);
    let scan = new Date(earliestParts[0], earliestParts[1] - 1, earliestParts[2]);
    let running = 0;

    while (scan.getTime() <= currentWeekStart.getTime()) {
      const key = formatLocalDateKey(scan);
      if ((weekCounts.get(key) ?? 0) >= safeGoal) {
        running += 1;
        if (running > bestStreakWeeks) bestStreakWeeks = running;
      } else {
        running = 0;
      }
      scan = addDays(scan, 7);
    }
  }

  return {
    currentStreakWeeks,
    bestStreakWeeks,
    currentWeekCount,
    weeklyGoal: safeGoal,
    currentWeekDays,
    totalWorkouts: completedSessions.length,
  };
}

export interface WeeklyVolumePoint {
  weekKey: string;
  label: string;
  rangeLabel: string;
  volumeKg: number;
  volumeDisplay: number;
  workoutCount: number;
  setsCount: number;
}

export function getWeeklyVolumeSeries(
  sessions: WorkoutSession[],
  unit: WeightUnit,
  weeksCount = 8,
  referenceDate: Date = new Date()
): WeeklyVolumePoint[] {
  const currentWeekStart = getWeekStart(referenceDate);
  const buckets = new Map<string, { volumeKg: number; workoutCount: number; setsCount: number }>();

  for (let i = weeksCount - 1; i >= 0; i--) {
    const ws = addDays(currentWeekStart, -7 * i);
    buckets.set(formatLocalDateKey(ws), { volumeKg: 0, workoutCount: 0, setsCount: 0 });
  }

  for (const session of sessions) {
    const dt = new Date(session.completedAt ?? session.startedAt);
    if (Number.isNaN(dt.getTime())) continue;
    const key = getWeekKey(dt);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.volumeKg += getSessionVolumeKg(session);
      bucket.workoutCount += 1;
      bucket.setsCount += getSessionCompletedSetsCount(session);
    }
  }

  const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const points: WeeklyVolumePoint[] = [];

  for (let i = weeksCount - 1; i >= 0; i--) {
    const ws = addDays(currentWeekStart, -7 * i);
    const we = addDays(ws, 6);
    const key = formatLocalDateKey(ws);
    const data = buckets.get(key)!;
    points.push({
      weekKey: key,
      label: i === 0 ? 'This Wk' : monthFmt.format(ws),
      rangeLabel: `${monthFmt.format(ws)} – ${monthFmt.format(we)}`,
      volumeKg: data.volumeKg,
      volumeDisplay: convertVolumeKg(data.volumeKg, unit),
      workoutCount: data.workoutCount,
      setsCount: data.setsCount,
    });
  }

  return points;
}

export interface ExerciseHistoryPoint {
  sessionId: string;
  dateIso: string;
  label: string;
  sessionName: string;
  maxWeightKg: number;
  estimated1RMKg: number;
  volumeKg: number;
  bestReps: number;
}

export function getExerciseHistorySeries(
  sessions: WorkoutSession[],
  exerciseId: string
): ExerciseHistoryPoint[] {
  const shortFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const sorted = [...sessions].sort(
    (a, b) =>
      new Date(a.completedAt ?? a.startedAt).getTime() -
      new Date(b.completedAt ?? b.startedAt).getTime()
  );

  const points: ExerciseHistoryPoint[] = [];
  for (const session of sorted) {
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;

    let maxWeightKg = 0;
    let estimated1RMKg = 0;
    let volumeKg = 0;
    let bestReps = 0;

    for (const set of ex.sets) {
      if (!set.completed || set.isWarmup || set.weightKg <= 0 || set.reps <= 0) continue;
      if (set.weightKg > maxWeightKg) {
        maxWeightKg = set.weightKg;
        bestReps = set.reps;
      }
      const est = calculateEpley1RM(set.weightKg, set.reps);
      if (est > estimated1RMKg) {
        estimated1RMKg = est;
      }
      volumeKg += set.weightKg * set.reps;
    }

    if (maxWeightKg > 0) {
      const dt = new Date(session.completedAt ?? session.startedAt);
      points.push({
        sessionId: session.id,
        dateIso: dt.toISOString(),
        label: shortFmt.format(dt),
        sessionName: session.name,
        maxWeightKg,
        estimated1RMKg,
        volumeKg,
        bestReps,
      });
    }
  }

  return points;
}

export interface ExercisePersonalRecord {
  maxWeightKg: number;
  maxEstimated1RMKg: number;
}

export function getExercisePersonalRecord(
  sessions: WorkoutSession[],
  exerciseId: string,
  excludeSessionId?: string
): ExercisePersonalRecord {
  let maxWeightKg = 0;
  let maxEstimated1RMKg = 0;

  for (const session of sessions) {
    if (excludeSessionId && session.id === excludeSessionId) continue;
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    for (const set of ex.sets) {
      if (!set.completed || set.isWarmup || set.weightKg <= 0 || set.reps <= 0) continue;
      if (set.weightKg > maxWeightKg) maxWeightKg = set.weightKg;
      const e1rm = calculateEpley1RM(set.weightKg, set.reps);
      if (e1rm > maxEstimated1RMKg) maxEstimated1RMKg = e1rm;
    }
  }

  return { maxWeightKg, maxEstimated1RMKg };
}

export function getPreviousSetPerformance(
  sessions: WorkoutSession[],
  exerciseId: string,
  setIndex: number
): { weightKg: number; reps: number } | null {
  const sorted = [...sessions].sort(
    (a, b) =>
      new Date(b.completedAt ?? b.startedAt).getTime() -
      new Date(a.completedAt ?? a.startedAt).getTime()
  );

  for (const session of sorted) {
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    const completedWorking = ex.sets.filter((s) => s.completed && !s.isWarmup);
    if (completedWorking.length === 0) continue;
    const target = completedWorking[setIndex] ?? completedWorking[completedWorking.length - 1];
    if (target) {
      return { weightKg: target.weightKg, reps: target.reps };
    }
  }
  return null;
}

export function getMuscleGroupDistribution(
  sessions: WorkoutSession[],
  exercises: ExerciseDefinition[],
  daysBack = 30,
  referenceDate: Date = new Date()
): Array<{ muscleGroup: MuscleGroup; sets: number; volumeKg: number }> {
  const cutoff = referenceDate.getTime() - daysBack * 24 * 60 * 60 * 1000;
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const counts = new Map<MuscleGroup, { sets: number; volumeKg: number }>();

  for (const session of sessions) {
    const ts = new Date(session.completedAt ?? session.startedAt).getTime();
    if (ts < cutoff) continue;
    for (const ex of session.exercises) {
      const def = exMap.get(ex.exerciseId);
      if (!def) continue;
      for (const set of ex.sets) {
        if (!set.completed || set.isWarmup) continue;
        const entry = counts.get(def.muscleGroup) ?? { sets: 0, volumeKg: 0 };
        entry.sets += 1;
        entry.volumeKg += set.weightKg * set.reps;
        counts.set(def.muscleGroup, entry);
      }
    }
  }

  return Array.from(counts.entries())
    .map(([muscleGroup, data]) => ({ muscleGroup, ...data }))
    .sort((a, b) => b.sets - a.sets);
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(Math.max(0, cm) / 2.54);
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
}

export function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = Math.max(0, feet) * 12 + Math.max(0, inches);
  return Math.round(totalInches * 2.54 * 10) / 10;
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export interface BMICategoryInfo {
  zone: 'underweight' | 'normal' | 'obese';
  label: string;
  rangeText: string;
}

export function getBMICategory(bmi: number): BMICategoryInfo {
  if (bmi < 18.5) {
    return { zone: 'underweight', label: 'Underweight', rangeText: '< 18.5' };
  }
  if (bmi < 25) {
    return { zone: 'normal', label: 'Normal', rangeText: '18.5 – 24.9' };
  }
  return {
    zone: 'obese',
    label: bmi >= 30 ? 'Obese' : 'Overweight (High)',
    rangeText: '≥ 25.0',
  };
}

const MUSCLE_MET: Record<MuscleGroup, number> = {
  Cardio: 7.2,
  Legs: 5.5,
  Back: 5.0,
  Chest: 4.8,
  Shoulders: 4.3,
  Core: 4.0,
  Arms: 3.8,
};

export function estimateWorkoutCalories(
  session: WorkoutSession,
  exercises: ExerciseDefinition[],
  profile: UserProfile | null,
  durationOverrideSeconds?: number
): number {
  const durationSec = Math.max(0, durationOverrideSeconds ?? session.durationSeconds);
  const durationMinutes = durationSec / 60;
  if (durationMinutes <= 0.25) return 0;

  const exMap = new Map(exercises.map((e) => [e.id, e]));
  let totalSets = 0;
  let weightedMetSum = 0;

  for (const ex of session.exercises) {
    const def = exMap.get(ex.exerciseId);
    const met = def ? MUSCLE_MET[def.muscleGroup] : 4.5;
    for (const set of ex.sets) {
      if (!set.completed) continue;
      const weightFactor = set.isWarmup ? 0.65 : 1;
      totalSets += weightFactor;
      weightedMetSum += met * weightFactor;
    }
  }

  // If no sets are marked completed yet, estimate lightly from duration only when finished
  if (totalSets <= 0) {
    return 0;
  }

  const weightKg = profile?.weightKg ?? 70;
  const heightCm = profile?.heightCm ?? 175;
  const age = profile?.age ?? 28;
  const sex = profile?.sex ?? 'other';

  // Mifflin-St Jeor RMR scaled to kcal/min
  const sexOffset = sex === 'female' ? -161 : sex === 'male' ? 5 : -78;
  const bmr = Math.max(900, 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset);
  const kcalPerMinRest = bmr / 1440;

  const avgMet = weightedMetSum / totalSets;
  const setsPerMin = totalSets / Math.max(5, durationMinutes);
  const paceFactor = Math.min(1.25, Math.max(0.75, 0.78 + setsPerMin * 0.65));

  const effectiveMet = avgMet * paceFactor;
  return Math.max(1, Math.round(effectiveMet * kcalPerMinRest * durationMinutes));
}
