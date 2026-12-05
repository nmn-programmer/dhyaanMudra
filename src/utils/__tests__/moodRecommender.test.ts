import { describe, expect, it } from 'vitest';
import { DEFAULT_TECHNIQUES } from '../../data/techniques';
import { recommendTechniques } from '../moodRecommender';

describe('moodRecommender', () => {
  it('filters out empty-stomach intense protocols when full-stomach condition is active', () => {
    const matches = recommendTechniques(DEFAULT_TECHNIQUES, {
      currentMood: 'tired',
      targetMood: 'energized',
      availableMinutes: 5,
      conditions: ['full-stomach'],
    });

    const ids = matches.map(m => m.technique.id);
    expect(ids).not.toContain('awakening-breath');
    expect(ids).not.toContain('tummo-power');
  });

  it('recommends anxiety-friendly down-regulating techniques when anxious', () => {
    const matches = recommendTechniques(DEFAULT_TECHNIQUES, {
      currentMood: 'anxious',
      targetMood: 'calm',
      availableMinutes: 3,
      conditions: ['beginner'],
    });

    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every(m => m.technique.intensity !== 'intense')).toBe(true);
    expect(['physiological-sigh', '4-7-8-relax', 'box-breathing', 'resonance-coherent', '7-11-calm']).toContain(
      matches[0].technique.id
    );
  });

  it('blocks energizing techniques at bedtime', () => {
    const matches = recommendTechniques(DEFAULT_TECHNIQUES, {
      currentMood: 'wired',
      targetMood: 'sleep',
      availableMinutes: 10,
      conditions: ['bedtime'],
    });

    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every(m => m.technique.target !== 'energy')).toBe(true);
  });
});
