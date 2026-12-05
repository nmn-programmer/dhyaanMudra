import React, { useEffect, useRef } from 'react';
import { ThemeMode } from '../types/breathwork';

interface SessionConfettiProps {
  active: boolean;
  themeMode: ThemeMode;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vRot: number;
  wobble: number;
  wobbleSpeed: number;
  alpha: number;
}

/**
 * Lightweight GPU-friendly Canvas 2D confetti burst on breathwork session completion.
 * Automatically cancels animation frame once particles settle; respects prefers-reduced-motion.
 */
export const SessionConfetti: React.FC<SessionConfettiProps> = ({ active, themeMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();

    const palette =
      themeMode === 'dark'
        ? ['#34d399', '#6ee7b7', '#2dd4bf', '#fbbf24', '#f59e0b', '#e2f5ec']
        : ['#047857', '#10b981', '#0d9488', '#d97706', '#f59e0b', '#065f46'];

    const w = canvas.width;
    const h = canvas.height;
    const originX = w * 0.5;
    const originY = h * 0.28;
    const count = 64;
    const particles: Particle[] = [];

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
      const speed = (280 + Math.random() * 440) * dpr * 0.55;
      particles.push({
        x: originX + (Math.random() - 0.5) * w * 0.14,
        y: originY + (Math.random() - 0.5) * 20 * dpr,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90 * dpr,
        w: (5 + Math.random() * 5) * dpr,
        h: (3 + Math.random() * 4) * dpr,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 3 + Math.random() * 4,
        alpha: 1,
      });
    }

    let rafId: number | null = null;
    let lastTime = performance.now();
    const startTime = lastTime;
    const maxDurationMs = 3400;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = now - startTime;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = 0;
      const gravity = 520 * dpr;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.vy += gravity * dt;
        p.vx *= 1 - 1.3 * dt;
        p.vy *= 1 - 0.45 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.wobble += p.wobbleSpeed * dt;

        if (elapsed > 1900) {
          p.alpha = Math.max(0, 1 - (elapsed - 1900) / (maxDurationMs - 1900));
        }

        if (p.alpha > 0.01 && p.y < canvas.height + 40 * dpr) {
          alive++;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.scale(1, Math.cos(p.wobble));
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive > 0 && elapsed < maxDurationMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafId = null;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [active, themeMode]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-40"
    />
  );
};
