/**
 * Resilient Spoken Voice Guidance Engine (Dual-Layer Architecture)
 * - Layer 1: Hardened Browser Speech Synthesis (Chrome cancel-race guard, GC utterance retention,
 *            iOS/Safari keep-alive, distinct Female/Male voice matching & pitch differentiation)
 * - Layer 2: 100% Offline Articulatory Phoneme Speech Synthesizer (Web Audio glottal + F1/F2/F3
 *            vocal tract formants + fricative/plosive consonant articulation for guaranteed playback
 *            even in headless/sandboxed iframes or devices without OS TTS voices)
 */

import { BreathPhaseType, NervousSystemTarget, VoicePacingType } from '../types/breathwork';

export interface VoiceCueOptions {
  target?: NervousSystemTarget;
  pacing?: VoicePacingType;
  volume?: number;
}

interface PhonemeKeyframe {
  dur: number;        // seconds
  f1: number;         // Hz
  f2: number;         // Hz
  f3: number;         // Hz
  voiced: number;     // 0..1 glottal amplitude
  noise: number;      // 0..1 consonant / aspiration noise amplitude
  noiseFreq: number;  // Hz noise bandpass center
  noiseQ: number;     // Q factor for fricative/burst shaping
  pitchMult?: number; // relative pitch contour multiplier
}

class VoiceGuidanceEngine {
  private static instance: VoiceGuidanceEngine;
  private voices: SpeechSynthesisVoice[] = [];
  private sharedCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null; // Prevent Chrome GC bug
  private pendingSpeakTimer: number | null = null;
  private fallbackWatchdogTimer: number | null = null;
  private previewSequenceTimer: number | null = null;
  private nativeSpeechStatus: 'unknown' | 'working' | 'unavailable' = 'unknown';
  private isMuted = false;
  private activeNodes: AudioNode[] = [];
  private activeOscs: (OscillatorNode | AudioBufferSourceNode)[] = [];

  private constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.initVoices();
        };
      }
      window.addEventListener('visibilitychange', () => {
        if (!document.hidden) this.resumeIfPaused();
      });
    }
  }

  public static getInstance(): VoiceGuidanceEngine {
    if (!VoiceGuidanceEngine.instance) {
      VoiceGuidanceEngine.instance = new VoiceGuidanceEngine();
    }
    return VoiceGuidanceEngine.instance;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.cancelSpeech();
    }
  }

  /**
   * Must be called inside synchronous user gestures (click/touch/keydown)
   * so Web Audio vocal synthesis and SpeechSynthesis remain unlocked.
   */
  public unlock(externalCtx?: AudioContext | null) {
    if (externalCtx && externalCtx.state !== 'closed') {
      this.sharedCtx = externalCtx;
    } else if (typeof window !== 'undefined' && (!this.sharedCtx || this.sharedCtx.state === 'closed')) {
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          this.sharedCtx = new AudioContextClass();
        }
      } catch {
        // Ignore
      }
    }

    if (this.sharedCtx && this.sharedCtx.state === 'suspended') {
      this.sharedCtx.resume().catch(() => {});
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoices();
      this.resumeIfPaused();
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.sharedCtx || this.sharedCtx.state === 'closed') {
      this.unlock();
    }
    if (this.sharedCtx && this.sharedCtx.state === 'suspended') {
      this.sharedCtx.resume().catch(() => {});
    }
    return this.sharedCtx;
  }

  private resumeIfPaused() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // Ignore
    }
  }

  private initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const loaded = window.speechSynthesis.getVoices();
      if (loaded && loaded.length > 0) {
        this.voices = loaded;
        // Re-allow native check if voices arrived asynchronously
        if (this.nativeSpeechStatus === 'unavailable') {
          this.nativeSpeechStatus = 'unknown';
        }
      }
    } catch {
      // Ignore
    }
  }

  public getPreferredVoice(isFemale: boolean): { voice: SpeechSynthesisVoice | null; isDistinctGender: boolean } {
    if (this.voices.length === 0) {
      this.initVoices();
    }
    if (this.voices.length === 0) {
      return { voice: null, isDistinctGender: false };
    }

    const englishVoices = this.voices.filter(v => v.lang.toLowerCase().startsWith('en'));
    const pool = englishVoices.length > 0 ? englishVoices : this.voices;

    const femaleMatchers = [
      'samantha', 'victoria', 'karen', 'moira', 'fiona', 'zira', 'susan',
      'ava', 'serena', 'allison', 'aria', 'jenny', 'michelle', 'hazel',
      'libby', 'sonia', 'natasha', 'tessa', 'nora', 'shelley', 'sandy',
      'kathy', 'flo', 'female', 'google us english', 'google uk english female',
      'siri', 'zoe', 'stephanie'
    ];

    const maleMatchers = [
      'daniel', 'alex', 'george', 'oliver', 'arthur', 'david', 'mark',
      'guy', 'christopher', 'eric', 'steffan', 'ryan', 'rishi', 'tom',
      'reed', 'eddy', 'aaron', 'albert', 'fred', 'male',
      'google uk english male'
    ];

    const femaleMatch = pool.find(v =>
      femaleMatchers.some(m => v.name.toLowerCase().includes(m))
    );
    const maleMatch = pool.find(v =>
      maleMatchers.some(m => v.name.toLowerCase().includes(m))
    );

    if (isFemale) {
      if (femaleMatch) return { voice: femaleMatch, isDistinctGender: true };
      const fallback = pool.find(v => v !== maleMatch) || pool[0] || null;
      return { voice: fallback, isDistinctGender: false };
    } else {
      if (maleMatch) return { voice: maleMatch, isDistinctGender: true };
      const fallback = pool.find(v => v !== femaleMatch) || pool[1] || pool[0] || null;
      return { voice: fallback, isDistinctGender: false };
    }
  }

  public getVoiceStatusLabel(isFemale: boolean): string {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      this.nativeSpeechStatus === 'unavailable'
    ) {
      return isFemale ? 'Built-in Female Vocal Synth' : 'Built-in Male Vocal Synth';
    }
    const { voice } = this.getPreferredVoice(isFemale);
    if (!voice) {
      return isFemale ? 'Built-in Female Vocal Synth' : 'Built-in Male Vocal Synth';
    }
    return `Natural Voice (${voice.name.split(' ')[0]})`;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.65 + last * 0.35;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private stopActiveSynth() {
    this.activeOscs.forEach(node => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore
      }
    });
    this.activeNodes.forEach(node => {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    });
    this.activeOscs = [];
    this.activeNodes = [];
  }

  /**
   * 100% Offline Articulatory Phoneme Speech Synthesizer
   * Sequences real vowel formant transitions & consonant bursts for clear spoken words.
   */
  private getPhonemeSequence(phase: BreathPhaseType): PhonemeKeyframe[] {
    switch (phase) {
      case 'inhale':
        // "In-hale": /ɪ - n - h - eɪ - l/
        return [
          { dur: 0.11, f1: 420, f2: 1920, f3: 2550, voiced: 0.85, noise: 0.04, noiseFreq: 1800, noiseQ: 2, pitchMult: 0.98 },
          { dur: 0.11, f1: 280, f2: 1150, f3: 2250, voiced: 0.55, noise: 0.02, noiseFreq: 1200, noiseQ: 2, pitchMult: 1.01 },
          { dur: 0.08, f1: 520, f2: 1650, f3: 2450, voiced: 0.05, noise: 0.45, noiseFreq: 1600, noiseQ: 1.4, pitchMult: 1.03 },
          { dur: 0.24, f1: 490, f2: 2050, f3: 2650, voiced: 1.0, noise: 0.02, noiseFreq: 1800, noiseQ: 2, pitchMult: 1.09 },
          { dur: 0.16, f1: 370, f2: 1020, f3: 2450, voiced: 0.72, noise: 0.0, noiseFreq: 1200, noiseQ: 2, pitchMult: 1.04 },
        ];
      case 'micro-inhale':
        // "Sip in": /s - ɪ - p - ɪ - n/
        return [
          { dur: 0.11, f1: 350, f2: 1700, f3: 2600, voiced: 0.0, noise: 0.55, noiseFreq: 4800, noiseQ: 2.5, pitchMult: 1.04 },
          { dur: 0.12, f1: 410, f2: 1920, f3: 2550, voiced: 0.9, noise: 0.02, noiseFreq: 1600, noiseQ: 2, pitchMult: 1.08 },
          { dur: 0.06, f1: 300, f2: 900, f3: 2200, voiced: 0.0, noise: 0.35, noiseFreq: 1200, noiseQ: 1.5, pitchMult: 1.05 },
          { dur: 0.14, f1: 400, f2: 1850, f3: 2500, voiced: 0.85, noise: 0.02, noiseFreq: 1600, noiseQ: 2, pitchMult: 1.1 },
          { dur: 0.11, f1: 280, f2: 1120, f3: 2250, voiced: 0.55, noise: 0.0, noiseFreq: 1100, noiseQ: 2, pitchMult: 1.06 },
        ];
      case 'hold-in':
        // "Hold": /h - oʊ - l - d/
        return [
          { dur: 0.09, f1: 480, f2: 980, f3: 2250, voiced: 0.08, noise: 0.48, noiseFreq: 1100, noiseQ: 1.4, pitchMult: 1.0 },
          { dur: 0.28, f1: 470, f2: 880, f3: 2300, voiced: 1.0, noise: 0.02, noiseFreq: 1000, noiseQ: 2, pitchMult: 1.01 },
          { dur: 0.14, f1: 380, f2: 860, f3: 2450, voiced: 0.72, noise: 0.0, noiseFreq: 1000, noiseQ: 2, pitchMult: 0.97 },
          { dur: 0.08, f1: 290, f2: 1450, f3: 2400, voiced: 0.32, noise: 0.25, noiseFreq: 2600, noiseQ: 1.8, pitchMult: 0.94 },
        ];
      case 'exhale':
        // "Ex-hale": /ɛ - k - s - h - eɪ - l/
        return [
          { dur: 0.12, f1: 580, f2: 1760, f3: 2480, voiced: 0.92, noise: 0.02, noiseFreq: 1700, noiseQ: 2, pitchMult: 1.02 },
          { dur: 0.06, f1: 350, f2: 1500, f3: 2300, voiced: 0.0, noise: 0.32, noiseFreq: 2100, noiseQ: 2.0, pitchMult: 1.0 },
          { dur: 0.11, f1: 380, f2: 1700, f3: 2600, voiced: 0.0, noise: 0.50, noiseFreq: 4600, noiseQ: 2.4, pitchMult: 0.98 },
          { dur: 0.07, f1: 500, f2: 1750, f3: 2450, voiced: 0.08, noise: 0.38, noiseFreq: 1650, noiseQ: 1.4, pitchMult: 0.98 },
          { dur: 0.26, f1: 470, f2: 2050, f3: 2620, voiced: 0.95, noise: 0.02, noiseFreq: 1800, noiseQ: 2, pitchMult: 0.92 },
          { dur: 0.18, f1: 360, f2: 980, f3: 2400, voiced: 0.65, noise: 0.0, noiseFreq: 1200, noiseQ: 2, pitchMult: 0.87 },
        ];
      case 'hold-out':
        // "Rest": /r - ɛ - s - t/
        return [
          { dur: 0.11, f1: 410, f2: 1320, f3: 1620, voiced: 0.78, noise: 0.02, noiseFreq: 1400, noiseQ: 2, pitchMult: 0.96 },
          { dur: 0.24, f1: 570, f2: 1740, f3: 2450, voiced: 0.95, noise: 0.02, noiseFreq: 1700, noiseQ: 2, pitchMult: 0.93 },
          { dur: 0.11, f1: 380, f2: 1680, f3: 2550, voiced: 0.0, noise: 0.48, noiseFreq: 4500, noiseQ: 2.4, pitchMult: 0.9 },
          { dur: 0.07, f1: 320, f2: 1550, f3: 2450, voiced: 0.0, noise: 0.30, noiseFreq: 3200, noiseQ: 1.8, pitchMult: 0.88 },
        ];
      case 'prep':
        // "Set-tle": /s - ɛ - t - ə - l/
        return [
          { dur: 0.11, f1: 380, f2: 1650, f3: 2500, voiced: 0.0, noise: 0.48, noiseFreq: 4400, noiseQ: 2.2, pitchMult: 0.98 },
          { dur: 0.17, f1: 560, f2: 1740, f3: 2450, voiced: 0.95, noise: 0.02, noiseFreq: 1600, noiseQ: 2, pitchMult: 1.0 },
          { dur: 0.06, f1: 340, f2: 1500, f3: 2400, voiced: 0.0, noise: 0.28, noiseFreq: 3000, noiseQ: 1.8, pitchMult: 0.97 },
          { dur: 0.12, f1: 480, f2: 1350, f3: 2350, voiced: 0.75, noise: 0.0, noiseFreq: 1300, noiseQ: 2, pitchMult: 0.95 },
          { dur: 0.14, f1: 360, f2: 960, f3: 2350, voiced: 0.60, noise: 0.0, noiseFreq: 1100, noiseQ: 2, pitchMult: 0.92 },
        ];
      case 'complete':
      default:
        // "Com-plete": /k - ə - m - p - l - iː - t/
        return [
          { dur: 0.06, f1: 350, f2: 1450, f3: 2250, voiced: 0.0, noise: 0.35, noiseFreq: 2000, noiseQ: 1.8, pitchMult: 0.98 },
          { dur: 0.11, f1: 480, f2: 1300, f3: 2300, voiced: 0.78, noise: 0.02, noiseFreq: 1300, noiseQ: 2, pitchMult: 1.0 },
          { dur: 0.10, f1: 270, f2: 950, f3: 2150, voiced: 0.55, noise: 0.0, noiseFreq: 1000, noiseQ: 2, pitchMult: 1.02 },
          { dur: 0.06, f1: 320, f2: 1050, f3: 2200, voiced: 0.0, noise: 0.32, noiseFreq: 1200, noiseQ: 1.5, pitchMult: 1.03 },
          { dur: 0.08, f1: 360, f2: 1200, f3: 2450, voiced: 0.75, noise: 0.0, noiseFreq: 1300, noiseQ: 2, pitchMult: 1.04 },
          { dur: 0.25, f1: 300, f2: 2250, f3: 2850, voiced: 0.98, noise: 0.02, noiseFreq: 2200, noiseQ: 2, pitchMult: 1.0 },
          { dur: 0.07, f1: 320, f2: 1650, f3: 2500, voiced: 0.0, noise: 0.32, noiseFreq: 3400, noiseQ: 2.0, pitchMult: 0.95 },
        ];
    }
  }

  public synthesizeArticulatoryVoice(
    isFemale: boolean,
    phase: BreathPhaseType,
    options: VoiceCueOptions = {}
  ) {
    if (this.isMuted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      this.stopActiveSynth();

      const now = ctx.currentTime + 0.015;
      const pacing = options.pacing || 'soothing';
      const volume = Math.max(0.05, Math.min(1, options.volume ?? 0.95));
      const paceScale = pacing === 'soothing' ? 1.15 : pacing === 'crisp' ? 0.88 : 1.0;

      const keyframes = this.getPhonemeSequence(phase);
      const totalDur = keyframes.reduce((acc, k) => acc + k.dur * paceScale, 0);

      // Female vs Male vocal tract characteristics
      const baseF0 = isFemale ? 208 : 114;
      const tractScale = isFemale ? 1.17 : 0.94;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.65 * volume, now);
      masterGain.connect(ctx.destination);

      // Glottal source (rich sawtooth filtered to human vocal fold spectral slope)
      const glottalOsc = ctx.createOscillator();
      glottalOsc.type = 'sawtooth';

      const glottalSubOsc = ctx.createOscillator();
      glottalSubOsc.type = 'triangle';

      const glottalTilt = ctx.createBiquadFilter();
      glottalTilt.type = 'lowpass';
      glottalTilt.frequency.setValueAtTime(isFemale ? 1450 : 1050, now);
      glottalTilt.Q.value = 0.7;

      // Subtle natural human vibrato (5.1 Hz)
      const vibrato = ctx.createOscillator();
      vibrato.frequency.setValueAtTime(5.1, now);
      const vibratoGain = ctx.createGain();
      vibratoGain.gain.setValueAtTime(isFemale ? 2.6 : 1.5, now);
      vibrato.connect(vibratoGain);
      vibratoGain.connect(glottalOsc.frequency);
      vibratoGain.connect(glottalSubOsc.frequency);

      const voicedGain = ctx.createGain();
      voicedGain.gain.setValueAtTime(0.0001, now);

      glottalOsc.connect(glottalTilt);
      glottalSubOsc.connect(glottalTilt);
      glottalTilt.connect(voicedGain);

      // Parallel vocal tract formants F1, F2, F3
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.Q.value = 5.5;
      const f1Gain = ctx.createGain();
      f1Gain.gain.setValueAtTime(1.15, now);

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.Q.value = 7.0;
      const f2Gain = ctx.createGain();
      f2Gain.gain.setValueAtTime(0.75, now);

      const f3 = ctx.createBiquadFilter();
      f3.type = 'bandpass';
      f3.Q.value = 8.0;
      const f3Gain = ctx.createGain();
      f3Gain.gain.setValueAtTime(0.28, now);

      voicedGain.connect(f1);
      f1.connect(f1Gain);
      f1Gain.connect(masterGain);

      voicedGain.connect(f2);
      f2.connect(f2Gain);
      f2Gain.connect(masterGain);

      voicedGain.connect(f3);
      f3.connect(f3Gain);
      f3Gain.connect(masterGain);

      // Consonant & aspiration noise path
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.getNoiseBuffer(ctx);
      noiseSrc.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);

      // Schedule exact articulatory timeline
      let t = now;
      const first = keyframes[0];
      glottalOsc.frequency.setValueAtTime(baseF0 * (first.pitchMult ?? 1), t);
      glottalSubOsc.frequency.setValueAtTime(baseF0 * (first.pitchMult ?? 1), t);
      f1.frequency.setValueAtTime(first.f1 * tractScale, t);
      f2.frequency.setValueAtTime(first.f2 * tractScale, t);
      f3.frequency.setValueAtTime(first.f3 * tractScale, t);
      noiseFilter.frequency.setValueAtTime(first.noiseFreq, t);
      noiseFilter.Q.setValueAtTime(first.noiseQ, t);

      keyframes.forEach(kf => {
        const segDur = kf.dur * paceScale;
        const rampEnd = t + Math.min(0.035, segDur * 0.45);
        const holdEnd = t + segDur;
        const f0 = baseF0 * (kf.pitchMult ?? 1);

        glottalOsc.frequency.linearRampToValueAtTime(f0, rampEnd);
        glottalSubOsc.frequency.linearRampToValueAtTime(f0, rampEnd);

        f1.frequency.linearRampToValueAtTime(kf.f1 * tractScale, rampEnd);
        f2.frequency.linearRampToValueAtTime(kf.f2 * tractScale, rampEnd);
        f3.frequency.linearRampToValueAtTime(kf.f3 * tractScale, rampEnd);

        voicedGain.gain.linearRampToValueAtTime(Math.max(0.0001, kf.voiced * 0.42), rampEnd);
        noiseFilter.frequency.linearRampToValueAtTime(kf.noiseFreq, rampEnd);
        noiseFilter.Q.linearRampToValueAtTime(kf.noiseQ, rampEnd);
        noiseGain.gain.linearRampToValueAtTime(Math.max(0.0001, kf.noise * 0.16), rampEnd);

        // Hold cleanly to end of phoneme
        voicedGain.gain.setValueAtTime(Math.max(0.0001, kf.voiced * 0.40), Math.max(rampEnd, holdEnd - 0.01));
        noiseGain.gain.setValueAtTime(Math.max(0.0001, kf.noise * 0.14), Math.max(rampEnd, holdEnd - 0.01));

        t = holdEnd;
      });

      // Smooth fade-out at word end
      voicedGain.gain.linearRampToValueAtTime(0.0001, t + 0.06);
      noiseGain.gain.linearRampToValueAtTime(0.0001, t + 0.05);

      const stopAt = now + totalDur + 0.12;
      glottalOsc.start(now);
      glottalOsc.stop(stopAt);
      glottalSubOsc.start(now);
      glottalSubOsc.stop(stopAt);
      vibrato.start(now);
      vibrato.stop(stopAt);
      noiseSrc.start(now);
      noiseSrc.stop(stopAt);

      this.activeOscs = [glottalOsc, glottalSubOsc, vibrato, noiseSrc];
      this.activeNodes = [masterGain, glottalTilt, vibratoGain, voicedGain, f1, f1Gain, f2, f2Gain, f3, f3Gain, noiseFilter, noiseGain];
    } catch {
      // Ignore synthesis failure
    }
  }

  private getPhraseForPhase(phase: BreathPhaseType): string | null {
    switch (phase) {
      case 'inhale': return 'Breathe in';
      case 'micro-inhale': return 'Sip more air';
      case 'hold-in': return 'Hold gently';
      case 'exhale': return 'Exhale slowly';
      case 'hold-out': return 'Rest in stillness';
      case 'prep': return 'Settle in';
      case 'complete': return 'Practice complete';
      default: return null;
    }
  }

  public speakPhaseCue(
    voiceMode: 'female' | 'male',
    phase: BreathPhaseType,
    options: VoiceCueOptions = {}
  ) {
    if (typeof window === 'undefined' || this.isMuted) return;

    const isFemale = voiceMode === 'female';
    const text = this.getPhraseForPhase(phase);
    if (!text) return;

    const pacing = options.pacing || 'soothing';
    const target = options.target || 'down-regulation';
    const volume = options.volume ?? 0.95;

    if (!('speechSynthesis' in window) || this.nativeSpeechStatus === 'unavailable') {
      this.synthesizeArticulatoryVoice(isFemale, phase, options);
      return;
    }

    this.initVoices();
    // If browser reports zero OS voices right now, synthesize articulatory voice immediately
    if (this.voices.length === 0) {
      this.synthesizeArticulatoryVoice(isFemale, phase, options);
      return;
    }

    this.clearTimers();

    const triggerNativeSpeak = () => {
      try {
        this.resumeIfPaused();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        this.activeUtterance = utterance; // Keep strong ref against Chrome GC

        const { voice, isDistinctGender } = this.getPreferredVoice(isFemale);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'en-US';
        }

        let baseRate = 0.92;
        if (pacing === 'soothing') baseRate = 0.84;
        else if (pacing === 'crisp') baseRate = 1.04;

        let basePitch = isFemale
          ? (isDistinctGender ? 1.04 : 1.14)
          : (isDistinctGender ? 0.92 : 0.74);

        if (target === 'down-regulation') {
          baseRate *= 0.95;
        } else if (target === 'energy') {
          baseRate *= 1.05;
        }

        if (phase === 'inhale') {
          utterance.pitch = basePitch * 1.02;
          utterance.rate = baseRate;
        } else if (phase === 'exhale' || phase === 'hold-out') {
          utterance.pitch = basePitch * 0.96;
          utterance.rate = baseRate * 0.94;
        } else {
          utterance.pitch = basePitch;
          utterance.rate = baseRate;
        }

        utterance.volume = Math.max(0, Math.min(1, volume));

        let hasStarted = false;
        utterance.onstart = () => {
          hasStarted = true;
          this.nativeSpeechStatus = 'working';
          if (this.fallbackWatchdogTimer) {
            clearTimeout(this.fallbackWatchdogTimer);
            this.fallbackWatchdogTimer = null;
          }
        };

        utterance.onerror = () => {
          if (this.fallbackWatchdogTimer) {
            clearTimeout(this.fallbackWatchdogTimer);
            this.fallbackWatchdogTimer = null;
          }
          if (!hasStarted && !this.isMuted) {
            this.nativeSpeechStatus = 'unavailable';
            this.synthesizeArticulatoryVoice(isFemale, phase, options);
          }
        };

        utterance.onend = () => {
          if (this.fallbackWatchdogTimer) {
            clearTimeout(this.fallbackWatchdogTimer);
            this.fallbackWatchdogTimer = null;
          }
          if (this.activeUtterance === utterance) {
            this.activeUtterance = null;
          }
        };

        // Watchdog: if Chromium/iframe drops speechSynthesis silently without firing onstart
        this.fallbackWatchdogTimer = window.setTimeout(() => {
          this.fallbackWatchdogTimer = null;
          if (!hasStarted && !this.isMuted) {
            this.nativeSpeechStatus = 'unavailable';
            try {
              window.speechSynthesis.cancel();
            } catch {
              // Ignore
            }
            this.synthesizeArticulatoryVoice(isFemale, phase, options);
          }
        }, 500);

        window.speechSynthesis.speak(utterance);
      } catch {
        this.nativeSpeechStatus = 'unavailable';
        this.synthesizeArticulatoryVoice(isFemale, phase, options);
      }
    };

    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        // Avoid Chrome's cancel()+speak() same-tick drop bug
        this.pendingSpeakTimer = window.setTimeout(() => {
          this.pendingSpeakTimer = null;
          triggerNativeSpeak();
        }, 65);
      } else {
        triggerNativeSpeak();
      }
    } catch {
      this.synthesizeArticulatoryVoice(isFemale, phase, options);
    }
  }

  public previewVoice(
    voiceMode: 'female' | 'male',
    options: VoiceCueOptions = {}
  ) {
    if (typeof window === 'undefined') return;
    this.unlock();

    const isFemale = voiceMode === 'female';
    const text = isFemale
      ? 'Breathe in softly, and exhale into calm stillness.'
      : 'Breathe in deeply, and release tension as you exhale.';

    if (!('speechSynthesis' in window) || this.nativeSpeechStatus === 'unavailable') {
      this.playPreviewArticulatoryPair(isFemale, options);
      return;
    }

    this.initVoices();
    if (this.voices.length === 0) {
      this.playPreviewArticulatoryPair(isFemale, options);
      return;
    }

    this.clearTimers();

    const runPreview = () => {
      try {
        this.resumeIfPaused();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        this.activeUtterance = utterance;

        const { voice, isDistinctGender } = this.getPreferredVoice(isFemale);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'en-US';
        }

        const pacing = options.pacing || 'soothing';
        let rate = 0.90;
        if (pacing === 'soothing') rate = 0.84;
        else if (pacing === 'crisp') rate = 1.04;

        utterance.rate = rate;
        utterance.pitch = isFemale
          ? (isDistinctGender ? 1.05 : 1.14)
          : (isDistinctGender ? 0.91 : 0.74);
        utterance.volume = Math.max(0, Math.min(1, options.volume ?? 0.95));

        let hasStarted = false;
        utterance.onstart = () => {
          hasStarted = true;
          this.nativeSpeechStatus = 'working';
          if (this.fallbackWatchdogTimer) {
            clearTimeout(this.fallbackWatchdogTimer);
            this.fallbackWatchdogTimer = null;
          }
        };

        utterance.onerror = () => {
          if (!hasStarted) {
            this.nativeSpeechStatus = 'unavailable';
            this.playPreviewArticulatoryPair(isFemale, options);
          }
        };

        utterance.onend = () => {
          if (this.activeUtterance === utterance) {
            this.activeUtterance = null;
          }
        };

        this.fallbackWatchdogTimer = window.setTimeout(() => {
          this.fallbackWatchdogTimer = null;
          if (!hasStarted) {
            this.nativeSpeechStatus = 'unavailable';
            try {
              window.speechSynthesis.cancel();
            } catch {
              // Ignore
            }
            this.playPreviewArticulatoryPair(isFemale, options);
          }
        }, 500);

        window.speechSynthesis.speak(utterance);
      } catch {
        this.playPreviewArticulatoryPair(isFemale, options);
      }
    };

    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        this.pendingSpeakTimer = window.setTimeout(() => {
          this.pendingSpeakTimer = null;
          runPreview();
        }, 65);
      } else {
        runPreview();
      }
    } catch {
      this.playPreviewArticulatoryPair(isFemale, options);
    }
  }

  private playPreviewArticulatoryPair(isFemale: boolean, options: VoiceCueOptions) {
    this.synthesizeArticulatoryVoice(isFemale, 'inhale', options);
    this.previewSequenceTimer = window.setTimeout(() => {
      this.previewSequenceTimer = null;
      if (!this.isMuted) {
        this.synthesizeArticulatoryVoice(isFemale, 'exhale', options);
      }
    }, 950);
  }

  private clearTimers() {
    if (this.pendingSpeakTimer !== null) {
      clearTimeout(this.pendingSpeakTimer);
      this.pendingSpeakTimer = null;
    }
    if (this.fallbackWatchdogTimer !== null) {
      clearTimeout(this.fallbackWatchdogTimer);
      this.fallbackWatchdogTimer = null;
    }
    if (this.previewSequenceTimer !== null) {
      clearTimeout(this.previewSequenceTimer);
      this.previewSequenceTimer = null;
    }
  }

  public cancelSpeech() {
    this.clearTimers();
    this.stopActiveSynth();
    this.activeUtterance = null;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }
}

export const voiceEngine = VoiceGuidanceEngine.getInstance();
