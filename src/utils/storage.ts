/**
 * LocalStorage & Offline Data Management
 * Hardened with defensive schema validation, local-calendar streak calculation,
 * breath-hold respiratory record persistence, and unified JSON backup/restore.
 */

import {
  AppSettings,
  BreathHoldRecord,
  BreathHoldTestMode,
  BreathworkPlaylist,
  CyclePreferences,
  LungProfile,
  OutcomeCategory,
  SessionCheckIn,
  SessionRecord,
  Technique,
  ThemeMode,
  UserStats,
} from '../types/breathwork';
import { DEFAULT_TECHNIQUES } from '../data/techniques';
import { DEFAULT_PLAYLISTS } from '../data/playlists';
import { ACHIEVEMENT_DEFINITIONS, Achievement } from '../types/achievements';
import { DEFAULT_LUNG_PROFILE, evaluateBreathHold } from './breathHoldNorms';
import { clearAllIdbStores, deleteIdbBreathHoldRecord, replaceIdbBreathHoldRecords, setIdbItem, STORES } from './indexedDb';

const SETTINGS_KEY = 'aetheria_settings_v1';
const CUSTOM_TECHNIQUES_KEY = 'aetheria_custom_techniques_v1';
const CUSTOM_PLAYLISTS_KEY = 'dhyaan_custom_playlists_v1';
const STATS_KEY = 'aetheria_stats_v1';
const CYCLE_PREFS_KEY = 'dhyaan_cycle_prefs_v1';
const LUNG_PROFILE_KEY = 'dhyaan_lung_profile_v1';
const BREATH_HOLD_KEY = 'dhyaan_breath_hold_records_v1';
const LAST_TECHNIQUE_KEY = 'dhyaan_last_technique_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeThemeMode(val: unknown): ThemeMode {
  if (val === 'light') return 'light';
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
  voicePacing: 'natural',
  voiceVolume: 0.95,
  hapticsEnabled: true,
  visualizerMode: 'fluid-orb',
  themeMode: 'dark',
  wakeLockEnabled: true,
  prepCountdown: true,
  prepDuration: 3,
  safetyFilter: false,
  autoRampEnabled: false,
  stereoBinauralEnabled: true,
  dailyGoalMinutes: 10,
  graceDayEnabled: true,
  smartDimmingEnabled: true,
};

const DEFAULT_STATS: UserStats = {
  totalMinutes: 0,
  totalSessions: 0,
  currentStreak: 0,
  lastActiveDate: null,
  history: [],
  totalHoldSeconds: 0,
  unlockedAchievements: [],
  graceDaysUsedDates: [],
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
    ambientSound: ['none', 'brown-noise', 'ocean-surge'].includes(String(parsed.ambientSound))
      ? (parsed.ambientSound as AppSettings['ambientSound'])
      : DEFAULT_SETTINGS.ambientSound,
    ambientVolume: typeof parsed.ambientVolume === 'number'
      ? Math.max(0, Math.min(1, parsed.ambientVolume))
      : DEFAULT_SETTINGS.ambientVolume,
    somaticFrequency: validFreqs.includes(String(parsed.somaticFrequency))
      ? (parsed.somaticFrequency as AppSettings['somaticFrequency'])
      : DEFAULT_SETTINGS.somaticFrequency,
    somaticFrequencyVolume: typeof parsed.somaticFrequencyVolume === 'number'
      ? Math.max(0, Math.min(1, parsed.somaticFrequencyVolume))
      : DEFAULT_SETTINGS.somaticFrequencyVolume,
    airflowBiofeedback: typeof parsed.airflowBiofeedback === 'boolean'
      ? parsed.airflowBiofeedback
      : DEFAULT_SETTINGS.airflowBiofeedback,
    // Cadence selector removed in UI; keep single calm natural pacing while staying schema-compatible
    voicePacing: 'natural',
    voiceVolume: typeof parsed.voiceVolume === 'number'
      ? Math.max(0, Math.min(1, parsed.voiceVolume))
      : DEFAULT_SETTINGS.voiceVolume,
    hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean'
      ? parsed.hapticsEnabled
      : DEFAULT_SETTINGS.hapticsEnabled,
    visualizerMode: ['fluid-orb', 'minimal-rings'].includes(String(parsed.visualizerMode))
      ? (parsed.visualizerMode as AppSettings['visualizerMode'])
      : DEFAULT_SETTINGS.visualizerMode,
    themeMode: normalizeThemeMode(parsed.themeMode),
    wakeLockEnabled: typeof parsed.wakeLockEnabled === 'boolean'
      ? parsed.wakeLockEnabled
      : DEFAULT_SETTINGS.wakeLockEnabled,
    prepCountdown: prepDuration > 0,
    prepDuration,
    safetyFilter: typeof parsed.safetyFilter === 'boolean'
      ? parsed.safetyFilter
      : DEFAULT_SETTINGS.safetyFilter,
    autoRampEnabled: typeof parsed.autoRampEnabled === 'boolean'
      ? parsed.autoRampEnabled
      : DEFAULT_SETTINGS.autoRampEnabled,
    stereoBinauralEnabled: typeof parsed.stereoBinauralEnabled === 'boolean'
      ? parsed.stereoBinauralEnabled
      : DEFAULT_SETTINGS.stereoBinauralEnabled,
    dailyGoalMinutes: typeof parsed.dailyGoalMinutes === 'number'
      ? Math.max(2, Math.min(120, Math.round(parsed.dailyGoalMinutes)))
      : DEFAULT_SETTINGS.dailyGoalMinutes,
    graceDayEnabled: typeof parsed.graceDayEnabled === 'boolean'
      ? parsed.graceDayEnabled
      : DEFAULT_SETTINGS.graceDayEnabled,
    smartDimmingEnabled: typeof parsed.smartDimmingEnabled === 'boolean'
      ? parsed.smartDimmingEnabled
      : DEFAULT_SETTINGS.smartDimmingEnabled,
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

export function loadLastTechniqueId(): string | null {
  try {
    const id = localStorage.getItem(LAST_TECHNIQUE_KEY);
    return id && id.trim() ? id.trim() : null;
  } catch {
    return null;
  }
}

export function saveLastTechniqueId(techniqueId: string): void {
  try {
    if (techniqueId && techniqueId.trim()) {
      localStorage.setItem(LAST_TECHNIQUE_KEY, techniqueId.trim());
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomPlaylists(): BreathworkPlaylist[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PLAYLISTS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(
      item =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Array.isArray(item.stages) &&
        item.stages.length > 0
    );
  } catch {
    return [];
  }
}

export function saveCustomPlaylists(list: BreathworkPlaylist[]): void {
  try {
    localStorage.setItem(CUSTOM_PLAYLISTS_KEY, JSON.stringify(list));
    setIdbItem(STORES.CUSTOM_PLAYLISTS, 'all', list).catch(() => {});
  } catch {
    // Ignore
  }
}

export function getAllPlaylists(safetyFilter = false): BreathworkPlaylist[] {
  const custom = loadCustomPlaylists();
  const all = [...DEFAULT_PLAYLISTS, ...custom];
  if (safetyFilter) {
    return all.filter(p => p.intensity !== 'intense');
  }
  return all;
}

/* =========================================================================
 * Lung Profile & Breath Hold Test Storage
 * ========================================================================= */

export function sanitizeLungProfile(raw: unknown): LungProfile {
  if (!raw || typeof raw !== 'object') return DEFAULT_LUNG_PROFILE;
  const p = raw as Record<string, unknown>;
  const validAge = ['18-29', '30-44', '45-59', '60+'].includes(String(p.ageGroup))
    ? (p.ageGroup as LungProfile['ageGroup'])
    : DEFAULT_LUNG_PROFILE.ageGroup;
  const validGender = ['male', 'female', 'other'].includes(String(p.gender))
    ? (p.gender as LungProfile['gender'])
    : DEFAULT_LUNG_PROFILE.gender;
  const validActivity = ['sedentary', 'moderate', 'athletic'].includes(String(p.activityLevel))
    ? (p.activityLevel as LungProfile['activityLevel'])
    : DEFAULT_LUNG_PROFILE.activityLevel;

  return {
    ageGroup: validAge,
    gender: validGender,
    activityLevel: validActivity,
    updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : undefined,
  };
}

export function loadLungProfile(): LungProfile {
  try {
    const raw = localStorage.getItem(LUNG_PROFILE_KEY);
    if (!raw) return DEFAULT_LUNG_PROFILE;
    return sanitizeLungProfile(JSON.parse(raw));
  } catch {
    return DEFAULT_LUNG_PROFILE;
  }
}

export function saveLungProfile(profile: LungProfile): LungProfile {
  const clean = sanitizeLungProfile({ ...profile, updatedAt: Date.now() });
  try {
    localStorage.setItem(LUNG_PROFILE_KEY, JSON.stringify(clean));
    setIdbItem(STORES.SETTINGS, 'lung_profile', clean).catch(() => {});
  } catch {
    // Ignore
  }
  return clean;
}

export function loadBreathHoldRecords(): BreathHoldRecord[] {
  try {
    const raw = localStorage.getItem(BREATH_HOLD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        r =>
          r &&
          typeof r.id === 'string' &&
          (r.mode === 'bolt' || r.mode === 'max-hold') &&
          typeof r.durationSeconds === 'number'
      )
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  } catch {
    return [];
  }
}

export function saveBreathHoldRecords(records: BreathHoldRecord[], syncToIdb = true): void {
  try {
    const sorted = [...records].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 200);
    localStorage.setItem(BREATH_HOLD_KEY, JSON.stringify(sorted));
    if (syncToIdb) {
      replaceIdbBreathHoldRecords(sorted).catch(() => {});
    }
  } catch {
    // Ignore
  }
}

export function recordBreathHoldTest(
  mode: BreathHoldTestMode,
  durationSeconds: number,
  profile: LungProfile,
  notes?: string
): { record: BreathHoldRecord; allRecords: BreathHoldRecord[] } {
  const now = new Date();
  const cleanDuration = Number(Math.max(0.5, Math.min(600, durationSeconds)).toFixed(1));
  const evaluation = evaluateBreathHold(mode, cleanDuration, profile);

  const newRecord: BreathHoldRecord = {
    id: `bh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    mode,
    durationSeconds: cleanDuration,
    date: getLocalDateKey(now),
    timestamp: now.getTime(),
    ratingLabel: evaluation.tierLabel,
    ...(notes && notes.trim() ? { notes: notes.trim().slice(0, 300) } : {}),
  };

  const current = loadBreathHoldRecords();
  const updated = [newRecord, ...current].slice(0, 200);
  saveBreathHoldRecords(updated, false);
  setIdbItem(STORES.BREATH_HOLD_TESTS, null, newRecord).catch(() => {});

  return { record: newRecord, allRecords: updated };
}

export function deleteBreathHoldRecord(id: string): BreathHoldRecord[] {
  const current = loadBreathHoldRecords();
  const updated = current.filter(r => r.id !== id);
  saveBreathHoldRecords(updated, false);
  deleteIdbBreathHoldRecord(id).catch(() => {});
  return updated;
}

/* =========================================================================
 * User Stats & Session History
 * ========================================================================= */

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
      graceDaysUsedDates: Array.isArray(parsed.graceDaysUsedDates) ? parsed.graceDaysUsedDates : [],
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

function addDaysToLocalDateKey(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateKey(dt);
}

export function recordSessionCompletion(
  record: Omit<SessionRecord, 'id' | 'timestamp' | 'date'>,
  options?: { graceDayEnabled?: boolean; customNow?: Date }
): UserStats {
  const current = loadUserStats();
  const settings = loadSettings();
  const graceAllowed = options?.graceDayEnabled ?? settings.graceDayEnabled;
  const now = options?.customNow ?? new Date();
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
  let updatedGraceDates = [...(current.graceDaysUsedDates || [])];

  if (!current.lastActiveDate) {
    newStreak = 1;
  } else if (current.lastActiveDate === todayStr) {
    newStreak = Math.max(1, current.currentStreak);
  } else {
    const diffDays = getCalendarDayDifference(current.lastActiveDate, todayStr);
    if (diffDays === 1) {
      newStreak = current.currentStreak + 1;
    } else if (diffDays === 2 && graceAllowed && current.currentStreak >= 1) {
      // One missed day (yesterday) can be bridged once every 7 days
      const bridgedDay = addDaysToLocalDateKey(todayStr, -1);
      const usedRecently = updatedGraceDates.some(
        d => Math.abs(getCalendarDayDifference(d, bridgedDay)) < 7
      );
      if (!usedRecently) {
        newStreak = current.currentStreak + 1;
        updatedGraceDates = [bridgedDay, ...updatedGraceDates].slice(0, 30);
      } else {
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }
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
    graceDaysUsedDates: updatedGraceDates,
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

export function updateSessionCheckIn(sessionId: string, checkIn: SessionCheckIn): UserStats {
  const current = loadUserStats();
  const updatedHistory = (current.history || []).map(sess =>
    sess.id === sessionId ? { ...sess, checkIn } : sess
  );
  const updatedStats: UserStats = {
    ...current,
    history: updatedHistory,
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

export function calculateTodayGoalProgress(
  history: SessionRecord[],
  dailyGoalMinutes: number,
  referenceDate: Date = new Date()
): { todayMinutes: number; goalMinutes: number; pct: number; goalMet: boolean } {
  const todayKey = getLocalDateKey(referenceDate);
  const todaySecs = (history || [])
    .filter(s => s.date === todayKey)
    .reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
  const todayMinutes = Number((todaySecs / 60).toFixed(1));
  const goalMinutes = Math.max(2, dailyGoalMinutes || 10);
  const pct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));
  return { todayMinutes, goalMinutes, pct, goalMet: todayMinutes >= goalMinutes };
}

export interface TechniqueEffectivenessSummary {
  techniqueName: string;
  ratedSessions: number;
  avgPostScore: number;
  avgDelta: number;
  topDimension: string;
}

export function computeCheckInEffectiveness(
  history: SessionRecord[]
): TechniqueEffectivenessSummary[] {
  const byTech = new Map<
    string,
    { scores: number[]; deltas: number[]; dimCounts: Record<string, number> }
  >();

  (history || []).forEach(sess => {
    if (!sess.checkIn) return;
    const key = sess.playlistName || sess.techniqueName;
    const entry = byTech.get(key) || { scores: [], deltas: [], dimCounts: {} };
    entry.scores.push(sess.checkIn.scoreAfter);
    if (typeof sess.checkIn.delta === 'number') {
      entry.deltas.push(sess.checkIn.delta);
    }
    const dim = sess.checkIn.dimension || 'calm';
    entry.dimCounts[dim] = (entry.dimCounts[dim] || 0) + 1;
    byTech.set(key, entry);
  });

  const summaries: TechniqueEffectivenessSummary[] = [];
  byTech.forEach((val, techniqueName) => {
    const avgPostScore = Number(
      (val.scores.reduce((a, b) => a + b, 0) / val.scores.length).toFixed(1)
    );
    const avgDelta =
      val.deltas.length > 0
        ? Number((val.deltas.reduce((a, b) => a + b, 0) / val.deltas.length).toFixed(1))
        : 0;
    const topDimension =
      Object.entries(val.dimCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'calm';

    summaries.push({
      techniqueName,
      ratedSessions: val.scores.length,
      avgPostScore,
      avgDelta,
      topDimension,
    });
  });

  return summaries.sort((a, b) => b.avgDelta - a.avgDelta || b.avgPostScore - a.avgPostScore);
}

export function exportAllDataAsJSON(): string {
  const exportPayload = {
    app: 'Dhyaanmudra.',
    appVersion: '2.5.0',
    schemaVersion: 3,
    exportTimestamp: Date.now(),
    exportDate: new Date().toISOString(),
    settings: loadSettings(),
    stats: loadUserStats(),
    customTechniques: loadCustomTechniques(),
    customPlaylists: loadCustomPlaylists(),
    cyclePreferences: loadCyclePreferences(),
    lungProfile: loadLungProfile(),
    breathHoldRecords: loadBreathHoldRecords(),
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
    if (Array.isArray(data.customPlaylists)) {
      saveCustomPlaylists(data.customPlaylists);
    }
    if (data.cyclePreferences && typeof data.cyclePreferences === 'object') {
      saveCyclePreferences(data.cyclePreferences);
    }
    if (data.lungProfile && typeof data.lungProfile === 'object') {
      saveLungProfile(sanitizeLungProfile(data.lungProfile));
    }
    if (Array.isArray(data.breathHoldRecords)) {
      saveBreathHoldRecords(data.breathHoldRecords);
    }
    return true;
  } catch (err) {
    console.error('Failed to import JSON backup:', err);
    return false;
  }
}

/**
 * Triggers a browser download of all local Sanctuary data as JSON.
 */
export function downloadSanctuaryBackup(): void {
  const jsonStr = exportAllDataAsJSON();
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dhyaan-mudra-backup-${getLocalDateKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function wipeAllDataAndReset(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(CUSTOM_TECHNIQUES_KEY);
    localStorage.removeItem(CUSTOM_PLAYLISTS_KEY);
    localStorage.removeItem(STATS_KEY);
    localStorage.removeItem(CYCLE_PREFS_KEY);
    localStorage.removeItem(LUNG_PROFILE_KEY);
    localStorage.removeItem(BREATH_HOLD_KEY);
    localStorage.removeItem(LAST_TECHNIQUE_KEY);
    void clearAllIdbStores();
  } catch (err) {
    console.error('Failed to wipe data:', err);
  }
}
