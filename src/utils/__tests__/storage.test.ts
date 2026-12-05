import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculateTodayGoalProgress,
  computeCheckInEffectiveness,
  exportAllDataAsJSON,
  importDataFromJSON,
  loadBreathHoldRecords,
  loadCustomPlaylists,
  loadSettings,
  loadUserStats,
  recordBreathHoldTest,
  recordSessionCompletion,
  saveCustomPlaylists,
  saveUserStats,
  updateSessionCheckIn,
} from '../storage';
import { DEFAULT_LUNG_PROFILE } from '../breathHoldNorms';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return mockStorage;
}

describe('storage & streak grace logic', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('bridges a 1-day gap once per 7-day rolling window when Grace Day is enabled', () => {
    // Day 1: 2026-06-01
    let stats = recordSessionCompletion(
      {
        techniqueId: 'box-breathing',
        techniqueName: 'Box Breathing',
        durationSeconds: 120,
        completedCycles: 6,
      },
      { graceDayEnabled: true, customNow: new Date(2026, 5, 1, 9, 0) }
    );
    expect(stats.currentStreak).toBe(1);

    // Missed June 2, practiced June 3 -> Grace Day bridges June 2
    stats = recordSessionCompletion(
      {
        techniqueId: 'box-breathing',
        techniqueName: 'Box Breathing',
        durationSeconds: 120,
        completedCycles: 6,
      },
      { graceDayEnabled: true, customNow: new Date(2026, 5, 3, 9, 0) }
    );
    expect(stats.currentStreak).toBe(2);
    expect(stats.graceDaysUsedDates).toEqual(['2026-06-02']);

    // Missed June 4, practiced June 5 (< 7 days since June 2 grace) -> streak resets to 1
    stats = recordSessionCompletion(
      {
        techniqueId: 'box-breathing',
        techniqueName: 'Box Breathing',
        durationSeconds: 120,
        completedCycles: 6,
      },
      { graceDayEnabled: true, customNow: new Date(2026, 5, 5, 9, 0) }
    );
    expect(stats.currentStreak).toBe(1);
  });

  it('breaks streak on missed day if Grace Day is disabled', () => {
    saveUserStats({
      totalMinutes: 10,
      totalSessions: 2,
      currentStreak: 4,
      lastActiveDate: '2026-06-01',
      history: [],
      graceDaysUsedDates: [],
    });

    const stats = recordSessionCompletion(
      {
        techniqueId: 'box-breathing',
        techniqueName: 'Box Breathing',
        durationSeconds: 180,
        completedCycles: 8,
      },
      { graceDayEnabled: false, customNow: new Date(2026, 5, 3, 9, 0) }
    );

    expect(stats.currentStreak).toBe(1);
  });

  it('tracks check-in effectiveness and today goal progress accurately', () => {
    const s1 = recordSessionCompletion(
      {
        techniqueId: 'physiological-sigh',
        techniqueName: 'Physiological Sigh',
        durationSeconds: 300,
        completedCycles: 12,
      },
      { customNow: new Date(2026, 5, 10, 10, 0) }
    );
    const id1 = s1.history[0].id;
    const withCheckIn = updateSessionCheckIn(id1, {
      dimension: 'calm',
      scoreBefore: 2,
      scoreAfter: 5,
      delta: 3,
    });

    const effectiveness = computeCheckInEffectiveness(withCheckIn.history);
    expect(effectiveness).toHaveLength(1);
    expect(effectiveness[0].avgPostScore).toBe(5);
    expect(effectiveness[0].avgDelta).toBe(3);

    const goal = calculateTodayGoalProgress(
      withCheckIn.history,
      10,
      new Date(2026, 5, 10, 18, 0)
    );
    expect(goal.todayMinutes).toBe(5);
    expect(goal.pct).toBe(50);
    expect(goal.goalMet).toBe(false);
  });

  it('round-trips JSON export and import including custom playlists and breath-hold tests', () => {
    recordBreathHoldTest('bolt', 28, DEFAULT_LUNG_PROFILE, 'Morning test');
    saveCustomPlaylists([
      {
        id: 'custom-pl-1',
        name: 'My Evening Stack',
        subtitle: 'Sigh + 4-7-8',
        category: 'custom',
        intensity: 'gentle',
        stages: [
          { techniqueId: 'physiological-sigh', cycles: 3 },
          { techniqueId: '4-7-8-relax', cycles: 4 },
        ],
        benefits: ['Deep calm'],
        whyItWorks: 'Staged release',
        whenToUse: 'Night',
        stomachNote: 'Anytime',
        isCustom: true,
      },
    ]);

    const json = exportAllDataAsJSON();
    localStorage.clear();
    expect(loadBreathHoldRecords()).toHaveLength(0);
    expect(loadCustomPlaylists()).toHaveLength(0);

    const ok = importDataFromJSON(json);
    expect(ok).toBe(true);
    expect(loadBreathHoldRecords()).toHaveLength(1);
    expect(loadCustomPlaylists()[0].name).toBe('My Evening Stack');
    expect(loadSettings().dailyGoalMinutes).toBe(10);
  });
});
