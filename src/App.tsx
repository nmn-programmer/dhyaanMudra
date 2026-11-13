import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play, Pause, RotateCcw, Sliders, Info, CheckCircle2,
  Repeat, Sparkles, Timer, X, Menu, Maximize2, Minimize2,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen,
  Volume2, VolumeX, BarChart3, Compass, Wind
} from 'lucide-react';
import {
  Technique, BreathPhaseType, AppSettings, UserStats, OutcomeCategory, AppView
} from './types/breathwork';
import { DEFAULT_TECHNIQUES } from './data/techniques';
import { audioEngine } from './audio/audioEngine';
import { triggerHaptic } from './utils/haptics';
import { wakeLockManager } from './utils/wakeLock';
import {
  loadSettings, saveSettings, loadCustomTechniques, saveCustomTechniques,
  getAllTechniques, loadUserStats, saveUserStats, recordSessionCompletion,
  loadCyclePreferences, saveTechniqueCyclePreference, sanitizeSettings
} from './utils/storage';
import { cloudSync } from './services/cloudSyncService';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { UserAuthChip } from './components/UserAuthChip';
import { BreathVisualizer } from './components/BreathVisualizer';
import { CustomPatternStudio } from './components/CustomPatternStudio';
import { TechniqueInfoModal } from './components/TechniqueInfoModal';
import { CycleConfigModal } from './components/CycleConfigModal';
import { ExploreBento } from './components/ExploreBento';
import { ControlsBento } from './components/ControlsBento';
import { InsightsView } from './components/InsightsView';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DhyaanMudraLogo } from './components/DhyaanMudraLogo';

function MainApp() {
  const { user, migrationMessage, clearMigrationMessage, registerCloudDataHandler } = useAuth();

  // Persistent state
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [userStats, setUserStats] = useState<UserStats>(loadUserStats);
  const [allTechniques, setAllTechniques] = useState<Technique[]>(() => getAllTechniques(settings.safetyFilter));
  const [customTechniques, setCustomTechniques] = useState<Technique[]>(loadCustomTechniques);

  // Navigation & layout state
  const [activeView, setActiveView] = useState<AppView>('practice');
  const [selectedOutcome, setSelectedOutcome] = useState<OutcomeCategory>('all');
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [isFullscreenPractice, setIsFullscreenPractice] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Mobile overlays
  const [showHamburger, setShowHamburger] = useState(false);
  const [showMobileControls, setShowMobileControls] = useState(false);

  // Modals
  const [showPatternStudio, setShowPatternStudio] = useState(false);
  const [showCycleConfig, setShowCycleConfig] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [infoModalTechnique, setInfoModalTechnique] = useState<Technique | null>(null);

  // Active technique & cycle target
  const [currentTechnique, setCurrentTechnique] = useState<Technique>(() => {
    const list = getAllTechniques(settings.safetyFilter);
    return list[0] || DEFAULT_TECHNIQUES[0];
  });
  const [sessionTargetCycles, setSessionTargetCycles] = useState<number>(() => {
    const prefs = loadCyclePreferences();
    return prefs.techniqueCyclePreferences[currentTechnique.id] !== undefined
      ? prefs.techniqueCyclePreferences[currentTechnique.id]
      : (currentTechnique.defaultCycles || 6);
  });

  // Session playback state
  const [isRunning, setIsRunning] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentPhase, setCurrentPhase] = useState<BreathPhaseType>(
    settings.prepDuration > 0 ? 'prep' : currentTechnique.steps[0].type
  );
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [remainingPhaseSeconds, setRemainingPhaseSeconds] = useState(
    settings.prepDuration > 0 ? settings.prepDuration : currentTechnique.steps[0].duration
  );
  const [completedCycles, setCompletedCycles] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  // Zen inactivity dimmer during active practice
  const [isZenDimmed, setIsZenDimmed] = useState(false);
  const zenTimerRef = useRef<number | null>(null);

  // Timing & refs for zero-closure drift
  const lastTickTimeRef = useRef<number>(0);
  const stepTimeAccumRef = useRef<number>(0);
  const prepPreCuePlayedRef = useRef<boolean>(false);
  const isRunningRef = useRef(isRunning);
  const currentStepIndexRef = useRef(currentStepIndex);
  const currentTechniqueRef = useRef(currentTechnique);
  const sessionTargetCyclesRef = useRef(sessionTargetCycles);
  const completedCyclesRef = useRef(completedCycles);
  const settingsRef = useRef(settings);

  isRunningRef.current = isRunning;
  currentStepIndexRef.current = currentStepIndex;
  currentTechniqueRef.current = currentTechnique;
  sessionTargetCyclesRef.current = sessionTargetCycles;
  completedCyclesRef.current = completedCycles;
  settingsRef.current = settings;

  // Apply dual theme class + theme-color meta tag
  useEffect(() => {
    const isDark = settings.themeMode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#06130d' : '#eef4ef');
    }
  }, [settings.themeMode]);

  // Register cloud pull handler with AuthContext
  useEffect(() => {
    const unregister = registerCloudDataHandler((data) => {
      let nextSafetyFilter = settingsRef.current.safetyFilter;
      if (data.settings) {
        const sanitized = sanitizeSettings(data.settings);
        nextSafetyFilter = sanitized.safetyFilter;
        setSettings(sanitized);
        saveSettings(sanitized);
      }
      if (data.customTechniques) {
        setCustomTechniques(data.customTechniques);
        saveCustomTechniques(data.customTechniques);
      }
      setAllTechniques(getAllTechniques(nextSafetyFilter));
      if (data.stats) {
        setUserStats(data.stats);
        saveUserStats(data.stats);
      }
    });
    return unregister;
  }, [registerCloudDataHandler]);

  // Refresh technique list when safetyFilter changes
  useEffect(() => {
    const updatedList = getAllTechniques(settings.safetyFilter);
    setAllTechniques(updatedList);
    if (
      settings.safetyFilter &&
      currentTechniqueRef.current.intensity === 'intense' &&
      !isRunningRef.current &&
      updatedList.length > 0
    ) {
      const safeFallback = updatedList[0];
      setCurrentTechnique(safeFallback);
      const prefs = loadCyclePreferences();
      setSessionTargetCycles(
        prefs.techniqueCyclePreferences[safeFallback.id] !== undefined
          ? prefs.techniqueCyclePreferences[safeFallback.id]
          : (safeFallback.defaultCycles || 6)
      );
      setCurrentStepIndex(0);
      setPhaseProgress(0);
      setCompletedCycles(0);
      setIsCompleted(false);
      stepTimeAccumRef.current = 0;
      const prepSecs = settingsRef.current.prepDuration;
      if (prepSecs > 0) {
        setCurrentPhase('prep');
        setRemainingPhaseSeconds(prepSecs);
      } else {
        setCurrentPhase(safeFallback.steps[0].type);
        setRemainingPhaseSeconds(safeFallback.steps[0].duration);
      }
    }
  }, [settings.safetyFilter]);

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

  // Native Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreenPractice(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const enterFullscreenPractice = useCallback(() => {
    setActiveView('practice');
    setIsFullscreenPractice(true);
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen().catch(() => {
          // Graceful fallback: viewport overlay still enters full-screen mode cleanly
        });
      }
    } catch {
      // Safe fallback inside restricted iframes
    }
  }, []);

  const exitFullscreenPractice = useCallback(() => {
    setIsFullscreenPractice(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Safe ignore
    }
  }, []);

  // Zen inactivity monitor
  const resetZenTimer = useCallback(() => {
    setIsZenDimmed(false);
    if (zenTimerRef.current) {
      window.clearTimeout(zenTimerRef.current);
    }
    if (isRunning) {
      zenTimerRef.current = window.setTimeout(() => {
        setIsZenDimmed(true);
      }, 4000);
    }
  }, [isRunning]);

  useEffect(() => {
    if (isRunning) {
      resetZenTimer();
    } else {
      setIsZenDimmed(false);
      if (zenTimerRef.current) {
        window.clearTimeout(zenTimerRef.current);
      }
    }
    return () => {
      if (zenTimerRef.current) window.clearTimeout(zenTimerRef.current);
    };
  }, [isRunning, resetZenTimer]);

  // Settings updater with Cloud Sync
  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...partial };
      saveSettings(updated);
      if (partial.audioGuidance && partial.audioGuidance !== 'silent' && !isRunningRef.current) {
        audioEngine.playPhaseCue(partial.audioGuidance, 'inhale', 'none');
      }
      if (user && !user.isGuest) {
        cloudSync.syncSettings(updated);
      }
      return updated;
    });
  }, [user]);

  const toggleTheme = useCallback(() => {
    handleUpdateSettings({
      themeMode: settingsRef.current.themeMode === 'dark' ? 'light' : 'dark',
    });
  }, [handleUpdateSettings]);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  // Select technique
  const handleSelectTechnique = useCallback((tech: Technique, customCycles?: number) => {
    setIsRunning(false);
    audioEngine.stopAllSessionAudio();
    wakeLockManager.releaseLock();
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

    setSessionTargetCycles(targetCount);
    setCurrentStepIndex(0);
    setPhaseProgress(0);
    setCompletedCycles(0);
    setIsCompleted(false);
    stepTimeAccumRef.current = 0;
    prepPreCuePlayedRef.current = false;

    const firstStep = tech.steps[0];
    const prepSecs = settingsRef.current.prepDuration;
    if (prepSecs > 0) {
      setCurrentPhase('prep');
      setRemainingPhaseSeconds(prepSecs);
    } else {
      setCurrentPhase(firstStep.type);
      setRemainingPhaseSeconds(firstStep.duration);
    }
  }, []);

  const handleSetCycles = useCallback((cycles: number) => {
    setSessionTargetCycles(cycles);
    saveTechniqueCyclePreference(currentTechniqueRef.current.id, cycles);
  }, []);

  const triggerStepSensoryCues = useCallback((step: { type: BreathPhaseType; duration: number }) => {
    const voiceOpts = {
      target: currentTechniqueRef.current.target,
      pacing: settingsRef.current.voicePacing,
      volume: settingsRef.current.voiceVolume,
    };
    audioEngine.playPhaseCue(
      settingsRef.current.audioGuidance,
      step.type,
      settingsRef.current.voiceGuidance,
      voiceOpts
    );
    audioEngine.triggerAirflowPhase(step.type, step.duration, settingsRef.current.airflowBiofeedback);
    triggerHaptic(step.type, settingsRef.current.hapticsEnabled);
  }, []);

  const handleSkipPrep = useCallback(() => {
    if (currentPhase !== 'prep') return;
    stepTimeAccumRef.current = 0;
    prepPreCuePlayedRef.current = false;
    setCurrentStepIndex(0);
    const firstStep = currentTechniqueRef.current.steps[0];
    setCurrentPhase(firstStep.type);
    setRemainingPhaseSeconds(firstStep.duration);
    triggerStepSensoryCues(firstStep);
  }, [currentPhase, triggerStepSensoryCues]);

  const handleSessionComplete = useCallback(() => {
    setIsRunning(false);
    setIsCompleted(true);
    setCurrentPhase('complete');
    setPhaseProgress(1);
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
    setUserStats(updatedStats);

    if (user && !user.isGuest && updatedStats.history[0]) {
      cloudSync.syncCompletedSession(updatedStats.history[0], updatedStats);
    }
  }, [user]);

  // Main precision timing engine
  useEffect(() => {
    if (!isRunning) return;

    let animId: number;
    lastTickTimeRef.current = performance.now();

    const loop = (now: number) => {
      if (!isRunningRef.current) return;

      // Cap frame delta so sleeping tabs never fast-forward through cycles
      const dt = Math.min((now - lastTickTimeRef.current) / 1000, 0.25);
      lastTickTimeRef.current = now;

      if (currentPhase === 'prep') {
        const prepTotal = settingsRef.current.prepDuration || 3;
        stepTimeAccumRef.current += dt;
        const remaining = prepTotal - stepTimeAccumRef.current;
        setRemainingPhaseSeconds(Math.max(0, remaining));
        setPhaseProgress(Math.min(1, stepTimeAccumRef.current / prepTotal));

        if (remaining <= 1 && !prepPreCuePlayedRef.current) {
          prepPreCuePlayedRef.current = true;
          // Play acoustic pre-cue only at 1s so spoken voice isn't cut off when step 1 begins
          audioEngine.playPhaseCue(settingsRef.current.audioGuidance, 'inhale', 'none');
        }

        if (remaining <= 0) {
          stepTimeAccumRef.current = 0;
          prepPreCuePlayedRef.current = false;
          setCurrentStepIndex(0);
          const firstStep = currentTechniqueRef.current.steps[0];
          setCurrentPhase(firstStep.type);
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
      const progress = Math.min(1, stepTimeAccumRef.current / duration);
      const remaining = Math.max(0, duration - stepTimeAccumRef.current);

      setPhaseProgress(progress);
      setRemainingPhaseSeconds(remaining);

      if (stepTimeAccumRef.current >= duration) {
        stepTimeAccumRef.current = 0;
        const nextStepIdx = currentStepIndexRef.current + 1;

        if (nextStepIdx < currentTechniqueRef.current.steps.length) {
          currentStepIndexRef.current = nextStepIdx;
          setCurrentStepIndex(nextStepIdx);
          const nextStep = currentTechniqueRef.current.steps[nextStepIdx];
          setCurrentPhase(nextStep.type);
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
            setCurrentPhase(firstStep.type);
            setRemainingPhaseSeconds(firstStep.duration);
            triggerStepSensoryCues(firstStep);
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isRunning, currentPhase, handleSessionComplete, triggerStepSensoryCues]);

  const startSession = useCallback(() => {
    audioEngine.ensureRunning();
    if (isCompleted) {
      setCurrentStepIndex(0);
      setCompletedCycles(0);
      setIsCompleted(false);
      stepTimeAccumRef.current = 0;
      prepPreCuePlayedRef.current = false;
    }

    const prepSecs = settingsRef.current.prepDuration;
    if (prepSecs > 0 && completedCyclesRef.current === 0 && currentStepIndexRef.current === 0 && currentPhase !== 'prep') {
      setCurrentPhase('prep');
      setRemainingPhaseSeconds(prepSecs);
      stepTimeAccumRef.current = 0;
      prepPreCuePlayedRef.current = false;
      if (settingsRef.current.voiceGuidance !== 'none') {
        audioEngine.playPhaseCue('silent', 'prep', settingsRef.current.voiceGuidance, {
          target: currentTechniqueRef.current.target,
          pacing: settingsRef.current.voicePacing,
          volume: settingsRef.current.voiceVolume,
        });
      }
    } else if (currentPhase === 'prep') {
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
    setIsRunning(true);
    if (!sessionStartTime) setSessionStartTime(Date.now());
  }, [isCompleted, currentPhase, sessionStartTime, triggerStepSensoryCues]);

  const pauseSession = useCallback(() => {
    setIsRunning(false);
    audioEngine.stopAllSessionAudio();
    wakeLockManager.releaseLock();
  }, []);

  const resetSession = useCallback(() => {
    pauseSession();
    audioEngine.stopAllSessionAudio();
    setCurrentStepIndex(0);
    setCompletedCycles(0);
    setPhaseProgress(0);
    setIsCompleted(false);
    stepTimeAccumRef.current = 0;
    prepPreCuePlayedRef.current = false;

    const prepSecs = settingsRef.current.prepDuration;
    if (prepSecs > 0) {
      setCurrentPhase('prep');
      setRemainingPhaseSeconds(prepSecs);
    } else {
      const firstStep = currentTechniqueRef.current.steps[0];
      setCurrentPhase(firstStep.type);
      setRemainingPhaseSeconds(firstStep.duration);
    }
  }, [pauseSession]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      // Don't hijack shortcuts if a modal dialog is open (let modal handle Escape)
      if (infoModalTechnique || showCycleConfig || showPatternStudio || showAuthModal) {
        return;
      }

      if (e.key === 'Escape' && isFullscreenPractice) {
        e.preventDefault();
        exitFullscreenPractice();
      } else if (e.code === 'Space' && activeView === 'practice') {
        e.preventDefault();
        if (isRunningRef.current) {
          pauseSession();
        } else {
          startSession();
        }
      } else if ((e.key === 'r' || e.key === 'R') && activeView === 'practice') {
        e.preventDefault();
        resetSession();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (isFullscreenPractice) {
          exitFullscreenPractice();
        } else {
          enterFullscreenPractice();
        }
      } else if (e.key === '[' && activeView === 'practice' && !isFullscreenPractice) {
        e.preventDefault();
        setIsLeftPanelOpen(prev => !prev);
      } else if (e.key === ']' && activeView === 'practice' && !isFullscreenPractice) {
        e.preventDefault();
        setIsRightPanelOpen(prev => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && activeView === 'practice') {
        e.preventDefault();
        const available = allTechniques;
        const currentIdx = available.findIndex(t => t.id === currentTechniqueRef.current.id);
        if (currentIdx !== -1 && available.length > 0) {
          let nextIdx = e.key === 'ArrowRight' ? currentIdx + 1 : currentIdx - 1;
          if (nextIdx >= available.length) nextIdx = 0;
          if (nextIdx < 0) nextIdx = available.length - 1;
          handleSelectTechnique(available[nextIdx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeView,
    allTechniques,
    enterFullscreenPractice,
    exitFullscreenPractice,
    handleSelectTechnique,
    infoModalTechnique,
    isFullscreenPractice,
    pauseSession,
    resetSession,
    showAuthModal,
    showCycleConfig,
    showPatternStudio,
    startSession,
    toggleMute,
  ]);

  const handleSaveCustomPattern = (newPattern: Technique) => {
    const updated = [newPattern, ...customTechniques];
    setCustomTechniques(updated);
    saveCustomTechniques(updated);
    setAllTechniques(getAllTechniques(settings.safetyFilter));
    handleSelectTechnique(newPattern);
    if (user && !user.isGuest) {
      cloudSync.syncCustomTechnique(newPattern);
    }
  };

  const handleDeleteCustomPattern = (id: string) => {
    const updated = customTechniques.filter(t => t.id !== id);
    setCustomTechniques(updated);
    saveCustomTechniques(updated);
    const refreshed = getAllTechniques(settings.safetyFilter);
    setAllTechniques(refreshed);
    if (currentTechnique.id === id) {
      handleSelectTechnique(refreshed[0] || DEFAULT_TECHNIQUES[0]);
    }
    if (user && !user.isGuest) {
      cloudSync.deleteCustomTechnique(id);
    }
  };

  const cyclePrepDuration = () => {
    const options = [0, 3, 5, 10];
    const currentIndex = options.indexOf(settings.prepDuration);
    const nextDuration = options[(currentIndex + 1) % options.length];
    handleUpdateSettings({ prepDuration: nextDuration, prepCountdown: nextDuration > 0 });
  };

  const handleDataRefresh = () => {
    const loadedSettings = loadSettings();
    setUserStats(loadUserStats());
    setSettings(loadedSettings);
    setCustomTechniques(loadCustomTechniques());
    setAllTechniques(getAllTechniques(loadedSettings.safetyFilter));
  };

  // Outcome filter calculations
  const outcomeCountMap: Record<OutcomeCategory, number> = {
    all: allTechniques.length,
    sleep: allTechniques.filter(t => t.outcomes?.includes('sleep')).length,
    calm: allTechniques.filter(t => t.outcomes?.includes('calm')).length,
    focus: allTechniques.filter(t => t.outcomes?.includes('focus')).length,
    coherence: allTechniques.filter(t => t.outcomes?.includes('coherence')).length,
    energy: allTechniques.filter(t => t.outcomes?.includes('energy')).length,
    capacity: allTechniques.filter(t => t.outcomes?.includes('capacity')).length,
  };

  const filteredTechniques = selectedOutcome === 'all'
    ? allTechniques
    : allTechniques.filter(t => t.outcomes?.includes(selectedOutcome));

  // Visual cue text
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

  // Shared Practice Stage inner renderer (normal & fullscreen)
  const renderPracticeStage = (fullscreenMode: boolean) => (
    <div
      onClick={resetZenTimer}
      onMouseMove={fullscreenMode ? resetZenTimer : undefined}
      className="relative flex-1 flex flex-col justify-between h-full w-full min-h-0 overflow-hidden"
    >
      {/* Stage Top Bar */}
      {fullscreenMode ? (
        <div
          className={`w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe flex items-center justify-between gap-3 transition-opacity duration-500 shrink-0 ${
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
                toggleMute();
              }}
              aria-label={isMuted ? 'Unmute audio guidance' : 'Mute audio guidance'}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--surface)]/80 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 text-xs font-medium transition"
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
                exitFullscreenPractice();
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[var(--surface)]/85 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--ink-primary)] flex items-center gap-1.5 text-xs font-semibold transition"
            >
              <Minimize2 className="w-4 h-4 text-[var(--accent)]" />
              <span>Exit Full Screen</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`w-full max-w-2xl mx-auto px-4 pt-3 sm:pt-4 flex items-center justify-between gap-2 transition-opacity duration-500 shrink-0 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Left split-pane reopen toggle (desktop when closed) */}
          <div className="hidden lg:flex items-center">
            {!isLeftPanelOpen && (
              <button
                type="button"
                onClick={() => setIsLeftPanelOpen(true)}
                title="Open Explore pane ([)"
                className="min-h-[34px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 transition"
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
              onClick={() => setInfoModalTechnique(currentTechnique)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[var(--surface-hover)] flex items-center gap-2 text-left transition min-w-0"
              title="View routine science and pacing"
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
              onClick={() => setShowCycleConfig(true)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[var(--surface-hover)] flex items-center gap-1.5 text-xs font-mono tabular-nums text-[var(--accent-ink)] whitespace-nowrap transition shrink-0"
              title="Configure target cycles"
            >
              <Repeat className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{sessionTargetCycles > 0 ? `${sessionTargetCycles}c` : 'Open'}</span>
            </button>

            <button
              type="button"
              onClick={cyclePrepDuration}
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
                onClick={() => setIsRightPanelOpen(true)}
                title="Open Controls pane (])"
                className="min-h-[34px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5 transition"
              >
                <span>Controls</span>
                <PanelRightOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Center Visualizer Stage */}
      <section className="relative flex-1 flex flex-col items-center justify-center px-4 w-full max-w-2xl mx-auto min-h-0">
        <BreathVisualizer
          phase={currentPhase}
          phaseProgress={phaseProgress}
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
          onOpenCycleConfig={() => setShowCycleConfig(true)}
          onSkipPrep={handleSkipPrep}
        />

        {isCompleted && (
          <div className="mt-2 p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] text-center max-w-xs sm:max-w-sm shadow-[var(--shadow-card)] animate-fade-scale z-30">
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
                onClick={resetSession}
                className="flex-1 min-h-[38px] py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] text-xs sm:text-sm font-medium transition"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={startSession}
                className="flex-1 min-h-[38px] py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold transition shadow-sm"
              >
                Repeat
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Primary Transport Bar */}
      <footer
        className={`w-full max-w-xl mx-auto px-4 pb-safe flex flex-col items-center gap-2 transition-opacity duration-500 shrink-0 ${
          isZenDimmed ? 'opacity-25 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="flex items-center justify-center gap-3.5 sm:gap-5 py-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetSession();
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
                pauseSession();
              } else {
                startSession();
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
                setInfoModalTechnique(currentTechnique);
              }}
              aria-label="Routine details"
              title="Science & Cycle Configuration"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)]"
            >
              <Info className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                enterFullscreenPractice();
              }}
              aria-label="Enter full-screen practice mode"
              title="Full-Screen Practice (F)"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] flex items-center justify-center active:scale-90 transition shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Clean helper caption */}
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

  return (
    <div className="relative flex flex-col w-full h-[100dvh] min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink-primary)] overflow-hidden select-none">
      {/* Offline banner */}
      <OfflineIndicator />

      {/* Cloud Migration Notice */}
      {migrationMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 py-2 px-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] text-xs text-[var(--ink-primary)] flex items-center gap-2 shadow-xl animate-fade-scale">
          <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span>{migrationMessage}</span>
          <button
            type="button"
            onClick={clearMigrationMessage}
            aria-label="Dismiss notification"
            className="ml-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* DEDICATED FULL-SCREEN PRACTICE MODE */}
      {isFullscreenPractice ? (
        <div className="fixed inset-0 z-40 bg-[var(--canvas)] flex flex-col">
          {renderPracticeStage(true)}
        </div>
      ) : (
        <>
          {/* DECLUTTERED RESPONSIVE TOP HEADER */}
          <header
            className={`w-full border-b border-[var(--border-hairline)] bg-[var(--surface)]/85 backdrop-blur-md z-30 shrink-0 transition-opacity duration-500 ${
              activeView === 'practice' && isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            {/* Mobile (<md): Spacious 3-slot balanced bar (Menu | Centered Brand | Controls) */}
            <div className="md:hidden px-3.5 h-14 grid grid-cols-[40px_1fr_40px] items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHamburger(true)}
                aria-label="Open navigation menu"
                className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveView('practice')}
                className="flex items-center justify-center gap-2 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <DhyaanMudraLogo size={28} className="rounded-lg shrink-0" />
                <span className="text-base font-bold tracking-tight text-[var(--ink-primary)] font-serif-display whitespace-nowrap">
                  Dhyaan Mudra
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowMobileControls(true)}
                aria-label="Open Controls and Voice"
                className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition"
              >
                <Sliders className="w-4 h-4 text-[var(--accent)]" />
              </button>
            </div>

            {/* Mobile (<md) Clean Tab Strip */}
            <div className="md:hidden px-3.5 pb-2.5">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                {(
                  [
                    { id: 'practice', label: 'Practice' },
                    { id: 'explore', label: 'Explore' },
                    { id: 'insights', label: 'Insights' },
                  ] as { id: AppView; label: string }[]
                ).map(tab => {
                  const active = activeView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveView(tab.id)}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        active
                          ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tablet (md to <lg): Flex justify-between — Menu+Brand | Segmented Nav | Controls */}
            {/* Desktop (lg+): Mathematical 3-column centering — Brand | Segmented Nav | Account */}
            <div className="hidden md:flex lg:grid max-w-[1600px] mx-auto px-5 lg:px-6 h-15 lg:h-16 items-center justify-between lg:grid-cols-[1fr_auto_1fr] gap-4">
              {/* Left Zone */}
              <div className="flex items-center gap-2.5 justify-self-start min-w-0">
                <button
                  type="button"
                  onClick={() => setShowHamburger(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('practice')}
                  className="flex items-center gap-2.5 text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <DhyaanMudraLogo size={34} className="rounded-xl shrink-0" />
                  <span className="text-lg lg:text-xl font-bold tracking-tight text-[var(--ink-primary)] font-serif-display whitespace-nowrap">
                    Dhyaan Mudra
                  </span>
                </button>
              </div>

              {/* Center Zone: Truly Centered Segmented Control */}
              <nav
                aria-label="Primary sections"
                className="flex items-center p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] justify-self-center"
              >
                {(
                  [
                    { id: 'practice', label: 'Practice', icon: <Wind className="w-3.5 h-3.5" /> },
                    { id: 'explore', label: 'Explore', icon: <Compass className="w-3.5 h-3.5" /> },
                    { id: 'insights', label: 'Insights', icon: <BarChart3 className="w-3.5 h-3.5" /> },
                  ] as { id: AppView; label: string; icon: React.ReactNode }[]
                ).map(tab => {
                  const active = activeView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveView(tab.id)}
                      className={`min-h-[34px] px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-150 ${
                        active
                          ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <span className={active ? 'text-[var(--accent)]' : ''}>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Right Zone: Controls on Tablet, Account Chip only on Desktop */}
              <div className="flex items-center justify-self-end shrink-0">
                <div className="lg:hidden">
                  <button
                    type="button"
                    onClick={() => setShowMobileControls(true)}
                    aria-label="Open Controls and Voice"
                    className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition"
                  >
                    <Sliders className="w-4 h-4 text-[var(--accent)]" />
                  </button>
                </div>

                <div className="hidden lg:block">
                  <UserAuthChip onOpenAuthModal={() => setShowAuthModal(true)} />
                </div>
              </div>
            </div>
          </header>

          {/* MAIN WORKSPACE BODY */}
          {activeView === 'practice' && (
            <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
              {/* Desktop Left Split Pane: Explore Bento */}
              <aside
                aria-label="Explore breathwork routines"
                className={`hidden lg:flex flex-col border-r border-[var(--border-hairline)] bg-[var(--surface)]/55 backdrop-blur-sm transition-all duration-300 ease-apple overflow-hidden shrink-0 ${
                  isLeftPanelOpen ? 'w-[340px] xl:w-[376px] opacity-100' : 'w-0 opacity-0 border-r-0 pointer-events-none'
                }`}
              >
                <div className="w-[340px] xl:w-[376px] h-full flex flex-col p-4 min-h-0">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-hairline)] shrink-0">
                    <div>
                      <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                        Explore Routines
                      </h2>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {allTechniques.length} guided protocols
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsLeftPanelOpen(false)}
                      title="Collapse Explore panel ([)"
                      aria-label="Collapse Explore panel"
                      className="w-8 h-8 rounded-lg hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition"
                    >
                      <PanelLeftClose className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 min-h-0">
                    <ExploreBento
                      compact
                      techniques={filteredTechniques}
                      currentTechnique={currentTechnique}
                      selectedOutcome={selectedOutcome}
                      onSelectOutcome={setSelectedOutcome}
                      outcomeCountMap={outcomeCountMap}
                      onSelectTechnique={tech => handleSelectTechnique(tech)}
                      onOpenInfoModal={tech => setInfoModalTechnique(tech)}
                      onOpenPatternStudio={() => setShowPatternStudio(true)}
                    />
                  </div>
                </div>
              </aside>

              {/* Center Practice Stage */}
              <main className="flex-1 flex flex-col min-w-0 min-h-0">
                {renderPracticeStage(false)}
              </main>

              {/* Desktop Right Split Pane: Controls & Quick Summary */}
              <aside
                aria-label="Controls and audio preferences"
                className={`hidden lg:flex flex-col border-l border-[var(--border-hairline)] bg-[var(--surface)]/55 backdrop-blur-sm transition-all duration-300 ease-apple overflow-hidden shrink-0 ${
                  isRightPanelOpen ? 'w-[330px] xl:w-[368px] opacity-100' : 'w-0 opacity-0 border-l-0 pointer-events-none'
                }`}
              >
                <div className="w-[330px] xl:w-[368px] h-full flex flex-col p-4 min-h-0">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-hairline)] shrink-0">
                    <div>
                      <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                        Controls &amp; Audio
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('insights')}
                        className="text-xs font-mono tabular-nums text-[var(--accent-ink)] hover:underline"
                      >
                        {userStats.currentStreak}d streak · {userStats.totalSessions} sessions
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRightPanelOpen(false)}
                      title="Collapse Controls panel (])"
                      aria-label="Collapse Controls panel"
                      className="w-8 h-8 rounded-lg hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition"
                    >
                      <PanelRightClose className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar pr-0.5">
                    <ControlsBento
                      settings={settings}
                      technique={currentTechnique}
                      onUpdateSettings={handleUpdateSettings}
                      onDataResetOrImported={handleDataRefresh}
                    />
                  </div>
                </div>
              </aside>
            </div>
          )}

          {activeView === 'explore' && (
            <main className="flex-1 overflow-y-auto no-scrollbar animate-fade-scale">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 h-full flex flex-col">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-serif-display font-bold text-[var(--ink-primary)] tracking-tight">
                      Explore Breathwork Library
                    </h1>
                    <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                      Select any routine to load it on the Practice Stage, or inspect its physiological pacing.
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-h-0">
                  <ExploreBento
                    techniques={filteredTechniques}
                    currentTechnique={currentTechnique}
                    selectedOutcome={selectedOutcome}
                    onSelectOutcome={setSelectedOutcome}
                    outcomeCountMap={outcomeCountMap}
                    onSelectTechnique={tech => {
                      handleSelectTechnique(tech);
                      setActiveView('practice');
                    }}
                    onOpenInfoModal={tech => setInfoModalTechnique(tech)}
                    onOpenPatternStudio={() => setShowPatternStudio(true)}
                  />
                </div>
              </div>
            </main>
          )}

          {activeView === 'insights' && (
            <main className="flex-1 overflow-y-auto no-scrollbar animate-fade-scale">
              <InsightsView
                stats={userStats}
                onStartPractice={() => setActiveView('practice')}
                onOpenPatternStudio={() => setShowPatternStudio(true)}
              />
            </main>
          )}
        </>
      )}

      {/* MOBILE HAMBURGER DRAWER */}
      <HamburgerDrawer
        isOpen={showHamburger}
        onClose={() => setShowHamburger(false)}
        activeView={activeView}
        onSelectView={view => setActiveView(view)}
        themeMode={settings.themeMode}
        onToggleTheme={toggleTheme}
        onOpenControls={() => setShowMobileControls(true)}
        onOpenPatternStudio={() => setShowPatternStudio(true)}
        onEnterFullscreen={enterFullscreenPractice}
        onOpenAuthModal={() => setShowAuthModal(true)}
      />

      {/* MOBILE / TABLET UNIFIED CONTROLS SHEET */}
      {showMobileControls && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4"
          onClick={() => setShowMobileControls(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Controls and audio preferences"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-2xl p-5 animate-sheet-in"
          >
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[var(--border-hairline)]">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Controls &amp; Audio
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Customize soundscape, theme, and session mechanics
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileControls(false)}
                aria-label="Close controls"
                className="w-9 h-9 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ControlsBento
              settings={settings}
              technique={currentTechnique}
              onUpdateSettings={handleUpdateSettings}
              onDataResetOrImported={handleDataRefresh}
            />
          </div>
        </div>
      )}

      {/* MODALS */}
      {showAuthModal && (
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {showPatternStudio && (
        <CustomPatternStudio
          onClose={() => setShowPatternStudio(false)}
          onSavePattern={handleSaveCustomPattern}
          existingCustoms={customTechniques}
          onDeletePattern={handleDeleteCustomPattern}
        />
      )}

      {showCycleConfig && (
        <CycleConfigModal
          technique={currentTechnique}
          currentCycles={sessionTargetCycles}
          onSetCycles={handleSetCycles}
          onClose={() => setShowCycleConfig(false)}
        />
      )}

      {infoModalTechnique && (
        <TechniqueInfoModal
          technique={infoModalTechnique}
          onClose={() => setInfoModalTechnique(null)}
          onSelectAndStart={(tech, customCycles) => {
            handleSelectTechnique(tech, customCycles);
            setActiveView('practice');
            setTimeout(() => startSession(), 100);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
