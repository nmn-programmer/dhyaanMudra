import { useEffect, useRef, useState } from 'react';

/**
 * Keeps a modal, drawer, or popover mounted briefly while its exit animation finishes.
 */
export function useAnimatedPresence(isOpen: boolean, exitDurationMs = 190) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      return;
    }

    if (!shouldRender) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || exitDurationMs <= 0) {
      setShouldRender(false);
      setIsClosing(false);
      return;
    }

    setIsClosing(true);
    const timer = window.setTimeout(() => {
      setShouldRender(false);
      setIsClosing(false);
    }, exitDurationMs);

    return () => window.clearTimeout(timer);
  }, [isOpen, exitDurationMs, shouldRender]);

  return { shouldRender, isClosing };
}

/**
 * Retains the last non-null modal payload while an animated close transition plays out.
 */
export function useRetainedValue<T>(value: T | null): T | null {
  const retainedRef = useRef<T | null>(value);
  if (value !== null) {
    retainedRef.current = value;
  }
  return value ?? retainedRef.current;
}
