/**
 * Deterministic Mood-to-Protocol Recommendation Engine
 * Matches user's current mood, target mood, available time, and physiological constraints
 * against all seeded & custom breathwork routines with strict safety exclusions.
 */

import {
  MoodRecommendationMatch,
  MoodRecommendationQuery,
  Technique,
} from '../types/breathwork';

export function recommendTechniques(
  techniques: Technique[],
  query: MoodRecommendationQuery
): MoodRecommendationMatch[] {
  const { currentMood, targetMood, availableMinutes, conditions } = query;
  const hasFullStomach = conditions.includes('full-stomach');
  const hasCongestion = conditions.includes('nasal-congestion');
  const isBedtime = conditions.includes('bedtime');
  const hasClinicalCaution = conditions.includes('bp-or-pregnancy');
  const isBeginner = conditions.includes('beginner');

  const results: MoodRecommendationMatch[] = [];

  for (const tech of techniques) {
    // 1. Hard safety exclusions
    if (hasFullStomach && tech.timingGuidance?.stomachState === 'empty-stomach') {
      continue;
    }
    if (hasClinicalCaution && tech.intensity === 'intense') {
      continue;
    }
    if (isBedtime && tech.target === 'energy') {
      continue;
    }
    if (isBeginner && tech.intensity === 'intense') {
      continue;
    }

    let score = 20;
    const reasons: string[] = [];
    let cautionNote: string | undefined;

    // 2. Target mood alignment (highest weight)
    if (targetMood === 'calm') {
      if (tech.outcomes.includes('calm')) {
        score += 34;
        reasons.push('Directly targets calm & down-regulation');
      }
      if (tech.target === 'down-regulation') score += 16;
    } else if (targetMood === 'sleep') {
      if (tech.outcomes.includes('sleep')) {
        score += 42;
        reasons.push('Optimized for parasympathetic sleep onset');
      } else if (tech.target === 'down-regulation') {
        score += 18;
      } else if (tech.target === 'energy') {
        score -= 40;
      }
    } else if (targetMood === 'focus') {
      if (tech.outcomes.includes('focus')) {
        score += 36;
        reasons.push('Sharpens attentional poise without jitteriness');
      }
      if (tech.target === 'coherence') score += 14;
    } else if (targetMood === 'energized') {
      if (tech.outcomes.includes('energy')) {
        score += 42;
        reasons.push('Elevates alertness and cellular vitality');
      } else if (tech.outcomes.includes('capacity')) {
        score += 18;
      } else if (tech.target === 'down-regulation') {
        score -= 25;
      }
    } else if (targetMood === 'balanced') {
      if (tech.outcomes.includes('coherence')) {
        score += 36;
        reasons.push('Synchronizes heart-brain HRV coherence');
      }
      if (tech.target === 'coherence') score += 14;
    }

    // 3. Current mood sensitivity adjustment
    if (currentMood === 'anxious') {
      if (tech.id === 'physiological-sigh' || tech.id === '7-11-calm' || tech.id === 'resonance-coherent') {
        score += 22;
        reasons.push('Gentle or no breath holds prevent air-hunger panic');
      }
      if (tech.intensity === 'intense') score -= 35;
    } else if (currentMood === 'wired') {
      if (tech.target === 'down-regulation') {
        score += 20;
        reasons.push('Extended exhales rapidly quiet wired adrenaline');
      }
    } else if (currentMood === 'tired') {
      if (targetMood === 'energized' && tech.target === 'energy') {
        score += 18;
      } else if (targetMood === 'focus' && (tech.id === 'box-breathing' || tech.id === 'awakening-breath')) {
        score += 15;
        reasons.push('Lifts brain fog quickly');
      }
    } else if (currentMood === 'scattered') {
      if (tech.id === 'box-breathing' || tech.id === 'nadi-shodhana' || tech.id === 'triangle-breath') {
        score += 22;
        reasons.push('Structured counting anchors wandering attention');
      }
    } else if (currentMood === 'low') {
      if (tech.id === 'resonance-coherent' || tech.id === 'tummo-power' || tech.id === 'awakening-breath') {
        score += 16;
      }
    }

    // 4. Condition-specific scoring & helpful notes
    if (hasCongestion) {
      if (tech.id === 'nadi-shodhana') {
        score -= 35;
        cautionNote = 'Requires alternating nostril closure; try Resonance or 7-11 instead if stuffed up.';
      } else if (tech.id === 'physiological-sigh') {
        score += 12;
        reasons.push('Allows comfortable mouth exhale during congestion');
      }
    }

    if (hasClinicalCaution) {
      if (tech.id === 'resonance-coherent' || tech.id === 'triangle-breath') {
        score += 18;
        reasons.push('Hold-free or ultra-gentle pacing safe for sensitive profiles');
      }
      if (tech.steps.some(s => s.type === 'hold-out' && s.duration >= 4)) {
        score -= 10;
        cautionNote = 'Keep any breath holds effortless and brief.';
      }
    }

    if (isBeginner) {
      if (tech.intensity === 'gentle') {
        score += 15;
        reasons.push('Beginner-friendly tempo');
      } else if (tech.intensity === 'moderate') {
        score -= 5;
      }
    }

    if (isBedtime && tech.outcomes.includes('sleep')) {
      score += 15;
    }

    // 5. Time budget & cycle calculation
    const cycleSecs = Math.max(4, tech.steps.reduce((acc, s) => acc + s.duration, 0));
    const targetSecs = Math.max(60, availableMinutes * 60);
    const computedCycles = Math.max(2, Math.min(40, Math.round(targetSecs / cycleSecs)));
    const estimatedMinutes = Math.max(1, Math.round((computedCycles * cycleSecs) / 60));

    // Short 2-3 minute quick resets slightly favor rapid-acting protocols
    if (availableMinutes <= 3 && (tech.id === 'physiological-sigh' || tech.id === 'box-breathing' || tech.id === '4-7-8-relax')) {
      score += 10;
      reasons.push(`Fits cleanly into a ${availableMinutes}-minute reset`);
    } else if (availableMinutes >= 10 && tech.id === 'resonance-coherent') {
      score += 12;
      reasons.push('Ideal sustained flow for 10+ minute sessions');
    }

    results.push({
      technique: tech,
      score,
      recommendedCycles: computedCycles,
      estimatedMinutes,
      reasons: reasons.slice(0, 3),
      cautionNote,
    });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 3);
}
