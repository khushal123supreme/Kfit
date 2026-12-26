import { describe, expect, it } from 'vitest';
import {
  exportFitnessBackup,
  importFitnessBackup,
  loadFitnessState,
  saveFitnessState,
  STORAGE_KEY,
  StorageAdapter,
} from './storage';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('storage utilities', () => {
  it('seeds starter routines with zero fake workout logs when storage is empty', () => {
    const mem = createMemoryStorage();
    const state = loadFitnessState(mem);
    expect(state.seeded).toBe(true);
    expect(state.tutorialCompleted).toBe(false);
    expect(state.routines.length).toBeGreaterThanOrEqual(3);
    expect(state.sessions).toHaveLength(0);
    expect(mem.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('recovers gracefully from corrupted JSON in storage', () => {
    const mem = createMemoryStorage();
    mem.setItem(STORAGE_KEY, '{corrupted json!!!');
    const state = loadFitnessState(mem);
    expect(state.version).toBe(1);
    expect(state.routines.length).toBeGreaterThan(0);
  });

  it('round-trips export and import JSON backups', () => {
    const mem = createMemoryStorage();
    const initial = loadFitnessState(mem);
    initial.settings.weightUnit = 'lbs';
    initial.settings.weeklyGoal = 4;
    saveFitnessState(initial, mem);

    const exported = exportFitnessBackup(initial);
    const imported = importFitnessBackup(exported);

    expect(imported.settings.weightUnit).toBe('lbs');
    expect(imported.settings.weeklyGoal).toBe(4);
    expect(imported.routines.length).toBe(initial.routines.length);
    expect(imported.sessions.length).toBe(initial.sessions.length);
  });

  it('rejects invalid backup JSON', () => {
    expect(() => importFitnessBackup('not-json')).toThrow();
  });
});
