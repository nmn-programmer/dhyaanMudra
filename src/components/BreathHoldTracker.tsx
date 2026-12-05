import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Play,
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
  FeatureGuideId,
  GenderIdentity,
  LungProfile,
} from '../types/breathwork';
import { evaluateBreathHold, getNormativeBands } from '../utils/breathHoldNorms';
import { InfoTriggerButton } from './FeatureInfoModal';

interface BreathHoldTrackerProps {
  lungProfile: LungProfile;
  records: BreathHoldRecord[];
  onUpdateProfile: (profile: LungProfile) => void;
  onDeleteRecord: (id: string) => void;
  onStartRecommendedTechnique: (techniqueId: string) => void;
  onOpenTestModal: () => void;
  onOpenFeatureInfo: (id: FeatureGuideId) => void;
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
 * Pure Analytics Tracker rendered inside InsightsView (zero stopwatch clutter).
 * Displays KPIs, touch/keyboard-accessible SVG Trend Chart, Demographic Reference Table,
 * Trial History Log, and a clean "Take Breath Hold Test" trigger.
 */
export const BreathHoldTracker: React.FC<BreathHoldTrackerProps> = ({
  lungProfile,
  records,
  onUpdateProfile,
  onDeleteRecord,
  onStartRecommendedTechnique,
  onOpenTestModal,
  onOpenFeatureInfo,
}) => {
  const [mode, setMode] = useState<BreathHoldTestMode>('bolt');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);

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

  const activeEvaluation = useMemo(() => {
    if (!statsSummary.latest) return null;
    return evaluateBreathHold(mode, statsSummary.latest.durationSeconds, lungProfile);
  }, [mode, statsSummary.latest, lungProfile]);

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

  const handleModeSwitch = (nextMode: BreathHoldTestMode) => {
    setMode(nextMode);
    setSelectedPointIdx(null);
  };

  return (
    <div className="space-y-4 pt-2">
      {/* Header Row: Mode Tabs + New Test Launch Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Breath hold analytics mode"
          className="inline-flex p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] border border-[var(--border-hairline)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'bolt'}
            onClick={() => handleModeSwitch('bolt')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'bolt'
                ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            BOLT (CO₂)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'max-hold'}
            onClick={() => handleModeSwitch('max-hold')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'max-hold'
                ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            Max Hold
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <InfoTriggerButton guideId="breath-hold" onOpen={onOpenFeatureInfo} />
          <button
            type="button"
            onClick={onOpenTestModal}
            className="min-h-[34px] sm:min-h-[38px] px-3 sm:px-4 py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[var(--shadow-cta)] transition active:scale-95 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Take Breath Hold Test</span>
          </button>
        </div>
      </div>

      {/* Demographic Reference Profile */}
      <div className="p-2.5 sm:p-3.5 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-inset)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Normative Reference Profile</span>
          </span>
          <span className="text-[11px] text-[var(--ink-muted)]">
            Calibrates healthy target bands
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

      {/* Latest Calibrated Summary Banner */}
      {activeEvaluation && statsSummary.latest && (
        <div className="p-4 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--accent-ink)]">
                {activeEvaluation.tierLabel}
              </span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
              <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                ~{activeEvaluation.percentileEstimate}th percentile
              </span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {activeEvaluation.lungInsight}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartRecommendedTechnique(activeEvaluation.recommendedTechniqueId)}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] hover:bg-[var(--surface-active)] border border-[var(--border-strong)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
          >
            <Wind className="w-3.5 h-3.5" />
            <span>Train with {activeEvaluation.recommendedTechniqueLabel}</span>
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Latest Score</div>
          <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {statsSummary.latest ? `${statsSummary.latest.durationSeconds.toFixed(1)}s` : '—'}
          </div>
        </div>
        <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Personal Best</div>
          <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[var(--accent-ink)]">
            {statsSummary.best > 0 ? `${statsSummary.best.toFixed(1)}s` : '—'}
          </div>
        </div>
        <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Mean Hold</div>
          <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {statsSummary.avg > 0 ? `${statsSummary.avg.toFixed(1)}s` : '—'}
          </div>
        </div>
        <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
          <div className="text-[11px] text-[var(--ink-secondary)]">Last Change</div>
          <div
            className={`text-base sm:text-lg font-bold font-mono tabular-nums ${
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

      {/* Interactive Touch- & Keyboard-Accessible SVG Trend Chart */}
      <div className="p-3 sm:p-4 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
            <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              {mode === 'bolt' ? 'BOLT Progression (Last 20 Trials)' : 'Max Hold Progression (Last 20 Trials)'}
            </span>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-[var(--accent-ink)]">
            Target Zone ({referenceTarget.min}–{referenceTarget.max}s)
          </span>
        </div>

        {chronologicalRecords.length === 0 ? (
          <div className="h-32 flex flex-col items-center justify-center gap-2 text-center">
            <p className="text-xs text-[var(--ink-muted)]">
              No {mode === 'bolt' ? 'BOLT' : 'Max Hold'} trials saved yet.
            </p>
            <button
              type="button"
              onClick={onOpenTestModal}
              className="px-3.5 py-1.5 rounded-xl bg-[var(--surface-active)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--surface-hover)] transition"
            >
              Run Your First Test
            </button>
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

              {/* Accessible Data Points (14px transparent tap/focus target + visible dot) */}
              {chartData.points.map((pt, idx) => {
                const isActive = selectedPointIdx === idx;
                return (
                  <g key={pt.rec.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 6 : 4}
                      fill="var(--surface)"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      className="pointer-events-none transition-all"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={14}
                      fill="transparent"
                      tabIndex={0}
                      role="button"
                      aria-label={`${pt.rec.date}: ${pt.rec.durationSeconds.toFixed(1)} seconds, ${pt.rec.ratingLabel}`}
                      className="cursor-pointer focus:outline-none"
                      onClick={() => setSelectedPointIdx(prev => (prev === idx ? null : idx))}
                      onMouseEnter={() => setSelectedPointIdx(idx)}
                      onMouseLeave={() => setSelectedPointIdx(null)}
                      onFocus={() => setSelectedPointIdx(idx)}
                      onBlur={() => setSelectedPointIdx(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPointIdx(idx);
                        }
                      }}
                    />
                    <text
                      x={pt.x}
                      y={chartData.H - 6}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--ink-muted)"
                      className="font-mono pointer-events-none"
                    >
                      {chronologicalRecords.length <= 10 || idx === 0 || idx === chronologicalRecords.length - 1 || idx % 3 === 0
                        ? pt.rec.date.slice(5)
                        : ''}
                    </text>
                  </g>
                );
              })}
            </svg>

            {selectedPointIdx !== null && chartData.points[selectedPointIdx] && (
              <div className="mt-1 text-center text-xs font-mono tabular-nums text-[var(--accent-ink)]">
                {chartData.points[selectedPointIdx].rec.date}:{' '}
                <strong>{chartData.points[selectedPointIdx].rec.durationSeconds.toFixed(1)}s</strong>
                {' · '}
                {chartData.points[selectedPointIdx].rec.ratingLabel}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Normative Reference Table + History Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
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

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-mono tabular-nums font-bold text-[var(--accent-ink)]">
                        {rec.durationSeconds.toFixed(1)}s
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        aria-label={`Delete breath hold test from ${rec.date}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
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
