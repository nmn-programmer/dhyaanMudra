/**
 * Next-Gen Spoken Voice Guidance Engine (Dual-Engine Architecture)
 * - Level 1: Natural Browser Speech Synthesis with proactive queue unlocking (iOS Safari resilient)
 * - Level 2: 100% Offline Standalone Procedural Formant Vocal Synthesis Fallback
 * - Context-Adaptive Prosody: Calibrates rate and pitch dynamically based on Nervous System Target & Pacing preference
 */

import { BreathPhaseType, NervousSystemTarget, VoicePacingType } from '../types/breathwork';

export interface VoiceCueOptions {
  target?: NervousSystemTarget;
  pacing?: VoicePacingType;
  volume?: number;
}

class VoiceGuidanceEngine {
  private static instance: VoiceGuidanceEngine;
  private voicesLoaded = false;
  private voices: SpeechSynthesisVoice[] = [];
  private fallbackAudioCtx: AudioContext | null = null;
  private unlockTimer: number | null = null;
  private isSynthesizing = false;

  private constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoices();
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = () => this.initVoices();
      }
      // Periodically keep voice queue awake on iOS Safari
      this.startSafariKeepAlive();
    }
  }

  public static getInstance(): VoiceGuidanceEngine {
    if (!VoiceGuidanceEngine.instance) {
      VoiceGuidanceEngine.instance = new VoiceGuidanceEngine();
    }
    return VoiceGuidanceEngine.instance;
  }

  private startSafariKeepAlive() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    // Resume queue if stalled
    const checkQueue = () => {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        // Ignore
      }
    };
    window.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkQueue();
    });
  }

  private initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.voices = window.speechSynthesis.getVoices();
      if (this.voices && this.voices.length > 0) {
        this.voicesLoaded = true;
      }
    } catch {
      this.voicesLoaded = false;
    }
  }

  /**
   * Intelligently selects the highest-fidelity natural voice available on the device
   */
  public getPreferredVoice(isFemale: boolean): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) {
      this.initVoices();
    }

    if (this.voices.length === 0) return null;

    const englishVoices = this.voices.filter(v => v.lang.startsWith('en'));
    const pool = englishVoices.length > 0 ? englishVoices : this.voices;

    if (isFemale) {
      // Prioritize natural high-quality female voices
      const femaleNames = [
        'samantha', 'victoria', 'karen', 'moira', 'fiona', 'zira', 'susan', 
        'ava', 'serena', 'allison', 'female', 'natural', 'google us english', 
        'siri', 'zoe', 'stephanie'
      ];
      const match = pool.find(v => femaleNames.some(name => v.name.toLowerCase().includes(name)));
      return match || pool[0] || null;
    } else {
      // Prioritize calm, grounded male voices
      const maleNames = [
        'daniel', 'alex', 'george', 'oliver', 'arthur', 'david', 
        'rishi', 'tom', 'male', 'guy', 'google uk english male', 
        'fred', 'reed', 'aaron'
      ];
      const match = pool.find(v => maleNames.some(name => v.name.toLowerCase().includes(name)));
      return match || pool[1] || pool[0] || null;
    }
  }

  /**
   * Level 2 Fallback: Procedural Human Vocal Formant Acoustic Synthesis (100% Offline)
   * Simulates the human acoustic vocal tract using parallel resonant formant filters
   */
  public synthesizeProceduralFormantCue(isFemale: boolean, phase: BreathPhaseType, volume = 0.8) {
    if (typeof window === 'undefined') return;

    try {
      if (!this.fallbackAudioCtx || this.fallbackAudioCtx.state === 'closed') {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.fallbackAudioCtx = new AudioContextClass();
      }

      const ctx = this.fallbackAudioCtx;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const baseFreq = isFemale ? 230 : 130; // Vocal cords F0 fundamental pitch
      const duration = phase === 'complete' ? 2.5 : 1.4;

      // Master formant gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(0.25 * volume, now + 0.12);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      masterGain.connect(ctx.destination);

      // Glottal wave generator (warm triangle + slight sawtooth richness)
      const osc = ctx.createOscillator();
      osc.type = 'triangle';

      // Phase pitch contour (human prosody inflection)
      if (phase === 'inhale' || phase === 'micro-inhale') {
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + duration * 0.7);
      } else if (phase === 'exhale') {
        osc.frequency.setValueAtTime(baseFreq * 1.08, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + duration);
      } else {
        // Hold / Settle / Prep
        osc.frequency.setValueAtTime(baseFreq, now);
      }

      // Subtle human vocal vibrato LFO (5.2 Hz)
      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(5.2, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(isFemale ? 3.5 : 2.0, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + duration + 0.1);

      // Vocal tract acoustic formant filters (F1, F2, F3)
      // Tuned to open human vowel resonance ("Ah" / "Oh" / "Mm")
      let f1Freq = isFemale ? 750 : 600;  // Pharyngeal resonance
      let f2Freq = isFemale ? 1400 : 1100; // Oral cavity resonance
      let f3Freq = isFemale ? 2800 : 2400; // Dental / sinus brightness

      if (phase === 'exhale') {
        f1Freq = isFemale ? 620 : 500;
        f2Freq = isFemale ? 1100 : 920;
      } else if (phase === 'hold-in' || phase === 'hold-out') {
        f1Freq = isFemale ? 450 : 360;
        f2Freq = isFemale ? 850 : 700;
      }

      const createFormantFilter = (freq: number, q: number, gainWeight: number) => {
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freq, now);
        filter.Q.value = q;

        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(gainWeight, now);
        osc.connect(filter);
        filter.connect(subGain);
        subGain.connect(masterGain);
      };

      createFormantFilter(f1Freq, 5.5, 0.7);
      createFormantFilter(f2Freq, 6.0, 0.4);
      createFormantFilter(f3Freq, 4.0, 0.15);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    } catch (e) {
      console.warn('Formant synthesis fallback warning:', e);
    }
  }

  /**
   * Speaks the appropriate breathwork guidance cue
   * Automatically adapts prosody and falls back to procedural acoustic voice if browser speech is absent
   */
  public speakPhaseCue(
    voiceType: 'voice-female' | 'voice-male', 
    phase: BreathPhaseType,
    options: VoiceCueOptions = {}
  ) {
    if (typeof window === 'undefined') return;

    const isFemale = voiceType === 'voice-female';
    const pacing = options.pacing || 'soothing';
    const target = options.target || 'down-regulation';
    const volume = options.volume ?? 0.95;

    // Fast-path: If SpeechSynthesis is missing entirely, use Level 2 procedural formant directly
    if (!('speechSynthesis' in window)) {
      this.synthesizeProceduralFormantCue(isFemale, phase, volume);
      return;
    }

    try {
      // Proactive iOS Safari queue unlocking
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.cancel(); // Stop pending utterances

      let text = '';
      switch (phase) {
        case 'inhale':
          text = 'Breathe in';
          break;
        case 'micro-inhale':
          text = 'Sip more air';
          break;
        case 'hold-in':
          text = 'Hold gently';
          break;
        case 'exhale':
          text = 'Release slowly';
          break;
        case 'hold-out':
          text = 'Rest in stillness';
          break;
        case 'prep':
          text = 'Settle in';
          break;
        case 'complete':
          text = 'Practice complete';
          break;
        default:
          return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = this.getPreferredVoice(isFemale);

      if (voice) {
        utterance.voice = voice;
      }

      // Context-adaptive prosody calculation
      let baseRate = 0.90;
      if (pacing === 'soothing') baseRate = 0.84;
      else if (pacing === 'crisp') baseRate = 1.04;

      let basePitch = isFemale ? 1.06 : 0.88;

      // Adapt to routine target
      if (target === 'down-regulation') {
        baseRate *= 0.94;
        basePitch *= 0.96;
      } else if (target === 'energy') {
        baseRate *= 1.06;
        basePitch *= 1.04;
      }

      // Adapt to breathing phase
      if (phase === 'inhale') {
        utterance.pitch = basePitch * 1.03;
        utterance.rate = baseRate;
      } else if (phase === 'exhale' || phase === 'hold-out') {
        utterance.pitch = basePitch * 0.96;
        utterance.rate = baseRate * 0.94;
      } else {
        utterance.pitch = basePitch;
        utterance.rate = baseRate;
      }

      utterance.volume = Math.max(0, Math.min(1, volume));

      // Resilience safety fallback: if speech doesn't actually trigger (e.g. headless/broken speech driver),
      // we detect error and synthesize formant
      let hasStarted = false;
      utterance.onstart = () => {
        hasStarted = true;
      };
      utterance.onerror = () => {
        if (!hasStarted) {
          this.synthesizeProceduralFormantCue(isFemale, phase, volume);
        }
      };

      // Safeguard against silent hang
      const fallbackTimer = window.setTimeout(() => {
        if (!hasStarted && !window.speechSynthesis.speaking) {
          this.synthesizeProceduralFormantCue(isFemale, phase, volume);
        }
      }, 400);

      utterance.onend = () => {
        clearTimeout(fallbackTimer);
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Voice guidance speech exception, deploying procedural acoustic fallback:', err);
      this.synthesizeProceduralFormantCue(isFemale, phase, volume);
    }
  }

  /**
   * Preview a voice model sample with applied prosody settings
   */
  public previewVoice(
    voiceType: 'voice-female' | 'voice-male',
    options: VoiceCueOptions = {}
  ) {
    if (typeof window === 'undefined') return;

    const isFemale = voiceType === 'voice-female';
    const text = isFemale 
      ? 'Welcome. Inhale softly and let your mind settle into tranquility.' 
      : 'Welcome. Breathe in deeply and let your awareness find still presence.';

    if (!('speechSynthesis' in window)) {
      this.synthesizeProceduralFormantCue(isFemale, 'inhale', options.volume ?? 0.9);
      return;
    }

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = this.getPreferredVoice(isFemale);
      if (voice) utterance.voice = voice;

      const pacing = options.pacing || 'soothing';
      let rate = isFemale ? 0.92 : 0.88;
      if (pacing === 'soothing') rate *= 0.92;
      else if (pacing === 'crisp') rate *= 1.08;

      utterance.rate = rate;
      utterance.pitch = isFemale ? 1.06 : 0.88;
      utterance.volume = options.volume ?? 0.95;

      utterance.onerror = () => {
        this.synthesizeProceduralFormantCue(isFemale, 'inhale', options.volume ?? 0.9);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      this.synthesizeProceduralFormantCue(isFemale, 'inhale', options.volume ?? 0.9);
    }
  }
}

export const voiceEngine = VoiceGuidanceEngine.getInstance();
