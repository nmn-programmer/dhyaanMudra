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
  VoiceGuidanceMode
} from '../types/breathwork';
import { voiceEngine, VoiceCueOptions } from './voiceGuidanceEngine';

class WebAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private reactiveResult = { level: 0, low: 0, mid: 0, high: 0 };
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
  private activeSomaticBus: GainNode | null = null;
  private somaticPreviewTimerId: number | null = null;

  // Ambient per-instance gain bus
  private activeAmbientBus: GainNode | null = null;

  // Airflow biofeedback state
  private airflowSource: AudioBufferSourceNode | null = null;
  private airflowFilter: BiquadFilterNode | null = null;

  private isUnlocked = false;
  private isMuted = false;
  private stereoBinauralEnabled = true;

  public setStereoBinauralEnabled(enabled: boolean) {
    this.stereoBinauralEnabled = enabled;
  }

  private createOptionalPanner(pan: number): StereoPannerNode | null {
    if (!this.ctx || !this.stereoBinauralEnabled) return null;
    if (typeof this.ctx.createStereoPanner !== 'function') return null;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
    return panner;
  }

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

      // Master output node -> AnalyserNode -> Destination
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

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
    voiceEngine.unlock(this.ctx);
  }

  /**
   * Re-unlocks and resumes Web Audio & voice engine when returning from screen lock or background tab.
   */
  public resumeIfNeeded() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    } else if (!this.ctx) {
      this.ensureRunning();
    }
    voiceEngine.unlock(this.ctx);
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    voiceEngine.setMuted(muted);
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
  }

  /**
   * Samples live Web Audio spectrum energy (0..1) across low/mid/high bands with zero per-frame allocations.
   */
  public getAudioReactiveData(): { level: number; low: number; mid: number; high: number } {
    if (!this.analyser || !this.freqData || !this.ctx || this.ctx.state !== 'running' || this.isMuted) {
      this.reactiveResult.level = 0;
      this.reactiveResult.low = 0;
      this.reactiveResult.mid = 0;
      this.reactiveResult.high = 0;
      return this.reactiveResult;
    }

    this.analyser.getByteFrequencyData(this.freqData);
    const len = this.freqData.length;
    if (len === 0) {
      this.reactiveResult.level = 0;
      this.reactiveResult.low = 0;
      this.reactiveResult.mid = 0;
      this.reactiveResult.high = 0;
      return this.reactiveResult;
    }

    const lowEnd = Math.min(8, len);
    const midEnd = Math.min(26, len);
    let lowSum = 0;
    let midSum = 0;
    let highSum = 0;

    for (let i = 0; i < lowEnd; i++) lowSum += this.freqData[i];
    for (let i = lowEnd; i < midEnd; i++) midSum += this.freqData[i];
    for (let i = midEnd; i < len; i++) highSum += this.freqData[i];

    const low = lowEnd > 0 ? lowSum / (lowEnd * 255) : 0;
    const mid = midEnd > lowEnd ? midSum / ((midEnd - lowEnd) * 255) : 0;
    const high = len > midEnd ? highSum / ((len - midEnd) * 255) : 0;

    this.reactiveResult.low = low;
    this.reactiveResult.mid = mid;
    this.reactiveResult.high = high;
    this.reactiveResult.level = Math.min(1, low * 0.46 + mid * 0.38 + high * 0.16);
    return this.reactiveResult;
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
   * Play Acoustic Phase Chime and/or Live Spoken Voice Cue
   */
  public playPhaseCue(
    cueType: AudioGuidanceType,
    phase: BreathPhaseType,
    voiceMode: VoiceGuidanceMode = 'none',
    voiceOptions?: VoiceCueOptions
  ) {
    this.ensureRunning();
    if (this.isMuted) return;

    const hasVoice = voiceMode === 'female' || voiceMode === 'male';
    if (hasVoice) {
      voiceEngine.speakPhaseCue(voiceMode, phase, voiceOptions);
    }

    if (cueType === 'silent') return;
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    // Gently soften acoustic chimes if live spoken voice is also active
    const levelScale = hasVoice ? 0.52 : 1.0;

    if (cueType === 'singing-bowl') {
      this.synthesizeSingingBowl(phase, now, levelScale);
    } else if (cueType === 'zen-bell') {
      this.synthesizeZenBell(phase, now, levelScale);
    } else if (cueType === 'synth-hum') {
      this.synthesizeSynthHum(phase, now, levelScale);
    }
  }

  /**
   * Tibetan Singing Bowl (Dual Sine Wave Acoustic Theta Binaural Beat)
   */
  private synthesizeSingingBowl(phase: BreathPhaseType, now: number, levelScale = 1.0) {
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
    bowlGain.gain.exponentialRampToValueAtTime(0.65 * levelScale, now + 0.08);
    bowlGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    bowlGain.connect(this.masterGain);

    const leftPan = this.createOptionalPanner(-0.55);
    const rightPan = this.createOptionalPanner(0.55);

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

    if (leftPan && rightPan) {
      osc1.connect(leftPan);
      leftPan.connect(bowlGain);
      osc2.connect(rightPan);
      rightPan.connect(bowlGain);
    } else {
      osc1.connect(bowlGain);
      osc2.connect(bowlGain);
    }

    [osc1, osc2, osc3, osc4].forEach(osc => {
      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  /**
   * Zen Temple Bell
   */
  private synthesizeZenBell(phase: BreathPhaseType, now: number, levelScale = 1.0) {
    if (!this.ctx || !this.masterGain) return;

    let baseFreq = 852;
    if (phase === 'inhale') baseFreq = 741;
    else if (phase === 'hold-in' || phase === 'hold-out') baseFreq = 639;
    else if (phase === 'exhale') baseFreq = 528;
    else if (phase === 'micro-inhale') baseFreq = 963;

    const bellGain = this.ctx.createGain();
    bellGain.gain.setValueAtTime(0.0001, now);
    bellGain.gain.linearRampToValueAtTime(0.7 * levelScale, now + 0.004);
    bellGain.gain.exponentialRampToValueAtTime(0.2 * levelScale, now + 0.4);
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
  private synthesizeSynthHum(phase: BreathPhaseType, now: number, levelScale = 1.0) {
    if (!this.ctx || !this.masterGain) return;

    const chordNotes = phase === 'exhale' 
      ? [110, 164.81, 220, 261.63]
      : [110, 138.59, 164.81, 220];

    const humGain = this.ctx.createGain();
    humGain.gain.setValueAtTime(0.0001, now);
    humGain.gain.linearRampToValueAtTime(0.45 * levelScale, now + 0.8);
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
   * Warm two-note chime marking a seamless transition between Playlist stages
   */
  public playStageTransitionChime() {
    this.ensureRunning();
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [432, 648];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const noteTime = now + idx * 0.18;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.linearRampToValueAtTime(0.32, noteTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 2.6);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(noteTime);
      osc.stop(noteTime + 2.7);
    });
  }

  /**
   * Celebratory Chime
   */
  public playCompletionChime() {
    this.ensureRunning();
    if (this.isMuted || !this.ctx || !this.masterGain) return;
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
  public previewSomaticFrequency(type: SomaticFrequencyType, volume = 0.35) {
    if (this.somaticPreviewTimerId !== null) {
      window.clearTimeout(this.somaticPreviewTimerId);
      this.somaticPreviewTimerId = null;
    }
    if (type === 'none') {
      this.stopSomaticFrequency();
      return;
    }
    this.setSomaticFrequency(type, volume);
    this.somaticPreviewTimerId = window.setTimeout(() => {
      this.somaticPreviewTimerId = null;
      this.stopSomaticFrequency();
    }, 1800);
  }

  public setSomaticFrequency(type: SomaticFrequencyType, volume = 0.35) {
    if (this.somaticPreviewTimerId !== null) {
      window.clearTimeout(this.somaticPreviewTimerId);
      this.somaticPreviewTimerId = null;
    }
    this.ensureRunning();
    if (!this.ctx || !this.somaticGain) return;

    // Smoothly stop existing somatic oscillators on their own isolated bus
    this.stopSomaticFrequency();
    this.currentSomaticType = type;

    if (type === 'none') return;

    const now = this.ctx.currentTime;
    const clampedVol = Math.max(0, Math.min(1, volume));
    this.somaticGain.gain.setTargetAtTime(clampedVol, now, 0.05);

    const sessionBus = this.ctx.createGain();
    sessionBus.gain.setValueAtTime(0.0001, now);
    sessionBus.gain.linearRampToValueAtTime(1.0, now + 0.08);
    sessionBus.connect(this.somaticGain);
    this.activeSomaticBus = sessionBus;

    const leftPan = this.createOptionalPanner(-0.75);
    const rightPan = this.createOptionalPanner(0.75);

    if (type === '432hz') {
      // 432 Hz Natural Harmonic Resonance + 4 Hz Theta Binaural Difference Tone (436 Hz)
      const baseFreq = 432;
      const thetaBeat = 4;

      const oscLeft = this.ctx.createOscillator();
      oscLeft.type = 'sine';
      oscLeft.frequency.setValueAtTime(baseFreq, now);

      const oscRight = this.ctx.createOscillator();
      oscRight.type = 'sine';
      oscRight.frequency.setValueAtTime(baseFreq + thetaBeat, now);

      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(baseFreq / 2, now); // 216 Hz

      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.18, now);
      subOsc.connect(subGain);
      subGain.connect(sessionBus);

      if (leftPan && rightPan) {
        oscLeft.connect(leftPan);
        leftPan.connect(sessionBus);
        oscRight.connect(rightPan);
        rightPan.connect(sessionBus);
      } else {
        oscLeft.connect(sessionBus);
        oscRight.connect(sessionBus);
      }

      [oscLeft, oscRight, subOsc].forEach(osc => osc.start(now));
      this.somaticOscillators = [oscLeft, oscRight, subOsc];
      this.somaticSubGains = [subGain];
    } else if (type === '528hz') {
      // 528 Hz "Miracle Tone" + 6 Hz Theta stereo beat when headphones enabled
      const baseFreq = 528;
      const thetaBeat = 6;
      const phiUpper = Math.round(baseFreq * 1.618);
      const phiLower = Math.round(baseFreq * 0.618);

      const oscLeft = this.ctx.createOscillator();
      oscLeft.type = 'sine';
      oscLeft.frequency.setValueAtTime(baseFreq, now);

      const oscRight = this.ctx.createOscillator();
      oscRight.type = 'sine';
      oscRight.frequency.setValueAtTime(this.stereoBinauralEnabled ? baseFreq + thetaBeat : baseFreq, now);

      const oscUpper = this.ctx.createOscillator();
      oscUpper.type = 'sine';
      oscUpper.frequency.setValueAtTime(phiUpper, now);
      const gainUpper = this.ctx.createGain();
      gainUpper.gain.setValueAtTime(0.1, now);
      oscUpper.connect(gainUpper);
      gainUpper.connect(sessionBus);

      const oscLower = this.ctx.createOscillator();
      oscLower.type = 'sine';
      oscLower.frequency.setValueAtTime(phiLower, now);
      const gainLower = this.ctx.createGain();
      gainLower.gain.setValueAtTime(0.18, now);
      oscLower.connect(gainLower);
      gainLower.connect(sessionBus);

      if (leftPan && rightPan) {
        oscLeft.connect(leftPan);
        leftPan.connect(sessionBus);
        oscRight.connect(rightPan);
        rightPan.connect(sessionBus);
      } else {
        oscLeft.connect(sessionBus);
        oscRight.connect(sessionBus);
      }

      [oscLeft, oscRight, oscUpper, oscLower].forEach(osc => osc.start(now));
      this.somaticOscillators = [oscLeft, oscRight, oscUpper, oscLower];
      this.somaticSubGains = [gainUpper, gainLower];
    } else if (type === '396hz') {
      // 396 Hz Grounding Earth Resonance + 8 Hz Alpha stereo beat when headphones enabled
      const baseFreq = 396;
      const alphaBeat = 8;
      const subOctave = baseFreq / 2;

      const oscLeft = this.ctx.createOscillator();
      oscLeft.type = 'sine';
      oscLeft.frequency.setValueAtTime(baseFreq, now);

      const oscRight = this.ctx.createOscillator();
      oscRight.type = 'sine';
      oscRight.frequency.setValueAtTime(this.stereoBinauralEnabled ? baseFreq + alphaBeat : baseFreq, now);

      const oscSub = this.ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(subOctave, now);
      const gainSub = this.ctx.createGain();
      gainSub.gain.setValueAtTime(0.28, now);
      oscSub.connect(gainSub);
      gainSub.connect(sessionBus);

      const osc5th = this.ctx.createOscillator();
      osc5th.type = 'sine';
      osc5th.frequency.setValueAtTime(baseFreq * 1.5, now);
      const gain5th = this.ctx.createGain();
      gain5th.gain.setValueAtTime(0.08, now);
      osc5th.connect(gain5th);
      gain5th.connect(sessionBus);

      if (leftPan && rightPan) {
        oscLeft.connect(leftPan);
        leftPan.connect(sessionBus);
        oscRight.connect(rightPan);
        rightPan.connect(sessionBus);
      } else {
        oscLeft.connect(sessionBus);
        oscRight.connect(sessionBus);
      }

      [oscLeft, oscRight, oscSub, osc5th].forEach(osc => osc.start(now));
      this.somaticOscillators = [oscLeft, oscRight, oscSub, osc5th];
      this.somaticSubGains = [gainSub, gain5th];
    }
  }

  public setSomaticFrequencyVolume(volume: number) {
    if (!this.ctx || !this.somaticGain) return;
    const clamped = Math.max(0, Math.min(1, volume));
    this.somaticGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.08);
  }

  private stopSomaticFrequency() {
    const oscs = [...this.somaticOscillators];
    const gains = [...this.somaticSubGains];
    const bus = this.activeSomaticBus;
    this.somaticOscillators = [];
    this.somaticSubGains = [];
    this.activeSomaticBus = null;

    if (oscs.length === 0 && !bus) return;
    if (this.ctx && bus) {
      const now = this.ctx.currentTime;
      bus.gain.setTargetAtTime(0.0001, now, 0.04);
      window.setTimeout(() => {
        oscs.forEach(osc => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // Ignore
          }
        });
        gains.forEach(gain => {
          try {
            gain.disconnect();
          } catch {
            // Ignore
          }
        });
        try {
          bus.disconnect();
        } catch {
          // Ignore
        }
      }, 180);
      return;
    }

    oscs.forEach(osc => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore
      }
    });
    gains.forEach(gain => {
      try {
        gain.disconnect();
      } catch {
        // Ignore
      }
    });
    try {
      bus?.disconnect();
    } catch {
      // Ignore
    }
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

    const now = this.ctx.currentTime;
    const safeVol = Math.max(0, Math.min(1, volume));
    this.ambientGain.gain.setTargetAtTime(safeVol, now, 0.05);

    const sessionBus = this.ctx.createGain();
    sessionBus.gain.setValueAtTime(0.0001, now);
    sessionBus.gain.linearRampToValueAtTime(1.0, now + 0.08);
    sessionBus.connect(this.ambientGain);
    this.activeAmbientBus = sessionBus;

    if (type === 'brown-noise') {
      this.startBrownNoise(sessionBus);
    } else if (type === 'ocean-surge') {
      this.startOceanSurge(sessionBus);
    }
  }

  public setAmbientVolume(volume: number) {
    if (!this.ctx || !this.ambientGain) return;
    const clamped = Math.max(0, Math.min(1, volume));
    this.ambientGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.1);
  }

  private stopAmbientSound() {
    const src = this.currentAmbientSource;
    const lfo = this.ambientLfo;
    const filter = this.ambientFilter;
    const bus = this.activeAmbientBus;
    this.currentAmbientSource = null;
    this.ambientLfo = null;
    this.ambientFilter = null;
    this.activeAmbientBus = null;

    if (!src && !lfo && !filter && !bus) return;

    if (this.ctx && bus) {
      bus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      window.setTimeout(() => {
        try { src?.stop(); src?.disconnect(); } catch { /* ignore */ }
        try { lfo?.stop(); lfo?.disconnect(); } catch { /* ignore */ }
        try { filter?.disconnect(); } catch { /* ignore */ }
        try { bus.disconnect(); } catch { /* ignore */ }
      }, 200);
      return;
    }

    try { src?.stop(); src?.disconnect(); } catch { /* ignore */ }
    try { lfo?.stop(); lfo?.disconnect(); } catch { /* ignore */ }
    try { filter?.disconnect(); } catch { /* ignore */ }
    try { bus?.disconnect(); } catch { /* ignore */ }
  }

  private startBrownNoise(destinationBus: GainNode) {
    if (!this.ctx) return;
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
    filter.connect(destinationBus);
    source.start();

    this.currentAmbientSource = source;
    this.ambientFilter = filter;
  }

  private startOceanSurge(destinationBus: GainNode) {
    if (!this.ctx) return;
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
    filter.connect(destinationBus);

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

  public stopAllSessionAudio() {
    this.stopAirflow();
    this.stopAmbientSound();
    this.stopSomaticFrequency();
    voiceEngine.cancelSpeech();
  }
}

export const audioEngine = new WebAudioEngine();
