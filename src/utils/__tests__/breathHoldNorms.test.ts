import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LUNG_PROFILE,
  evaluateBreathHold,
  getNormativeBands,
} from '../breathHoldNorms';

describe('breathHoldNorms', () => {
  it('classifies BOLT scores accurately for standard adult profiles', () => {
    const low = evaluateBreathHold('bolt', 10, DEFAULT_LUNG_PROFILE);
    expect(low.tier).toBe('building');
    expect(low.recommendedTechniqueId).toBe('buteyko-light');

    const fair = evaluateBreathHold('bolt', 20, DEFAULT_LUNG_PROFILE);
    expect(fair.tier).toBe('fair');

    const optimal = evaluateBreathHold('bolt', 32, DEFAULT_LUNG_PROFILE);
    expect(optimal.tier).toBe('good');

    const athletic = evaluateBreathHold('bolt', 45, DEFAULT_LUNG_PROFILE);
    expect(athletic.tier).toBe('athletic');
  });

  it('scales Max Hold expectations by age, gender, and activity level', () => {
    const youngAthleticMale = evaluateBreathHold('max-hold', 55, {
      ageGroup: '18-29',
      gender: 'male',
      activityLevel: 'athletic',
    });
    const seniorSedentaryFemale = evaluateBreathHold('max-hold', 55, {
      ageGroup: '60+',
      gender: 'female',
      activityLevel: 'sedentary',
    });

    expect(seniorSedentaryFemale.percentileEstimate).toBeGreaterThan(
      youngAthleticMale.percentileEstimate
    );
  });

  it('produces 4 normative bands for BOLT and 5 for Max Hold', () => {
    expect(getNormativeBands('bolt', DEFAULT_LUNG_PROFILE)).toHaveLength(4);
    expect(getNormativeBands('max-hold', DEFAULT_LUNG_PROFILE)).toHaveLength(5);
  });
});
