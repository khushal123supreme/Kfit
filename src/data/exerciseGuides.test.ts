import { describe, expect, it } from 'vitest';
import { DEFAULT_EXERCISES } from './exercises';
import { EXERCISE_GUIDES, getExerciseFormGuide } from './exerciseGuides';

describe('exercise form guides & animation mapping', () => {
  it('maps every default exercise to a dedicated form guide and cues', () => {
    for (const ex of DEFAULT_EXERCISES) {
      expect(EXERCISE_GUIDES[ex.id]).toBeDefined();
      const guide = getExerciseFormGuide(ex.id, ex.muscleGroup);
      expect(guide.cues.length).toBeGreaterThanOrEqual(2);
      expect(guide.focus.length).toBeGreaterThan(0);
    }
  });

  it('falls back cleanly by muscleGroup for custom exercises', () => {
    const customLegs = getExerciseFormGuide('ex-custom-xyz', 'Legs');
    expect(customLegs.rig).toBe('squat');
    expect(customLegs.cues.length).toBeGreaterThan(0);
  });
});
