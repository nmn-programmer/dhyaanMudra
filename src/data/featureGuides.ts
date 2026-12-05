import { FeatureGuideEntry, FeatureGuideId } from '../types/breathwork';

export const FEATURE_GUIDES: Record<FeatureGuideId, FeatureGuideEntry> = {
  'auto-ramp': {
    id: 'auto-ramp',
    title: 'Auto-Ramp Pace Ladder',
    tagline: 'Progressive physiological adaptation without conscious effort',
    category: 'Practice Mechanics',
    whatItIs:
      'Auto-Ramp gently extends your exhalations and breath holds by +0.5 seconds every 2 completed cycles during a session.',
    howItHelps:
      'Starting slightly easier allows chemoreceptors and your diaphragm to warm up before gradually deepening vagal braking and CO₂ comfort.',
    bestTiming:
      'Ideal for 8–20 cycle calm, sleep, or resonance sessions when you want effortless progression.',
    whenToAvoid:
      'Disable for beginner orientation, high-intensity rapid protocols, or fixed clinical cadence tests where a strict ratio must remain constant.',
    quickTip: 'Watch the "+1.5s ramp" pill on the stage header to see your current live depth.',
  },
  stacks: {
    id: 'stacks',
    title: 'Breathwork Stacks & Flow Builder',
    tagline: 'Multi-stage sequences ordered for complete nervous-system arcs',
    category: 'Assessments & Tools',
    whatItIs:
      'Curated or custom 2-to-5 stage breathwork journeys that transition smoothly between complementary protocols with a warm two-note chime.',
    howItHelps:
      'Mimics traditional pranayama sequencing: clear mental clutter first (e.g., Physiological Sigh), stabilize rhythm (Box / Coherence), then deepen stillness.',
    bestTiming:
      'Morning awakening arcs, focused deep-work preparation, athletic warmups, or structured 10–15 minute evening wind-downs.',
    whenToAvoid:
      'If short on time (<2 minutes) or recovering from dizziness, stick to a single gentle protocol rather than multi-stage chains.',
  },
  'mood-guide': {
    id: 'mood-guide',
    title: 'Mood-to-Protocol Recommender',
    tagline: 'State-aware prescription based on how you feel right now',
    category: 'Assessments & Tools',
    whatItIs:
      'A deterministic clinical decision assistant that ranks techniques by your current mood, target state, and physical conditions.',
    howItHelps:
      'Removes guesswork when anxious, wired, or fatigued by filtering out contraindicated patterns (such as post-meal energizing holds or nasal congestion holds).',
    bestTiming:
      'Whenever you arrive unfocused, overwhelmed, or unsure which protocol fits your current energy and meal timing.',
    whenToAvoid:
      'This tool assists wellness selection only; consult a physician for acute shortness of breath, panic disorder, or cardiovascular conditions.',
  },
  'breath-hold': {
    id: 'breath-hold',
    title: 'BOLT & Max Hold Respiratory Lab',
    tagline: 'Measure CO₂ tolerance and comfortable airway resilience',
    category: 'Assessments & Tools',
    whatItIs:
      'Two standardized stopwatch benchmarks—BOLT (first calm urge to breathe after a normal exhale) and Max Hold (comfortable retention after a deep breath)—calibrated to age, sex, and fitness norms.',
    howItHelps:
      'Tracks genuine improvements in chemoreceptor sensitivity and respiratory efficiency over weeks rather than relying solely on subjective feelings.',
    bestTiming:
      'Test once or twice weekly in the morning after resting upright for 2 minutes, on a relatively empty stomach.',
    whenToAvoid:
      'NEVER perform breath-hold tests in or near water, while driving, during pregnancy, or if you have uncontrolled hypertension, arrhythmias, or fainting history.',
    quickTip: 'For BOLT, stop at the FIRST involuntary swallow or diaphragm tug—never push into struggle.',
  },
  'custom-studio': {
    id: 'custom-studio',
    title: 'Custom Pattern Architect',
    tagline: 'Design, clone, and save personalized breath ratios',
    category: 'Assessments & Tools',
    whatItIs:
      'A visual rhythm builder allowing bespoke inhale, hold-in, micro-inhale, exhale, and hold-out durations, plus safety advisories.',
    howItHelps:
      'Lets advanced practitioners tailor exact ratios (e.g., 4·4·8·2 or double-inhale variations) or clone a preset to scale durations slightly softer or deeper.',
    bestTiming:
      'Use when standard presets feel slightly too fast or slow for your natural lung volume.',
    whenToAvoid:
      'Avoid programming extreme holds (>12s) or rapid hyperventilation cadences if practicing unsupervised as a beginner.',
  },
  'pre-post-checkin': {
    id: 'pre-post-checkin',
    title: 'Pre/Post State Check-In & ROI',
    tagline: 'Quantify which rhythms genuinely shift your nervous system',
    category: 'Progress & Safety',
    whatItIs:
      'An optional 1-to-5 star check-in across Calm, Focus, Energized, Same, or Worse states before and after practice.',
    howItHelps:
      'Builds a personal "What Works Best for You" ranking inside Insights showing your average shift per protocol, including honest feedback when a pattern felt unchanged or uncomfortable.',
    bestTiming:
      'Pick how you feel and rate 1–5 stars before pressing Play, then rate again on the completion card to spot personal patterns over 5–10 sessions.',
    whenToAvoid:
      'Collapse or skip whenever ratings feel analytical or distracting from pure meditative presence.',
  },
  'voice-guidance': {
    id: 'voice-guidance',
    title: 'Spoken Voice Instructions',
    tagline: 'Eyes-closed spoken cues calibrated to practice pace',
    category: 'Acoustic & Somatic Audio',
    whatItIs:
      'Client-side synthesized voice cues (Female or Male profile) announcing Inhale, Hold, and Exhale transitions smoothly.',
    howItHelps:
      'Lets you practice completely eyes-closed or away from the screen without losing phase count or looking at timers.',
    bestTiming:
      'Best for learning a new protocol, bed-side wind-downs, or eyes-closed morning rituals.',
    whenToAvoid:
      'Switch to Off or Chimes-only in quiet shared spaces, or if speech prosody feels intrusive during deep stillness.',
  },
  'phase-chimes': {
    id: 'phase-chimes',
    title: 'Phase Transition Chimes',
    tagline: 'Harmonic acoustic cues distinguishing every breath phase',
    category: 'Acoustic & Somatic Audio',
    whatItIs:
      'Procedurally synthesized Singing Bowl, Zen Temple Bell, or Warm Analog Synth cues pitched higher on inhale, centered on hold, and lower on exhale.',
    howItHelps:
      'Trains auditory conditioning so your nervous system recognizes phase transitions effortlessly without watching the screen.',
    bestTiming:
      'Choose a timbre that matches your goal—sharp bells for alert focus, warm pads for night rest.',
    whenToAvoid:
      'Select Off if you prefer pure silence, spoken-only guidance, or external ambient audio.',
    optionsGuide: [
      {
        name: 'Singing Bowl',
        spec: '432 Hz · 4 Hz Theta Beat',
        benefits: 'Warm metallic resonance with gentle theta binaural shimmer that cues deep parasympathetic release without startling the ears.',
        whenToUse: 'Best all-rounder for Resonance (HRV) Coherence, 4-7-8 Relaxing Breath, and everyday stress resets.',
      },
      {
        name: 'Zen Bell',
        spec: 'Bright 528–852 Hz Harmonics',
        benefits: 'Crisp, unmistakable transient strike that cleanly marks phase boundaries even in mildly noisy environments.',
        whenToUse: 'Ideal for Box Breathing, Nadi Shodhana, daytime Focus drills, and learning unfamiliar breath ratios.',
      },
      {
        name: 'Warm Synth',
        spec: 'Low-Passed Analog Swell',
        benefits: 'Soft chordal pad with zero sharp attack transients so drowsy eyes and startle-sensitive nervous systems stay completely undisturbed.',
        whenToUse: 'Best for bedside sleep wind-down, late-night wakeups, or sound-sensitive recovery.',
      },
    ],
  },
  'airflow-biofeedback': {
    id: 'airflow-biofeedback',
    title: 'Organic Airflow Biofeedback',
    tagline: 'Shaped breath noise mirroring nasal inhale and mouth sigh',
    category: 'Acoustic & Somatic Audio',
    whatItIs:
      'Real-time filtered pink-noise synthesis that swells upward during inhalation and softens cleanly during exhalation.',
    howItHelps:
      'Acts as a gentle auditory pacer for eyes-closed practice, naturally smoothing abrupt or jerky breathing habits.',
    bestTiming:
      'Especially helpful when calming racing thoughts or learning slow 5.5s/6s resonance pacing.',
    whenToAvoid:
      'Turn off if wearing open speakers at loud volume or if filtered white/pink noise irritates sensitive ears.',
  },
  'ambient-soundscape': {
    id: 'ambient-soundscape',
    title: 'Ambient Soundscapes',
    tagline: 'Procedural Brown Noise & Ocean Surge acoustic layers',
    category: 'Acoustic & Somatic Audio',
    whatItIs:
      'Zero-download, seamlessly looped low-frequency Brown Noise or slow tidal Ocean Surge generated locally in Web Audio.',
    howItHelps:
      'Masks sudden environmental noises (traffic, HVAC, office chatter) while giving restless minds a soft, predictable horizon to rest upon.',
    bestTiming:
      'Keep around 20%–35% behind chimes or voice in noisy rooms, shared offices, or late-night sleep routines.',
    whenToAvoid:
      'Keep volume modest or turn off if using external music or practicing in quiet natural surroundings.',
    optionsGuide: [
      {
        name: 'Brown Noise',
        spec: 'Steady Deep Bass (<280 Hz)',
        benefits: 'Produces a warm, steady acoustic blanket—much deeper and softer than harsh white noise—reducing ear fatigue and quieting racing mental chatter.',
        whenToUse: 'Use in noisy rooms, shared workspaces, during Box Breathing / deep-focus drills, or to soften tinnitus.',
      },
      {
        name: 'Ocean Surge',
        spec: 'Slow 0.1 Hz Tidal LFO',
        benefits: 'Gently swells and recedes every ~10 seconds like calm shoreline surf, naturally entraining slower diaphragmatic exhales without strict counting.',
        whenToUse: 'Use for evening wind-down, 4-7-8 Sleep prep, Coherent 5.5s practice, or anytime steady static noise feels flat.',
      },
    ],
  },
  'somatic-frequency': {
    id: 'somatic-frequency',
    title: 'Somatic Harmonic Frequencies',
    tagline: 'Continuous 432 Hz, 528 Hz, or 396 Hz harmonic resonance',
    category: 'Acoustic & Somatic Audio',
    whatItIs:
      'Warm pure-sine harmonic drones tuned around 432 Hz, 528 Hz, or 396 Hz with gentle sub-octaves and stereo binaural entrainment during practice.',
    howItHelps:
      'Provides a continuous tonal anchor that supports sustained meditative absorption, nervous-system down-regulation, and subtle chest/cranial resonance.',
    bestTiming:
      'Layer lightly (20%–40% volume) beneath chimes or airflow cues; click any tone button while idle to preview for 1.8 seconds.',
    whenToAvoid:
      'Avoid or keep very quiet if you experience tinnitus, hyperacusis, or pure-tone ear fatigue. Enable True Stereo Binaural only when wearing headphones.',
    optionsGuide: [
      {
        name: '432 Hz',
        spec: 'Natural Resonance · 4 Hz Theta + 216 Hz Sub',
        benefits: 'Warm, centered harmonic drone with a 4 Hz theta binaural pulse designed to quiet sympathetic fight-or-flight tension and soften chest tightness.',
        whenToUse: 'Use for Resonance (HRV) Coherence, anxiety relief, Nadi Shodhana, and calm post-work decompression.',
      },
      {
        name: '528 Hz',
        spec: 'Solar Clarity · 6 Hz Theta + Golden Ratio Overtones',
        benefits: 'Clearer, brighter harmonic overtones (phi-tuned) that promote emotional openness, alert serenity, and sustained attentional flow without drowsiness.',
        whenToUse: 'Use for morning grounding, Triangle / Box Breathing, mood lifting, or pre-work mental clarity.',
      },
      {
        name: '396 Hz',
        spec: 'Deep Earth Grounding · 8 Hz Alpha + 198 Hz Sub',
        benefits: 'Lowest fundamental tone paired with a rich sub-octave and an 8 Hz alpha bridge to pull attention out of spiraling thoughts back into physical stillness.',
        whenToUse: 'Use for bedtime 4-7-8 Relaxing Breath, Physiological Sigh after overwhelm, heavy fatigue, or grounded body-scan sits.',
      },
    ],
  },
  'stereo-binaural': {
    id: 'stereo-binaural',
    title: 'True Stereo Binaural Split',
    tagline: 'Left/Right headphone entrainment vs. Speaker Mono mode',
    category: 'Acoustic & Somatic Audio',
    whatItIs:
      'Controls whether slightly offset L/R frequencies are panned to separate ears (True Stereo) or summed cleanly in mono.',
    howItHelps:
      'Binaural beats (4–8 Hz difference) require isolated left and right channels via headphones; turning this off prevents phase beating distortion on phone/laptop speakers.',
    bestTiming:
      'Enable whenever wearing headphones or earbuds; turn off when practicing aloud on device speakers.',
    whenToAvoid:
      'Always switch off on single-speaker setups or if asymmetric ear volume causes discomfort.',
  },
  'visualizer-geometry': {
    id: 'visualizer-geometry',
    title: 'Visualizer Geometry',
    tagline: 'Fluid Luminous Orb vs. Concentric Zen Rings',
    category: 'Practice Mechanics',
    whatItIs:
      'Switches the 60fps canvas cue between an organic breathing Luminous Orb and geometric rotating Zen Rings.',
    howItHelps:
      'Visual preference influences relaxation: soft radial expansion supports intuitive somatic softness, while crisp rings help analytical minds lock onto tempo.',
    bestTiming:
      'Fluid Orb for evening wind-down and soft gaze; Zen Rings for structured daytime focus or pace precision.',
    whenToAvoid:
      'Prefer Eyes-Closed + Voice/Chime guidance if visual motion feels fatiguing or distracting.',
  },
  'prep-countdown': {
    id: 'prep-countdown',
    title: 'Preparation Countdown',
    tagline: 'Pre-session posture & nasal settling window (0s–10s)',
    category: 'Practice Mechanics',
    whatItIs:
      'A brief Settle In countdown before Cycle 1 begins so you can drop your shoulders, close your eyes, and release stale air.',
    howItHelps:
      'Prevents rushing straight into a breath hold mid-movement and improves initial HRV entrainment quality.',
    bestTiming:
      '3s–5s is ideal for most sessions; 10s helps when transitioning off screens or wearing headphones.',
    whenToAvoid:
      'Set to Off (0s) or tap "Start Now" during an emergency acute-stress reset.',
  },
  'haptics-wakelock': {
    id: 'haptics-wakelock',
    title: 'Haptic Pulses & Screen Wake Lock',
    tagline: 'Tactile mobile cues and uninterrupted display sessions',
    category: 'Practice Mechanics',
    whatItIs:
      'Gentle vibration pulses (on supported mobile devices) at phase transitions paired with Screen Wake Lock to prevent dimming mid-practice.',
    howItHelps:
      'Haptics allow eyes-closed pacing even in silent mode (on supported Android devices), while Wake Lock keeps your visual pacer uninterrupted.',
    bestTiming:
      'Enable both for handheld or bedside sessions; toggle Wake Lock off if practicing purely audio-only to save battery.',
    whenToAvoid:
      'Note: iOS Safari restricts browser vibration APIs; rely on chimes/voice there.',
  },
  'daily-goal-grace': {
    id: 'daily-goal-grace',
    title: 'Daily Goal & Weekly Streak Grace Day',
    tagline: 'Sustainable habit consistency without brittle streak anxiety',
    category: 'Progress & Safety',
    whatItIs:
      'Sets your daily mindful-minute target for the Insights Goal Ring and optionally protects your streak across 1 missed rest day per 7-day rolling window.',
    howItHelps:
      'Behavioral research shows rigid streaks trigger "all-or-nothing" abandonment after a single busy day; 1 weekly Grace Day preserves long-term continuity.',
    bestTiming:
      'Start with a realistic 5m–10m target and keep Grace Day active for healthy long-term adherence.',
    whenToAvoid:
      'Toggle Grace Day off only if you explicitly prefer strict zero-miss consecutive tracking.',
  },
  'safety-filter': {
    id: 'safety-filter',
    title: 'Gentle Safety Filter',
    tagline: 'Hides high-intensity breathwork & vigorous hyperventilation',
    category: 'Progress & Safety',
    whatItIs:
      'Automatically filters out protocols and multi-stage stacks marked "Intense" (such as Breath of Fire, Cyclic Hyperventilation, or deep CO₂ tables).',
    howItHelps:
      'Keeps the Explore library curated exclusively around gentle, nervous-system-safe restorative protocols.',
    bestTiming:
      'Recommended ON for beginners, evening sleep practice, pregnancy, high blood pressure, panic-prone practitioners, or shared family devices.',
    whenToAvoid:
      'Disable only if you are cleared for vigorous conditioning and intentionally training capacity protocols.',
  },
  'smart-dimming': {
    id: 'smart-dimming',
    title: 'Smart Black Dimming (Battery Saver)',
    tagline: 'Slowly fades idle surroundings to deep black during active breathwork',
    category: 'Practice Mechanics',
    whatItIs:
      'After 4 seconds without touch or cursor movement during an active session, Smart Dimming smoothly fades menus and background canvas to ~92% pure black in both Light and Dark themes.',
    howItHelps:
      'Dramatically reduces OLED/AMOLED screen power draw during long 10–20 minute sessions while eliminating peripheral visual clutter so only the breathing guide remains softly visible.',
    bestTiming:
      'Keep ON by default for battery longevity, bedtime sessions, and distraction-free eyes-open pacing. Touch anywhere or move your mouse to wake controls immediately.',
    whenToAvoid:
      'Turn OFF if you prefer full-brightness daylight readability or want side panels constantly visible throughout practice.',
  },
};

export function getFeatureGuide(id: FeatureGuideId): FeatureGuideEntry {
  return FEATURE_GUIDES[id];
}
