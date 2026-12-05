import React, { useMemo, useState } from 'react';
import {
  Flame, Clock, Activity, Calendar, TrendingUp, Timer, Sparkles,
  Award, CheckCircle2, Lock, Sun, Sunset, Moon, Zap, Crown, Shield, PlusCircle, Play, HeartPulse, ShieldCheck
} from 'lucide-react';
import {
  BreathHoldRecord,
  FeatureGuideId,
  LungProfile,
  UserStats,
} from '../types/breathwork';
import {
  calculateTodayGoalProgress,
  computeCheckInEffectiveness,
  computeEnhancedAnalytics,
  evaluateAchievements,
  getLast14DaysActivity,
} from '../utils/storage';
import { BentoSection } from './BentoSection';
import { BreathHoldTracker } from './BreathHoldTracker';
import { InfoTriggerButton } from './FeatureInfoModal';

interface InsightsViewProps {
  stats: UserStats;
  dailyGoalMinutes: number;
  graceDayEnabled: boolean;
  customTechniquesCount: number;
  lungProfile: LungProfile;
  breathHoldRecords: BreathHoldRecord[];
  onUpdateLungProfile: (profile: LungProfile) => void;
  onDeleteBreathHoldRecord: (id: string) => void;
  onStartRecommendedTechnique: (techniqueId: string) => void;
  onOpenBreathHoldTest: () => void;
  onOpenFeatureInfo: (id: FeatureGuideId) => void;
  onStartPractice: () => void;
  onOpenPatternStudio: () => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  stats,
  dailyGoalMinutes,
  graceDayEnabled,
  customTechniquesCount,
  lungProfile,
  breathHoldRecords,
  onUpdateLungProfile,
  onDeleteBreathHoldRecord,
  onStartRecommendedTechnique,
  onOpenBreathHoldTest,
  onOpenFeatureInfo,
  onStartPractice,
  onOpenPatternStudio,
}) => {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    breathHold: true,
    effectiveness: true,
    trends: true,
    milestones: true,
    history: true,
  });

  const toggle = (key: string) =>
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));

  const analytics = useMemo(() => computeEnhancedAnalytics(stats), [stats]);
  const activity14Days = useMemo(() => getLast14DaysActivity(stats.history), [stats.history]);
  const goalProgress = useMemo(
    () => calculateTodayGoalProgress(stats.history, dailyGoalMinutes),
    [stats.history, dailyGoalMinutes]
  );
  const effectivenessList = useMemo(
    () => computeCheckInEffectiveness(stats.history),
    [stats.history]
  );
  const achievements = useMemo(
    () => evaluateAchievements(stats, customTechniquesCount),
    [stats, customTechniquesCount]
  );

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - goalProgress.pct / 100);

  const formatTime = (mins: number) => {
    if (mins < 60) return `${Math.round(mins)}m`;
    const hrs = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${hrs}h ${m}m`;
  };

  const renderAchievementIcon = (iconName: string) => {
    switch (iconName) {
      case 'Flame': return <Flame className="w-4 h-4" />;
      case 'Zap': return <Zap className="w-4 h-4" />;
      case 'Crown': return <Crown className="w-4 h-4" />;
      case 'Clock': return <Clock className="w-4 h-4" />;
      case 'Award': return <Award className="w-4 h-4" />;
      case 'Shield': return <Shield className="w-4 h-4" />;
      case 'Moon': return <Moon className="w-4 h-4" />;
      case 'PlusCircle': return <PlusCircle className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-3 sm:py-6 space-y-2.5 sm:space-y-4">
      {/* Top KPI + Daily Goal Ring Bento Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <div className="rounded-xl sm:rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] p-2.5 sm:p-5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] sm:text-xs text-[var(--ink-secondary)] mb-0.5 sm:mb-1">
              <span className="truncate">Today&apos;s Goal</span>
              <InfoTriggerButton guideId="daily-goal-grace" onOpen={onOpenFeatureInfo} size="xs" />
            </div>
            <div className="text-base sm:text-2xl font-bold font-mono tabular-nums text-[var(--ink-primary)]">
              {goalProgress.todayMinutes}m <span className="text-[11px] sm:text-xs font-normal text-[var(--ink-muted)]">/ {goalProgress.goalMinutes}m</span>
            </div>
            <div className="text-[10.5px] sm:text-[11px] text-[var(--accent-ink)] mt-0.5">
              {goalProgress.goalMet ? 'Daily goal met' : `${goalProgress.pct}% of target`}
            </div>
          </div>

          <svg viewBox="0 0 56 56" className="w-10 h-10 sm:w-14 sm:h-14 shrink-0 -rotate-90" aria-hidden="true">
            <circle
              cx="28"
              cy="28"
              r={ringRadius}
              fill="none"
              stroke="var(--surface-subtle)"
              strokeWidth="5"
            />
            <circle
              cx="28"
              cy="28"
              r={ringRadius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringDashOffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
        </div>

        <div className="rounded-xl sm:rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] p-2.5 sm:p-5">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-[var(--ink-secondary)] mb-0.5 sm:mb-1">
            <span className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--contrast)] shrink-0" />
              <span className="truncate">Day Streak</span>
            </span>
            <InfoTriggerButton guideId="daily-goal-grace" onOpen={onOpenFeatureInfo} size="xs" />
          </div>
          <div className="text-lg sm:text-3xl font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {stats.currentStreak}
          </div>
          <div className="text-[10.5px] sm:text-[11px] text-[var(--ink-muted)] flex items-center gap-1 mt-0.5">
            <ShieldCheck className="w-3 h-3 text-[var(--teal)] shrink-0" />
            <span className="truncate">
              {graceDayEnabled
                ? stats.graceDaysUsedDates && stats.graceDaysUsedDates.length > 0
                  ? `Grace saved ${stats.graceDaysUsedDates[0]}`
                  : '1/wk Grace active'
                : 'Strict streak mode'}
            </span>
          </div>
        </div>

        <div className="rounded-xl sm:rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] p-2.5 sm:p-5">
          <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-[var(--ink-secondary)] mb-0.5 sm:mb-1">
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate">Mindful Time</span>
          </div>
          <div className="text-lg sm:text-3xl font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {formatTime(stats.totalMinutes)}
          </div>
        </div>

        <div className="rounded-xl sm:rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] p-2.5 sm:p-5">
          <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-[var(--ink-secondary)] mb-0.5 sm:mb-1">
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--teal)] shrink-0" />
            <span className="truncate">Sessions</span>
          </div>
          <div className="text-lg sm:text-3xl font-bold font-mono tabular-nums text-[var(--ink-primary)]">
            {stats.totalSessions}
          </div>
        </div>
      </div>

      {/* Collapsible Bento: Respiratory Capacity & Lung Health Tracker */}
      <BentoSection
        id="insights-breath-hold"
        title="Breath Hold & Lung Health Tracker"
        subtitle="BOLT CO₂ tolerance, Max Hold progression & demographic norms"
        countLabel={`${breathHoldRecords.length} test${breathHoldRecords.length === 1 ? '' : 's'}`}
        icon={<HeartPulse className="w-4 h-4" />}
        isOpen={openSections.breathHold}
        onToggle={() => toggle('breathHold')}
        rightSlot={<InfoTriggerButton guideId="breath-hold" onOpen={onOpenFeatureInfo} size="xs" />}
      >
        <BreathHoldTracker
          lungProfile={lungProfile}
          records={breathHoldRecords}
          onUpdateProfile={onUpdateLungProfile}
          onDeleteRecord={onDeleteBreathHoldRecord}
          onStartRecommendedTechnique={onStartRecommendedTechnique}
          onOpenTestModal={onOpenBreathHoldTest}
          onOpenFeatureInfo={onOpenFeatureInfo}
        />
      </BentoSection>

      {/* Collapsible Bento: What Works Best for You (Post-Session State Analytics) */}
      <BentoSection
        id="insights-effectiveness"
        title="What Works Best for You"
        subtitle="Techniques ranked by your post-session calm, focus, and energy ratings"
        countLabel={`${effectivenessList.length} tracked`}
        icon={<Sparkles className="w-4 h-4" />}
        isOpen={openSections.effectiveness}
        onToggle={() => toggle('effectiveness')}
        rightSlot={<InfoTriggerButton guideId="pre-post-checkin" onOpen={onOpenFeatureInfo} size="xs" />}
      >
        <div className="pt-2">
          {effectivenessList.length === 0 ? (
            <div className="p-4 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] leading-relaxed">
              Rate how you feel with 1–5 stars (or Same / Worse) at the end of a practice session to discover which breathwork patterns shift your nervous system state the most.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {effectivenessList.slice(0, 6).map(item => (
                <div
                  key={item.techniqueName}
                  className="p-3.5 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] truncate">
                      {item.techniqueName}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-bold text-[var(--accent-ink)] shrink-0">
                      {item.avgPostScore} ★
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] font-mono tabular-nums">
                    <span className="capitalize">Top shift: {item.topDimension}</span>
                    <span>
                      {item.avgDelta !== 0
                        ? `${item.avgDelta > 0 ? `+${item.avgDelta}` : item.avgDelta} avg delta`
                        : `${item.ratedSessions} check-in${item.ratedSessions === 1 ? '' : 's'}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </BentoSection>

      {/* Collapsible Bento: Trends & Circadian Rhythm */}
      <BentoSection
        id="insights-trends"
        title="30-Day Rhythm & Trends"
        subtitle={`${analytics.monthlyMinutes}m practiced in the last 30 days`}
        icon={<Calendar className="w-4 h-4" />}
        isOpen={openSections.trends}
        onToggle={() => toggle('trends')}
      >
        <div className="space-y-4 pt-2">
          {/* 30-day Bar Chart */}
          <div>
            <div className="h-28 flex items-end gap-1 pt-4 pb-2 px-1 border-b border-[var(--border-hairline)]">
              {analytics.rolling30Days.map((d, i) => {
                const maxVal = Math.max(1, ...analytics.rolling30Days.map(x => x.minutes));
                const heightPct = Math.max(10, (d.minutes / maxVal) * 100);
                const isToday = i === analytics.rolling30Days.length - 1;
                return (
                  <div
                    key={d.date}
                    className="flex-1 flex flex-col items-center group relative h-full justify-end"
                  >
                    <div className="absolute -top-8 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-[var(--surface)] border border-[var(--border-hairline)] text-[11px] font-mono tabular-nums py-1 px-2 rounded-lg whitespace-nowrap shadow-[var(--shadow-card)] z-20 text-[var(--ink-primary)]">
                      {d.shortDate}: {d.minutes}m
                    </div>
                    <div
                      style={{ height: d.sessions > 0 ? `${heightPct}%` : '4px' }}
                      className={`w-full rounded-t transition-colors ${
                        d.sessions > 0
                          ? isToday
                            ? 'bg-[var(--accent)]'
                            : 'bg-[var(--accent)]/65'
                          : 'bg-[var(--surface-subtle)]'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[11px] font-mono tabular-nums text-[var(--ink-muted)] mt-1.5 px-1">
              <span>30d ago</span>
              <span>15d ago</span>
              <span className="text-[var(--accent-ink)] font-medium">Today</span>
            </div>
          </div>

          {/* Secondary Metric Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
              <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] mb-0.5">
                <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Completion Rate</span>
              </div>
              <div className="text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)]">
                {analytics.completionRate}%
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
              <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] mb-0.5">
                <Timer className="w-3.5 h-3.5 text-[var(--contrast)]" />
                <span>Breath Retention</span>
              </div>
              <div className="text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)]">
                {formatTime(analytics.totalHoldMinutes)}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
              <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] mb-0.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--teal)]" />
                <span>Favorite Flow</span>
              </div>
              <div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                {stats.totalSessions > 0 ? analytics.topTechnique.name : 'None yet'}
              </div>
            </div>
          </div>

          {/* Circadian & 14-day Consistency */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)]">
              <div className="text-xs font-medium text-[var(--ink-secondary)] mb-2.5">
                Circadian Practice Balance
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Morning', icon: <Sun className="w-3.5 h-3.5 text-[var(--contrast)]" />, data: analytics.circadian.morning },
                  { label: 'Afternoon', icon: <Sun className="w-3.5 h-3.5 text-[var(--teal)]" />, data: analytics.circadian.afternoon },
                  { label: 'Evening', icon: <Sunset className="w-3.5 h-3.5 text-[var(--accent)]" />, data: analytics.circadian.evening },
                  { label: 'Night', icon: <Moon className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />, data: analytics.circadian.night },
                ].map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-[var(--ink-secondary)]">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        style={{ width: `${item.data.pct}%` }}
                        className="h-full bg-[var(--accent)] rounded-full"
                      />
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                      {item.data.pct}% · {item.data.count}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)]">
              <div className="text-xs font-medium text-[var(--ink-secondary)] mb-2.5">
                Last 14 Days
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {activity14Days.map((item, idx) => (
                  <div
                    key={idx}
                    title={`${item.date}: ${item.count} sessions (${item.minutes}m)`}
                    className={`h-8 rounded-lg border flex flex-col items-center justify-center text-[11px] font-mono tabular-nums transition-transform hover:scale-105 ${
                      item.count >= 2
                        ? 'bg-[var(--accent)] border-transparent text-white font-bold'
                        : item.count === 1
                          ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold'
                          : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-muted)]'
                    }`}
                  >
                    {item.count > 0 ? item.count : item.dayLabel}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </BentoSection>

      {/* Collapsible Bento: Milestones */}
      <BentoSection
        id="insights-milestones"
        title="Practice Milestones"
        subtitle={`${unlockedCount} of ${achievements.length} unlocked`}
        countLabel={`${Math.round((unlockedCount / Math.max(1, achievements.length)) * 100)}%`}
        icon={<Award className="w-4 h-4" />}
        isOpen={openSections.milestones}
        onToggle={() => toggle('milestones')}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
          {achievements.map(ach => {
            const pct = Math.min(100, Math.round((ach.currentValue / Math.max(1, ach.targetValue)) * 100));
            return (
              <div
                key={ach.id}
                className={`p-3 rounded-xl border transition-colors ${
                  ach.unlocked
                    ? 'bg-[var(--surface-active)] border-[var(--border-strong)]'
                    : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] opacity-80'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      ach.unlocked
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {ach.unlocked ? renderAchievementIcon(ach.icon) : <Lock className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] truncate">
                        {ach.title}
                      </h4>
                      {ach.unlocked && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[var(--accent-ink)]">
                      {ach.subtitle}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      {ach.description}
                    </p>
                    {!ach.unlocked && (
                      <div className="mt-2">
                        <div className="flex justify-between text-[10px] font-mono tabular-nums text-[var(--ink-muted)] mb-1">
                          <span>{ach.currentValue} / {ach.targetValue} {ach.unit}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full bg-[var(--accent)] rounded-full"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </BentoSection>

      {/* Collapsible Bento: Session History */}
      <BentoSection
        id="insights-history"
        title="Session History"
        subtitle="Your recent completed breathwork sessions"
        countLabel={`${stats.history?.length || 0}`}
        icon={<Clock className="w-4 h-4" />}
        isOpen={openSections.history}
        onToggle={() => toggle('history')}
      >
        <div className="pt-2">
          {!stats.history || stats.history.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] space-y-3">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                No completed sessions yet
              </p>
              <p className="text-xs text-[var(--ink-secondary)] max-w-sm mx-auto">
                Complete a breathing cycle on the Practice Stage to start tracking streaks, retention time, and milestones.
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onStartPractice}
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start First Session</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenPatternStudio}
                  className="px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-[var(--ink-primary)] text-xs font-medium transition"
                >
                  Design Custom Rhythm
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {stats.history.slice(0, 25).map((record, i) => {
                const d = new Date(record.completedAt || record.timestamp || record.date);
                const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                const timeStr = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                const mins = Math.floor(record.durationSeconds / 60);
                const secs = record.durationSeconds % 60;

                return (
                  <div key={record.id || i} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[var(--surface-subtle)] text-[var(--accent-ink)] flex items-center justify-center font-mono tabular-nums text-xs font-bold shrink-0">
                        {record.completedCycles ?? record.cyclesCompleted ?? 0}c
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--ink-primary)] truncate">
                          {record.techniqueName}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                          {dateStr} · {timeStr}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs sm:text-sm font-mono tabular-nums font-semibold text-[var(--accent-ink)]">
                        {mins}m {secs}s
                      </div>
                      {record.checkIn ? (
                        <div className="text-[11px] font-mono tabular-nums text-[var(--teal)] capitalize">
                          {record.checkIn.feelingStatus === 'worse'
                            ? `Worse · ${record.checkIn.dimension}`
                            : record.checkIn.feelingStatus === 'same'
                              ? `Same · ${record.checkIn.dimension}`
                              : `${record.checkIn.scoreAfter}★ ${record.checkIn.dimension}`}
                          {typeof record.checkIn.delta === 'number'
                            ? ` (${record.checkIn.delta > 0 ? `+${record.checkIn.delta}` : record.checkIn.delta})`
                            : ''}
                        </div>
                      ) : (record.holdSeconds ?? 0) > 0 ? (
                        <div className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                          {record.holdSeconds}s hold
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </BentoSection>
    </div>
  );
};
