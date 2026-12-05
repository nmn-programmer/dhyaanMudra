import { useEffect } from 'react';
import { AppView, Technique } from '../types/breathwork';

interface UseAppKeyboardShortcutsOptions {
  activeView: AppView;
  allTechniques: Technique[];
  currentTechniqueId: string;
  isFullscreenPractice: boolean;
  isRunning: boolean;
  hasBlockingModalOpen: boolean;
  startSession: () => void;
  pauseSession: () => void;
  resetSession: () => void;
  selectTechnique: (tech: Technique) => void;
  enterFullscreenPractice: () => void;
  exitFullscreenPractice: () => void;
  toggleLeftPanel: () => void;
  toggleRightPanel: () => void;
  toggleMute: () => void;
}

/**
 * Global keyboard shortcuts for Practice Stage transport, panel toggling, and navigation.
 */
export function useAppKeyboardShortcuts({
  activeView,
  allTechniques,
  currentTechniqueId,
  isFullscreenPractice,
  isRunning,
  hasBlockingModalOpen,
  startSession,
  pauseSession,
  resetSession,
  selectTechnique,
  enterFullscreenPractice,
  exitFullscreenPractice,
  toggleLeftPanel,
  toggleRightPanel,
  toggleMute,
}: UseAppKeyboardShortcutsOptions) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (hasBlockingModalOpen) {
        return;
      }

      if (e.key === 'Escape' && isFullscreenPractice) {
        e.preventDefault();
        exitFullscreenPractice();
      } else if (e.code === 'Space' && activeView === 'practice') {
        e.preventDefault();
        if (isRunning) {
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
        toggleLeftPanel();
      } else if (e.key === ']' && activeView === 'practice' && !isFullscreenPractice) {
        e.preventDefault();
        toggleRightPanel();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && activeView === 'practice') {
        e.preventDefault();
        const available = allTechniques;
        const currentIdx = available.findIndex(t => t.id === currentTechniqueId);
        if (currentIdx !== -1 && available.length > 0) {
          let nextIdx = e.key === 'ArrowRight' ? currentIdx + 1 : currentIdx - 1;
          if (nextIdx >= available.length) nextIdx = 0;
          if (nextIdx < 0) nextIdx = available.length - 1;
          selectTechnique(available[nextIdx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeView,
    allTechniques,
    currentTechniqueId,
    enterFullscreenPractice,
    exitFullscreenPractice,
    hasBlockingModalOpen,
    isFullscreenPractice,
    isRunning,
    pauseSession,
    resetSession,
    selectTechnique,
    startSession,
    toggleLeftPanel,
    toggleMute,
    toggleRightPanel,
  ]);
}
