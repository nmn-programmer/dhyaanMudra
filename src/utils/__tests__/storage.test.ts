import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculateTodayGoalProgress,
  computeCheckInEffectiveness,
  deleteBreathHoldRecord,
  exportAllDataAsJSON,
  importDataFromJSON,
  loadBreathHoldRecords,
  loadCustomPlaylists,
  loadLastTechniqueId,
  loadSettings,
  loadUserStats,
  recordBreathHoldTest,
  recordSessionCompletion,
  saveCustomPlaylists,
  saveLastTechniqueId,
  saveUserStats,
  updateSessionCheckIn,
  wipeAllDataAndReset,
} from '../storage';
import { DEFAULT_LUNG_PROFILE } from '../breathHoldNorms';
import { FEATURE_GUIDES } from '../../data/featureGuides';
import { FeatureGuideId } from '../../types/breathwork';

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

  it('deletes breath-hold records cleanly and manages last-technique persistence', () => {
    const first = recordBreathHoldTest('bolt', 24, DEFAULT_LUNG_PROFILE);
    const second = recordBreathHoldTest('max-hold', 52, DEFAULT_LUNG_PROFILE);
    expect(loadBreathHoldRecords()).toHaveLength(2);

    const remaining = deleteBreathHoldRecord(first.record.id);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(second.record.id);
    expect(loadBreathHoldRecords().some(r => r.id === first.record.id)).toBe(false);

    saveLastTechniqueId('coherent-5-5');
    expect(loadLastTechniqueId()).toBe('coherent-5-5');

    wipeAllDataAndReset();
    expect(loadLastTechniqueId()).toBeNull();
    expect(loadBreathHoldRecords()).toHaveLength(0);
  });

  it('provides complete feature guide entries for every FeatureGuideId', () => {
    const expectedIds: FeatureGuideId[] = [
      'auto-ramp',
      'stacks',
      'mood-guide',
      'breath-hold',
      'custom-studio',
      'pre-post-checkin',
      'voice-guidance',
      'phase-chimes',
      'airflow-biofeedback',
      'ambient-soundscape',
      'somatic-frequency',
      'stereo-binaural',
      'visualizer-geometry',
      'prep-countdown',
      'haptics-wakelock',
      'daily-goal-grace',
      'safety-filter',
    ];

    expect(Object.keys(FEATURE_GUIDES).sort()).toEqual([...expectedIds].sort());
    for (const id of expectedIds) {
      const entry = FEATURE_GUIDES[id];
      expect(entry.id).toBe(id);
      expect(entry.title.trim().length).toBeGreaterThan(0);
      expect(entry.whatItIs.trim().length).toBeGreaterThan(0);
      expect(entry.howItHelps.trim().length).toBeGreaterThan(0);
      expect(entry.bestTiming.trim().length).toBeGreaterThan(0);
      expect(entry.whenToAvoid.trim().length).toBeGreaterThan(0);
    }
  });

  it('tracks same and worse feelingStatus check-ins accurately in effectiveness rankings', () => {
    const s1 = recordSessionCompletion(
      {
        techniqueId: 'box-breathing',
        techniqueName: 'Box Breathing',
        durationSeconds: 180,
        completedCycles: 8,
      },
      { customNow: new Date(2026, 5, 11, 9, 0) }
    );
    const id1 = s1.history[0].id;
    updateSessionCheckIn(id1, {
      dimension: 'focus',
      scoreBefore: 3,
      scoreAfter: 3,
      delta: 0,
      feelingStatus: 'same',
    });

    const s2 = recordSessionCompletion(
      {
        techniqueId: 'box-breathing',
        techniqueName: 'Box Breathing',
        durationSeconds: 180,
        completedCycles: 8,
      },
      { customNow: new Date(2026, 5, 12, 9, 0) }
    );
    const id2 = s2.history[0].id;
    const latest = updateSessionCheckIn(id2, {
      dimension: 'focus',
      scoreBefore: 4,
      scoreAfter: 2,
      delta: -2,
      feelingStatus: 'worse',
    });

    expect(latest.history[0].checkIn?.feelingStatus).toBe('worse');
    expect(latest.history[1].checkIn?.feelingStatus).toBe('same');

    const effectiveness = computeCheckInEffectiveness(latest.history);
    expect(effectiveness).toHaveLength(1);
    expect(effectiveness[0].ratedSessions).toBe(2);
    expect(effectiveness[0].avgPostScore).toBe(2.5);
    expect(effectiveness[0].avgDelta).toBe(-1);
  });

  it('includes populated benefits and whenToUse optionsGuide for somatic, ambient, and chime guides', () => {
    const guideIdsWithOptions: FeatureGuideId[] = [
      'somatic-frequency',
      'ambient-soundscape',
      'phase-chimes',
    ];

    for (const id of guideIdsWithOptions) {
      const options = FEATURE_GUIDES[id].optionsGuide;
      expect(options).toBeDefined();
      expect(options!.length).toBeGreaterThan(0);
      for (const opt of options!) {
        expect(opt.name.trim().length).toBeGreaterThan(0);
        expect(opt.benefits.trim().length).toBeGreaterThan(0);
        expect(opt.whenToUse.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

