import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { DEFAULT_TECHNIQUES } from '../data/techniques';
import {
  AppSettings,
  BreathPhaseType,
  SessionRecord,
  Technique,
  UserStats,
} from '../types/breathwork';
import { triggerHaptic } from '../utils/haptics';
import {
  loadCyclePreferences,
  recordSessionCompletion,
  saveTechniqueCyclePreference,
} from '../utils/storage';
import { wakeLockManager } from '../utils/wakeLock';

interface UseBreathSessionOptions {
  settings: AppSettings;
  initialTechnique: Technique;
  onSessionRecorded: (session: SessionRecord, updatedStats: UserStats) => void;
}

/**
 * High-performance 60fps breathwork session controller.
 * Keeps continuous intra-phase progress in a mutable ref (`liveProgressRef`)
 * so Canvas visualizers animate at 60fps without triggering 60Hz React tree re-renders.
 * React UI state updates strictly on phase transitions and integer second boundaries.
 */
export function useBreathSession({
  settings,
  initialTechnique,
  onSessionRecorded,
}: UseBreathSessionOptions) {
  const [currentTechnique, setCurrentTechnique] = useState<Technique>(initialTechnique);
  const [sessionTargetCycles, setSessionTargetCycles] = useState<number>(() => {
    const prefs = loadCyclePreferences();
    return prefs.techniqueCyclePreferences[initialTechnique.id] !== undefined
      ? prefs.techniqueCyclePreferences[initialTechnique.id]
      : (initialTechnique.defaultCycles || 6);
  });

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

  // Refs for zero-closure drift inside requestAnimationFrame & callbacks
  const lastTickTimeRef = useRef<number>(0);
  const stepTimeAccumRef = useRef<number>(0);
  const lastDisplayedSecRef = useRef<number>(
    settings.prepDuration > 0 ? settings.prepDuration : initialTechnique.steps[0].duration
  );
  const prepPreCuePlayedRef = useRef<boolean>(false);

  const isRunningRef = useRef(isRunning);
  const currentPhaseRef = useRef(currentPhase);
  const currentStepIndexRef = useRef(currentStepIndex);
  const currentTechniqueRef = useRef(currentTechnique);
  const sessionTargetCyclesRef = useRef(sessionTargetCycles);
  const completedCyclesRef = useRef(completedCycles);
  const settingsRef = useRef(settings);
  const onSessionRecordedRef = useRef(onSessionRecorded);

  isRunningRef.current = isRunning;
  currentPhaseRef.current = currentPhase;
  currentStepIndexRef.current = currentStepIndex;
  currentTechniqueRef.current = currentTechnique;
  sessionTargetCyclesRef.current = sessionTargetCycles;
  completedCyclesRef.current = completedCycles;
  settingsRef.current = settings;
  onSessionRecordedRef.current = onSessionRecorded;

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

  const handleSessionComplete = useCallback(() => {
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
    const totalSecs = cycleSecs * completed;
    const totalHoldSecs = holdSecsPerCycle * completed;

    const updatedStats = recordSessionCompletion({
      techniqueId: currentTechniqueRef.current.id,
      techniqueName: currentTechniqueRef.current.name,
      durationSeconds: Math.max(30, Math.round(totalSecs)),
      completedCycles: completedCyclesRef.current,
      holdSeconds: totalHoldSecs,
      avgCycleSeconds: cycleSecs,
    });

    if (updatedStats.history[0]) {
      onSessionRecordedRef.current(updatedStats.history[0], updatedStats);
    }
  }, []);

  // Main precision rAF timing engine (renders React only on integer second ticks & phase changes)
  useEffect(() => {
    if (!isRunning) return;

    let animId: number;
    lastTickTimeRef.current = performance.now();

    const loop = (now: number) => {
      if (!isRunningRef.current) return;

      // Cap frame delta so backgrounded tabs never fast-forward through cycles
      const dt = Math.min((now - lastTickTimeRef.current) / 1000, 0.25);
      lastTickTimeRef.current = now;

      if (currentPhaseRef.current === 'prep') {
        const prepTotal = settingsRef.current.prepDuration || 3;
        stepTimeAccumRef.current += dt;
        const remaining = prepTotal - stepTimeAccumRef.current;
        liveProgressRef.current = Math.min(1, stepTimeAccumRef.current / prepTotal);
        syncSecondDisplay(remaining);

        if (remaining <= 1 && !prepPreCuePlayedRef.current) {
          prepPreCuePlayedRef.current = true;
          audioEngine.playPhaseCue(settingsRef.current.audioGuidance, 'inhale', 'none');
        }

        if (remaining <= 0) {
          stepTimeAccumRef.current = 0;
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
        }
        animId = requestAnimationFrame(loop);
        return;
      }

      const currentStep = currentTechniqueRef.current.steps[currentStepIndexRef.current];
      if (!currentStep) return;

      stepTimeAccumRef.current += dt;
      const duration = currentStep.duration;
      const remaining = Math.max(0, duration - stepTimeAccumRef.current);

      liveProgressRef.current = Math.min(1, stepTimeAccumRef.current / duration);
      syncSecondDisplay(remaining);

      if (stepTimeAccumRef.current >= duration) {
        stepTimeAccumRef.current = 0;
        const nextStepIdx = currentStepIndexRef.current + 1;

        if (nextStepIdx < currentTechniqueRef.current.steps.length) {
          currentStepIndexRef.current = nextStepIdx;
          setCurrentStepIndex(nextStepIdx);
          const nextStep = currentTechniqueRef.current.steps[nextStepIdx];
          currentPhaseRef.current = nextStep.type;
          setCurrentPhase(nextStep.type);
          liveProgressRef.current = 0;
          setPhaseProgress(0);
          lastDisplayedSecRef.current = Math.ceil(nextStep.duration);
          setRemainingPhaseSeconds(nextStep.duration);
          triggerStepSensoryCues(nextStep);
        } else {
          const nextCycleCount = completedCyclesRef.current + 1;
          completedCyclesRef.current = nextCycleCount;
          setCompletedCycles(nextCycleCount);

          const target = sessionTargetCyclesRef.current;
          if (target > 0 && nextCycleCount >= target) {
            handleSessionComplete();
            return;
          } else {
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
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isRunning, handleSessionComplete, syncSecondDisplay, triggerStepSensoryCues]);

  const startSession = useCallback(() => {
    audioEngine.ensureRunning();

    if (currentPhaseRef.current === 'complete') {
      currentStepIndexRef.current = 0;
      completedCyclesRef.current = 0;
      setCurrentStepIndex(0);
      setCompletedCycles(0);
      setIsCompleted(false);
      stepTimeAccumRef.current = 0;
      prepPreCuePlayedRef.current = false;
    }

    const prepSecs = settingsRef.current.prepDuration;
    if (
      prepSecs > 0 &&
      completedCyclesRef.current === 0 &&
      currentStepIndexRef.current === 0 &&
      currentPhaseRef.current !== 'prep'
    ) {
      currentPhaseRef.current = 'prep';
      setCurrentPhase('prep');
      lastDisplayedSecRef.current = prepSecs;
      setRemainingPhaseSeconds(prepSecs);
      stepTimeAccumRef.current = 0;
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
      if (settingsRef.current.voiceGuidance !== 'none') {
        audioEngine.playPhaseCue('silent', 'prep', settingsRef.current.voiceGuidance, {
          target: currentTechniqueRef.current.target,
          pacing: settingsRef.current.voicePacing,
          volume: settingsRef.current.voiceVolume,
        });
      }
    } else {
      const activeStep = currentTechniqueRef.current.steps[currentStepIndexRef.current];
      if (activeStep) {
        triggerStepSensoryCues(activeStep);
      }
    }

    lastTickTimeRef.current = performance.now();
    isRunningRef.current = true;
    setIsRunning(true);
  }, [triggerStepSensoryCues]);

  const pauseSession = useCallback(() => {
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
    stepTimeAccumRef.current = 0;
    prepPreCuePlayedRef.current = false;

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
      lastDisplayedSecRef.current = firstStep.duration;
      setRemainingPhaseSeconds(firstStep.duration);
    }
  }, [pauseSession]);

  /**
   * Switches active technique and optionally begins playback immediately
   * without stale-closure timeout races.
   */
  const selectTechnique = useCallback(
    (tech: Technique, customCycles?: number, autoStart = false) => {
      isRunningRef.current = false;
      setIsRunning(false);
      audioEngine.stopAllSessionAudio();
      wakeLockManager.releaseLock();

      currentTechniqueRef.current = tech;
      setCurrentTechnique(tech);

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
      stepTimeAccumRef.current = 0;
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
        lastDisplayedSecRef.current = firstStep.duration;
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
    stepTimeAccumRef.current = 0;
    prepPreCuePlayedRef.current = false;
    currentStepIndexRef.current = 0;
    setCurrentStepIndex(0);
    const firstStep = currentTechniqueRef.current.steps[0];
    currentPhaseRef.current = firstStep.type;
    setCurrentPhase(firstStep.type);
    liveProgressRef.current = 0;
    setPhaseProgress(0);
    lastDisplayedSecRef.current = firstStep.duration;
    setRemainingPhaseSeconds(firstStep.duration);
    triggerStepSensoryCues(firstStep);
  }, [triggerStepSensoryCues]);

  const setTargetCycles = useCallback((cycles: number) => {
    sessionTargetCyclesRef.current = cycles;
    setSessionTargetCycles(cycles);
    saveTechniqueCyclePreference(currentTechniqueRef.current.id, cycles);
  }, []);

  /**
   * Ensures a safe fallback technique is loaded when the safety filter is enabled while idle.
   */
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
    sessionTargetCycles,
    isRunning,
    currentStepIndex,
    currentPhase,
    phaseProgress,
    liveProgressRef,
    remainingPhaseSeconds,
    completedCycles,
    isCompleted,
    startSession,
    pauseSession,
    resetSession,
    selectTechnique,
    skipPrep,
    setTargetCycles,
    enforceSafetyFilter,
  };
}
