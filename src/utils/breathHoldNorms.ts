/**
 * Breath Hold Normative Calibration & Lung Conditioning Evaluator
 * Computes age-, gender-, and activity-adjusted wellness benchmarks for:
 * 1. BOLT (Body Oxygen Level Test) — CO2 chemoreceptor sensitivity
 * 2. Max Hold Test — Voluntary breath-hold endurance & vital capacity control
 *
 * NOTE: Reference bands are wellness/respiratory-conditioning benchmarks,
 * not clinical pulmonary spirometry diagnoses.
 */

import {
  AgeGroup,
  GenderIdentity,
  ActivityLevel,
  BreathHoldTestMode,
  LungProfile,
} from '../types/breathwork';

export interface BreathHoldEvaluation {
  tier: 'building' | 'fair' | 'good' | 'strong' | 'athletic';
  tierLabel: string;
  summary: string;
  lungInsight: string;
  targetZoneMin: number;
  targetZoneMax: number;
  percentileEstimate: number;
  recommendedTechniqueId: string;
  recommendedTechniqueLabel: string;
}

export interface NormativeBand {
  tier: string;
  rangeLabel: string;
  meaning: string;
}

export const DEFAULT_LUNG_PROFILE: LungProfile = {
  ageGroup: '30-44',
  gender: 'other',
  activityLevel: 'moderate',
};

function getCalibrationFactor(profile: LungProfile): number {
  let factor = 1.0;

  // Age adjustment reflects typical physiological lung elasticity & VO2 baseline shifts
  const ageFactors: Record<AgeGroup, number> = {
    '18-29': 1.05,
    '30-44': 1.0,
    '45-59': 0.92,
    '60+': 0.84,
  };
  factor *= ageFactors[profile.ageGroup] ?? 1.0;

  // Sex-based average thoracic volume differential for Max Hold calibration
  const genderFactors: Record<GenderIdentity, number> = {
    male: 1.05,
    female: 0.94,
    other: 1.0,
  };
  factor *= genderFactors[profile.gender] ?? 1.0;

  // Activity context
  const activityFactors: Record<ActivityLevel, number> = {
    sedentary: 0.9,
    moderate: 1.0,
    athletic: 1.12,
  };
  factor *= activityFactors[profile.activityLevel] ?? 1.0;

  return factor;
}

/**
 * Returns normative reference bands tailored to mode and user demographics.
 */
export function getNormativeBands(
  mode: BreathHoldTestMode,
  profile: LungProfile
): NormativeBand[] {
  if (mode === 'bolt') {
    // BOLT reflects chemoreceptor CO2 tolerance (largely independent of lung size, gently scaled by age/fitness)
    const scale = profile.ageGroup === '60+' ? 0.9 : 1.0;
    const t1 = Math.round(15 * scale);
    const t2 = Math.round(25 * scale);
    const t3 = Math.round(40 * scale);
    return [
      {
        tier: 'Needs Conditioning',
        rangeLabel: `< ${t1}s`,
        meaning: 'High CO2 sensitivity; tendency toward fast/upper-chest or mouth breathing.',
      },
      {
        tier: 'Fair Baseline',
        rangeLabel: `${t1}s – ${t2 - 1}s`,
        meaning: 'Functional everyday breathing with room to deepen diaphragmatic efficiency.',
      },
      {
        tier: 'Healthy Optimal',
        rangeLabel: `${t2}s – ${t3 - 1}s`,
        meaning: 'Balanced CO2 tolerance, calm nervous system tone, and steady oxygen delivery.',
      },
      {
        tier: 'Athletic Conditioning',
        rangeLabel: `${t3}s+`,
        meaning: 'High respiratory efficiency, relaxed diaphragm, and superior Bohr-effect oxygenation.',
      },
    ];
  }

  // Max Hold scales with age, thoracic volume (gender), and aerobic conditioning
  const factor = getCalibrationFactor(profile);
  const b1 = Math.round(30 * factor);
  const b2 = Math.round(50 * factor);
  const b3 = Math.round(75 * factor);
  const b4 = Math.round(100 * factor);

  return [
    {
      tier: 'Building Base',
      rangeLabel: `< ${b1}s`,
      meaning: 'Early respiratory conditioning; gentle CO2 tolerance work will yield fast gains.',
    },
    {
      tier: 'Fair',
      rangeLabel: `${b1}s – ${b2 - 1}s`,
      meaning: 'Typical untrained adult breath-hold endurance for your age & profile.',
    },
    {
      tier: 'Good Lung Health',
      rangeLabel: `${b2}s – ${b3 - 1}s`,
      meaning: 'Healthy lung capacity and calm neuromuscular control under mild CO2 rise.',
    },
    {
      tier: 'Strong',
      rangeLabel: `${b3}s – ${b4 - 1}s`,
      meaning: 'Above-average pulmonary resilience and steady diaphragmatic composure.',
    },
    {
      tier: 'Athletic',
      rangeLabel: `${b4}s+`,
      meaning: 'Exceptional oxygen conservation, calm heart rate, and breath-hold conditioning.',
    },
  ];
}

/**
 * Evaluates a completed BOLT or Max Hold trial against calibrated demographic reference ranges.
 */
export function evaluateBreathHold(
  mode: BreathHoldTestMode,
  durationSeconds: number,
  profile: LungProfile
): BreathHoldEvaluation {
  const secs = Math.max(0, durationSeconds);

  if (mode === 'bolt') {
    const scale = profile.ageGroup === '60+' ? 0.9 : 1.0;
    const t1 = Math.round(15 * scale);
    const t2 = Math.round(25 * scale);
    const t3 = Math.round(40 * scale);

    if (secs < t1) {
      return {
        tier: 'building',
        tierLabel: 'Needs Conditioning',
        summary: 'Your chemoreceptors trigger an early urge to breathe as CO2 begins to rise.',
        lungInsight:
          'This does not necessarily mean weak lungs—it usually reflects habitual over-breathing or stress tension. Gentle nasal breathing raises BOLT rapidly.',
        targetZoneMin: t2,
        targetZoneMax: t3,
        percentileEstimate: Math.max(8, Math.round((secs / t1) * 28)),
        recommendedTechniqueId: 'buteyko-light',
        recommendedTechniqueLabel: 'Buteyko Reduced Volume',
      };
    }

    if (secs < t2) {
      return {
        tier: 'fair',
        tierLabel: 'Fair Baseline',
        summary: 'You have a functional everyday baseline with clear headroom to boost oxygen delivery.',
        lungInsight:
          'Reaching 25s+ on BOLT reduces breathlessness during exercise and deepens sleep quality. Practice light nasal breathing and Coherence daily.',
        targetZoneMin: t2,
        targetZoneMax: t3,
        percentileEstimate: Math.round(30 + ((secs - t1) / Math.max(1, t2 - t1)) * 28),
        recommendedTechniqueId: 'resonance-coherent',
        recommendedTechniqueLabel: 'Resonance / Coherent Breath',
      };
    }

    if (secs < t3) {
      return {
        tier: 'good',
        tierLabel: 'Healthy Optimal',
        summary: 'Strong CO2 tolerance and efficient Bohr-effect oxygen transfer into tissues.',
        lungInsight:
          'Your respiratory center is calm and well-calibrated for your demographic profile. Maintain with Coherent Breath or Box Breathing.',
        targetZoneMin: t2,
        targetZoneMax: t3,
        percentileEstimate: Math.round(60 + ((secs - t2) / Math.max(1, t3 - t2)) * 24),
        recommendedTechniqueId: 'box-breathing',
        recommendedTechniqueLabel: 'Box Breathing',
      };
    }

    return {
      tier: 'athletic',
      tierLabel: 'Athletic Conditioning',
      summary: 'Elite chemoreceptor composure and highly efficient nasal-diaphragmatic mechanics.',
      lungInsight:
        'A BOLT score of 40s+ indicates remarkably relaxed autonomic tone and minimal wasted ventilation.',
      targetZoneMin: t2,
      targetZoneMax: Math.max(t3 + 15, Math.round(secs)),
      percentileEstimate: Math.min(99, Math.round(86 + ((secs - t3) / 20) * 12)),
      recommendedTechniqueId: 'nadi-shodhana',
      recommendedTechniqueLabel: 'Nadi Shodhana Flow',
    };
  }

  // Max Hold evaluation
  const factor = getCalibrationFactor(profile);
  const b1 = Math.round(30 * factor);
  const b2 = Math.round(50 * factor);
  const b3 = Math.round(75 * factor);
  const b4 = Math.round(100 * factor);

  if (secs < b1) {
    return {
      tier: 'building',
      tierLabel: 'Building Base',
      summary: `Below typical ${profile.ageGroup} reference (${b1}s+), showing clear room for calm lung expansion.`,
      lungInsight:
        'Short max holds often come from chest tension or fast anxiety response rather than lung volume alone. Focus on slow diaphragmatic exhales first.',
      targetZoneMin: b2,
      targetZoneMax: b3,
      percentileEstimate: Math.max(10, Math.round((secs / b1) * 25)),
      recommendedTechniqueId: 'triangle-breath',
      recommendedTechniqueLabel: 'Triangle Breathing',
    };
  }

  if (secs < b2) {
    return {
      tier: 'fair',
      tierLabel: 'Fair Endurance',
      summary: `In the healthy average baseline range for your ${profile.ageGroup} profile.`,
      lungInsight:
        'Your lungs comfortably tolerate moderate breath suspension. Adding Buteyko or Box Breathing can steadily lift your hold toward 60s+.',
      targetZoneMin: b2,
      targetZoneMax: b3,
      percentileEstimate: Math.round(28 + ((secs - b1) / Math.max(1, b2 - b1)) * 27),
      recommendedTechniqueId: 'box-breathing',
      recommendedTechniqueLabel: 'Box Breathing',
    };
  }

  if (secs < b3) {
    return {
      tier: 'good',
      tierLabel: 'Good Lung Health',
      summary: `Solid respiratory capacity and calm CO2 resilience for your ${profile.ageGroup} group.`,
      lungInsight:
        'Your thoracic expansion and autonomic relaxation work well together, keeping oxygen consumption low during retention.',
      targetZoneMin: b2,
      targetZoneMax: b4,
      percentileEstimate: Math.round(56 + ((secs - b2) / Math.max(1, b3 - b2)) * 22),
      recommendedTechniqueId: 'buteyko-light',
      recommendedTechniqueLabel: 'Buteyko Reduced Volume',
    };
  }

  if (secs < b4) {
    return {
      tier: 'strong',
      tierLabel: 'Strong',
      summary: 'Well above demographic norms—strong diaphragm control and low resting heart rate response.',
      lungInsight:
        'Your lungs and nervous system sustain prolonged apnea smoothly without panic contractions.',
      targetZoneMin: b3,
      targetZoneMax: b4 + 15,
      percentileEstimate: Math.round(79 + ((secs - b3) / Math.max(1, b4 - b3)) * 13),
      recommendedTechniqueId: 'nadi-shodhana',
      recommendedTechniqueLabel: 'Nadi Shodhana Flow',
    };
  }

  return {
    tier: 'athletic',
    tierLabel: 'Athletic',
    summary: 'Top-tier respiratory endurance and nervous system calm for your age & gender profile.',
    lungInsight:
      'Consistent 100s+ comfortable holds reflect strong lung compliance and disciplined mental stillness. Always stop well before dizziness.',
    targetZoneMin: b3,
    targetZoneMax: Math.max(b4 + 20, Math.round(secs)),
    percentileEstimate: Math.min(99, Math.round(92 + ((secs - b4) / 30) * 7)),
    recommendedTechniqueId: 'resonance-coherent',
    recommendedTechniqueLabel: 'Resonance / Coherent Breath',
  };
}
