import { describe, expect, it } from 'vitest';
import { BreathPhaseStep } from '../../types/breathwork';
import {
  advanceBreathClock,
  getRampIncrementSeconds,
  getRampedSteps,
} from '../breathClock';

const BOX_STEPS: BreathPhaseStep[] = [
  { type: 'inhale', label: 'Inhale', duration: 4 },
  { type: 'hold-in', label: 'Hold In', duration: 4 },
  { type: 'exhale', label: 'Exhale', duration: 4 },
  { type: 'hold-out', label: 'Hold Empty', duration: 4 },
];

describe('breathClock', () => {
  it('applies Progressive Auto-Ramp increments (+0.5s exhale/holds every 2 cycles, capped at +3s)', () => {
    expect(getRampIncrementSeconds(0, true)).toBe(0);
    expect(getRampIncrementSeconds(1, true)).toBe(0);
    expect(getRampIncrementSeconds(2, true)).toBe(0.5);
    expect(getRampIncrementSeconds(4, true)).toBe(1.0);
    expect(getRampIncrementSeconds(20, true)).toBe(3.0);
    expect(getRampIncrementSeconds(6, false)).toBe(0);

    const ramped = getRampedSteps(BOX_STEPS, 4, true);
    expect(ramped.map(s => s.duration)).toEqual([4.5, 5, 5, 5]);
  });

  it('keeps micro-inhales crisp while ramping exhales and holds', () => {
    const sigh: BreathPhaseStep[] = [
      { type: 'inhale', label: 'Primary', duration: 3 },
      { type: 'micro-inhale', label: 'Sniff', duration: 1.2 },
      { type: 'exhale', label: 'Sigh', duration: 6 },
    ];
    const ramped = getRampedSteps(sigh, 4, true);
    expect(ramped[0].duration).toBe(3.5);
    expect(ramped[1].duration).toBe(1.2);
    expect(ramped[2].duration).toBe(7.0);
  });

  it('catches up cleanly across multiple phases when tab/screen wakes after delay', () => {
    // Prep is 3s; elapsed is 12s -> 3s prep + 4s inhale + 4s hold-in + 1s into exhale
    const res = advanceBreathClock({
      phase: 'prep',
      stepIndex: 0,
      completedCycles: 0,
      targetCycles: 4,
      prepDuration: 3,
      phaseElapsedSec: 12,
      baseSteps: BOX_STEPS,
      autoRampEnabled: false,
    });

    expect(res.completed).toBe(false);
    expect(res.phase).toBe('exhale');
    expect(res.stepIndex).toBe(2);
    expect(res.phaseElapsedSec).toBe(1);
    expect(res.transitions.length).toBeGreaterThanOrEqual(3);
  });

  it('marks session complete once targetCycles are reached during catch-up', () => {
    // 1 cycle of 16s; advance 20s from inhale step 0
    const res = advanceBreathClock({
      phase: 'inhale',
      stepIndex: 0,
      completedCycles: 0,
      targetCycles: 1,
      prepDuration: 0,
      phaseElapsedSec: 20,
      baseSteps: BOX_STEPS,
      autoRampEnabled: false,
    });

    expect(res.completed).toBe(true);
    expect(res.phase).toBe('complete');
    expect(res.completedCycles).toBe(1);
  });
});
