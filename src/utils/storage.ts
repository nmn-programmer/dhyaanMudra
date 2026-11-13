/**
 * LocalStorage & Offline Data Management
 * Hardened with defensive schema validation, local-calendar streak calculation,
 * and automatic achievement evaluation.
 */

import { AppSettings, Technique, UserStats, SessionRecord, OutcomeCategory, CyclePreferences, ThemeMode } from '../types/breathwork';
import { DEFAULT_TECHNIQUES } from '../data/techniques';
import { ACHIEVEMENT_DEFINITIONS, Achievement } from '../types/achievements';
import { setIdbItem, STORES } from './indexedDb';

const SETTINGS_KEY = 'aetheria_settings_v1';
const CUSTOM_TECHNIQUES_KEY = 'aetheria_custom_techniques_v1';
const STATS_KEY = 'aetheria_stats_v1';
const CYCLE_PREFS_KEY = 'dhyaan_cycle_prefs_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeThemeMode(val: unknown): ThemeMode {
  if (val === 'light') return 'light';
  // Migrate legacy 'reactive' / 'oled' cleanly to Botanical Dark
  return 'dark';
}

export const DEFAULT_CYCLE_PREFERENCES: CyclePreferences = {
  techniqueCyclePreferences: {},
  customCyclePresets: [4, 8, 12, 16],
  recentCycleCounts: [4, 8],
};

export const DEFAULT_SETTINGS: AppSettings = {
  audioGuidance: 'singing-bowl',
  voiceGuidance: 'none',
  ambientSound: 'brown-noise',
  ambientVolume: 0.25,
  somaticFrequency: 'none',
  somaticFrequencyVolume: 0.35,
  airflowBiofeedback: true,
  voicePacing: 'soothing',
  voiceVolume: 0.95,
  hapticsEnabled: true,
  visualizerMode: 'fluid-orb',
  themeMode: 'dark',
  wakeLockEnabled: true,
  prepCountdown: true,
  prepDuration: 3,
  safetyFilter: false,
};

const DEFAULT_STATS: UserStats = {
  totalMinutes: 0,
  totalSessions: 0,
  currentStreak: 0,
  lastActiveDate: null,
  history: [],
  totalHoldSeconds: 0,
  unlockedAchievements: [],
};

export function sanitizeSettings(raw: Partial<AppSettings> | Record<string, unknown>): AppSettings {
  const parsed = raw as Record<string, unknown>;
  const prepDuration = typeof parsed.prepDuration === 'number'
    ? parsed.prepDuration
    : (parsed.prepCountdown === false ? 0 : DEFAULT_SETTINGS.prepDuration);

  const rawAudio = String(parsed.audioGuidance || '');
  const validAcoustic: string[] = ['singing-bowl', 'zen-bell', 'synth-hum', 'silent'];
  const validVoice: string[] = ['none', 'female', 'male'];
  const validFreqs: string[] = ['none', '432hz', '528hz', '396hz'];
  const validPacing: string[] = ['soothing', 'natural', 'crisp'];

  // Migrate legacy combined audioGuidance ('voice-female' / 'voice-male') cleanly
  let audioGuidance: AppSettings['audioGuidance'] = validAcoustic.includes(rawAudio)
    ? (rawAudio as AppSettings['audioGuidance'])
    : DEFAULT_SETTINGS.audioGuidance;

  let voiceGuidance: AppSettings['voiceGuidance'] = validVoice.includes(String(parsed.voiceGuidance))
    ? (parsed.voiceGuidance as AppSettings['voiceGuidance'])
    : DEFAULT_SETTINGS.voiceGuidance;

  if (!parsed.voiceGuidance) {
    if (rawAudio === 'voice-female') {
      voiceGuidance = 'female';
      audioGuidance = 'silent';
    } else if (rawAudio === 'voice-male') {
      voiceGuidance = 'male';
      audioGuidance = 'silent';
    }
  }

  return {
    audioGuidance,
    voiceGuidance,
    ambientSound: ['none', 'brown-noise', 'ocean-surge'].includes(String(parsed.ambientSound)) ? (parsed.ambientSound as AppSettings['ambientSound']) : DEFAULT_SETTINGS.ambientSound,
    ambientVolume: typeof parsed.ambientVolume === 'number' ? Math.max(0, Math.min(1, parsed.ambientVolume)) : DEFAULT_SETTINGS.ambientVolume,
    somaticFrequency: validFreqs.includes(String(parsed.somaticFrequency)) ? (parsed.somaticFrequency as AppSettings['somaticFrequency']) : DEFAULT_SETTINGS.somaticFrequency,
    somaticFrequencyVolume: typeof parsed.somaticFrequencyVolume === 'number' ? Math.max(0, Math.min(1, parsed.somaticFrequencyVolume)) : DEFAULT_SETTINGS.somaticFrequencyVolume,
    airflowBiofeedback: typeof parsed.airflowBiofeedback === 'boolean' ? parsed.airflowBiofeedback : DEFAULT_SETTINGS.airflowBiofeedback,
    voicePacing: validPacing.includes(String(parsed.voicePacing)) ? (parsed.voicePacing as AppSettings['voicePacing']) : DEFAULT_SETTINGS.voicePacing,
    voiceVolume: typeof parsed.voiceVolume === 'number' ? Math.max(0, Math.min(1, parsed.voiceVolume)) : DEFAULT_SETTINGS.voiceVolume,
    hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : DEFAULT_SETTINGS.hapticsEnabled,
    visualizerMode: ['fluid-orb', 'minimal-rings'].includes(String(parsed.visualizerMode)) ? (parsed.visualizerMode as AppSettings['visualizerMode']) : DEFAULT_SETTINGS.visualizerMode,
    themeMode: normalizeThemeMode(parsed.themeMode),
    wakeLockEnabled: typeof parsed.wakeLockEnabled === 'boolean' ? parsed.wakeLockEnabled : DEFAULT_SETTINGS.wakeLockEnabled,
    prepCountdown: prepDuration > 0,
    prepDuration,
    safetyFilter: typeof parsed.safetyFilter === 'boolean' ? parsed.safetyFilter : DEFAULT_SETTINGS.safetyFilter,
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setIdbItem(STORES.SETTINGS, 'current', settings).catch(() => {});
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCyclePreferences(): CyclePreferences {
  try {
    const raw = localStorage.getItem(CYCLE_PREFS_KEY);
    if (!raw) return DEFAULT_CYCLE_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      techniqueCyclePreferences: typeof parsed.techniqueCyclePreferences === 'object' && parsed.techniqueCyclePreferences !== null
        ? parsed.techniqueCyclePreferences
        : {},
      customCyclePresets: Array.isArray(parsed.customCyclePresets) && parsed.customCyclePresets.length > 0
        ? parsed.customCyclePresets.filter((n: unknown) => typeof n === 'number' && n >= 0)
        : DEFAULT_CYCLE_PREFERENCES.customCyclePresets,
      recentCycleCounts: Array.isArray(parsed.recentCycleCounts) && parsed.recentCycleCounts.length > 0
        ? parsed.recentCycleCounts.filter((n: unknown) => typeof n === 'number' && n >= 0)
        : DEFAULT_CYCLE_PREFERENCES.recentCycleCounts,
    };
  } catch {
    return DEFAULT_CYCLE_PREFERENCES;
  }
}

export function saveCyclePreferences(prefs: CyclePreferences) {
  try {
    localStorage.setItem(CYCLE_PREFS_KEY, JSON.stringify(prefs));
    setIdbItem(STORES.SETTINGS, 'cycle_preferences', prefs).catch(() => {});
  } catch {
    // Ignore
  }
}

export function saveTechniqueCyclePreference(techniqueId: string, cycles: number): CyclePreferences {
  const current = loadCyclePreferences();
  const updated: CyclePreferences = {
    ...current,
    techniqueCyclePreferences: {
      ...current.techniqueCyclePreferences,
      [techniqueId]: cycles,
    },
    recentCycleCounts: [cycles, ...current.recentCycleCounts.filter(c => c !== cycles)].slice(0, 5),
  };
  saveCyclePreferences(updated);
  return updated;
}

export function addCustomCyclePreset(cycles: number): CyclePreferences {
  const current = loadCyclePreferences();
  if (current.customCyclePresets.includes(cycles)) return current;
  const updatedPresets = [...current.customCyclePresets, cycles].sort((a, b) => a - b);
  const updated: CyclePreferences = {
    ...current,
    customCyclePresets: updatedPresets,
  };
  saveCyclePreferences(updated);
  return updated;
}

export function removeCustomCyclePreset(cycles: number): CyclePreferences {
  const current = loadCyclePreferences();
  const updated: CyclePreferences = {
    ...current,
    customCyclePresets: current.customCyclePresets.filter(c => c !== cycles),
  };
  saveCyclePreferences(updated);
  return updated;
}

export function loadCustomTechniques(): Technique[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TECHNIQUES_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(item =>
      item && typeof item.id === 'string' && typeof item.name === 'string' && Array.isArray(item.steps) && item.steps.length > 0
    );
  } catch {
    return [];
  }
}

export function saveCustomTechniques(list: Technique[]) {
  try {
    localStorage.setItem(CUSTOM_TECHNIQUES_KEY, JSON.stringify(list));
    setIdbItem(STORES.CUSTOM_TECHNIQUES, 'all', list).catch(() => {});
  } catch {
    // Ignore
  }
}

export function getAllTechniques(safetyFilter = false, outcomeFilter: OutcomeCategory = 'all'): Technique[] {
  const custom = loadCustomTechniques();
  let all = [...DEFAULT_TECHNIQUES, ...custom];

  if (safetyFilter) {
    all = all.filter(t => t.intensity !== 'intense');
  }

  if (outcomeFilter !== 'all') {
    all = all.filter(t => t.outcomes && t.outcomes.includes(outcomeFilter));
  }

  return all;
}

export function loadUserStats(): UserStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw);
    const stats: UserStats = {
      totalMinutes: typeof parsed.totalMinutes === 'number' ? parsed.totalMinutes : 0,
      totalSessions: typeof parsed.totalSessions === 'number' ? parsed.totalSessions : 0,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      totalHoldSeconds: typeof parsed.totalHoldSeconds === 'number' ? parsed.totalHoldSeconds : 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
    };
    return stats;
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveUserStats(stats: UserStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    setIdbItem(STORES.STATS, 'summary', stats).catch(() => {});
  } catch {
    // Ignore
  }
}

function getCalendarDayDifference(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export function recordSessionCompletion(record: Omit<SessionRecord, 'id' | 'timestamp' | 'date'>): UserStats {
  const current = loadUserStats();
  const now = new Date();
  const todayStr = getLocalDateKey(now);

  const newRecord: SessionRecord = {
    ...record,
    id: 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    date: todayStr,
    timestamp: now.getTime(),
    holdSeconds: record.holdSeconds || 0,
    avgCycleSeconds: record.avgCycleSeconds || 0,
  };

  let newStreak = current.currentStreak;
  if (!current.lastActiveDate) {
    newStreak = 1;
  } else if (current.lastActiveDate === todayStr) {
    newStreak = Math.max(1, current.currentStreak);
  } else {
    const diffDays = getCalendarDayDifference(current.lastActiveDate, todayStr);
    newStreak = diffDays === 1 ? current.currentStreak + 1 : 1;
  }

  const updatedMinutes = Number((current.totalMinutes + record.durationSeconds / 60).toFixed(1));
  const updatedSessions = current.totalSessions + 1;
  const updatedHistory = [newRecord, ...current.history].slice(0, 250);
  const updatedTotalHold = (current.totalHoldSeconds || 0) + (record.holdSeconds || 0);

  const customCount = loadCustomTechniques().length;
  const draftStats: UserStats = {
    totalMinutes: updatedMinutes,
    totalSessions: updatedSessions,
    currentStreak: newStreak,
    lastActiveDate: todayStr,
    history: updatedHistory,
    totalHoldSeconds: updatedTotalHold,
    unlockedAchievements: current.unlockedAchievements || [],
  };

  const evaluated = evaluateAchievements(draftStats, customCount);
  const unlockedSet = new Set<string>(draftStats.unlockedAchievements || []);
  evaluated.forEach(a => {
    if (a.unlocked) unlockedSet.add(a.id);
  });

  const updatedStats: UserStats = {
    ...draftStats,
    unlockedAchievements: Array.from(unlockedSet),
  };

  saveUserStats(updatedStats);
  return updatedStats;
}

export function getLast14DaysActivity(history: SessionRecord[]): { date: string; dayLabel: string; count: number; minutes: number }[] {
  const result: { date: string; dayLabel: string; count: number; minutes: number }[] = [];
  const today = new Date();

  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = getLocalDateKey(d);
    const dayLabel = d.toLocaleDateString(undefined, { weekday: 'narrow' });

    const matchingSessions = history.filter(s => s.date === dateStr);
    const count = matchingSessions.length;
    const totalSecs = matchingSessions.reduce((acc, s) => acc + s.durationSeconds, 0);

    result.push({
      date: dateStr,
      dayLabel,
      count,
      minutes: Math.round(totalSecs / 60),
    });
  }

  return result;
}

export function getLast30DaysDailyMinutes(history: SessionRecord[]): { date: string; shortDate: string; minutes: number; sessions: number }[] {
  const result: { date: string; shortDate: string; minutes: number; sessions: number }[] = [];
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = getLocalDateKey(d);
    const shortDate = `${d.getMonth() + 1}/${d.getDate()}`;

    const matches = history.filter(s => s.date === dateStr);
    const totalSecs = matches.reduce((acc, s) => acc + s.durationSeconds, 0);

    result.push({
      date: dateStr,
      shortDate,
      minutes: Number((totalSecs / 60).toFixed(1)),
      sessions: matches.length,
    });
  }

  return result;
}

export interface SomaticAnalytics {
  avgCycleSeconds: number;
  avgHoldSeconds: number;
  totalHoldSeconds: number;
  circadian: {
    morning: { count: number; pct: number };
    afternoon: { count: number; pct: number };
    evening: { count: number; pct: number };
    night: { count: number; pct: number };
  };
  weeklySessions: number;
  totalCompletedCycles: number;
}

export function calculateSomaticAnalytics(stats: UserStats): SomaticAnalytics {
  const history = stats.history || [];
  const totalSessions = history.length;

  if (totalSessions === 0) {
    return {
      avgCycleSeconds: 0,
      avgHoldSeconds: 0,
      totalHoldSeconds: 0,
      circadian: {
        morning: { count: 0, pct: 0 },
        afternoon: { count: 0, pct: 0 },
        evening: { count: 0, pct: 0 },
        night: { count: 0, pct: 0 },
      },
      weeklySessions: 0,
      totalCompletedCycles: 0,
    };
  }

  let totalCycleSecondsSum = 0;
  let totalHoldSecondsSum = stats.totalHoldSeconds || 0;
  let totalCyclesSum = 0;

  let morningCount = 0;
  let afternoonCount = 0;
  let eveningCount = 0;
  let nightCount = 0;

  history.forEach(sess => {
    totalCyclesSum += sess.completedCycles || 1;
    if (sess.avgCycleSeconds) {
      totalCycleSecondsSum += sess.avgCycleSeconds;
    } else if (sess.completedCycles > 0) {
      totalCycleSecondsSum += (sess.durationSeconds / sess.completedCycles);
    }

    if (!stats.totalHoldSeconds && sess.holdSeconds) {
      totalHoldSecondsSum += sess.holdSeconds;
    }

    const date = new Date(sess.timestamp || Date.now());
    const hour = date.getHours();

    if (hour >= 6 && hour < 12) morningCount++;
    else if (hour >= 12 && hour < 18) afternoonCount++;
    else if (hour >= 18 && hour < 22) eveningCount++;
    else nightCount++;
  });

  const avgCycle = totalSessions > 0 ? Number((totalCycleSecondsSum / totalSessions).toFixed(1)) : 0;
  const avgHold = totalCyclesSum > 0 ? Number((totalHoldSecondsSum / totalCyclesSum).toFixed(1)) : 0;

  const oldestTimestamp = history[history.length - 1]?.timestamp || Date.now();
  const daysDiff = Math.max(1, (Date.now() - oldestTimestamp) / (1000 * 60 * 60 * 24));
  const weeks = Math.max(1, daysDiff / 7);
  const weeklySessions = Number((totalSessions / weeks).toFixed(1));

  return {
    avgCycleSeconds: avgCycle || 16.5,
    avgHoldSeconds: avgHold || 5.2,
    totalHoldSeconds: totalHoldSecondsSum,
    circadian: {
      morning: { count: morningCount, pct: Math.round((morningCount / totalSessions) * 100) },
      afternoon: { count: afternoonCount, pct: Math.round((afternoonCount / totalSessions) * 100) },
      evening: { count: eveningCount, pct: Math.round((eveningCount / totalSessions) * 100) },
      night: { count: nightCount, pct: Math.round((nightCount / totalSessions) * 100) },
    },
    weeklySessions,
    totalCompletedCycles: totalCyclesSum,
  };
}

export function evaluateAchievements(stats: UserStats, customCount = 0): Achievement[] {
  const history = stats.history || [];
  const analytics = calculateSomaticAnalytics(stats);

  const nightSessions = history.filter(s => {
    const h = new Date(s.timestamp || Date.now()).getHours();
    return h >= 21 || h < 5;
  }).length;

  return ACHIEVEMENT_DEFINITIONS.map(def => {
    let currentVal = 0;
    let unlocked = false;

    switch (def.id) {
      case 'first_breath':
        currentVal = stats.totalSessions;
        unlocked = stats.totalSessions >= 1;
        break;
      case 'kindled_fire':
        currentVal = stats.currentStreak;
        unlocked = stats.currentStreak >= 3;
        break;
      case 'pranayama_devotee':
        currentVal = stats.currentStreak;
        unlocked = stats.currentStreak >= 7;
        break;
      case 'master_of_stillness':
        currentVal = stats.currentStreak;
        unlocked = stats.currentStreak >= 14;
        break;
      case 'hour_of_mindfulness':
        currentVal = Math.round(stats.totalMinutes);
        unlocked = stats.totalMinutes >= 60;
        break;
      case 'century_practitioner':
        currentVal = Math.round(stats.totalMinutes);
        unlocked = stats.totalMinutes >= 100;
        break;
      case 'co2_knight':
        currentVal = analytics.totalHoldSeconds;
        unlocked = analytics.totalHoldSeconds >= 300;
        break;
      case 'midnight_serenity':
        currentVal = nightSessions;
        unlocked = nightSessions >= 1;
        break;
      case 'zen_architect':
        currentVal = customCount;
        unlocked = customCount >= 1;
        break;
      default:
        break;
    }

    return {
      ...def,
      currentValue: currentVal,
      unlocked,
    };
  });
}

export interface EnhancedAnalytics {
  monthlyMinutes: number;
  rolling30Days: { date: string; shortDate: string; minutes: number; sessions: number }[];
  totalHoldMinutes: number;
  completionRate: number;
  topTechnique: { name: string; count: number; minutes: number };
  circadian: {
    morning: { count: number; pct: number };
    afternoon: { count: number; pct: number };
    evening: { count: number; pct: number };
    night: { count: number; pct: number };
  };
}

export function computeEnhancedAnalytics(stats: UserStats): EnhancedAnalytics {
  const history = stats.history || [];
  const somatic = calculateSomaticAnalytics(stats);
  const rolling30Days = getLast30DaysDailyMinutes(history);
  const monthlyMinutes = rolling30Days.reduce((acc, d) => acc + d.minutes, 0);

  const completedCount = history.filter(h => (h.completedCycles || 0) >= 1).length;
  const completionRate = history.length > 0 ? Math.round((completedCount / history.length) * 100) : 100;

  const techniqueMap = new Map<string, { count: number; seconds: number }>();
  history.forEach(h => {
    const key = h.techniqueName || 'Breath Practice';
    const cur = techniqueMap.get(key) || { count: 0, seconds: 0 };
    techniqueMap.set(key, {
      count: cur.count + 1,
      seconds: cur.seconds + (h.durationSeconds || 0),
    });
  });

  let topTechnique = { name: 'Box Breathing', count: 0, minutes: 0 };
  let maxCount = -1;
  techniqueMap.forEach((val, name) => {
    if (val.count > maxCount) {
      maxCount = val.count;
      topTechnique = {
        name,
        count: val.count,
        minutes: Math.round(val.seconds / 60),
      };
    }
  });

  const totalHoldMinutes = Number(((stats.totalHoldSeconds || somatic.totalHoldSeconds || 0) / 60).toFixed(1));

  return {
    monthlyMinutes: Number(monthlyMinutes.toFixed(1)),
    rolling30Days,
    totalHoldMinutes,
    completionRate,
    topTechnique,
    circadian: somatic.circadian,
  };
}

export function exportAllDataAsJSON(): string {
  const exportPayload = {
    app: 'Dhyaan Mudra',
    exportTimestamp: Date.now(),
    exportDate: new Date().toISOString(),
    settings: loadSettings(),
    stats: loadUserStats(),
    customTechniques: loadCustomTechniques(),
    cyclePreferences: loadCyclePreferences(),
  };
  return JSON.stringify(exportPayload, null, 2);
}

export function importDataFromJSON(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (!data || typeof data !== 'object') return false;

    if (data.settings && typeof data.settings === 'object') {
      saveSettings(sanitizeSettings(data.settings));
    }
    if (data.stats && typeof data.stats === 'object') {
      saveUserStats(data.stats);
    }
    if (Array.isArray(data.customTechniques)) {
      saveCustomTechniques(data.customTechniques);
    }
    if (data.cyclePreferences && typeof data.cyclePreferences === 'object') {
      saveCyclePreferences(data.cyclePreferences);
    }
    return true;
  } catch (err) {
    console.error('Failed to import JSON backup:', err);
    return false;
  }
}

export function wipeAllDataAndReset(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(CUSTOM_TECHNIQUES_KEY);
    localStorage.removeItem(STATS_KEY);
    localStorage.removeItem(CYCLE_PREFS_KEY);
  } catch (err) {
    console.error('Failed to wipe data:', err);
  }
}
