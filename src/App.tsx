import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Sparkles, X, PanelLeftClose, PanelRightClose,
} from 'lucide-react';
import {
  Technique,
  AppSettings,
  UserStats,
  OutcomeCategory,
  AppView,
  LungProfile,
  BreathHoldRecord,
  BreathHoldTestMode,
  BreathworkPlaylist,
  SessionCheckIn,
  SessionRecord,
  FeatureGuideId,
} from './types/breathwork';
import { DEFAULT_TECHNIQUES } from './data/techniques';
import { DEFAULT_PLAYLISTS } from './data/playlists';
import { audioEngine } from './audio/audioEngine';
import {
  loadSettings,
  saveSettings,
  loadCustomTechniques,
  saveCustomTechniques,
  getAllTechniques,
  loadCustomPlaylists,
  saveCustomPlaylists,
  loadUserStats,
  saveUserStats,
  sanitizeSettings,
  loadLungProfile,
  saveLungProfile,
  loadBreathHoldRecords,
  saveBreathHoldRecords,
  recordBreathHoldTest,
  deleteBreathHoldRecord,
  saveCyclePreferences,
  loadLastTechniqueId,
} from './utils/storage';
import { cloudSync } from './services/cloudSyncService';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useBreathSession } from './hooks/useBreathSession';
import { useFocusTrap } from './hooks/useFocusTrap';
import { useAnimatedPresence } from './hooks/useAnimatedPresence';
import { useZenMode } from './hooks/useZenMode';
import { useAppKeyboardShortcuts } from './hooks/useAppKeyboardShortcuts';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppHeader } from './components/AppHeader';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PracticeStage } from './components/PracticeStage';
import { AuthModal } from './components/AuthModal';
import { CustomPatternStudio } from './components/CustomPatternStudio';
import { TechniqueInfoModal } from './components/TechniqueInfoModal';
import { CycleConfigModal } from './components/CycleConfigModal';
import { MoodRecommenderModal } from './components/MoodRecommenderModal';
import { PlaylistsModal } from './components/PlaylistsModal';
import { BreathHoldTestModal } from './components/BreathHoldTestModal';
import { FeatureInfoModal } from './components/FeatureInfoModal';
import { ExploreBento } from './components/ExploreBento';
import { ControlsBento } from './components/ControlsBento';
import { InsightsView } from './components/InsightsView';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';

function MainApp() {
  const { user, migrationMessage, clearMigrationMessage, registerCloudDataHandler } = useAuth();

  // Persistent sanctuary state
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [userStats, setUserStats] = useState<UserStats>(loadUserStats);
  const [lungProfile, setLungProfile] = useState<LungProfile>(loadLungProfile);
  const [breathHoldRecords, setBreathHoldRecords] = useState<BreathHoldRecord[]>(loadBreathHoldRecords);
  const [allTechniques, setAllTechniques] = useState<Technique[]>(() =>
    getAllTechniques(settings.safetyFilter)
  );
  const [customTechniques, setCustomTechniques] = useState<Technique[]>(loadCustomTechniques);
  const [customPlaylists, setCustomPlaylists] = useState<BreathworkPlaylist[]>(loadCustomPlaylists);

  // Navigation & layout state
  const [activeView, setActiveView] = useState<AppView>('practice');
  const [selectedOutcome, setSelectedOutcome] = useState<OutcomeCategory>('all');
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [isFullscreenPractice, setIsFullscreenPractice] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Mobile overlays & modals
  const [showHamburger, setShowHamburger] = useState(false);
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [showPatternStudio, setShowPatternStudio] = useState(false);
  const [editingCustomTechnique, setEditingCustomTechnique] = useState<Technique | null>(null);
  const [showCycleConfig, setShowCycleConfig] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showMoodRecommender, setShowMoodRecommender] = useState(false);
  const [showPlaylistsModal, setShowPlaylistsModal] = useState(false);
  const [showBreathHoldModal, setShowBreathHoldModal] = useState(false);
  const [activeFeatureGuideId, setActiveFeatureGuideId] = useState<FeatureGuideId | null>(null);
  const [infoModalTechnique, setInfoModalTechnique] = useState<Technique | null>(null);

  const mobileControlsRef = useRef<HTMLDivElement>(null);
  const {
    shouldRender: shouldRenderMobileControls,
    isClosing: isClosingMobileControls,
  } = useAnimatedPresence(showMobileControls, 190);
  useFocusTrap(showMobileControls, mobileControlsRef, () => setShowMobileControls(false));

  // Refs synced for async callbacks
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const userRef = useRef(user);
  userRef.current = user;

  // Initial technique restored from last active practice selection
  const initialTechnique = useMemo(() => {
    const lastId = loadLastTechniqueId();
    if (lastId) {
      const match = allTechniques.find(t => t.id === lastId);
      if (match) return match;
    }
    return allTechniques[0] || DEFAULT_TECHNIQUES[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSessionRecorded = useCallback((session: SessionRecord, updatedStats: UserStats) => {
    setUserStats(updatedStats);
    const activeUser = userRef.current;
    if (activeUser && !activeUser.isGuest) {
      cloudSync.syncCompletedSession(session, updatedStats);
    }
  }, []);

  const handleCheckInUpdated = useCallback(
    (sessionId: string, checkIn: SessionCheckIn, updatedStats: UserStats) => {
      setUserStats(updatedStats);
      const activeUser = userRef.current;
      if (activeUser && !activeUser.isGuest) {
        cloudSync.syncSessionCheckIn(sessionId, checkIn);
      }
    },
    []
  );

  // Extracted 60fps wall-clock breathwork timing & playback engine
  const {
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
  } = useBreathSession({
    settings,
    allTechniques,
    initialTechnique,
    onSessionRecorded: handleSessionRecorded,
    onCheckInUpdated: handleCheckInUpdated,
  });

  // Extracted Zen mode inactivity monitor
  const { isZenDimmed, resetZenTimer } = useZenMode({
    isRunning,
    activeView,
  });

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
      if (data.cyclePreferences) {
        saveCyclePreferences(data.cyclePreferences);
      }
      if (data.customTechniques) {
        setCustomTechniques(data.customTechniques);
        saveCustomTechniques(data.customTechniques);
      }
      if (data.customPlaylists) {
        setCustomPlaylists(data.customPlaylists);
        saveCustomPlaylists(data.customPlaylists);
      }
      setAllTechniques(getAllTechniques(nextSafetyFilter));
      if (data.stats) {
        setUserStats(data.stats);
        saveUserStats(data.stats);
      }
      if (data.lungProfile) {
        setLungProfile(data.lungProfile);
        saveLungProfile(data.lungProfile);
      }
      if (data.breathHoldRecords) {
        setBreathHoldRecords(data.breathHoldRecords);
        saveBreathHoldRecords(data.breathHoldRecords);
      }
    });
    return unregister;
  }, [registerCloudDataHandler]);

  // Refresh technique list when safetyFilter changes
  useEffect(() => {
    const updatedList = getAllTechniques(settings.safetyFilter);
    setAllTechniques(updatedList);
    enforceSafetyFilter(updatedList);
  }, [settings.safetyFilter, enforceSafetyFilter]);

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
        el.requestFullscreen().catch(() => {});
      }
    } catch {
      // Graceful viewport fullscreen fallback inside restricted iframes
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

  // Settings updater with Cloud Sync
  const handleUpdateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      setSettings(prev => {
        const updated = { ...prev, ...partial };
        saveSettings(updated);
        if (partial.audioGuidance && partial.audioGuidance !== 'silent' && !isRunning) {
          audioEngine.playPhaseCue(partial.audioGuidance, 'inhale', 'none');
        }
        if (user && !user.isGuest) {
          cloudSync.syncSettings(updated);
        }
        return updated;
      });
    },
    [user, isRunning]
  );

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

  const hasBlockingModalOpen = Boolean(
    infoModalTechnique ||
      showCycleConfig ||
      showPatternStudio ||
      showAuthModal ||
      showMoodRecommender ||
      showPlaylistsModal ||
      showMobileControls ||
      showBreathHoldModal ||
      activeFeatureGuideId
  );

  useAppKeyboardShortcuts({
    activeView,
    allTechniques,
    currentTechniqueId: currentTechnique.id,
    isRunning,
    isFullscreenPractice,
    hasBlockingModalOpen,
    startSession,
    pauseSession,
    resetSession,
    selectTechnique,
    enterFullscreenPractice,
    exitFullscreenPractice,
    toggleLeftPanel: () => setIsLeftPanelOpen(prev => !prev),
    toggleRightPanel: () => setIsRightPanelOpen(prev => !prev),
    toggleMute,
  });

  const handleSaveCustomPattern = (newPattern: Technique) => {
    const exists = customTechniques.some(t => t.id === newPattern.id);
    const updated = exists
      ? customTechniques.map(t => (t.id === newPattern.id ? newPattern : t))
      : [newPattern, ...customTechniques];
    setCustomTechniques(updated);
    saveCustomTechniques(updated);
    setAllTechniques(getAllTechniques(settings.safetyFilter));
    selectTechnique(newPattern);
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
      selectTechnique(refreshed[0] || DEFAULT_TECHNIQUES[0]);
    }
    if (user && !user.isGuest) {
      cloudSync.deleteCustomTechnique(id);
    }
  };

  const handleSaveCustomPlaylist = (playlist: BreathworkPlaylist) => {
    const exists = customPlaylists.some(p => p.id === playlist.id);
    const updated = exists
      ? customPlaylists.map(p => (p.id === playlist.id ? playlist : p))
      : [playlist, ...customPlaylists];
    setCustomPlaylists(updated);
    saveCustomPlaylists(updated);
    if (user && !user.isGuest) {
      cloudSync.syncCustomPlaylist(playlist);
    }
  };

  const handleDeleteCustomPlaylist = (id: string) => {
    const updated = customPlaylists.filter(p => p.id !== id);
    setCustomPlaylists(updated);
    saveCustomPlaylists(updated);
    if (user && !user.isGuest) {
      cloudSync.deleteCustomPlaylist(id);
    }
  };

  const cyclePrepDuration = () => {
    const options = [0, 3, 5, 10];
    const currentIndex = options.indexOf(settings.prepDuration);
    const nextDuration = options[(currentIndex + 1) % options.length];
    handleUpdateSettings({ prepDuration: nextDuration, prepCountdown: nextDuration > 0 });
  };

  const handleDataRefresh = useCallback(() => {
    const loadedSettings = loadSettings();
    setUserStats(loadUserStats());
    setSettings(loadedSettings);
    setCustomTechniques(loadCustomTechniques());
    setCustomPlaylists(loadCustomPlaylists());
    setLungProfile(loadLungProfile());
    setBreathHoldRecords(loadBreathHoldRecords());
    setAllTechniques(getAllTechniques(loadedSettings.safetyFilter));
  }, []);

  // Breath Hold Lab handlers
  const handleUpdateLungProfile = useCallback(
    (profile: LungProfile) => {
      const saved = saveLungProfile(profile);
      setLungProfile(saved);
      if (user && !user.isGuest) {
        cloudSync.syncLungProfile(saved);
      }
    },
    [user]
  );

  const handleSaveBreathHoldRecord = useCallback(
    (mode: BreathHoldTestMode, durationSeconds: number, notes?: string): BreathHoldRecord => {
      const { record, allRecords } = recordBreathHoldTest(mode, durationSeconds, lungProfile, notes);
      setBreathHoldRecords(allRecords);
      if (user && !user.isGuest) {
        cloudSync.syncBreathHoldRecord(record);
      }
      return record;
    },
    [lungProfile, user]
  );

  const handleDeleteBreathHoldRecord = useCallback(
    (id: string) => {
      const updated = deleteBreathHoldRecord(id);
      setBreathHoldRecords(updated);
      if (user && !user.isGuest) {
        cloudSync.deleteBreathHoldRecordFromCloud(id);
      }
    },
    [user]
  );

  const handleStartRecommendedTechniqueById = useCallback(
    (techniqueId: string) => {
      const match =
        allTechniques.find(t => t.id === techniqueId) ||
        DEFAULT_TECHNIQUES.find(t => t.id === techniqueId);
      if (match) {
        selectTechnique(match, undefined, true);
        setActiveView('practice');
      }
    },
    [allTechniques, selectTechnique]
  );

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

  const filteredTechniques =
    selectedOutcome === 'all'
      ? allTechniques
      : allTechniques.filter(t => t.outcomes?.includes(selectedOutcome));

  const allPlaylists = useMemo(() => {
    const combined = [...DEFAULT_PLAYLISTS, ...customPlaylists];
    return settings.safetyFilter
      ? combined.filter(p => p.intensity !== 'intense')
      : combined;
  }, [customPlaylists, settings.safetyFilter]);

  const allUnfilteredTechniques = useMemo(
    () => [...DEFAULT_TECHNIQUES, ...customTechniques],
    [customTechniques]
  );

  // Collapse desktop side columns too when Zen mode dims during idle practice
  const showLeftPane = isLeftPanelOpen && !isZenDimmed;
  const showRightPane = isRightPanelOpen && !isZenDimmed;

  const renderPracticeStage = (fullscreenMode: boolean) => (
    <PracticeStage
      fullscreenMode={fullscreenMode}
      currentTechnique={currentTechnique}
      effectiveSteps={effectiveSteps}
      currentRampSeconds={currentRampSeconds}
      sessionTargetCycles={sessionTargetCycles}
      activePlaylist={activePlaylist}
      playlistStageIndex={playlistStageIndex}
      isRunning={isRunning}
      currentStepIndex={currentStepIndex}
      currentPhase={currentPhase}
      phaseProgress={phaseProgress}
      liveProgressRef={liveProgressRef}
      remainingPhaseSeconds={remainingPhaseSeconds}
      completedCycles={completedCycles}
      isCompleted={isCompleted}
      isZenDimmed={isZenDimmed}
      isMuted={isMuted}
      isLeftPanelOpen={isLeftPanelOpen}
      isRightPanelOpen={isRightPanelOpen}
      settings={settings}
      preCheckIn={preCheckIn}
      onSetPreCheckIn={setPreCheckIn}
      postCheckInSubmitted={postCheckInSubmitted}
      onSubmitPostCheckIn={submitPostCheckIn}
      onUserInteraction={resetZenTimer}
      onOpenLeftPanel={() => setIsLeftPanelOpen(true)}
      onOpenRightPanel={() => setIsRightPanelOpen(true)}
      onOpenInfoModal={(tech) => setInfoModalTechnique(tech)}
      onOpenFeatureInfo={setActiveFeatureGuideId}
      onOpenCycleConfig={() => setShowCycleConfig(true)}
      onOpenPlaylists={() => setShowPlaylistsModal(true)}
      onToggleAutoRamp={() => handleUpdateSettings({ autoRampEnabled: !settings.autoRampEnabled })}
      onCyclePrepDuration={cyclePrepDuration}
      onSkipPrep={skipPrep}
      onStartSession={startSession}
      onPauseSession={pauseSession}
      onResetSession={resetSession}
      onEnterFullscreen={enterFullscreenPractice}
      onExitFullscreen={exitFullscreenPractice}
      onToggleMute={toggleMute}
    />
  );

  return (
    <div className="relative flex flex-col w-full h-[100dvh] min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink-primary)] overflow-hidden select-none">
      <OfflineIndicator />

      {/* Cloud Migration Notice */}
      {migrationMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 py-2 px-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] text-xs text-[var(--ink-primary)] flex items-center gap-2 shadow-[var(--shadow-elevated)] animate-fade-scale">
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
          <AppHeader
            activeView={activeView}
            isZenDimmed={isZenDimmed}
            onSelectView={setActiveView}
            onOpenHamburger={() => setShowHamburger(true)}
            onOpenMobileControls={() => setShowMobileControls(true)}
            onOpenAuthModal={() => setShowAuthModal(true)}
            onDataRestored={handleDataRefresh}
          />

          {/* MAIN WORKSPACE BODY */}
          {activeView === 'practice' && (
            <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
              {/* Desktop Left Split Pane: Explore Bento (collapses smoothly during idle Zen mode) */}
              <aside
                aria-label="Explore breathwork routines"
                className={`hidden lg:flex flex-col border-r border-[var(--border-hairline)] bg-[var(--surface)]/55 backdrop-blur-sm shadow-[var(--shadow-card)] transition-all duration-700 ease-apple overflow-hidden shrink-0 ${
                  showLeftPane
                    ? 'w-[276px] xl:w-[356px] opacity-100'
                    : 'w-0 opacity-0 border-r-0 pointer-events-none'
                }`}
              >
                <div className="w-[276px] xl:w-[356px] h-full flex flex-col p-3.5 xl:p-4 min-h-0">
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
                      onSelectTechnique={tech => selectTechnique(tech)}
                      onOpenInfoModal={tech => setInfoModalTechnique(tech)}
                      onOpenPatternStudio={() => {
                        setEditingCustomTechnique(null);
                        setShowPatternStudio(true);
                      }}
                      onEditCustomTechnique={tech => {
                        setEditingCustomTechnique(tech);
                        setShowPatternStudio(true);
                      }}
                      onOpenMoodRecommender={() => setShowMoodRecommender(true)}
                      onOpenPlaylists={() => setShowPlaylistsModal(true)}
                      onOpenBreathHoldTest={() => setShowBreathHoldModal(true)}
                      onOpenFeatureInfo={setActiveFeatureGuideId}
                    />
                  </div>
                </div>
              </aside>

              {/* Center Practice Stage */}
              <main className="flex-1 flex flex-col min-w-0 min-h-0">
                {renderPracticeStage(false)}
              </main>

              {/* Desktop Right Split Pane: Controls & Quick Summary (collapses smoothly during idle Zen mode) */}
              <aside
                aria-label="Controls and audio preferences"
                className={`hidden lg:flex flex-col border-l border-[var(--border-hairline)] bg-[var(--surface)]/55 backdrop-blur-sm shadow-[var(--shadow-card)] transition-all duration-700 ease-apple overflow-hidden shrink-0 ${
                  showRightPane
                    ? 'w-[276px] xl:w-[356px] opacity-100'
                    : 'w-0 opacity-0 border-l-0 pointer-events-none'
                }`}
              >
                <div className="w-[276px] xl:w-[356px] h-full flex flex-col p-3.5 xl:p-4 min-h-0">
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
                      isRunning={isRunning}
                      onUpdateSettings={handleUpdateSettings}
                      onOpenFeatureInfo={setActiveFeatureGuideId}
                      onDataResetOrImported={handleDataRefresh}
                    />
                  </div>
                </div>
              </aside>
            </div>
          )}

          {activeView === 'explore' && (
            <main className="flex-1 flex flex-col min-h-0 overflow-hidden animate-fade-scale">
              <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-6 flex-1 flex flex-col min-h-0">
                <div className="shrink-0 mb-2.5 sm:mb-4 flex flex-wrap items-end justify-between gap-2 sm:gap-3">
                  <div>
                    <h1 className="text-lg sm:text-3xl font-serif-display font-bold text-[var(--ink-primary)] tracking-tight">
                      Explore Breathwork Library
                    </h1>
                    <p className="text-[11.5px] sm:text-sm text-[var(--ink-secondary)] mt-0.5 sm:mt-1">
                      Select any routine to load it on the Practice Stage, or use the Mood Recommender for a tailored pick.
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-6">
                  <ExploreBento
                    techniques={filteredTechniques}
                    currentTechnique={currentTechnique}
                    selectedOutcome={selectedOutcome}
                    onSelectOutcome={setSelectedOutcome}
                    outcomeCountMap={outcomeCountMap}
                    onSelectTechnique={tech => {
                      selectTechnique(tech);
                      setActiveView('practice');
                    }}
                    onOpenInfoModal={tech => setInfoModalTechnique(tech)}
                    onOpenPatternStudio={() => {
                      setEditingCustomTechnique(null);
                      setShowPatternStudio(true);
                    }}
                    onEditCustomTechnique={tech => {
                      setEditingCustomTechnique(tech);
                      setShowPatternStudio(true);
                    }}
                    onOpenMoodRecommender={() => setShowMoodRecommender(true)}
                    onOpenPlaylists={() => setShowPlaylistsModal(true)}
                    onOpenBreathHoldTest={() => setShowBreathHoldModal(true)}
                    onOpenFeatureInfo={setActiveFeatureGuideId}
                  />
                </div>
              </div>
            </main>
          )}

          {activeView === 'insights' && (
            <main className="flex-1 overflow-y-auto no-scrollbar animate-fade-scale">
              <InsightsView
                stats={userStats}
                dailyGoalMinutes={settings.dailyGoalMinutes}
                graceDayEnabled={settings.graceDayEnabled}
                customTechniquesCount={customTechniques.length}
                lungProfile={lungProfile}
                breathHoldRecords={breathHoldRecords}
                onUpdateLungProfile={handleUpdateLungProfile}
                onDeleteBreathHoldRecord={handleDeleteBreathHoldRecord}
                onStartRecommendedTechnique={handleStartRecommendedTechniqueById}
                onOpenBreathHoldTest={() => setShowBreathHoldModal(true)}
                onOpenFeatureInfo={setActiveFeatureGuideId}
                onStartPractice={() => setActiveView('practice')}
                onOpenPatternStudio={() => {
                  setEditingCustomTechnique(null);
                  setShowPatternStudio(true);
                }}
              />
            </main>
          )}

          <MobileBottomNav
            activeView={activeView}
            isZenDimmed={isZenDimmed}
            onSelectView={setActiveView}
            onOpenHamburger={() => setShowHamburger(true)}
            onOpenControls={() => setShowMobileControls(true)}
          />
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
        onOpenPatternStudio={() => {
          setEditingCustomTechnique(null);
          setShowPatternStudio(true);
        }}
        onOpenPlaylists={() => setShowPlaylistsModal(true)}
        onOpenBreathHoldTest={() => setShowBreathHoldModal(true)}
        onEnterFullscreen={enterFullscreenPractice}
        onOpenAuthModal={() => setShowAuthModal(true)}
        onDataRestored={handleDataRefresh}
      />

      {/* MOBILE / TABLET UNIFIED CONTROLS SHEET */}
      {shouldRenderMobileControls && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4 ${
            isClosingMobileControls ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
          }`}
          onClick={() => setShowMobileControls(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Controls and audio preferences"
        >
          <div
            ref={mobileControlsRef}
            tabIndex={-1}
            onClick={e => e.stopPropagation()}
            className={`w-full sm:max-w-lg max-h-[86dvh] overflow-y-auto no-scrollbar rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-elevated)] p-4 sm:p-5 focus:outline-none ${
              isClosingMobileControls ? 'animate-sheet-out' : 'animate-sheet-in'
            }`}
          >
            <div className="flex items-center justify-between pb-2.5 sm:pb-3.5 mb-3 sm:mb-4 border-b border-[var(--border-hairline)]">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                  Controls &amp; Audio
                </h2>
                <p className="text-[11px] sm:text-xs text-[var(--ink-secondary)]">
                  Customize soundscape, theme, and session mechanics
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileControls(false)}
                aria-label="Close controls"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ControlsBento
              settings={settings}
              technique={currentTechnique}
              isRunning={isRunning}
              onUpdateSettings={handleUpdateSettings}
              onOpenFeatureInfo={setActiveFeatureGuideId}
              onDataResetOrImported={handleDataRefresh}
            />
          </div>
        </div>
      )}

      {/* MODALS (kept mounted for smooth symmetric entrance & exit animations) */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onDataRestored={handleDataRefresh}
      />

      <CustomPatternStudio
        isOpen={showPatternStudio}
        onClose={() => {
          setShowPatternStudio(false);
          setEditingCustomTechnique(null);
        }}
        onSavePattern={handleSaveCustomPattern}
        existingCustoms={customTechniques}
        builtInPresets={DEFAULT_TECHNIQUES}
        initialEditingTechnique={editingCustomTechnique}
        onDeletePattern={handleDeleteCustomPattern}
      />

      <PlaylistsModal
        isOpen={showPlaylistsModal}
        playlists={allPlaylists}
        techniques={allUnfilteredTechniques}
        activePlaylistId={activePlaylist?.id}
        onClose={() => setShowPlaylistsModal(false)}
        onStartPlaylist={(pl) => {
          startPlaylist(pl, true);
          setActiveView('practice');
        }}
        onSaveCustomPlaylist={handleSaveCustomPlaylist}
        onDeleteCustomPlaylist={handleDeleteCustomPlaylist}
        onOpenFeatureInfo={setActiveFeatureGuideId}
      />

      <CycleConfigModal
        isOpen={showCycleConfig}
        technique={currentTechnique}
        currentCycles={sessionTargetCycles}
        onSetCycles={setTargetCycles}
        onClose={() => setShowCycleConfig(false)}
      />

      <MoodRecommenderModal
        isOpen={showMoodRecommender}
        techniques={allTechniques}
        onClose={() => setShowMoodRecommender(false)}
        onSelectAndStart={(tech, cycles, suggestedPreCheckIn) => {
          if (suggestedPreCheckIn) {
            setPreCheckIn(suggestedPreCheckIn);
          }
          selectTechnique(tech, cycles, true);
          setActiveView('practice');
        }}
        onOpenInfoModal={(tech) => setInfoModalTechnique(tech)}
      />

      <TechniqueInfoModal
        technique={infoModalTechnique}
        onClose={() => setInfoModalTechnique(null)}
        onSelectAndStart={(tech, customCycles) => {
          selectTechnique(tech, customCycles, true);
          setActiveView('practice');
        }}
      />

      <BreathHoldTestModal
        isOpen={showBreathHoldModal}
        lungProfile={lungProfile}
        onUpdateProfile={handleUpdateLungProfile}
        onSaveRecord={handleSaveBreathHoldRecord}
        onStartRecommendedTechnique={handleStartRecommendedTechniqueById}
        onOpenFeatureInfo={setActiveFeatureGuideId}
        onViewInsights={() => setActiveView('insights')}
        onClose={() => setShowBreathHoldModal(false)}
      />

      <FeatureInfoModal
        guideId={activeFeatureGuideId}
        onClose={() => setActiveFeatureGuideId(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
