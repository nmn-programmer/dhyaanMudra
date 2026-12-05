/**
 * Breathwork Types & Domain Models
 * Defines core structures for techniques, clinical guidance, session playback,
 * breath-hold respiratory testing, mood recommendations, and cloud sync.
 */

export type NervousSystemTarget = 'down-regulation' | 'coherence' | 'energy';

export type OutcomeCategory = 'all' | 'sleep' | 'calm' | 'focus' | 'energy' | 'coherence' | 'capacity';

export type BreathPhaseType = 'prep' | 'inhale' | 'hold-in' | 'micro-inhale' | 'exhale' | 'hold-out' | 'complete';

export type AppView = 'practice' | 'explore' | 'insights';

export interface BreathPhaseStep {
  type: BreathPhaseType;
  label: string;
  subLabel?: string;
  duration: number; // in seconds
}

export type StomachState = 'empty-stomach' | 'light-meal-ok' | 'anytime';

export interface TechniqueTimingGuidance {
  bestTime: string;
  stomachState: StomachState;
  stomachLabel: string;
  note: string;
}

export interface Technique {
  id: string;
  name: string;
  subtitle: string;
  target: NervousSystemTarget;
  outcomes: OutcomeCategory[];
  category: string;
  description: string;
  science: string;
  steps: BreathPhaseStep[];
  defaultCycles: number;
  isCustom?: boolean;
  intensity: 'gentle' | 'moderate' | 'intense';
  contraindications?: string[];
  pros: string[];
  cons?: string[];
  recommendedMinutes?: number;
  /** Step-by-step posture, airway, and execution instructions */
  howToSteps?: string[];
  /** Ideal circadian timing and meal/stomach guidance */
  timingGuidance?: TechniqueTimingGuidance;
  /** Explicit populations or situations that should avoid this exercise */
  whoShouldAvoid?: string[];
  /** Normal physical sensations to expect so users are not alarmed */
  expectedSensations?: string;
}

export type VisualizerMode = 'fluid-orb' | 'minimal-rings';

export type AudioGuidanceType =
  | 'singing-bowl'
  | 'zen-bell'
  | 'synth-hum'
  | 'silent';

export type VoiceGuidanceMode = 'none' | 'female' | 'male';

export type AmbientSoundType = 'none' | 'brown-noise' | 'ocean-surge';

export type ThemeMode = 'dark' | 'light';

export type SomaticFrequencyType = 'none' | '432hz' | '528hz' | '396hz';

export type VoicePacingType = 'soothing' | 'natural' | 'crisp';

export interface AppSettings {
  audioGuidance: AudioGuidanceType;
  voiceGuidance: VoiceGuidanceMode;
  ambientSound: AmbientSoundType;
  ambientVolume: number; // 0 to 1
  somaticFrequency: SomaticFrequencyType;
  somaticFrequencyVolume: number; // 0 to 1
  airflowBiofeedback: boolean;
  voicePacing: VoicePacingType;
  voiceVolume: number; // 0 to 1
  hapticsEnabled: boolean;
  visualizerMode: VisualizerMode;
  themeMode: ThemeMode;
  wakeLockEnabled: boolean;
  prepCountdown: boolean;
  prepDuration: number; // 0 (off), 3, 5, 10 seconds
  safetyFilter: boolean;
}

export interface CyclePreferences {
  techniqueCyclePreferences: Record<string, number>; // techniqueId -> preferred cycles (0 = open flow)
  customCyclePresets: number[]; // e.g. [4, 8, 12, 16, 24]
  recentCycleCounts: number[]; // e.g. [8, 4, 12]
}

export type AuthMode = 'guest' | 'authenticated';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isGuest: boolean;
  providerId?: string;
}

export interface SessionRecord {
  id: string;
  date: string; // Local YYYY-MM-DD
  timestamp: number;
  completedAt?: number | string;
  techniqueId: string;
  techniqueName: string;
  durationSeconds: number;
  completedCycles: number;
  cyclesCompleted?: number;
  holdSeconds?: number;
  avgCycleSeconds?: number;
}

export interface UserStats {
  totalMinutes: number;
  totalSessions: number;
  currentStreak: number;
  lastActiveDate: string | null;
  history: SessionRecord[];
  totalHoldSeconds?: number;
  unlockedAchievements?: string[];
  achievements?: string[];
}

/* =========================================================================
 * Breath Hold Assessment & Lung Health Profile Types
 * ========================================================================= */

export type BreathHoldTestMode = 'bolt' | 'max-hold';

export type AgeGroup = '18-29' | '30-44' | '45-59' | '60+';

export type GenderIdentity = 'male' | 'female' | 'other';

export type ActivityLevel = 'sedentary' | 'moderate' | 'athletic';

export interface LungProfile {
  ageGroup: AgeGroup;
  gender: GenderIdentity;
  activityLevel: ActivityLevel;
  updatedAt?: number;
}

export interface BreathHoldRecord {
  id: string;
  mode: BreathHoldTestMode;
  durationSeconds: number;
  date: string; // Local YYYY-MM-DD
  timestamp: number;
  ratingLabel: string;
  notes?: string;
}

/* =========================================================================
 * Mood-to-Protocol Recommender Types
 * ========================================================================= */

export type CurrentMoodState =
  | 'anxious'
  | 'wired'
  | 'tired'
  | 'scattered'
  | 'low'
  | 'calm';

export type TargetMoodState =
  | 'calm'
  | 'sleep'
  | 'focus'
  | 'energized'
  | 'balanced';

export type PracticeCondition =
  | 'full-stomach'
  | 'nasal-congestion'
  | 'bedtime'
  | 'bp-or-pregnancy'
  | 'beginner';

export interface MoodRecommendationQuery {
  currentMood: CurrentMoodState;
  targetMood: TargetMoodState;
  availableMinutes: number;
  conditions: PracticeCondition[];
}

export interface MoodRecommendationMatch {
  technique: Technique;
  score: number;
  recommendedCycles: number;
  estimatedMinutes: number;
  reasons: string[];
  cautionNote?: string;
}
