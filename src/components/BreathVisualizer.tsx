/**
 * High-Performance HTML5 Canvas 2D Breath Visualizer
 * - Dual visualizer modes: 'fluid-orb' (Luminous Organic Sphere) & 'minimal-rings' (Zen Rings)
 * - Dual theme calibrated: Botanical Green Dark & Sage Daylight
 * - 0% CPU/GPU consumption when paused, completed, or hidden
 * - Compositor-only ambient stage halo (pre-smoothed gradient + transform/opacity; zero animating blur filter)
 */

import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { BreathPhaseType, NervousSystemTarget, ThemeMode, VisualizerMode } from '../types/breathwork';

interface BreathVisualizerProps {
  phase: BreathPhaseType;
  phaseProgress: number;
  liveProgressRef?: React.MutableRefObject<number>;
  remainingPhaseSeconds: number;
  phaseLabel: string;
  phaseSubLabel?: string;
  cycleCount: number;
  totalCycles: number;
  isRunning: boolean;
  visualizerMode: VisualizerMode;
  target: NervousSystemTarget;
  themeMode: ThemeMode;
  isFullscreen?: boolean;
  isZenDimmed?: boolean;
  onOpenCycleConfig?: () => void;
  onSkipPrep?: () => void;
}

export const BreathVisualizer: React.FC<BreathVisualizerProps> = ({
  phase,
  phaseProgress,
  liveProgressRef,
  remainingPhaseSeconds,
  phaseLabel,
  phaseSubLabel,
  cycleCount,
  totalCycles,
  isRunning,
  visualizerMode,
  target,
  themeMode,
  isFullscreen = false,
  isZenDimmed = false,
  onOpenCycleConfig,
  onSkipPrep,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientGlowRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const stateRef = useRef({
    phase,
    phaseProgress,
    liveProgressRef,
    target,
    visualizerMode,
    themeMode,
    isRunning,
    lastTime: performance.now(),
    currentRadius: 100,
    holdOscillationTime: 0,
    rotAngle: 0,
    rotAngleOuter: Math.random() * Math.PI * 2,
    rotAngleInner: Math.random() * Math.PI * 2,
    rotVelOuter: (Math.random() > 0.5 ? 1 : -1) * (0.26 + Math.random() * 0.24),
    rotVelInner: (Math.random() > 0.5 ? 1 : -1) * (0.32 + Math.random() * 0.28),
    targetRotVelOuter: 0.35,
    targetRotVelInner: -0.4,
    directionShiftTimer: 4 + Math.random() * 5,
    crestDriftTime: 0,
    crestSeedA: Math.random() * Math.PI * 2,
    crestSeedB: Math.random() * Math.PI * 2,
    crestSeedC: Math.random() * Math.PI * 2,
    smoothedLevel: 0,
    smoothedLow: 0,
    smoothedMid: 0,
    smoothedHigh: 0,
  });

  const effectivePaletteTheme: ThemeMode = isZenDimmed ? 'dark' : themeMode;

  useEffect(() => {
    stateRef.current.phase = phase;
    stateRef.current.phaseProgress = phaseProgress;
    stateRef.current.liveProgressRef = liveProgressRef;
    stateRef.current.target = target;
    stateRef.current.visualizerMode = visualizerMode;
    stateRef.current.themeMode = effectivePaletteTheme;
    stateRef.current.isRunning = isRunning;
  }, [phase, phaseProgress, liveProgressRef, target, visualizerMode, effectivePaletteTheme, isRunning]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let isVisible = !document.hidden;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resizeCanvas = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(canvas.parentElement);
    }

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const getPalette = (activeTheme: ThemeMode, currentTarget: NervousSystemTarget) => {
      const isLight = activeTheme === 'light';
      if (currentTarget === 'coherence') {
        return {
          stroke: isLight ? 'rgba(15, 118, 110, 0.58)' : 'rgba(94, 234, 212, 0.62)',
          orbCore: isLight ? 'rgba(13, 148, 136, 0.32)' : 'rgba(45, 212, 191, 0.36)',
          orbMid: isLight ? 'rgba(15, 118, 110, 0.18)' : 'rgba(20, 184, 166, 0.20)',
          orbRim: isLight ? 'rgba(13, 148, 136, 0.52)' : 'rgba(94, 234, 212, 0.55)',
        };
      }
      if (currentTarget === 'energy') {
        return {
          stroke: isLight ? 'rgba(180, 83, 9, 0.52)' : 'rgba(252, 211, 77, 0.58)',
          orbCore: isLight ? 'rgba(217, 119, 6, 0.28)' : 'rgba(245, 158, 11, 0.34)',
          orbMid: isLight ? 'rgba(180, 83, 9, 0.15)' : 'rgba(217, 119, 6, 0.18)',
          orbRim: isLight ? 'rgba(194, 65, 12, 0.48)' : 'rgba(251, 191, 36, 0.52)',
        };
      }
      return {
        stroke: isLight ? 'rgba(4, 120, 87, 0.55)' : 'rgba(110, 231, 183, 0.58)',
        orbCore: isLight ? 'rgba(4, 120, 87, 0.30)' : 'rgba(16, 185, 129, 0.36)',
        orbMid: isLight ? 'rgba(5, 150, 105, 0.16)' : 'rgba(52, 211, 153, 0.18)',
        orbRim: isLight ? 'rgba(4, 120, 87, 0.52)' : 'rgba(110, 231, 183, 0.56)',
      };
    };

    const drawFrame = (timeNow: number, scheduleNext: boolean) => {
      const dt = Math.min((timeNow - stateRef.current.lastTime) / 1000, 0.1);
      stateRef.current.lastTime = timeNow;

      const {
        phase: currentPhase,
        phaseProgress: fallbackProgress,
        liveProgressRef: progressRef,
        visualizerMode: mode,
        target: currentTarget,
        themeMode: activeTheme,
      } = stateRef.current;

      const progress = stateRef.current.isRunning && progressRef
        ? progressRef.current
        : fallbackProgress;

      const width = canvas.width;
      const height = canvas.height;
      if (width === 0 || height === 0) {
        if (scheduleNext && isVisible && stateRef.current.isRunning) {
          animFrameRef.current = requestAnimationFrame(renderLoop);
        }
        return;
      }

      const cx = width / 2;
      const cy = height / 2;
      const maxCanvasBound = Math.min(width, height);
      const baseMinR = maxCanvasBound * 0.21;
      const baseMaxR = maxCanvasBound * 0.39;

      let expansion = 0.0;
      const easedProgress = easeInOutCubic(Math.max(0, Math.min(1, progress)));

      if (currentPhase === 'inhale') {
        expansion = easedProgress;
      } else if (currentPhase === 'micro-inhale') {
        expansion = 0.85 + easedProgress * 0.15;
      } else if (currentPhase === 'hold-in') {
        stateRef.current.holdOscillationTime += dt;
        const microOsc = prefersReducedMotion
          ? 0
          : Math.sin(stateRef.current.holdOscillationTime * 3.2) * 0.018;
        expansion = 1.0 + microOsc;
      } else if (currentPhase === 'exhale') {
        expansion = 1.0 - easedProgress;
      } else if (currentPhase === 'hold-out') {
        stateRef.current.holdOscillationTime += dt;
        const microOsc = prefersReducedMotion
          ? 0
          : Math.sin(stateRef.current.holdOscillationTime * 2.4) * 0.012;
        expansion = 0.0 + microOsc;
      } else {
        expansion = 0.35;
      }

      // Live Web Audio reactivity (0% overhead when paused)
      const st = stateRef.current;
      if (st.isRunning && !prefersReducedMotion) {
        const audio = audioEngine.getAudioReactiveData();
        const blend = Math.min(1, dt * 12);
        st.smoothedLevel += (audio.level - st.smoothedLevel) * blend;
        st.smoothedLow += (audio.low - st.smoothedLow) * blend;
        st.smoothedMid += (audio.mid - st.smoothedMid) * blend;
        st.smoothedHigh += (audio.high - st.smoothedHigh) * blend;
      } else {
        st.smoothedLevel *= 0.85;
        st.smoothedLow *= 0.85;
        st.smoothedMid *= 0.85;
        st.smoothedHigh *= 0.85;
      }

      const audioRBoost = prefersReducedMotion ? 0 : st.smoothedLow * maxCanvasBound * 0.024;
      const desiredR = baseMinR + (baseMaxR - baseMinR) * Math.max(0, expansion) + audioRBoost;
      if (!st.isRunning) {
        st.currentRadius = desiredR;
      } else {
        st.currentRadius += (desiredR - st.currentRadius) * Math.min(1, dt * 10);
      }

      if (!prefersReducedMotion && st.isRunning) {
        st.rotAngle += dt * 0.28;
        st.directionShiftTimer -= dt;
        if (st.directionShiftTimer <= 0) {
          st.directionShiftTimer = 4.2 + Math.random() * 5.8;
          const dirOuter = Math.random() > 0.5 ? 1 : -1;
          const dirInner = Math.random() > 0.35 ? -dirOuter : dirOuter;
          st.targetRotVelOuter = dirOuter * (0.2 + Math.random() * 0.5);
          st.targetRotVelInner = dirInner * (0.24 + Math.random() * 0.58);
        }

        const audioSpinMult = 1 + st.smoothedLevel * 1.4;
        st.rotVelOuter += (st.targetRotVelOuter - st.rotVelOuter) * Math.min(1, dt * 1.05);
        st.rotVelInner += (st.targetRotVelInner - st.rotVelInner) * Math.min(1, dt * 1.05);
        st.rotAngleOuter += dt * st.rotVelOuter * audioSpinMult;
        st.rotAngleInner += dt * st.rotVelInner * audioSpinMult;
        st.crestDriftTime += dt * (0.9 + st.smoothedMid * 1.25);
      }

      const r = st.currentRadius;

      // Compositor-only ambient stage halo
      if (ambientGlowRef.current) {
        const glowScale = prefersReducedMotion
          ? 1
          : 0.9 + expansion * 0.24 + st.smoothedLevel * 0.1;
        const glowOpacity = st.isRunning
          ? (activeTheme === 'light' ? 0.55 + expansion * 0.25 : 0.45 + expansion * 0.35) +
            st.smoothedLevel * 0.14
          : 0.32;
        ambientGlowRef.current.style.transform = `translate3d(0,0,0) scale(${glowScale.toFixed(3)})`;
        ambientGlowRef.current.style.opacity = `${Math.min(1, glowOpacity).toFixed(2)}`;
      }

      ctx.clearRect(0, 0, width, height);
      const palette = getPalette(activeTheme, currentTarget);

      if (mode === 'fluid-orb') {
        // Organic Fluid Breathing Orb with audio-reactive multi-harmonic crests & troughs
        const outerGrad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.24);
        outerGrad.addColorStop(0, palette.orbCore);
        outerGrad.addColorStop(0.62, palette.orbMid);
        outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.24, 0, Math.PI * 2);
        ctx.fill();

        const baseWaveAmp = prefersReducedMotion
          ? 0
          : r * (0.024 + st.smoothedLevel * 0.062);
        const tDrift = st.crestDriftTime;
        const layerSpecs = [
          { scale: 1.0, angle: st.rotAngleOuter, fill: palette.orbMid, stroke: palette.orbRim, lineWidth: 2.0 + st.smoothedMid * 2.2, freqSign: 1 },
          { scale: 0.85, angle: st.rotAngleInner, fill: palette.orbCore, stroke: palette.stroke, lineWidth: 1.45 + st.smoothedLow * 1.4, freqSign: -1 },
          { scale: 0.70, angle: st.rotAngleOuter * 0.65 - st.rotAngleInner * 0.45, fill: palette.orbCore, stroke: palette.stroke, lineWidth: 1.0 + st.smoothedHigh * 1.2, freqSign: 1 },
        ];

        const steps = 112;
        for (let lIdx = 0; lIdx < layerSpecs.length; lIdx++) {
          const spec = layerSpecs[lIdx];
          const layerR = r * spec.scale;
          const layerOffset = lIdx * 1.45;
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const theta = (s / steps) * Math.PI * 2;
            const w1 =
              Math.sin(theta * 3 + spec.angle * 1.15 + st.crestSeedA + layerOffset) *
              (0.42 + 0.34 * Math.sin(tDrift * 0.68 + lIdx));
            const w2 =
              Math.sin(theta * 5 - spec.angle * 1.65 * spec.freqSign + tDrift * 0.72 + st.crestSeedB) *
              (0.32 + st.smoothedLow * 0.58);
            const w3 =
              Math.cos(theta * 7 + spec.angle * 0.92 - tDrift * 1.05 + st.crestSeedC) *
              (0.22 + st.smoothedMid * 0.65);
            const w4 =
              Math.sin(theta * 11 - spec.angle * 2.05 + tDrift * 1.5 + layerOffset) *
              (0.11 + st.smoothedHigh * 0.58);

            const mod = (w1 + w2 + w3 + w4) * baseWaveAmp;
            const px = cx + Math.cos(theta) * (layerR + mod);
            const py = cy + Math.sin(theta) * (layerR + mod);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          ctx.fillStyle = spec.fill;
          ctx.fill();
          ctx.strokeStyle = spec.stroke;
          ctx.lineWidth = spec.lineWidth;
          ctx.stroke();
        }
      } else {
        // Geometric Concentric Zen Rings
        const ringsCount = 5;
        const ringStep = r / ringsCount;

        for (let i = 1; i <= ringsCount; i++) {
          const curR = ringStep * i;
          ctx.strokeStyle = palette.stroke;
          ctx.lineWidth = i === ringsCount ? 2.4 : 1.25;
          ctx.globalAlpha = 0.25 + (i / ringsCount) * 0.65;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(i % 2 === 0 ? stateRef.current.rotAngle : -stateRef.current.rotAngle * 0.75);
          if (i % 2 === 1) {
            ctx.setLineDash([8, 12]);
          } else {
            ctx.setLineDash([]);
          }
          ctx.beginPath();
          ctx.arc(0, 0, curR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      if (scheduleNext && isVisible && stateRef.current.isRunning) {
        animFrameRef.current = requestAnimationFrame(renderLoop);
      } else {
        animFrameRef.current = null;
      }
    };

    const renderLoop = (timeNow: number) => {
      if (!isVisible || !stateRef.current.isRunning) {
        animFrameRef.current = null;
        return;
      }
      drawFrame(timeNow, true);
    };

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (!isVisible && animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      } else if (isVisible && stateRef.current.isRunning && !animFrameRef.current) {
        stateRef.current.lastTime = performance.now();
        animFrameRef.current = requestAnimationFrame(renderLoop);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (isRunning) {
      stateRef.current.lastTime = performance.now();
      animFrameRef.current = requestAnimationFrame(renderLoop);
    } else {
      drawFrame(performance.now(), false);
    }

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      if (ro) ro.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [isRunning, visualizerMode, target, effectivePaletteTheme]);

  const isLight = effectivePaletteTheme === 'light';
  const stageGlowGradient =
    target === 'coherence'
      ? isLight
        ? 'radial-gradient(circle at 50% 50%, rgba(13, 148, 136, 0.24) 0%, rgba(16, 185, 129, 0.12) 38%, transparent 72%)'
        : 'radial-gradient(circle at 50% 50%, rgba(45, 212, 191, 0.34) 0%, rgba(13, 148, 136, 0.14) 40%, transparent 72%)'
      : target === 'energy'
        ? isLight
          ? 'radial-gradient(circle at 50% 50%, rgba(217, 119, 6, 0.20) 0%, rgba(5, 150, 105, 0.10) 40%, transparent 72%)'
          : 'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.28) 0%, rgba(16, 185, 129, 0.15) 40%, transparent 72%)'
        : isLight
          ? 'radial-gradient(circle at 50% 50%, rgba(5, 150, 105, 0.22) 0%, rgba(16, 185, 129, 0.10) 40%, transparent 72%)'
          : 'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.34) 0%, rgba(5, 150, 105, 0.14) 40%, transparent 72%)';

  const sizeClasses = isFullscreen
    ? 'w-[min(52vh,78vw)] sm:w-[min(58vh,86vw)] [@media(max-height:540px)]:w-[min(44vh,62vw)] max-w-[540px]'
    : 'w-[min(35vh,66vw)] sm:w-[min(44vh,68vw)] [@media(max-height:540px)]:w-[min(33vh,46vw)] max-w-[420px]';

  const hudPrimaryText = isZenDimmed ? 'text-[#e6f1ec]' : 'text-[var(--ink-primary)]';
  const hudSecondaryText = isZenDimmed ? 'text-[#9ab6a8]' : 'text-[var(--ink-secondary)]';
  const hudMutedText = isZenDimmed ? 'text-[#739283]' : 'text-[var(--ink-muted)]';

  return (
    <div
      className={`relative aspect-square ${sizeClasses} flex items-center justify-center my-auto transition-all duration-[1800ms] ease-out ${
        isZenDimmed ? 'opacity-80' : 'opacity-100'
      }`}
    >
      {/* Pre-smoothed GPU-only Ambient Halo (no animating CSS blur) */}
      <div
        ref={ambientGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 sm:-inset-20 rounded-full will-change-transform z-0 transition-opacity duration-500"
        style={{
          background: stageGlowGradient,
          opacity: isRunning ? 0.65 : 0.35,
        }}
      />

      <canvas
        ref={canvasRef}
        className="w-full h-full block pointer-events-none relative z-10"
      />

      {/* Centered HUD Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center px-4 sm:px-5 z-20">
        {phaseSubLabel && (
          <span className={`text-[10.5px] sm:text-xs [@media(max-height:500px)]:hidden tracking-wide ${hudSecondaryText} font-medium mb-0.5 sm:mb-1 max-w-[200px] sm:max-w-[280px] truncate transition-colors duration-700`}>
            {phaseSubLabel}
          </span>
        )}

        <h2
          className={`font-serif-display font-semibold tracking-tight ${hudPrimaryText} transition-colors duration-700 ${
            isFullscreen
              ? 'text-xl sm:text-4xl md:text-5xl [@media(max-height:540px)]:text-xl mb-1 sm:mb-2'
              : 'text-lg sm:text-2xl md:text-3xl [@media(max-height:540px)]:text-base mb-0.5 sm:mb-1.5'
          }`}
          style={{ textWrap: 'balance' }}
        >
          {phaseLabel}
        </h2>

        {isRunning && phase !== 'complete' && (
          <div className="flex items-baseline gap-1 mt-0.5">
            <span
              className={`font-light font-mono tabular-nums tracking-tight ${hudPrimaryText} transition-colors duration-700 ${
                isFullscreen
                  ? 'text-4xl sm:text-6xl md:text-7xl [@media(max-height:540px)]:text-3xl'
                  : 'text-3xl sm:text-5xl md:text-6xl [@media(max-height:540px)]:text-2xl'
              }`}
            >
              {remainingPhaseSeconds <= 0 ? '0' : Math.ceil(remainingPhaseSeconds)}
            </span>
            <span className={`text-[11px] sm:text-sm ${hudMutedText} font-mono transition-colors duration-700`}>s</span>
          </div>
        )}

        {phase === 'prep' && isRunning && onSkipPrep && (
          <button
            type="button"
            onClick={onSkipPrep}
            className="mt-2 sm:mt-3 pointer-events-auto min-h-[28px] sm:min-h-[34px] px-3 sm:px-4 py-0.5 sm:py-1 rounded-full bg-[var(--surface)]/92 border border-[var(--border-strong)] text-[11px] sm:text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--surface-active)] transition-all active:scale-95 shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Start Now
          </button>
        )}

        {phase !== 'complete' && phase !== 'prep' && (
          <button
            type="button"
            onClick={onOpenCycleConfig}
            className={`mt-1.5 sm:mt-3 pointer-events-auto min-h-[26px] sm:min-h-[36px] flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full border font-mono tabular-nums transition-all active:scale-95 shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] text-[11px] sm:text-xs ${
              isZenDimmed
                ? 'bg-black/65 border-white/15 text-[#9ab6a8]'
                : 'bg-[var(--surface)]/88 hover:bg-[var(--surface-hover)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
            title="Configure target cycles"
          >
            <span>Cycle</span>
            <span className={`${hudPrimaryText} font-semibold`}>{cycleCount}</span>
            <span>/</span>
            <span>{totalCycles > 0 ? totalCycles : '∞'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
