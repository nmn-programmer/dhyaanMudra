import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ChevronDown,
  HeartPulse,
  Play,
  RotateCcw,
  Square,
  UserCheck,
  Wind,
  X,
} from 'lucide-react';
import {
  ActivityLevel,
  AgeGroup,
  BreathHoldRecord,
  BreathHoldTestMode,
  FeatureGuideId,
  GenderIdentity,
  LungProfile,
} from '../types/breathwork';
import { evaluateBreathHold } from '../utils/breathHoldNorms';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { InfoTriggerButton } from './FeatureInfoModal';

interface BreathHoldTestModalProps {
  isOpen: boolean;
  lungProfile: LungProfile;
  onUpdateProfile: (profile: LungProfile) => void;
  onSaveRecord: (mode: BreathHoldTestMode, durationSeconds: number, notes?: string) => BreathHoldRecord;
  onStartRecommendedTechnique: (techniqueId: string) => void;
  onOpenFeatureInfo: (id: FeatureGuideId) => void;
  onViewInsights?: () => void;
  onClose: () => void;
}

const AGE_GROUPS: { id: AgeGroup; label: string }[] = [
  { id: '18-29', label: '18–29 yrs' },
  { id: '30-44', label: '30–44 yrs' },
  { id: '45-59', label: '45–59 yrs' },
  { id: '60+', label: '60+ yrs' },
];

const GENDERS: { id: GenderIdentity; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'other', label: 'Prefer not / Neutral' },
];

const ACTIVITY_LEVELS: { id: ActivityLevel; label: string }[] = [
  { id: 'sedentary', label: 'Light / Desk' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'athletic', label: 'Athletic' },
];

/**
 * Dedicated Breath Hold Test Runner Modal (BOLT CO₂ Tolerance & Max Hold Endurance).
 * Launched from Explore Bento Tool Grid or Insights "Take Breath Hold Test" CTA.
 */
export const BreathHoldTestModal: React.FC<BreathHoldTestModalProps> = ({
  isOpen,
  lungProfile,
  onUpdateProfile,
  onSaveRecord,
  onStartRecommendedTechnique,
  onOpenFeatureInfo,
  onViewInsights,
  onClose,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const stopwatchBtnRef = useRef<HTMLButtonElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  useFocusTrap(isOpen, modalRef, onClose);

  const [mode, setMode] = useState<BreathHoldTestMode>('bolt');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastSavedRecord, setLastSavedRecord] = useState<BreathHoldRecord | null>(null);
  const [showInstructions, setShowInstructions] = useState(true);

  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsRunning(false);
      startTimeRef.current = null;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen]);

  const stopTimerAndSave = (cancelOnly = false) => {
    const finalSecs =
      startTimeRef.current !== null
        ? Number(((performance.now() - startTimeRef.current) / 1000).toFixed(1))
        : elapsedSeconds;
    setIsRunning(false);
    startTimeRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    if (cancelOnly || finalSecs < 1.0) {
      setElapsedSeconds(0);
      return;
    }

    setElapsedSeconds(finalSecs);
    const saved = onSaveRecord(mode, finalSecs);
    setLastSavedRecord(saved);
  };

  useEffect(() => {
    if (!isRunning) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    let lastTenths = -1;
    const tick = () => {
      if (startTimeRef.current === null) return;
      const secs = (performance.now() - startTimeRef.current) / 1000;
      const tenths = Math.floor(secs * 10);
      if (tenths !== lastTenths) {
        lastTenths = tenths;
        setElapsedSeconds(Number((tenths / 10).toFixed(1)));
      }
      if (secs >= 600) {
        stopTimerAndSave(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  const handleStart = () => {
    setLastSavedRecord(null);
    setElapsedSeconds(0);
    startTimeRef.current = performance.now();
    setIsRunning(true);
  };

  const handleModeSwitch = (nextMode: BreathHoldTestMode) => {
    if (isRunning) stopTimerAndSave(true);
    setMode(nextMode);
    setElapsedSeconds(0);
    setLastSavedRecord(null);
  };

  const stopTimerAndSaveRef = useRef(stopTimerAndSave);
  stopTimerAndSaveRef.current = stopTimerAndSave;
  const handleStartRef = useRef(handleStart);
  handleStartRef.current = handleStart;

  useEffect(() => {
    if (!isOpen || isClosing) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code !== 'Space' && e.key !== ' ') return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (isRunning) {
        stopTimerAndSaveRef.current(false);
      } else {
        handleStartRef.current();
      }
      requestAnimationFrame(() => {
        stopwatchBtnRef.current?.focus({ preventScroll: true });
      });
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, isClosing, isRunning]);

  const evaluation = useMemo(() => {
    if (!lastSavedRecord) return null;
    return evaluateBreathHold(lastSavedRecord.mode, lastSavedRecord.durationSeconds, lungProfile);
  }, [lastSavedRecord, lungProfile]);

  if (!shouldRender) return null;

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = (secs % 60).toFixed(1).padStart(4, '0');
    return mins > 0 ? `${mins}:${rem}` : `${secs.toFixed(1)}s`;
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4 ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Breath Hold Assessment Lab"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-2xl max-h-[88dvh] overflow-y-auto no-scrollbar rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-4 sm:p-6 flex flex-col gap-3 sm:gap-4 focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-2.5 sm:gap-3 pb-2.5 sm:pb-3.5 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[var(--accent-ink)] mb-0.5">
              <HeartPulse className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--accent)]" />
              <span>Respiratory Capacity Assessment</span>
              <InfoTriggerButton guideId="breath-hold" onOpen={onOpenFeatureInfo} size="xs" />
            </div>
            <h2 className="text-lg sm:text-2xl font-serif-display font-bold text-[var(--ink-primary)]">
              Breath Hold Test Lab
            </h2>
            <p className="text-[11.5px] sm:text-xs text-[var(--ink-secondary)] mt-0.5">
              Benchmark CO₂ tolerance (BOLT) or comfortable lung retention against your demographic norms.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close breath hold test"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Mode Switcher + Guide Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="tablist"
            aria-label="Breath hold test protocol"
            className="inline-flex p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'bolt'}
              onClick={() => handleModeSwitch('bolt')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                mode === 'bolt'
                  ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              BOLT Test (CO₂)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'max-hold'}
              onClick={() => handleModeSwitch('max-hold')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                mode === 'max-hold'
                  ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Max Breath Hold
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowInstructions((v) => !v)}
            aria-expanded={showInstructions}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ink)] hover:underline px-2 py-1"
          >
            <span>{showInstructions ? 'Hide protocol guide' : 'Show protocol guide'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ease-apple ${
                showInstructions ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* Demographic Calibration Strip */}
        <div className="p-3 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-inset)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Normative Calibration Profile</span>
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              Adjusts reference targets
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">Age Range</span>
              <select
                value={lungProfile.ageGroup}
                onChange={(e) => onUpdateProfile({ ...lungProfile, ageGroup: e.target.value as AgeGroup })}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {AGE_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">Biological Profile</span>
              <select
                value={lungProfile.gender}
                onChange={(e) => onUpdateProfile({ ...lungProfile, gender: e.target.value as GenderIdentity })}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {GENDERS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">Activity Level</span>
              <select
                value={lungProfile.activityLevel}
                onChange={(e) => onUpdateProfile({ ...lungProfile, activityLevel: e.target.value as ActivityLevel })}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {ACTIVITY_LEVELS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Smooth CSS Grid Accordion Protocol Guide */}
        <div className="bento-accordion" data-open={showInstructions}>
          <div className="bento-accordion-inner">
            <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-2.5">
              <div>
                <h4 className="text-xs font-semibold text-[var(--ink-primary)]">
                  {mode === 'bolt'
                    ? 'How to Measure Your BOLT Score (Body Oxygen Level Test)'
                    : 'How to Measure Comfortable Max Breath Hold'}
                </h4>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                  {mode === 'bolt'
                    ? 'Measures CO₂ chemoreceptor tolerance—the strongest functional marker of breathing efficiency.'
                    : 'Measures voluntary respiratory endurance and diaphragmatic composure under full lung inflation.'}
                </p>
              </div>

              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--ink-secondary)]">
                {(mode === 'bolt'
                  ? [
                      '1. Rest upright for 1–2 minutes breathing calmly through your nose.',
                      '2. Take a normal quiet inhale, then let out a normal relaxed exhale.',
                      '3. Gently pinch your nose closed and press Start Test.',
                      '4. Press Stop at the FIRST distinct urge to breathe (swallow or mild diaphragm tug)—never push to struggle.',
                    ]
                  : [
                      '1. Sit comfortably upright; never perform maximal holds in or near water.',
                      '2. Take two calm nasal breaths, then inhale deeply and smoothly without straining.',
                      '3. Press Start Test, soften your jaw and shoulders, and hold comfortably.',
                      '4. Press Stop cleanly before dizziness or forceful contractions; resume calm nasal breathing.',
                    ]
                ).map((step, idx) => (
                  <li
                    key={idx}
                    className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] leading-relaxed"
                  >
                    {step}
                  </li>
                ))}
              </ol>

              <p className="flex items-center gap-1.5 text-[11px] text-[var(--contrast)]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Wellness benchmark only—not a medical spirometry diagnosis. Stop immediately if lightheaded.
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* High-Precision Stopwatch Console */}
        <div className="p-3.5 sm:p-6 rounded-xl sm:rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] flex flex-col items-center text-center space-y-2.5 sm:space-y-4">
          <div className="text-[11px] sm:text-xs font-medium text-[var(--ink-secondary)]">
            {isRunning
              ? mode === 'bolt'
                ? 'Hold until first calm urge to breathe'
                : 'Relax shoulders & stay calm'
              : lastSavedRecord
                ? 'Trial Saved to Lung Tracker'
                : mode === 'bolt'
                  ? 'Ready after normal exhale'
                  : 'Ready after comfortable deep inhale'}
          </div>

          <div
            className={`text-4xl sm:text-6xl font-bold font-mono tabular-nums tracking-tight transition-colors ${
              isRunning ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {formatTimer(elapsedSeconds)}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {!isRunning ? (
              <button
                ref={stopwatchBtnRef}
                data-autofocus="true"
                type="button"
                onClick={handleStart}
                className="min-h-[40px] sm:min-h-[46px] px-5 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-cta)] transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)]"
              >
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                <span>{elapsedSeconds > 0 ? 'Run New Test' : 'Start Test'}</span>
              </button>
            ) : (
              <>
                <button
                  ref={stopwatchBtnRef}
                  data-autofocus="true"
                  type="button"
                  onClick={() => stopTimerAndSave(false)}
                  className="min-h-[40px] sm:min-h-[46px] px-5 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[var(--contrast)] hover:opacity-90 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-card)] transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--contrast)]"
                >
                  <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                  <span>Stop &amp; Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => stopTimerAndSave(true)}
                  className="min-h-[40px] sm:min-h-[46px] px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </>
            )}
          </div>

          <div className="text-[11px] font-mono text-[var(--ink-muted)] flex items-center justify-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] font-semibold shadow-[var(--shadow-card)]">
              Space
            </kbd>
            <span>{isRunning ? 'Stop & save timer' : 'Start timer'}</span>
          </div>
        </div>

        {/* Instant Post-Test Calibrated Evaluation Card */}
        {evaluation && lastSavedRecord ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface-active)] border border-[var(--border-strong)] shadow-[var(--shadow-card)] space-y-3 animate-fade-scale">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ink)]">
                <Activity className="w-4 h-4 text-[var(--accent)]" />
                <span>Calibrated Assessment</span>
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-[var(--accent-ink)]">
                ~{evaluation.percentileEstimate}th percentile for profile
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <h3 className="text-xl font-bold font-serif-display text-[var(--ink-primary)]">
                {evaluation.tierLabel}
              </h3>
              <span className="text-base font-mono tabular-nums font-bold text-[var(--accent)]">
                {lastSavedRecord.durationSeconds.toFixed(1)}s
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
              {evaluation.summary}
            </p>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {evaluation.lungInsight}
            </p>

            <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                Healthy target zone: {evaluation.targetZoneMin}s – {evaluation.targetZoneMax}s
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {onViewInsights && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewInsights();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-[var(--teal)]" />
                    <span>View Trend Chart</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartRecommendedTechnique(evaluation.recommendedTechniqueId);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[var(--shadow-cta)] transition"
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Train with {evaluation.recommendedTechniqueLabel}</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
