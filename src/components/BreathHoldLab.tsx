import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  HeartPulse,
  Info,
  Play,
  RotateCcw,
  Square,
  Trash2,
  TrendingUp,
  UserCheck,
  Wind,
} from 'lucide-react';
import {
  ActivityLevel,
  AgeGroup,
  BreathHoldRecord,
  BreathHoldTestMode,
  GenderIdentity,
  LungProfile,
} from '../types/breathwork';
import { evaluateBreathHold, getNormativeBands } from '../utils/breathHoldNorms';

interface BreathHoldLabProps {
  lungProfile: LungProfile;
  records: BreathHoldRecord[];
  onUpdateProfile: (profile: LungProfile) => void;
  onSaveRecord: (mode: BreathHoldTestMode, durationSeconds: number, notes?: string) => BreathHoldRecord;
  onDeleteRecord: (id: string) => void;
  onStartRecommendedTechnique: (techniqueId: string) => void;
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
 * Breath Hold Lab & Lung Health Tracker.
 * Supports both BOLT (CO2 tolerance after normal exhale) and Max Hold (voluntary retention)
 * with age/gender/activity normative calibration, interactive stopwatch, SVG trend chart,
 * and historical record management.
 */
export const BreathHoldLab: React.FC<BreathHoldLabProps> = ({
  lungProfile,
  records,
  onUpdateProfile,
  onSaveRecord,
  onDeleteRecord,
  onStartRecommendedTechnique,
}) => {
  const [mode, setMode] = useState<BreathHoldTestMode>('bolt');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [showInstructions, setShowInstructions] = useState(true);

  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  // Stop timer cleanly if mode switches or component unmounts
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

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
      // Safety auto-cap at 10 minutes
      if (secs >= 600) {
        handleStopAndSave();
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
    setLastSavedId(null);
    setElapsedSeconds(0);
    startTimeRef.current = performance.now();
    setIsRunning(true);
  };

  const handleStopAndSave = () => {
    const finalSecs = startTimeRef.current !== null
      ? Number(((performance.now() - startTimeRef.current) / 1000).toFixed(1))
      : elapsedSeconds;
    setIsRunning(false);
    startTimeRef.current = null;
    if (finalSecs < 1.0) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(finalSecs);
    const saved = onSaveRecord(mode, finalSecs);
    setLastSavedId(saved.id);
  };

  const handleDiscard = () => {
    setIsRunning(false);
    startTimeRef.current = null;
    setElapsedSeconds(0);
    setLastSavedId(null);
  };

  const handleModeSwitch = (nextMode: BreathHoldTestMode) => {
    if (isRunning) handleDiscard();
    setMode(nextMode);
    setElapsedSeconds(0);
    setLastSavedId(null);
    setHoveredPointIdx(null);
  };

  const modeRecords = useMemo(
    () => records.filter(r => r.mode === mode).sort((a, b) => b.timestamp - a.timestamp),
    [records, mode]
  );

  const chronologicalRecords = useMemo(
    () => [...modeRecords].sort((a, b) => a.timestamp - b.timestamp).slice(-20),
    [modeRecords]
  );

  const statsSummary = useMemo(() => {
    if (modeRecords.length === 0) {
      return { latest: null as BreathHoldRecord | null, best: 0, avg: 0, delta: 0 };
    }
    const latest = modeRecords[0];
    const best = Math.max(...modeRecords.map(r => r.durationSeconds));
    const avg = Number(
      (modeRecords.reduce((acc, r) => acc + r.durationSeconds, 0) / modeRecords.length).toFixed(1)
    );
    const previous = modeRecords[1];
    const delta = previous
      ? Number((latest.durationSeconds - previous.durationSeconds).toFixed(1))
      : 0;
    return { latest, best, avg, delta };
  }, [modeRecords]);

  const activeScoreForEval = lastSavedId
    ? elapsedSeconds
    : statsSummary.latest?.durationSeconds ?? null;

  const activeEvaluation = useMemo(() => {
    if (activeScoreForEval === null) return null;
    return evaluateBreathHold(mode, activeScoreForEval, lungProfile);
  }, [mode, activeScoreForEval, lungProfile]);

  const referenceTarget = useMemo(() => {
    const baselineProbe = evaluateBreathHold(mode, 25, lungProfile);
    return {
      min: baselineProbe.targetZoneMin,
      max: baselineProbe.targetZoneMax,
    };
  }, [mode, lungProfile]);

  const normBands = useMemo(
    () => getNormativeBands(mode, lungProfile),
    [mode, lungProfile]
  );

  // SVG Chart Geometry
  const chartData = useMemo(() => {
    const W = 560;
    const H = 176;
    const PAD_L = 36;
    const PAD_R = 16;
    const PAD_T = 16;
    const PAD_B = 26;
    const innerW = W - PAD_L - PAD_R;
    const innerH = H - PAD_T - PAD_B;

    const maxRecordVal = chronologicalRecords.length > 0
      ? Math.max(...chronologicalRecords.map(r => r.durationSeconds))
      : 0;
    const yMax = Math.max(
      mode === 'bolt' ? 50 : 110,
      referenceTarget.max + 10,
      Math.ceil((maxRecordVal + 8) / 10) * 10
    );

    const toY = (secs: number) => PAD_T + innerH - (Math.min(yMax, Math.max(0, secs)) / yMax) * innerH;
    const toX = (idx: number, total: number) => {
      if (total <= 1) return PAD_L + innerW / 2;
      return PAD_L + (idx / (total - 1)) * innerW;
    };

    const points = chronologicalRecords.map((rec, i) => ({
      rec,
      x: toX(i, chronologicalRecords.length),
      y: toY(rec.durationSeconds),
    }));

    const linePath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const areaPath = points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} Z`
      : '';

    const zoneTopY = toY(referenceTarget.max);
    const zoneBottomY = toY(referenceTarget.min);

    return { W, H, PAD_L, PAD_R, PAD_T, PAD_B, innerW, innerH, yMax, points, linePath, areaPath, zoneTopY, zoneBottomY };
  }, [chronologicalRecords, mode, referenceTarget]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = (secs % 60).toFixed(1).padStart(4, '0');
    return mins > 0 ? `${mins}:${rem}` : `${secs.toFixed(1)}s`;
  };

  return (
    <div className="space-y-4 pt-2">
      {/* Mode Switcher & Demographic Calibration */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Breath hold protocol"
          className="inline-flex p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] border border-[var(--border-hairline)] self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'bolt'}
            onClick={() => handleModeSwitch('bolt')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'bolt'
                ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            BOLT Test (CO₂ Tolerance)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'max-hold'}
            onClick={() => handleModeSwitch('max-hold')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'max-hold'
                ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            Max Breath Hold (Endurance)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowInstructions(v => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline self-start lg:self-auto"
        >
          <Info className="w-3.5 h-3.5" />
          <span>{showInstructions ? 'Hide protocol guide' : 'Show protocol guide'}</span>
        </button>
      </div>

      {/* Demographic Norm Calibration Strip */}
      <div className="p-3.5 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-inset)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            Normative Calibration Profile
          </span>
          <span className="text-[11px] text-[var(--ink-muted)]">
            Adjusts healthy lung reference ranges for your body
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[var(--ink-secondary)]">Age Range</span>
            <select
              value={lungProfile.ageGroup}
              onChange={(e) => onUpdateProfile({ ...lungProfile, ageGroup: e.target.value as AgeGroup })}
              className="w-full h-9 px-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {AGE_GROUPS.map(g => (
                <option key={g.id} value={g.id}>{g.label}</option>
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
              {GENDERS.map(g => (
                <option key={g.id} value={g.id}>{g.label}</option>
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
              {ACTIVITY_LEVELS.map(a => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Protocol Instructions (Collapsible) */}
      {showInstructions && (
        <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-2.5">
          <div className="flex items-start justify-between gap-2">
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
                className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] leading-relaxed"
              >
                {step}
              </li>
            ))}
          </ol>

          <p className="flex items-center gap-1.5 text-[11px] text-[var(--contrast)]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Wellness & conditioning benchmark only—not a medical spirometry diagnosis. Stop immediately if lightheaded.
            </span>
          </p>
        </div>
      )}

      {/* Stopwatch + Live Evaluation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Timer Card */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] flex flex-col items-center justify-center text-center space-y-4">
          <div className="text-xs font-medium text-[var(--ink-secondary)]">
            {isRunning
              ? mode === 'bolt'
                ? 'Hold until first calm urge to breathe'
                : 'Relax shoulders & stay calm'
              : lastSavedId
                ? 'Trial Saved to Lung Tracker'
                : mode === 'bolt'
                  ? 'Ready after normal exhale'
                  : 'Ready after comfortable inhale'}
          </div>

          <div
            className={`text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight transition-colors ${
              isRunning ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {formatTimer(elapsedSeconds)}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStart}
                className="h-11 px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-cta)] transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{elapsedSeconds > 0 ? 'Run New Test' : 'Start Test'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleStopAndSave}
                  className="h-11 px-5 rounded-xl bg-[var(--contrast)] hover:opacity-90 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-card)] transition-all active:scale-95"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop & Save</span>
                </button>
                <button
                  type="button"
                  onClick={handleDiscard}
                  className="h-11 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-xs font-medium inline-flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Lung Condition Evaluation Card */}
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] flex flex-col justify-between space-y-3">
          {activeEvaluation && activeScoreForEval !== null ? (
            <>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-[var(--accent)]" />
                    <span className="text-xs font-medium text-[var(--ink-secondary)]">
                      Calibrated Lung & CO₂ Assessment
                    </span>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-[var(--accent-ink)]">
                    ~{activeEvaluation.percentileEstimate}th percentile for profile
                  </span>
                </div>

                <div className="flex items-baseline gap-3">
                  <h4 className="text-lg sm:text-xl font-bold font-serif-display text-[var(--ink-primary)]">
                    {activeEvaluation.tierLabel}
                  </h4>
                  <span className="text-sm font-mono tabular-nums font-semibold text-[var(--accent)]">
                    {activeScoreForEval.toFixed(1)}s
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                  {activeEvaluation.summary}
                </p>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {activeEvaluation.lungInsight}
                </p>
              </div>

              <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--ink-muted)] font-mono tabular-nums">
                  Healthy target zone: {activeEvaluation.targetZoneMin}s – {activeEvaluation.targetZoneMax}s
                </span>
                <button
                  type="button"
                  onClick={() => onStartRecommendedTechnique(activeEvaluation.recommendedTechniqueId)}
                  className="px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] hover:bg-[var(--surface-active)] border border-[var(--border-strong)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Train with {activeEvaluation.recommendedTechniqueLabel}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-2">
              <Activity className="w-6 h-6 text-[var(--accent)] opacity-80" />
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Complete a {mode === 'bolt' ? 'BOLT' : 'Max Hold'} baseline test
              </p>
              <p className="text-xs text-[var(--ink-secondary)] max-w-md">
                Your result is evaluated against age, biological profile, and fitness norms to help gauge your respiratory resilience and optimal training protocol.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* KPI Strip + SVG Trend Chart */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Latest Score</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {statsSummary.latest ? `${statsSummary.latest.durationSeconds.toFixed(1)}s` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Personal Best</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--accent-ink)]">
            {statsSummary.best > 0 ? `${statsSummary.best.toFixed(1)}s` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Mean Hold</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {statsSummary.avg > 0 ? `${statsSummary.avg.toFixed(1)}s` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Last Change</div>
          <div
            className={`text-lg font-bold font-mono tabular-nums ${
              statsSummary.delta > 0
                ? 'text-[var(--accent)]'
                : statsSummary.delta < 0
                  ? 'text-[var(--contrast)]'
                  : 'text-[var(--ink-primary)]'
            }`}
          >
            {modeRecords.length >= 2
              ? `${statsSummary.delta > 0 ? '+' : ''}${statsSummary.delta.toFixed(1)}s`
              : `${modeRecords.length} trial${modeRecords.length === 1 ? '' : 's'}`}
          </div>
        </div>
      </div>

      {/* SVG Progress Graph */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              {mode === 'bolt' ? 'BOLT Progression (Last 20 Trials)' : 'Max Hold Progression (Last 20 Trials)'}
            </span>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-[var(--accent-ink)]">
            Shaded band = Target Zone ({referenceTarget.min}–{referenceTarget.max}s)
          </span>
        </div>

        {chronologicalRecords.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-xs text-[var(--ink-muted)]">
            Record at least 1 test above to plot your respiratory progress graph.
          </div>
        ) : (
          <div className="relative">
            <svg
              viewBox={`0 0 ${chartData.W} ${chartData.H}`}
              className="w-full h-44 overflow-visible"
              role="img"
              aria-label="Breath hold duration trend chart"
            >
              <defs>
                <linearGradient id="bhAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Target Zone Band */}
              <rect
                x={chartData.PAD_L}
                y={chartData.zoneTopY}
                width={chartData.innerW}
                height={Math.max(4, chartData.zoneBottomY - chartData.zoneTopY)}
                fill="var(--accent-soft)"
                rx="4"
              />

              {/* Horizontal Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                const yVal = Math.round(chartData.yMax * frac);
                const yPos = chartData.PAD_T + chartData.innerH * (1 - frac);
                return (
                  <g key={idx}>
                    <line
                      x1={chartData.PAD_L}
                      y1={yPos}
                      x2={chartData.PAD_L + chartData.innerW}
                      y2={yPos}
                      stroke="var(--border-hairline)"
                      strokeDasharray={frac === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={chartData.PAD_L - 6}
                      y={yPos + 3}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--ink-muted)"
                      className="font-mono"
                    >
                      {yVal}s
                    </text>
                  </g>
                );
              })}

              {/* Area & Line */}
              {chartData.areaPath && <path d={chartData.areaPath} fill="url(#bhAreaGrad)" />}
              {chartData.points.length > 1 && (
                <path
                  d={chartData.linePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Points */}
              {chartData.points.map((pt, idx) => {
                const isActive = hoveredPointIdx === idx;
                return (
                  <g key={pt.rec.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 6 : 4}
                      fill="var(--surface)"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredPointIdx(idx)}
                      onMouseLeave={() => setHoveredPointIdx(null)}
                    />
                    <text
                      x={pt.x}
                      y={chartData.H - 6}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--ink-muted)"
                      className="font-mono"
                    >
                      {chronologicalRecords.length <= 10 || idx === 0 || idx === chronologicalRecords.length - 1 || idx % 3 === 0
                        ? pt.rec.date.slice(5)
                        : ''}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredPointIdx !== null && chartData.points[hoveredPointIdx] && (
              <div className="mt-1 text-center text-xs font-mono tabular-nums text-[var(--accent-ink)]">
                {chartData.points[hoveredPointIdx].rec.date}:{' '}
                <strong>{chartData.points[hoveredPointIdx].rec.durationSeconds.toFixed(1)}s</strong>
                {' · '}
                {chartData.points[hoveredPointIdx].rec.ratingLabel}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Normative Reference Table + History Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Calibrated Reference Bands */}
        <div className="p-3.5 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              Calibrated Lung Reference ({lungProfile.ageGroup} · {lungProfile.gender})
            </span>
          </div>

          <div className="space-y-1.5">
            {normBands.map((band) => {
              const isCurrentTier = activeEvaluation?.tierLabel === band.tier;
              return (
                <div
                  key={band.tier}
                  className={`p-2.5 rounded-lg border transition-colors ${
                    isCurrentTier
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)]'
                      : 'bg-[var(--surface)] border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                      {isCurrentTier && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                      <span>{band.tier}</span>
                    </span>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[var(--accent-ink)]">
                      {band.rangeLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                    {band.meaning}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recorded Trials Log */}
        <div className="p-3.5 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold text-[var(--ink-primary)]">
              {mode === 'bolt' ? 'BOLT Trial Log' : 'Max Hold Trial Log'}
            </span>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
              {modeRecords.length} saved
            </span>
          </div>

          {modeRecords.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-xs text-[var(--ink-muted)] text-center">
              No {mode === 'bolt' ? 'BOLT' : 'Max Hold'} trials saved yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] max-h-72 overflow-y-auto pr-1">
              {modeRecords.map((rec) => {
                const timeStr = new Date(rec.timestamp).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div key={rec.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                        {rec.ratingLabel}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                        {rec.date} · {timeStr}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono tabular-nums font-bold text-[var(--accent-ink)]">
                        {rec.durationSeconds.toFixed(1)}s
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        aria-label={`Delete breath hold test from ${rec.date}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
