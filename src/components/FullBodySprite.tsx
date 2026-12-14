import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  FacingDirection,
  getSpriteNaturalFacing,
} from '../data/spriteOrientation';
import {
  AttackAnimStyle,
  DamageStage,
  ElementType,
  MutationTraits,
  RarityType,
  SpriteCropRect,
} from '../types/game';
import {
  CharacterRigProfile,
  getCharacterRigProfile,
  getDeathMaterialKind,
  renderCombatSpriteLayers,
  renderCompositedSprite,
} from '../utils/spriteCompositor';
import { openSpriteZoom, SpriteZoomSkill, SpriteZoomStats } from './SpriteZoomModal';

interface FullBodySpriteProps {
  src: string;
  spriteCrop?: SpriteCropRect;
  templateKey?: string;
  chimeraFormId?: string;
  nameFa: string;
  element: ElementType;
  mutationTraits?: MutationTraits;
  attackStyle?: AttackAnimStyle;
  attackPhase?: 'idle' | 'windup' | 'strike';
  activeActionKind?: 'attack' | 'heal' | 'shield' | 'buff';
  facing?: FacingDirection;
  attackDirection?: FacingDirection;
  flipX?: boolean;
  isHitFlash?: boolean;
  damageStage?: DamageStage;
  articulate?: boolean;
  strikeOffset?: { x: number; y: number };
  zoomable?: boolean;
  zoomOnClick?: boolean;
  zoomSubtitleFa?: string;
  zoomRarity?: RarityType;
  zoomStats?: SpriteZoomStats;
  zoomSkill?: SpriteZoomSkill;
  silhouette?: boolean;
  className?: string;
}

interface ArchetypeChoreography {
  windupBody: (d: number) => string;
  strikeBody: (d: number) => string;
  origin?: string;
  windupOpacity?: number;
  strikeOpacity?: number;
}

const ARCHETYPE_CHOREOGRAPHY: Record<
  CharacterRigProfile['archetype'],
  ArchetypeChoreography
> = {
  dash_cleave: {
    origin: '50% 93%',
    windupBody: (d) =>
      `translate3d(${-d * 11}px, 3px, 0) rotate(${-d * 11}deg) scale(1.01, 0.96)`,
    strikeBody: (d) =>
      `translate3d(${d * 21}px, -6px, 0) rotate(${d * 13}deg) scale(1.06)`,
  },
  heavy_slam: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 7}px, -8px, 0) rotate(${-d * 9}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 16}px, 4px, 0) rotate(${d * 13}deg) scale(1.06, 0.95)`,
  },
  royal_cleave: {
    origin: '50% 93%',
    windupBody: (d) =>
      `translate3d(${-d * 9}px, -7px, 0) rotate(${-d * 11}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 20}px, -2px, 0) rotate(${d * 13}deg) scale(1.06)`,
  },
  shadow_blink: {
    origin: '50% 90%',
    windupBody: (d) =>
      `translate3d(${-d * 13}px, -3px, 0) rotate(${-d * 10}deg) scale(0.96)`,
    strikeBody: (d) =>
      `translate3d(${d * 23}px, -4px, 0) rotate(${d * 14}deg) scale(1.06)`,
  },
  wing_breath: {
    origin: '50% 62%',
    windupBody: (d) =>
      `translate3d(${-d * 9}px, -8px, 0) rotate(${-d * 11}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 17}px, -4px, 0) rotate(${d * 9}deg) scale(1.06)`,
  },
  trident_cast: {
    origin: '50% 90%',
    windupBody: (d) =>
      `translate3d(${-d * 11}px, -4px, 0) rotate(${-d * 10}deg) scale(1.03)`,
    strikeBody: (d) =>
      `translate3d(${d * 17}px, -5px, 0) rotate(${d * 10}deg) scale(1.05)`,
  },
  wing_frost: {
    origin: '50% 58%',
    windupBody: (d) =>
      `translate3d(${-d * 7}px, -9px, 0) rotate(${-d * 10}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 16}px, -6px, 0) rotate(${d * 9}deg) scale(1.06)`,
  },
  juggernaut_charge: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 16}px, 3px, 0) rotate(${d * 10}deg) scale(1.02, 0.96)`,
    strikeBody: (d) =>
      `translate3d(${d * 23}px, 2px, 0) rotate(${-d * 6}deg) scale(1.06)`,
  },
  stinger_whip: {
    origin: '50% 92%',
    windupBody: (d) =>
      `translate3d(${-d * 12}px, -2px, 0) rotate(${-d * 14}deg) scale(1.02)`,
    strikeBody: (d) =>
      `translate3d(${d * 20}px, 1px, 0) rotate(${d * 16}deg) scale(1.06)`,
  },
  necromancer_cast: {
    origin: '50% 88%',
    windupBody: (d) =>
      `translate3d(${-d * 8}px, -7px, 0) rotate(${-d * 9}deg) scale(1.04)`,
    strikeBody: (d) =>
      `translate3d(${d * 15}px, -4px, 0) rotate(${d * 10}deg) scale(1.05)`,
  },
  boss_dominion: {
    origin: '50% 92%',
    windupBody: (d) =>
      `translate3d(${-d * 10}px, -7px, 0) rotate(${-d * 10}deg) scale(1.06)`,
    strikeBody: (d) =>
      `translate3d(${d * 19}px, -2px, 0) rotate(${d * 11}deg) scale(1.06)`,
  },
  imp_hop: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 8}px, 4px, 0) rotate(${-d * 9}deg) scaleX(1.06) scaleY(0.9)`,
    strikeBody: (d) =>
      `translate3d(${d * 18}px, -9px, 0) rotate(${d * 15}deg) scale(1.06)`,
  },
  lightning_pounce: {
    origin: '50% 93%',
    windupBody: (d) =>
      `translate3d(${-d * 14}px, 3px, 0) rotate(${-d * 9}deg) scale(1.03, 0.94)`,
    strikeBody: (d) =>
      `translate3d(${d * 24}px, -6px, 0) rotate(${d * 12}deg) scale(1.07, 0.96)`,
  },
  shield_bash: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 8}px, 2px, 0) rotate(${-d * 8}deg) scale(1.03)`,
    strikeBody: (d) =>
      `translate3d(${d * 19}px, 0px, 0) rotate(${d * 8}deg) scale(1.06)`,
  },
  swamp_cast: {
    origin: '50% 92%',
    windupBody: (d) =>
      `translate3d(${-d * 10}px, 2px, 0) rotate(${-d * 12}deg) scale(1.03)`,
    strikeBody: (d) =>
      `translate3d(${d * 17}px, -5px, 0) rotate(${d * 13}deg) scale(1.06)`,
  },
  sonic_flap: {
    origin: '50% 56%',
    windupBody: (d) =>
      `translate3d(${-d * 8}px, -11px, 0) rotate(${-d * 16}deg) scale(1.06)`,
    strikeBody: (d) =>
      `translate3d(${d * 21}px, 2px, 0) rotate(${d * 18}deg) scale(1.08)`,
  },
  hound_bite: {
    origin: '50% 93%',
    windupBody: (d) =>
      `translate3d(${-d * 12}px, -4px, 0) rotate(${-d * 11}deg) scale(1.05, 0.96)`,
    strikeBody: (d) =>
      `translate3d(${d * 23}px, -2px, 0) rotate(${d * 13}deg) scale(1.07)`,
  },
  valkyrie_lunge: {
    origin: '50% 66%',
    windupBody: (d) =>
      `translate3d(${-d * 11}px, -7px, 0) rotate(${-d * 9}deg) scale(1.04)`,
    strikeBody: (d) =>
      `translate3d(${d * 21}px, -5px, 0) rotate(${d * 12}deg) scale(1.06)`,
  },
  shell_ram: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 10}px, -5px, 0) rotate(${-d * 16}deg) scale(1.04, 0.95)`,
    strikeBody: (d) =>
      `translate3d(${d * 21}px, 2px, 0) rotate(${d * 15}deg) scale(1.07, 0.96)`,
  },
  tentacle_surge: {
    origin: '50% 88%',
    windupBody: (d) =>
      `translate3d(${-d * 5}px, -7px, 0) rotate(${-d * 7}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 18}px, -3px, 0) rotate(${d * 11}deg) scale(1.06)`,
  },
  panther_rake: {
    origin: '50% 93%',
    windupBody: (d) =>
      `translate3d(${-d * 13}px, 3px, 0) rotate(${-d * 9}deg) scale(1.03, 0.95)`,
    strikeBody: (d) =>
      `translate3d(${d * 23}px, -6px, 0) rotate(${d * 13}deg) scale(1.06)`,
  },
  cyclops_crush: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 11}px, -7px, 0) rotate(${-d * 12}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 18}px, 2px, 0) rotate(${d * 10}deg) scale(1.06)`,
  },
  sky_talon_dive: {
    origin: '50% 60%',
    windupBody: (d) =>
      `translate3d(${-d * 9}px, -9px, 0) rotate(${-d * 12}deg) scale(1.05)`,
    strikeBody: (d) =>
      `translate3d(${d * 21}px, 4px, 0) rotate(${d * 14}deg) scale(1.06)`,
  },
  treant_root_slam: {
    origin: '50% 94%',
    windupBody: (d) =>
      `translate3d(${-d * 6}px, -3px, 0) rotate(${-d * 9}deg) scale(1.03)`,
    strikeBody: (d) =>
      `translate3d(${d * 14}px, -5px, 0) rotate(${d * 9}deg) scale(1.06)`,
  },
};

function isRangedFallbackStyle(style: AttackAnimStyle): boolean {
  return (
    style === 'wing_breath' ||
    style === 'staff_cast' ||
    style === 'frost_nova'
  );
}

export function FullBodySprite({
  src,
  spriteCrop,
  templateKey,
  chimeraFormId,
  nameFa,
  element,
  mutationTraits,
  attackStyle = 'axe_cleave',
  attackPhase = 'idle',
  facing,
  attackDirection,
  flipX = false,
  isHitFlash = false,
  damageStage = 0,
  articulate = false,
  strikeOffset,
  zoomable,
  zoomOnClick = false,
  zoomSubtitleFa,
  zoomRarity,
  zoomStats,
  zoomSkill,
  silhouette = false,
  className = 'w-28 h-28',
}: FullBodySpriteProps) {
  const [bodyUrl, setBodyUrl] = useState<string | null>(null);
  const [windupUrl, setWindupUrl] = useState<string | null>(null);
  const [windupScale, setWindupScale] = useState<number>(1.06);
  const [isDynamicBattleArt, setIsDynamicBattleArt] = useState<boolean>(false);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({
    time: 0,
    x: 0,
    y: 0,
  });

  const effectiveChimeraId = chimeraFormId ?? mutationTraits?.chimeraFormId;
  const traitKey = mutationTraits
    ? `${effectiveChimeraId || ''}|${mutationTraits.wings || ''}|${mutationTraits.material || ''}|${mutationTraits.horns || ''}|${mutationTraits.infusedGeneKeys.join(',')}`
    : effectiveChimeraId || '';

  useEffect(() => {
    let cancelled = false;
    const effectiveTraits =
      mutationTraits ||
      (effectiveChimeraId
        ? { chimeraFormId: effectiveChimeraId, infusedGeneKeys: [] }
        : undefined);

    if (articulate) {
      renderCombatSpriteLayers(
        { src, crop: spriteCrop },
        templateKey,
        effectiveTraits,
        damageStage
      ).then((layers) => {
        if (!cancelled && layers?.bodyUrl) {
          setBodyUrl(layers.bodyUrl);
          setWindupUrl(layers.windupUrl || null);
          setWindupScale(layers.windupScale ?? 1.06);
          setIsDynamicBattleArt(Boolean(layers.isDynamicBattleArt));
        }
      });
    } else {
      setWindupUrl(null);
      setIsDynamicBattleArt(false);
      renderCompositedSprite(
        { src, crop: spriteCrop },
        templateKey,
        effectiveTraits,
        damageStage
      ).then((url) => {
        if (!cancelled && url) {
          setBodyUrl(url);
        }
      });
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    src,
    spriteCrop?.x,
    spriteCrop?.y,
    spriteCrop?.w,
    spriteCrop?.h,
    templateKey,
    traitKey,
    damageStage,
    articulate,
  ]);

  const isCorpse = damageStage === 4;

  const naturalFacing = getSpriteNaturalFacing(
    templateKey,
    effectiveChimeraId
  );
  const shouldFlipX = facing ? naturalFacing !== facing : Boolean(flipX);

  const resolvedAttackDir: FacingDirection =
    attackDirection || facing || (flipX ? 'right' : 'left');
  const attackDir = resolvedAttackDir === 'right' ? 1 : -1;

  const rigProfile = getCharacterRigProfile(templateKey, effectiveChimeraId);
  const choreo = rigProfile ? ARCHETYPE_CHOREOGRAPHY[rigProfile.archetype] : null;
  const transitionMs = rigProfile?.transitionMs ?? 135;

  const isRanged = rigProfile
    ? rigProfile.ranged
    : isRangedFallbackStyle(attackStyle);

  const deathMaterial = getDeathMaterialKind(
    templateKey,
    mutationTraits ||
      (effectiveChimeraId
        ? { chimeraFormId: effectiveChimeraId, infusedGeneKeys: [] }
        : undefined)
  );
  const corpseAnimClass =
    deathMaterial === 'stone' || deathMaterial === 'crystal'
      ? 'animate-stone-crumble'
      : deathMaterial === 'spectral'
      ? 'animate-spectral-collapse'
      : deathMaterial === 'flame'
      ? 'animate-flame-collapse'
      : 'animate-flesh-collapse';

  // Strictly in-place strike step from unit's own formation position (never overlaps vertical neighbors' stat bars)
  const resolvedStrikeX =
    strikeOffset && strikeOffset.x !== 0
      ? Math.max(-18, Math.min(18, strikeOffset.x))
      : attackDir * (isRanged ? 13 : 16);
  const resolvedStrikeY =
    strikeOffset && strikeOffset.y !== 0
      ? Math.max(-4, Math.min(4, strikeOffset.y))
      : 0;

  let attackTransform = 'translate3d(0, 0, 0)';
  let poseOpacity = 1;

  if (!isCorpse) {
    if (isHitFlash && attackPhase === 'idle') {
      attackTransform = `translate3d(${-attackDir * 8}px, -1px, 0) rotate(${-attackDir * 5}deg)`;
    } else if (attackPhase === 'windup') {
      if (choreo) {
        attackTransform = choreo.windupBody(attackDir);
        if (choreo.windupOpacity !== undefined) poseOpacity = choreo.windupOpacity;
      } else if (isRangedFallbackStyle(attackStyle)) {
        attackTransform = `translate3d(${-attackDir * 5}px, -5px, 0) rotate(${-6 * attackDir}deg) scale(1.02)`;
      } else {
        attackTransform = `translate3d(${-attackDir * 8}px, 1px, 0) rotate(${-7 * attackDir}deg)`;
      }
    } else if (attackPhase === 'strike') {
      if (choreo) {
        attackTransform = choreo.strikeBody(attackDir);
        if (choreo.strikeOpacity !== undefined) poseOpacity = choreo.strikeOpacity;
      } else if (isRangedFallbackStyle(attackStyle)) {
        attackTransform = `translate3d(${attackDir * 14}px, -3px, 0) rotate(${attackDir * 7}deg) scale(1.02)`;
      } else {
        attackTransform = `translate3d(${resolvedStrikeX}px, ${resolvedStrikeY}px, 0) rotate(${attackDir * 9}deg) scale(1.03)`;
      }
    }
  }

  const transitionTiming = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const transitionDuration = `${transitionMs}ms`;

  // Avoid rasterizing the sprite with permanent drop-shadow filters during animation,
  // which causes Blink/Chromium layer downsampling blur during combat!
  const spriteFilter = silhouette
    ? 'brightness(0.05) contrast(1.35) saturate(0)'
    : isHitFlash
    ? 'brightness(1.85) contrast(1.06) saturate(0.45)'
    : undefined;

  const idleKindClass =
    rigProfile?.idleKind === 'hover'
      ? 'animate-idle-hover'
      : rigProfile?.idleKind === 'prowl'
      ? 'animate-idle-prowl'
      : rigProfile?.idleKind === 'heavy'
      ? 'animate-idle-heavy'
      : rigProfile?.idleKind === 'channel'
      ? 'animate-idle-channel'
      : 'animate-idle-warrior';

  const idleMotionClass = isCorpse
    ? ''
    : attackPhase !== 'idle' || isHitFlash
    ? ''
    : damageStage === 3
    ? 'animate-critical-strain'
    : damageStage === 2
    ? 'animate-wounded-heavy'
    : damageStage === 1
    ? 'animate-wounded-mild'
    : articulate
    ? idleKindClass
    : 'animate-breathe';

  const showWindupPose = Boolean(
    articulate &&
      !isCorpse &&
      !silhouette &&
      windupUrl &&
      (attackPhase === 'windup' || (isDynamicBattleArt && attackPhase === 'strike'))
  );
  const displayUrl = showWindupPose ? windupUrl : bodyUrl;

  const layer1Style: CSSProperties = {
    transformOrigin: choreo?.origin || '50% 93%',
    transform: attackTransform,
    opacity: poseOpacity,
    transitionProperty: 'transform, opacity',
    transitionDuration,
    transitionTimingFunction: transitionTiming,
  };

  const isZoomEnabled = !silhouette && (zoomable ?? !articulate) && !isCorpse;

  const triggerZoom = () => {
    if (!isZoomEnabled) return;
    openSpriteZoom({
      src,
      spriteCrop,
      templateKey,
      chimeraFormId: effectiveChimeraId,
      nameFa,
      subtitleFa: zoomSubtitleFa,
      element,
      rarity: zoomRarity,
      mutationTraits,
      facing: facing || (flipX ? 'right' : 'right'),
      stats: zoomStats,
      skill: zoomSkill,
    });
  };

  const handleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isZoomEnabled || !zoomOnClick) return;
    e.stopPropagation();
    triggerZoom();
  };

  const handleDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isZoomEnabled || zoomOnClick) return;
    e.stopPropagation();
    triggerZoom();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isZoomEnabled || zoomOnClick || e.pointerType === 'mouse') return;
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isZoomEnabled || zoomOnClick || e.pointerType === 'mouse') return;
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14) {
      return;
    }
    const now = Date.now();
    const prev = lastTapRef.current;
    if (
      now - prev.time < 340 &&
      Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 30
    ) {
      lastTapRef.current = { time: 0, x: 0, y: 0 };
      e.stopPropagation();
      triggerZoom();
    } else {
      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
    }
  };

  return (
    <div
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`relative shrink-0 select-none flex items-end justify-center ${
        isZoomEnabled ? 'cursor-zoom-in' : ''
      } ${className}`}
    >
      {/* Combat Ground Contact Shadow only during live battle or fallen corpse */}
      {(articulate || isCorpse) && (
        <div
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full pointer-events-none ${
            isCorpse ? 'w-[92%] h-4' : 'w-[78%] h-3.5'
          }`}
          style={{
            background: isCorpse
              ? 'radial-gradient(ellipse at center, rgba(15,4,6,0.92) 0%, rgba(0,0,0,0) 76%)'
              : 'radial-gradient(ellipse at center, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 72%)',
          }}
        />
      )}

      {/* === LAYER 1: IN-PLACE MARTIAL POISE / LUNGE MOTION WRAPPER === */}
      <div
        className="relative w-full h-full flex items-end justify-center pb-0.5"
        style={layer1Style}
      >
        {/* === LAYER 2: EXPRESSIVE PROPORTIONAL IDLE / WOUNDED STRAIN WRAPPER === */}
        <div
          className={`relative w-full h-full flex items-end justify-center ${idleMotionClass}`}
        >
          {/* === LAYER 3: PERMANENT HORIZONTAL FACING MIRROR & CRISP SPRITE === */}
          <div
            className="relative w-full h-full flex items-end justify-center"
            style={{
              transform: shouldFlipX ? 'scaleX(-1)' : undefined,
              filter: spriteFilter,
            }}
          >
            {displayUrl ? (
              <img
                src={displayUrl}
                alt={nameFa}
                referrerPolicy="no-referrer"
                className={`relative z-10 w-full h-full object-contain object-bottom pointer-events-none ${
                  isCorpse ? corpseAnimClass : showWindupPose ? 'origin-bottom' : ''
                }`}
                style={
                  showWindupPose && windupScale !== 1
                    ? { transform: `scale(${windupScale})` }
                    : undefined
                }
              />
            ) : (
              <div className="w-[70%] h-[78%]" aria-hidden="true" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
