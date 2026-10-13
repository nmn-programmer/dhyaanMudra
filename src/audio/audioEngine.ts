/**
 * Procedural Web Audio Synthesis Engine
 * 100% Client-Side Procedural Synthesis - Zero external MP3/WAV assets.
 * Production-hardened for iOS Safari, mobile interruption handling, and click-free audio synthesis.
 * 
 * Features:
 * - Tibetan Singing Bowl (Dual Sine Acoustic Theta Binaural Beat)
 * - Zen Temple Bell & Warm Analog Pad Chimes
 * - Continuous Ambient Soundscapes (Brown Noise & Ocean Surge)
 * - Somatic Frequency Tuning (432 Hz Natural Resonance, 528 Hz Miracle Tone, 396 Hz Grounding Earth)
 * - Inhale/Exhale Organic Airflow Textural Biofeedback (Eyes-Closed Somatic Practice)
 * - Zero-Failure Spoken Voice Guidance with Context-Adaptive Prosody
 */

import { 
  AudioGuidanceType, 
  AmbientSoundType, 
  BreathPhaseType, 
  SomaticFrequencyType, 
  NervousSystemTarget, 
  VoicePacingType 
} from '../types/breathwork';
import { voiceEngine, VoiceCueOptions } from './voiceGuidanceEngine';

class WebAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private somaticGain: GainNode | null = null;
  private airflowGain: GainNode | null = null;

  // Ambient sound state
  private currentAmbientSource: AudioBufferSourceNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;

  // Somatic frequency state
  private currentSomaticType: SomaticFrequencyType = 'none';
  private somaticOscillators: OscillatorNode[] = [];
  private somaticSubGains: GainNode[] = [];

  // Airflow biofeedback state
  private airflowSource: AudioBufferSourceNode | null = null;
  private airflowFilter: BiquadFilterNode | null = null;
  private airflowPanner: StereoPannerNode | null = null;

  private isUnlocked = false;

  constructor() {
    // Add global auto-unlock listeners for mobile browsers (iOS WebKit / Android Chrome)
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        if (!this.isUnlocked) {
          this.ensureRunning();
          this.isUnlocked = true;
        }
      };
      window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
      window.addEventListener('touchend', unlockAudio, { once: true, passive: true });
      window.addEventListener('click', unlockAudio, { once: true, passive: true });
      window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
    }
  }

  private initContext() {
    if (this.ctx && this.ctx.state !== 'closed') {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      // Master output node
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Ambient soundscape bus
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      this.ambientGain.connect(this.masterGain);

      // Somatic frequency tuning bus
      this.somaticGain = this.ctx.createGain();
      this.somaticGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.somaticGain.connect(this.masterGain);

      // Airflow biofeedback bus
      this.airflowGain = this.ctx.createGain();
      this.airflowGain.gain.setValueAtTime(0.20, this.ctx.currentTime);
      this.airflowGain.connect(this.masterGain);
    } catch (e) {
      console.warn('Web Audio API could not be initialized:', e);
    }
  }

  public ensureRunning() {
    this.initContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Generates a 6-second seamlessly looping Brown Noise AudioBuffer
   */
  private getBrownNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.brownNoiseBuffer) return this.brownNoiseBuffer;

    const sampleRate = this.ctx.sampleRate;
    const duration = 6.0;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(2, bufferSize, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const channelData = buffer.getChannelData(channel);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        channelData[i] = lastOut * 3.5;
      }
      const fadeLen = Math.floor(sampleRate * 0.08);
      for (let i = 0; i < fadeLen; i++) {
        const ratio = i / fadeLen;
        channelData[i] *= ratio;
        channelData[bufferSize - 1 - i] *= ratio;
      }
    }

    this.brownNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Generates a silky pink/white noise buffer for natural nasal/mouth airflow simulation
   */
  private getAirflowNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.whiteNoiseBuffer) return this.whiteNoiseBuffer;

    const sampleRate = this.ctx.sampleRate;
    const duration = 8.0;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(2, bufferSize, sampleRate);

    // Filtered pinkish noise for organic breath texture
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      // Boundary crossfade
      const fadeLen = Math.floor(sampleRate * 0.1);
      for (let i = 0; i < fadeLen; i++) {
        const ratio = i / fadeLen;
        data[i] *= ratio;
        data[bufferSize - 1 - i] *= ratio;
      }
    }

    this.whiteNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Play Phase Guidance Chime or Spoken Voice Cue
   */
  public playPhaseCue(
    cueType: AudioGuidanceType, 
    phase: BreathPhaseType,
    voiceOptions?: VoiceCueOptions
  ) {
    if (cueType === 'silent') return;
    this.ensureRunning();

    if (cueType === 'voice-female' || cueType === 'voice-male') {
      voiceEngine.speakPhaseCue(cueType, phase, voiceOptions);
      if (this.ctx && this.masterGain) {
        this.synthesizeSoftCueBed(phase, this.ctx.currentTime);
      }
      return;
    }

    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    if (cueType === 'singing-bowl') {
      this.synthesizeSingingBowl(phase, now);
    } else if (cueType === 'zen-bell') {
      this.synthesizeZenBell(phase, now);
    } else if (cueType === 'synth-hum') {
      this.synthesizeSynthHum(phase, now);
    }
  }

  /**
   * Delicate acoustic harmonic bed behind spoken voice cues
   */
  private synthesizeSoftCueBed(phase: BreathPhaseType, now: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const freq = phase === 'inhale' ? 432 : (phase === 'exhale' ? 324 : 384);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  /**
   * Tibetan Singing Bowl (Dual Sine Wave Acoustic Theta Binaural Beat)
   */
  private synthesizeSingingBowl(phase: BreathPhaseType, now: number) {
    if (!this.ctx || !this.masterGain) return;

    let baseFreq = 432;
    if (phase === 'inhale') baseFreq = 432;
    else if (phase === 'hold-in' || phase === 'hold-out') baseFreq = 384;
    else if (phase === 'exhale') baseFreq = 324;
    else if (phase === 'micro-inhale') baseFreq = 480;

    const beatDiff = 4; // 4 Hz binaural theta pulsation
    const duration = phase === 'complete' ? 6.5 : 4.2;

    const bowlGain = this.ctx.createGain();
    bowlGain.gain.setValueAtTime(0.0001, now);
    bowlGain.gain.exponentialRampToValueAtTime(0.65, now + 0.08);
    bowlGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    bowlGain.connect(this.masterGain);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq + beatDiff, now);

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(baseFreq * 2.05, now);
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);
    osc3.connect(overtoneGain);
    overtoneGain.connect(bowlGain);

    const osc4 = this.ctx.createOscillator();
    osc4.type = 'sine';
    osc4.frequency.setValueAtTime(baseFreq * 3.12, now);
    const highOvertoneGain = this.ctx.createGain();
    highOvertoneGain.gain.setValueAtTime(0.08, now);
    osc4.connect(highOvertoneGain);
    highOvertoneGain.connect(bowlGain);

    osc1.connect(bowlGain);
    osc2.connect(bowlGain);

    [osc1, osc2, osc3, osc4].forEach(osc => {
      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  /**
   * Zen Temple Bell
   */
  private synthesizeZenBell(phase: BreathPhaseType, now: number) {
    if (!this.ctx || !this.masterGain) return;

    let baseFreq = 852;
    if (phase === 'inhale') baseFreq = 741;
    else if (phase === 'hold-in' || phase === 'hold-out') baseFreq = 639;
    else if (phase === 'exhale') baseFreq = 528;
    else if (phase === 'micro-inhale') baseFreq = 963;

    const bellGain = this.ctx.createGain();
    bellGain.gain.setValueAtTime(0.0001, now);
    bellGain.gain.linearRampToValueAtTime(0.7, now + 0.004);
    bellGain.gain.exponentialRampToValueAtTime(0.2, now + 0.4);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
    bellGain.connect(this.masterGain);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2.01, now);

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(baseFreq * 3.24, now);

    const osc4 = this.ctx.createOscillator();
    osc4.type = 'sine';
    osc4.frequency.setValueAtTime(baseFreq * 4.41, now);

    const partialGain = this.ctx.createGain();
    partialGain.gain.setValueAtTime(0.25, now);
    osc2.connect(partialGain);
    osc3.connect(partialGain);
    osc4.connect(partialGain);
    partialGain.connect(bellGain);

    osc1.connect(bellGain);

    [osc1, osc2, osc3, osc4].forEach(osc => {
      osc.start(now);
      osc.stop(now + 4.0);
    });
  }

  /**
   * Pure Synth Hum (Warm Analog Pad Swell)
   */
  private synthesizeSynthHum(phase: BreathPhaseType, now: number) {
    if (!this.ctx || !this.masterGain) return;

    const chordNotes = phase === 'exhale' 
      ? [110, 164.81, 220, 261.63]
      : [110, 138.59, 164.81, 220];

    const humGain = this.ctx.createGain();
    humGain.gain.setValueAtTime(0.0001, now);
    humGain.gain.linearRampToValueAtTime(0.45, now + 0.8);
    humGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.9);
    filter.frequency.exponentialRampToValueAtTime(300, now + 3.5);
    filter.Q.value = 2.0;

    humGain.connect(filter);
    filter.connect(this.masterGain);

    chordNotes.forEach(freq => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(humGain);
      osc.start(now);
      osc.stop(now + 3.6);
    });
  }

  /**
   * Celebratory Chime
   */
  public playCompletionChime() {
    this.ensureRunning();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [528, 660, 792, 1056];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const noteTime = now + idx * 0.22;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.linearRampToValueAtTime(0.35, noteTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 3.2);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(noteTime);
      osc.stop(noteTime + 3.3);
    });
  }

  /**
   * =========================================================================
   * SOMATIC FREQUENCY TUNING (432 Hz, 528 Hz, 396 Hz)
   * 100% Procedural Web Audio Solfeggio & Harmonic Generator
   * =========================================================================
   */
  public setSomaticFrequency(type: SomaticFrequencyType, volume = 0.35) {
    this.ensureRunning();
    if (!this.ctx || !this.somaticGain) return;

    // Smoothly stop existing somatic oscillators
    this.stopSomaticFrequency();
    this.currentSomaticType = type;

    if (type === 'none') return;

    const now = this.ctx.currentTime;
    const clampedVol = Math.max(0, Math.min(1, volume));
    this.somaticGain.gain.setTargetAtTime(clampedVol, now, 0.05);

    if (type === '432hz') {
      // 432 Hz Natural Harmonic Resonance + 4 Hz Theta Binaural Difference Tone (436 Hz)
      // Generates acoustic parasympathetic nervous tone
      const baseFreq = 432;
      const thetaBeat = 4; // 436 Hz

      const oscLeft = this.ctx.createOscillator();
      oscLeft.type = 'sine';
      oscLeft.frequency.setValueAtTime(baseFreq, now);

      const oscRight = this.ctx.createOscillator();
      oscRight.type = 'sine';
      oscRight.frequency.setValueAtTime(baseFreq + thetaBeat, now);

      // Subtle sub-octave warmth
      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(baseFreq / 2, now); // 216 Hz

      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.18, now);
      subOsc.connect(subGain);
      subGain.connect(this.somaticGain);

      oscLeft.connect(this.somaticGain);
      oscRight.connect(this.somaticGain);

      [oscLeft, oscRight, subOsc].forEach(osc => osc.start(now));
      this.somaticOscillators = [oscLeft, oscRight, subOsc];
      this.somaticSubGains = [subGain];

    } else if (type === '528hz') {
      // 528 Hz "Miracle Tone" with Golden Ratio (Phi 1.618) Harmonic Overtones
      // Promotes cellular relaxation and deep tranquility
      const baseFreq = 528;
      const phiUpper = Math.round(baseFreq * 1.618); // 854 Hz
      const phiLower = Math.round(baseFreq * 0.618); // 326 Hz

      const oscMain = this.ctx.createOscillator();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(baseFreq, now);

      const oscUpper = this.ctx.createOscillator();
      oscUpper.type = 'sine';
      oscUpper.frequency.setValueAtTime(phiUpper, now);
      const gainUpper = this.ctx.createGain();
      gainUpper.gain.setValueAtTime(0.12, now);
      oscUpper.connect(gainUpper);
      gainUpper.connect(this.somaticGain);

      const oscLower = this.ctx.createOscillator();
      oscLower.type = 'sine';
      oscLower.frequency.setValueAtTime(phiLower, now);
      const gainLower = this.ctx.createGain();
      gainLower.gain.setValueAtTime(0.20, now);
      oscLower.connect(gainLower);
      gainLower.connect(this.somaticGain);

      oscMain.connect(this.somaticGain);

      [oscMain, oscUpper, oscLower].forEach(osc => osc.start(now));
      this.somaticOscillators = [oscMain, oscUpper, oscLower];
      this.somaticSubGains = [gainUpper, gainLower];

    } else if (type === '396hz') {
      // 396 Hz Grounding Earth Resonance
      // Releasing tension, dread, and somatic anxiety
      const baseFreq = 396;
      const subOctave = baseFreq / 2; // 198 Hz deep root

      const oscMain = this.ctx.createOscillator();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(baseFreq, now);

      const oscSub = this.ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(subOctave, now);
      const gainSub = this.ctx.createGain();
      gainSub.gain.setValueAtTime(0.32, now);
      oscSub.connect(gainSub);
      gainSub.connect(this.somaticGain);

      // Warm 5th harmonic presence
      const osc5th = this.ctx.createOscillator();
      osc5th.type = 'sine';
      osc5th.frequency.setValueAtTime(baseFreq * 1.5, now); // 594 Hz
      const gain5th = this.ctx.createGain();
      gain5th.gain.setValueAtTime(0.08, now);
      osc5th.connect(gain5th);
      gain5th.connect(this.somaticGain);

      oscMain.connect(this.somaticGain);

      [oscMain, oscSub, osc5th].forEach(osc => osc.start(now));
      this.somaticOscillators = [oscMain, oscSub, osc5th];
      this.somaticSubGains = [gainSub, gain5th];
    }
  }

  public setSomaticFrequencyVolume(volume: number) {
    if (!this.ctx || !this.somaticGain) return;
    const clamped = Math.max(0, Math.min(1, volume));
    this.somaticGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.08);
  }

  private stopSomaticFrequency() {
    this.somaticOscillators.forEach(osc => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore
      }
    });
    this.somaticSubGains.forEach(gain => {
      try {
        gain.disconnect();
      } catch {
        // Ignore
      }
    });
    this.somaticOscillators = [];
    this.somaticSubGains = [];
  }

  /**
   * =========================================================================
   * INHALE & EXHALE ORGANIC AIRFLOW TEXTURAL BIOFEEDBACK
   * Synthesizes soft nasal inhale rush and gentle mouth exhale sigh
   * Tailored for practitioners with closed eyes
   * =========================================================================
   */
  public triggerAirflowPhase(phase: BreathPhaseType, durationSeconds: number, enabled = true) {
    if (!enabled) {
      this.stopAirflow();
      return;
    }
    this.ensureRunning();
    if (!this.ctx || !this.airflowGain) return;

    this.stopAirflow();

    // Only active during inhalation and exhalation phases
    if (phase !== 'inhale' && phase !== 'micro-inhale' && phase !== 'exhale') {
      return;
    }

    const buffer = this.getAirflowNoiseBuffer();
    if (!buffer) return;

    const now = this.ctx.currentTime;
    const dur = Math.max(0.5, durationSeconds);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    // Resonant acoustic filter for vocal/nasal tract flow
    const filter = this.ctx.createBiquadFilter();

    // Phase-specific envelope & filter configuration
    const envelopeGain = this.ctx.createGain();
    envelopeGain.gain.setValueAtTime(0.0001, now);

    if (phase === 'inhale') {
      // Soft Nasal Inhale Rush:
      // Bandpass noise centered at ~1400 Hz swelling up to top of breath
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(1700, now + dur * 0.8);
      filter.Q.value = 1.6;

      // Swells with natural sigmoid curve, gently easing at the top
      envelopeGain.gain.exponentialRampToValueAtTime(0.24, now + dur * 0.75);
      envelopeGain.gain.linearRampToValueAtTime(0.0001, now + dur);

    } else if (phase === 'micro-inhale') {
      // Rapid top-up inhale sip
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + dur * 0.6);
      filter.Q.value = 2.0;

      envelopeGain.gain.linearRampToValueAtTime(0.22, now + dur * 0.5);
      envelopeGain.gain.linearRampToValueAtTime(0.0001, now + dur);

    } else if (phase === 'exhale') {
      // Gentle Ocean-Mouth Exhale Sigh:
      // Warm low-pass pink breath (~650 Hz cutoff) with subtle vowel resonance
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + dur * 0.9);
      filter.Q.value = 1.4;

      // Gentle onset sigh that slowly diffuses into deep stillness
      envelopeGain.gain.linearRampToValueAtTime(0.26, now + 0.3);
      envelopeGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }

    source.connect(filter);
    filter.connect(envelopeGain);
    envelopeGain.connect(this.airflowGain);

    source.start(now);
    source.stop(now + dur + 0.1);

    this.airflowSource = source;
    this.airflowFilter = filter;
  }

  public stopAirflow() {
    if (this.airflowSource) {
      try {
        this.airflowSource.stop();
        this.airflowSource.disconnect();
      } catch {
        // Ignore
      }
      this.airflowSource = null;
    }
    if (this.airflowFilter) {
      try {
        this.airflowFilter.disconnect();
      } catch {
        // Ignore
      }
      this.airflowFilter = null;
    }
  }

  /**
   * =========================================================================
   * AMBIENT SOUNDSCAPES CONTROL
   * =========================================================================
   */
  public setAmbientSound(type: AmbientSoundType, volume = 0.25) {
    this.ensureRunning();
    if (!this.ctx || !this.ambientGain) return;

    this.stopAmbientSound();

    if (type === 'none') {
      return;
    }

    const safeVol = Math.max(0, Math.min(1, volume));
    this.ambientGain.gain.setValueAtTime(safeVol, this.ctx.currentTime);

    if (type === 'brown-noise') {
      this.startBrownNoise();
    } else if (type === 'ocean-surge') {
      this.startOceanSurge();
    }
  }

  public setAmbientVolume(volume: number) {
    if (!this.ctx || !this.ambientGain) return;
    const clamped = Math.max(0, Math.min(1, volume));
    this.ambientGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.1);
  }

  private stopAmbientSound() {
    if (this.currentAmbientSource) {
      try {
        this.currentAmbientSource.stop();
        this.currentAmbientSource.disconnect();
      } catch {
        // Ignore
      }
      this.currentAmbientSource = null;
    }
    if (this.ambientLfo) {
      try {
        this.ambientLfo.stop();
        this.ambientLfo.disconnect();
      } catch {
        // Ignore
      }
      this.ambientLfo = null;
    }
    if (this.ambientFilter) {
      try {
        this.ambientFilter.disconnect();
      } catch {
        // Ignore
      }
      this.ambientFilter = null;
    }
  }

  private startBrownNoise() {
    if (!this.ctx || !this.ambientGain) return;
    const buffer = this.getBrownNoiseBuffer();
    if (!buffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, this.ctx.currentTime);
    filter.Q.value = 1.0;

    source.connect(filter);
    filter.connect(this.ambientGain);
    source.start();

    this.currentAmbientSource = source;
    this.ambientFilter = filter;
  }

  private startOceanSurge() {
    if (!this.ctx || !this.ambientGain) return;
    const buffer = this.getBrownNoiseBuffer();
    if (!buffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, this.ctx.currentTime);
    filter.Q.value = 2.4;

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.1, this.ctx.currentTime);

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(240, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    source.connect(filter);
    filter.connect(this.ambientGain);

    source.start();
    lfo.start();

    this.currentAmbientSource = source;
    this.ambientLfo = lfo;
    this.ambientFilter = filter;
  }

  public suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
}

export const audioEngine = new WebAudioEngine();
