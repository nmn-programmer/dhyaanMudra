import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Compass,
  Info,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CheckInDimension,
  CurrentMoodState,
  PracticeCondition,
  TargetMoodState,
  Technique,
} from '../types/breathwork';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { recommendTechniques } from '../utils/moodRecommender';

interface MoodRecommenderModalProps {
  isOpen: boolean;
  techniques: Technique[];
  onClose: () => void;
  onSelectAndStart: (
    tech: Technique,
    cycles: number,
    suggestedPreCheckIn?: { dimension: CheckInDimension; scoreBefore: number }
  ) => void;
  onOpenInfoModal: (tech: Technique) => void;
}

const CURRENT_MOODS: { id: CurrentMoodState; label: string; hint: string }[] = [
  { id: 'anxious', label: 'Anxious / Tense', hint: 'Racing mind or chest tightness' },
  { id: 'wired', label: 'Wired / Overstimulated', hint: 'High adrenaline or restless' },
  { id: 'scattered', label: 'Scattered', hint: 'Distracted or unfocused' },
  { id: 'tired', label: 'Tired / Foggy', hint: 'Low stamina or mid-day slump' },
  { id: 'low', label: 'Heavy / Low', hint: 'Flat mood or unmotivated' },
  { id: 'calm', label: 'Steady / Baseline', hint: 'Ready to deepen practice' },
];

const TARGET_MOODS: { id: TargetMoodState; label: string }[] = [
  { id: 'calm', label: 'Deep Calm' },
  { id: 'sleep', label: 'Sleep Wind-Down' },
  { id: 'focus', label: 'Sharp Focus' },
  { id: 'balanced', label: 'Balanced / HRV' },
  { id: 'energized', label: 'Clean Energy' },
];

const TIME_OPTIONS = [2, 5, 10, 15];

const CONDITIONS: { id: PracticeCondition; label: string }[] = [
  { id: 'full-stomach', label: 'Ate within 90 min (Full stomach)' },
  { id: 'nasal-congestion', label: 'Stuffy / Blocked nose' },
  { id: 'bedtime', label: 'Right before sleep' },
  { id: 'bp-or-pregnancy', label: 'High BP / Pregnancy / Sensitive' },
  { id: 'beginner', label: 'Beginner friendly only' },
];

/**
 * Interactive Mood-to-Protocol Recommender Modal.
 * Collects current state, desired outcome, time budget, and physical conditions
 * to rank safe, personalized breathwork routines with tailored cycle counts.
 */
export const MoodRecommenderModal: React.FC<MoodRecommenderModalProps> = ({
  isOpen,
  techniques,
  onClose,
  onSelectAndStart,
  onOpenInfoModal,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, modalRef, onClose);

  const [currentMood, setCurrentMood] = useState<CurrentMoodState>('anxious');
  const [targetMood, setTargetMood] = useState<TargetMoodState>('calm');
  const [availableMinutes, setAvailableMinutes] = useState<number>(5);
  const [conditions, setConditions] = useState<PracticeCondition[]>([]);

  const toggleCondition = (cond: PracticeCondition) => {
    setConditions(prev =>
      prev.includes(cond) ? prev.filter(c => c !== cond) : [...prev, cond]
    );
  };

  const recommendations = useMemo(
    () =>
      recommendTechniques(techniques, {
        currentMood,
        targetMood,
        availableMinutes,
        conditions,
      }),
    [techniques, currentMood, targetMood, availableMinutes, conditions]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Mood and Protocol Recommender"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="w-full sm:max-w-2xl md:max-w-3xl max-h-[92dvh] sm:max-h-[88dvh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-5 sm:p-7 flex flex-col gap-5 animate-sheet-in focus:outline-none"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ink)] mb-1">
              <Compass className="w-4 h-4 text-[var(--accent)]" />
              <span>Protocol Recommender</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif-display font-bold text-[var(--ink-primary)]">
              Match a Breath to How You Feel
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
              Tell us your starting state, target state, time window, and conditions for safe, tailored picks.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mood recommender"
            className="w-10 h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Current Mood */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            1. How do you feel right now?
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CURRENT_MOODS.map(m => {
              const active = currentMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCurrentMood(m.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)] shadow-[var(--shadow-card)]'
                      : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">{m.label}</div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 line-clamp-1">{m.hint}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Desired Mood & Time Window */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              2. Where do you want to arrive?
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TARGET_MOODS.map(t => {
                const active = targetMood === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTargetMood(t.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-[var(--accent)] border-transparent text-white shadow-[var(--shadow-card)]'
                        : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-5 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>3. Available Time</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIME_OPTIONS.map(mins => {
                const active = availableMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setAvailableMinutes(mins)}
                    className={`min-h-[36px] rounded-xl text-xs font-mono tabular-nums font-semibold border transition-all ${
                      active
                        ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)]'
                        : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step 4: Physiological Conditions / Precautions */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--teal)]" />
            <span>4. Any current conditions? (Optional safety filter)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CONDITIONS.map(c => {
              const active = conditions.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCondition(c.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-all inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[var(--contrast-soft)] border-[var(--contrast)]/45 text-[var(--contrast)] font-semibold'
                      : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ranked Recommendations */}
        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent-ink)]">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span>Recommended Protocols</span>
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
              Top {recommendations.length} match{recommendations.length === 1 ? '' : 'es'}
            </span>
          </div>

          {recommendations.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] text-center space-y-2.5">
              <AlertCircle className="w-5 h-5 text-[var(--contrast)] mx-auto" />
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                No routines fit all selected safety exclusions simultaneously
              </p>
              <button
                type="button"
                onClick={() => setConditions([])}
                className="px-4 py-2 rounded-xl bg-[var(--surface-active)] text-xs font-semibold text-[var(--accent-ink)]"
              >
                Clear Condition Filters
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recommendations.map((match, idx) => {
                const { technique } = match;
                const ratio = technique.steps.map(s => s.duration).join('·');
                return (
                  <div
                    key={technique.id}
                    className={`p-4 rounded-2xl border transition-all shadow-[var(--shadow-card)] ${
                      idx === 0
                        ? 'bg-[var(--surface-active)] border-[var(--border-strong)]'
                        : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {idx === 0 && (
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                              Best Match
                            </span>
                          )}
                          <h3 className="text-base font-bold text-[var(--ink-primary)]">
                            {technique.name}
                          </h3>
                          <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                            {ratio} · {match.recommendedCycles} cycles (~{match.estimatedMinutes}m)
                          </span>
                        </div>

                        <p className="text-xs text-[var(--ink-secondary)]">
                          {technique.subtitle}
                        </p>

                        {match.reasons.length > 0 && (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                            {match.reasons.map((r, rIdx) => (
                              <span
                                key={rIdx}
                                className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-ink)]"
                              >
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>{r}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {match.cautionNote && (
                          <p className="text-[11px] text-[var(--contrast)] pt-0.5">
                            Note: {match.cautionNote}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenInfoModal(technique)}
                          aria-label={`View full guide for ${technique.name}`}
                          className="h-10 px-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5"
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>Guide</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const suggestedDim: CheckInDimension =
                              targetMood === 'focus'
                                ? 'focus'
                                : targetMood === 'energized'
                                  ? 'energized'
                                  : 'calm';
                            const baselineScore =
                              currentMood === 'calm' ? 3 : currentMood === 'anxious' || currentMood === 'wired' ? 2 : 2;
                            onSelectAndStart(technique, match.recommendedCycles, {
                              dimension: suggestedDim,
                              scoreBefore: baselineScore,
                            });
                            onClose();
                          }}
                          className="h-10 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[var(--shadow-cta)] transition active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Begin</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
