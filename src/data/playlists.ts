/**
 * Curated Multi-Stage Breathwork Playlists ("Session Stacks")
 * Each preset chains complementary nervous-system protocols in physiological order,
 * paired with clinical benefits, mechanism rationale, timing, and contraindications.
 */

import { BreathworkPlaylist, Technique } from '../types/breathwork';

export const DEFAULT_PLAYLISTS: BreathworkPlaylist[] = [
  {
    id: 'playlist-morning-awakening',
    name: 'Morning Cellular Awakening',
    subtitle: 'Energize, clear brain fog, then stabilize calm focus',
    category: 'morning',
    intensity: 'intense',
    stages: [
      {
        techniqueId: 'awakening-breath',
        cycles: 12,
        transitionNote: 'Kindle alertness with crisp rhythmic exhalations',
      },
      {
        techniqueId: 'resonance-coherent',
        cycles: 8,
        transitionNote: 'Channel rising energy into steady 0.1 Hz HRV coherence',
      },
      {
        techniqueId: 'box-breathing',
        cycles: 4,
        transitionNote: 'Lock in composed executive clarity for the day',
      },
    ],
    benefits: [
      'Replaces morning grogginess with clean, non-jittery alertness',
      'Elevates core focus without spiking cortisol or anxiety',
      'Synchronizes heart rate variability right after sympathetic activation',
    ],
    whyItWorks:
      'Starting with brief Awakening Breath stimulates mild sympathetic arousal and lymphatic mobilization; following immediately with Resonance and Box Breathing prevents overstimulation and channels that energy into calm prefrontal focus.',
    whenToUse:
      'First 30–60 minutes after waking, or before demanding morning deep work. Avoid within 3 hours of bedtime.',
    stomachNote: 'Practice fasted or at least 2 hours after eating.',
    whoShouldAvoid: [
      'Pregnancy, uncontrolled hypertension, epilepsy, or glaucoma (due to Awakening Breath).',
      'Skip if experiencing active panic—use Panic Extinguisher or Gentle Afternoon Reset instead.',
    ],
  },
  {
    id: 'playlist-deep-sleep',
    name: 'Deep Sleep Wind-Down Stack',
    subtitle: 'Offload daytime CO₂ tension and slide into parasympathetic rest',
    category: 'sleep',
    intensity: 'gentle',
    stages: [
      {
        techniqueId: 'physiological-sigh',
        cycles: 4,
        transitionNote: 'Pop collapsed alveoli and trigger immediate autonomic exhale brake',
      },
      {
        techniqueId: '4-4-8-vagus',
        cycles: 6,
        transitionNote: 'Transition into rhythmic 2:1 exhale-to-inhale slowing',
      },
      {
        techniqueId: '4-7-8-relax',
        cycles: 5,
        transitionNote: 'Deepen vagal acetylcholine release into sleep onset',
      },
    ],
    benefits: [
      'Shortens sleep onset latency by dropping heart rate and blood pressure',
      'Breaks late-night rumination and physical chest tightness',
      'Stages down gently from rapid sighs into effortless long exhalations',
    ],
    whyItWorks:
      'Trying to force slow 4-7-8 breathing immediately when wired often triggers air hunger. Four Physiological Sighs first reset arterial CO₂ and lung compliance so the subsequent 4-4-8 and 4-7-8 stages feel deeply soothing rather than strained.',
    whenToUse:
      'In bed with lights dimmed, 15–30 minutes before sleep, or after waking up in the middle of the night.',
    stomachNote: 'Gentle enough anytime, though ideally 1+ hour after dinner.',
    whoShouldAvoid: [
      'Do not practice while driving or operating machinery (induces strong drowsiness).',
      'Severe acute asthma flare-ups should reduce 7s holds to 3–4s.',
    ],
  },
  {
    id: 'playlist-panic-extinguisher',
    name: 'Acute Stress & Overwhelm Reset',
    subtitle: 'Rapid autonomic downshift for racing heart or tense shoulders',
    category: 'stress',
    intensity: 'moderate',
    stages: [
      {
        techniqueId: 'physiological-sigh',
        cycles: 5,
        transitionNote: 'Immediate 30-second baroreceptor stress brake',
      },
      {
        techniqueId: '7-11-calm',
        cycles: 4,
        transitionNote: 'Sustained zero-hold vagal exhalations to dissolve tension',
      },
      {
        techniqueId: 'resonance-coherent',
        cycles: 6,
        transitionNote: 'Re-establish smooth cardiovascular coherence',
      },
    ],
    benefits: [
      'Interrupts fight-or-flight spikes within 90 seconds',
      'Zero breath holds—avoids triggering claustrophobic air hunger during anxiety',
      'Leaves you grounded and articulate rather than overly sedated',
    ],
    whyItWorks:
      'During acute overwhelm, breath holds can feel suffocating. This stack pairs double-inhale Physiological Sighs with hold-free 7-11 exhalations and finishes at 5.5s resonant coherence so heart-brain signaling stabilizes cleanly.',
    whenToUse:
      'Immediately after stressful calls, difficult conversations, public speaking nerves, or mid-afternoon emotional overload.',
    stomachNote: 'Safe anytime regardless of meals.',
    whoShouldAvoid: [
      'Avoid standing up abruptly if feeling dizzy; remain seated with both feet grounded.',
    ],
  },
  {
    id: 'playlist-laser-focus',
    name: 'Deep Work & Cognitive Flow',
    subtitle: 'Quiet distraction, balance hemispheres, and sharpen attention',
    category: 'focus',
    intensity: 'gentle',
    stages: [
      {
        techniqueId: 'nadi-shodhana',
        cycles: 4,
        transitionNote: 'Harmonize left-right nasal airflow and quiet mental scatter',
      },
      {
        techniqueId: 'box-breathing',
        cycles: 6,
        transitionNote: 'Stabilize prefrontal CO₂ balance and composure',
      },
      {
        techniqueId: 'triangle-breath',
        cycles: 4,
        transitionNote: 'Glide into effortless sustained mental poise',
      },
    ],
    benefits: [
      'Clears context-switching residue between meetings and deep tasks',
      'Optimizes cerebral oxygen delivery via balanced CO₂ retention',
      'Calms restless fidgeting without lowering cognitive alertness',
    ],
    whyItWorks:
      'Alternate-nostril pacing attenuates erratic beta chatter; Box Breathing stabilizes arterial gas exchange and heart rhythm; Triangle Breathing removes the empty hold so you finish alert and ready to execute.',
    whenToUse:
      'Right before coding, studying, exams, creative writing, or high-stakes presentations.',
    stomachNote: 'Anytime · Light-meal friendly.',
    whoShouldAvoid: [
      'Skip Nadi Shodhana nostril switching if severely congested (breathe smoothly through whichever airway is open).',
    ],
  },
  {
    id: 'playlist-co2-endurance',
    name: 'CO₂ Tolerance & Breath Capacity',
    subtitle: 'Train respiratory efficiency and expand comfortable hold stamina',
    category: 'athletic',
    intensity: 'moderate',
    stages: [
      {
        techniqueId: 'buteyko-light',
        cycles: 6,
        transitionNote: 'Cultivate light nasal breathing and gentle air hunger tolerance',
      },
      {
        techniqueId: 'box-breathing',
        cycles: 6,
        transitionNote: 'Reinforce calm full + empty retention control',
      },
      {
        techniqueId: '4-4-8-vagus',
        cycles: 5,
        transitionNote: 'Recover smoothly with unhurried nasal exhalations',
      },
    ],
    benefits: [
      'Raises BOLT score and reduces breathlessness during cardio exertion',
      'Trains chemoreceptors to stay calm under mild CO₂ elevation',
      'Improves nasal nitric oxide utilization and oxygen unloading (Bohr effect)',
    ],
    whyItWorks:
      'Chronic over-breathing lowers CO₂ tolerance and forces premature gasping during exercise. Buteyko light breathing safely recalibrates medullary chemoreceptors, Box Breathing strengthens respiratory muscles at both extremes, and 4-4-8 restores parasympathetic recovery.',
    whenToUse:
      'Pre-run/swim warm-up, post-workout recovery, or 3–4 times per week alongside Breath Hold Lab tracking.',
    stomachNote: 'Best 2+ hours after a heavy meal.',
    whoShouldAvoid: [
      'Individuals with severe COPD, unstable angina, or panic triggered by air hunger should progress slowly with Gentle protocols.',
    ],
  },
  {
    id: 'playlist-gentle-reset',
    name: 'Gentle Midday Nervous System Reset',
    subtitle: 'Zero-strain desk sanctuary for steady calm and HRV recovery',
    category: 'stress',
    intensity: 'gentle',
    stages: [
      {
        techniqueId: 'triangle-breath',
        cycles: 6,
        transitionNote: 'Gentle 3-part symmetry to release posture tension',
      },
      {
        techniqueId: 'resonance-coherent',
        cycles: 8,
        transitionNote: 'Effortless 5.5s waves for peak baroreflex harmony',
      },
    ],
    benefits: [
      'Beginner-safe, zero empty-lung holds or forceful hyperventilation',
      'Counteracts afternoon posture fatigue and screen-induced shallow breathing',
      'Safe during pregnancy or mild hypertension concerns',
    ],
    whyItWorks:
      'Purely gentle nasal rhythms keep intrathoracic pressure low while elevating respiratory sinus arrhythmia—making this the safest everyday reset at your desk or after lunch.',
    whenToUse:
      'Mid-afternoon slump, right after lunch, or whenever you want calm restoration without intensity.',
    stomachNote: 'Anytime · Safe even shortly after eating.',
    whoShouldAvoid: [
      'Safe for almost all practitioners; maintain relaxed, unforced depth.',
    ],
  },
];

/**
 * Estimates total runtime of a playlist in seconds using available technique steps.
 */
export function estimatePlaylistDurationSeconds(
  playlist: BreathworkPlaylist,
  techniques: Technique[]
): number {
  const byId = new Map(techniques.map(t => [t.id, t]));
  return playlist.stages.reduce((total, stage) => {
    const tech = byId.get(stage.techniqueId);
    if (!tech) return total;
    const cycleSecs = tech.steps.reduce((acc, s) => acc + s.duration, 0);
    return total + Math.round(cycleSecs * Math.max(1, stage.cycles));
  }, 0);
}
