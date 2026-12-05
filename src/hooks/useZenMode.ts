import { useCallback, useEffect, useRef, useState } from 'react';
import { AppView } from '../types/breathwork';

interface UseZenModeOptions {
  isRunning: boolean;
  activeView: AppView;
  delayMs?: number;
}

/**
 * Manages idle Zen Mode state: collapses side columns and chrome smoothly
 * after inactivity during active breathwork practice, waking immediately on input.
 */
export function useZenMode({
  isRunning,
  activeView,
  delayMs = 4000,
}: UseZenModeOptions) {
  const [isZenDimmed, setIsZenDimmed] = useState(false);
  const isZenDimmedRef = useRef(false);
  isZenDimmedRef.current = isZenDimmed;
  const zenTimerRef = useRef<number | null>(null);

  const resetZenTimer = useCallback(() => {
    if (isZenDimmedRef.current) {
      setIsZenDimmed(false);
    }
    if (zenTimerRef.current !== null) {
      window.clearTimeout(zenTimerRef.current);
      zenTimerRef.current = null;
    }
    if (isRunning && activeView === 'practice') {
      zenTimerRef.current = window.setTimeout(() => {
        setIsZenDimmed(true);
      }, delayMs);
    }
  }, [isRunning, activeView, delayMs]);

  useEffect(() => {
    if (isRunning && activeView === 'practice') {
      resetZenTimer();
      const handleWake = () => resetZenTimer();
      window.addEventListener('mousemove', handleWake, { passive: true });
      window.addEventListener('pointerdown', handleWake, { passive: true });
      window.addEventListener('keydown', handleWake);
      return () => {
        window.removeEventListener('mousemove', handleWake);
        window.removeEventListener('pointerdown', handleWake);
        window.removeEventListener('keydown', handleWake);
        if (zenTimerRef.current !== null) {
          window.clearTimeout(zenTimerRef.current);
          zenTimerRef.current = null;
        }
      };
    }

    setIsZenDimmed(false);
    if (zenTimerRef.current !== null) {
      window.clearTimeout(zenTimerRef.current);
      zenTimerRef.current = null;
    }
    return undefined;
  }, [isRunning, activeView, resetZenTimer]);

  return { isZenDimmed, resetZenTimer };
}
