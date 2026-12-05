import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Info,
  ListMusic,
  Maximize2,
  Minimize2,
  PanelLeftOpen,
  PanelRightOpen,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Timer,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppSettings,
  BreathPhaseStep,
  BreathPhaseType,
  BreathworkPlaylist,
  CheckInDimension,
  Technique,
} from '../types/breathwork';
import { BreathVisualizer } from './BreathVisualizer';

interface PracticeStageProps {
  fullscreenMode: boolean;
  currentTechnique: Technique;
  effectiveSteps?: BreathPhaseStep[];
  currentRampSeconds?: number;
  sessionTargetCycles: number;
  activePlaylist?: BreathworkPlaylist | null;
  playlistStageIndex?: number;
  isRunning: boolean;
  currentStepIndex: number;
  currentPhase: BreathPhaseType;
  phaseProgress: number;
  liveProgressRef: React.MutableRefObject<number>;
  remainingPhaseSeconds: number;
  completedCycles: number;
  isCompleted: boolean;
  isZenDimmed: boolean;
  isMuted: boolean;
  isLeftPanelOpen: boolean;
  isRightPanelOpen: boolean;
  settings: AppSettings;
  preCheckIn?: { dimension: CheckInDimension; scoreBefore: number } | null;
  onSetPreCheckIn?: (checkIn: { dimension: CheckInDimension; scoreBefore: number } | null) => void;
  postCheckInSubmitted?: boolean;
  onSubmitPostCheckIn?: (dimension: CheckInDimension, scoreAfter: number) => void;
  onUserInteraction: () => void;
  onOpenLeftPanel: () => void;
  onOpenRightPanel: () => void;
  onOpenInfoModal: (tech: Technique) => void;
  onOpenCycleConfig: () => void;
  onOpenPlaylists?: () => void;
  onToggleAutoRamp?: () => void;
  onCyclePrepDuration: () => void;
  onSkipPrep: () => void;
  onStartSession: () => void;
  onPauseSession: () => void;
  onResetSession: () => void;
  onEnterFullscreen: () => void;
  onExitFullscreen: () => void;
  onToggleMute: () => void;
}

const CHECKIN_DIMENSIONS: { id: CheckInDimension; label: string }[] = [
  { id: 'calm', label: 'Calm' },
  { id: 'focus', label: 'Focus' },
  { id: 'energized', label: 'Energized' },
];

/**
 * Center Practice Stage (shared between split-pane workspace and dedicated fullscreen mode).
 * Supports Progressive Pace Ladder ("Auto-Ramp"), multi-stage Playlists, accessible
 * phase-transition aria-live announcements, and optional 1-tap pre/post state check-ins.
 */
export const PracticeStage: React.FC<PracticeStageProps> = ({
  fullscreenMode,
  currentTechnique,
  effectiveSteps,
  currentRampSeconds = 0,
  sessionTargetCycles,
  activePlaylist,
  playlistStageIndex = 0,
  isRunning,
  currentStepIndex,
  currentPhase,
  phaseProgress,
  liveProgressRef,
  remainingPhaseSeconds,
  completedCycles,
  isCompleted,
  isZenDimmed,
  isMuted,
  isLeftPanelOpen,
  isRightPanelOpen,
  settings,
  preCheckIn,
  onSetPreCheckIn,
  postCheckInSubmitted = false,
  onSubmitPostCheckIn,
  onUserInteraction,
  onOpenLeftPanel,
  onOpenRightPanel,
  onOpenInfoModal,
  onOpenCycleConfig,
  onOpenPlaylists,
  onToggleAutoRamp,
  onCyclePrepDuration,
  onSkipPrep,
  onStartSession,
  onPauseSession,
  onResetSession,
  onEnterFullscreen,
  onExitFullscreen,
  onToggleMute,
}) => {
  const stepsToUse =
    effectiveSteps && effectiveSteps.length > 0 ? effectiveSteps : currentTechnique.steps;

  const [postDimension, setPostDimension] = useState<CheckInDimension>(
    preCheckIn?.dimension || 'calm'
  );
  const [postScore, setPostScore] = useState<number | null>(null);

  useEffect(() => {
    if (preCheckIn?.dimension) {
      setPostDimension(preCheckIn.dimension);
    }
  }, [preCheckIn?.dimension]);

  useEffect(() => {
    if (!isCompleted) {
      setPostScore(null);
    }
  }, [isCompleted]);

  let phaseLabel = 'Ready to begin';
  let phaseSubLabel: string | undefined = currentTechnique.subtitle;

  if (currentPhase === 'prep') {
    phaseLabel = 'Settle In';
    phaseSubLabel = 'Soft posture · Relax your shoulders';
  } else if (currentPhase === 'complete') {
    phaseLabel = 'Practice Complete';
    phaseSubLabel = 'Notice the peaceful stillness in your body';
  } else if (isRunning || remainingPhaseSeconds > 0) {
    const currentStep = stepsToUse[currentStepIndex];
    if (currentStep) {
      phaseLabel = currentStep.label;
      phaseSubLabel = currentStep.subLabel;
    }
  }

  // Throttled screen-reader announcement strictly on phase or stage transitions
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  useEffect(() => {
    if (!isRunning && currentPhase !== 'complete') return;
    if (currentPhase === 'complete') {
      setLiveAnnouncement(`Practice complete. ${currentTechnique.name}.`);
      return;
    }
    const step = stepsToUse[currentStepIndex];
    if (currentPhase === 'prep') {
      setLiveAnnouncement(`Settle in, ${settings.prepDuration} seconds`);
    } else if (step) {
      setLiveAnnouncement(`${step.label}, ${step.duration} seconds`);
    }
    // Intentionally excludes per-second countdowns to avoid screen-reader spam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPhase, currentStepIndex, isRunning, playlistStageIndex, currentTechnique.id]);

  const totalCycleSeconds = Number(
    stepsToUse.reduce((acc, s) => acc + s.duration, 0).toFixed(1)
  );
  const activeDim = preCheckIn?.dimension || 'calm';
  const postDelta =
    postScore !== null && preCheckIn?.scoreBefore !== undefined
      ? postScore - preCheckIn.scoreBefore
      : null;

  return (
    <div
      onClick={onUserInteraction}
      onMouseMove={onUserInteraction}
      onTouchStart={onUserInteraction}
      className="relative flex-1 flex flex-col justify-between h-full w-full min-h-0 overflow-hidden"
    >
      {/* Screen-reader live phase announcer (throttled to transitions only) */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Progressive Darkening Backdrop Veil during idle Zen meditation */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-10 bg-[var(--zen-veil)] transition-opacity duration-1000 ease-out ${
          isZenDimmed ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Stage Top Bar */}
      {fullscreenMode ? (
        <div
          className={`relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe flex items-center justify-between gap-3 transition-opacity duration-700 shrink-0 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--ink-primary)] truncate">
              {activePlaylist
                ? `${activePlaylist.name} · Stage ${playlistStageIndex + 1}/${activePlaylist.stages.length}`
                : currentTechnique.name}
            </span>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] hidden sm:inline">
              {totalCycleSeconds}s cycle{currentRampSeconds > 0 ? ` · +${currentRampSeconds}s ramp` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={isMuted ? 'Unmute audio guidance' : 'Mute audio guidance'}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--surface)]/85 border border-[var(--border-hairline)] shadow-[var(--shadow-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 text-xs font-medium transition"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4 text-[var(--accent)]" />
              )}
              <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Audio On'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExitFullscreen();
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[var(--surface)]/85 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] shadow-[var(--shadow-card)] text-[var(--ink-primary)] flex items-center gap-1.5 text-xs font-semibold transition"
            >
              <Minimize2 className="w-4 h-4 text-[var(--accent)]" />
              <span>Exit Full Screen</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`relative z-20 w-full max-w-2xl mx-auto px-4 pt-3 sm:pt-4 flex flex-col items-center gap-1.5 transition-opacity duration-700 shrink-0 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="w-full flex items-center justify-between gap-2">
            {/* Left split-pane reopen toggle */}
            <div className="hidden lg:flex items-center">
              {!isLeftPanelOpen && (
                <button
                  type="button"
                  onClick={onOpenLeftPanel}
                  title="Open Explore pane ([)"
                  className="min-h-[34px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] shadow-[var(--shadow-card)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 transition"
                >
                  <PanelLeftOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Explore</span>
                </button>
              )}
            </div>

            {/* Unified Single-Row Active Routine Header Bar */}
            <div className="mx-auto flex items-center gap-1 sm:gap-1.5 px-2 py-1 rounded-2xl bg-[var(--surface)]/85 border border-[var(--border-hairline)] shadow-[var(--shadow-card)] backdrop-blur-md max-w-full overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => onOpenInfoModal(currentTechnique)}
                className="min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[var(--surface-hover)] flex items-center gap-2 text-left transition min-w-0"
                title="View routine guidance, timing, and science"
              >
                <span className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap truncate max-w-[140px] sm:max-w-[200px]">
                  {currentTechnique.name}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
                  {totalCycleSeconds}s
                </span>
                <Info className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              </button>

              <span className="w-px h-4 bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />

              <button
                type="button"
                onClick={onOpenCycleConfig}
                className="min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[var(--surface-hover)] flex items-center gap-1.5 text-xs font-mono tabular-nums text-[var(--accent-ink)] whitespace-nowrap transition shrink-0"
                title="Configure target cycles"
              >
                <Repeat className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{sessionTargetCycles > 0 ? `${sessionTargetCycles}c` : 'Open'}</span>
              </button>

              <button
                type="button"
                onClick={onCyclePrepDuration}
                className="min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[var(--surface-hover)] flex items-center gap-1.5 text-xs font-mono tabular-nums text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap transition shrink-0"
                title={`Prep Countdown: ${settings.prepDuration}s (click to cycle)`}
              >
                <Timer className="w-3.5 h-3.5 text-[var(--teal)]" />
                <span>{settings.prepDuration}s</span>
              </button>

              {onToggleAutoRamp && (
                <button
                  type="button"
                  onClick={onToggleAutoRamp}
                  title="Auto-Ramp Pace Ladder: gently lengthens exhales & holds by +0.5s every 2 cycles"
                  aria-pressed={settings.autoRampEnabled}
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl flex items-center gap-1 text-xs font-mono tabular-nums whitespace-nowrap transition shrink-0 ${
                    settings.autoRampEnabled
                      ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>
                    {settings.autoRampEnabled
                      ? currentRampSeconds > 0
                        ? `Ramp +${currentRampSeconds}s`
                        : 'Ramp On'
                      : 'Ramp'}
                  </span>
                </button>
              )}

              {onOpenPlaylists && (
                <button
                  type="button"
                  onClick={onOpenPlaylists}
                  title="Multi-Stage Breathwork Stacks & Flow Builder"
                  className="min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[var(--surface-hover)] flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap transition shrink-0"
                >
                  <ListMusic className="w-3.5 h-3.5 text-[var(--teal)]" />
                  <span className="hidden sm:inline">Stacks</span>
                </button>
              )}
            </div>

            {/* Right split-pane reopen toggle */}
            <div className="hidden lg:flex items-center">
              {!isRightPanelOpen && (
                <button
                  type="button"
                  onClick={onOpenRightPanel}
                  title="Open Controls pane (])"
                  className="min-h-[34px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] shadow-[var(--shadow-card)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 transition"
                >
                  <span>Controls</span>
                  <PanelRightOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
                </button>
              )}
            </div>
          </div>

          {/* Active Multi-Stage Stack Indicator */}
          {activePlaylist && (
            <div className="flex items-center gap-2 text-xs text-[var(--accent-ink)] font-medium">
              <ListMusic className="w-3.5 h-3.5 text-[var(--teal)] shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-xs">{activePlaylist.name}</span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
              <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
                Stage {playlistStageIndex + 1} of {activePlaylist.stages.length}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Center Visualizer Stage */}
      <section className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 w-full max-w-2xl mx-auto min-h-0">
        <BreathVisualizer
          phase={currentPhase}
          phaseProgress={phaseProgress}
          liveProgressRef={liveProgressRef}
          remainingPhaseSeconds={remainingPhaseSeconds}
          phaseLabel={phaseLabel}
          phaseSubLabel={phaseSubLabel}
          cycleCount={completedCycles + 1}
          totalCycles={sessionTargetCycles}
          isRunning={isRunning}
          visualizerMode={settings.visualizerMode}
          target={currentTechnique.target}
          themeMode={settings.themeMode}
          isFullscreen={fullscreenMode}
          onOpenCycleConfig={onOpenCycleConfig}
          onSkipPrep={onSkipPrep}
        />

        {isCompleted && (
          <div className="mt-2 p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] text-center w-full max-w-sm shadow-[var(--shadow-elevated)] animate-fade-scale z-30 space-y-3">
            <div>
              <div className="w-9 h-9 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-1.5">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-serif-display font-semibold text-[var(--ink-primary)]">
                Practice Complete
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5 tabular-nums">
                Completed {completedCycles} {completedCycles === 1 ? 'cycle' : 'cycles'} of{' '}
                {activePlaylist ? activePlaylist.name : currentTechnique.name}.
              </p>
            </div>

            {/* 1-Tap Post-Session State Check-In */}
            {onSubmitPostCheckIn && (
              <div className="p-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] text-left space-y-2">
                {postCheckInSubmitted ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--accent-ink)] font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>
                        Check-in saved ({postScore}/5 {postDimension})
                      </span>
                    </span>
                    {postDelta !== null && (
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          postDelta >= 0 ? 'text-[var(--accent)]' : 'text-[var(--contrast)]'
                        }`}
                      >
                        {postDelta >= 0 ? `+${postDelta}` : postDelta} shift
                      </span>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--ink-primary)]">
                        How do you feel now?
                      </span>
                      <div className="flex items-center gap-1">
                        {CHECKIN_DIMENSIONS.map(d => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setPostDimension(d.id)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition ${
                              postDimension === d.id
                                ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] font-semibold'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map(score => (
                        <button
                          key={score}
                          type="button"
                          onClick={() => {
                            setPostScore(score);
                            onSubmitPostCheckIn(postDimension, score);
                          }}
                          aria-label={`Rate ${postDimension} ${score} out of 5`}
                          className="min-h-[34px] rounded-lg bg-[var(--surface)] hover:bg-[var(--accent)] hover:text-white border border-[var(--border-hairline)] font-mono tabular-nums text-xs font-semibold text-[var(--ink-primary)] transition"
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onResetSession}
                className="flex-1 min-h-[38px] py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] text-xs sm:text-sm font-medium transition"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onStartSession}
                className="flex-1 min-h-[38px] py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold transition shadow-[var(--shadow-cta)]"
              >
                Repeat
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Primary Transport Bar */}
      <footer
        className={`relative z-20 w-full max-w-xl mx-auto px-4 pb-safe flex flex-col items-center gap-2 transition-opacity duration-700 shrink-0 ${
          isZenDimmed ? 'opacity-20 hover:opacity-100' : 'opacity-100'
        }`}
      >
        {/* Optional Pre-Session Baseline Rating before first start */}
        {!isRunning && !isCompleted && completedCycles === 0 && onSetPreCheckIn && (
          <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-2xl bg-[var(--surface)]/75 border border-[var(--border-hairline)] text-xs">
            <span className="text-[11px] text-[var(--ink-secondary)]">Before:</span>
            <div className="flex items-center gap-1">
              {CHECKIN_DIMENSIONS.map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() =>
                    onSetPreCheckIn({
                      dimension: d.id,
                      scoreBefore: preCheckIn?.scoreBefore ?? 3,
                    })
                  }
                  className={`px-2 py-0.5 rounded-lg text-[11px] transition ${
                    activeDim === d.id
                      ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(score => {
                const selected = preCheckIn?.scoreBefore === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() =>
                      onSetPreCheckIn(
                        selected ? null : { dimension: activeDim, scoreBefore: score }
                      )
                    }
                    aria-label={`Set pre-session ${activeDim} level ${score} out of 5`}
                    className={`w-6 h-6 rounded-lg font-mono tabular-nums text-[11px] font-semibold border transition ${
                      selected
                        ? 'bg-[var(--accent)] border-transparent text-white'
                        : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-3.5 sm:gap-5 py-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onResetSession();
            }}
            aria-label="Reset session"
            title="Reset session (R)"
            className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isRunning) {
                onPauseSession();
              } else {
                onStartSession();
              }
            }}
            aria-label={isRunning ? 'Pause practice' : 'Start practice'}
            title={isRunning ? 'Pause (Space)' : 'Begin Practice (Space)'}
            className={`w-18 h-18 sm:w-20 sm:h-20 rounded-full flex items-center justify-center active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)] ${
              isRunning
                ? 'bg-[var(--surface)] border-2 border-[var(--border-strong)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-[var(--shadow-cta)]'
            }`}
          >
            {isRunning ? (
              <Pause className="w-7 h-7 sm:w-8 sm:h-8 fill-current" />
            ) : (
              <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
            )}
          </button>

          {fullscreenMode ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenInfoModal(currentTechnique);
              }}
              aria-label="Routine details"
              title="Guidance, Timing & Cycle Configuration"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)]"
            >
              <Info className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEnterFullscreen();
              }}
              aria-label="Enter full-screen practice mode"
              title="Full-Screen Practice (F)"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="text-center text-[11px] font-mono text-[var(--ink-muted)] tracking-wide">
          <span className="hidden lg:inline">
            [Space] {isRunning ? 'Pause' : 'Start'} · [R] Reset · [F] Full Screen · [ [ / ] ] Panels · [← →] Switch
          </span>
          <span className="lg:hidden">
            {isRunning
              ? isZenDimmed
                ? 'Tap stage to wake controls'
                : 'Zen dimming active after 4s'
              : 'Tap Start or switch view above'}
          </span>
        </div>
      </footer>
    </div>
  );
};
