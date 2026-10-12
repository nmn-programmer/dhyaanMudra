import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, Pause, RotateCcw, Sliders, Award, Plus, Info, 
  CheckCircle2, ShieldAlert, Repeat, Sparkles, Timer, X
} from 'lucide-react';
import { 
  Technique, BreathPhaseType, AppSettings, UserStats, OutcomeCategory
} from './types/breathwork';
import { DEFAULT_TECHNIQUES } from './data/techniques';
import { audioEngine } from './audio/audioEngine';
import { triggerHaptic } from './utils/haptics';
import { wakeLockManager } from './utils/wakeLock';
import { 
  loadSettings, saveSettings, loadCustomTechniques, saveCustomTechniques,
  getAllTechniques, loadUserStats, recordSessionCompletion,
  loadCyclePreferences, saveTechniqueCyclePreference
} from './utils/storage';
import { cloudSync } from './services/cloudSyncService';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { UserAuthChip } from './components/UserAuthChip';
import { BreathVisualizer } from './components/BreathVisualizer';
import { SettingsDrawer } from './components/SettingsDrawer';
import { StatsDrawer } from './components/StatsDrawer';
import { CustomPatternStudio } from './components/CustomPatternStudio';
import { TechniqueInfoModal } from './components/TechniqueInfoModal';
import { CycleConfigModal } from './components/CycleConfigModal';
import { OutcomeSelector } from './components/OutcomeSelector';
import { DesktopLeftPanel } from './components/desktop/DesktopLeftPanel';
import { DesktopRightPanel } from './components/desktop/DesktopRightPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

function MainApp() {
  const { user, migrationMessage, clearMigrationMessage } = useAuth();

  // App settings & persistence
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [userStats, setUserStats] = useState<UserStats>(loadUserStats);
  const [allTechniques, setAllTechniques] = useState<Technique[]>(() => getAllTechniques(settings.safetyFilter));
  const [customTechniques, setCustomTechniques] = useState<Technique[]>(loadCustomTechniques);

  // Outcome filter state
  const [selectedOutcome, setSelectedOutcome] = useState<OutcomeCategory>('all');

  // Desktop Collapsible Panels State
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);

  // Active technique & customizable target cycles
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

  // Session state
  const [isRunning, setIsRunning] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentPhase, setCurrentPhase] = useState<BreathPhaseType>(settings.prepDuration > 0 ? 'prep' : 'inhale');
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [remainingPhaseSeconds, setRemainingPhaseSeconds] = useState(settings.prepDuration > 0 ? settings.prepDuration : 4);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  // Modals & Drawers
  const [showSettings, setShowSettings] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showPatternStudio, setShowPatternStudio] = useState(false);
  const [showCycleConfig, setShowCycleConfig] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [infoModalTechnique, setInfoModalTechnique] = useState<Technique | null>(null);

  // Zen Mode (Inactivity fadeout after 4 seconds of stillness during active practice)
  const [isZenDimmed, setIsZenDimmed] = useState(false);
  const zenTimerRef = useRef<number | null>(null);

  // High precision animation and timing refs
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

  // Sync state when user logs in / pulls cloud data
  const handleCloudDataPulled = useCallback((data: { settings?: AppSettings; customTechniques?: Technique[]; stats?: UserStats }) => {
    if (data.settings) {
      setSettings(data.settings);
      saveSettings(data.settings);
    }
    if (data.customTechniques && data.customTechniques.length > 0) {
      setCustomTechniques(data.customTechniques);
      saveCustomTechniques(data.customTechniques);
      setAllTechniques(getAllTechniques(settings.safetyFilter));
    }
    if (data.stats) {
      setUserStats(data.stats);
    }
  }, [settings.safetyFilter]);

  // Refresh techniques on filter change
  useEffect(() => {
    setAllTechniques(getAllTechniques(settings.safetyFilter));
  }, [settings.safetyFilter]);

  // Ambient sound playback sync
  useEffect(() => {
    if (isRunning && settings.ambientSound !== 'none') {
      audioEngine.setAmbientSound(settings.ambientSound, settings.ambientVolume);
    } else {
      audioEngine.setAmbientSound('none');
    }
  }, [isRunning, settings.ambientSound, settings.ambientVolume]);

  // Screen Wake Lock sync
  useEffect(() => {
    if (isRunning && settings.wakeLockEnabled) {
      wakeLockManager.requestLock();
    } else {
      wakeLockManager.releaseLock();
    }
  }, [isRunning, settings.wakeLockEnabled]);

  // Zen Mode Inactivity Monitor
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

  // Settings update helper with Cloud Sync
  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    const updated = { ...settings, ...partial };
    setSettings(updated);
    saveSettings(updated);
    if (partial.audioGuidance && partial.audioGuidance !== 'silent' && !isRunningRef.current) {
      audioEngine.playPhaseCue(partial.audioGuidance, 'inhale');
    }
    if (user && !user.isGuest) {
      cloudSync.syncSettings(updated);
    }
  };

  // Switch Active Technique with per-technique preference memory
  const handleSelectTechnique = useCallback((tech: Technique, customCycles?: number) => {
    setIsRunning(false);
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

  // Update target cycles and remember for this technique
  const handleSetCycles = useCallback((cycles: number) => {
    setSessionTargetCycles(cycles);
    saveTechniqueCyclePreference(currentTechniqueRef.current.id, cycles);
  }, []);

  // Skip Prep Buffer handler
  const handleSkipPrep = useCallback(() => {
    if (currentPhase !== 'prep') return;
    stepTimeAccumRef.current = 0;
    prepPreCuePlayedRef.current = false;
    setCurrentStepIndex(0);
    const firstStep = currentTechniqueRef.current.steps[0];
    setCurrentPhase(firstStep.type);
    setRemainingPhaseSeconds(firstStep.duration);
    audioEngine.playPhaseCue(settingsRef.current.audioGuidance, firstStep.type);
    triggerHaptic(firstStep.type, settingsRef.current.hapticsEnabled);
  }, [currentPhase]);

  // Session Complete Handler with Cloud Sync
  const handleSessionComplete = useCallback(() => {
    setIsRunning(false);
    setIsCompleted(true);
    setCurrentPhase('complete');
    setPhaseProgress(1);
    setRemainingPhaseSeconds(0);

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

  // Main High-Precision Time Engine Loop
  useEffect(() => {
    if (!isRunning) return;

    let animId: number;
    lastTickTimeRef.current = performance.now();

    const loop = (now: number) => {
      if (!isRunningRef.current) return;

      const dt = (now - lastTickTimeRef.current) / 1000;
      lastTickTimeRef.current = now;

      // Handle prep countdown buffer
      if (currentPhase === 'prep') {
        const prepTotal = settingsRef.current.prepDuration || 3;
        stepTimeAccumRef.current += dt;
        const remaining = prepTotal - stepTimeAccumRef.current;
        setRemainingPhaseSeconds(Math.max(0, remaining));
        setPhaseProgress(Math.min(1, stepTimeAccumRef.current / prepTotal));

        // Pre-cue sound at 1s remaining
        if (remaining <= 1 && !prepPreCuePlayedRef.current) {
          prepPreCuePlayedRef.current = true;
          audioEngine.playPhaseCue(settingsRef.current.audioGuidance, 'inhale');
        }

        if (remaining <= 0) {
          stepTimeAccumRef.current = 0;
          prepPreCuePlayedRef.current = false;
          setCurrentStepIndex(0);
          const firstStep = currentTechniqueRef.current.steps[0];
          setCurrentPhase(firstStep.type);
          setRemainingPhaseSeconds(firstStep.duration);
          audioEngine.playPhaseCue(settingsRef.current.audioGuidance, firstStep.type);
          triggerHaptic(firstStep.type, settingsRef.current.hapticsEnabled);
        }
        animId = requestAnimationFrame(loop);
        return;
      }

      // Normal breathing phase execution
      const currentStep = currentTechniqueRef.current.steps[currentStepIndexRef.current];
      if (!currentStep) return;

      stepTimeAccumRef.current += dt;
      const duration = currentStep.duration;
      const progress = Math.min(1, stepTimeAccumRef.current / duration);
      const remaining = Math.max(0, duration - stepTimeAccumRef.current);

      setPhaseProgress(progress);
      setRemainingPhaseSeconds(remaining);

      // Phase step transition
      if (stepTimeAccumRef.current >= duration) {
        stepTimeAccumRef.current = 0;
        const nextStepIdx = currentStepIndexRef.current + 1;

        if (nextStepIdx < currentTechniqueRef.current.steps.length) {
          currentStepIndexRef.current = nextStepIdx;
          setCurrentStepIndex(nextStepIdx);
          const nextStep = currentTechniqueRef.current.steps[nextStepIdx];
          setCurrentPhase(nextStep.type);
          setRemainingPhaseSeconds(nextStep.duration);
          audioEngine.playPhaseCue(settingsRef.current.audioGuidance, nextStep.type);
          triggerHaptic(nextStep.type, settingsRef.current.hapticsEnabled);
        } else {
          // Cycle finished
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
            audioEngine.playPhaseCue(settingsRef.current.audioGuidance, firstStep.type);
            triggerHaptic(firstStep.type, settingsRef.current.hapticsEnabled);
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isRunning, currentPhase, handleSessionComplete]);

  // Start / Resume Practice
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
    } else if (currentPhase !== 'prep') {
      const activeStep = currentTechniqueRef.current.steps[currentStepIndexRef.current];
      if (activeStep) {
        audioEngine.playPhaseCue(settingsRef.current.audioGuidance, activeStep.type);
        triggerHaptic(activeStep.type, settingsRef.current.hapticsEnabled);
      }
    }

    lastTickTimeRef.current = performance.now();
    setIsRunning(true);
    if (!sessionStartTime) setSessionStartTime(Date.now());
  }, [isCompleted, currentPhase, sessionStartTime]);

  // Pause Practice
  const pauseSession = useCallback(() => {
    setIsRunning(false);
    wakeLockManager.releaseLock();
  }, []);

  // Reset Practice
  const resetSession = useCallback(() => {
    pauseSession();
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

  // Desktop Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (isRunningRef.current) {
          pauseSession();
        } else {
          startSession();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetSession();
      } else if (e.key === '[') {
        e.preventDefault();
        setIsLeftPanelOpen(prev => !prev);
      } else if (e.key === ']') {
        e.preventDefault();
        setIsRightPanelOpen(prev => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleUpdateSettings({
          audioGuidance: settingsRef.current.audioGuidance === 'silent' ? 'singing-bowl' : 'silent'
        });
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const available = allTechniques;
        const currentIdx = available.findIndex(t => t.id === currentTechniqueRef.current.id);
        if (currentIdx !== -1) {
          let nextIdx = e.key === 'ArrowRight' ? currentIdx + 1 : currentIdx - 1;
          if (nextIdx >= available.length) nextIdx = 0;
          if (nextIdx < 0) nextIdx = available.length - 1;
          handleSelectTechnique(available[nextIdx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [allTechniques, handleSelectTechnique, pauseSession, resetSession, startSession]);

  // Save Custom Pattern with Cloud Sync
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

  // Delete Custom Pattern with Cloud Sync
  const handleDeleteCustomPattern = (id: string) => {
    const updated = customTechniques.filter(t => t.id !== id);
    setCustomTechniques(updated);
    saveCustomTechniques(updated);
    setAllTechniques(getAllTechniques(settings.safetyFilter));
    if (currentTechnique.id === id) {
      handleSelectTechnique(DEFAULT_TECHNIQUES[0]);
    }

    if (user && !user.isGuest) {
      cloudSync.deleteCustomTechnique(id);
    }
  };

  // Toggle quick prep duration
  const cyclePrepDuration = () => {
    const options = [0, 3, 5, 10];
    const currentIndex = options.indexOf(settings.prepDuration);
    const nextDuration = options[(currentIndex + 1) % options.length];
    handleUpdateSettings({ prepDuration: nextDuration, prepCountdown: nextDuration > 0 });
  };

  // Outcome counts calculation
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

  // Visual cues text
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

  // Atmospheric background colors
  let bgClasses = 'bg-[#07080D]';
  let ambientGlowColor = 'radial-gradient(circle at 50% 45%, rgba(99, 102, 241, 0.12), transparent 75%)';

  if (settings.themeMode === 'oled') {
    bgClasses = 'bg-[#000000]';
    ambientGlowColor = 'none';
  } else if (currentTechnique.target === 'coherence') {
    bgClasses = 'bg-[#0A0D10]';
    ambientGlowColor = 'radial-gradient(circle at 50% 45%, rgba(45, 212, 191, 0.12), rgba(56, 189, 248, 0.05) 50%, transparent 80%)';
  } else if (currentTechnique.target === 'energy') {
    bgClasses = 'bg-[#0E0C0B]';
    ambientGlowColor = 'radial-gradient(circle at 50% 45%, rgba(251, 146, 60, 0.14), rgba(244, 63, 94, 0.04) 50%, transparent 80%)';
  }

  return (
    <div className={`relative flex flex-row w-full h-[100dvh] min-h-[100dvh] overflow-hidden select-none transition-colors duration-1000 ${bgClasses}`}>
      {/* Dynamic Atmospheric Ambient Glow */}
      <div 
        className="pointer-events-none absolute inset-0 transition-all duration-1000 z-0"
        style={{ background: ambientGlowColor }}
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />

      {/* Cloud Migration Success Toast */}
      {migrationMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 py-2 px-4 rounded-2xl bg-slate-900/95 border border-cyan-500/40 text-xs text-cyan-200 flex items-center gap-2 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-4">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{migrationMessage}</span>
          <button onClick={clearMigrationMessage} className="ml-1 text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* DESKTOP LEFT PANEL (Practice Library & Intention Studio) */}
      <DesktopLeftPanel
        isOpen={isLeftPanelOpen}
        onToggle={() => setIsLeftPanelOpen(prev => !prev)}
        selectedOutcome={selectedOutcome}
        onSelectOutcome={setSelectedOutcome}
        outcomeCountMap={outcomeCountMap}
        techniques={filteredTechniques}
        currentTechnique={currentTechnique}
        onSelectTechnique={handleSelectTechnique}
        onOpenPatternStudio={() => setShowPatternStudio(true)}
        onOpenInfoModal={tech => setInfoModalTechnique(tech)}
      />

      {/* CENTER FOCAL SANCTUARY */}
      <main 
        onClick={resetZenTimer}
        className="relative z-10 flex-1 flex flex-col justify-between h-full overflow-hidden transition-all duration-500"
      >
        {/* Top Header Bar */}
        <header className={`w-full max-w-5xl mx-auto px-4 sm:px-6 pt-safe flex items-center justify-between transition-opacity duration-700 shrink-0 ${
          isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}>
          {/* Brand & Status with ENLARGED TYPOGRAPHY */}
          <div className="flex items-center gap-3 sm:gap-3.5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-tr from-cyan-500/25 to-indigo-500/25 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shadow-md shadow-cyan-950/30">
              <span className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white font-serif-display">
                  Dhyaan Mudra
                </h1>
                <span className="text-[10px] sm:text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                  v2.4.0
                </span>
              </div>
              <div className="text-xs sm:text-sm text-slate-300 flex items-center gap-2 font-mono">
                <span className="capitalize font-medium text-cyan-200">{currentTechnique.target.replace('-', ' ')}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">{currentTechnique.name}</span>
                <span className="hidden sm:inline text-slate-500">·</span>
                <span className="hidden sm:inline text-slate-400">{currentTechnique.category}</span>
              </div>
            </div>
          </div>

          {/* Header Action Tools */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* User Profile / Cloud Sync Chip */}
            <UserAuthChip onOpenAuthModal={() => setShowAuthModal(true)} />

            <PWAInstallButton compact />

            {/* Mobile / Tablet Controls & Settings Quick Drawer Toggle */}
            <button
              onClick={() => setShowSettings(true)}
              title="Controls & Settings"
              className="lg:hidden w-10 h-10 rounded-full bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 flex items-center justify-center active:scale-95 transition"
            >
              <Sliders className="w-4 h-4 text-cyan-400" />
            </button>
          </div>
        </header>

        {/* Center Visualizer Breathing Stage */}
        <section className="relative flex-1 flex flex-col items-center justify-center px-4 w-full max-w-xl mx-auto my-auto min-h-0">
          {/* Active Technique Pill, Prep Buffer & Cycle Adjustment Triggers */}
          <div className={`mb-2 flex items-center gap-2 transition-opacity duration-700 ${
            isZenDimmed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}>
            <button
              onClick={() => setInfoModalTechnique(currentTechnique)}
              className="flex items-center gap-1.5 py-1 px-3.5 rounded-full bg-slate-900/70 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs md:text-sm transition active:scale-95 shadow-sm"
            >
              <span className="font-medium text-white">{currentTechnique.name}</span>
              <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            </button>

            {/* Preparation buffer quick-toggle chip */}
            <button
              onClick={cyclePrepDuration}
              className="flex items-center gap-1 py-1 px-2.5 rounded-full bg-slate-900/70 border border-slate-800 hover:border-slate-700 text-slate-300 text-[11px] md:text-xs font-mono transition active:scale-95 shadow-sm"
              title={`Prep Buffer: ${settings.prepDuration}s (Click to toggle)`}
            >
              <Timer className="w-3 h-3 text-cyan-400" />
              <span>{settings.prepDuration === 0 ? '0s' : `${settings.prepDuration}s`}</span>
            </button>

            {/* Quick cycle configurator trigger */}
            <button
              onClick={() => setShowCycleConfig(true)}
              className="flex items-center gap-1 py-1 px-2.5 rounded-full bg-slate-900/70 border border-slate-800 hover:border-slate-700 text-cyan-300 text-[11px] md:text-xs font-mono transition active:scale-95 shadow-sm"
              title="Adjust target cycles"
            >
              <Repeat className="w-3 h-3" />
              <span>{sessionTargetCycles > 0 ? `${sessionTargetCycles}c` : '∞'}</span>
            </button>
          </div>

          {/* HTML5 Canvas 2D Breath Visualizer with scaled typography */}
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
            isOled={settings.themeMode === 'oled'}
            onOpenCycleConfig={() => setShowCycleConfig(true)}
            onSkipPrep={handleSkipPrep}
          />

          {/* Completion Card */}
          {isCompleted && (
            <div className="mt-3 p-4 md:p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-cyan-500/30 text-center max-w-xs md:max-w-sm animate-in zoom-in-95 duration-300 shadow-xl shadow-cyan-950/20">
              <div className="w-9 h-9 md:w-11 md:h-11 mx-auto rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mb-1.5">
                <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6" />
              </div>
              <h3 className="text-sm md:text-base font-semibold text-white font-serif-display">Practice Complete</h3>
              <p className="text-xs md:text-sm text-slate-400 mt-0.5">
                Completed {completedCycles} cycles of {currentTechnique.name}.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={resetSession}
                  className="flex-1 py-1.5 md:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs md:text-sm font-medium transition"
                >
                  Reset
                </button>
                <button
                  onClick={startSession}
                  className="flex-1 py-1.5 md:py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs md:text-sm font-semibold transition"
                >
                  Repeat
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Bottom Interactive Area */}
        <footer className={`w-full max-w-xl mx-auto px-4 pb-safe flex flex-col gap-2.5 transition-opacity duration-700 shrink-0 ${
          isZenDimmed ? 'opacity-25 hover:opacity-100' : 'opacity-100'
        }`}>
          {/* Mobile-Only Outcome Selector & Quick Carousel (hidden on lg desktop since left panel has it) */}
          <div className="lg:hidden flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
              <span className="uppercase tracking-wider">What is your intention?</span>
              <button
                onClick={() => setShowPatternStudio(true)}
                className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Studio</span>
              </button>
            </div>
            <OutcomeSelector
              selectedOutcome={selectedOutcome}
              onSelectOutcome={setSelectedOutcome}
              countMap={outcomeCountMap}
            />

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {filteredTechniques.map(tech => {
                const isSelected = tech.id === currentTechnique.id;
                let dotColor = 'bg-cyan-400';
                if (tech.target === 'down-regulation') dotColor = 'bg-indigo-400';
                else if (tech.target === 'energy') dotColor = 'bg-amber-400';

                return (
                  <button
                    key={tech.id}
                    onClick={() => handleSelectTechnique(tech)}
                    className={`shrink-0 py-2 px-3 rounded-2xl border text-xs font-medium transition-all active:scale-95 flex items-center gap-2 ${
                      isSelected
                        ? 'bg-slate-800/90 border-cyan-400/80 text-white shadow-md shadow-cyan-950/20'
                        : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                    <span className="whitespace-nowrap">{tech.name}</span>
                    {tech.intensity === 'intense' && (
                      <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Interactive Controls (Play / Pause / Reset) */}
          <div className="flex items-center justify-center gap-4 py-1.5">
            {/* Reset Button */}
            <button
              onClick={resetSession}
              title="Reset practice (R)"
              className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center active:scale-90 transition shadow-sm"
            >
              <RotateCcw className="w-5 h-5 md:w-6 md:h-6" />
            </button>

            {/* Tactile Play / Pause Action Button */}
            <button
              onClick={isRunning ? pauseSession : startSession}
              title={isRunning ? 'Pause practice (Space)' : 'Start practice (Space)'}
              className={`w-16 h-16 sm:w-20 sm:h-20 md:w-22 md:h-22 rounded-full flex items-center justify-center shadow-xl active:scale-95 transition-all duration-300 ${
                isRunning
                  ? 'bg-slate-800/95 border border-slate-700 text-white shadow-slate-900/40'
                  : 'bg-gradient-to-tr from-cyan-500 to-indigo-500 text-slate-950 shadow-cyan-500/25 hover:opacity-95'
              }`}
            >
              {isRunning ? (
                <Pause className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 fill-current" />
              ) : (
                <Play className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 fill-current ml-1" />
              )}
            </button>

            {/* Science & Medical Info Trigger */}
            <button
              onClick={() => setInfoModalTechnique(currentTechnique)}
              title="View Science & Medical Mechanism"
              className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center active:scale-90 transition shadow-sm"
            >
              <Info className="w-5 h-5 md:w-6 md:h-6" />
            </button>
          </div>

          {/* Desktop hotkeys hint */}
          <div className="text-center text-[10px] md:text-xs text-slate-500 font-mono tracking-wider transition-opacity">
            <span className="hidden lg:inline">
              [Space] {isRunning ? 'Pause' : 'Play'} · [R] Reset · [← →] Switch Routine · [ [ ] ] Sidebars
            </span>
            <span className="lg:hidden uppercase">
              {isRunning ? (isZenDimmed ? 'Tap to wake controls' : 'Zen mode activates in 4s') : 'Select rhythm and begin'}
            </span>
          </div>
        </footer>
      </main>

      {/* DESKTOP RIGHT PANEL (Telemetry, Soundscape & Habits) */}
      <DesktopRightPanel
        isOpen={isRightPanelOpen}
        onToggle={() => setIsRightPanelOpen(prev => !prev)}
        technique={currentTechnique}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        stats={userStats}
        onOpenInfoModal={tech => setInfoModalTechnique(tech)}
        onOpenStats={() => setShowStats(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* Modals & Bottom Drawers */}
      {showAuthModal && (
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {showSettings && (
        <SettingsDrawer
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setShowSettings(false)}
          onOpenStats={() => {
            setShowSettings(false);
            setShowStats(true);
          }}
        />
      )}

      {showStats && (
        <StatsDrawer
          stats={userStats}
          onClose={() => setShowStats(false)}
          onRefreshData={() => {
            setUserStats(loadUserStats());
            setSettings(loadSettings());
            setCustomTechniques(loadCustomTechniques());
            setAllTechniques(getAllTechniques(settings.safetyFilter));
          }}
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
