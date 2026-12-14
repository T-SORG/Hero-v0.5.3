import { useEffect, useRef } from 'react';

export interface FogMapPoint {
  id: string;
  order: number;
  xPct: number;
  yPct: number;
  unlocked: boolean;
  cleared: boolean;
}

interface CampaignFogOverlayProps {
  points: FogMapPoint[];
}

interface CloudPuffSeed {
  x: number;
  y: number;
  r: number;
  rgba: string;
}

const TILE_SIZE = 512;
let cachedCloudTile: HTMLCanvasElement | null = null;

function createSeededPuffs(): CloudPuffSeed[] {
  const puffs: CloudPuffSeed[] = [];
  let s = 13379;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 18; i++) {
    puffs.push({
      x: rand() * TILE_SIZE,
      y: rand() * TILE_SIZE,
      r: 95 + rand() * 85,
      rgba: i % 2 === 0 ? 'rgba(15, 23, 42, 0.36)' : 'rgba(30, 41, 59, 0.32)',
    });
  }

  for (let i = 0; i < 24; i++) {
    puffs.push({
      x: rand() * TILE_SIZE,
      y: rand() * TILE_SIZE,
      r: 55 + rand() * 55,
      rgba:
        i % 3 === 0
          ? 'rgba(148, 163, 184, 0.16)'
          : i % 3 === 1
          ? 'rgba(100, 116, 139, 0.18)'
          : 'rgba(203, 213, 225, 0.11)',
    });
  }

  return puffs;
}

function getSeamlessCloudTile(): HTMLCanvasElement {
  if (cachedCloudTile) return cachedCloudTile;
  const tile = document.createElement('canvas');
  tile.width = TILE_SIZE;
  tile.height = TILE_SIZE;
  const tctx = tile.getContext('2d');
  if (!tctx) return tile;

  const puffs = createSeededPuffs();
  for (const puff of puffs) {
    for (let ox = -TILE_SIZE; ox <= TILE_SIZE; ox += TILE_SIZE) {
      for (let oy = -TILE_SIZE; oy <= TILE_SIZE; oy += TILE_SIZE) {
        const cx = puff.x + ox;
        const cy = puff.y + oy;
        if (
          cx + puff.r < 0 ||
          cx - puff.r > TILE_SIZE ||
          cy + puff.r < 0 ||
          cy - puff.r > TILE_SIZE
        ) {
          continue;
        }
        const grad = tctx.createRadialGradient(cx, cy, 0, cx, cy, puff.r);
        grad.addColorStop(0, puff.rgba);
        grad.addColorStop(0.55, puff.rgba.replace(/[\d.]+\)$/, '0.08)'));
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        tctx.fillStyle = grad;
        tctx.beginPath();
        tctx.arc(cx, cy, puff.r, 0, Math.PI * 2);
        tctx.fill();
      }
    }
  }
  cachedCloudTile = tile;
  return tile;
}

function drawTileWrapped(
  ctx: CanvasRenderingContext2D,
  tile: HTMLCanvasElement,
  w: number,
  h: number,
  offsetX: number,
  offsetY: number,
  alpha: number
) {
  const ox = ((offsetX % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
  const oy = ((offsetY % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let x = ox - TILE_SIZE; x < w; x += TILE_SIZE) {
    for (let y = oy - TILE_SIZE; y < h; y += TILE_SIZE) {
      ctx.drawImage(tile, x, y);
    }
  }
  ctx.restore();
}

export function CampaignFogOverlay({ points }: CampaignFogOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<FogMapPoint[]>(points);
  const scheduleDrawRef = useRef<(() => void) | null>(null);
  pointsRef.current = points;

  const unlockSignature = points
    .map((p) => `${p.order}:${p.unlocked ? 1 : 0}`)
    .join(',');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = canvas.parentElement;
    if (!container) return;

    // Keep desynchronized: false so canvas swaps strictly follow V-Sync and never tear during scroll
    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: false });
    if (!ctx) return;

    const cloudTile = getSeamlessCloudTile();
    let width = 0;
    let height = 0;
    let rafId: number | null = null;

    const syncSize = () => {
      const nextW = Math.max(1, Math.round(container.clientWidth));
      const nextH = Math.max(1, Math.round(container.clientHeight));
      if (nextW === width && nextH === height) return false;
      width = nextW;
      height = nextH;
      // 1x bitmap density for soft fog cuts GPU texture footprint >55% and eliminates scroll tile tearing
      canvas.width = width;
      canvas.height = height;
      return true;
    };

    const drawStaticFog = () => {
      if (width <= 1 || height <= 1) return;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Base dense opaque storm-fog shroud covering locked stages & numbers underneath
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(10, 15, 28, 0.94)';
      ctx.fillRect(0, 0, width, height);

      // Two overlapping volumetric cloud layers baked once per resize/unlock
      drawTileWrapped(ctx, cloudTile, width, height, 42, 24, 0.92);
      drawTileWrapped(ctx, cloudTile, width, height, 210, 136, 0.72);

      const sorted = [...pointsRef.current]
        .sort((a, b) => a.order - b.order)
        .map((p) => ({
          ...p,
          px: (p.xPct / 100) * width,
          py: (p.yPct / 100) * height,
        }));

      const unlockedPts = sorted.filter((p) => p.unlocked);
      const lockedPts = sorted.filter((p) => !p.unlocked);

      // Extra dense mist veil directly over every locked node so stage numbers stay buried beneath clouds
      for (let i = 0; i < lockedPts.length; i++) {
        const lp = lockedPts[i];
        const veilR = Math.max(30, Math.min(54, Math.min(width, height) * 0.095));
        const g = ctx.createRadialGradient(lp.px, lp.py, 0, lp.px, lp.py, veilR);
        g.addColorStop(0, 'rgba(15, 23, 42, 0.65)');
        g.addColorStop(0.55, 'rgba(30, 41, 59, 0.4)');
        g.addColorStop(1, 'rgba(30, 41, 59, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lp.px, lp.py, veilR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Carve away fog smoothly using pure alpha destination-out (zero ring/halo artifacts!)
      ctx.globalCompositeOperation = 'destination-out';

      const scaleDim = Math.min(width * 0.62, height * 0.92);
      const baseOuterR = Math.max(46, Math.min(96, scaleDim * 0.148));
      const corridorW = Math.max(36, Math.min(76, scaleDim * 0.118));

      const carveCorridorSegment = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        wScale = 1
      ) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const passes: Array<[number, number]> = [
          [corridorW * 1.48 * wScale, 0.34],
          [corridorW * 1.12 * wScale, 0.68],
          [corridorW * 0.78 * wScale, 1],
        ];
        for (const [lw, alpha] of passes) {
          ctx.strokeStyle = `rgba(0, 0, 0, ${alpha})`;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      };

      // A) Natural entry gateway leading up to Stage 1 so Stage 1 never sits in an isolated circle
      if (unlockedPts.length > 0) {
        const s1 = unlockedPts[0];
        const entryX = Math.max(0, s1.px - baseOuterR * 0.85);
        const entryY = Math.min(height, s1.py + baseOuterR * 0.38);
        carveCorridorSegment(entryX, entryY, s1.px, s1.py, 0.9);
      }

      // B) Clear the entire traveled route between consecutive unlocked stages
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (!a.unlocked || !b.unlocked) continue;
        carveCorridorSegment(a.px, a.py, b.px, b.py, 1);
      }

      // C) Organic soft cloud-edge clearing around each unlocked stage (strictly kept clear of locked nodes)
      for (const u of unlockedPts) {
        let minLockedDist = Infinity;
        for (const lp of lockedPts) {
          const d = Math.hypot(u.px - lp.px, u.py - lp.py);
          if (d < minLockedDist) minLockedDist = d;
        }

        const safeOuterR =
          minLockedDist < Infinity
            ? Math.max(28, Math.min(baseOuterR, minLockedDist * 0.74))
            : baseOuterR;

        const mainGrad = ctx.createRadialGradient(
          u.px,
          u.py,
          0,
          u.px,
          u.py,
          safeOuterR
        );
        mainGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        mainGrad.addColorStop(0.54, 'rgba(0, 0, 0, 0.98)');
        mainGrad.addColorStop(0.8, 'rgba(0, 0, 0, 0.56)');
        mainGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = mainGrad;
        ctx.beginPath();
        ctx.arc(u.px, u.py, safeOuterR, 0, Math.PI * 2);
        ctx.fill();

        // Subtle scalloped cloud-edge wisps strictly inside safeOuterR so borders look organic
        for (let wIdx = 0; wIdx < 5; wIdx++) {
          const ang = (wIdx / 5) * Math.PI * 2 + u.order * 0.7;
          const dist = safeOuterR * 0.34;
          const wx = u.px + Math.cos(ang) * dist;
          const wy = u.py + Math.sin(ang) * dist;
          const wr = safeOuterR * 0.58;
          const wGrad = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
          wGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
          wGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.38)');
          wGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = wGrad;
          ctx.beginPath();
          ctx.arc(wx, wy, wr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const scheduleDraw = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        drawStaticFog();
      });
    };

    scheduleDrawRef.current = scheduleDraw;
    syncSize();
    scheduleDraw();

    const observer = new ResizeObserver(() => {
      if (syncSize()) {
        scheduleDraw();
      }
    });
    observer.observe(container);

    return () => {
      scheduleDrawRef.current = null;
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    scheduleDrawRef.current?.();
  }, [unlockSignature]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[15] gpu-strict"
    />
  );
}
