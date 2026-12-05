import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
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
  CheckInFeelingStatus,
  FeatureGuideId,
  Technique,
} from '../types/breathwork';
import { BreathVisualizer } from './BreathVisualizer';
import { InfoTriggerButton } from './FeatureInfoModal';
import { StarRating } from './StarRating';
import { SessionConfetti } from './SessionConfetti';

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
  preCheckIn?: {
    dimension: CheckInDimension;
    scoreBefore: number;
    baselineStatus?: 'worse' | 'same';
  } | null;
  onSetPreCheckIn?: (
    checkIn: {
      dimension: CheckInDimension;
      scoreBefore: number;
      baselineStatus?: 'worse' | 'same';
    } | null
  ) => void;
  postCheckInSubmitted?: boolean;
  onSubmitPostCheckIn?: (
    dimension: CheckInDimension,
    scoreAfter: number,
    feelingStatus?: CheckInFeelingStatus
  ) => void;
  onUserInteraction: () => void;
  onOpenLeftPanel: () => void;
  onOpenRightPanel: () => void;
  onOpenInfoModal: (tech: Technique) => void;
  onOpenFeatureInfo: (id: FeatureGuideId) => void;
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
 * Uses a Two-Tier Adaptive Stage Anchor so the active routine name is never clipped or truncated,
 * paired with a collapsible Pre-Session Check-In drawer for vertical landscape breathing room.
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
  onOpenFeatureInfo,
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

  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [postDimension, setPostDimension] = useState<CheckInDimension>(
    preCheckIn?.dimension || 'calm'
  );
  const [postScore, setPostScore] = useState<number | null>(null);
  const [postFeelingStatus, setPostFeelingStatus] = useState<CheckInFeelingStatus | null>(null);

  useEffect(() => {
    if (preCheckIn?.dimension) {
      setPostDimension(preCheckIn.dimension);
    }
  }, [preCheckIn?.dimension]);

  useEffect(() => {
    if (!isCompleted) {
      setPostScore(null);
      setPostFeelingStatus(null);
    }
  }, [isCompleted]);

  // Collapse pre-check-in drawer once playback starts
  useEffect(() => {
    if (isRunning) {
      setIsCheckInOpen(false);
    }
  }, [isRunning]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPhase, currentStepIndex, isRunning, playlistStageIndex, currentTechnique.id]);

  const totalCycleSeconds = Number(
    stepsToUse.reduce((acc, s) => acc + s.duration, 0).toFixed(1)
  );
  const activeDim = preCheckIn?.dimension || 'calm';
  const postDelta =
    postFeelingStatus === 'same'
      ? 0
      : postFeelingStatus === 'worse'
        ? preCheckIn?.scoreBefore !== undefined
          ? Math.min(-1, (postScore ?? 1) - preCheckIn.scoreBefore)
          : -1
        : postScore !== null && preCheckIn?.scoreBefore !== undefined
          ? postScore - preCheckIn.scoreBefore
          : null;

  const preCheckInSummary = preCheckIn
    ? preCheckIn.baselineStatus === 'worse'
      ? `Before: ${CHECKIN_DIMENSIONS.find(d => d.id === preCheckIn.dimension)?.label || 'Calm'} · Worse · Edit`
      : preCheckIn.baselineStatus === 'same'
        ? `Before: ${CHECKIN_DIMENSIONS.find(d => d.id === preCheckIn.dimension)?.label || 'Calm'} · Same · Edit`
        : `Before: ${CHECKIN_DIMENSIONS.find(d => d.id === preCheckIn.dimension)?.label || 'Calm'} ${preCheckIn.scoreBefore}★ · Edit`
    : 'Check in before practice';

  return (
    <div
      onClick={onUserInteraction}
      onMouseMove={onUserInteraction}
      onTouchStart={onUserInteraction}
      className="relative flex-1 flex flex-col justify-between h-full w-full min-h-0 overflow-hidden"
    >
      {/* Celebratory Confetti Overlay upon Session Completion */}
      <SessionConfetti active={isCompleted} themeMode={settings.themeMode} />

      {/* Screen-reader live phase announcer */}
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

      {/* Stage Top Anchor */}
      {fullscreenMode ? (
        <div
          className={`relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe flex items-center justify-between gap-3 transition-opacity duration-700 shrink-0 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="font-serif-display text-base sm:text-xl font-semibold text-[var(--ink-primary)] leading-snug"
              style={{ textWrap: 'balance' }}
            >
              {activePlaylist
                ? `${activePlaylist.name} · Stage ${playlistStageIndex + 1}/${activePlaylist.stages.length}`
                : currentTechnique.name}
            </span>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] hidden sm:inline whitespace-nowrap">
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
          className={`relative z-20 w-full max-w-2xl mx-auto px-2.5 sm:px-4 pt-1.5 sm:pt-3.5 [@media(max-height:500px)]:pt-1 flex flex-col items-center gap-1 sm:gap-1.5 [@media(max-height:500px)]:gap-1 transition-opacity duration-700 shrink-0 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Tier 1: Full Unclipped Active Routine Anchor + lg+ Split-Pane Reopen Buttons */}
          <div className="w-full flex items-center justify-between gap-2">
            <div className="hidden lg:flex items-center min-w-[36px]">
              {!isLeftPanelOpen && (
                <button
                  type="button"
                  onClick={onOpenLeftPanel}
                  title="Open Explore pane ([)"
                  aria-label="Open Explore pane"
                  className="min-h-[34px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] shadow-[var(--shadow-card)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 transition"
                >
                  <PanelLeftOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Explore</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenInfoModal(currentTechnique)}
              title="View routine guidance, timing, and clinical science"
              className="mx-auto min-h-[32px] sm:min-h-[36px] [@media(max-height:500px)]:min-h-[28px] px-2.5 sm:px-4 py-1 sm:py-1.5 [@media(max-height:500px)]:py-0.5 rounded-xl sm:rounded-2xl bg-[var(--surface)]/88 hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] shadow-[var(--shadow-card)] backdrop-blur-md flex items-center justify-center gap-1.5 sm:gap-2 transition max-w-full"
            >
              <span
                className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] text-center leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {currentTechnique.name}
              </span>
              <span aria-hidden="true" className="text-[var(--ink-muted)] text-[11px] sm:text-xs">·</span>
              <span className="text-[10.5px] sm:text-[11px] font-mono tabular-nums text-[var(--ink-muted)] whitespace-nowrap shrink-0">
                {totalCycleSeconds}s
              </span>
              <Info className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--accent)] shrink-0" />
            </button>

            <div className="hidden lg:flex items-center justify-end min-w-[36px]">
              {!isRightPanelOpen && (
                <button
                  type="button"
                  onClick={onOpenRightPanel}
                  title="Open Controls pane (])"
                  aria-label="Open Controls pane"
                  className="min-h-[34px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] shadow-[var(--shadow-card)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 transition"
                >
                  <span>Controls</span>
                  <PanelRightOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
                </button>
              )}
            </div>
          </div>

          {/* Tier 2: Balanced Parameter Strip */}
          <div className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 sm:py-1 [@media(max-height:500px)]:py-0.5 rounded-xl sm:rounded-2xl bg-[var(--surface-subtle)]/90 border border-[var(--border-hairline)] shadow-[var(--shadow-inset)]">
            <button
              type="button"
              onClick={onOpenCycleConfig}
              className="min-h-[26px] sm:min-h-[30px] px-2 sm:px-2.5 py-0.5 rounded-lg sm:rounded-xl hover:bg-[var(--surface)] flex items-center gap-1 text-[10.5px] sm:text-xs font-mono tabular-nums text-[var(--accent-ink)] whitespace-nowrap transition shrink-0"
              title="Configure target cycles"
            >
              <Repeat className="w-3 h-3 text-[var(--accent)]" />
              <span>{sessionTargetCycles > 0 ? `${sessionTargetCycles}c` : 'Open'}</span>
            </button>

            <span className="w-px h-3 sm:h-3.5 bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={onCyclePrepDuration}
              className="min-h-[26px] sm:min-h-[30px] px-2 sm:px-2.5 py-0.5 rounded-lg sm:rounded-xl hover:bg-[var(--surface)] flex items-center gap-1 text-[10.5px] sm:text-xs font-mono tabular-nums text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap transition shrink-0"
              title={`Prep Countdown: ${settings.prepDuration}s (click to cycle)`}
            >
              <Timer className="w-3 h-3 text-[var(--teal)]" />
              <span>{settings.prepDuration}s</span>
            </button>

            {onToggleAutoRamp && (
              <>
                <span className="w-px h-3 sm:h-3.5 bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={onToggleAutoRamp}
                    title="Auto-Ramp Pace Ladder: lengthens exhales & holds by +0.5s every 2 cycles"
                    aria-pressed={settings.autoRampEnabled}
                    className={`min-h-[26px] sm:min-h-[30px] pl-2 sm:pl-2.5 pr-1 py-0.5 rounded-l-lg sm:rounded-l-xl flex items-center gap-1 text-[10.5px] sm:text-xs font-mono tabular-nums whitespace-nowrap transition shrink-0 ${
                      settings.autoRampEnabled
                        ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <TrendingUp className="w-3 h-3 text-[var(--accent)]" />
                    <span>
                      {settings.autoRampEnabled
                        ? currentRampSeconds > 0
                          ? `Ramp +${currentRampSeconds}s`
                          : 'Ramp On'
                        : 'Ramp'}
                    </span>
                  </button>
                  <InfoTriggerButton
                    guideId="auto-ramp"
                    onOpen={onOpenFeatureInfo}
                    size="xs"
                    label="Explain Auto-Ramp Pace Ladder"
                  />
                </div>
              </>
            )}

            {onOpenPlaylists && (
              <>
                <span className="w-px h-3 sm:h-3.5 bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={onOpenPlaylists}
                    title="Multi-Stage Breathwork Stacks & Flow Builder"
                    className="min-h-[26px] sm:min-h-[30px] pl-2 sm:pl-2.5 pr-1 py-0.5 rounded-l-lg sm:rounded-l-xl hover:bg-[var(--surface)] flex items-center gap-1 text-[10.5px] sm:text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap transition shrink-0"
                  >
                    <ListMusic className="w-3 h-3 text-[var(--teal)]" />
                    <span>Stacks</span>
                  </button>
                  <InfoTriggerButton
                    guideId="stacks"
                    onOpen={onOpenFeatureInfo}
                    size="xs"
                    label="Explain Breathwork Stacks"
                  />
                </div>
              </>
            )}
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

      {/* Center Visualizer / Completion Stage */}
      <section
        className={`relative z-20 flex-1 flex flex-col items-center px-4 w-full max-w-2xl mx-auto min-h-0 ${
          isCompleted
            ? 'justify-start sm:justify-center overflow-y-auto no-scrollbar py-3 sm:py-4'
            : 'justify-center'
        }`}
      >
        {!isCompleted && (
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
        )}

        {isCompleted && (
          <div className="my-auto p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-strong)] text-center w-full max-w-md shadow-[var(--shadow-elevated)] animate-fade-scale z-30 space-y-2.5 sm:space-y-3.5">
            <div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-1.5 sm:mb-2">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <h3 className="text-base sm:text-xl font-serif-display font-bold text-[var(--ink-primary)]">
                Practice Complete
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5 tabular-nums">
                Completed {completedCycles} {completedCycles === 1 ? 'cycle' : 'cycles'} of{' '}
                {activePlaylist ? activePlaylist.name : currentTechnique.name}.
              </p>
            </div>

            {/* 1-Tap Post-Session Star Rating + Same / Worse Check-In */}
            {onSubmitPostCheckIn && (
              <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-inset)] text-left space-y-2">
                {postCheckInSubmitted ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--accent-ink)] font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span>
                        {postFeelingStatus === 'worse'
                          ? `Check-in saved (Felt worse · ${postDimension})`
                          : postFeelingStatus === 'same'
                            ? `Check-in saved (Felt same · ${postDimension})`
                            : `Check-in saved (${postScore}★ ${postDimension})`}
                      </span>
                    </span>
                    {postDelta !== null && (
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          postDelta >= 0 ? 'text-[var(--accent)]' : 'text-[var(--contrast)]'
                        }`}
                      >
                        {postDelta > 0 ? `+${postDelta}` : postDelta} shift
                      </span>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                      <span className="text-xs font-medium text-[var(--ink-primary)] flex items-center gap-1">
                        <span>How do you feel now?</span>
                        <InfoTriggerButton guideId="pre-post-checkin" onOpen={onOpenFeatureInfo} size="xs" />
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

                    <div className="flex flex-col items-center gap-2 pt-0.5">
                      <StarRating
                        value={postFeelingStatus === 'worse' || postFeelingStatus === 'same' ? null : postScore}
                        onChange={(score) => {
                          setPostScore(score);
                          setPostFeelingStatus(null);
                          onSubmitPostCheckIn(postDimension, score);
                        }}
                        ariaPrefix={`Rate ${postDimension}`}
                        size="md"
                      />

                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => {
                            const nextScore = preCheckIn ? Math.max(1, preCheckIn.scoreBefore - 1) : 1;
                            setPostScore(nextScore);
                            setPostFeelingStatus('worse');
                            onSubmitPostCheckIn(postDimension, nextScore, 'worse');
                          }}
                          className="min-h-[30px] sm:min-h-[34px] px-3 py-1 rounded-xl bg-[var(--surface)] hover:bg-[var(--contrast-soft)] border border-[var(--border-hairline)] hover:border-[var(--contrast)]/45 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--contrast)] transition active:scale-95"
                        >
                          Worse
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextScore = preCheckIn?.scoreBefore ?? 3;
                            setPostScore(nextScore);
                            setPostFeelingStatus('same');
                            onSubmitPostCheckIn(postDimension, nextScore, 'same');
                          }}
                          className="min-h-[30px] sm:min-h-[34px] px-3 py-1 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] transition active:scale-95"
                        >
                          Same
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onResetSession}
                className="flex-1 min-h-[38px] sm:min-h-[44px] py-1.5 sm:py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] text-xs sm:text-sm font-medium transition active:scale-[0.98]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onStartSession}
                className="flex-1 min-h-[38px] sm:min-h-[44px] py-1.5 sm:py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold transition shadow-[var(--shadow-cta)] active:scale-[0.98]"
              >
                Repeat
              </button>
              {!fullscreenMode && (
                <button
                  type="button"
                  onClick={onEnterFullscreen}
                  aria-label="Enter full-screen practice mode"
                  title="Full-Screen Practice (F)"
                  className="w-9 min-h-[38px] sm:w-11 sm:min-h-[44px] rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition shrink-0"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Primary Transport Bar (hidden during completion card so actions never overlap) */}
      {!isCompleted && (
        <footer
          className={`relative z-20 w-full max-w-xl mx-auto px-4 pb-2 sm:pb-safe [@media(max-height:500px)]:pb-1.5 flex flex-col items-center gap-1.5 sm:gap-2 transition-opacity duration-700 shrink-0 ${
            isZenDimmed ? 'opacity-20 hover:opacity-100' : 'opacity-100'
          }`}
        >
          {/* Collapsible Pre-Session Baseline Rating before first start */}
          {!isRunning && completedCycles === 0 && onSetPreCheckIn && (
            <div className="w-full max-w-md flex flex-col items-center">
              <div className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)]/80 border border-[var(--border-hairline)] shadow-[var(--shadow-card)] px-2.5 py-0.5">
                <button
                  type="button"
                  onClick={() => setIsCheckInOpen((v) => !v)}
                  aria-expanded={isCheckInOpen}
                  className="min-h-[28px] px-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
                >
                  <span>{preCheckInSummary}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ease-apple ${
                      isCheckInOpen ? 'rotate-180 text-[var(--accent)]' : ''
                    }`}
                  />
                </button>
                <InfoTriggerButton
                  guideId="pre-post-checkin"
                  onOpen={onOpenFeatureInfo}
                  size="xs"
                  label="Explain Pre/Post State Check-In"
                />
              </div>

              <div className="bento-accordion w-full mt-1" data-open={isCheckInOpen}>
                <div className="bento-accordion-inner">
                  <div className="flex flex-col items-center gap-2 px-3 py-2.5 rounded-2xl bg-[var(--surface)]/92 border border-[var(--border-hairline)] shadow-[var(--shadow-card)] text-xs">
                    <div className="flex items-center gap-1">
                      {CHECKIN_DIMENSIONS.map(d => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            onSetPreCheckIn({
                              dimension: d.id,
                              scoreBefore: preCheckIn?.scoreBefore ?? 3,
                              ...(preCheckIn?.baselineStatus ? { baselineStatus: preCheckIn.baselineStatus } : {}),
                            })
                          }
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] transition ${
                            activeDim === d.id
                              ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] font-semibold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <StarRating
                        value={preCheckIn && !preCheckIn.baselineStatus ? preCheckIn.scoreBefore : null}
                        onChange={(score) => {
                          const isSameStar = !preCheckIn?.baselineStatus && preCheckIn?.scoreBefore === score;
                          onSetPreCheckIn(isSameStar ? null : { dimension: activeDim, scoreBefore: score });
                        }}
                        ariaPrefix={`Pre-session ${activeDim}`}
                        size="sm"
                      />
                      <div className="flex items-center gap-1 pl-1 border-l border-[var(--border-hairline)]">
                        <button
                          type="button"
                          onClick={() =>
                            onSetPreCheckIn(
                              preCheckIn?.baselineStatus === 'worse'
                                ? null
                                : { dimension: activeDim, scoreBefore: 1, baselineStatus: 'worse' }
                            )
                          }
                          className={`h-8 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                            preCheckIn?.baselineStatus === 'worse'
                              ? 'bg-[var(--contrast-soft)] border-[var(--contrast)]/45 text-[var(--contrast)] font-semibold'
                              : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          Worse
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSetPreCheckIn(
                              preCheckIn?.baselineStatus === 'same'
                                ? null
                                : { dimension: activeDim, scoreBefore: 3, baselineStatus: 'same' }
                            )
                          }
                          className={`h-8 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                            preCheckIn?.baselineStatus === 'same'
                              ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold'
                              : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          Same
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        <div className="flex items-center justify-center gap-3 sm:gap-5 py-0.5 sm:py-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onResetSession();
            }}
            aria-label="Reset session"
            title="Reset session (R)"
            className="w-10 h-10 sm:w-13 sm:h-13 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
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
            className={`w-[54px] h-[54px] sm:w-20 sm:h-20 [@media(max-height:500px)]:w-12 [@media(max-height:500px)]:h-12 rounded-full flex items-center justify-center active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)] ${
              isRunning
                ? 'bg-[var(--surface)] border-2 border-[var(--border-strong)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-[var(--shadow-cta)]'
            }`}
          >
            {isRunning ? (
              <Pause className="w-5 h-5 sm:w-8 sm:h-8 fill-current" />
            ) : (
              <Play className="w-5 h-5 sm:w-8 sm:h-8 fill-current ml-0.5" />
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
              className="w-10 h-10 sm:w-13 sm:h-13 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)]"
            >
              <Info className="w-4 h-4 sm:w-5 sm:h-5" />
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
              className="w-10 h-10 sm:w-13 sm:h-13 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}
        </div>

          <div className="[@media(max-height:500px)]:hidden text-center text-[10px] sm:text-[11px] font-mono text-[var(--ink-muted)] tracking-wide">
            <span className="hidden lg:inline">
              [Space] {isRunning ? 'Pause' : 'Start'} · [R] Reset · [F] Full Screen · [ [ / ] ] Panels · [← →] Switch
            </span>
            <span className="lg:hidden">
              {isRunning
                ? isZenDimmed
                  ? 'Tap stage to wake controls'
                  : 'Zen dimming active after 4s'
                : 'Select a rhythm in Explore or tap Start'}
            </span>
          </div>
        </footer>
      )}
    </div>
  );
};
