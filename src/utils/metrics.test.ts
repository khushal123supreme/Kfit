import { describe, expect, it } from 'vitest';
import {
  calculateBMI,
  calculateEpley1RM,
  cmToFeetInches,
  computeStreakStats,
  displayToKg,
  estimateWorkoutCalories,
  feetInchesToCm,
  getBMICategory,
  getExercisePersonalRecord,
  getSessionVolumeKg,
  getWeeklyVolumeSeries,
  kgToDisplay,
} from './metrics';
import { DEFAULT_EXERCISES } from '../data/exercises';
import { UserProfile, WorkoutSession } from '../types/fitness';

function makeSession(
  id: string,
  isoDate: string,
  sets: Array<{ weightKg: number; reps: number; completed: boolean; isWarmup?: boolean }>
): WorkoutSession {
  return {
    id,
    name: `Workout ${id}`,
    startedAt: isoDate,
    completedAt: isoDate,
    durationSeconds: 3000,
    exercises: [
      {
        id: `ex-${id}`,
        exerciseId: 'ex-bench-press',
        restSeconds: 90,
        sets: sets.map((s, idx) => ({
          id: `${id}-s${idx}`,
          setNumber: idx + 1,
          ...s,
        })),
      },
    ],
  };
}

describe('metrics utilities', () => {
  it('converts kg <-> lbs with clean 1-decimal round-trip', () => {
    const kg = displayToKg(135, 'lbs');
    expect(kgToDisplay(kg, 'lbs')).toBe(135);
    expect(kgToDisplay(80, 'kg')).toBe(80);
  });

  it('computes session volume excluding incomplete and warmup sets', () => {
    const session = makeSession('1', '2026-12-21T18:00:00.000Z', [
      { weightKg: 40, reps: 10, completed: true, isWarmup: true }, // excluded warmup
      { weightKg: 80, reps: 8, completed: true }, // 640
      { weightKg: 80, reps: 6, completed: true }, // 480
      { weightKg: 85, reps: 5, completed: false }, // excluded incomplete
    ]);
    expect(getSessionVolumeKg(session)).toBe(1120);
  });

  it('calculates Epley 1RM and finds historical PRs', () => {
    expect(calculateEpley1RM(100, 1)).toBe(100);
    expect(calculateEpley1RM(100, 10)).toBeCloseTo(133.333, 2);

    const sessions = [
      makeSession('1', '2026-12-01T12:00:00', [{ weightKg: 90, reps: 5, completed: true }]),
      makeSession('2', '2026-12-08T12:00:00', [{ weightKg: 85, reps: 10, completed: true }]),
    ];
    const pr = getExercisePersonalRecord(sessions, 'ex-bench-press');
    expect(pr.maxWeightKg).toBe(90);
    expect(pr.maxEstimated1RMKg).toBeCloseTo(calculateEpley1RM(85, 10), 4);
  });

  it('computes weekly streaks across consecutive weeks without breaking mid-week', () => {
    // Reference: Tuesday Dec 22, 2026 (week starting Mon Dec 21, 2026)
    const ref = new Date(2026, 11, 22, 14, 0, 0);
    const sessions = [
      // Current week (Dec 21): 1 workout so far (goal = 2, still in progress)
      makeSession('c1', new Date(2026, 11, 21, 18, 0).toISOString(), [
        { weightKg: 80, reps: 8, completed: true },
      ]),
      // Previous week (Dec 14): 2 workouts (goal met)
      makeSession('p1', new Date(2026, 11, 14, 18, 0).toISOString(), [
        { weightKg: 80, reps: 8, completed: true },
      ]),
      makeSession('p2', new Date(2026, 11, 16, 18, 0).toISOString(), [
        { weightKg: 80, reps: 8, completed: true },
      ]),
      // Two weeks ago (Dec 7): 2 workouts (goal met)
      makeSession('p3', new Date(2026, 11, 7, 18, 0).toISOString(), [
        { weightKg: 75, reps: 8, completed: true },
      ]),
      makeSession('p4', new Date(2026, 11, 9, 18, 0).toISOString(), [
        { weightKg: 75, reps: 8, completed: true },
      ]),
    ];

    const stats = computeStreakStats(sessions, 2, ref);
    expect(stats.currentWeekCount).toBe(1);
    expect(stats.currentWeekDays[0]).toBe(true); // Monday
    expect(stats.currentWeekDays[1]).toBe(false); // Tuesday
    expect(stats.currentStreakWeeks).toBe(2);
    expect(stats.bestStreakWeeks).toBe(2);

    // Once second workout in current week is logged, streak jumps to 3
    const withSecond = [
      ...sessions,
      makeSession('c2', new Date(2026, 11, 22, 12, 0).toISOString(), [
        { weightKg: 82.5, reps: 8, completed: true },
      ]),
    ];
    const statsAfter = computeStreakStats(withSecond, 2, ref);
    expect(statsAfter.currentStreakWeeks).toBe(3);
    expect(statsAfter.bestStreakWeeks).toBe(3);
  });

  it('aggregates weekly volume series accurately', () => {
    const ref = new Date(2026, 11, 22, 14, 0, 0);
    const sessions = [
      makeSession('w0', new Date(2026, 11, 21, 18, 0).toISOString(), [
        { weightKg: 100, reps: 5, completed: true },
      ]),
      makeSession('w1', new Date(2026, 11, 14, 18, 0).toISOString(), [
        { weightKg: 90, reps: 5, completed: true },
      ]),
    ];
    const series = getWeeklyVolumeSeries(sessions, 'kg', 4, ref);
    expect(series).toHaveLength(4);
    expect(series[3].volumeDisplay).toBe(500);
    expect(series[2].volumeDisplay).toBe(450);
    expect(series[1].volumeDisplay).toBe(0);
  });

  it('calculates BMI, categories, and height conversions accurately', () => {
    expect(calculateBMI(70, 175)).toBe(22.9);
    expect(getBMICategory(17.2).zone).toBe('underweight');
    expect(getBMICategory(22.9).zone).toBe('normal');
    expect(getBMICategory(27.5).zone).toBe('obese');
    expect(getBMICategory(32.0).label).toBe('Obese');

    const ftIn = cmToFeetInches(175);
    expect(ftIn.feet).toBe(5);
    expect(ftIn.inches).toBe(9);
    expect(feetInchesToCm(5, 9)).toBeCloseTo(175.3, 1);
  });

  it('estimates personalized calories burned based on profile weight, height, and age', () => {
    const session = makeSession('cal-1', '2026-12-22T18:00:00', [
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
      { weightKg: 80, reps: 8, completed: true },
    ]);

    const lighterProfile: UserProfile = {
      age: 30,
      heightCm: 165,
      weightKg: 58,
      sex: 'female',
      updatedAt: '2026-12-22T00:00:00Z',
    };
    const heavierProfile: UserProfile = {
      age: 24,
      heightCm: 185,
      weightKg: 92,
      sex: 'male',
      updatedAt: '2026-12-22T00:00:00Z',
    };

    const calLight = estimateWorkoutCalories(session, DEFAULT_EXERCISES, lighterProfile);
    const calHeavy = estimateWorkoutCalories(session, DEFAULT_EXERCISES, heavierProfile);

    expect(calLight).toBeGreaterThan(100);
    expect(calHeavy).toBeGreaterThan(calLight);
  });
});
