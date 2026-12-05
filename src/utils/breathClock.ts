/**
 * Pure Breathwork Timing, Auto-Ramp ("Pace Ladder"), & Background Catch-Up State Machine
 * Deterministic, unit-testable domain logic used by `useBreathSession`.
 */

import { BreathPhaseStep, BreathPhaseType } from '../types/breathwork';

export function getRampIncrementSeconds(
  completedCycles: number,
  autoRampEnabled: boolean
): number {
  if (!autoRampEnabled || completedCycles < 2) return 0;
  return Math.min(3.0, Math.floor(completedCycles / 2) * 0.5);
}

/**
 * Computes progressive phase durations for a given cycle when Auto-Ramp is active.
 * Gently lengthens exhales and breath holds by +0.5s every 2 cycles (up to +3.0s)
 * and lightly eases inhalations (up to +1.0s) while keeping micro-inhales crisp.
 */
export function getRampedSteps(
  baseSteps: BreathPhaseStep[],
  completedCycles: number,
  autoRampEnabled: boolean
): BreathPhaseStep[] {
  const rampDelta = getRampIncrementSeconds(completedCycles, autoRampEnabled);
  if (rampDelta === 0) return baseSteps;

  return baseSteps.map(step => {
    if (step.type === 'micro-inhale') return step;
    if (step.type === 'inhale') {
      const inhaleDelta = Math.min(1.0, Number((rampDelta * 0.5).toFixed(1)));
      return { ...step, duration: Number((step.duration + inhaleDelta).toFixed(1)) };
    }
    return { ...step, duration: Number((step.duration + rampDelta).toFixed(1)) };
  });
}

export interface ClockAdvanceInput {
  phase: BreathPhaseType;
  stepIndex: number;
  completedCycles: number;
  targetCycles: number; // 0 = open continuous flow
  prepDuration: number;
  phaseElapsedSec: number;
  baseSteps: BreathPhaseStep[];
  autoRampEnabled: boolean;
}

export interface ClockTransitionEvent {
  kind: 'phase' | 'cycle' | 'complete';
  step?: BreathPhaseStep;
}

export interface ClockAdvanceResult {
  phase: BreathPhaseType;
  stepIndex: number;
  completedCycles: number;
  phaseElapsedSec: number;
  completed: boolean;
  transitions: ClockTransitionEvent[];
}

/**
 * Advances breathwork playback state given accumulated wall-clock seconds inside
 * the current phase. Supports arbitrary catch-up when a mobile screen wakes or a
 * background tab resumes after several seconds.
 */
export function advanceBreathClock(input: ClockAdvanceInput): ClockAdvanceResult {
  let phase = input.phase;
  let stepIndex = input.stepIndex;
  let completedCycles = input.completedCycles;
  let elapsed = Math.max(0, input.phaseElapsedSec);
  const transitions: ClockTransitionEvent[] = [];

  // Safety guard against malformed zero-duration patterns
  let safetyIterations = 0;
  while (safetyIterations < 200) {
    safetyIterations++;

    if (phase === 'complete') {
      return {
        phase: 'complete',
        stepIndex,
        completedCycles,
        phaseElapsedSec: 0,
        completed: true,
        transitions,
      };
    }

    if (phase === 'prep') {
      const prepDur = Math.max(0.5, input.prepDuration || 3);
      if (elapsed < prepDur) {
        return {
          phase,
          stepIndex,
          completedCycles,
          phaseElapsedSec: elapsed,
          completed: false,
          transitions,
        };
      }
      elapsed -= prepDur;
      stepIndex = 0;
      const firstStep = getRampedSteps(input.baseSteps, completedCycles, input.autoRampEnabled)[0];
      if (!firstStep) {
        return {
          phase: 'complete',
          stepIndex: 0,
          completedCycles,
          phaseElapsedSec: 0,
          completed: true,
          transitions: [...transitions, { kind: 'complete' }],
        };
      }
      phase = firstStep.type;
      transitions.push({ kind: 'phase', step: firstStep });
      continue;
    }

    const activeSteps = getRampedSteps(
      input.baseSteps,
      completedCycles,
      input.autoRampEnabled
    );
    const currentStep = activeSteps[stepIndex];
    if (!currentStep) {
      return {
        phase: 'complete',
        stepIndex: 0,
        completedCycles,
        phaseElapsedSec: 0,
        completed: true,
        transitions: [...transitions, { kind: 'complete' }],
      };
    }

    const stepDur = Math.max(0.5, currentStep.duration);
    if (elapsed < stepDur) {
      return {
        phase,
        stepIndex,
        completedCycles,
        phaseElapsedSec: elapsed,
        completed: false,
        transitions,
      };
    }

    elapsed -= stepDur;
    const nextIdx = stepIndex + 1;

    if (nextIdx < activeSteps.length) {
      stepIndex = nextIdx;
      const nextStep = activeSteps[nextIdx];
      phase = nextStep.type;
      transitions.push({ kind: 'phase', step: nextStep });
    } else {
      completedCycles += 1;
      transitions.push({ kind: 'cycle' });

      if (input.targetCycles > 0 && completedCycles >= input.targetCycles) {
        return {
          phase: 'complete',
          stepIndex: 0,
          completedCycles,
          phaseElapsedSec: 0,
          completed: true,
          transitions: [...transitions, { kind: 'complete' }],
        };
      }

      stepIndex = 0;
      const nextCycleFirstStep = getRampedSteps(
        input.baseSteps,
        completedCycles,
        input.autoRampEnabled
      )[0];
      phase = nextCycleFirstStep.type;
      transitions.push({ kind: 'phase', step: nextCycleFirstStep });
    }
  }

  return {
    phase,
    stepIndex,
    completedCycles,
    phaseElapsedSec: 0,
    completed: false,
    transitions,
  };
}
