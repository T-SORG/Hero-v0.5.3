import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { resolveChimeraById } from '../data/chimeraCatalog';
import { AttackAnimStyle, ElementType, Skill } from '../types/game';
import { measureRelativeCenter } from '../utils/portraitViewport';

export interface SpawnBattleVfxParams {
  casterUid: string;
  targetUids: string[];
  element: ElementType;
  kind: Skill['kind'];
  attackStyle: AttackAnimStyle;
  templateKey: string;
  chimeraFormId?: string;
  isSkill: boolean;
  isCrit: boolean;
}

export interface BattleVfxHandle {
  spawnAction: (params: SpawnBattleVfxParams) => void;
  clearAll: () => void;
}

interface Palette {
  core: string;
  mid: string;
  glow: string;
  smoke: string;
}

const ELEMENT_PALETTES: Record<ElementType, Palette> = {
  pyro: {
    core: '#FFF7ED',
    mid: '#FB923C',
    glow: '#EA580C',
    smoke: 'rgba(30, 18, 14, 0.45)',
  },
  volt: {
    core: '#FEFCE8',
    mid: '#FDE047',
    glow: '#38BDF8',
    smoke: 'rgba(20, 28, 46, 0.35)',
  },
  hydro: {
    core: '#F0FDFA',
    mid: '#67E8F9',
    glow: '#0284C7',
    smoke: 'rgba(186, 230, 253, 0.25)',
  },
  terra: {
    core: '#ECFDF5',
    mid: '#34D399',
    glow: '#059669',
    smoke: 'rgba(41, 37, 36, 0.48)',
  },
  void: {
    core: '#FAF5FF',
    mid: '#C084FC',
    glow: '#7E22CE',
    smoke: 'rgba(24, 12, 36, 0.5)',
  },
};

interface Particle {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  gravity: number;
  drag: number;
  shape: 'spark' | 'ember' | 'smoke' | 'shard' | 'mote';
  angle?: number;
  spin?: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
  squishY: number;
  rotation?: number;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  core: string;
  glow: string;
  width: number;
  mirror: boolean;
}

interface LightningBolt {
  points: Array<{ x: number; y: number }>;
  branches: Array<Array<{ x: number; y: number }>>;
  life: number;
  maxLife: number;
  core: string;
  glow: string;
  width: number;
}

interface ProjectileBeam {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  life: number;
  maxLife: number;
  palette: Palette;
  curve: 'straight' | 'wave' | 'parabola' | 'laser';
  waveAmp?: number;
  waveFreq?: number;
  wavePhase?: number;
  widthScale?: number;
  isSkill: boolean;
}

interface FlashBloom {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  core: string;
  mid: string;
}

type SignatureEffect =
  | {
      kind: 'root_spikes';
      x: number;
      y: number;
      size: number;
      life: number;
      maxLife: number;
      core: string;
      glow: string;
    }
  | {
      kind: 'snowflake_star' | 'sun_flare' | 'prism_hex' | 'cursed_rune' | 'eclipse_halo';
      x: number;
      y: number;
      size: number;
      life: number;
      maxLife: number;
      core: string;
      mid: string;
      glow: string;
      spin: number;
    }
  | {
      kind: 'jaw_bite';
      x: number;
      y: number;
      size: number;
      life: number;
      maxLife: number;
      core: string;
      glow: string;
    }
  | {
      kind: 'fissure_crack';
      points: Array<{ x: number; y: number }>;
      life: number;
      maxLife: number;
      core: string;
      glow: string;
      width: number;
    }
  | {
      kind: 'sonic_waves';
      sx: number;
      sy: number;
      tx: number;
      ty: number;
      size: number;
      life: number;
      maxLife: number;
      core: string;
      glow: string;
    }
  | {
      kind: 'tentacle_whips';
      sx: number;
      sy: number;
      tx: number;
      ty: number;
      size: number;
      life: number;
      maxLife: number;
      core: string;
      glow: string;
    }
  | {
      kind: 'bastion_hex';
      sx: number;
      sy: number;
      tx: number;
      ty: number;
      size: number;
      life: number;
      maxLife: number;
      core: string;
      glow: string;
    };

function buildJaggedSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  depth: number
): Array<{ x: number; y: number }> {
  if (depth <= 0) {
    return [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ];
  }
  const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
  const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace;
  const left = buildJaggedSegment(x1, y1, mx, my, displace * 0.55, depth - 1);
  const right = buildJaggedSegment(mx, my, x2, y2, displace * 0.55, depth - 1);
  return [...left.slice(0, -1), ...right];
}

export const BattleVfxCanvas = forwardRef<
  BattleVfxHandle,
  { containerRef: React.RefObject<HTMLDivElement | null> }
>(function BattleVfxCanvas({ containerRef }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const slashesRef = useRef<SlashArc[]>([]);
  const boltsRef = useRef<LightningBolt[]>([]);
  const beamsRef = useRef<ProjectileBeam[]>([]);
  const bloomsRef = useRef<FlashBloom[]>([]);
  const signaturesRef = useRef<SignatureEffect[]>([]);

  const measureUnitCenter = (
    uid: string
  ): { x: number; y: number; size: number } | null => {
    const container = containerRef.current;
    if (!container) return null;
    const el = container.querySelector(
      `[data-combat-uid="${uid}"]`
    ) as HTMLElement | null;
    if (!el) return null;
    return measureRelativeCenter(container, el, 0.55);
  };

  const emitSparks = (
    tx: number,
    ty: number,
    dirAngle: number,
    count: number,
    scale: number,
    palette: Palette,
    gravity: number,
    shapeMode: 'spark' | 'shard' | 'mixed' | 'mote' = 'mixed'
  ) => {
    for (let i = 0; i < count; i++) {
      const spread = dirAngle + (Math.random() - 0.5) * 2.8;
      const speed = (130 + Math.random() * 250) * scale;
      const shape: Particle['shape'] =
        shapeMode === 'mixed'
          ? i % 3 === 0
            ? 'shard'
            : 'spark'
          : shapeMode;
      particlesRef.current.push({
        x: tx + (Math.random() - 0.5) * 10,
        y: ty + (Math.random() - 0.5) * 10,
        px: tx,
        py: ty,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 40,
        life: 0,
        maxLife: 0.24 + Math.random() * 0.24,
        size:
          shape === 'shard'
            ? 3.4 + Math.random() * 3.4
            : shape === 'mote'
            ? 2.4 + Math.random() * 2.6
            : 1.7 + Math.random() * 2.2,
        color:
          i % 3 === 0
            ? palette.core
            : i % 2 === 0
            ? palette.mid
            : palette.glow,
        alpha: 1,
        gravity,
        drag: 0.91,
        shape,
        angle: spread,
        spin: (Math.random() - 0.5) * 12,
      });
    }
  };

  const emitDirectionalStreaks = (
    ax: number,
    ay: number,
    tx: number,
    ty: number,
    count: number,
    core: string,
    mid: string,
    width = 2.4
  ) => {
    const dx = tx - ax;
    const dy = ty - ay;
    const dist = Math.hypot(dx, dy);
    if (dist <= 32) return;
    const angle = Math.atan2(dy, dx);
    for (let s = 0; s < count; s++) {
      const t = 0.12 + (s / count) * 0.8;
      const sx = ax + dx * t + (Math.random() - 0.5) * 14;
      const sy = ay + dy * t + (Math.random() - 0.5) * 16;
      const speed = 185 + Math.random() * 175;
      particlesRef.current.push({
        x: sx + Math.cos(angle) * 20,
        y: sy + Math.sin(angle) * 20,
        px: sx - Math.cos(angle) * 20,
        py: sy - Math.sin(angle) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.14 + Math.random() * 0.08,
        size: width,
        color: s % 2 === 0 ? core : mid,
        alpha: 0.88,
        gravity: 0,
        drag: 0.92,
        shape: 'spark',
      });
    }
  };

  const spawnCharacterSignature = (
    charKey: string,
    tx: number,
    ty: number,
    ax: number,
    ay: number,
    uSize: number,
    params: SpawnBattleVfxParams,
    isPrimary: boolean
  ) => {
    const dx = tx - ax;
    const dy = ty - ay;
    const dirAngle = Math.atan2(dy, dx);
    const scale =
      (params.isSkill ? 1.38 : 1.0) *
      (params.isCrit ? 1.2 : 1.0) *
      (isPrimary ? 1.0 : 0.72);
    const palette = ELEMENT_PALETTES[params.element];

    switch (charKey) {
      case 'volt_fenrir': {
        // Twin Lightning Fang X-Claw + Snapping Electric Jaws
        const vp: Palette = { core: '#FEFCE8', mid: '#FACC15', glow: '#0EA5E9', smoke: palette.smoke };
        [-0.55, 0.55].forEach((offset, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + offset,
            radius: uSize * 0.68 * scale,
            life: 0,
            maxLife: 0.24,
            core: vp.core,
            glow: vp.glow,
            width: 7.5 * scale,
            mirror: idx === 1,
          });
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay, tx, ty, 32 * scale, 4),
          branches: [buildJaggedSegment(tx - 24, ty - 24, tx + 24, ty + 24, 14, 3)],
          life: 0,
          maxLife: 0.24,
          core: vp.core,
          glow: vp.mid,
          width: 3.1 * scale,
        });
        signaturesRef.current.push({
          kind: 'jaw_bite',
          x: tx,
          y: ty,
          size: uSize * 0.62 * scale,
          life: 0,
          maxLife: 0.25,
          core: vp.core,
          glow: vp.mid,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, vp, 160, 'spark');
        break;
      }

      case 'volt_lynx': {
        // Triple Rapid Staccato Zigzag Flicker Bolts
        const vp: Palette = { core: '#FFFFFF', mid: '#FDE047', glow: '#38BDF8', smoke: palette.smoke };
        const midX = (ax + tx) * 0.5;
        const midY1 = ay - 36 * scale;
        const midY2 = ay + 34 * scale;
        boltsRef.current.push({
          points: [
            ...buildJaggedSegment(ax, ay, midX, midY1, 18, 3),
            ...buildJaggedSegment(midX, midY1, tx, ty, 18, 3).slice(1),
          ],
          branches: [
            ...([buildJaggedSegment(ax, ay, midX, midY2, 16, 3)]),
            buildJaggedSegment(midX, midY2, tx, ty, 16, 3),
          ],
          life: 0,
          maxLife: 0.2,
          core: vp.core,
          glow: vp.glow,
          width: 2.2 * scale,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 18 : 9, scale, vp, 90, 'spark');
        break;
      }

      case 'ash_drake': {
        // Sweeping Dragon Flame Breath Cone + Rising Ember Cloud
        const fp: Palette = { core: '#FFF7ED', mid: '#FB923C', glow: '#DC2626', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax + Math.cos(dirAngle) * 18,
          sy: ay - uSize * 0.18,
          tx,
          ty,
          life: 0,
          maxLife: params.isSkill ? 0.34 : 0.24,
          palette: fp,
          curve: 'wave',
          waveAmp: 12,
          waveFreq: 1.6,
          wavePhase: 0,
          widthScale: 1.45,
          isSkill: params.isSkill,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 22 : 10, scale, fp, -120, 'mote');
        ringsRef.current.push({
          x: tx,
          y: ty + uSize * 0.22,
          r: 8,
          maxR: uSize * 0.85 * scale,
          life: 0,
          maxLife: 0.36,
          color: '#F97316',
          lineWidth: 3 * scale,
          squishY: 0.42,
        });
        break;
      }

      case 'magma_hound': {
        // Molten Snap-Jaw Bite + Heavy Falling Lava Globules
        const mp: Palette = { core: '#FEF3C7', mid: '#F97316', glow: '#B91C1C', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'jaw_bite',
          x: tx,
          y: ty,
          size: uSize * 0.78 * scale,
          life: 0,
          maxLife: 0.28,
          core: mp.core,
          glow: '#EA580C',
        });
        emitSparks(tx, ty, -Math.PI * 0.5, isPrimary ? 18 : 8, scale, mp, 460, 'shard');
        break;
      }

      case 'pyro_imp': {
        // High Parabolic Arcing Firebombs + Chaotic Cracker Sparks
        const ip: Palette = { core: '#FEF08A', mid: '#FB923C', glow: '#EA580C', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.25,
          tx,
          ty,
          life: 0,
          maxLife: 0.26,
          palette: ip,
          curve: 'parabola',
          waveAmp: 58 * scale,
          widthScale: 0.85,
          isSkill: params.isSkill,
        });
        if (params.isSkill && isPrimary) {
          beamsRef.current.push({
            sx: ax,
            sy: ay - uSize * 0.2,
            tx: tx + 10,
            ty: ty - 6,
            life: 0,
            maxLife: 0.31,
            palette: ip,
            curve: 'parabola',
            waveAmp: 84,
            widthScale: 0.72,
            isSkill: true,
          });
        }
        emitSparks(tx, ty, 0, isPrimary ? 20 : 10, scale * 1.15, ip, 180, 'spark');
        break;
      }

      case 'basalt_golem': {
        // Tectonic Earth Fissure Cracking Across Ground + Giant Boulders
        const tp: Palette = { core: '#ECFDF5', mid: '#34D399', glow: '#059669', smoke: palette.smoke };
        const gy = Math.max(ay, ty) + uSize * 0.34;
        signaturesRef.current.push({
          kind: 'fissure_crack',
          points: buildJaggedSegment(ax, gy, tx, gy, 24, 4),
          life: 0,
          maxLife: 0.38,
          core: '#D1FAE5',
          glow: '#10B981',
          width: 4.5 * scale,
        });
        ringsRef.current.push({
          x: tx,
          y: gy - 6,
          r: 10,
          maxR: uSize * 1.05 * scale,
          life: 0,
          maxLife: 0.38,
          color: '#34D399',
          lineWidth: 3.4 * scale,
          squishY: 0.32,
        });
        emitSparks(tx, ty, -Math.PI * 0.5, isPrimary ? 18 : 9, scale, tp, 520, 'shard');
        break;
      }

      case 'iron_boar': {
        // Horizontal Sonic Battering Ram Wave + Steel Tusk Sparks
        const bp: Palette = { core: '#FFFBEB', mid: '#F59E0B', glow: '#10B981', smoke: palette.smoke };
        emitDirectionalStreaks(ax, ay, tx, ty, isPrimary ? 12 : 6, '#FFFBEB', '#F59E0B', 3.2);
        [0.45, 0.75, 1.0].forEach((f, idx) => {
          ringsRef.current.push({
            x: ax + dx * f,
            y: ay + dy * f,
            r: 8,
            maxR: uSize * (0.45 + idx * 0.16) * scale,
            life: 0,
            maxLife: 0.26 + idx * 0.05,
            color: idx === 2 ? '#FBBF24' : '#34D399',
            lineWidth: 2.8,
            squishY: 0.45,
            rotation: dirAngle + Math.PI * 0.5,
          });
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, bp, 280, 'spark');
        break;
      }

      case 'clay_sentinel': {
        // Hexagonal Terracotta Bastion Push + Ground Crest
        const cp: Palette = { core: '#FEF3C7', mid: '#34D399', glow: '#B45309', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'bastion_hex',
          sx: ax,
          sy: ay,
          tx,
          ty,
          size: uSize * 0.72 * scale,
          life: 0,
          maxLife: 0.3,
          core: '#FDE68A',
          glow: '#10B981',
        });
        ringsRef.current.push({
          x: tx,
          y: ty + uSize * 0.25,
          r: 10,
          maxR: uSize * 0.85 * scale,
          life: 0,
          maxLife: 0.34,
          color: '#34D399',
          lineWidth: 3 * scale,
          squishY: 0.36,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 12 : 6, scale, cp, 380, 'shard');
        break;
      }

      case 'crimson_cyclops': {
        // Continuous Crimson Eye Laser Beam + Seismic Shock Crater
        const lp: Palette = { core: '#FFE4E6', mid: '#FB7185', glow: '#E11D48', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.28,
          tx,
          ty,
          life: 0,
          maxLife: params.isSkill ? 0.32 : 0.23,
          palette: lp,
          curve: 'laser',
          widthScale: 1.5,
          isSkill: params.isSkill,
        });
        ringsRef.current.push({
          x: tx,
          y: ty + uSize * 0.24,
          r: 8,
          maxR: uSize * 0.95 * scale,
          life: 0,
          maxLife: 0.34,
          color: '#FB7185',
          lineWidth: 3.2 * scale,
          squishY: 0.38,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 18 : 9, scale, lp, 240, 'spark');
        break;
      }

      case 'emerald_treant': {
        // Erupting Emerald Roots & Thorn Spikes Beneath Target
        const trp: Palette = { core: '#ECFDF5', mid: '#4ADE80', glow: '#15803D', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'root_spikes',
          x: tx,
          y: ty + uSize * 0.38,
          size: uSize * 0.92 * scale,
          life: 0,
          maxLife: 0.38,
          core: '#BBF7D0',
          glow: '#16A34A',
        });
        emitSparks(tx, ty, -Math.PI * 0.5, isPrimary ? 18 : 8, scale, trp, -75, 'mote');
        break;
      }

      case 'coral_hydra': {
        // Triple Undulating Water-Serpent Streams at Offset Sine Waves
        const hp: Palette = { core: '#ECFEFF', mid: '#22D3EE', glow: '#0284C7', smoke: palette.smoke };
        [-1, 0, 1].forEach((lane) => {
          beamsRef.current.push({
            sx: ax,
            sy: ay + lane * 8,
            tx,
            ty: ty + lane * 5,
            life: 0,
            maxLife: 0.27,
            palette: hp,
            curve: 'wave',
            waveAmp: 18 + Math.abs(lane) * 6,
            waveFreq: 2.2,
            wavePhase: lane * 1.4,
            widthScale: lane === 0 ? 1.05 : 0.72,
            isSkill: params.isSkill,
          });
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 18 : 9, scale, hp, 210, 'shard');
        break;
      }

      case 'abyss_kraken': {
        // Deep Abyssal Tentacle Lashes + Swirling Whirlpool + Electric Discharge
        const kp: Palette = { core: '#E0F2FE', mid: '#38BDF8', glow: '#4F46E5', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'tentacle_whips',
          sx: ax,
          sy: ay,
          tx,
          ty,
          size: uSize * 0.82 * scale,
          life: 0,
          maxLife: 0.32,
          core: '#7DD3FC',
          glow: '#3B82F6',
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 10, tx, ty, 24, 3),
          branches: [],
          life: 0,
          maxLife: 0.22,
          core: '#F0F9FF',
          glow: '#38BDF8',
          width: 2.0 * scale,
        });
        ringsRef.current.push({
          x: tx,
          y: ty + uSize * 0.25,
          r: 10,
          maxR: uSize * 0.9 * scale,
          life: 0,
          maxLife: 0.36,
          color: '#38BDF8',
          lineWidth: 2.6 * scale,
          squishY: 0.38,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, kp, 160, 'mote');
        break;
      }

      case 'tide_goblin': {
        // Arcing Tidal Splash Wave + Bubbly Hydro Droplets
        const gp: Palette = { core: '#F0FDFA', mid: '#2DD4BF', glow: '#0EA5E9', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay,
          tx,
          ty,
          life: 0,
          maxLife: 0.23,
          palette: gp,
          curve: 'parabola',
          waveAmp: 34 * scale,
          widthScale: 0.92,
          isSkill: params.isSkill,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, gp, 190, 'mote');
        break;
      }

      case 'frost_phoenix': {
        // Rotating 6-Point Ice Snowflake Nova + Feather-Shard Ice Barrage
        const frp: Palette = { core: '#FFFFFF', mid: '#A5F3FC', glow: '#0284C7', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.18,
          tx,
          ty,
          life: 0,
          maxLife: 0.25,
          palette: frp,
          curve: 'straight',
          widthScale: 1.0,
          isSkill: params.isSkill,
        });
        signaturesRef.current.push({
          kind: 'snowflake_star',
          x: tx,
          y: ty,
          size: uSize * 0.85 * scale,
          life: 0,
          maxLife: 0.36,
          core: '#FFFFFF',
          mid: '#67E8F9',
          glow: '#0284C7',
          spin: 2.2,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 22 : 10, scale, frp, 110, 'shard');
        break;
      }

      case 'crystal_tortoise': {
        // Rotating Hexagonal Prism Shield Burst + Geometric Crystal Shards
        const crp: Palette = { core: '#ECFEFF', mid: '#67E8F9', glow: '#06B6D4', smoke: palette.smoke };
        emitDirectionalStreaks(ax, ay, tx, ty, isPrimary ? 8 : 4, '#ECFEFF', '#67E8F9', 2.4);
        signaturesRef.current.push({
          kind: 'prism_hex',
          x: tx,
          y: ty,
          size: uSize * 0.8 * scale,
          life: 0,
          maxLife: 0.34,
          core: '#FFFFFF',
          mid: '#67E8F9',
          glow: '#0891B2',
          spin: 4.2,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 18 : 8, scale, crp, 260, 'shard');
        break;
      }

      case 'solar_lion': {
        // Radiant 8-Ray Solar Flare + Broad Golden Sun-Sword Cleave
        const sp: Palette = { core: '#FEFCE8', mid: '#FDE047', glow: '#EA580C', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle - 0.32,
          radius: uSize * 0.84 * scale,
          life: 0,
          maxLife: 0.26,
          core: '#FEFCE8',
          glow: '#F59E0B',
          width: 9.5 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 0.9 * scale,
          life: 0,
          maxLife: 0.34,
          core: '#FFFFFF',
          mid: '#FACC15',
          glow: '#EA580C',
          spin: 1.5,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 18 : 8, scale, sp, 140, 'spark');
        break;
      }

      case 'storm_valkyrie': {
        // Piercing Heaven Lance Beam + Spiral Wind Rings + Sky Bolt
        const vkp: Palette = { core: '#FEFCE8', mid: '#7DD3FC', glow: '#FBBF24', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - 10,
          tx: tx + Math.cos(dirAngle) * 28,
          ty: ty + Math.sin(dirAngle) * 14,
          life: 0,
          maxLife: 0.2,
          palette: vkp,
          curve: 'laser',
          widthScale: 0.95,
          isSkill: params.isSkill,
        });
        [0.4, 0.8].forEach((f, idx) => {
          ringsRef.current.push({
            x: ax + dx * f,
            y: ay + dy * f,
            r: 5,
            maxR: uSize * (0.48 + idx * 0.14) * scale,
            life: 0,
            maxLife: 0.24,
            color: idx === 0 ? '#7DD3FC' : '#FDE047',
            lineWidth: 2.2,
            squishY: 0.35,
            rotation: dirAngle + Math.PI * 0.5,
          });
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, vkp, 120, 'spark');
        break;
      }

      case 'thunder_griffin': {
        // High-Altitude Sky-to-Target Lightning Strike + Twin Parallel Talon Slash
        const grp: Palette = { core: '#FEFCE8', mid: '#FDE047', glow: '#38BDF8', smoke: palette.smoke };
        boltsRef.current.push({
          points: buildJaggedSegment(tx - dx * 0.15, Math.max(8, ty - 165 * scale), tx, ty, 32, 4),
          branches: [buildJaggedSegment(tx, ty - 85, tx + 38, ty - 30, 14, 3)],
          life: 0,
          maxLife: 0.27,
          core: '#FFFFFF',
          glow: '#38BDF8',
          width: 3.3 * scale,
        });
        [-8, 8].forEach((off) => {
          slashesRef.current.push({
            x: tx,
            y: ty + off,
            angle: dirAngle + 0.35,
            radius: uSize * 0.62 * scale,
            life: 0,
            maxLife: 0.22,
            core: '#FEFCE8',
            glow: '#FACC15',
            width: 5.2 * scale,
            mirror: dx < 0,
          });
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, grp, 170, 'spark');
        break;
      }

      case 'obsidian_wraith': {
        // Void Dagger X-Cross + Warp Portal Rings at Caster & Target
        const wp: Palette = { core: '#FAF5FF', mid: '#A855F7', glow: '#581C87', smoke: palette.smoke };
        [-0.78, 0.78].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 0.66 * scale,
            life: 0,
            maxLife: 0.23,
            core: '#F3E8FF',
            glow: '#9333EA',
            width: 6.5 * scale,
            mirror: idx === 1,
          });
        });
        ringsRef.current.push({
          x: ax,
          y: ay,
          r: uSize * 0.45,
          maxR: uSize * 0.08,
          life: 0,
          maxLife: 0.22,
          color: '#A855F7',
          lineWidth: 2.5,
          squishY: 0.85,
        });
        ringsRef.current.push({
          x: tx,
          y: ty,
          r: 8,
          maxR: uSize * 0.78 * scale,
          life: 0,
          maxLife: 0.3,
          color: '#C084FC',
          lineWidth: 2.5,
          squishY: 0.85,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, wp, 80, 'mote');
        break;
      }

      case 'eclipse_panther': {
        // Cosmic Dark-Gold Eclipse Halo + Twin Crescent Moon Blades
        const ep: Palette = { core: '#FDF4FF', mid: '#C084FC', glow: '#F59E0B', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'eclipse_halo',
          x: tx,
          y: ty,
          size: uSize * 0.72 * scale,
          life: 0,
          maxLife: 0.36,
          core: '#FFFBEB',
          mid: '#C084FC',
          glow: '#F59E0B',
          spin: 2.8,
        });
        [-0.35, 0.45].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty + (idx === 0 ? -7 : 7),
            angle: dirAngle + ang,
            radius: uSize * 0.72 * scale,
            life: 0,
            maxLife: 0.24,
            core: '#FEF3C7',
            glow: '#A855F7',
            width: 6.2 * scale,
            mirror: dx < 0,
          });
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 16 : 8, scale, ep, 90, 'spark');
        break;
      }

      case 'shadow_bat': {
        // Traveling Ultrasonic Echo Sound-Wave Crescent Pulses
        const sbp: Palette = { core: '#F5F3FF', mid: '#A78BFA', glow: '#6D28D9', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'sonic_waves',
          sx: ax,
          sy: ay - uSize * 0.14,
          tx,
          ty,
          size: uSize * 0.65 * scale,
          life: 0,
          maxLife: 0.32,
          core: '#DDD6FE',
          glow: '#7C3AED',
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 12 : 6, scale, sbp, 40, 'mote');
        break;
      }

      case 'venom_scorpion': {
        // Toxic Emerald-Violet Whip-Stinger Curve + Venom Acid Splash
        const vsp: Palette = { core: '#ECFCCB', mid: '#A3E635', glow: '#9333EA', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.15,
          tx,
          ty,
          life: 0,
          maxLife: 0.21,
          palette: vsp,
          curve: 'parabola',
          waveAmp: 46 * scale,
          widthScale: 0.78,
          isSkill: params.isSkill,
        });
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle,
          radius: uSize * 0.56 * scale,
          life: 0,
          maxLife: 0.2,
          core: '#D9F99D',
          glow: '#9333EA',
          width: 5.5 * scale,
          mirror: dx < 0,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 20 : 9, scale, vsp, 320, 'mote');
        break;
      }

      case 'plague_lich': {
        // Twin Helical Cursed Necro-Waves + Dark Hex Rune Circle Under Target
        const plp: Palette = { core: '#ECFCCB', mid: '#A855F7', glow: '#4D7C0F', smoke: palette.smoke };
        [1, -1].forEach((sign) => {
          beamsRef.current.push({
            sx: ax,
            sy: ay - uSize * 0.16,
            tx,
            ty,
            life: 0,
            maxLife: 0.28,
            palette: plp,
            curve: 'wave',
            waveAmp: 20 * sign,
            waveFreq: 2.4,
            wavePhase: sign > 0 ? 0 : Math.PI,
            widthScale: 0.8,
            isSkill: params.isSkill,
          });
        });
        signaturesRef.current.push({
          kind: 'cursed_rune',
          x: tx,
          y: ty + uSize * 0.26,
          size: uSize * 0.84 * scale,
          life: 0,
          maxLife: 0.42,
          core: '#D9F99D',
          mid: '#A855F7',
          glow: '#65A30D',
          spin: -1.8,
        });
        emitSparks(tx, ty, -Math.PI * 0.5, isPrimary ? 16 : 8, scale, plp, -60, 'mote');
        break;
      }

      case 'boss_titan_slag': {
        // Volcanic Iron Furnace Sledgehammer Crater + Molten Slag Sparks & Fissure
        const tSp: Palette = { core: '#FFF7ED', mid: '#FB923C', glow: '#B91C1C', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'fissure_crack',
          points: buildJaggedSegment(ax, ay + uSize * 0.25, tx, ty + uSize * 0.25, 22, 5),
          life: 0,
          maxLife: 0.42,
          core: '#FDE68A',
          glow: '#DC2626',
          width: 4.5 * scale,
        });
        ringsRef.current.push({
          x: tx,
          y: ty + uSize * 0.24,
          r: 12,
          maxR: uSize * 1.15 * scale,
          life: 0,
          maxLife: 0.4,
          color: '#F97316',
          lineWidth: 4.2 * scale,
          squishY: 0.36,
        });
        emitSparks(tx, ty, -Math.PI * 0.5, isPrimary ? 24 : 10, scale, tSp, 320, 'spark');
        break;
      }

      case 'boss_leviathan': {
        // Abyssal Coral-Crowned Leviathan Trident Lightning + Twin Tidal Surges
        const lvP: Palette = { core: '#ECFEFF', mid: '#22D3EE', glow: '#1D4ED8', smoke: palette.smoke };
        [-1, 1].forEach((lane) => {
          beamsRef.current.push({
            sx: ax,
            sy: ay + lane * 10,
            tx,
            ty: ty + lane * 6,
            life: 0,
            maxLife: 0.28,
            palette: lvP,
            curve: 'wave',
            waveAmp: 22,
            waveFreq: 2.3,
            wavePhase: lane > 0 ? 0 : Math.PI,
            widthScale: 1.25,
            isSkill: params.isSkill,
          });
        });
        boltsRef.current.push({
          points: buildJaggedSegment(tx, Math.max(8, ty - 150 * scale), tx, ty, 28, 4),
          branches: [buildJaggedSegment(tx, ty - 70, tx + 32, ty - 20, 14, 3)],
          life: 0,
          maxLife: 0.26,
          core: '#F0FDFA',
          glow: '#06B6D4',
          width: 3.2 * scale,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 22 : 9, scale, lvP, 200, 'shard');
        break;
      }

      case 'boss_magmadon': {
        // Obsidian Volcanic Dragon Magma Breath Stream + Erupting Cinder Rings
        const mgP: Palette = { core: '#FEF3C7', mid: '#F97316', glow: '#991B1B', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.22,
          tx,
          ty,
          life: 0,
          maxLife: 0.31,
          palette: mgP,
          curve: 'wave',
          waveAmp: 18,
          waveFreq: 2.0,
          wavePhase: 0.4,
          widthScale: 1.55,
          isSkill: true,
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 1.0 * scale,
          life: 0,
          maxLife: 0.36,
          core: '#FEF08A',
          mid: '#F97316',
          glow: '#991B1B',
          spin: 2.6,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 26 : 11, scale, mgP, 260, 'spark');
        break;
      }

      case 'boss_dread_reaper': {
        // Spectral Cursed Scythe Crescent + Violet Death Rune Sigil
        const drP: Palette = { core: '#FAF5FF', mid: '#C084FC', glow: '#6B21A8', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle - 0.25,
          radius: uSize * 0.96 * scale,
          life: 0,
          maxLife: 0.28,
          core: '#F3E8FF',
          glow: '#9333EA',
          width: 10.5 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'cursed_rune',
          x: tx,
          y: ty + uSize * 0.25,
          size: uSize * 0.98 * scale,
          life: 0,
          maxLife: 0.45,
          core: '#E9D5FF',
          mid: '#A855F7',
          glow: '#4C1D95',
          spin: -2.2,
        });
        emitSparks(tx, ty, -Math.PI * 0.5, isPrimary ? 22 : 9, scale, drP, -75, 'mote');
        break;
      }

      case 'boss_glacier_ymir': {
        // Ancient Frost Giant Halberd Cleave + Crystal Snowflake Shockburst
        const ymP: Palette = { core: '#FFFFFF', mid: '#7DD3FC', glow: '#0369A1', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle + 0.18,
          radius: uSize * 0.9 * scale,
          life: 0,
          maxLife: 0.26,
          core: '#ECFEFF',
          glow: '#0284C7',
          width: 9.5 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'snowflake_star',
          x: tx,
          y: ty,
          size: uSize * 1.05 * scale,
          life: 0,
          maxLife: 0.42,
          core: '#FFFFFF',
          mid: '#38BDF8',
          glow: '#0369A1',
          spin: 2.0,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 24 : 10, scale, ymP, 180, 'shard');
        break;
      }

      case 'boss_shadow_seraph': {
        // Fallen Four-Winged Seraph Eclipse Halo + Twin Cross Void Blades
        const ssP: Palette = { core: '#FAF5FF', mid: '#A855F7', glow: '#3B0764', smoke: palette.smoke };
        signaturesRef.current.push({
          kind: 'eclipse_halo',
          x: tx,
          y: ty,
          size: uSize * 0.95 * scale,
          life: 0,
          maxLife: 0.4,
          core: '#F5F3FF',
          mid: '#A855F7',
          glow: '#1E1B4B',
          spin: 3.1,
        });
        [-0.68, 0.68].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 0.82 * scale,
            life: 0,
            maxLife: 0.24,
            core: '#EDE9FE',
            glow: '#7E22CE',
            width: 7.8 * scale,
            mirror: idx === 1,
          });
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 22 : 10, scale, ssP, 110, 'spark');
        break;
      }

      case 'boss_solar_wyrm': {
        // Solar Dragon Emperor Golden Lance Laser + Blazing Sun Halo
        const swP: Palette = { core: '#FFFBEB', mid: '#FACC15', glow: '#EA580C', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.16,
          tx,
          ty,
          life: 0,
          maxLife: 0.26,
          palette: swP,
          curve: 'laser',
          widthScale: 1.45,
          isSkill: true,
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 1.12 * scale,
          life: 0,
          maxLife: 0.4,
          core: '#FFFFFF',
          mid: '#FDE047',
          glow: '#DC2626',
          spin: 1.9,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 24 : 10, scale, swP, 150, 'spark');
        break;
      }

      case 'boss_astral_overlord': {
        // Cosmic Final Boss Astral Halberd Storm + Galactic Hex + Starlight Bolts
        const aoP: Palette = { core: '#FEF9C3', mid: '#C084FC', glow: '#38BDF8', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.2,
          tx,
          ty,
          life: 0,
          maxLife: 0.3,
          palette: aoP,
          curve: 'wave',
          waveAmp: 16,
          waveFreq: 1.8,
          wavePhase: 0,
          widthScale: 1.5,
          isSkill: true,
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 24, tx, ty, 34, 4),
          branches: [buildJaggedSegment(tx - 24, ty - 24, tx + 24, ty + 24, 16, 3)],
          life: 0,
          maxLife: 0.28,
          core: '#F0FDFA',
          glow: '#A855F7',
          width: 3.6 * scale,
        });
        signaturesRef.current.push({
          kind: 'prism_hex',
          x: tx,
          y: ty,
          size: uSize * 1.1 * scale,
          life: 0,
          maxLife: 0.42,
          core: '#FFFFFF',
          mid: '#C084FC',
          glow: '#0EA5E9',
          spin: 3.6,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 28 : 12, scale * 1.2, aoP, 180, 'spark');
        break;
      }

      case 'volt_serpent': {
        // Arcing Electric Viper Spear Thrust + Crackling Azure Bolt
        const vspP: Palette = { core: '#F0FDFA', mid: '#38BDF8', glow: '#FACC15', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.14,
          tx,
          ty,
          life: 0,
          maxLife: 0.2,
          palette: vspP,
          curve: 'straight',
          widthScale: 1.1,
          isSkill: params.isSkill,
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 14, tx, ty, 24, 4),
          branches: [buildJaggedSegment(tx - 18, ty - 28, tx + 22, ty + 20, 12, 3)],
          life: 0,
          maxLife: 0.24,
          core: '#FFFFFF',
          glow: '#0EA5E9',
          width: 2.9 * scale,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 18 : 9, scale, vspP, 160, 'spark');
        break;
      }

      case 'pyro_valkyr': {
        // Blazing Phoenix Magma Greatsword Cleave + Ember Shield Ring
        const pvP: Palette = { core: '#FFFBEB', mid: '#FB923C', glow: '#DC2626', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle - 0.28,
          radius: uSize * 0.88 * scale,
          life: 0,
          maxLife: 0.26,
          core: '#FEF3C7',
          glow: '#EA580C',
          width: 9.2 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 0.88 * scale,
          life: 0,
          maxLife: 0.34,
          core: '#FFF7ED',
          mid: '#F97316',
          glow: '#B91C1C',
          spin: 1.8,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 20 : 10, scale, pvP, 200, 'spark');
        break;
      }

      case 'boss_celestial_kraken': {
        // Cosmic Abyssal Trident Surge + Swirling Starlight Tentacle Lashes
        const ckP: Palette = { core: '#ECFEFF', mid: '#38BDF8', glow: '#9333EA', smoke: palette.smoke };
        [-1, 0, 1].forEach((lane) => {
          beamsRef.current.push({
            sx: ax,
            sy: ay + lane * 10,
            tx,
            ty: ty + lane * 6,
            life: 0,
            maxLife: 0.29,
            palette: ckP,
            curve: 'wave',
            waveAmp: 20 + Math.abs(lane) * 5,
            waveFreq: 2.3,
            wavePhase: lane * 1.2,
            widthScale: lane === 0 ? 1.45 : 0.95,
            isSkill: true,
          });
        });
        signaturesRef.current.push({
          kind: 'prism_hex',
          x: tx,
          y: ty,
          size: uSize * 1.12 * scale,
          life: 0,
          maxLife: 0.42,
          core: '#ECFEFF',
          mid: '#22D3EE',
          glow: '#7E22CE',
          spin: 3.1,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 26 : 11, scale, ckP, 170, 'shard');
        break;
      }

      case 'boss_eternal_primarch': {
        // Apex Final Boss Dual Astral Greatsword X-Slash + Celestial Halo Flare
        const epP: Palette = { core: '#FEFCE8', mid: '#C084FC', glow: '#F59E0B', smoke: palette.smoke };
        [-0.65, 0.65].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 1.05 * scale,
            life: 0,
            maxLife: 0.28,
            core: '#FEF08A',
            glow: '#9333EA',
            width: 10.5 * scale,
            mirror: idx === 1,
          });
        });
        signaturesRef.current.push({
          kind: 'eclipse_halo',
          x: tx,
          y: ty,
          size: uSize * 1.22 * scale,
          life: 0,
          maxLife: 0.44,
          core: '#FFFFFF',
          mid: '#FACC15',
          glow: '#7E22CE',
          spin: 3.4,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 30 : 14, scale * 1.25, epP, 200, 'spark');
        break;
      }

      case 'boss_obsidian_colossus': {
        // Seismic Terra Forge Hammer Slam + Molten Magma Crater Quake
        const ocP: Palette = { core: '#FEF3C7', mid: '#EA580C', glow: '#78716C', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle + 0.15,
          radius: uSize * 1.05 * scale,
          life: 0,
          maxLife: 0.28,
          core: '#FDE68A',
          glow: '#C2410C',
          width: 11.5 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 1.15 * scale,
          life: 0,
          maxLife: 0.42,
          core: '#FFFBEB',
          mid: '#F97316',
          glow: '#57534E',
          spin: 1.4,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 28 : 12, scale * 1.25, ocP, 190, 'shard');
        break;
      }

      case 'boss_eclipse_empress': {
        // Void-Solar Twin Crescent Slash + Eclipse Halo Nova
        const eeP: Palette = { core: '#FAF5FF', mid: '#C084FC', glow: '#DC2626', smoke: palette.smoke };
        [-0.55, 0.55].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 0.98 * scale,
            life: 0,
            maxLife: 0.26,
            core: '#F5D0FE',
            glow: '#9333EA',
            width: 9.6 * scale,
            mirror: idx === 1,
          });
        });
        signaturesRef.current.push({
          kind: 'eclipse_halo',
          x: tx,
          y: ty,
          size: uSize * 1.18 * scale,
          life: 0,
          maxLife: 0.42,
          core: '#FFFFFF',
          mid: '#E879F9',
          glow: '#B91C1C',
          spin: 3.1,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 26 : 12, scale * 1.18, eeP, 185, 'spark');
        break;
      }

      case 'boss_tempest_archon': {
        // Azure-Gold Sky Storm Trident Bolt + Fractal Tempest Ring
        const taP: Palette = { core: '#ECFEFF', mid: '#38BDF8', glow: '#FACC15', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.22,
          tx,
          ty,
          life: 0,
          maxLife: 0.28,
          palette: taP,
          curve: 'wave',
          waveAmp: 18,
          waveFreq: 2.2,
          wavePhase: 0,
          widthScale: 1.45,
          isSkill: true,
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 26, tx, ty, 36, 4),
          branches: [buildJaggedSegment(tx - 26, ty - 22, tx + 26, ty + 22, 18, 3)],
          life: 0,
          maxLife: 0.3,
          core: '#FFFFFF',
          glow: '#0284C7',
          width: 3.8 * scale,
        });
        signaturesRef.current.push({
          kind: 'prism_hex',
          x: tx,
          y: ty,
          size: uSize * 1.14 * scale,
          life: 0,
          maxLife: 0.4,
          core: '#F0FDFA',
          mid: '#38BDF8',
          glow: '#FACC15',
          spin: 3.8,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 28 : 12, scale * 1.2, taP, 200, 'spark');
        break;
      }

      case 'boss_genesis_chimera': {
        // Primordial Tri-Crown Prism Nova + Sovereign Cross-Slash & Arcane Convergence
        const gcP: Palette = { core: '#FFFFFF', mid: '#F59E0B', glow: '#A855F7', smoke: palette.smoke };
        [-0.7, 0.7].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 1.08 * scale,
            life: 0,
            maxLife: 0.28,
            core: '#FEF08A',
            glow: '#9333EA',
            width: 10.8 * scale,
            mirror: idx === 1,
          });
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 24, tx, ty, 34, 4),
          branches: [buildJaggedSegment(tx - 22, ty - 22, tx + 22, ty + 22, 16, 3)],
          life: 0,
          maxLife: 0.28,
          core: '#F0FDFA',
          glow: '#38BDF8',
          width: 3.6 * scale,
        });
        signaturesRef.current.push({
          kind: 'eclipse_halo',
          x: tx,
          y: ty,
          size: uSize * 1.26 * scale,
          life: 0,
          maxLife: 0.46,
          core: '#FFFFFF',
          mid: '#FBBF24',
          glow: '#7E22CE',
          spin: 3.6,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 32 : 14, scale * 1.3, gcP, 210, 'mixed');
        break;
      }

      case 'boss_chrono_warden': {
        // Astral Astrolabe Prism Hex + Chrono Lightning Halberd Bolt
        const cwP: Palette = { core: '#ECFEFF', mid: '#38BDF8', glow: '#F59E0B', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.22,
          tx,
          ty,
          life: 0,
          maxLife: 0.28,
          palette: cwP,
          curve: 'straight',
          waveAmp: 0,
          waveFreq: 0,
          wavePhase: 0,
          widthScale: 1.35,
          isSkill: true,
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 22, tx, ty, 30, 4),
          branches: [buildJaggedSegment(tx - 24, ty - 18, tx + 24, ty + 18, 16, 3)],
          life: 0,
          maxLife: 0.3,
          core: '#E0F2FE',
          glow: '#0EA5E9',
          width: 3.6 * scale,
        });
        signaturesRef.current.push({
          kind: 'prism_hex',
          x: tx,
          y: ty,
          size: uSize * 1.18 * scale,
          life: 0,
          maxLife: 0.44,
          core: '#FEFCE8',
          mid: '#FBBF24',
          glow: '#06B6D4',
          spin: 4.1,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 28 : 12, scale * 1.2, cwP, 195, 'spark');
        break;
      }

      case 'boss_vermilion_behemoth': {
        // Emerald Venom Stone Greataxe Cleave + Toxic Ground Fissure Crack
        const vbP: Palette = { core: '#ECFDF5', mid: '#22C55E', glow: '#15803D', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle + 0.2,
          radius: uSize * 1.1 * scale,
          life: 0,
          maxLife: 0.28,
          core: '#BBF7D0',
          glow: '#16A34A',
          width: 11.8 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'fissure_crack',
          points: buildJaggedSegment(ax, ay + uSize * 0.24, tx, ty + uSize * 0.14, 24, 4),
          life: 0,
          maxLife: 0.44,
          core: '#DCFCE7',
          glow: '#16A34A',
          width: 9.2 * scale,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 28 : 13, scale * 1.24, vbP, 190, 'shard');
        break;
      }

      case 'boss_inferno_hydra': {
        // Tri-Head Magma Dragon Fire Beam + Scorching Sun Flare Cross-Slash
        const ihP: Palette = { core: '#FFFBEB', mid: '#F97316', glow: '#DC2626', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.26,
          tx,
          ty,
          life: 0,
          maxLife: 0.3,
          palette: ihP,
          curve: 'wave',
          waveAmp: 16,
          waveFreq: 2.0,
          wavePhase: 0.4,
          widthScale: 1.5,
          isSkill: true,
        });
        [-0.48, 0.48].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 0.96 * scale,
            life: 0,
            maxLife: 0.25,
            core: '#FDE047',
            glow: '#EA580C',
            width: 9.2 * scale,
            mirror: idx === 1,
          });
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 1.22 * scale,
          life: 0,
          maxLife: 0.44,
          core: '#FFFFFF',
          mid: '#FB923C',
          glow: '#B91C1C',
          spin: 2.9,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 30 : 14, scale * 1.25, ihP, 200, 'mixed');
        break;
      }

      case 'boss_void_leviathan': {
        // Abyssal Anchor Crush + Frozen Whirlpool Snowflake Crystal Nova
        const vlP: Palette = { core: '#F0FDFA', mid: '#38BDF8', glow: '#1D4ED8', smoke: palette.smoke };
        slashesRef.current.push({
          x: tx,
          y: ty,
          angle: dirAngle - 0.15,
          radius: uSize * 1.06 * scale,
          life: 0,
          maxLife: 0.28,
          core: '#BAE6FD',
          glow: '#2563EB',
          width: 11.2 * scale,
          mirror: dx < 0,
        });
        signaturesRef.current.push({
          kind: 'snowflake_star',
          x: tx,
          y: ty,
          size: uSize * 1.2 * scale,
          life: 0,
          maxLife: 0.45,
          core: '#ECFEFF',
          mid: '#60A5FA',
          glow: '#1E3A8A',
          spin: 2.4,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 28 : 13, scale * 1.22, vlP, 185, 'shard');
        break;
      }

      case 'boss_star_sovereign': {
        // Four-Winged Astral Valkyrie Twin Glaive X-Slash + Starlight Lightning Bolt
        const ssP: Palette = { core: '#FFFFFF', mid: '#38BDF8', glow: '#FACC15', smoke: palette.smoke };
        [-0.62, 0.62].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 1.08 * scale,
            life: 0,
            maxLife: 0.26,
            core: '#E0F2FE',
            glow: '#0284C7',
            width: 10.4 * scale,
            mirror: idx === 1,
          });
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 26, tx, ty, 34, 4),
          branches: [buildJaggedSegment(tx - 24, ty - 24, tx + 24, ty + 24, 18, 3)],
          life: 0,
          maxLife: 0.28,
          core: '#FEF08A',
          glow: '#38BDF8',
          width: 3.8 * scale,
        });
        signaturesRef.current.push({
          kind: 'prism_hex',
          x: tx,
          y: ty,
          size: uSize * 1.22 * scale,
          life: 0,
          maxLife: 0.44,
          core: '#FFFFFF',
          mid: '#38BDF8',
          glow: '#FACC15',
          spin: 4.3,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 30 : 14, scale * 1.28, ssP, 205, 'spark');
        break;
      }

      case 'boss_omega_chimera': {
        // Apex Stage-100 Infinity Crown Cosmic Nova + Sovereign Cross-Slash & Void Lightning
        const ocApexP: Palette = { core: '#FFFFFF', mid: '#C084FC', glow: '#F59E0B', smoke: palette.smoke };
        [-0.72, 0.72].forEach((ang, idx) => {
          slashesRef.current.push({
            x: tx,
            y: ty,
            angle: dirAngle + ang,
            radius: uSize * 1.15 * scale,
            life: 0,
            maxLife: 0.3,
            core: '#FEF08A',
            glow: '#9333EA',
            width: 11.8 * scale,
            mirror: idx === 1,
          });
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 28, tx, ty, 38, 4),
          branches: [
            buildJaggedSegment(tx - 28, ty - 24, tx + 28, ty + 24, 18, 3),
            buildJaggedSegment(tx + 24, ty - 24, tx - 24, ty + 24, 18, 3),
          ],
          life: 0,
          maxLife: 0.32,
          core: '#FAF5FF',
          glow: '#A855F7',
          width: 4.1 * scale,
        });
        signaturesRef.current.push({
          kind: 'eclipse_halo',
          x: tx,
          y: ty,
          size: uSize * 1.34 * scale,
          life: 0,
          maxLife: 0.48,
          core: '#FFFFFF',
          mid: '#FBBF24',
          glow: '#7E22CE',
          spin: 4.2,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 36 : 16, scale * 1.38, ocApexP, 225, 'mixed');
        break;
      }

      case 'boss_chimera':
      default: {
        // Tri-Element Imperial Convergence (Flame + Void + Sky Bolt) & Royal Crown Ring
        const chp: Palette = { core: '#FEF3C7', mid: '#F59E0B', glow: '#DC2626', smoke: palette.smoke };
        beamsRef.current.push({
          sx: ax,
          sy: ay - uSize * 0.2,
          tx,
          ty,
          life: 0,
          maxLife: 0.3,
          palette: chp,
          curve: 'wave',
          waveAmp: 14,
          waveFreq: 1.5,
          wavePhase: 0,
          widthScale: 1.35,
          isSkill: true,
        });
        boltsRef.current.push({
          points: buildJaggedSegment(ax, ay - 22, tx, ty, 32, 4),
          branches: [buildJaggedSegment(tx - 20, ty - 20, tx + 20, ty + 20, 14, 3)],
          life: 0,
          maxLife: 0.25,
          core: '#FEF08A',
          glow: '#A855F7',
          width: 3.2 * scale,
        });
        signaturesRef.current.push({
          kind: 'sun_flare',
          x: tx,
          y: ty,
          size: uSize * 0.95 * scale,
          life: 0,
          maxLife: 0.36,
          core: '#FFFFFF',
          mid: '#F59E0B',
          glow: '#9333EA',
          spin: 2.0,
        });
        emitSparks(tx, ty, dirAngle, isPrimary ? 24 : 10, scale * 1.15, chp, 160, 'mixed');
        break;
      }
    }
  };

  const spawnBurst = (
    tx: number,
    ty: number,
    ax: number,
    ay: number,
    uSize: number,
    params: SpawnBattleVfxParams
  ) => {
    const palette = ELEMENT_PALETTES[params.element];
    const scale = (params.isSkill ? 1.42 : 1.0) * (params.isCrit ? 1.24 : 1.0);

    if (params.kind !== 'attack') {
      // Luminous Heal or Shield / Buff aura
      const colorMid = params.kind === 'heal' ? '#34D399' : '#38BDF8';
      const colorCore = params.kind === 'heal' ? '#ECFDF5' : '#E0F2FE';
      bloomsRef.current.push({
        x: tx,
        y: ty,
        radius: uSize * 0.85,
        life: 0,
        maxLife: 0.38,
        core: colorCore,
        mid: colorMid,
      });
      ringsRef.current.push({
        x: tx,
        y: ty + uSize * 0.25,
        r: 8,
        maxR: uSize * 0.72,
        life: 0,
        maxLife: 0.44,
        color: colorMid,
        lineWidth: 2.5,
        squishY: 0.42,
      });
      const count = params.isSkill ? 18 : 10;
      for (let i = 0; i < count; i++) {
        const rx = tx + (Math.random() - 0.5) * uSize * 0.75;
        const ry = ty + uSize * 0.3 - Math.random() * uSize * 0.3;
        particlesRef.current.push({
          x: rx,
          y: ry,
          px: rx,
          py: ry,
          vx: (Math.random() - 0.5) * 32,
          vy: -55 - Math.random() * 85,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          size: 2.2 + Math.random() * 2.8,
          color: i % 2 === 0 ? colorCore : colorMid,
          alpha: 0.95,
          gravity: -15,
          drag: 0.97,
          shape: 'mote',
        });
      }
      return;
    }

    // Resolve Chimera Hybrid (base + donor hybrid dual attack) or base character unique attack
    const resolvedChimera = params.chimeraFormId
      ? resolveChimeraById(params.chimeraFormId)
      : undefined;

    if (resolvedChimera) {
      spawnCharacterSignature(
        resolvedChimera.baseKey,
        tx,
        ty,
        ax,
        ay,
        uSize,
        params,
        true
      );
      if (resolvedChimera.donorKey !== resolvedChimera.baseKey) {
        spawnCharacterSignature(
          resolvedChimera.donorKey,
          tx,
          ty,
          ax,
          ay,
          uSize,
          params,
          false
        );
      }
    } else {
      spawnCharacterSignature(
        params.templateKey,
        tx,
        ty,
        ax,
        ay,
        uSize,
        params,
        true
      );
    }

    // Common Impact Core Bloom + Outer Skill/Crit Ring + Subtle Dust Smoke
    bloomsRef.current.push({
      x: tx,
      y: ty,
      radius: uSize * 0.74 * scale,
      life: 0,
      maxLife: 0.22,
      core: palette.core,
      mid: palette.mid,
    });

    if (params.isSkill || params.isCrit) {
      ringsRef.current.push({
        x: tx,
        y: ty + uSize * 0.16,
        r: 10,
        maxR: uSize * 1.05 * scale,
        life: 0,
        maxLife: 0.38,
        color: palette.glow,
        lineWidth: 2.2,
        squishY: 0.4,
      });
    }

    const smokeCount = params.isSkill ? 5 : 2;
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 24 + Math.random() * 52;
      particlesRef.current.push({
        x: tx + (Math.random() - 0.5) * 14,
        y: ty + (Math.random() - 0.5) * 14,
        px: tx,
        py: ty,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 24,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.18,
        size: uSize * (0.15 + Math.random() * 0.16),
        color: palette.smoke,
        alpha: 0.55,
        gravity: -16,
        drag: 0.94,
        shape: 'smoke',
      });
    }
  };

  useImperativeHandle(ref, () => ({
    spawnAction(params) {
      const casterPos = measureUnitCenter(params.casterUid);
      for (const tUid of params.targetUids) {
        const targetPos = measureUnitCenter(tUid);
        if (!targetPos) continue;
        const ax = casterPos ? casterPos.x : targetPos.x - 80;
        const ay = casterPos ? casterPos.y : targetPos.y;
        spawnBurst(targetPos.x, targetPos.y, ax, ay, targetPos.size, params);
      }
    },
    clearAll() {
      particlesRef.current = [];
      ringsRef.current = [];
      slashesRef.current = [];
      boltsRef.current = [];
      beamsRef.current = [];
      bloomsRef.current = [];
      signaturesRef.current = [];
    },
  }));

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        if (cw > 0 && ch > 0) {
          if (
            canvas.width !== Math.round(cw * dpr) ||
            canvas.height !== Math.round(ch * dpr)
          ) {
            canvas.width = Math.round(cw * dpr);
            canvas.height = Math.round(ch * dpr);
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, cw, ch);

            // 1. Smoke puffs first (normal blending)
            const aliveParticles: Particle[] = [];
            for (const p of particlesRef.current) {
              p.life += dt;
              if (p.life >= p.maxLife) continue;
              p.px = p.x;
              p.py = p.y;
              p.vx *= Math.pow(p.drag, dt * 60);
              p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              if (p.angle !== undefined && p.spin !== undefined) {
                p.angle += p.spin * dt;
              }
              aliveParticles.push(p);

              if (p.shape === 'smoke') {
                const prog = p.life / p.maxLife;
                const fade = (1 - prog) * p.alpha;
                const r = p.size * (0.7 + prog * 0.9);
                ctx.save();
                ctx.globalAlpha = fade;
                const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
                g.addColorStop(0, p.color);
                g.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }
            particlesRef.current = aliveParticles;

            // Additive blending pass for light, sparks, beams, lightning, slashes & custom signatures
            ctx.globalCompositeOperation = 'lighter';

            // 2. Curved / Straight / Laser / Wave Projectiles & Breath Beams
            const aliveBeams: ProjectileBeam[] = [];
            for (const b of beamsRef.current) {
              b.life += dt;
              if (b.life >= b.maxLife) continue;
              aliveBeams.push(b);
              const prog = b.life / b.maxLife;
              const fade = Math.sin(prog * Math.PI);
              const wScale = b.widthScale ?? 1;

              const dx = b.tx - b.sx;
              const dy = b.ty - b.sy;
              const dist = Math.max(1, Math.hypot(dx, dy));
              const nx = -dy / dist;
              const ny = dx / dist;

              const sampleBeam = (t: number) => {
                let bx = b.sx + dx * t;
                let by = b.sy + dy * t;
                if (b.curve === 'parabola') {
                  const arch = Math.sin(t * Math.PI) * (b.waveAmp ?? 48);
                  by -= arch;
                } else if (b.curve === 'wave') {
                  const amp =
                    Math.sin(t * Math.PI) *
                    (b.waveAmp ?? 16) *
                    Math.sin(
                      t * Math.PI * 2 * (b.waveFreq ?? 2) + (b.wavePhase ?? 0)
                    );
                  bx += nx * amp;
                  by += ny * amp;
                }
                return { x: bx, y: by };
              };

              const segments = b.curve === 'straight' || b.curve === 'laser' ? 1 : 14;
              const pts: Array<{ x: number; y: number }> = [];
              for (let i = 0; i <= segments; i++) {
                pts.push(sampleBeam(i / segments));
              }

              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.globalAlpha = fade * (b.curve === 'laser' ? 0.96 : 0.88);

              const grad = ctx.createLinearGradient(b.sx, b.sy, b.tx, b.ty);
              grad.addColorStop(0, b.curve === 'laser' ? b.palette.mid : 'rgba(0,0,0,0)');
              grad.addColorStop(0.25, b.palette.glow);
              grad.addColorStop(0.8, b.palette.mid);
              grad.addColorStop(1, b.palette.core);

              ctx.strokeStyle = grad;
              ctx.lineWidth = (b.isSkill ? 16 : 10) * wScale * (1 - prog * 0.35);
              ctx.beginPath();
              pts.forEach((p, idx) =>
                idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
              );
              ctx.stroke();

              ctx.strokeStyle = b.palette.core;
              ctx.lineWidth = (b.isSkill ? 4.8 : 2.8) * wScale * (1 - prog * 0.3);
              ctx.beginPath();
              pts.forEach((p, idx) =>
                idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
              );
              ctx.stroke();

              if (b.curve !== 'laser') {
                const leadT = Math.min(1, prog * 1.4);
                const lead = sampleBeam(leadT);
                const orbR = (b.isSkill ? 20 : 13) * wScale;
                const og = ctx.createRadialGradient(lead.x, lead.y, 1, lead.x, lead.y, orbR);
                og.addColorStop(0, b.palette.core);
                og.addColorStop(0.45, b.palette.mid);
                og.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = og;
                ctx.beginPath();
                ctx.arc(lead.x, lead.y, orbR, 0, Math.PI * 2);
                ctx.fill();
              }

              ctx.restore();
            }
            beamsRef.current = aliveBeams;

            // 3. Fractal Atmospheric Lightning Bolts
            const aliveBolts: LightningBolt[] = [];
            for (const bolt of boltsRef.current) {
              bolt.life += dt;
              if (bolt.life >= bolt.maxLife) continue;
              aliveBolts.push(bolt);
              const prog = bolt.life / bolt.maxLife;
              const fade = 1 - prog;

              const strokeBolt = (pts: Array<{ x: number; y: number }>, wScale: number) => {
                if (pts.length < 2) return;
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.globalAlpha = fade;

                ctx.strokeStyle = bolt.glow;
                ctx.lineWidth = bolt.width * 3.4 * wScale;
                ctx.beginPath();
                pts.forEach((p, idx) =>
                  idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
                );
                ctx.stroke();

                ctx.strokeStyle = bolt.core;
                ctx.lineWidth = bolt.width * 1.15 * wScale;
                ctx.beginPath();
                pts.forEach((p, idx) =>
                  idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
                );
                ctx.stroke();
                ctx.restore();
              };

              strokeBolt(bolt.points, 1);
              bolt.branches.forEach((br) => strokeBolt(br, 0.6));
            }
            boltsRef.current = aliveBolts;

            // 4. Tapered Crescent Slashes
            const aliveSlashes: SlashArc[] = [];
            for (const sl of slashesRef.current) {
              sl.life += dt;
              if (sl.life >= sl.maxLife) continue;
              aliveSlashes.push(sl);
              const prog = sl.life / sl.maxLife;
              const fade = 1 - prog;

              ctx.save();
              ctx.translate(sl.x, sl.y);
              ctx.rotate(sl.angle);
              if (sl.mirror) ctx.scale(-1, 1);
              ctx.globalAlpha = fade;

              const r = sl.radius * (0.88 + prog * 0.25);
              const w = sl.width * (1 - prog * 0.4);
              ctx.beginPath();
              ctx.arc(0, 0, r, -Math.PI * 0.42, Math.PI * 0.42, false);
              ctx.arc(-w * 0.75, 0, r * 0.96, Math.PI * 0.42, -Math.PI * 0.42, true);
              ctx.closePath();

              ctx.shadowColor = sl.glow;
              ctx.shadowBlur = 16;
              ctx.fillStyle = sl.glow;
              ctx.fill();

              ctx.shadowBlur = 6;
              ctx.fillStyle = sl.core;
              ctx.fill();
              ctx.restore();
            }
            slashesRef.current = aliveSlashes;

            // 5. Unique Per-Character Signature Effects
            const aliveSigs: SignatureEffect[] = [];
            for (const sig of signaturesRef.current) {
              sig.life += dt;
              if (sig.life >= sig.maxLife) continue;
              aliveSigs.push(sig);
              const prog = sig.life / sig.maxLife;
              const fade = 1 - prog;

              ctx.save();
              ctx.globalAlpha = fade;

              if (sig.kind === 'root_spikes') {
                const rise = Math.min(1, prog * 2.3);
                [-0.36, -0.18, 0, 0.18, 0.36].forEach((off, idx) => {
                  const sx = sig.x + off * sig.size;
                  const h = sig.size * (idx === 2 ? 0.95 : 0.72) * rise;
                  const tipX = sx + off * 14;
                  ctx.fillStyle = sig.glow;
                  ctx.beginPath();
                  ctx.moveTo(sx - 6, sig.y);
                  ctx.lineTo(tipX, sig.y - h);
                  ctx.lineTo(sx + 6, sig.y);
                  ctx.closePath();
                  ctx.fill();

                  ctx.fillStyle = sig.core;
                  ctx.beginPath();
                  ctx.moveTo(sx - 2, sig.y);
                  ctx.lineTo(tipX, sig.y - h * 0.92);
                  ctx.lineTo(sx + 2, sig.y);
                  ctx.closePath();
                  ctx.fill();
                });
              } else if (sig.kind === 'snowflake_star' || sig.kind === 'sun_flare') {
                const arms = sig.kind === 'snowflake_star' ? 6 : 8;
                const rad = sig.size * (0.45 + prog * 0.65);
                ctx.translate(sig.x, sig.y);
                ctx.rotate(prog * sig.spin);
                for (let i = 0; i < arms; i++) {
                  ctx.save();
                  ctx.rotate((i / arms) * Math.PI * 2);
                  ctx.strokeStyle = sig.glow;
                  ctx.lineWidth = sig.kind === 'sun_flare' ? 5 : 3.2;
                  ctx.beginPath();
                  ctx.moveTo(0, 0);
                  ctx.lineTo(rad, 0);
                  ctx.stroke();

                  ctx.strokeStyle = sig.core;
                  ctx.lineWidth = 1.6;
                  ctx.beginPath();
                  ctx.moveTo(0, 0);
                  ctx.lineTo(rad * 0.9, 0);
                  ctx.stroke();

                  if (sig.kind === 'snowflake_star') {
                    ctx.beginPath();
                    ctx.moveTo(rad * 0.55, 0);
                    ctx.lineTo(rad * 0.72, rad * 0.16);
                    ctx.moveTo(rad * 0.55, 0);
                    ctx.lineTo(rad * 0.72, -rad * 0.16);
                    ctx.stroke();
                  }
                  ctx.restore();
                }
              } else if (sig.kind === 'prism_hex') {
                const rad = sig.size * (0.4 + prog * 0.68);
                ctx.translate(sig.x, sig.y);
                ctx.rotate(prog * sig.spin);
                ctx.strokeStyle = sig.mid;
                ctx.lineWidth = 3;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                  const a = (i / 6) * Math.PI * 2;
                  const px = Math.cos(a) * rad;
                  const py = Math.sin(a) * rad;
                  if (i === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
                ctx.strokeStyle = sig.core;
                ctx.lineWidth = 1.3;
                ctx.stroke();
              } else if (sig.kind === 'eclipse_halo') {
                const rad = sig.size * (0.55 + prog * 0.45);
                ctx.translate(sig.x, sig.y);
                ctx.rotate(prog * sig.spin);
                ctx.strokeStyle = sig.glow;
                ctx.lineWidth = 4.5;
                ctx.beginPath();
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = sig.core;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(0, 0, rad * 0.92, -0.8, 1.8);
                ctx.stroke();
              } else if (sig.kind === 'cursed_rune') {
                const rad = sig.size * (0.65 + prog * 0.35);
                ctx.translate(sig.x, sig.y);
                ctx.scale(1, 0.44);
                ctx.rotate(prog * sig.spin);
                ctx.strokeStyle = sig.mid;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = sig.core;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                for (let i = 0; i < 4; i++) {
                  const a = (i / 4) * Math.PI * 2;
                  ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                  ctx.lineTo(Math.cos(a + Math.PI) * rad, Math.sin(a + Math.PI) * rad);
                }
                ctx.stroke();
              } else if (sig.kind === 'jaw_bite') {
                const clamp = Math.sin(Math.min(1, prog * 1.8) * Math.PI * 0.5);
                const gap = sig.size * (0.48 - clamp * 0.38);
                const w = sig.size * 0.65;
                ctx.strokeStyle = sig.glow;
                ctx.lineWidth = 4;
                [-1, 1].forEach((dir) => {
                  const jy = sig.y + dir * gap;
                  ctx.beginPath();
                  ctx.moveTo(sig.x - w * 0.55, jy);
                  ctx.lineTo(sig.x - w * 0.25, jy - dir * 14);
                  ctx.lineTo(sig.x, jy);
                  ctx.lineTo(sig.x + w * 0.25, jy - dir * 14);
                  ctx.lineTo(sig.x + w * 0.55, jy);
                  ctx.stroke();
                });
              } else if (sig.kind === 'fissure_crack') {
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = sig.glow;
                ctx.lineWidth = sig.width * 2.2;
                ctx.beginPath();
                sig.points.forEach((p, idx) =>
                  idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
                );
                ctx.stroke();
                ctx.strokeStyle = sig.core;
                ctx.lineWidth = sig.width * 0.7;
                ctx.stroke();
              } else if (sig.kind === 'sonic_waves') {
                const angle = Math.atan2(sig.ty - sig.sy, sig.tx - sig.sx);
                [0, 0.22, 0.44].forEach((lag) => {
                  const t = Math.max(0, Math.min(1, (prog - lag) / (1 - lag)));
                  if (t <= 0) return;
                  const wx = sig.sx + (sig.tx - sig.sx) * t;
                  const wy = sig.sy + (sig.ty - sig.sy) * t;
                  ctx.save();
                  ctx.translate(wx, wy);
                  ctx.rotate(angle);
                  ctx.globalAlpha = fade * (1 - t * 0.3);
                  ctx.strokeStyle = sig.glow;
                  ctx.lineWidth = 4;
                  ctx.beginPath();
                  ctx.arc(0, 0, sig.size * (0.35 + t * 0.65), -0.95, 0.95);
                  ctx.stroke();
                  ctx.strokeStyle = sig.core;
                  ctx.lineWidth = 1.6;
                  ctx.stroke();
                  ctx.restore();
                });
              } else if (sig.kind === 'tentacle_whips') {
                const dx = sig.tx - sig.sx;
                const dy = sig.ty - sig.sy;
                [-1, 1].forEach((side) => {
                  ctx.strokeStyle = sig.glow;
                  ctx.lineWidth = 5;
                  ctx.beginPath();
                  for (let i = 0; i <= 14; i++) {
                    const t = i / 14;
                    const whip =
                      Math.sin(t * Math.PI * 2.5 + prog * 10 * side) *
                      (1 - t * 0.35) *
                      20 *
                      side;
                    const px = sig.sx + dx * t;
                    const py = sig.sy + dy * t + whip;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                  }
                  ctx.stroke();
                  ctx.strokeStyle = sig.core;
                  ctx.lineWidth = 1.8;
                  ctx.stroke();
                });
              } else if (sig.kind === 'bastion_hex') {
                const t = Math.min(1, prog * 1.4);
                const bx = sig.sx + (sig.tx - sig.sx) * t;
                const by = sig.sy + (sig.ty - sig.sy) * t;
                const ang = Math.atan2(sig.ty - sig.sy, sig.tx - sig.sx);
                ctx.translate(bx, by);
                ctx.rotate(ang);
                ctx.scale(0.45, 1.1);
                ctx.strokeStyle = sig.glow;
                ctx.lineWidth = 4;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                  const a = (i / 6) * Math.PI * 2;
                  const rx = Math.cos(a) * sig.size * 0.55;
                  const ry = Math.sin(a) * sig.size * 0.55;
                  if (i === 0) ctx.moveTo(rx, ry);
                  else ctx.lineTo(rx, ry);
                }
                ctx.closePath();
                ctx.stroke();
                ctx.strokeStyle = sig.core;
                ctx.lineWidth = 1.6;
                ctx.stroke();
              }

              ctx.restore();
            }
            signaturesRef.current = aliveSigs;

            // 6. Impact Core Blooms
            const aliveBlooms: FlashBloom[] = [];
            for (const fl of bloomsRef.current) {
              fl.life += dt;
              if (fl.life >= fl.maxLife) continue;
              aliveBlooms.push(fl);
              const prog = fl.life / fl.maxLife;
              const fade = 1 - prog;
              const r = fl.radius * (0.55 + prog * 0.65);

              ctx.save();
              ctx.globalAlpha = fade * 0.92;
              const g = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, r);
              g.addColorStop(0, fl.core);
              g.addColorStop(0.35, fl.mid);
              g.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(fl.x, fl.y, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            bloomsRef.current = aliveBlooms;

            // 7. Shockwave Rings
            const aliveRings: ShockRing[] = [];
            for (const ring of ringsRef.current) {
              ring.life += dt;
              if (ring.life >= ring.maxLife) continue;
              aliveRings.push(ring);
              const prog = ring.life / ring.maxLife;
              const ease = 1 - Math.pow(1 - prog, 3);
              const r = ring.r + (ring.maxR - ring.r) * ease;

              ctx.save();
              ctx.translate(ring.x, ring.y);
              if (ring.rotation) ctx.rotate(ring.rotation);
              ctx.scale(1, ring.squishY);
              ctx.globalAlpha = (1 - prog) * 0.85;
              ctx.strokeStyle = ring.color;
              ctx.lineWidth = ring.lineWidth * (1 - prog * 0.65);
              ctx.beginPath();
              ctx.arc(0, 0, r, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            ringsRef.current = aliveRings;

            // 8. Sparks, Shards & Motes
            for (const p of particlesRef.current) {
              if (p.shape === 'smoke') continue;
              const prog = p.life / p.maxLife;
              const fade = (1 - prog) * p.alpha;

              ctx.save();
              ctx.globalAlpha = fade;
              if (p.shape === 'spark') {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.size;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(p.px, p.py);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
              } else if (p.shape === 'shard') {
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle || 0);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.moveTo(p.size * 1.4, 0);
                ctx.lineTo(-p.size * 0.7, p.size * 0.55);
                ctx.lineTo(-p.size * 0.7, -p.size * 0.55);
                ctx.closePath();
                ctx.fill();
              } else {
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * (1 - prog * 0.4), 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }

            ctx.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    />
  );
});
