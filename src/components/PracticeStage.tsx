import React from 'react';
import {
  CheckCircle2,
  Info,
  Maximize2,
  Minimize2,
  PanelLeftOpen,
  PanelRightOpen,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppSettings,
  BreathPhaseType,
  Technique,
} from '../types/breathwork';
import { BreathVisualizer } from './BreathVisualizer';

interface PracticeStageProps {
  fullscreenMode: boolean;
  currentTechnique: Technique;
  sessionTargetCycles: number;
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
  onUserInteraction: () => void;
  onOpenLeftPanel: () => void;
  onOpenRightPanel: () => void;
  onOpenInfoModal: (tech: Technique) => void;
  onOpenCycleConfig: () => void;
  onCyclePrepDuration: () => void;
  onSkipPrep: () => void;
  onStartSession: () => void;
  onPauseSession: () => void;
  onResetSession: () => void;
  onEnterFullscreen: () => void;
  onExitFullscreen: () => void;
  onToggleMute: () => void;
}

/**
 * Center Practice Stage (shared between split-pane workspace and dedicated fullscreen mode).
 * Includes a progressive darkening veil during idle meditation (`isZenDimmed`) so
 * the glowing breath visualizer takes full calm focus.
 */
export const PracticeStage: React.FC<PracticeStageProps> = ({
  fullscreenMode,
  currentTechnique,
  sessionTargetCycles,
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
  onUserInteraction,
  onOpenLeftPanel,
  onOpenRightPanel,
  onOpenInfoModal,
  onOpenCycleConfig,
  onCyclePrepDuration,
  onSkipPrep,
  onStartSession,
  onPauseSession,
  onResetSession,
  onEnterFullscreen,
  onExitFullscreen,
  onToggleMute,
}) => {
  let phaseLabel = 'Ready to begin';
  let phaseSubLabel: string | undefined = currentTechnique.subtitle;

  if (currentPhase === 'prep') {
    phaseLabel = 'Settle In';
    phaseSubLabel = 'Soft posture · Relax your shoulders';
  } else if (currentPhase === 'complete') {
    phaseLabel = 'Practice Complete';
    phaseSubLabel = 'Notice the peaceful stillness in your body';
  } else if (isRunning || remainingPhaseSeconds > 0) {
    const currentStep = currentTechnique.steps[currentStepIndex];
    if (currentStep) {
      phaseLabel = currentStep.label;
      phaseSubLabel = currentStep.subLabel;
    }
  }

  const totalCycleSeconds = currentTechnique.steps.reduce((acc, s) => acc + s.duration, 0);

  return (
    <div
      onClick={onUserInteraction}
      onMouseMove={onUserInteraction}
      onTouchStart={onUserInteraction}
      className="relative flex-1 flex flex-col justify-between h-full w-full min-h-0 overflow-hidden"
    >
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
              {currentTechnique.name}
            </span>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] hidden sm:inline">
              {totalCycleSeconds}s cycle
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
              <span className="hidden sm:inline">
                {isMuted ? 'Muted' : 'Audio On'}
              </span>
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
          className={`relative z-20 w-full max-w-2xl mx-auto px-4 pt-3 sm:pt-4 flex items-center justify-between gap-2 transition-opacity duration-700 shrink-0 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Left split-pane reopen toggle (desktop when closed) */}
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
              <span className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap truncate max-w-[150px] sm:max-w-[220px]">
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
          </div>

          {/* Right split-pane reopen toggle (desktop when closed) */}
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
      )}

      {/* Center Visualizer Stage (sits above progressive darkening veil at z-20) */}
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
          <div className="mt-2 p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] text-center max-w-xs sm:max-w-sm shadow-[var(--shadow-elevated)] animate-fade-scale z-30">
            <div className="w-9 h-9 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-1.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-serif-display font-semibold text-[var(--ink-primary)]">
              Practice Complete
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5 tabular-nums">
              Completed {completedCycles} {completedCycles === 1 ? 'cycle' : 'cycles'} of {currentTechnique.name}.
            </p>
            <div className="mt-3 flex gap-2">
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
              ? (isZenDimmed ? 'Tap stage to wake controls' : 'Zen dimming active after 4s')
              : 'Tap Start or switch view above'}
          </span>
        </div>
      </footer>
    </div>
  );
};
