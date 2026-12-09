import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { BOARD_SIZE } from '../engine/gameEngine';
import { COLOR_HEX } from '../engine/pieces';
import type { BlockColor, ClearedCellInfo } from '../engine/types';

export interface FxCanvasHandle {
  triggerClearFx: (
    clearedCells: ClearedCellInfo[],
    clearedRows: number[],
    clearedCols: number[],
    isAllClear: boolean,
  ) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface LineSweep {
  kind: 'row' | 'col';
  index: number;
  life: number;
  maxLife: number;
  color: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const FxCanvas = forwardRef<FxCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sweepsRef = useRef<LineSweep[]>([]);
  const rafRef = useRef<number | null>(null);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const renderLoop = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      stopLoop();
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      stopLoop();
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const cellW = width / BOARD_SIZE;
    const cellH = height / BOARD_SIZE;

    // Draw line sweep flashes
    const nextSweeps: LineSweep[] = [];
    for (const sweep of sweepsRef.current) {
      sweep.life += 16.6;
      if (sweep.life < sweep.maxLife) {
        const t = sweep.life / sweep.maxLife;
        const alpha = (1 - t) * 0.45;
        ctx.fillStyle = sweep.color;
        ctx.globalAlpha = alpha;
        if (sweep.kind === 'row') {
          ctx.fillRect(0, sweep.index * cellH, width, cellH);
        } else {
          ctx.fillRect(sweep.index * cellW, 0, cellW, height);
        }
        nextSweeps.push(sweep);
      }
    }
    sweepsRef.current = nextSweeps;

    // Draw particles
    const nextParticles: Particle[] = [];
    for (const p of particlesRef.current) {
      p.life += 16.6;
      if (p.life < p.maxLife) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24; // subtle gravity
        p.vx *= 0.98;
        p.rotation += p.vRot;
        const t = p.life / p.maxLife;
        p.alpha = 1 - t * t;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        const s = p.size * (1 - t * 0.35);
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.restore();

        nextParticles.push(p);
      }
    }
    particlesRef.current = nextParticles;

    ctx.restore();

    if (
      particlesRef.current.length > 0 ||
      sweepsRef.current.length > 0
    ) {
      rafRef.current = requestAnimationFrame(renderLoop);
    } else {
      stopLoop();
    }
  };

  const startLoopIfNeeded = () => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(renderLoop);
    }
  };

  useEffect(() => {
    const syncSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    syncSize();
    window.addEventListener('resize', syncSize);
    return () => {
      window.removeEventListener('resize', syncSize);
      stopLoop();
    };
  }, []);

  useImperativeHandle(ref, () => ({
    triggerClearFx(
      clearedCells: ClearedCellInfo[],
      clearedRows: number[],
      clearedCols: number[],
      isAllClear: boolean,
    ) {
      if (prefersReducedMotion()) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
      }

      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;

      for (const r of clearedRows) {
        sweepsRef.current.push({
          kind: 'row',
          index: r,
          life: 0,
          maxLife: 280,
          color: '#fef08a',
        });
      }
      for (const c of clearedCols) {
        sweepsRef.current.push({
          kind: 'col',
          index: c,
          life: 0,
          maxLife: 280,
          color: '#fef08a',
        });
      }

      const shardsPerCell = isAllClear ? 5 : 4;
      for (const cell of clearedCells) {
        const cx = (cell.c + 0.5) * cellW;
        const cy = (cell.r + 0.5) * cellH;
        const palette = COLOR_HEX[cell.color as BlockColor];
        const colors = [palette.main, palette.light, '#ffffff'];

        for (let i = 0; i < shardsPerCell; i++) {
          const angle = (Math.PI * 2 * i) / shardsPerCell + Math.random() * 0.8;
          const speed = 1.6 + Math.random() * 3.4;
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * cellW * 0.4,
            y: cy + (Math.random() - 0.5) * cellH * 0.4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            size: Math.max(5, cellW * (0.2 + Math.random() * 0.16)),
            rotation: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.28,
            color: colors[i % colors.length],
            alpha: 1,
            life: 0,
            maxLife: 440 + Math.random() * 180,
          });
        }
      }

      startLoopIfNeeded();
    },
  }));

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-20 rounded-[14px]"
      aria-hidden="true"
    />
  );
});

FxCanvas.displayName = 'FxCanvas';
