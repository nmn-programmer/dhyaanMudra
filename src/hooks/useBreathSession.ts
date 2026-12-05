import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { DEFAULT_TECHNIQUES } from '../data/techniques';
import {
  AppSettings,
  BreathPhaseType,
  BreathworkPlaylist,
  CheckInDimension,
  CheckInFeelingStatus,
  SessionCheckIn,
  SessionRecord,
  Technique,
  UserStats,
} from '../types/breathwork';
import {
  advanceBreathClock,
  getRampIncrementSeconds,
  getRampedSteps,
} from '../utils/breathClock';
import { triggerHaptic } from '../utils/haptics';
import {
  loadCyclePreferences,
  recordSessionCompletion,
  saveLastTechniqueId,
  saveTechniqueCyclePreference,
  updateSessionCheckIn,
} from '../utils/storage';
import { wakeLockManager } from '../utils/wakeLock';

interface UseBreathSessionOptions {
  settings: AppSettings;
  allTechniques: Technique[];
  initialTechnique: Technique;
  onSessionRecorded: (session: SessionRecord, updatedStats: UserStats) => void;
  onCheckInUpdated?: (sessionId: string, checkIn: SessionCheckIn, updatedStats: UserStats) => void;
}

/**
 * High-performance 60fps breathwork session controller with:
 * - Zero background/screen-off timer drift (wall-clock phase progression + 200ms background heartbeat)
 * - Progressive Pace Ladder ("Auto-Ramp")
 * - Multi-stage Breathwork Playlist orchestration
 * - Pre/Post session nervous-system state delta tracking
 */
export function useBreathSession({
  settings,
  allTechniques,
  initialTechnique,
  onSessionRecorded,
  onCheckInUpdated,
}: UseBreathSessionOptions) {
  const [currentTechnique, setCurrentTechnique] = useState<Technique>(initialTechnique);
  const [sessionTargetCycles, setSessionTargetCycles] = useState<number>(() => {
    const prefs = loadCyclePreferences();
    return prefs.techniqueCyclePreferences[initialTechnique.id] !== undefined
      ? prefs.techniqueCyclePreferences[initialTechnique.id]
      : (initialTechnique.defaultCycles || 6);
  });

  // Active Breathwork Playlist state
  const [activePlaylist, setActivePlaylist] = useState<BreathworkPlaylist | null>(null);
  const [playlistStageIndex, setPlaylistStageIndex] = useState<number>(0);

  // Pre-session baseline check-in & latest completed session ID for post-session rating
  const [preCheckIn, setPreCheckIn] = useState<{
    dimension: CheckInDimension;
    scoreBefore: number;
  } | null>(null);
  const [lastCompletedSessionId, setLastCompletedSessionId] = useState<string | null>(null);
  const [postCheckInSubmitted, setPostCheckInSubmitted] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentPhase, setCurrentPhase] = useState<BreathPhaseType>(
    settings.prepDuration > 0 ? 'prep' : initialTechnique.steps[0].type
  );
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [remainingPhaseSeconds, setRemainingPhaseSeconds] = useState(
    settings.prepDuration > 0 ? settings.prepDuration : initialTechnique.steps[0].duration
  );
  const [completedCycles, setCompletedCycles] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  // Shared 60fps mutable progress ref consumed directly by BreathVisualizer canvas loop
  const liveProgressRef = useRef<number>(0);

  // Wall-clock anchor + accumulated phase time for zero background drift
  const phaseStartWallMsRef = useRef<number>(0);
  const accumulatedPriorMsRef = useRef<number>(0);
  const lastDisplayedSecRef = useRef<number>(
    settings.prepDuration > 0 ? settings.prepDuration : initialTechnique.steps[0].duration
  );
  const prepPreCuePlayedRef = useRef<boolean>(false);

  // Cumulative counters across playlist stages
  const playlistAccumSecsRef = useRef<number>(0);
  const playlistAccumCyclesRef = useRef<number>(0);
  const playlistAccumHoldSecsRef = useRef<number>(0);

  const isRunningRef = useRef(isRunning);
  const currentPhaseRef = useRef(currentPhase);
  const currentStepIndexRef = useRef(currentStepIndex);
  const currentTechniqueRef = useRef(currentTechnique);
  const sessionTargetCyclesRef = useRef(sessionTargetCycles);
  const completedCyclesRef = useRef(completedCycles);
  const activePlaylistRef = useRef(activePlaylist);
  const playlistStageIndexRef = useRef(playlistStageIndex);
  const allTechniquesRef = useRef(allTechniques);
  const settingsRef = useRef(settings);
  const preCheckInRef = useRef(preCheckIn);
  const onSessionRecordedRef = useRef(onSessionRecorded);
  const onCheckInUpdatedRef = useRef(onCheckInUpdated);

  isRunningRef.current = isRunning;
  currentPhaseRef.current = currentPhase;
  currentStepIndexRef.current = currentStepIndex;
  currentTechniqueRef.current = currentTechnique;
  sessionTargetCyclesRef.current = sessionTargetCycles;
  completedCyclesRef.current = completedCycles;
  activePlaylistRef.current = activePlaylist;
  playlistStageIndexRef.current = playlistStageIndex;
  allTechniquesRef.current = allTechniques;
  settingsRef.current = settings;
  preCheckInRef.current = preCheckIn;
  onSessionRecordedRef.current = onSessionRecorded;
  onCheckInUpdatedRef.current = onCheckInUpdated;

  // Derived effective steps including Auto-Ramp
  const effectiveSteps = useMemo(
    () => getRampedSteps(currentTechnique.steps, completedCycles, settings.autoRampEnabled),
    [currentTechnique.steps, completedCycles, settings.autoRampEnabled]
  );

  const currentRampSeconds = useMemo(
    () => getRampIncrementSeconds(completedCycles, settings.autoRampEnabled),
    [completedCycles, settings.autoRampEnabled]
  );

  // Sync stereo binaural flag into audioEngine
  useEffect(() => {
    audioEngine.setStereoBinauralEnabled(settings.stereoBinauralEnabled);
    if (isRunningRef.current && settings.somaticFrequency !== 'none') {
      audioEngine.setSomaticFrequency(settings.somaticFrequency, settings.somaticFrequencyVolume);
    }
  }, [settings.stereoBinauralEnabled, settings.somaticFrequency, settings.somaticFrequencyVolume]);

  // Ambient sound sync
  useEffect(() => {
    if (isRunning && settings.ambientSound !== 'none') {
      audioEngine.setAmbientSound(settings.ambientSound, settings.ambientVolume);
    } else {
      audioEngine.setAmbientSound('none');
    }
  }, [isRunning, settings.ambientSound, settings.ambientVolume]);

  // Somatic frequency sync
  useEffect(() => {
    if (isRunning && settings.somaticFrequency !== 'none') {
      audioEngine.setSomaticFrequency(settings.somaticFrequency, settings.somaticFrequencyVolume);
    } else {
      audioEngine.setSomaticFrequency('none');
    }
  }, [isRunning, settings.somaticFrequency, settings.somaticFrequencyVolume]);

  // Screen Wake Lock & PWA update idle guard sync
  useEffect(() => {
    window.__dhyaanSessionRunning = isRunning;
    if (!isRunning) {
      window.dispatchEvent(new CustomEvent('dhyaan-session-idle'));
    }
    if (isRunning && settings.wakeLockEnabled) {
      wakeLockManager.requestLock();
    } else {
      wakeLockManager.releaseLock();
    }
  }, [isRunning, settings.wakeLockEnabled]);

  const triggerStepSensoryCues = useCallback((step: { type: BreathPhaseType; duration: number }) => {
    const activeSettings = settingsRef.current;
    audioEngine.playPhaseCue(
      activeSettings.audioGuidance,
      step.type,
      activeSettings.voiceGuidance,
      {
        target: currentTechniqueRef.current.target,
        pacing: activeSettings.voicePacing,
        volume: activeSettings.voiceVolume,
      }
    );
    audioEngine.triggerAirflowPhase(step.type, step.duration, activeSettings.airflowBiofeedback);
    triggerHaptic(step.type, activeSettings.hapticsEnabled);
  }, []);

  const syncSecondDisplay = useCallback((remaining: number) => {
    const ceilSec = remaining <= 0 ? 0 : Math.ceil(remaining);
    if (ceilSec !== lastDisplayedSecRef.current) {
      lastDisplayedSecRef.current = ceilSec;
      setRemainingPhaseSeconds(ceilSec);
    }
  }, []);

  const handleFinalCompletion = useCallback(() => {
    isRunningRef.current = false;
    setIsRunning(false);
    setIsCompleted(true);
    currentPhaseRef.current = 'complete';
    setCurrentPhase('complete');
    liveProgressRef.current = 1;
    setPhaseProgress(1);
    lastDisplayedSecRef.current = 0;
    setRemainingPhaseSeconds(0);

    audioEngine.stopAirflow();
    audioEngine.playCompletionChime();
    triggerHaptic('complete', settingsRef.current.hapticsEnabled);
    wakeLockManager.releaseLock();

    const currentSteps = currentTechniqueRef.current.steps;
    const cycleSecs = currentSteps.reduce((acc, s) => acc + s.duration, 0);
    const holdSecsPerCycle = currentSteps
      .filter(s => s.type === 'hold-in' || s.type === 'hold-out')
      .reduce((acc, s) => acc + s.duration, 0);
    const completed = Math.max(1, completedCyclesRef.current);
    const stageTotalSecs = cycleSecs * completed;
    const stageHoldSecs = holdSecsPerCycle * completed;

    const totalSecs = playlistAccumSecsRef.current + stageTotalSecs;
    const totalCycles = playlistAccumCyclesRef.current + completedCyclesRef.current;
    const totalHoldSecs = playlistAccumHoldSecsRef.current + stageHoldSecs;

    const pl = activePlaylistRef.current;

    const updatedStats = recordSessionCompletion({
      techniqueId: currentTechniqueRef.current.id,
      techniqueName: pl ? pl.name : currentTechniqueRef.current.name,
      durationSeconds: Math.max(30, Math.round(totalSecs)),
      completedCycles: Math.max(1, totalCycles),
      holdSeconds: Math.round(totalHoldSecs),
      avgCycleSeconds: cycleSecs,
      ...(pl ? { playlistId: pl.id, playlistName: pl.name } : {}),
    });

    const recorded = updatedStats.history[0];
    if (recorded) {
      setLastCompletedSessionId(recorded.id);
      setPostCheckInSubmitted(false);
      onSessionRecordedRef.current(recorded, updatedStats);
    }
  }, []);

  const advanceToNextPlaylistStage = useCallback((): boolean => {
    const pl = activePlaylistRef.current;
    if (!pl) return false;

    const nextStageIdx = playlistStageIndexRef.current + 1;
    if (nextStageIdx >= pl.stages.length) return false;

    // Accumulate finished stage totals
    const prevSteps = currentTechniqueRef.current.steps;
    const prevCycleSecs = prevSteps.reduce((acc, s) => acc + s.duration, 0);
    const prevHoldPerCycle = prevSteps
      .filter(s => s.type === 'hold-in' || s.type === 'hold-out')
      .reduce((acc, s) => acc + s.duration, 0);
    const prevCycles = Math.max(1, completedCyclesRef.current);
    playlistAccumSecsRef.current += prevCycleSecs * prevCycles;
    playlistAccumCyclesRef.current += prevCycles;
    playlistAccumHoldSecsRef.current += prevHoldPerCycle * prevCycles;

    const nextStage = pl.stages[nextStageIdx];
    const nextTech =
      allTechniquesRef.current.find(t => t.id === nextStage.techniqueId) ||
      DEFAULT_TECHNIQUES.find(t => t.id === nextStage.techniqueId) ||
      DEFAULT_TECHNIQUES[0];

    playlistStageIndexRef.current = nextStageIdx;
    setPlaylistStageIndex(nextStageIdx);

    currentTechniqueRef.current = nextTech;
    setCurrentTechnique(nextTech);

    sessionTargetCyclesRef.current = nextStage.cycles;
    setSessionTargetCycles(nextStage.cycles);

    currentStepIndexRef.current = 0;
    setCurrentStepIndex(0);
    completedCyclesRef.current = 0;
    setCompletedCycles(0);

    const firstStep = nextTech.steps[0];
    currentPhaseRef.current = firstStep.type;
    setCurrentPhase(firstStep.type);
    liveProgressRef.current = 0;
    setPhaseProgress(0);
    lastDisplayedSecRef.current = Math.ceil(firstStep.duration);
    setRemainingPhaseSeconds(firstStep.duration);
    accumulatedPriorMsRef.current = 0;
    phaseStartWallMsRef.current = performance.now();

    audioEngine.playStageTransitionChime();
    triggerStepSensoryCues(firstStep);
    return true;
  }, [triggerStepSensoryCues]);

  /**
   * Advances timer state based on real elapsed wall-clock time.
   * Safe for both 60fps foreground rAF ticks and 200ms background heartbeat ticks.
   */
  const advanceClockFrame = useCallback(
    (nowMs: number) => {
      if (!isRunningRef.current) return;

      const phaseElapsedSec =
        (accumulatedPriorMsRef.current + Math.max(0, nowMs - phaseStartWallMsRef.current)) / 1000;

      // Trigger gentle 1s warning chime near end of prep countdown
      if (currentPhaseRef.current === 'prep') {
        const prepTotal = settingsRef.current.prepDuration || 3;
        const remaining = prepTotal - phaseElapsedSec;
        if (remaining <= 1 && remaining > 0 && !prepPreCuePlayedRef.current) {
          prepPreCuePlayedRef.current = true;
          audioEngine.playPhaseCue(settingsRef.current.audioGuidance, 'inhale', 'none');
        }
      }

      const result = advanceBreathClock({
        phase: currentPhaseRef.current,
        stepIndex: currentStepIndexRef.current,
        completedCycles: completedCyclesRef.current,
        targetCycles: sessionTargetCyclesRef.current,
        prepDuration: settingsRef.current.prepDuration || 3,
        phaseElapsedSec,
        baseSteps: currentTechniqueRef.current.steps,
        autoRampEnabled: settingsRef.current.autoRampEnabled,
      });

      if (result.completed) {
        if (advanceToNextPlaylistStage()) {
          return;
        }
        handleFinalCompletion();
        return;
      }

      // Apply transitions if phase/step/cycle changed
      if (result.transitions.length > 0) {
        prepPreCuePlayedRef.current = false;
        accumulatedPriorMsRef.current = result.phaseElapsedSec * 1000;
        phaseStartWallMsRef.current = nowMs;

        currentStepIndexRef.current = result.stepIndex;
        setCurrentStepIndex(result.stepIndex);
        completedCyclesRef.current = result.completedCycles;
        setCompletedCycles(result.completedCycles);
        currentPhaseRef.current = result.phase;
        setCurrentPhase(result.phase);

        const lastPhaseTransition = [...result.transitions]
          .reverse()
          .find(t => t.kind === 'phase' && t.step);
        if (lastPhaseTransition?.step) {
          triggerStepSensoryCues(lastPhaseTransition.step);
        }
      }

      // Update live 60fps progress ref + integer countdown display
      let currentPhaseDuration = settingsRef.current.prepDuration || 3;
      if (result.phase !== 'prep') {
        const ramped = getRampedSteps(
          currentTechniqueRef.current.steps,
          result.completedCycles,
          settingsRef.current.autoRampEnabled
        );
        currentPhaseDuration = ramped[result.stepIndex]?.duration || 4;
      }

      liveProgressRef.current = Math.min(1, result.phaseElapsedSec / Math.max(0.5, currentPhaseDuration));
      syncSecondDisplay(Math.max(0, currentPhaseDuration - result.phaseElapsedSec));
    },
    [advanceToNextPlaylistStage, handleFinalCompletion, syncSecondDisplay, triggerStepSensoryCues]
  );

  // Dual Foreground (60fps rAF) + Background/Screen-Off (200ms interval) Clock Engine
  useEffect(() => {
    if (!isRunning) return;

    let animId: number;

    const rafLoop = () => {
      if (!isRunningRef.current) return;
      advanceClockFrame(performance.now());
      if (isRunningRef.current) {
        animId = requestAnimationFrame(rafLoop);
      }
    };

    animId = requestAnimationFrame(rafLoop);

    const bgHeartbeatId = window.setInterval(() => {
      if (isRunningRef.current && document.hidden) {
        advanceClockFrame(performance.now());
      }
    }, 200);

    const onVisibilityChange = () => {
      if (isRunningRef.current) {
        if (!document.hidden) {
          audioEngine.resumeIfNeeded();
        }
        advanceClockFrame(performance.now());
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelAnimationFrame(animId);
      window.clearInterval(bgHeartbeatId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isRunning, advanceClockFrame]);

  const startSession = useCallback(() => {
    audioEngine.ensureRunning();

    if (currentPhaseRef.current === 'complete') {
      currentStepIndexRef.current = 0;
      completedCyclesRef.current = 0;
      setCurrentStepIndex(0);
      setCompletedCycles(0);
      setIsCompleted(false);
      setLastCompletedSessionId(null);
      setPostCheckInSubmitted(false);
      accumulatedPriorMsRef.current = 0;
      prepPreCuePlayedRef.current = false;
      playlistAccumSecsRef.current = 0;
      playlistAccumCyclesRef.current = 0;
      playlistAccumHoldSecsRef.current = 0;

      if (activePlaylistRef.current) {
        const firstStage = activePlaylistRef.current.stages[0];
        const firstTech =
          allTechniquesRef.current.find(t => t.id === firstStage.techniqueId) ||
          DEFAULT_TECHNIQUES.find(t => t.id === firstStage.techniqueId) ||
          currentTechniqueRef.current;
        playlistStageIndexRef.current = 0;
        setPlaylistStageIndex(0);
        currentTechniqueRef.current = firstTech;
        setCurrentTechnique(firstTech);
        sessionTargetCyclesRef.current = firstStage.cycles;
        setSessionTargetCycles(firstStage.cycles);
      }
    }

    const prepSecs = settingsRef.current.prepDuration;
    if (
      prepSecs > 0 &&
      completedCyclesRef.current === 0 &&
      currentStepIndexRef.current === 0 &&
      currentPhaseRef.current !== 'prep' &&
      accumulatedPriorMsRef.current === 0
    ) {
      currentPhaseRef.current = 'prep';
      setCurrentPhase('prep');
      lastDisplayedSecRef.current = prepSecs;
      setRemainingPhaseSeconds(prepSecs);
      accumulatedPriorMsRef.current = 0;
      liveProgressRef.current = 0;
      setPhaseProgress(0);
      prepPreCuePlayedRef.current = false;
      if (settingsRef.current.voiceGuidance !== 'none') {
        audioEngine.playPhaseCue('silent', 'prep', settingsRef.current.voiceGuidance, {
          target: currentTechniqueRef.current.target,
          pacing: settingsRef.current.voicePacing,
          volume: settingsRef.current.voiceVolume,
        });
      }
    } else if (currentPhaseRef.current === 'prep') {
      if (settingsRef.current.voiceGuidance !== 'none' && accumulatedPriorMsRef.current === 0) {
        audioEngine.playPhaseCue('silent', 'prep', settingsRef.current.voiceGuidance, {
          target: currentTechniqueRef.current.target,
          pacing: settingsRef.current.voicePacing,
          volume: settingsRef.current.voiceVolume,
        });
      }
    } else if (accumulatedPriorMsRef.current === 0) {
      const activeStep = getRampedSteps(
        currentTechniqueRef.current.steps,
        completedCyclesRef.current,
        settingsRef.current.autoRampEnabled
      )[currentStepIndexRef.current];
      if (activeStep) {
        triggerStepSensoryCues(activeStep);
      }
    }

    phaseStartWallMsRef.current = performance.now();
    isRunningRef.current = true;
    setIsRunning(true);
  }, [triggerStepSensoryCues]);

  const pauseSession = useCallback(() => {
    if (isRunningRef.current) {
      accumulatedPriorMsRef.current += Math.max(0, performance.now() - phaseStartWallMsRef.current);
    }
    isRunningRef.current = false;
    setIsRunning(false);
    setPhaseProgress(liveProgressRef.current);
    audioEngine.stopAllSessionAudio();
    wakeLockManager.releaseLock();
  }, []);

  const resetSession = useCallback(() => {
    pauseSession();
    audioEngine.stopAllSessionAudio();
    currentStepIndexRef.current = 0;
    completedCyclesRef.current = 0;
    setCurrentStepIndex(0);
    setCompletedCycles(0);
    liveProgressRef.current = 0;
    setPhaseProgress(0);
    setIsCompleted(false);
    setLastCompletedSessionId(null);
    setPostCheckInSubmitted(false);
    accumulatedPriorMsRef.current = 0;
    prepPreCuePlayedRef.current = false;
    playlistAccumSecsRef.current = 0;
    playlistAccumCyclesRef.current = 0;
    playlistAccumHoldSecsRef.current = 0;

    if (activePlaylistRef.current) {
      const firstStage = activePlaylistRef.current.stages[0];
      const firstTech =
        allTechniquesRef.current.find(t => t.id === firstStage.techniqueId) ||
        DEFAULT_TECHNIQUES.find(t => t.id === firstStage.techniqueId) ||
        currentTechniqueRef.current;
      playlistStageIndexRef.current = 0;
      setPlaylistStageIndex(0);
      currentTechniqueRef.current = firstTech;
      setCurrentTechnique(firstTech);
      sessionTargetCyclesRef.current = firstStage.cycles;
      setSessionTargetCycles(firstStage.cycles);
    }

    const prepSecs = settingsRef.current.prepDuration;
    if (prepSecs > 0) {
      currentPhaseRef.current = 'prep';
      setCurrentPhase('prep');
      lastDisplayedSecRef.current = prepSecs;
      setRemainingPhaseSeconds(prepSecs);
    } else {
      const firstStep = currentTechniqueRef.current.steps[0];
      currentPhaseRef.current = firstStep.type;
      setCurrentPhase(firstStep.type);
      lastDisplayedSecRef.current = Math.ceil(firstStep.duration);
      setRemainingPhaseSeconds(firstStep.duration);
    }
  }, [pauseSession]);

  /**
   * Loads a standalone breathing technique and clears any active playlist.
   */
  const selectTechnique = useCallback(
    (tech: Technique, customCycles?: number, autoStart = false) => {
      isRunningRef.current = false;
      setIsRunning(false);
      audioEngine.stopAllSessionAudio();
      wakeLockManager.releaseLock();

      activePlaylistRef.current = null;
      setActivePlaylist(null);
      playlistStageIndexRef.current = 0;
      setPlaylistStageIndex(0);
      playlistAccumSecsRef.current = 0;
      playlistAccumCyclesRef.current = 0;
      playlistAccumHoldSecsRef.current = 0;

      currentTechniqueRef.current = tech;
      setCurrentTechnique(tech);
      saveLastTechniqueId(tech.id);

      const prefs = loadCyclePreferences();
      let targetCount: number;
      if (customCycles !== undefined) {
        targetCount = customCycles;
        saveTechniqueCyclePreference(tech.id, customCycles);
      } else if (prefs.techniqueCyclePreferences[tech.id] !== undefined) {
        targetCount = prefs.techniqueCyclePreferences[tech.id];
      } else {
        targetCount = tech.defaultCycles || 6;
      }

      sessionTargetCyclesRef.current = targetCount;
      setSessionTargetCycles(targetCount);

      currentStepIndexRef.current = 0;
      completedCyclesRef.current = 0;
      setCurrentStepIndex(0);
      setCompletedCycles(0);
      liveProgressRef.current = 0;
      setPhaseProgress(0);
      setIsCompleted(false);
      setLastCompletedSessionId(null);
      setPostCheckInSubmitted(false);
      accumulatedPriorMsRef.current = 0;
      prepPreCuePlayedRef.current = false;

      const firstStep = tech.steps[0];
      const prepSecs = settingsRef.current.prepDuration;
      if (prepSecs > 0) {
        currentPhaseRef.current = 'prep';
        setCurrentPhase('prep');
        lastDisplayedSecRef.current = prepSecs;
        setRemainingPhaseSeconds(prepSecs);
      } else {
        currentPhaseRef.current = firstStep.type;
        setCurrentPhase(firstStep.type);
        lastDisplayedSecRef.current = Math.ceil(firstStep.duration);
        setRemainingPhaseSeconds(firstStep.duration);
      }

      if (autoStart) {
        startSession();
      }
    },
    [startSession]
  );

  /**
   * Loads a multi-stage Breathwork Playlist and starts Stage 1.
   */
  const startPlaylist = useCallback(
    (playlist: BreathworkPlaylist, autoStart = true) => {
      if (!playlist.stages.length) return;
      isRunningRef.current = false;
      setIsRunning(false);
      audioEngine.stopAllSessionAudio();
      wakeLockManager.releaseLock();

      activePlaylistRef.current = playlist;
      setActivePlaylist(playlist);
      playlistStageIndexRef.current = 0;
      setPlaylistStageIndex(0);
      playlistAccumSecsRef.current = 0;
      playlistAccumCyclesRef.current = 0;
      playlistAccumHoldSecsRef.current = 0;

      const firstStage = playlist.stages[0];
      const firstTech =
        allTechniquesRef.current.find(t => t.id === firstStage.techniqueId) ||
        DEFAULT_TECHNIQUES.find(t => t.id === firstStage.techniqueId) ||
        DEFAULT_TECHNIQUES[0];

      currentTechniqueRef.current = firstTech;
      setCurrentTechnique(firstTech);
      sessionTargetCyclesRef.current = firstStage.cycles;
      setSessionTargetCycles(firstStage.cycles);

      currentStepIndexRef.current = 0;
      completedCyclesRef.current = 0;
      setCurrentStepIndex(0);
      setCompletedCycles(0);
      liveProgressRef.current = 0;
      setPhaseProgress(0);
      setIsCompleted(false);
      setLastCompletedSessionId(null);
      setPostCheckInSubmitted(false);
      accumulatedPriorMsRef.current = 0;
      prepPreCuePlayedRef.current = false;

      const prepSecs = settingsRef.current.prepDuration;
      const firstStep = firstTech.steps[0];
      if (prepSecs > 0) {
        currentPhaseRef.current = 'prep';
        setCurrentPhase('prep');
        lastDisplayedSecRef.current = prepSecs;
        setRemainingPhaseSeconds(prepSecs);
      } else {
        currentPhaseRef.current = firstStep.type;
        setCurrentPhase(firstStep.type);
        lastDisplayedSecRef.current = Math.ceil(firstStep.duration);
        setRemainingPhaseSeconds(firstStep.duration);
      }

      if (autoStart) {
        startSession();
      }
    },
    [startSession]
  );

  const skipPrep = useCallback(() => {
    if (currentPhaseRef.current !== 'prep') return;
    accumulatedPriorMsRef.current = 0;
    phaseStartWallMsRef.current = performance.now();
    prepPreCuePlayedRef.current = false;
    currentStepIndexRef.current = 0;
    setCurrentStepIndex(0);
    const firstStep = currentTechniqueRef.current.steps[0];
    currentPhaseRef.current = firstStep.type;
    setCurrentPhase(firstStep.type);
    liveProgressRef.current = 0;
    setPhaseProgress(0);
    lastDisplayedSecRef.current = Math.ceil(firstStep.duration);
    setRemainingPhaseSeconds(firstStep.duration);
    triggerStepSensoryCues(firstStep);
  }, [triggerStepSensoryCues]);

  const setTargetCycles = useCallback((cycles: number) => {
    sessionTargetCyclesRef.current = cycles;
    setSessionTargetCycles(cycles);
    saveTechniqueCyclePreference(currentTechniqueRef.current.id, cycles);
  }, []);

  const submitPostCheckIn = useCallback(
    (dimension: CheckInDimension, scoreAfter: number, feelingStatus?: CheckInFeelingStatus) => {
      if (!lastCompletedSessionId) return;
      const scoreBefore = preCheckInRef.current?.scoreBefore;
      const resolvedFeelingStatus: CheckInFeelingStatus | undefined =
        feelingStatus ??
        (dimension === 'worse' ? 'worse' : dimension === 'same' ? 'same' : undefined);

      let delta: number | undefined =
        typeof scoreBefore === 'number' ? scoreAfter - scoreBefore : undefined;

      if (resolvedFeelingStatus === 'worse') {
        delta = typeof scoreBefore === 'number' ? Math.min(-1, scoreAfter - scoreBefore) : -scoreAfter;
      } else if (resolvedFeelingStatus === 'same') {
        delta = 0;
      }

      const checkIn: SessionCheckIn = {
        dimension,
        ...(typeof scoreBefore === 'number' ? { scoreBefore } : {}),
        ...(typeof delta === 'number' ? { delta } : {}),
        scoreAfter,
        ...(resolvedFeelingStatus ? { feelingStatus: resolvedFeelingStatus } : {}),
      };
      const updatedStats = updateSessionCheckIn(lastCompletedSessionId, checkIn);
      setPostCheckInSubmitted(true);
      onCheckInUpdatedRef.current?.(lastCompletedSessionId, checkIn, updatedStats);
    },
    [lastCompletedSessionId]
  );

  const enforceSafetyFilter = useCallback(
    (filteredList: Technique[]) => {
      if (
        settingsRef.current.safetyFilter &&
        currentTechniqueRef.current.intensity === 'intense' &&
        !isRunningRef.current &&
        filteredList.length > 0
      ) {
        selectTechnique(filteredList[0] || DEFAULT_TECHNIQUES[0]);
      }
    },
    [selectTechnique]
  );

  return {
    currentTechnique,
    effectiveSteps,
    currentRampSeconds,
    sessionTargetCycles,
    activePlaylist,
    playlistStageIndex,
    isRunning,
    currentStepIndex,
    currentPhase,
    phaseProgress,
    liveProgressRef,
    remainingPhaseSeconds,
    completedCycles,
    isCompleted,
    preCheckIn,
    setPreCheckIn,
    postCheckInSubmitted,
    submitPostCheckIn,
    startSession,
    pauseSession,
    resetSession,
    selectTechnique,
    startPlaylist,
    skipPrep,
    setTargetCycles,
    enforceSafetyFilter,
  };
}
