import { RoutineTemplate } from '../types/fitness';

export function createStarterRoutines(nowIso: string): RoutineTemplate[] {
  return [
    {
      id: 'routine-push',
      name: 'Push — Chest, Shoulders & Tris',
      description: 'Compound pressing focus with progressive overload & controlled hypertrophy accessories.',
      createdAt: nowIso,
      updatedAt: nowIso,
      exercises: [
        { id: 're-p1', exerciseId: 'ex-bench-press', targetSets: 4, targetReps: 6, targetWeightKg: 80, restSeconds: 120 },
        { id: 're-p2', exerciseId: 'ex-incline-db-press', targetSets: 3, targetReps: 10, targetWeightKg: 28, restSeconds: 90 },
        { id: 're-p3', exerciseId: 'ex-db-shoulder-press', targetSets: 3, targetReps: 10, targetWeightKg: 22, restSeconds: 90 },
        { id: 're-p4', exerciseId: 'ex-lateral-raise', targetSets: 3, targetReps: 14, targetWeightKg: 10, restSeconds: 60 },
        { id: 're-p5', exerciseId: 'ex-tricep-pushdown', targetSets: 3, targetReps: 12, targetWeightKg: 25, restSeconds: 60 },
      ],
    },
    {
      id: 'routine-pull',
      name: 'Pull — Back, Rear Delts & Bis',
      description: 'Vertical and horizontal pulling balance for back thickness and width.',
      createdAt: nowIso,
      updatedAt: nowIso,
      exercises: [
        { id: 're-pl1', exerciseId: 'ex-barbell-row', targetSets: 4, targetReps: 8, targetWeightKg: 70, restSeconds: 120 },
        { id: 're-pl2', exerciseId: 'ex-lat-pulldown', targetSets: 3, targetReps: 10, targetWeightKg: 60, restSeconds: 90 },
        { id: 're-pl3', exerciseId: 'ex-seated-cable-row', targetSets: 3, targetReps: 12, targetWeightKg: 55, restSeconds: 90 },
        { id: 're-pl4', exerciseId: 'ex-face-pull', targetSets: 3, targetReps: 15, targetWeightKg: 20, restSeconds: 60 },
        { id: 're-pl5', exerciseId: 'ex-hammer-curl', targetSets: 3, targetReps: 12, targetWeightKg: 16, restSeconds: 60 },
      ],
    },
    {
      id: 'routine-legs',
      name: 'Legs & Core — Strength',
      description: 'Squat & hinge foundation paired with unilateral leg work and core stability.',
      createdAt: nowIso,
      updatedAt: nowIso,
      exercises: [
        { id: 're-l1', exerciseId: 'ex-back-squat', targetSets: 4, targetReps: 6, targetWeightKg: 100, restSeconds: 150 },
        { id: 're-l2', exerciseId: 'ex-rdl', targetSets: 3, targetReps: 8, targetWeightKg: 90, restSeconds: 120 },
        { id: 're-l3', exerciseId: 'ex-leg-press', targetSets: 3, targetReps: 12, targetWeightKg: 160, restSeconds: 90 },
        { id: 're-l4', exerciseId: 'ex-leg-curl', targetSets: 3, targetReps: 12, targetWeightKg: 45, restSeconds: 60 },
        { id: 're-l5', exerciseId: 'ex-hanging-leg-raise', targetSets: 3, targetReps: 12, targetWeightKg: 0, restSeconds: 60 },
      ],
    },
  ];
}
