import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  Check,
  CloudFog,
  Coins,
  Crosshair,
  Crown,
  Dna,
  FastForward,
  Gem,
  Lock,
  Pause,
  Pickaxe,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  AUTO_SKILL_UNLOCK_COST,
  BATTLE_VERTICAL_MAP_URL,
  BOSS_KEY_BY_STAGE,
  CAMPAIGN_STAGES,
  CHARACTER_MAP,
  ELEMENT_META,
  ElementSynergyBonus,
  MIN_SKILL_UNLOCK_LEVEL,
  STATUS_META,
  computeElementSynergies,
  computeHeroPowerWithSynergy,
  getArenaThemeForStage,
  getClanBonuses,
  getEffectiveHeroStats,
  getEffectiveStageRewards,
  getUnlockedClanSlots,
  getUnlockedSlotIndices,
} from '../data/characters24';
import { resolveChimeraById } from '../data/chimeraCatalog';
import { SHOP_SKILL_MAP, resolveHeroSecondarySkill } from '../data/skillsCatalog';
import { createFusedUniqueSkill } from '../utils/fusionEngine';
import {
  ActiveStatus,
  CampaignStage,
  Combatant,
  DamageStage,
  ElementType,
  FloatingText,
  GameLanguage,
  GameSaveState,
  HeroUnit,
  Skill,
} from '../types/game';
import { getCharName, getElementName, getStageInfo, getStatusLabel, tr } from '../utils/i18n';
import { toLocalClientPoint } from '../utils/portraitViewport';
import { hasHeroVoice } from '../data/heroVoiceLines';
import { speakHeroVoice } from '../utils/heroVoice';
import { soundFx } from '../utils/soundFx';
import {
  DeathMaterialKind,
  getDeathMaterialKind,
  prewarmCombatSpriteStages,
} from '../utils/spriteCompositor';
import { BattleVfxCanvas, BattleVfxHandle } from './BattleVfxCanvas';
import { CampaignFogOverlay, FogMapPoint } from './CampaignFogOverlay';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { AmbientBackdrop } from './AmbientBackdrop';
import { SkillEmblem } from './SkillEmblem';

interface CombatArenaProps {
  save: GameSaveState;
  lang: GameLanguage;
  onBattleVictory: (
    stage: CampaignStage,
    droppedGenes: Record<string, number>
  ) => void;
  onNavigateView: (view: 'barracks' | 'lab' | 'heroes') => void;
  onBattleActiveChange?: (active: boolean) => void;
  onOpenBossGuide?: () => void;
  onRecruitBoss?: (bossKey: string) => boolean;
  onOpenMine?: () => void;
  onUnlockAutoSkill?: () => boolean;
}

type BattlePhase = 'STAGE_SELECT' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export function getElementMultiplier(attacker: ElementType, defender: ElementType): number {
  const meta = ELEMENT_META[attacker];
  if (attacker === 'void' && defender === 'void') return 1.2;
  if (meta.strongAgainst === defender) return 1.3;
  if (meta.weakAgainst === defender) return 0.8;
  return 1.0;
}

const CAMPAIGN_MAP_HEIGHT_PX = 6400;

function getCampaignStageMapCoords(
  order: number,
  total: number
): { xPct: number; yPct: number } {
  const span = Math.max(1, total - 1);
  const progress = (order - 1) / span;
  const yPct = Number((96.4 - progress * 92.8).toFixed(2));
  const xPct = Number((50 + Math.sin((order - 1) * 0.62) * 18.5).toFixed(2));
  return { xPct, yPct };
}

export function getStageEnemyLevel(
  stageOrder: number,
  waveIndex: number,
  waveCount: number,
  isBoss = false,
  isChimera = false
): number {
  const base = Math.round((stageOrder - 1) * 0.95 + 1);
  const waveBoost = waveCount > 1 && waveIndex === waveCount - 1 ? 1 : 0;
  const tierBoost = isBoss ? 4 : isChimera ? 2 : 0;
  return Math.min(100, Math.max(1, base + waveBoost + tierBoost));
}

function buildTrimmedTrailSegment(
  p1: { xPct: number; yPct: number },
  p2: { xPct: number; yPct: number },
  isBoss1: boolean,
  isBoss2: boolean,
  mapWidthPx: number,
  isUnlockedBridge: boolean
): { pathD: string; midX: number; midY: number; angleDeg: number } | null {
  const safeWidth = Math.max(280, mapWidthPx);
  const x1 = (p1.xPct / 100) * safeWidth;
  const y1 = (p1.yPct / 100) * CAMPAIGN_MAP_HEIGHT_PX;
  const x2 = (p2.xPct / 100) * safeWidth;
  const y2 = (p2.yPct / 100) * CAMPAIGN_MAP_HEIGHT_PX;

  // Center-centered emblem radii matching the visual outer rim sockets
  const r1 = isBoss1 ? (isUnlockedBridge ? 24 : 21) : isUnlockedBridge ? 18 : 15;
  const r2 = isBoss2 ? (isUnlockedBridge ? 24 : 21) : isUnlockedBridge ? 18 : 15;

  // Map progresses bottom (Stage 1) -> top (Stage 100), so y2 < y1
  const sx = x1;
  const sy = y1 - r1;
  const ex = x2;
  const ey = y2 + r2;

  const spanY = Math.max(8, sy - ey);
  const ctrlOffset = spanY * 0.48;
  const c1x = sx;
  const c1y = sy - ctrlOffset;
  const c2x = ex;
  const c2y = ey + ctrlOffset;

  // Cubic midpoint t=0.5 & tangent
  const midX = 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex;
  const midY = 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ey;
  const tanX = 0.75 * (c2x - c1x) + 0.25 * (ex - sx);
  const tanY = 0.75 * (c2y - c1y) + 0.25 * (ey - sy);
  const angleDeg = (Math.atan2(tanY, tanX) * 180) / Math.PI;

  return {
    pathD: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    midX: Number(midX.toFixed(1)),
    midY: Number(midY.toFixed(1)),
    angleDeg: Number(angleDeg.toFixed(1)),
  };
}

export function buildPlayerCombatants(save: GameSaveState): Combatant[] {
  const unlockedSet = new Set(getUnlockedSlotIndices(save.clan));
  const clanBonuses = getClanBonuses(save.clan.level);
  const heroMap = new Map(save.roster.map((h) => [h.id, h]));
  const remainingCopies: Record<string, number> = {};
  for (const id of save.purchasedSkillIds || []) {
    if (SHOP_SKILL_MAP[id]) {
      remainingCopies[id] = (remainingCopies[id] || 0) + 1;
    }
  }

  const activeSlots = save.squad.filter(
    (slot) => unlockedSet.has(slot.slotIndex) && slot.heroId && heroMap.has(slot.heroId)
  );
  const activeHeroes = activeSlots.map((slot) => heroMap.get(slot.heroId!)!);
  const elementSynergies = computeElementSynergies(activeHeroes);

  return activeSlots.map((slot, idx) => {
      const hero = heroMap.get(slot.heroId!)!;
      const eff = getEffectiveHeroStats(hero);
      const ov = save.characterOverrides[hero.templateKey];
      const posAtkBonus =
        slot.position === 'back' ? 1 + clanBonuses.backAtkPct / 100 : 1.0;
      const posDefBonus =
        slot.position === 'front' ? 1 + clanBonuses.frontDefPct / 100 : 1.0;
      const teamAtkMult = 1 + clanBonuses.teamAtkPct / 100;
      const teamHpMult = 1 + clanBonuses.teamHpPct / 100;
      const synPct = elementSynergies[hero.element]?.totalBonusPct ?? 0;
      const synMult = 1 + synPct / 100;
      const baseAtk = ov?.atk ?? eff.atk;
      const baseHp = Math.round((ov?.hp ?? eff.hp) * teamHpMult * synMult);
      const interval = ov?.attackIntervalSec ?? eff.attackIntervalSec;

      const unlocked = (hero.upgradeCount || 1) >= MIN_SKILL_UNLOCK_LEVEL;
      const resolvedSec = resolveHeroSecondarySkill(hero, save.purchasedSkillIds || []);
      let secondarySkill: Skill | undefined;
      if (resolvedSec && (remainingCopies[resolvedSec.def.id] || 0) > 0) {
        remainingCopies[resolvedSec.def.id] -= 1;
        secondarySkill = resolvedSec.skill;
      }

      const startMp = unlocked
        ? Math.min(eff.mp, Math.round(eff.mp * 0.45) + clanBonuses.startMana)
        : 0;

      return {
        uid: `p-${hero.id}-${idx}`,
        sourceId: hero.id,
        templateKey: hero.templateKey,
        side: 'player',
        nameFa: ov?.nameFa || hero.nameFa,
        element: hero.element,
        secondaryElement: hero.secondaryElement,
        role: hero.role,
        rarity: hero.rarity,
        attackStyle: hero.attackStyle,
        fullBodyUrl: hero.fullBodyUrl,
        spriteCrop: hero.spriteCrop,
        mutationTraits: hero.mutationTraits,
        position: slot.position,
        hp: baseHp,
        maxHp: baseHp,
        mp: startMp,
        maxMp: eff.mp,
        shield: 0,
        atk: Math.round(baseAtk * posAtkBonus * teamAtkMult * synMult),
        def: Math.round(eff.def * posDefBonus * synMult),
        crit: Math.min(80, eff.crit + clanBonuses.critPct),
        attackIntervalSec: interval,
        attackTimerSec: interval * (0.2 + idx * 0.08),
        skillCooldownSec: 1.5,
        skillUnlocked: unlocked,
        uniqueSkill: hero.uniqueSkill,
        secondarySkill,
        secondarySkillCooldownSec: secondarySkill ? 1.8 : undefined,
        statuses: [],
        alive: true,
        geneDropChance: 0,
        level: hero.upgradeCount || 1,
      };
    });
}

function buildEnemyWaveCombatants(
  stage: CampaignStage,
  waveIndex: number,
  save: GameSaveState
): Combatant[] {
  const spawns = stage.waves[waveIndex] || [];
  const enemySkillUnlocked = stage.order >= MIN_SKILL_UNLOCK_LEVEL;

  return spawns.map((spawn, idx) => {
    const tpl = CHARACTER_MAP[spawn.templateKey] || CHARACTER_MAP.pyro_imp;
    const chimera = spawn.chimeraFormId
      ? resolveChimeraById(spawn.chimeraFormId)
      : undefined;
    const ov = save.characterOverrides[tpl.key];
    const hp = Math.round((ov?.hp ?? tpl.baseStats.hp) * spawn.scaleMult);
    const atk = Math.round((ov?.atk ?? tpl.baseStats.atk) * spawn.scaleMult);
    const interval = ov?.attackIntervalSec ?? tpl.attackIntervalSec;
    const dropChance = ov?.geneDropChance ?? tpl.geneDropChance;
    const isBoss = Boolean(spawn.isBoss || tpl.isBoss);
    const unlocked = enemySkillUnlocked || isBoss;
    const uniqueSkill = chimera ? createFusedUniqueSkill(chimera) : tpl.uniqueSkill;
    const computedLevel = getStageEnemyLevel(
      stage.order,
      waveIndex,
      stage.waves.length,
      isBoss,
      Boolean(chimera)
    );

    return {
      uid: `e-${waveIndex}-${idx}-${chimera ? chimera.id : tpl.key}`,
      sourceId: chimera ? chimera.id : tpl.key,
      templateKey: tpl.key,
      side: 'enemy',
      nameFa: ov?.nameFa || chimera?.nameFa || tpl.nameFa,
      element: tpl.element,
      role: tpl.role,
      rarity: isBoss ? 'mythic' : tpl.rarity,
      attackStyle: tpl.attackStyle,
      fullBodyUrl: chimera?.fullBodyUrl || tpl.fullBodyUrl,
      spriteCrop: chimera?.spriteCrop || tpl.spriteCrop,
      mutationTraits: chimera
        ? { chimeraFormId: chimera.id, infusedGeneKeys: [] }
        : { infusedGeneKeys: [] },
      isBoss,
      position: spawn.position,
      hp,
      maxHp: hp,
      mp: unlocked ? (isBoss ? 50 : 35) : 0,
      maxMp: tpl.baseStats.mp,
      shield: 0,
      atk,
      def: Math.round(tpl.baseStats.def * spawn.scaleMult),
      crit: tpl.baseStats.crit,
      attackIntervalSec: interval,
      attackTimerSec: interval * (0.12 + idx * 0.07),
      skillCooldownSec: isBoss ? 2.0 : 2.5,
      skillUnlocked: unlocked,
      uniqueSkill,
      statuses: [],
      alive: true,
      geneDropChance: dropChance,
      level: computedLevel,
      enemyLevel: computedLevel,
    };
  });
}

export function CombatArena({
  save,
  lang,
  onBattleVictory,
  onNavigateView,
  onBattleActiveChange,
  onOpenBossGuide,
  onOpenMine,
  onUnlockAutoSkill,
}: CombatArenaProps) {
  const [phase, setPhase] = useState<BattlePhase>('STAGE_SELECT');
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<CampaignStage | null>(null);
  const [activeStageWasReplay, setActiveStageWasReplay] = useState(false);
  const [waveIndex, setWaveIndex] = useState(0);
  const [combatants, setCombatants] = useState<Combatant[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [attackPhaseMap, setAttackPhaseMap] = useState<
    Record<string, 'idle' | 'windup' | 'strike'>
  >({});
  const [attackKindMap, setAttackKindMap] = useState<
    Record<string, Skill['kind']>
  >({});
  const [strikeOffsetMap, setStrikeOffsetMap] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const [hitUidSet, setHitUidSet] = useState<Set<string>>(new Set());
  const [pendingDeathUidSet, setPendingDeathUidSet] = useState<Set<string>>(
    new Set()
  );
  const [droppedGenes, setDroppedGenes] = useState<Record<string, number>>({});
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [autoSkills, setAutoSkills] = useState(() => Boolean(save.autoSkillUnlocked));
  const [autoSkillModalOpen, setAutoSkillModalOpen] = useState(false);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 3>(1);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);
  const [lockedToast, setLockedToast] = useState<string | null>(null);
  const [arenaShake, setArenaShake] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [priorityTargetUid, setPriorityTargetUid] = useState<string | null>(null);
  const [isDraggingMap, setIsDraggingMap] = useState(false);
  const [clickingStageId, setClickingStageId] = useState<string | null>(null);
  const [mapCanvasWidthPx, setMapCanvasWidthPx] = useState<number>(560);

  const arenaContainerRef = useRef<HTMLDivElement | null>(null);
  const mapScrollRef = useRef<HTMLDivElement | null>(null);
  const mapCanvasRef = useRef<HTMLDivElement | null>(null);
  const mapMomentumRafRef = useRef<number | null>(null);
  const suppressMapClickRef = useRef(false);
  const mapDragCleanupRef = useRef<(() => void) | null>(null);
  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const combatantsRef = useRef<Combatant[]>([]);
  combatantsRef.current = combatants;
  const priorityTargetUidRef = useRef<string | null>(null);
  priorityTargetUidRef.current = priorityTargetUid;

  const liveDropsRef = useRef<Record<string, number>>({});
  const waveTimerRef = useRef<number | null>(null);
  const activeTimersRef = useRef<Set<number>>(new Set());
  const hitCountsRef = useRef<Map<string, number>>(new Map());
  const lockedToastTimerRef = useRef<number | null>(null);
  const confirmExitTimerRef = useRef<number | null>(null);
  const clickBurstTimerRef = useRef<number | null>(null);

  const stopMapMomentum = () => {
    if (mapMomentumRafRef.current !== null) {
      window.cancelAnimationFrame(mapMomentumRafRef.current);
      mapMomentumRafRef.current = null;
    }
  };

  const scheduleTimer = (fn: () => void, ms: number): number => {
    const tid = window.setTimeout(() => {
      activeTimersRef.current.delete(tid);
      fn();
    }, ms);
    activeTimersRef.current.add(tid);
    return tid;
  };

  const clearWaveTimer = () => {
    if (waveTimerRef.current !== null) {
      window.clearTimeout(waveTimerRef.current);
      waveTimerRef.current = null;
    }
    activeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    activeTimersRef.current.clear();
    hitCountsRef.current.clear();
  };

  useEffect(() => {
    setAutoSkills(Boolean(save.autoSkillUnlocked));
    if (save.autoSkillUnlocked) {
      setAutoSkillModalOpen(false);
    }
  }, [save.autoSkillUnlocked]);

  useEffect(() => {
    onBattleActiveChange?.(phase !== 'STAGE_SELECT');
    return () => onBattleActiveChange?.(false);
  }, [phase, onBattleActiveChange]);

  useEffect(() => {
    if (phase !== 'STAGE_SELECT') return;
    const node = mapCanvasRef.current;
    if (!node) return;

    const updateWidth = () => {
      const nextWidth = Math.round(node.clientWidth);
      if (nextWidth > 0) {
        setMapCanvasWidthPx((prev) => (prev === nextWidth ? prev : nextWidth));
      }
    };
    updateWidth();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateWidth);
      ro.observe(node);
    } else {
      window.addEventListener('resize', updateWidth);
    }
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'STAGE_SELECT') return;
    const raf = window.requestAnimationFrame(() => {
      const el = mapScrollRef.current;
      if (!el) return;
      const unlocked = CAMPAIGN_STAGES.filter(
        (st) => st.order === 1 || save.clearedStageIds.includes(`stage-${st.order - 1}`)
      );
      const frontier = unlocked[unlocked.length - 1] || CAMPAIGN_STAGES[0];
      const { yPct } = getCampaignStageMapCoords(frontier.order, CAMPAIGN_STAGES.length);
      const targetTop = Math.max(
        0,
        (yPct / 100) * el.scrollHeight - el.clientHeight * 0.56
      );
      el.scrollTo({ top: targetTop, behavior: 'auto' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [phase, save.clearedStageIds]);

  useEffect(() => {
    return () => {
      clearWaveTimer();
      stopMapMomentum();
      mapDragCleanupRef.current?.();
      if (lockedToastTimerRef.current !== null) {
        window.clearTimeout(lockedToastTimerRef.current);
      }
      if (confirmExitTimerRef.current !== null) {
        window.clearTimeout(confirmExitTimerRef.current);
      }
      if (clickBurstTimerRef.current !== null) {
        window.clearTimeout(clickBurstTimerRef.current);
      }
    };
  }, []);

  const unlockedSlots = getUnlockedClanSlots(save.clan.level);
  const unlockedSlotSet = useMemo(
    () => new Set(getUnlockedSlotIndices(save.clan)),
    [save.clan]
  );
  const heroMap = useMemo(
    () => new Map(save.roster.map((h) => [h.id, h])),
    [save.roster]
  );

  const deployedHeroes = useMemo(() => {
    return save.squad
      .filter((s) => unlockedSlotSet.has(s.slotIndex))
      .map((s) => (s.heroId ? heroMap.get(s.heroId) : undefined))
      .filter((h): h is HeroUnit => Boolean(h));
  }, [save.squad, unlockedSlotSet, heroMap]);

  const elementSynergies = useMemo(
    () => computeElementSynergies(deployedHeroes),
    [deployedHeroes]
  );

  const activeSynergyList = useMemo(
    () =>
      Object.values(elementSynergies).filter((s): s is ElementSynergyBonus =>
        Boolean(s)
      ),
    [elementSynergies]
  );

  const squadPower = useMemo(
    () =>
      deployedHeroes.reduce(
        (sum, h) =>
          sum +
          computeHeroPowerWithSynergy(
            h,
            elementSynergies[h.element]?.totalBonusPct ?? 0
          ),
        0
      ),
    [deployedHeroes, elementSynergies]
  );

  const pushLog = (msg: string) => {
    setBattleLog((prev) => [msg, ...prev].slice(0, 5));
  };

  const spawnFloat = (
    targetUid: string,
    text: string,
    tone: FloatingText['tone']
  ) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setFloatingTexts((prev) => [...prev, { id, targetUid, text, tone }]);
    scheduleTimer(() => {
      setFloatingTexts((prev) => prev.filter((f) => f.id !== id));
    }, 1050);
  };

  const getImpactDelayMs = (): number =>
    speedMult === 3 ? 60 : speedMult === 2 ? 80 : 95;

  const triggerStrikeAnimation = (
    caster: Combatant,
    targetUids: string[],
    element: ElementType,
    kind: Skill['kind'],
    isSkill: boolean,
    isCrit: boolean,
    newlyDiedUids: string[] = [],
    deathSfxList: Array<{ material: DeathMaterialKind; pan: number }> = []
  ) => {
    // Keep all heroes & creatures anchored cleanly in their formation positions (never fling across screen)
    const dir = caster.side === 'player' ? 1 : -1;
    const moveOffset = { x: dir * (kind === 'attack' ? 16 : 8), y: 0 };

    const impactDelay = kind === 'attack' ? getImpactDelayMs() : 45;

    if (newlyDiedUids.length > 0) {
      setPendingDeathUidSet((prev) => {
        const next = new Set(prev);
        newlyDiedUids.forEach((uid) => next.add(uid));
        return next;
      });
      scheduleTimer(() => {
        if (deathSfxList.length > 0) {
          deathSfxList.forEach(({ material, pan }, idx) => {
            if (idx === 0) {
              soundFx.playUnitDeath(material, pan);
            } else {
              scheduleTimer(() => soundFx.playUnitDeath(material, pan), idx * 55);
            }
          });
        } else {
          soundFx.playUnitDeath('flesh', 0);
        }
        setPendingDeathUidSet((prev) => {
          const next = new Set(prev);
          newlyDiedUids.forEach((uid) => next.delete(uid));
          return next;
        });
      }, impactDelay + 140);
    }

    setStrikeOffsetMap((prev) => ({ ...prev, [caster.uid]: moveOffset }));
    setAttackKindMap((prev) => ({ ...prev, [caster.uid]: kind }));
    setAttackPhaseMap((prev) => ({ ...prev, [caster.uid]: 'strike' }));

    const strikeHoldMs = impactDelay + 185;
    scheduleTimer(() => {
      setAttackPhaseMap((prev) => ({ ...prev, [caster.uid]: 'idle' }));
      setAttackKindMap((prev) => {
        if (!prev[caster.uid]) return prev;
        const next = { ...prev };
        delete next[caster.uid];
        return next;
      });
      setStrikeOffsetMap((prev) => {
        if (!prev[caster.uid]) return prev;
        const next = { ...prev };
        delete next[caster.uid];
        return next;
      });
    }, strikeHoldMs);

    scheduleTimer(() => {
      vfxRef.current?.spawnAction({
        casterUid: caster.uid,
        targetUids,
        element,
        kind,
        attackStyle: caster.attackStyle,
        templateKey: caster.templateKey,
        chimeraFormId: caster.mutationTraits?.chimeraFormId,
        isSkill,
        isCrit,
      });

      if (kind === 'attack') {
        targetUids.forEach((uid) => {
          hitCountsRef.current.set(uid, (hitCountsRef.current.get(uid) || 0) + 1);
        });
        setHitUidSet((prev) => {
          const next = new Set(prev);
          targetUids.forEach((u) => next.add(u));
          return next;
        });
        scheduleTimer(() => {
          setHitUidSet((prev) => {
            const next = new Set(prev);
            targetUids.forEach((uid) => {
              const cur = (hitCountsRef.current.get(uid) || 1) - 1;
              if (cur <= 0) {
                hitCountsRef.current.delete(uid);
                next.delete(uid);
              } else {
                hitCountsRef.current.set(uid, cur);
              }
            });
            return next;
          });
        }, 240);

        if (isCrit || (isSkill && caster.isBoss)) {
          setArenaShake(true);
          scheduleTimer(() => setArenaShake(false), 240);
        }
      }
    }, impactDelay);
  };

  const prewarmUnitsSprites = (list: Combatant[]) => {
    prewarmCombatSpriteStages(
      list.map((u) => ({
        source: { src: u.fullBodyUrl, crop: u.spriteCrop },
        templateKey: u.templateKey,
        traits: u.mutationTraits,
      }))
    );
  };

  const startStage = (stage: CampaignStage) => {
    if (deployedHeroes.length === 0) return;
    clearWaveTimer();
    vfxRef.current?.clearAll();
    soundFx.playSectionEnter('battle');
    const pUnits = buildPlayerCombatants(save);
    const voicedUnit = pUnits.find((u) => hasHeroVoice(u.templateKey));
    if (voicedUnit) {
      void speakHeroVoice(voicedUnit.templateKey, lang, 'deploy', {
        cooldownMs: 600,
      });
    }
    const eUnits = buildEnemyWaveCombatants(stage, 0, save);
    const initialUnits = [...pUnits, ...eUnits];
    prewarmUnitsSprites(initialUnits);
    const sName = getStageInfo(stage, lang).name;
    liveDropsRef.current = {};
    setSelectedStageId(null);
    setActiveStage(stage);
    setActiveStageWasReplay(save.clearedStageIds.includes(stage.id));
    setWaveIndex(0);
    setCombatants(initialUnits);
    setFloatingTexts([]);
    setAttackPhaseMap({});
    setAttackKindMap({});
    setStrikeOffsetMap({});
    setHitUidSet(new Set());
    setPendingDeathUidSet(new Set());
    setPriorityTargetUid(null);
    priorityTargetUidRef.current = null;
    setDroppedGenes({});
    setBattleLog([
      tr(lang, `نبرد زنده در «${sName}» آغاز شد!`, `Live battle started at "${sName}"!`),
    ]);
    setWaveBanner(
      tr(lang, `موج 1 از ${stage.waves.length}`, `Wave 1 / ${stage.waves.length}`)
    );
    scheduleTimer(() => setWaveBanner(null), 1200);
    setPhase('PLAYING');
  };

  const handleCombatResolution = (
    units: Combatant[],
    waveCleared: boolean,
    lost: boolean
  ) => {
    if (waveTimerRef.current !== null) return;
    if (lost) {
      waveTimerRef.current = window.setTimeout(() => {
        waveTimerRef.current = null;
        clearWaveTimer();
        soundFx.playDefeat();
        setPhase('DEFEAT');
      }, 420);
      return;
    }
    if (waveCleared && activeStage) {
      const nextWave = waveIndex + 1;
      if (nextWave < activeStage.waves.length) {
        setPhase('PAUSED');
        waveTimerRef.current = window.setTimeout(() => {
          waveTimerRef.current = null;
          clearWaveTimer();
          const healedPlayers = units
            .filter((c) => c.side === 'player' && c.alive)
            .map((p) => ({
              ...p,
              hp: Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.2)),
              mp: p.skillUnlocked ? Math.min(p.maxMp, p.mp + 25) : 0,
              attackTimerSec: p.attackIntervalSec * 0.3,
            }));
          const newEnemies = buildEnemyWaveCombatants(
            activeStage,
            nextWave,
            save
          );
          prewarmUnitsSprites(newEnemies);
          setWaveIndex(nextWave);
          setAttackPhaseMap({});
          setAttackKindMap({});
          setStrikeOffsetMap({});
          setHitUidSet(new Set());
          setPendingDeathUidSet(new Set());
          setPriorityTargetUid(null);
          priorityTargetUidRef.current = null;
          vfxRef.current?.clearAll();
          setCombatants([...healedPlayers, ...newEnemies]);
          setWaveBanner(
            tr(
              lang,
              `موج ${nextWave + 1} از ${activeStage.waves.length}`,
              `Wave ${nextWave + 1} / ${activeStage.waves.length}`
            )
          );
          setPhase('PLAYING');
          scheduleTimer(() => setWaveBanner(null), 1200);
        }, 620);
      } else {
        waveTimerRef.current = window.setTimeout(() => {
          waveTimerRef.current = null;
          clearWaveTimer();
          soundFx.playVictory();
          const survivingVoiced = units.find(
            (u) => u.side === 'player' && u.alive && hasHeroVoice(u.templateKey)
          );
          if (survivingVoiced) {
            void speakHeroVoice(survivingVoiced.templateKey, lang, 'victory', {
              cooldownMs: 600,
            });
          }
          setPhase('VICTORY');
          onBattleVictory(activeStage, { ...liveDropsRef.current });
        }, 420);
      }
    }
  };

  const applyAction = (
    units: Combatant[],
    casterUid: string,
    useSkill: boolean,
    forcedSlot?: 1 | 2
  ): { nextUnits: Combatant[]; waveCleared: boolean; lost: boolean } => {
    const caster = units.find((u) => u.uid === casterUid && u.alive);
    if (!caster) return { nextUnits: units, waveCleared: false, lost: false };
    const effectiveUseSkill = useSkill && caster.skillUnlocked;

    const allies = units.filter((c) => c.side === caster.side && c.alive);
    const enemies = units.filter((c) => c.side !== caster.side && c.alive);
    if (allies.length === 0 || enemies.length === 0) {
      return { nextUnits: units, waveCleared: false, lost: false };
    }

    const chosenSlot: 1 | 2 =
      forcedSlot === 2 && caster.secondarySkill
        ? 2
        : forcedSlot === 1
        ? 1
        : caster.secondarySkill &&
          (caster.secondarySkillCooldownSec ?? 0) <= 0 &&
          caster.mp >= caster.secondarySkill.manaCost &&
          (caster.lastCastSlot === 1 ||
            caster.skillCooldownSec > 0 ||
            caster.mp < caster.uniqueSkill.manaCost)
        ? 2
        : 1;
    const skill =
      chosenSlot === 2 && caster.secondarySkill
        ? caster.secondarySkill
        : caster.uniqueSkill;

    let targets: Combatant[] = [];
    const focusedEnemy =
      caster.side === 'player' && priorityTargetUidRef.current
        ? enemies.find((e) => e.uid === priorityTargetUidRef.current && e.alive)
        : undefined;

    if (effectiveUseSkill) {
      if (skill.targetType === 'all_enemies') targets = enemies;
      else if (skill.targetType === 'all_allies') targets = allies;
      else if (skill.targetType === 'self') targets = [caster];
      else if (skill.targetType === 'single_ally') {
        const lowest = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        targets = lowest ? [lowest] : [];
      } else if (focusedEnemy) {
        targets = [focusedEnemy];
      } else {
        const front = enemies.filter((e) => e.position === 'front');
        const pool = front.length > 0 ? front : enemies;
        targets = [pool[0]];
      }
    } else if (focusedEnemy) {
      targets = [focusedEnemy];
    } else {
      const front = enemies.filter((e) => e.position === 'front');
      const pool = front.length > 0 ? front : enemies;
      targets = [pool[0]];
    }

    const targetUids = new Set(targets.map((t) => t.uid));
    const actionKind: Skill['kind'] = effectiveUseSkill ? skill.kind : 'attack';
    const powerMult = effectiveUseSkill ? skill.powerMultiplier : 1.0;
    const actionElement = effectiveUseSkill ? skill.element : caster.element;
    const impactDelay = actionKind === 'attack' ? getImpactDelayMs() : 45;
    let anyCrit = false;
    let totalDamageDealt = 0;
    const newlyDiedUids: string[] = [];

    const updated = units.map((unit) => {
      let next = { ...unit };

      if (unit.uid === caster.uid) {
        if (effectiveUseSkill) {
          next = {
            ...next,
            mp: Math.max(0, next.mp - skill.manaCost),
            skillCooldownSec: chosenSlot === 1 ? skill.cooldownSec : next.skillCooldownSec,
            secondarySkillCooldownSec:
              chosenSlot === 2 ? skill.cooldownSec : next.secondarySkillCooldownSec,
            lastCastSlot: chosenSlot,
            attackTimerSec: 0,
            shield:
              skill.bonusShieldMult && actionKind !== 'shield'
                ? next.shield + Math.round(next.maxHp * skill.bonusShieldMult)
                : next.shield,
          };
        } else {
          next = {
            ...next,
            mp: next.skillUnlocked ? Math.min(next.maxMp, next.mp + 20) : 0,
            attackTimerSec: 0,
          };
        }
      }

      if (!targetUids.has(unit.uid) || !unit.alive) return next;

      if (actionKind === 'attack') {
        const elemMult = getElementMultiplier(
          effectiveUseSkill ? skill.element : caster.element,
          unit.element
        );
        const weakenMult = caster.statuses.some((s) => s.type === 'weaken')
          ? 0.8
          : 1.0;
        const isCrit = Math.random() * 100 < caster.crit;
        if (isCrit) anyCrit = true;
        const critMult = isCrit ? 1.55 : 1.0;
        const defMit = 100 / (100 + unit.def * 0.68);
        const raw =
          caster.atk *
          powerMult *
          elemMult *
          weakenMult *
          critMult *
          defMit *
          (0.95 + Math.random() * 0.1);
        const dmg = Math.max(15, Math.round(raw));
        totalDamageDealt += dmg;

        let remShield = next.shield;
        let hpLoss = dmg;
        if (remShield > 0) {
          const abs = Math.min(remShield, hpLoss);
          remShield -= abs;
          hpLoss -= abs;
        }
        const nextHp = Math.max(0, next.hp - hpLoss);
        const diedNow = nextHp === 0 && next.alive;
        if (diedNow) {
          newlyDiedUids.push(next.uid);
        }

        if (diedNow && next.side === 'enemy' && next.geneDropChance > 0) {
          if (Math.random() * 100 < next.geneDropChance) {
            soundFx.playShardDrop();
            liveDropsRef.current[next.templateKey] =
              (liveDropsRef.current[next.templateKey] || 0) + 1;
            setDroppedGenes({ ...liveDropsRef.current });
            const baseDropTpl = CHARACTER_MAP[next.templateKey];
            const droppedLabel = getCharName(
              next.templateKey,
              lang,
              baseDropTpl?.nameFa || next.nameFa
            );
            scheduleTimer(() => {
              spawnFloat(
                next.uid,
                tr(lang, `+1 نشان ${droppedLabel}!`, `+1 ${droppedLabel} Shard!`),
                'gene'
              );
            }, impactDelay + 170);
            pushLog(
              tr(
                lang,
                `نشان «${droppedLabel}» (${next.geneDropChance}%) دراپ شد!`,
                `Dropped "${droppedLabel}" Shard (${next.geneDropChance}%)!`
              )
            );
          }
        }

        if (effectiveUseSkill && skill.statusEffect && nextHp > 0) {
          const filtered = next.statuses.filter(
            (s) => s.type !== skill.statusEffect!.type
          );
          filtered.push({
            type: skill.statusEffect.type,
            remainingSec: skill.statusEffect.durationSec,
            value: skill.statusEffect.value,
          });
          next.statuses = filtered;
        }

        scheduleTimer(() => {
          spawnFloat(
            unit.uid,
            `${isCrit ? tr(lang, 'مرگبار! ', 'CRIT! ') : ''}-${dmg}`,
            isCrit ? 'crit' : 'damage'
          );
        }, impactDelay);

        return {
          ...next,
          hp: nextHp,
          shield: remShield,
          alive: nextHp > 0,
        };
      } else if (actionKind === 'heal') {
        const heal = Math.round(caster.atk * powerMult * 1.2);
        const nextHp = Math.min(next.maxHp, next.hp + heal);
        let nextStatuses = next.statuses;
        if (effectiveUseSkill && skill.cleanseStatuses) {
          nextStatuses = nextStatuses.filter((s) => STATUS_META[s.type]?.isPositive);
        }
        if (effectiveUseSkill && skill.statusEffect) {
          nextStatuses = nextStatuses.filter(
            (s) => s.type !== skill.statusEffect!.type
          );
          nextStatuses.push({
            type: skill.statusEffect.type,
            remainingSec: skill.statusEffect.durationSec,
            value: skill.statusEffect.value,
          });
        }
        next.statuses = nextStatuses;
        const extraShield =
          effectiveUseSkill && skill.bonusShieldMult
            ? Math.round(next.maxHp * skill.bonusShieldMult)
            : 0;
        scheduleTimer(() => {
          spawnFloat(unit.uid, `+${heal} ${tr(lang, 'شفا', 'Heal')}`, 'heal');
        }, impactDelay);
        return { ...next, hp: nextHp, shield: next.shield + extraShield };
      } else {
        const shieldAdd =
          actionKind === 'shield'
            ? Math.round(caster.maxHp * 0.16 * powerMult)
            : 0;
        let nextStatuses = next.statuses;
        if (effectiveUseSkill && skill.cleanseStatuses) {
          nextStatuses = nextStatuses.filter((s) => STATUS_META[s.type]?.isPositive);
        }
        if (effectiveUseSkill && skill.statusEffect) {
          nextStatuses = nextStatuses.filter(
            (s) => s.type !== skill.statusEffect!.type
          );
          nextStatuses.push({
            type: skill.statusEffect.type,
            remainingSec: skill.statusEffect.durationSec,
            value: skill.statusEffect.value,
          });
        }
        next.statuses = nextStatuses;
        scheduleTimer(() => {
          spawnFloat(
            unit.uid,
            shieldAdd > 0
              ? `+${shieldAdd} ${tr(lang, 'سپر', 'Shield')}`
              : tr(lang, 'شتاب!', 'Haste!'),
            'shield'
          );
        }, impactDelay);
        return { ...next, shield: next.shield + shieldAdd };
      }
    });

    let postUnits = updated;

    // Lifesteal drain back to caster when skill specifies lifestealFraction
    if (effectiveUseSkill && skill.lifestealFraction && totalDamageDealt > 0) {
      const vampHeal = Math.max(
        10,
        Math.round(totalDamageDealt * skill.lifestealFraction)
      );
      postUnits = postUnits.map((u) =>
        u.uid === caster.uid && u.alive
          ? { ...u, hp: Math.min(u.maxHp, u.hp + vampHeal) }
          : u
      );
      scheduleTimer(() => {
        spawnFloat(caster.uid, `+${vampHeal} ${tr(lang, 'جذب', 'Drain')}`, 'heal');
      }, impactDelay + 70);
    }

    if (effectiveUseSkill && skill.bonusShieldMult && actionKind === 'attack') {
      const shGain = Math.round(caster.maxHp * skill.bonusShieldMult);
      if (shGain > 0) {
        scheduleTimer(() => {
          spawnFloat(caster.uid, `+${shGain} ${tr(lang, 'سپر', 'Shield')}`, 'shield');
        }, impactDelay + 80);
      }
    }

    // Secondary combat effects for dual-purpose skills (shield/buff + front enemy hit)
    let secondaryHitUid: string | null = null;
    const secondaryMult =
      skill.secondaryHitMult ??
      (skill.id === 'sk_clay_sentinel'
        ? 0.95
        : skill.id === 'sk_storm_valkyrie'
        ? 0.8
        : 0);
    if (effectiveUseSkill && secondaryMult > 0) {
      const aliveFrontPool = postUnits.filter(
        (c) => c.side !== caster.side && c.alive && c.position === 'front'
      );
      const fallbackEnemyPool = postUnits.filter(
        (c) => c.side !== caster.side && c.alive
      );
      const focusedBonus =
        caster.side === 'player' && priorityTargetUidRef.current
          ? fallbackEnemyPool.find((e) => e.uid === priorityTargetUidRef.current)
          : undefined;
      const bonusTarget =
        focusedBonus || aliveFrontPool[0] || fallbackEnemyPool[0] || null;

      if (bonusTarget) {
        secondaryHitUid = bonusTarget.uid;
        const elemMult = getElementMultiplier(skill.element, bonusTarget.element);
        const defMit = 100 / (100 + bonusTarget.def * 0.68);
        const bonusDmg = Math.max(
          15,
          Math.round(caster.atk * secondaryMult * elemMult * defMit)
        );
        postUnits = postUnits.map((u) => {
          if (u.uid !== bonusTarget.uid || !u.alive) return u;
          let remShield = u.shield;
          let hpLoss = bonusDmg;
          if (remShield > 0) {
            const abs = Math.min(remShield, hpLoss);
            remShield -= abs;
            hpLoss -= abs;
          }
          const nextHp = Math.max(0, u.hp - hpLoss);
          const diedNow = nextHp === 0 && u.alive;
          if (diedNow) {
            newlyDiedUids.push(u.uid);
          }
          if (diedNow && u.side === 'enemy' && u.geneDropChance > 0) {
            if (Math.random() * 100 < u.geneDropChance) {
              soundFx.playShardDrop();
              liveDropsRef.current[u.templateKey] =
                (liveDropsRef.current[u.templateKey] || 0) + 1;
              setDroppedGenes({ ...liveDropsRef.current });
              const droppedLabel = getCharName(u.templateKey, lang, u.nameFa);
              scheduleTimer(() => {
                spawnFloat(
                  u.uid,
                  tr(lang, `+1 نشان ${droppedLabel}!`, `+1 ${droppedLabel} Shard!`),
                  'gene'
                );
              }, impactDelay + 170);
            }
          }
          let nextStatuses = u.statuses;
          if (
            (skill.id === 'sk_storm_valkyrie' ||
              (skill.element === 'volt' && secondaryMult === 0.8)) &&
            nextHp > 0
          ) {
            nextStatuses = u.statuses.filter((s) => s.type !== 'shock');
            nextStatuses.push({ type: 'shock', remainingSec: 3, value: 20 });
          }
          scheduleTimer(() => {
            spawnFloat(u.uid, `-${bonusDmg}`, 'damage');
          }, impactDelay);
          return {
            ...u,
            hp: nextHp,
            shield: remShield,
            statuses: nextStatuses,
            alive: nextHp > 0,
          };
        });
      }
    }

    const deathSfxList = newlyDiedUids
      .map((uid) => postUnits.find((u) => u.uid === uid))
      .filter((u): u is Combatant => Boolean(u))
      .map((u) => ({
        material: getDeathMaterialKind(u.templateKey, u.mutationTraits),
        pan: u.side === 'player' ? -0.35 : 0.35,
      }));

    triggerStrikeAnimation(
      caster,
      Array.from(targetUids),
      actionElement,
      actionKind,
      effectiveUseSkill,
      anyCrit,
      newlyDiedUids,
      deathSfxList
    );

    if (secondaryHitUid) {
      const bonusUid = secondaryHitUid;
      scheduleTimer(() => {
        vfxRef.current?.spawnAction({
          casterUid: caster.uid,
          targetUids: [bonusUid],
          element: actionElement,
          kind: 'attack',
          attackStyle: caster.attackStyle,
          templateKey: caster.templateKey,
          chimeraFormId: caster.mutationTraits?.chimeraFormId,
          isSkill: true,
          isCrit: false,
        });
      }, impactDelay);
    }

    if (actionKind === 'attack') {
      soundFx.playCombatAction(
        caster.attackStyle,
        actionElement,
        effectiveUseSkill,
        anyCrit,
        caster.templateKey,
        caster.mutationTraits?.chimeraFormId
      );
    } else {
      soundFx.playHealShield(actionKind);
    }

    if (effectiveUseSkill) {
      if (caster.side === 'player' && hasHeroVoice(caster.templateKey)) {
        void speakHeroVoice(caster.templateKey, lang, 'skill');
      }
      const casterLabel = getCharName(caster.templateKey, lang, caster.nameFa);
      spawnFloat(caster.uid, `⚡ ${skill.nameFa}`, 'status');
      pushLog(
        tr(
          lang,
          `${casterLabel} اسکیل «${skill.nameFa}» را اجرا کرد!`,
          `${casterLabel} cast "${skill.nameFa}"!`
        )
      );
    }

    if (
      priorityTargetUidRef.current &&
      newlyDiedUids.includes(priorityTargetUidRef.current)
    ) {
      priorityTargetUidRef.current = null;
      setPriorityTargetUid(null);
    }

    const alivePlayers = postUnits.filter((c) => c.side === 'player' && c.alive);
    const aliveEnemies = postUnits.filter((c) => c.side === 'enemy' && c.alive);

    return {
      nextUnits: postUnits,
      waveCleared: aliveEnemies.length === 0,
      lost: alivePlayers.length === 0,
    };
  };

  // === REAL-TIME CONTINUOUS TIMED COMBAT LOOP ===
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const tickSec = 0.06;
    const timer = window.setInterval(() => {
      const dt = tickSec * speedMult;
      let units = combatantsRef.current;
      const aliveP = units.filter((u) => u.side === 'player' && u.alive);
      const aliveE = units.filter((u) => u.side === 'enemy' && u.alive);
      if (aliveP.length === 0 || aliveE.length === 0) return;

      const windupUpdates: Record<string, 'windup'> = {};
      const readyActions: { uid: string; useSkill: boolean; skillSlot?: 1 | 2 }[] = [];

      units = units.map((u) => {
        if (!u.alive) return u;

        // Tick statuses (burn/regen) smoothly
        let hp = u.hp;
        const nextStatuses: ActiveStatus[] = [];
        for (const st of u.statuses) {
          const rem = st.remainingSec - dt;
          if (st.type === 'burn' && Math.floor(st.remainingSec) > Math.floor(rem)) {
            const dot = Math.max(8, Math.round((u.maxHp * st.value) / 220));
            hp = Math.max(1, hp - dot);
          } else if (st.type === 'regen' && Math.floor(st.remainingSec) > Math.floor(rem)) {
            const hot = Math.max(12, Math.round((u.maxHp * st.value) / 200));
            hp = Math.min(u.maxHp, hp + hot);
          }
          if (rem > 0) nextStatuses.push({ ...st, remainingSec: rem });
        }

        let speedMod = 1.0;
        if (nextStatuses.some((s) => s.type === 'haste')) speedMod += 0.25;
        if (nextStatuses.some((s) => s.type === 'slow')) speedMod -= 0.22;
        if (nextStatuses.some((s) => s.type === 'shock')) speedMod -= 0.18;

        const nextTimer = u.attackTimerSec + dt * Math.max(0.45, speedMod);
        const nextSkillCd = u.skillUnlocked ? Math.max(0, u.skillCooldownSec - dt) : 0;
        const nextSecondaryCd =
          u.skillUnlocked && u.secondarySkill
            ? Math.max(0, (u.secondarySkillCooldownSec ?? 0) - dt)
            : 0;

        if (nextTimer >= u.attackIntervalSec * 0.74 && nextTimer < u.attackIntervalSec) {
          windupUpdates[u.uid] = 'windup';
        }

        if (nextTimer >= u.attackIntervalSec) {
          const slot1Ready =
            u.skillUnlocked && nextSkillCd <= 0 && u.mp >= u.uniqueSkill.manaCost;
          const slot2Ready =
            u.skillUnlocked &&
            Boolean(u.secondarySkill) &&
            nextSecondaryCd <= 0 &&
            u.mp >= u.secondarySkill!.manaCost;
          const canAuto = u.side === 'enemy' || (Boolean(save.autoSkillUnlocked) && autoSkills);
          const useSkill = canAuto && (slot1Ready || slot2Ready);
          let skillSlot: 1 | 2 | undefined;
          if (useSkill) {
            if (slot1Ready && slot2Ready) {
              skillSlot = u.lastCastSlot === 1 ? 2 : 1;
            } else {
              skillSlot = slot2Ready ? 2 : 1;
            }
          }
          readyActions.push({ uid: u.uid, useSkill, skillSlot });
        }

        return {
          ...u,
          hp,
          statuses: nextStatuses,
          attackTimerSec: nextTimer,
          skillCooldownSec: nextSkillCd,
          secondarySkillCooldownSec: u.secondarySkill ? nextSecondaryCd : u.secondarySkillCooldownSec,
        };
      });

      if (Object.keys(windupUpdates).length > 0) {
        setAttackPhaseMap((prev) => {
          let changed = false;
          const next = { ...prev };
          for (const [uid, phaseVal] of Object.entries(windupUpdates)) {
            if (next[uid] !== 'strike' && next[uid] !== phaseVal) {
              next[uid] = phaseVal;
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }

      let waveCleared = false;
      let lost = false;

      for (const act of readyActions) {
        const res = applyAction(units, act.uid, act.useSkill, act.skillSlot);
        units = res.nextUnits;
        if (res.waveCleared) {
          waveCleared = true;
          break;
        }
        if (res.lost) {
          lost = true;
          break;
        }
      }

      setCombatants(units);
      handleCombatResolution(units, waveCleared, lost);
    }, Math.round(tickSec * 1000));

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, speedMult, autoSkills, waveIndex, activeStage, save.autoSkillUnlocked]);

  const handleManualSkillCast = (heroUid: string, slot?: 1 | 2) => {
    if (phase !== 'PLAYING') return;
    const hero = combatants.find((c) => c.uid === heroUid && c.alive);
    if (!hero || !hero.skillUnlocked) return;

    const slot1Ready = hero.skillCooldownSec <= 0 && hero.mp >= hero.uniqueSkill.manaCost;
    const slot2Ready =
      Boolean(hero.secondarySkill) &&
      (hero.secondarySkillCooldownSec ?? 0) <= 0 &&
      hero.mp >= hero.secondarySkill!.manaCost;

    let chosenSlot: 1 | 2 | null = null;
    if (slot === 2) {
      if (slot2Ready) chosenSlot = 2;
    } else if (slot === 1) {
      if (slot1Ready) chosenSlot = 1;
    } else if (slot1Ready && slot2Ready) {
      chosenSlot = hero.lastCastSlot === 1 ? 2 : 1;
    } else if (slot1Ready) {
      chosenSlot = 1;
    } else if (slot2Ready) {
      chosenSlot = 2;
    }

    if (!chosenSlot) return;
    const res = applyAction(combatantsRef.current, heroUid, true, chosenSlot);
    setCombatants(res.nextUnits);
    handleCombatResolution(res.nextUnits, res.waveCleared, res.lost);
  };

  // === STAGE SELECTOR: 100-STAGE UPWARD-SCROLLING FOGGY CAMPAIGN MAP WITH 20 UNIQUE BOSSES ===
  if (phase === 'STAGE_SELECT') {
    const mapCoords: Record<string, { xPct: number; yPct: number }> = {};
    CAMPAIGN_STAGES.forEach((st) => {
      mapCoords[st.id] = getCampaignStageMapCoords(st.order, CAMPAIGN_STAGES.length);
    });

    const isStageUnlocked = (stage: CampaignStage) =>
      stage.order === 1 ||
      save.clearedStageIds.includes(`stage-${stage.order - 1}`);

    const selectedStage = selectedStageId
      ? CAMPAIGN_STAGES.find((s) => s.id === selectedStageId) || null
      : null;

    const clearedCount = CAMPAIGN_STAGES.filter((s) =>
      save.clearedStageIds.includes(s.id)
    ).length;

    const triggerLockedToast = (stage: CampaignStage) => {
      const msg = tr(
        lang,
        `مرحله ${stage.order} زیر ابر و مه است! ابتدا مرحله ${stage.order - 1} را فتح کنید.`,
        `Stage ${stage.order} is under thick clouds! Clear Stage ${stage.order - 1} first.`
      );
      setLockedToast(msg);
      if (lockedToastTimerRef.current !== null) {
        window.clearTimeout(lockedToastTimerRef.current);
      }
      lockedToastTimerRef.current = window.setTimeout(() => {
        setLockedToast((cur) => (cur === msg ? null : cur));
      }, 2400);
    };

    const fogPoints: FogMapPoint[] = CAMPAIGN_STAGES.map((st) => {
      const pos = mapCoords[st.id] || { xPct: 50, yPct: 50 };
      return {
        id: st.id,
        order: st.order,
        xPct: pos.xPct,
        yPct: pos.yPct,
        unlocked: isStageUnlocked(st),
        cleared: save.clearedStageIds.includes(st.id),
      };
    });

    const lockedStages = CAMPAIGN_STAGES.filter((st) => !isStageUnlocked(st));
    const unlockedStages = CAMPAIGN_STAGES.filter(isStageUnlocked);
    const frontierStage = unlockedStages[unlockedStages.length - 1] || CAMPAIGN_STAGES[0];
    const bossStages = CAMPAIGN_STAGES.filter(
      (st) => st.isBossStage || st.order % 5 === 0
    );

    const scrollToStageOrder = (order: number) => {
      stopMapMomentum();
      const el = mapScrollRef.current;
      if (!el) return;
      const { yPct } = getCampaignStageMapCoords(order, CAMPAIGN_STAGES.length);
      const targetTop = Math.max(
        0,
        (yPct / 100) * el.scrollHeight - el.clientHeight * 0.56
      );
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
    };

    const handleMapPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') {
        stopMapMomentum();
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const el = mapScrollRef.current;
      if (!el) return;

      stopMapMomentum();
      mapDragCleanupRef.current?.();
      suppressMapClickRef.current = false;

      const startPt = toLocalClientPoint(e.clientX, e.clientY);
      const startY = startPt.y;
      const startScrollTop = el.scrollTop;
      let lastY = startPt.y;
      let lastTs = performance.now();
      let velocityY = 0;
      let moved = false;

      const onMove = (moveEvt: PointerEvent) => {
        const movePt = toLocalClientPoint(moveEvt.clientX, moveEvt.clientY);
        const dy = movePt.y - startY;
        if (!moved && Math.abs(dy) > 5) {
          moved = true;
          suppressMapClickRef.current = true;
          setIsDraggingMap(true);
        }
        if (!moved) return;

        el.scrollTop = startScrollTop - dy;
        const now = performance.now();
        const dt = Math.max(4, now - lastTs);
        const instVel = -(movePt.y - lastY) / dt;
        velocityY = velocityY * 0.45 + instVel * 0.55;
        lastY = movePt.y;
        lastTs = now;
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        mapDragCleanupRef.current = null;
      };

      const onUp = () => {
        cleanup();
        setIsDraggingMap(false);

        if (moved) {
          // Clear click suppression shortly after mouseup so empty-area drags don't leave it armed
          window.setTimeout(() => {
            suppressMapClickRef.current = false;
          }, 80);

          if (Math.abs(velocityY) > 0.06) {
            let lastFrameTs = performance.now();
            const stepMomentum = (ts: number) => {
              const container = mapScrollRef.current;
              if (!container) {
                mapMomentumRafRef.current = null;
                return;
              }
              const dt = Math.min(34, Math.max(4, ts - lastFrameTs));
              lastFrameTs = ts;
              const prevTop = container.scrollTop;
              container.scrollTop = prevTop + velocityY * dt;
              velocityY *= Math.pow(0.935, dt / 16);

              if (
                Math.abs(velocityY) > 0.015 &&
                Math.abs(container.scrollTop - prevTop) >= 0.1
              ) {
                mapMomentumRafRef.current = window.requestAnimationFrame(stepMomentum);
              } else {
                mapMomentumRafRef.current = null;
              }
            };
            mapMomentumRafRef.current = window.requestAnimationFrame(stepMomentum);
          }
        }
      };

      mapDragCleanupRef.current = cleanup;
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
    };

    return (
      <div
        dir="ltr"
        className="relative w-full h-full overflow-hidden sm:rounded-2xl border-y sm:border border-white/10 bg-[#0D111A] shadow-2xl"
      >
        {/* Scrollable Vertical Campaign Map Viewport (Stage 1 Bottom -> Stage 40 Summit) */}
        <div
          ref={mapScrollRef}
          onPointerDown={handleMapPointerDown}
          onTouchStart={stopMapMomentum}
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={(e) => {
            if (suppressMapClickRef.current) {
              e.preventDefault();
              e.stopPropagation();
              suppressMapClickRef.current = false;
            }
          }}
          className={`relative w-full h-full overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y select-none vsync-scroll ${
            isDraggingMap ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            ref={mapCanvasRef}
            className="relative w-full select-none gpu-layer"
            style={{ height: `${CAMPAIGN_MAP_HEIGHT_PX}px` }}
          >
            <img
              src={BATTLE_VERTICAL_MAP_URL}
              alt={tr(lang, 'نقشه صعود ۱۰۰ مرحله‌ای نبرد', '100-Stage Ascending Battle Map')}
              loading="eager"
              decoding="async"
              draggable={false}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
              style={{ transform: 'translate3d(0, 0, 0)', backfaceVisibility: 'hidden' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090C12]/65 via-transparent to-[#090C12]/65 pointer-events-none" />

            {/* Shared SVG Metallic Gradients for Boss Medallions */}
            <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
              <defs>
                <radialGradient id="bossSealUnlockedGrad" cx="38%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#BE123C" />
                  <stop offset="55%" stopColor="#881337" />
                  <stop offset="100%" stopColor="#3B071E" />
                </radialGradient>
                <radialGradient id="bossSealClearedGrad" cx="38%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="55%" stopColor="#065F46" />
                  <stop offset="100%" stopColor="#022C22" />
                </radialGradient>
                <radialGradient id="bossSealSelectedGrad" cx="38%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="55%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#92400E" />
                </radialGradient>
                <radialGradient id="bossSealLockedGrad" cx="40%" cy="32%" r="70%">
                  <stop offset="0%" stopColor="#1E293B" />
                  <stop offset="60%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#070B14" />
                </radialGradient>
                <linearGradient id="bossGoldBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FEF3C7" />
                  <stop offset="40%" stopColor="#F59E0B" />
                  <stop offset="75%" stopColor="#B45309" />
                  <stop offset="100%" stopColor="#FDE68A" />
                </linearGradient>
                <linearGradient id="bossRubyBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="38%" stopColor="#FB7185" />
                  <stop offset="72%" stopColor="#9F1239" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
                <linearGradient id="bossEmeraldBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="45%" stopColor="#34D399" />
                  <stop offset="80%" stopColor="#047857" />
                  <stop offset="100%" stopColor="#FDE68A" />
                </linearGradient>
              </defs>
            </svg>

            {/* Locked Route Segments (1:1 Pixel SVG connecting stage sockets directly) */}
            <svg
              viewBox={`0 0 ${mapCanvasWidthPx} ${CAMPAIGN_MAP_HEIGHT_PX}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-[8]"
              aria-hidden="true"
            >
              {CAMPAIGN_STAGES.slice(0, -1).map((stage, i) => {
                const nextStage = CAMPAIGN_STAGES[i + 1];
                const p1 = mapCoords[stage.id];
                const p2 = mapCoords[nextStage.id];
                if (!p1 || !p2) return null;
                if (isStageUnlocked(nextStage)) return null;
                const seg = buildTrimmedTrailSegment(
                  p1,
                  p2,
                  Boolean(stage.isBossStage || stage.order % 5 === 0),
                  Boolean(nextStage.isBossStage || nextStage.order % 5 === 0),
                  mapCanvasWidthPx,
                  isStageUnlocked(stage)
                );
                if (!seg) return null;
                return (
                  <g key={`locked-${stage.id}-${nextStage.id}`}>
                    <path
                      d={seg.pathD}
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth="4.5"
                      strokeOpacity="0.45"
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.pathD}
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="1.75"
                      strokeDasharray="4 5"
                      strokeOpacity="0.42"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Locked Stage Nodes (Sculpted Runic Shield Seals under Fog Layer) */}
            <div className="absolute inset-0 z-[10]">
              {lockedStages.map((stage) => {
                const pos = mapCoords[stage.id] || { xPct: 50, yPct: 50 };
                const isBossNode = Boolean(stage.isBossStage || stage.order % 5 === 0);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    dir={lang === 'en' ? 'ltr' : 'rtl'}
                    onClick={() => {
                      soundFx.playUiClick();
                      setClickingStageId(stage.id);
                      if (clickBurstTimerRef.current !== null) {
                        window.clearTimeout(clickBurstTimerRef.current);
                      }
                      clickBurstTimerRef.current = window.setTimeout(
                        () => setClickingStageId(null),
                        420
                      );
                      triggerLockedToast(stage);
                    }}
                    style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
                    aria-label={`${tr(lang, 'مرحله قفل‌شده در مه', 'Fogged locked stage')} ${stage.order}`}
                    className="tactile-press group touch-pan-y absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center focus:outline-none cursor-not-allowed"
                  >
                    {clickingStageId === stage.id && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-slate-400/60 animate-stage-burst"
                      />
                    )}
                    <div
                      className={`relative flex items-center justify-center font-mono-num font-extrabold ${
                        isBossNode
                          ? 'w-[42px] h-[42px] sm:w-[46px] sm:h-[46px] text-rose-300/50 text-[11px] sm:text-xs'
                          : 'w-[30px] h-[30px] sm:w-[34px] sm:h-[34px] text-slate-400/50 text-[10.5px] sm:text-xs'
                      }`}
                    >
                      <svg
                        viewBox="0 0 64 64"
                        className="absolute inset-0 w-full h-full drop-shadow overflow-visible"
                        aria-hidden="true"
                      >
                        {isBossNode ? (
                          <>
                            {/* Swept Dragon Wings (Locked Silhouette) */}
                            <path
                              d="M14 21 L-7 11 L0 23 L-9 27 L3 33 L-3 40 L16 42 Z"
                              fill="rgba(22,30,46,0.86)"
                              stroke="rgba(244,63,94,0.28)"
                              strokeWidth="1.3"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M50 21 L71 11 L64 23 L73 27 L61 33 L67 40 L48 42 Z"
                              fill="rgba(22,30,46,0.86)"
                              stroke="rgba(244,63,94,0.28)"
                              strokeWidth="1.3"
                              strokeLinejoin="round"
                            />
                            {/* Sweeping Boss Horns & Tri-Spire Crest */}
                            <path
                              d="M21 11 Q12 -1 17 -6 Q22 2 26 8 Z"
                              fill="rgba(30,41,59,0.85)"
                              stroke="rgba(244,63,94,0.3)"
                              strokeWidth="1.2"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M43 11 Q52 -1 47 -6 Q42 2 38 8 Z"
                              fill="rgba(30,41,59,0.85)"
                              stroke="rgba(244,63,94,0.3)"
                              strokeWidth="1.2"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M24 9 L27 0.5 L32 4.5 L37 0.5 L40 9 Z"
                              fill="rgba(51,65,85,0.78)"
                              stroke="rgba(244,63,94,0.32)"
                              strokeWidth="1.2"
                              strokeLinejoin="round"
                            />
                            {/* Armored Kite-Diamond Boss War-Shield */}
                            <path
                              d="M32 4 L53 18 L47 45 L32 60 L17 45 L11 18 Z"
                              fill="url(#bossSealLockedGrad)"
                              stroke="rgba(244,63,94,0.38)"
                              strokeWidth="2.4"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M32 10.5 L47 21 L42 42 L32 53 L22 42 L17 21 Z"
                              fill="rgba(15,23,42,0.58)"
                              stroke="rgba(255,255,255,0.08)"
                              strokeWidth="1.2"
                              strokeLinejoin="round"
                            />
                            <polygon points="32,1.5 34.8,4.2 32,6.8 29.2,4.2" fill="rgba(244,63,94,0.42)" stroke="#090D16" strokeWidth="1" />
                            <polygon points="32,57.2 34.8,60 32,62.6 29.2,60" fill="rgba(244,63,94,0.42)" stroke="#090D16" strokeWidth="1" />
                          </>
                        ) : (
                          <>
                            <polygon
                              points="32,4 54,16 58,34 46,53 32,60 18,53 6,34 10,16"
                              fill="rgba(12,16,26,0.88)"
                              stroke="rgba(100,116,139,0.42)"
                              strokeWidth="2.6"
                              strokeLinejoin="round"
                            />
                            <polygon
                              points="32,12 47,20 49,33 41,46 32,51 23,46 15,33 17,20"
                              fill="none"
                              stroke="rgba(255,255,255,0.06)"
                              strokeWidth="1.2"
                            />
                            <circle cx="32" cy="4" r="2.3" fill="rgba(100,116,139,0.5)" />
                            <circle cx="32" cy="60" r="2.3" fill="rgba(100,116,139,0.5)" />
                          </>
                        )}
                      </svg>
                      <span className="relative z-10 tabular-nums">{stage.order}</span>
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1 -right-1 z-20 w-3.5 h-3.5 rounded-full bg-slate-900/95 border border-slate-600/50 flex items-center justify-center text-slate-400/75 shadow"
                      >
                        <Lock size={7} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Pixel-accurate Organic Canvas Fog-of-War across the 6400px ascending map */}
            <CampaignFogOverlay points={fogPoints} />

            {/* Subtle Realm Milestones along Map Edges */}
            <div className="pointer-events-none absolute inset-0 z-[17]">
              {bossStages.map((bossSt, realmIdx) => {
                const startOrder = realmIdx * 5 + 1;
                const firstRealmStage = CAMPAIGN_STAGES[startOrder - 1];
                const realmInfo = getStageInfo(bossSt, lang);
                const realmUnlocked = firstRealmStage ? isStageUnlocked(firstRealmStage) : false;
                const yPct = (mapCoords[`stage-${startOrder}`]?.yPct ?? 50) - 1.5;
                const alignLeft = realmIdx % 2 === 0;
                return (
                  <div
                    key={`realm-${realmIdx}`}
                    dir={lang === 'en' ? 'ltr' : 'rtl'}
                    style={{ top: `${Math.max(1.5, yPct)}%` }}
                    className={`absolute ${
                      alignLeft ? 'left-2 sm:left-4 text-start' : 'right-2 sm:right-4 text-end'
                    } transition-opacity duration-300 ${
                      realmUnlocked ? 'opacity-95' : 'opacity-35'
                    }`}
                  >
                    <div className="text-[9px] sm:text-[10px] font-mono-num font-bold text-amber-300/85 [text-shadow:0_2px_6px_rgba(0,0,0,0.98)]">
                      {tr(lang, `قلمرو ${realmIdx + 1} · مراحل ${startOrder}-${bossSt.order}`, `Realm ${realmIdx + 1} · ${startOrder}-${bossSt.order}`)}
                    </div>
                    <div className="text-[11px] sm:text-xs font-extrabold text-white/95 [text-shadow:0_2px_8px_rgba(0,0,0,1)]">
                      {realmInfo.region}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Unlocked Traveled Route Bridges (1:1 Pixel SVG connecting stage sockets directly) */}
            <svg
              viewBox={`0 0 ${mapCanvasWidthPx} ${CAMPAIGN_MAP_HEIGHT_PX}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-[16]"
              aria-hidden="true"
            >
              {CAMPAIGN_STAGES.slice(0, -1).map((stage, i) => {
                const nextStage = CAMPAIGN_STAGES[i + 1];
                const p1 = mapCoords[stage.id];
                const p2 = mapCoords[nextStage.id];
                if (!p1 || !p2) return null;
                if (!isStageUnlocked(nextStage)) return null;
                const isFrontierBridge = nextStage.id === frontierStage.id;
                const seg = buildTrimmedTrailSegment(
                  p1,
                  p2,
                  Boolean(stage.isBossStage || stage.order % 5 === 0),
                  Boolean(nextStage.isBossStage || nextStage.order % 5 === 0),
                  mapCanvasWidthPx,
                  true
                );
                if (!seg) return null;
                return (
                  <g key={`unlocked-${stage.id}-${nextStage.id}`}>
                    <path
                      d={seg.pathD}
                      fill="none"
                      stroke="#06121A"
                      strokeWidth={isFrontierBridge ? '7' : '6'}
                      strokeOpacity="0.65"
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.pathD}
                      fill="none"
                      stroke={isFrontierBridge ? '#38BDF8' : '#10B981'}
                      strokeWidth={isFrontierBridge ? '4.5' : '3.8'}
                      strokeOpacity={isFrontierBridge ? '0.32' : '0.22'}
                      strokeLinecap="round"
                    />
                    <path
                      d={seg.pathD}
                      fill="none"
                      stroke={isFrontierBridge ? '#FDE047' : '#6EE7B7'}
                      strokeWidth={isFrontierBridge ? '2.2' : '1.9'}
                      strokeDasharray={isFrontierBridge ? '5 4' : 'none'}
                      strokeOpacity={isFrontierBridge ? '0.98' : '0.88'}
                      strokeLinecap="round"
                    />
                    <g transform={`translate(${seg.midX}, ${seg.midY}) rotate(${seg.angleDeg})`}>
                      <polygon
                        points="-4,-3.5 5,0 -4,3.5 -1.5,0"
                        fill={isFrontierBridge ? '#FEF08A' : '#A7F3D0'}
                        fillOpacity="0.92"
                      />
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Unlocked & Cleared Stage Nodes (Centered Waystone Shields & Winged Boss Medallions) */}
            <div className="pointer-events-none absolute inset-0 z-20">
              {unlockedStages.map((stage) => {
                const pos = mapCoords[stage.id] || { xPct: 50, yPct: 50 };
                const cleared = save.clearedStageIds.includes(stage.id);
                const isFrontier = !cleared;
                const isSelected = selectedStageId === stage.id;
                const isClicking = clickingStageId === stage.id;
                const isBossNode = Boolean(stage.isBossStage || stage.order % 5 === 0);
                const sInfo = getStageInfo(stage, lang);

                const bezelStroke = isSelected
                  ? '#FFFFFF'
                  : isBossNode
                  ? cleared
                    ? '#FCD34D'
                    : '#FB7185'
                  : cleared
                  ? '#34D399'
                  : '#FBBF24';

                const coreFill = isSelected
                  ? '#F59E0B'
                  : cleared
                  ? isBossNode
                    ? '#065F46'
                    : '#047857'
                  : isBossNode
                  ? '#881337'
                  : '#111827';

                const innerAccent = isSelected
                  ? 'rgba(255,255,255,0.8)'
                  : cleared
                  ? 'rgba(167,243,208,0.55)'
                  : isBossNode
                  ? 'rgba(253,224,71,0.65)'
                  : 'rgba(251,191,36,0.55)';

                const socketColor = isSelected
                  ? '#FFFFFF'
                  : cleared
                  ? '#6EE7B7'
                  : isBossNode
                  ? '#FBBF24'
                  : '#FDE047';

                return (
                  <button
                    key={stage.id}
                    type="button"
                    dir={lang === 'en' ? 'ltr' : 'rtl'}
                    onClick={() => {
                      soundFx.playStageSelect();
                      setLockedToast(null);
                      setClickingStageId(stage.id);
                      if (clickBurstTimerRef.current !== null) {
                        window.clearTimeout(clickBurstTimerRef.current);
                      }
                      clickBurstTimerRef.current = window.setTimeout(
                        () => setClickingStageId(null),
                        520
                      );
                      setSelectedStageId((prev) =>
                        prev === stage.id ? null : stage.id
                      );
                    }}
                    style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
                    aria-label={`${tr(lang, 'مرحله', 'Stage')} ${stage.order}: ${sInfo.name}`}
                    className="tactile-press pointer-events-auto touch-pan-y group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center focus:outline-none cursor-pointer"
                  >
                    {/* Active Frontier Beacon Halo + Rotating Ornate Rune Ring */}
                    {isFrontier && !isSelected && (
                      <>
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -inset-2 animate-stage-beacon ${
                            isBossNode
                              ? 'rotate-45 rounded-xl border-2 border-rose-400/85'
                              : 'rounded-full border-2 border-amber-300/85'
                          }`}
                        />
                        <svg
                          viewBox="0 0 80 80"
                          className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] animate-rune-spin opacity-85"
                          aria-hidden="true"
                        >
                          {isBossNode ? (
                            <polygon
                              points="40,3 51,29 77,40 51,51 40,77 29,51 3,40 29,29"
                              fill="none"
                              stroke="#FB7185"
                              strokeWidth="1.5"
                              strokeDasharray="5 4"
                            />
                          ) : (
                            <circle
                              cx="40"
                              cy="40"
                              r="36"
                              fill="none"
                              stroke="#38BDF8"
                              strokeWidth="1.5"
                              strokeDasharray="6 6"
                            />
                          )}
                        </svg>
                      </>
                    )}

                    {/* Click Ripple Burst Shockwave */}
                    {isClicking && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-2 border-[3px] animate-stage-burst ${
                          isBossNode
                            ? 'rotate-45 rounded-xl border-rose-300 shadow-[0_0_24px_rgba(251,113,133,0.95)]'
                            : 'rounded-full border-amber-200 shadow-[0_0_24px_rgba(253,224,71,0.95)]'
                        }`}
                      />
                    )}

                    {/* Redesigned Arcane Waystone Emblem / Winged Horned Boss War-Shield */}
                    <div
                      className={`relative flex items-center justify-center font-mono-num font-black transition-transform duration-200 group-hover:scale-110 ${
                        isBossNode
                          ? 'w-12 h-12 sm:w-14 sm:h-14 text-[13px] sm:text-[15px]'
                          : 'w-9 h-9 sm:w-10.5 sm:h-10.5 text-[11.5px] sm:text-[13px]'
                      } ${
                        isSelected
                          ? 'scale-115 drop-shadow-[0_0_18px_rgba(251,191,36,0.95)]'
                          : isFrontier
                          ? isBossNode
                            ? 'drop-shadow-[0_0_16px_rgba(244,63,94,0.85)]'
                            : 'drop-shadow-[0_0_14px_rgba(251,191,36,0.68)]'
                          : 'drop-shadow-[0_5px_10px_rgba(0,0,0,0.85)]'
                      }`}
                    >
                      <svg
                        viewBox="0 0 64 64"
                        className="absolute inset-0 w-full h-full overflow-visible"
                        aria-hidden="true"
                      >
                        {isBossNode ? (
                          <>
                            {/* Swept Dragon Wings Flanking the War-Shield */}
                            <path
                              d="M14 21 L-7 11 L0 23 L-9 27 L3 33 L-3 40 L16 42 Z"
                              fill={isSelected ? '#B45309' : cleared ? '#064E3B' : '#4C0519'}
                              stroke={
                                isSelected
                                  ? 'url(#bossGoldBezelGrad)'
                                  : cleared
                                  ? 'url(#bossEmeraldBezelGrad)'
                                  : 'url(#bossRubyBezelGrad)'
                              }
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M12 26 L-3 15 M11 31 L-5 27"
                              fill="none"
                              stroke={innerAccent}
                              strokeWidth="0.9"
                              strokeLinecap="round"
                            />
                            <path
                              d="M50 21 L71 11 L64 23 L73 27 L61 33 L67 40 L48 42 Z"
                              fill={isSelected ? '#B45309' : cleared ? '#064E3B' : '#4C0519'}
                              stroke={
                                isSelected
                                  ? 'url(#bossGoldBezelGrad)'
                                  : cleared
                                  ? 'url(#bossEmeraldBezelGrad)'
                                  : 'url(#bossRubyBezelGrad)'
                              }
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M52 26 L67 15 M53 31 L69 27"
                              fill="none"
                              stroke={innerAccent}
                              strokeWidth="0.9"
                              strokeLinecap="round"
                            />
                            {/* Sweeping Demon/Dragon Horns + Central Crown Crest */}
                            <path
                              d="M21 11 Q12 -1 17 -6 Q22 2 26 8 Z"
                              fill="url(#bossGoldBezelGrad)"
                              stroke="#090D16"
                              strokeWidth="1.4"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M43 11 Q52 -1 47 -6 Q42 2 38 8 Z"
                              fill="url(#bossGoldBezelGrad)"
                              stroke="#090D16"
                              strokeWidth="1.4"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M24 9 L27 0.5 L32 4.5 L37 0.5 L40 9 Z"
                              fill={
                                isSelected
                                  ? '#FEF08A'
                                  : cleared
                                  ? '#34D399'
                                  : '#FB7185'
                              }
                              stroke="#090D16"
                              strokeWidth="1.4"
                              strokeLinejoin="round"
                            />
                            {/* Main Armored Kite-Diamond Boss Shield */}
                            <path
                              d="M32 4 L53 18 L47 45 L32 60 L17 45 L11 18 Z"
                              fill={
                                isSelected
                                  ? 'url(#bossSealSelectedGrad)'
                                  : cleared
                                  ? 'url(#bossSealClearedGrad)'
                                  : 'url(#bossSealUnlockedGrad)'
                              }
                              stroke={
                                isSelected
                                  ? '#FFFFFF'
                                  : cleared
                                  ? 'url(#bossEmeraldBezelGrad)'
                                  : 'url(#bossRubyBezelGrad)'
                              }
                              strokeWidth="2.8"
                              strokeLinejoin="round"
                            />
                            {/* Inner Recessed Diamond Plate & Specular Gleam */}
                            <path
                              d="M32 10.5 L47 21 L42 42 L32 53 L22 42 L17 21 Z"
                              fill="rgba(9,13,22,0.32)"
                              stroke={innerAccent}
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M32 6 L49 18 L32 15.5 L15 18 Z"
                              fill="rgba(255,255,255,0.2)"
                            />
                            {/* Crown Gem & Fang Shoulder Studs */}
                            <polygon
                              points="32,7.5 34.8,10.5 32,13.5 29.2,10.5"
                              fill={isSelected ? '#FFFFFF' : cleared ? '#A7F3D0' : '#FDE047'}
                              stroke="#090D16"
                              strokeWidth="0.9"
                            />
                            <polygon points="12.5,20 15,21.5 13,24" fill="#FDE68A" />
                            <polygon points="51.5,20 49,21.5 51,24" fill="#FDE68A" />
                            {/* Top & Bottom Route Connector Sockets */}
                            <polygon points="32,1 35,4 32,7 29,4" fill={socketColor} stroke="#0F172A" strokeWidth="1.3" />
                            <polygon points="32,57 35,60 32,63 29,60" fill={socketColor} stroke="#0F172A" strokeWidth="1.3" />
                          </>
                        ) : (
                          <>
                            {/* Arcane Runic Shield-Octagon Waystone */}
                            <polygon
                              points="32,4 54,16 58,34 46,53 32,60 18,53 6,34 10,16"
                              fill={coreFill}
                              stroke={bezelStroke}
                              strokeWidth="3"
                              strokeLinejoin="round"
                            />
                            <polygon
                              points="32,11 48,20 50,33 41,47 32,52 23,47 14,33 16,20"
                              fill="rgba(255,255,255,0.07)"
                              stroke={innerAccent}
                              strokeWidth="1.4"
                            />
                            <polygon
                              points="32,6 51,17 32,15 13,17"
                              fill="rgba(255,255,255,0.16)"
                            />
                            {/* Exact Top & Bottom Route Connector Sockets */}
                            <circle cx="32" cy="4" r="2.8" fill={socketColor} stroke="#0F172A" strokeWidth="1.3" />
                            <circle cx="32" cy="60" r="2.8" fill={socketColor} stroke="#0F172A" strokeWidth="1.3" />
                          </>
                        )}
                      </svg>

                      <span
                        className={`relative z-10 tabular-nums tracking-tight ${
                          isSelected
                            ? 'text-slate-950 font-black [text-shadow:0_1px_0_rgba(255,255,255,0.5)]'
                            : cleared
                            ? 'text-emerald-100 font-black [text-shadow:0_2px_4px_rgba(0,0,0,0.9)]'
                            : 'text-amber-100 font-black [text-shadow:0_2px_4px_rgba(0,0,0,0.95)]'
                        }`}
                      >
                        {stage.order}
                      </span>

                      {cleared && (
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1 -right-1 z-20 w-3.5 h-3.5 rounded-full bg-emerald-300 border border-slate-950 flex items-center justify-center text-slate-950 shadow"
                        >
                          <Check size={8} strokeWidth={3.6} />
                        </span>
                      )}
                    </div>

                    <span
                      className={`pointer-events-none absolute top-full mt-1 left-1/2 -translate-x-1/2 max-w-[126px] sm:max-w-none truncate text-[9.5px] sm:text-[10.5px] font-bold whitespace-nowrap px-1.5 py-0.5 rounded-md transition-all ${
                        isSelected || isFrontier || isBossNode
                          ? isBossNode
                            ? 'opacity-100 text-rose-100 bg-[#1A0810]/90 border border-rose-400/50'
                            : 'opacity-100 text-amber-100 bg-[#0A0F1A]/88 border border-amber-400/40'
                          : 'opacity-0 group-hover:opacity-100 text-white bg-[#0A0F1A]/90 border border-white/15'
                      }`}
                      style={{
                        textShadow: '0 1px 4px rgba(0,0,0,1)',
                      }}
                    >
                      {isBossNode && (
                        <Crown
                          size={10}
                          className="inline-block text-amber-300 shrink-0 me-1 -mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      {sInfo.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Viewport-locked Ambient Wind & Motes so scrolling 6400px map never re-rasters animated particles */}
        <AmbientBackdrop variant="map" />

        {/* Fixed Top Scroll Direction Hint Header Overlay */}
        {!selectedStage && (
          <div
            dir={lang === 'en' ? 'ltr' : 'rtl'}
            className="pointer-events-none absolute top-2 inset-x-2 z-[24] flex items-center justify-start gap-2 gpu-layer"
          >
            <div className="max-w-full px-2.5 py-1 rounded-lg bg-[#090D16]/90 border border-white/10 text-[9.5px] sm:text-[11px] font-bold text-amber-200 flex items-center gap-1.5 shadow-lg">
              <ArrowUp size={12} className="text-amber-300 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {tr(
                  lang,
                  'برای مراحل بالاتر (۱ تا ۱۰۰) نقشه را به بالا اسکرول کنید',
                  'Scroll up for higher stages (1 → 100)'
                )}
              </span>
            </div>
          </div>
        )}

        {/* Fog Toast Banner when tapping a locked stage */}
        {lockedToast && !selectedStage && (
          <div
            dir={lang === 'en' ? 'ltr' : 'rtl'}
            className="absolute top-11 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-1rem)] px-3 py-1.5 rounded-xl bg-slate-900/95 border border-slate-300/35 text-slate-100 text-[11px] sm:text-xs font-bold flex items-center gap-2 shadow-xl text-center"
          >
            <CloudFog size={15} className="text-slate-300 shrink-0" aria-hidden="true" />
            <span>{lockedToast}</span>
          </div>
        )}

        {/* In-Map Bottom Overlay: Bottom-Left Guidebook & Peak Shortcut + Campaign & Squad Dock */}
        {!selectedStage && (
          <div
            dir="ltr"
            className="pointer-events-none absolute bottom-2 inset-x-2 sm:inset-x-3 z-[25] flex flex-col-reverse sm:flex-row sm:items-end sm:justify-between gap-1.5 gpu-layer"
          >
            {/* Bottom-Left: Boss Guidebook, Gold Mine & Peak 70 */}
            <div
              dir={lang === 'en' ? 'ltr' : 'rtl'}
              className="pointer-events-auto self-start flex flex-wrap items-center gap-1.5 shrink-0"
            >
              {onOpenBossGuide && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    onOpenBossGuide();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#090D16]/94 hover:bg-[#141D2F] border border-rose-400/45 text-[10.5px] sm:text-[11px] font-bold text-rose-200 flex items-center gap-1.5 shadow-xl cursor-pointer whitespace-nowrap"
                >
                  <BookOpen size={12} className="text-rose-300 shrink-0" aria-hidden="true" />
                  <span>{tr(lang, 'کتاب باس‌ها', 'Boss Guide')}</span>
                  <span className="font-mono-num text-[9.5px] text-amber-300">
                    {bossStages.filter((bs) => isStageUnlocked(bs)).length}/{bossStages.length}
                  </span>
                </button>
              )}
              {onOpenMine && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playSectionEnter('mine');
                    onOpenMine();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#090D16]/94 hover:bg-[#1E1A0E] border border-amber-400/50 text-[10.5px] sm:text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5 shadow-xl cursor-pointer whitespace-nowrap"
                >
                  <Pickaxe size={12} className="text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{tr(lang, 'معدن طلا', 'Gold Mine')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => scrollToStageOrder(CAMPAIGN_STAGES.length)}
                className="px-2.5 py-1.5 rounded-xl bg-[#090D16]/94 hover:bg-[#141D2F] border border-amber-400/40 text-[10.5px] sm:text-[11px] font-bold text-amber-300 flex items-center gap-1 shadow-xl cursor-pointer whitespace-nowrap"
              >
                <Crown size={12} aria-hidden="true" />
                <span>{tr(lang, `قله ${CAMPAIGN_STAGES.length}`, `Peak ${CAMPAIGN_STAGES.length}`)}</span>
              </button>
            </div>

            <div
              dir={lang === 'en' ? 'ltr' : 'rtl'}
              className="pointer-events-auto self-center sm:self-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-3 py-1.5 rounded-xl bg-[#090D16]/92 border border-white/15 text-[11px] shadow-2xl"
            >
              <span className="font-extrabold text-amber-300 flex items-center gap-1">
                <Swords size={13} aria-hidden="true" />
                <span>{tr(lang, '۱۰۰ مرحله · ۲۰ باس', '100 Stages · 20 Bosses')}</span>
              </span>
              <span className="font-mono-num px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                {clearedCount}/{CAMPAIGN_STAGES.length} {tr(lang, 'فتح شده', 'Cleared')}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  scrollToStageOrder(frontierStage.order);
                }}
                className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/35 text-[10.5px] font-bold text-amber-200 border border-amber-400/40 flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Crosshair size={11} aria-hidden="true" />
                <span>
                  {tr(lang, `مرحله ${frontierStage.order}`, `Stage ${frontierStage.order}`)}
                </span>
              </button>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5 font-mono-num">
                <span className="text-slate-300">
                  {tr(lang, `تیم ${deployedHeroes.length}/${unlockedSlots}:`, `Squad ${deployedHeroes.length}/${unlockedSlots}:`)}
                </span>
                <span className="font-extrabold text-amber-300">
                  {squadPower.toLocaleString('en-US')}
                </span>
                {activeSynergyList.map((syn) => {
                  const em = ELEMENT_META[syn.element];
                  return (
                    <span
                      key={syn.element}
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${em.colorText}`}
                      style={{
                        backgroundColor: `${em.hex}1A`,
                        borderColor: `${em.hex}55`,
                      }}
                    >
                      <ElementIcon element={syn.element} size={10} />
                      <span>+{syn.totalBonusPct}%</span>
                    </span>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('barracks')}
                className="px-2 py-0.5 rounded-md bg-[#1A2234] hover:bg-[#232E45] text-[10.5px] font-bold text-cyan-300 border border-cyan-400/30 whitespace-nowrap cursor-pointer"
              >
                {tr(lang, 'چیدمان تیم', 'Formation')}
              </button>
            </div>
          </div>
        )}

        {/* Compact Stage Briefing & Battle Launch Popup Directly ON TOP OF THE MAP */}
        {selectedStage &&
          isStageUnlocked(selectedStage) &&
          (() => {
            const sInfo = getStageInfo(selectedStage, lang);
            const isCleared = save.clearedStageIds.includes(selectedStage.id);
            const effectiveRewards = getEffectiveStageRewards(
              selectedStage,
              isCleared,
              save.clan.level
            );
            const enoughPower = squadPower >= selectedStage.recommendedPower;
            const isBossBriefing = Boolean(
              selectedStage.isBossStage || selectedStage.order % 5 === 0
            );

            return (
              <div
                dir={lang === 'en' ? 'ltr' : 'rtl'}
                onClick={() => setSelectedStageId(null)}
                className="absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-4 bg-black/55 backdrop-blur-[2px]"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`animate-modal-pop w-full max-w-md rounded-2xl bg-[#111622]/95 border shadow-2xl p-3 sm:p-4 space-y-2.5 sm:space-y-3 max-h-[90dvh] overflow-y-auto ${
                    isBossBriefing ? 'border-rose-400/60' : 'border-amber-400/50'
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-amber-300">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/35 font-mono-num">
                          {tr(lang, `مرحله ${selectedStage.order}`, `Stage ${selectedStage.order}`)}
                        </span>
                        {isBossBriefing && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 text-rose-200 flex items-center gap-1">
                            <Crown size={10} aria-hidden="true" />
                            <span>{tr(lang, 'باس اختصاصی', 'Unique Boss')}</span>
                          </span>
                        )}
                        <span className="text-slate-300">{sInfo.region}</span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="font-mono-num text-cyan-300">
                          {tr(lang, `${selectedStage.waves.length} موج`, `${selectedStage.waves.length} Waves`)}
                        </span>
                        {isCleared && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            {tr(lang, 'فتح شده (تکرار)', 'Cleared (Replay)')}
                          </span>
                        )}
                      </div>
                      <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                        {sInfo.name}
                      </h2>
                      <p className="text-[11px] text-slate-300 line-clamp-2">
                        {sInfo.desc}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedStageId(null)}
                      className="p-1.5 rounded-lg bg-[#1A2233] border border-white/10 text-slate-400 hover:text-white cursor-pointer shrink-0"
                      aria-label={tr(lang, 'بستن', 'Close')}
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {/* Compact Rewards + Recommended Power Strip */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-1.5 text-center font-mono-num">
                      <div className="p-1.5 rounded-lg bg-[#0B0F17] border border-white/5">
                        <div className="text-[9px] text-slate-400">
                          {tr(lang, 'قدرت لازم', 'Power')}
                        </div>
                        <div
                          className={`text-xs font-extrabold mt-0.5 ${
                            enoughPower ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {selectedStage.recommendedPower.toLocaleString('en-US')}
                        </div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-[#0B0F17] border border-white/5">
                        <div className="text-[9px] text-slate-400">{tr(lang, 'سکه', 'Coins')}</div>
                        <div className="text-xs font-extrabold text-amber-300 mt-0.5">
                          +{effectiveRewards.coins.toLocaleString('en-US')}
                        </div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-[#0B0F17] border border-white/5">
                        <div className="text-[9px] text-slate-400">{tr(lang, 'الماس', 'Gems')}</div>
                        <div
                          className={`text-xs font-extrabold mt-0.5 ${
                            effectiveRewards.gems > 0 ? 'text-sky-300' : 'text-slate-500'
                          }`}
                        >
                          {effectiveRewards.gems > 0
                            ? `+${effectiveRewards.gems.toLocaleString('en-US')}`
                            : '0'}
                        </div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-[#0B0F17] border border-white/5">
                        <div className="text-[9px] text-slate-400">{tr(lang, 'تجربه کلن', 'Clan XP')}</div>
                        <div className="text-xs font-extrabold text-emerald-400 mt-0.5">
                          +{effectiveRewards.clanXp.toLocaleString('en-US')}
                        </div>
                      </div>
                    </div>
                    {isCleared && (
                      <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/25 text-[10px] font-semibold text-amber-200/95 text-center">
                        {tr(
                          lang,
                          'تکرار مرحله فتح‌شده: بدون الماس · ۱/۳ سکه و ۱/۵ تجربه کلن',
                          'Replay Stage: 0 Gems · 1/3 Coins & 1/5 Clan XP'
                        )}
                      </div>
                    )}
                  </div>

                  {/* Compact Final Wave Enemies + Chimera Boss + Shard Drop Chips */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold text-cyan-300">
                      {tr(lang, 'دشمنان موج پایانی و دراپ نشان:', 'Final Wave Enemies & Drops:')}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedStage.waves[selectedStage.waves.length - 1].map(
                        (sp, i) => {
                          const tpl = CHARACTER_MAP[sp.templateKey];
                          if (!tpl) return null;
                          const chimera = sp.chimeraFormId
                            ? resolveChimeraById(sp.chimeraFormId)
                            : undefined;
                          const isBossChip = Boolean(sp.isBoss || tpl.isBoss);
                          const displayName = chimera
                            ? chimera.nameFa
                            : getCharName(tpl, lang);

                          const finalWaveCount = selectedStage.waves.length;
                          const previewLv = getStageEnemyLevel(
                            selectedStage.order,
                            finalWaveCount - 1,
                            finalWaveCount,
                            isBossChip,
                            Boolean(chimera)
                          );

                          return (
                            <div
                              key={`${sp.templateKey}-${sp.chimeraFormId || 'base'}-${i}`}
                              className={`flex items-center gap-1.5 sm:gap-2 text-[11px] rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 border ${
                                isBossChip
                                  ? 'bg-rose-950/55 border-rose-400/50 text-amber-100'
                                  : chimera
                                  ? 'bg-violet-950/45 border-fuchsia-400/40 text-fuchsia-100'
                                  : 'bg-[#0B0F17] border-white/10 text-slate-200'
                              }`}
                            >
                              <FullBodySprite
                                src={chimera?.fullBodyUrl || tpl.fullBodyUrl}
                                spriteCrop={chimera?.spriteCrop || tpl.spriteCrop}
                                templateKey={tpl.key}
                                chimeraFormId={chimera?.id}
                                nameFa={displayName}
                                element={tpl.element}
                                facing="left"
                                className={
                                  isBossChip
                                    ? 'w-14 h-14 sm:w-20 sm:h-20 shrink-0'
                                    : 'w-11 h-11 sm:w-14 sm:h-14 shrink-0'
                                }
                              />
                              <div className="leading-tight">
                                <div className="font-bold text-white text-[10px] flex items-center gap-1">
                                  {isBossChip && (
                                    <Crown size={10} className="text-amber-300 shrink-0" aria-hidden="true" />
                                  )}
                                  <span>{displayName}</span>
                                </div>
                                <div className="text-[9px] text-cyan-300 font-mono-num">
                                  Lv.{previewLv} · {tpl.geneDropChance}% · {tpl.attackIntervalSec}s
                                </div>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* Power Warning if Under-powered */}
                  {!enoughPower && deployedHeroes.length > 0 && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-400/25 text-[11px] text-rose-200 flex items-center gap-1.5">
                      <AlertTriangle size={13} className="text-rose-300 shrink-0" aria-hidden="true" />
                      <span>
                        {tr(
                          lang,
                          'قدرت تیم کمی کمتر از سطح پیشنهادی است؛ ارتقاء قهرمانان کمک می‌کند.',
                          'Squad power is below recommended; hero upgrades can help.'
                        )}
                      </span>
                    </div>
                  )}

                  {/* Start Battle Button Right Inside On-Map Popup */}
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => startStage(selectedStage)}
                      disabled={deployedHeroes.length === 0}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-45 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                      <Swords size={16} aria-hidden="true" />
                      <span>
                        {deployedHeroes.length === 0
                          ? tr(lang, 'ابتدا قهرمانی در پادگان بچینید', 'Deploy Heroes in Formation First')
                          : tr(lang, 'شروع نبرد', 'Start Battle')}
                      </span>
                    </button>
                    {deployedHeroes.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onNavigateView('barracks')}
                        className="px-3 py-2.5 rounded-xl bg-[#1A2234] text-amber-300 border border-amber-400/35 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {tr(lang, 'پادگان', 'Formation')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
      </div>
    );
  }

  // === REAL-TIME 6v6 ARENA ===
  const playerFront = combatants.filter(
    (c) => c.side === 'player' && c.position === 'front'
  );
  const playerBack = combatants.filter(
    (c) => c.side === 'player' && c.position === 'back'
  );
  const enemyFront = combatants.filter(
    (c) => c.side === 'enemy' && c.position === 'front'
  );
  const enemyBack = combatants.filter(
    (c) => c.side === 'enemy' && c.position === 'back'
  );
  const maxColStack = Math.max(
    playerFront.length,
    playerBack.length,
    enemyFront.length,
    enemyBack.length,
    1
  );
  const denseStack = maxColStack >= 3;
  const arenaTheme = getArenaThemeForStage(activeStage?.order || 1);

  const renderArenaUnit = (
    unit: Combatant,
    rowIdx = 0,
    _colTotal = 1,
    isSplitCluster = false
  ) => {
    const isPlayer = unit.side === 'player';
    const isPendingDeath = pendingDeathUidSet.has(unit.uid);
    const hpRatio = unit.hp / Math.max(1, unit.maxHp);
    const damageStage: DamageStage =
      (!unit.alive || unit.hp <= 0) && !isPendingDeath
        ? 4
        : !unit.alive || unit.hp <= 0 || hpRatio <= 0.25
        ? 3
        : hpRatio <= 0.5
        ? 2
        : hpRatio <= 0.75
        ? 1
        : 0;

    const remainingAttackSec = Math.max(0, unit.attackIntervalSec - unit.attackTimerSec);
    const attackPct = Math.min(
      100,
      Math.round((unit.attackTimerSec / Math.max(0.1, unit.attackIntervalSec)) * 100)
    );
    const slot1Ready =
      isPlayer &&
      unit.alive &&
      unit.skillUnlocked &&
      unit.skillCooldownSec <= 0 &&
      unit.mp >= unit.uniqueSkill.manaCost;
    const slot2Ready =
      isPlayer &&
      unit.alive &&
      unit.skillUnlocked &&
      Boolean(unit.secondarySkill) &&
      (unit.secondarySkillCooldownSec ?? 0) <= 0 &&
      unit.mp >= unit.secondarySkill!.manaCost;
    const skillReady = slot1Ready || slot2Ready;
    const mpChargePct = Math.min(
      100,
      Math.round((unit.mp / Math.max(1, unit.uniqueSkill.manaCost)) * 100)
    );
    const isHit = hitUidSet.has(unit.uid);
    const uPhase = attackPhaseMap[unit.uid] || 'idle';
    const unitFloats = floatingTexts.filter((f) => f.targetUid === unit.uid);

    // Proportioned cleanly for narrow phones (360px+), tablets (sm/md), short landscape, and desktops
    const spriteSize = unit.isBoss
      ? denseStack
        ? 'w-20 h-20 min-[390px]:w-24 min-[390px]:h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 lg:w-40 lg:h-40 xl:w-44 xl:h-44 short-h:w-15 short-h:h-15'
        : 'w-24 h-24 min-[390px]:w-28 min-[390px]:h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 lg:w-44 lg:h-44 xl:w-48 xl:h-48 short-h:w-18 short-h:h-18'
      : isSplitCluster
      ? 'w-13 h-13 min-[390px]:w-15 min-[390px]:h-15 sm:w-20 sm:h-20 md:w-23 md:h-23 lg:w-24 lg:h-24 short-h:w-11 short-h:h-11'
      : denseStack
      ? 'w-14 h-14 min-[390px]:w-16 min-[390px]:h-16 sm:w-23 sm:h-23 md:w-26 md:h-26 lg:w-28 lg:h-28 xl:w-30 xl:h-30 short-h:w-12 short-h:h-12'
      : 'w-18 h-18 min-[390px]:w-21 min-[390px]:h-21 sm:w-28 sm:h-28 md:w-31 md:h-31 lg:w-34 lg:h-34 xl:w-36 xl:h-36 short-h:w-15 short-h:h-15';

    const hpBarColor =
      damageStage === 3
        ? 'bg-rose-600 animate-pulse'
        : damageStage === 2
        ? 'bg-amber-500'
        : isPlayer
        ? 'bg-emerald-500'
        : 'bg-rose-500';

    const spriteDepthZClass =
      uPhase === 'strike'
        ? 'z-25'
        : uPhase === 'windup' || isHit
        ? 'z-20'
        : rowIdx >= 2
        ? 'z-[15]'
        : 'z-10';

    const canSelectEnemyTarget = !isPlayer && unit.alive && phase === 'PLAYING';
    const isPriorityTarget = !isPlayer && unit.alive && priorityTargetUid === unit.uid;

    const handleTogglePriorityTarget = () => {
      if (!canSelectEnemyTarget) return;
      soundFx.playUiClick();
      setPriorityTargetUid((prev) => {
        const nextVal = prev === unit.uid ? null : unit.uid;
        priorityTargetUidRef.current = nextVal;
        return nextVal;
      });
    };

    return (
      <div
        key={unit.uid}
        dir={lang === 'en' ? 'ltr' : 'rtl'}
        className="relative shrink-0 flex flex-col items-center transition-opacity duration-200"
      >
        {/* Floating Damage / Skill / Gene Drop Popups */}
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center">
          {unitFloats.map((fl) => (
            <span
              key={fl.id}
              dir={/^[-+\d]/.test(fl.text) ? 'ltr' : undefined}
              className={`animate-float-dmg text-xs sm:text-sm font-extrabold whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                fl.tone === 'gene'
                  ? 'text-cyan-300 text-sm sm:text-base'
                  : fl.tone === 'crit'
                  ? 'text-amber-300 text-sm sm:text-base'
                  : fl.tone === 'heal'
                  ? 'text-emerald-300'
                  : fl.tone === 'shield'
                  ? 'text-sky-300'
                  : fl.tone === 'status'
                  ? 'text-yellow-200 text-[11px] sm:text-xs'
                  : 'text-white'
              }`}
            >
              {fl.text}
            </span>
          ))}
        </div>

        {/* Priority Attack Lock Badge on Focused Enemy */}
        {isPriorityTarget && (
          <div className="pointer-events-none relative z-30 mb-0.5 px-1.5 py-0.5 rounded bg-rose-600 border border-amber-300 text-[8.5px] sm:text-[9px] font-black text-white flex items-center gap-1 shadow-[0_0_12px_rgba(244,63,94,0.85)] whitespace-nowrap">
            <Crosshair size={9} className="text-amber-200 shrink-0" aria-hidden="true" />
            <span>{tr(lang, 'اولویت حمله', 'TARGET')}</span>
          </div>
        )}

        {/* Overhead Status & Small Skill Charge Card (Stays above lunging sprites at z-30) */}
        <div
          role={skillReady || canSelectEnemyTarget ? 'button' : undefined}
          tabIndex={skillReady || canSelectEnemyTarget ? 0 : undefined}
          onClick={() => {
            if (skillReady) handleManualSkillCast(unit.uid);
            else if (canSelectEnemyTarget) handleTogglePriorityTarget();
          }}
          onKeyDown={(e) => {
            if (skillReady && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleManualSkillCast(unit.uid);
            } else if (canSelectEnemyTarget && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleTogglePriorityTarget();
            }
          }}
          className={`relative z-30 mb-0.5 px-1 py-0.5 sm:px-1.5 sm:py-0.5 rounded-lg border ${
            isSplitCluster
              ? 'w-[56px] min-[390px]:w-[64px] sm:w-[86px] lg:w-[98px]'
              : 'w-[68px] min-[390px]:w-[78px] sm:w-[98px] lg:w-[108px] short-h:w-[74px]'
          } text-start transition-all ${
            !unit.alive
              ? 'opacity-45 bg-[#090C12]/70 border-rose-900/40'
              : isPriorityTarget
              ? 'bg-[#280B14]/95 border-rose-400 ring-2 ring-amber-300/80 shadow-[0_0_16px_rgba(244,63,94,0.65)] cursor-pointer'
              : skillReady
              ? 'bg-[#1D1708]/95 border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.55)] cursor-pointer'
              : canSelectEnemyTarget
              ? 'bg-[#090C12]/85 border-white/10 hover:border-rose-400/65 cursor-pointer'
              : damageStage === 3
              ? 'bg-[#1F0B10]/90 border-rose-500/60'
              : 'bg-[#090C12]/85 border-white/10'
          }`}
        >
          {/* Hero Name + Unit Level & HP */}
          <div className="flex items-center justify-between gap-1 text-[8.5px] sm:text-[9.5px]">
            <span
              className={`truncate flex items-center gap-0.5 transition-all ${
                !unit.alive
                  ? 'line-through text-slate-400'
                  : skillReady
                  ? 'font-black text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                  : unit.isBoss
                  ? 'font-black text-amber-200'
                  : 'font-bold text-white'
              }`}
            >
              {unit.isBoss && (
                <Crown size={10} className="text-amber-300 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {unit.mutationTraits?.chimeraFormId || lang === 'fa'
                  ? unit.nameFa
                  : getCharName(unit.templateKey, lang, unit.nameFa)}
              </span>
            </span>
            <span className="font-mono-num shrink-0 text-[8px] sm:text-[8.5px] text-amber-300">
              {unit.alive
                ? unit.level || unit.enemyLevel
                  ? `Lv.${unit.level ?? unit.enemyLevel}`
                  : unit.hp
                : tr(lang, 'افتاده', 'KO')}
            </span>
          </div>

          {/* HP Bar + Compact HP Readout */}
          <div className="flex items-center gap-1 mt-0.5">
            <div className="flex-1 h-1.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${hpBarColor}`}
                style={{
                  width: `${Math.max(0, Math.min(100, hpRatio * 100))}%`,
                }}
              />
            </div>
            {unit.alive && (
              <span
                dir="ltr"
                className="text-[7.5px] sm:text-[8px] font-mono-num text-slate-200 leading-none tabular-nums shrink-0"
              >
                {unit.hp >= 10000 ? `${(unit.hp / 1000).toFixed(1)}k` : unit.hp}
              </span>
            )}
          </div>

          {unit.alive && (
            <>
              {/* Individual Attack Timer Bar (Live Countdown) */}
              <div className="flex items-center gap-1 mt-0.5">
                <div className="flex-1 h-1 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-75"
                    style={{ width: `${attackPct}%` }}
                  />
                </div>
                <span
                  dir="ltr"
                  className="text-[8.5px] font-mono-num text-amber-300 leading-none tabular-nums"
                >
                  {remainingAttackSec.toFixed(1)}s
                </span>
              </div>

              {/* Small Overhead Skill Charge Indicator (only when Lv 5+ skill is unlocked) */}
              {isPlayer && unit.skillUnlocked && (() => {
                const minCd = unit.secondarySkill
                  ? Math.min(unit.skillCooldownSec, unit.secondarySkillCooldownSec ?? 0)
                  : unit.skillCooldownSec;
                return (
                  <div className="mt-0.5 flex items-center gap-1">
                    <div className="flex-1 h-1 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-100 ${
                          skillReady
                            ? 'bg-gradient-to-r from-amber-300 to-yellow-200'
                            : 'bg-sky-400'
                        }`}
                        style={{ width: `${skillReady ? 100 : mpChargePct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[8px] font-extrabold leading-none shrink-0 font-mono-num ${
                        skillReady
                          ? 'text-amber-300 animate-pulse'
                          : minCd > 0
                          ? 'text-slate-400'
                          : 'text-sky-300'
                      }`}
                    >
                      {skillReady
                        ? tr(lang, '⚡آماده', '⚡RDY')
                        : minCd > 0
                        ? `${minCd.toFixed(1)}s`
                        : `${mpChargePct}%`}
                    </span>
                  </div>
                );
              })()}

              {(unit.shield > 0 || unit.statuses.length > 0) && (
                <div className="flex items-center flex-wrap gap-1 mt-0.5 text-[8.5px]">
                  {unit.shield > 0 && (
                    <span className="text-cyan-300 flex items-center gap-0.5">
                      <Shield size={8} aria-hidden="true" />
                      {unit.shield}
                    </span>
                  )}
                  {unit.statuses.slice(0, 2).map((st, idx) => (
                    <span
                      key={`${st.type}-${idx}`}
                      className={
                        STATUS_META[st.type].isPositive
                          ? 'text-cyan-300'
                          : 'text-amber-300'
                      }
                    >
                      {getStatusLabel(st.type, lang, STATUS_META[st.type].shortFa)}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Grounded Full-Body Sprite with Progressive 3-Stage Wounds & Fallen Corpse Art */}
        <div
          data-combat-uid={unit.uid}
          onClick={canSelectEnemyTarget ? handleTogglePriorityTarget : undefined}
          title={
            canSelectEnemyTarget
              ? tr(
                  lang,
                  isPriorityTarget
                    ? 'لغو اولویت حمله روی این دشمن'
                    : 'کلیک کنید تا قهرمانان ابتدا به این دشمن حمله کنند',
                  isPriorityTarget
                    ? 'Clear focus target'
                    : 'Click to prioritize attacking this enemy'
                )
              : undefined
          }
          className={`relative ${spriteDepthZClass} flex flex-col items-center shrink-0 ${
            canSelectEnemyTarget ? 'cursor-pointer' : ''
          }`}
        >
          {unit.alive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-[78%] h-2.5 sm:h-3 rounded-full bg-black/50 blur-[3px]"
            />
          )}
          {isPriorityTarget && unit.alive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-[90%] h-4 rounded-full bg-rose-500/25 border-2 border-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.8)] animate-pulse"
            />
          )}
          {skillReady && unit.alive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-[84%] h-4 rounded-full bg-amber-400/25 border border-amber-300/75 shadow-[0_0_14px_rgba(251,191,36,0.6)] animate-pulse"
            />
          )}
          <FullBodySprite
            src={unit.fullBodyUrl}
            spriteCrop={unit.spriteCrop}
            templateKey={unit.templateKey}
            chimeraFormId={unit.mutationTraits?.chimeraFormId}
            nameFa={unit.nameFa}
            element={unit.element}
            mutationTraits={unit.mutationTraits}
            attackStyle={unit.attackStyle}
            attackPhase={uPhase}
            activeActionKind={attackKindMap[unit.uid] || 'attack'}
            facing={isPlayer ? 'right' : 'left'}
            attackDirection={isPlayer ? 'right' : 'left'}
            isHitFlash={isHit}
            damageStage={damageStage}
            articulate={true}
            strikeOffset={strikeOffsetMap[unit.uid]}
            className={spriteSize}
          />
        </div>
      </div>
    );
  };

  const renderFormationColumn = (units: Combatant[]) => {
    // Auto-split heavy lines (4-6 heroes in one row) into two grounded clusters with positive vertical gaps so sprites never overlap stat bars
    if (units.length >= 4) {
      const half = Math.ceil(units.length / 2);
      const upperCluster = units.slice(0, half);
      const lowerCluster = units.slice(half);
      return (
        <div className="flex items-end justify-center gap-0.5 sm:gap-2">
          <div className="flex flex-col items-center justify-end gap-1 sm:gap-1.5 short-h:gap-0.5">
            {upperCluster.map((u, i) => renderArenaUnit(u, i, upperCluster.length, true))}
          </div>
          <div className="flex flex-col items-center justify-end gap-1 sm:gap-1.5 short-h:gap-0.5">
            {lowerCluster.map((u, i) => renderArenaUnit(u, i, lowerCluster.length, true))}
          </div>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-end gap-1 sm:gap-1.5 short-h:gap-0.5">
        {units.map((u, i) => renderArenaUnit(u, i, units.length, false))}
      </div>
    );
  };

  const nextCampaignStage = activeStage
    ? CAMPAIGN_STAGES.find((s) => s.order === activeStage.order + 1) || null
    : null;

  const unlockedSkillHeroes = combatants.filter(
    (c) => c.side === 'player' && c.skillUnlocked
  );
  const skillGridColsClass =
    unlockedSkillHeroes.length <= 1
      ? 'grid-cols-1'
      : unlockedSkillHeroes.length === 2
      ? 'grid-cols-2'
      : unlockedSkillHeroes.length === 3
      ? 'grid-cols-3'
      : unlockedSkillHeroes.length === 4
      ? 'grid-cols-2'
      : 'grid-cols-3';

  return (
    <div
      ref={arenaContainerRef}
      className={`relative w-full h-full overflow-hidden sm:rounded-2xl border border-amber-400/20 bg-[#070A12] shadow-2xl flex flex-col justify-between ${
        arenaShake ? 'animate-hit-shake' : ''
      }`}
    >
      {/* Dynamic Per-5-Stage Battlefield Backdrop */}
      <img
        key={arenaTheme.key}
        src={arenaTheme.imageUrl}
        alt={tr(lang, `میدان نبرد: ${arenaTheme.nameFa}`, `Battle Arena: ${arenaTheme.nameEn}`)}
        loading="eager"
        decoding="sync"
        referrerPolicy="no-referrer"
        className={`animate-bg-breeze absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none ${
          arenaTheme.imgFilterClass || ''
        }`}
      />
      <div className={`absolute inset-0 ${arenaTheme.scrimClass} pointer-events-none`} />
      <div className={`absolute inset-x-0 bottom-0 h-[55%] ${arenaTheme.floorMistClass} pointer-events-none`} />
      <AmbientBackdrop variant="arena" />

      {/* 60fps Additive Canvas VFX Overlay (beams, fractal lightning, slashes, sparks, shockwaves) */}
      <BattleVfxCanvas ref={vfxRef} containerRef={arenaContainerRef} />

      {/* === TOP IN-ARENA HUD BAR === */}
      <div className="relative z-30 mx-1.5 mt-[max(0.5rem,env(safe-area-inset-top,0px))] sm:m-3 short-h:my-1 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 bg-[#0A0F1A]/85 backdrop-blur-md border border-white/15 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 short-h:py-1 shadow-lg">
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm min-w-0">
          <span className="font-extrabold text-white truncate">
            {activeStage ? getStageInfo(activeStage, lang).name : ''}
          </span>
          <span className="text-slate-500 hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline text-[11px] font-bold text-slate-300 shrink-0">
            {tr(lang, arenaTheme.nameFa, arenaTheme.nameEn)}
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-amber-300 font-bold font-mono-num shrink-0">
            {tr(
              lang,
              `موج ${waveIndex + 1}/${activeStage?.waves.length || 1}`,
              `Wave ${waveIndex + 1}/${activeStage?.waves.length || 1}`
            )}
          </span>
          <span className="text-slate-500 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-xs font-mono-num text-cyan-300 font-bold">
            {tr(lang, 'نشان:', 'Shards:')} {Object.values(droppedGenes).reduce((a, b) => a + b, 0)}
          </span>
          {activeSynergyList.map((syn) => {
            const em = ELEMENT_META[syn.element];
            const elName = getElementName(syn.element, lang, em.nameFa);
            return (
              <span
                key={syn.element}
                className={`hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold font-mono-num ${em.colorText}`}
                style={{
                  backgroundColor: `${em.hex}1A`,
                  borderColor: `${em.hex}55`,
                }}
              >
                <ElementIcon element={syn.element} size={10} />
                <span>
                  {elName} +{syn.totalBonusPct}%
                </span>
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap relative">
          <button
            type="button"
            onClick={() => {
              if (!save.autoSkillUnlocked) {
                soundFx.playUiClick();
                setAutoSkillModalOpen((v) => !v);
                return;
              }
              setAutoSkills((v) => !v);
            }}
            className={`min-h-[28px] sm:min-h-[36px] short-h:min-h-[26px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 ${
              save.autoSkillUnlocked && autoSkills
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : !save.autoSkillUnlocked
                ? 'bg-[#171D2E] text-amber-200 border-amber-400/40'
                : 'bg-[#151C2B] text-slate-200 border-white/15'
            }`}
          >
            {!save.autoSkillUnlocked && <Lock size={11} className="text-amber-300 shrink-0" aria-hidden="true" />}
            <span>
              {tr(lang, 'اسکیل:', 'Skill:')}{' '}
              {!save.autoSkillUnlocked
                ? tr(lang, 'دستی (قفل)', 'Manual 🔒')
                : autoSkills
                ? tr(lang, 'خودکار', 'Auto')
                : tr(lang, 'دستی', 'Manual')}
            </span>
          </button>

          {!save.autoSkillUnlocked && autoSkillModalOpen && (
            <div className="fixed sm:absolute top-14 sm:top-full mt-1.5 end-2 sm:end-0 z-50 w-64 rounded-2xl bg-[#0D1320]/98 backdrop-blur-md border border-amber-400/45 p-3 shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{tr(lang, 'خرید اسکیل خودکار', 'Unlock Auto-Skill')}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAutoSkillModalOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  aria-label={tr(lang, 'بستن', 'Close')}
                >
                  <X size={13} />
                </button>
              </div>
              <p className="text-[10.5px] text-slate-300 leading-relaxed">
                {tr(
                  lang,
                  'با فعال‌سازی اسکیل خودکار، قهرمانان در نبردها و معدن به‌صورت خودکار اسکیل می‌زنند.',
                  'Heroes automatically cast ready skills across Campaign and Gold Mine battles.'
                )}
              </p>
              <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[#080C14] border border-white/10 text-[11px] font-mono-num">
                <span className={`flex items-center gap-1 font-bold ${save.coins >= AUTO_SKILL_UNLOCK_COST.coins ? 'text-amber-300' : 'text-rose-400'}`}>
                  <Coins size={12} aria-hidden="true" />
                  {AUTO_SKILL_UNLOCK_COST.coins.toLocaleString('en-US')} {tr(lang, 'سکه', 'Coins')}
                </span>
                <span className={`flex items-center gap-1 font-bold ${save.gems >= AUTO_SKILL_UNLOCK_COST.gems ? 'text-sky-300' : 'text-rose-400'}`}>
                  <Gem size={12} aria-hidden="true" />
                  {AUTO_SKILL_UNLOCK_COST.gems} {tr(lang, 'الماس', 'Gems')}
                </span>
              </div>
              <button
                type="button"
                disabled={
                  save.coins < AUTO_SKILL_UNLOCK_COST.coins ||
                  save.gems < AUTO_SKILL_UNLOCK_COST.gems
                }
                onClick={() => {
                  if (onUnlockAutoSkill?.()) {
                    setAutoSkills(true);
                    setAutoSkillModalOpen(false);
                  }
                }}
                className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-xs cursor-pointer"
              >
                {save.coins >= AUTO_SKILL_UNLOCK_COST.coins &&
                save.gems >= AUTO_SKILL_UNLOCK_COST.gems
                  ? tr(lang, 'خرید و فعال‌سازی', 'Buy & Enable')
                  : tr(lang, 'سکه یا الماس ناکافی', 'Not Enough Coins/Gems')}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
            className="min-h-[28px] sm:min-h-[36px] short-h:min-h-[26px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-bold bg-[#151C2B] text-slate-200 border border-white/15 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <FastForward size={12} aria-hidden="true" />
            <span className="font-mono-num">{speedMult}x</span>
          </button>

          <button
            type="button"
            onClick={() => setPhase((p) => (p === 'PAUSED' ? 'PLAYING' : 'PAUSED'))}
            className="min-h-[28px] sm:min-h-[36px] short-h:min-h-[26px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-bold bg-[#151C2B] text-slate-200 border border-white/15 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            {phase === 'PAUSED' ? (
              <>
                <Play size={12} aria-hidden="true" />
                <span>{tr(lang, 'ادامه', 'Play')}</span>
              </>
            ) : (
              <>
                <Pause size={12} aria-hidden="true" />
                <span>{tr(lang, 'توقف', 'Pause')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (phase === 'PLAYING' && !confirmExit) {
                setConfirmExit(true);
                if (confirmExitTimerRef.current !== null) {
                  window.clearTimeout(confirmExitTimerRef.current);
                }
                confirmExitTimerRef.current = window.setTimeout(() => {
                  setConfirmExit(false);
                }, 3000);
                return;
              }
              if (confirmExitTimerRef.current !== null) {
                window.clearTimeout(confirmExitTimerRef.current);
              }
              setConfirmExit(false);
              clearWaveTimer();
              vfxRef.current?.clearAll();
              setPhase('STAGE_SELECT');
            }}
            className={`min-h-[28px] sm:min-h-[36px] short-h:min-h-[26px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-bold border whitespace-nowrap cursor-pointer transition-colors ${
              confirmExit
                ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-300 shadow'
                : 'bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border-rose-400/30'
            }`}
          >
            {confirmExit
              ? tr(lang, 'تأیید خروج؟', 'Confirm Exit?')
              : tr(lang, 'خروج', 'Exit')}
          </button>
        </div>
      </div>

      {/* === TOP-LEFT SKILLS DOCK + WAVE TICKER / PRIORITY TARGET === */}
      <div
        dir="ltr"
        className="pointer-events-none relative z-30 px-1.5 sm:px-3 pt-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5"
      >
        {/* Top-Left Compact Skills Bar */}
        <div className="flex items-start justify-start min-w-0 sm:max-w-[58%] md:max-w-[54%]">
          {unlockedSkillHeroes.length === 0 ? (
            <div
              dir={lang === 'en' ? 'ltr' : 'rtl'}
              className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-[#090D16]/82 backdrop-blur-md border border-white/15 text-[10px] text-slate-300 flex items-center gap-1.5 shadow-xl"
            >
              <Lock size={11} className="text-amber-300 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {tr(lang, 'اسکیل قهرمانان در سطح ۵ باز می‌شود', 'Hero skills unlock at Lv 5')}
              </span>
            </div>
          ) : (
            <div
              dir={lang === 'en' ? 'ltr' : 'rtl'}
              className="pointer-events-auto w-fit max-w-full rounded-xl bg-[#090D16]/85 backdrop-blur-md border border-white/15 p-1.5 sm:p-2 shadow-2xl space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] px-0.5">
                <span className="font-extrabold text-amber-200 flex items-center gap-1 truncate">
                  <Sparkles size={11} className="text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tr(lang, 'اسکیل‌ها', 'Skills')}</span>
                </span>
                <span className="text-[9px] text-slate-400 shrink-0">
                  {save.autoSkillUnlocked && autoSkills
                    ? tr(lang, 'خودکار', 'Auto')
                    : tr(lang, 'دستی', 'Manual')}
                </span>
              </div>

              <div className={`flex items-stretch gap-1 overflow-x-auto pb-0.5 sm:pb-0 sm:overflow-visible sm:grid ${skillGridColsClass} sm:gap-1.5`}>
                {unlockedSkillHeroes.map((hero) => {
                  const ready1 =
                    hero.alive &&
                    hero.skillCooldownSec <= 0 &&
                    hero.mp >= hero.uniqueSkill.manaCost;
                  const ready2 =
                    hero.alive &&
                    Boolean(hero.secondarySkill) &&
                    (hero.secondarySkillCooldownSec ?? 0) <= 0 &&
                    hero.mp >= hero.secondarySkill!.manaCost;
                  const anyReady = ready1 || ready2;
                  const mpPct1 = Math.min(
                    100,
                    Math.round((hero.mp / Math.max(1, hero.uniqueSkill.manaCost)) * 100)
                  );

                  if (!hero.secondarySkill) {
                    return (
                      <button
                        key={hero.uid}
                        type="button"
                        disabled={!ready1 || phase !== 'PLAYING'}
                        onClick={() => handleManualSkillCast(hero.uid, 1)}
                        className={`shrink-0 w-[86px] sm:w-[104px] text-start p-1 sm:p-1.5 rounded-lg border transition-all flex flex-col gap-0.5 ${
                          !hero.alive
                            ? 'opacity-35 bg-[#0B0F18] border-white/5 cursor-not-allowed'
                            : ready1
                            ? 'bg-gradient-to-b from-[#2A210D] to-[#171209] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.4)] cursor-pointer hover:brightness-110'
                            : 'bg-[#0F1420]/90 border-white/10 cursor-default'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px]">
                          <div className="flex items-center gap-0.5 min-w-0">
                            <ElementIcon element={hero.element} size={10} />
                            <span
                              className={`font-bold truncate ${
                                ready1 ? 'text-amber-200' : 'text-white'
                              }`}
                            >
                              {hero.mutationTraits?.chimeraFormId || lang === 'fa'
                                ? hero.nameFa
                                : getCharName(hero.templateKey, lang, hero.nameFa)}
                            </span>
                          </div>
                          <span
                            className={`text-[8.5px] font-mono-num shrink-0 font-extrabold ${
                              ready1 ? 'text-amber-300 animate-pulse' : 'text-slate-400'
                            }`}
                          >
                            {!hero.alive
                              ? tr(lang, 'افتاده', 'KO')
                              : ready1
                              ? tr(lang, 'آماده', 'RDY')
                              : hero.skillCooldownSec > 0
                              ? `${hero.skillCooldownSec.toFixed(1)}s`
                              : `${mpPct1}%`}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 min-w-0">
                          <SkillEmblem
                            skillId={hero.uniqueSkill.id}
                            element={hero.uniqueSkill.element}
                            kind={hero.uniqueSkill.kind}
                            rarity={hero.rarity}
                            size="xs"
                          />
                          <span className="text-[8.5px] sm:text-[9px] text-slate-300 truncate font-medium">
                            {hero.uniqueSkill.nameFa}
                          </span>
                        </div>

                        <div className="h-1 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-100 ${
                              ready1
                                ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                                : 'bg-sky-400'
                            }`}
                            style={{ width: `${mpPct1}%` }}
                          />
                        </div>
                      </button>
                    );
                  }

                  const secSkill = hero.secondarySkill;
                  const secCd = hero.secondarySkillCooldownSec ?? 0;
                  const mpPct2 = Math.min(
                    100,
                    Math.round((hero.mp / Math.max(1, secSkill.manaCost)) * 100)
                  );

                  return (
                    <div
                      key={hero.uid}
                      className={`shrink-0 w-[96px] sm:w-[118px] p-1 rounded-lg border flex flex-col gap-1 transition-all ${
                        !hero.alive
                          ? 'opacity-35 bg-[#0B0F18] border-white/5'
                          : anyReady
                          ? 'bg-[#151824]/95 border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.22)]'
                          : 'bg-[#0F1420]/90 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[8.5px] sm:text-[9.5px] px-0.5">
                        <div className="flex items-center gap-0.5 min-w-0">
                          <ElementIcon element={hero.element} size={9} />
                          <span className="font-bold truncate text-white">
                            {hero.mutationTraits?.chimeraFormId || lang === 'fa'
                              ? hero.nameFa
                              : getCharName(hero.templateKey, lang, hero.nameFa)}
                          </span>
                        </div>
                        <span className="text-[8px] font-mono-num text-sky-300 shrink-0">
                          {hero.alive ? `${hero.mp}MP` : tr(lang, 'افتاده', 'KO')}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!ready1 || phase !== 'PLAYING'}
                        onClick={() => handleManualSkillCast(hero.uid, 1)}
                        className={`w-full text-start px-1 py-0.5 rounded border flex items-center justify-between gap-1 transition-all ${
                          ready1
                            ? 'bg-[#2A210D] border-amber-400 text-amber-200 cursor-pointer hover:brightness-110'
                            : 'bg-[#090D16] border-white/10 text-slate-300 cursor-default'
                        }`}
                      >
                        <span className="flex items-center gap-1 min-w-0">
                          <SkillEmblem
                            skillId={hero.uniqueSkill.id}
                            element={hero.uniqueSkill.element}
                            kind={hero.uniqueSkill.kind}
                            rarity={hero.rarity}
                            size="xs"
                          />
                          <span className="text-[8px] sm:text-[8.5px] truncate">
                            {hero.uniqueSkill.nameFa}
                          </span>
                        </span>
                        <span
                          className={`text-[7.5px] font-mono-num shrink-0 font-extrabold ${
                            ready1 ? 'text-amber-300 animate-pulse' : 'text-slate-400'
                          }`}
                        >
                          {!hero.alive
                            ? 'KO'
                            : ready1
                            ? tr(lang, 'آماده', 'RDY')
                            : hero.skillCooldownSec > 0
                            ? `${hero.skillCooldownSec.toFixed(1)}s`
                            : `${mpPct1}%`}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={!ready2 || phase !== 'PLAYING'}
                        onClick={() => handleManualSkillCast(hero.uid, 2)}
                        className={`w-full text-start px-1 py-0.5 rounded border flex items-center justify-between gap-1 transition-all ${
                          ready2
                            ? 'bg-[#0D252E] border-cyan-400 text-cyan-200 cursor-pointer hover:brightness-110'
                            : 'bg-[#090D16] border-cyan-400/20 text-slate-300 cursor-default'
                        }`}
                      >
                        <span className="flex items-center gap-1 min-w-0">
                          <SkillEmblem
                            skillId={secSkill.id}
                            element={secSkill.element}
                            kind={secSkill.kind}
                            size="xs"
                          />
                          <span className="text-[8px] sm:text-[8.5px] truncate">
                            {secSkill.nameFa}
                          </span>
                        </span>
                        <span
                          className={`text-[7.5px] font-mono-num shrink-0 font-extrabold ${
                            ready2 ? 'text-cyan-300 animate-pulse' : 'text-slate-400'
                          }`}
                        >
                          {!hero.alive
                            ? 'KO'
                            : ready2
                            ? tr(lang, 'آماده', 'RDY')
                            : secCd > 0
                            ? `${secCd.toFixed(1)}s`
                            : `${mpPct2}%`}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right / Center Wave Callout + Target Indicator */}
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="flex flex-col items-center sm:items-end gap-1.5 shrink min-w-0"
        >
          {waveBanner && (
            <div className="px-4 py-1.5 rounded-xl bg-[#0D121B]/92 border border-amber-400/65 text-amber-300 text-xs sm:text-sm font-extrabold flex items-center gap-2 whitespace-nowrap shadow-xl">
              <Sparkles size={15} aria-hidden="true" />
              <span>{waveBanner}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5 max-w-full">
            {battleLog[0] && (
              <div className="px-3 py-1 rounded-full bg-black/55 border border-white/10 text-[10.5px] text-slate-200 max-w-full truncate">
                {battleLog[0]}
              </div>
            )}
            {(() => {
              const focusedUnit = priorityTargetUid
                ? combatants.find(
                    (c) => c.uid === priorityTargetUid && c.side === 'enemy' && c.alive
                  )
                : undefined;
              if (focusedUnit) {
                const targetName =
                  focusedUnit.mutationTraits?.chimeraFormId || lang === 'fa'
                    ? focusedUnit.nameFa
                    : getCharName(focusedUnit.templateKey, lang, focusedUnit.nameFa);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiClick();
                      priorityTargetUidRef.current = null;
                      setPriorityTargetUid(null);
                    }}
                    className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-rose-950/90 hover:bg-rose-900 border border-rose-400/65 text-[10.5px] font-extrabold text-amber-200 flex items-center gap-1 shadow cursor-pointer"
                  >
                    <Crosshair size={11} className="text-rose-300 shrink-0" aria-hidden="true" />
                    <span>
                      {tr(lang, `هدف: ${targetName}`, `Target: ${targetName}`)}
                    </span>
                    <X size={11} className="text-rose-200 shrink-0" aria-hidden="true" />
                  </button>
                );
              }
              return (
                <div className="px-2.5 py-0.5 rounded-full bg-black/45 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1">
                  <Crosshair size={10} className="text-rose-300 shrink-0" aria-hidden="true" />
                  <span>
                    {tr(
                      lang,
                      'روی هر دشمن کلیک کنید تا اولویت حمله شود',
                      'Click any enemy to prioritize target'
                    )}
                  </span>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* === GROUNDED 6v6 STAGGERED COLOSSEUM BATTLEFIELD (SEATED IN LOWER FLOOR ZONE) === */}
      <div
        dir="ltr"
        className="relative z-10 flex-1 min-h-0 flex flex-col justify-end px-1 sm:px-4 lg:px-8 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 short-h:pb-3"
      >
        <div className="w-full max-h-[75%] sm:max-h-[70%] short-h:max-h-[78%] grid grid-cols-2 gap-1 sm:gap-5 items-end content-end">
          {/* Player Side (Left: Backline + Frontline grounded on floor facing RIGHT) */}
          <div className="grid grid-cols-2 gap-0.5 sm:gap-2.5 items-end justify-items-center">
            <div>
              {renderFormationColumn(playerBack)}
            </div>
            <div>
              {renderFormationColumn(playerFront)}
            </div>
          </div>

          {/* Enemy Side (Right: Frontline + Backline grounded on floor facing LEFT) */}
          <div className="grid grid-cols-2 gap-0.5 sm:gap-2.5 items-end justify-items-center">
            <div>
              {renderFormationColumn(enemyFront)}
            </div>
            <div>
              {renderFormationColumn(enemyBack)}
            </div>
          </div>
        </div>
      </div>


      {/* === VICTORY / DEFEAT MODAL === */}
      {(phase === 'VICTORY' || phase === 'DEFEAT') && activeStage && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl bg-[#131823] border border-white/15 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              {phase === 'VICTORY' ? (
                <Trophy size={28} className="text-amber-400 shrink-0" />
              ) : (
                <AlertTriangle size={28} className="text-rose-400 shrink-0" />
              )}
              <div>
                <h2 className="text-xl font-bold text-white">
                  {phase === 'VICTORY'
                    ? tr(lang, 'پیروزی در نبرد زنده!', 'Victory!')
                    : tr(lang, 'شکست در میدان', 'Defeat')}
                </h2>
                <p className="text-xs text-slate-400">
                  {getStageInfo(activeStage, lang).name} · {getStageInfo(activeStage, lang).region}
                </p>
              </div>
            </div>

            {phase === 'VICTORY' ? (
              (() => {
                const earnedRewards = getEffectiveStageRewards(
                  activeStage,
                  activeStageWasReplay,
                  save.clan.level
                );
                return (
              <div className="space-y-3">
                <div className="p-4 rounded-lg bg-[#0E121B] border border-white/10 space-y-2.5 text-sm">
                  {activeStageWasReplay && (
                    <div className="px-2.5 py-1 rounded-md bg-amber-500/12 border border-amber-400/25 text-[11px] font-semibold text-amber-200 text-center">
                      {tr(
                        lang,
                        'تکرار مرحله فتح‌شده (بدون الماس · ۱/۳ سکه · ۱/۵ تجربه کلن)',
                        'Stage Replay Rewards (0 Gems · 1/3 Coins · 1/5 Clan XP)'
                      )}
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-400">{tr(lang, 'سکه دریافتی', 'Coins')}</span>
                    <span className="font-bold text-amber-300 font-mono-num">
                      +{earnedRewards.coins.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{tr(lang, 'الماس', 'Gems')}</span>
                    <span
                      className={`font-bold font-mono-num ${
                        earnedRewards.gems > 0 ? 'text-sky-300' : 'text-slate-500'
                      }`}
                    >
                      {earnedRewards.gems > 0
                        ? `+${earnedRewards.gems.toLocaleString('en-US')}`
                        : tr(lang, '۰ (تکرار مرحله)', '0 (Replay)')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{tr(lang, 'تجربه قبیله (Clan XP)', 'Clan XP')}</span>
                    <span className="font-bold text-emerald-300 font-mono-num">
                      +{earnedRewards.clanXp.toLocaleString('en-US')}
                    </span>
                  </div>

                  {Object.keys(droppedGenes).length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-1">
                      <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                        <Dna size={13} aria-hidden="true" />
                        <span>{tr(lang, 'نشان‌های دراپ‌شده:', 'Dropped Shards:')}</span>
                      </div>
                      {Object.entries(droppedGenes).map(([gKey, count]) => {
                        const gTpl = CHARACTER_MAP[gKey];
                        return (
                          <div key={gKey} className="flex justify-between text-xs text-slate-200">
                            <span>{gTpl ? getCharName(gTpl, lang) : gKey}</span>
                            <span className="font-mono-num text-cyan-300">+{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Defeated Realm Boss Auto-Recruited Notice */}
                {(() => {
                  const bossKey = BOSS_KEY_BY_STAGE[activeStage.id];
                  const bossTpl = bossKey ? CHARACTER_MAP[bossKey] : undefined;
                  if (!bossKey || !bossTpl) return null;
                  const bossName = getCharName(bossTpl, lang);

                  return (
                    <div className="p-3 rounded-xl bg-gradient-to-l from-[#1C1424] to-[#111827] border border-amber-400/45 flex items-center gap-3">
                      <div className="w-16 h-16 rounded-lg bg-[#090C14] border border-white/10 flex items-center justify-center shrink-0">
                        <FullBodySprite
                          src={bossTpl.fullBodyUrl}
                          spriteCrop={bossTpl.spriteCrop}
                          templateKey={bossTpl.key}
                          nameFa={bossName}
                          element={bossTpl.element}
                          facing="right"
                          zoomable={false}
                          className="w-14 h-14"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[10.5px] font-extrabold text-rose-300 flex items-center gap-1">
                          <Crown size={11} aria-hidden="true" />
                          <span>
                            {tr(lang, 'کارت باس شکست‌خورده!', 'Defeated Boss Card Unlocked!')}
                          </span>
                        </div>
                        <div className="text-xs font-black text-white truncate">
                          {bossName}
                        </div>
                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                          <Check size={12} aria-hidden="true" />
                          <span>
                            {tr(
                              lang,
                              'باس به‌طور خودکار به کارت‌های شما اضافه شد ✓',
                              'Boss automatically added to your cards ✓'
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
                );
              })()
            ) : (
              <p className="text-sm text-slate-300 leading-relaxed">
                {tr(
                  lang,
                  'قهرمانان خود را با سکه ارتقاء دهید، در آزمایشگاه ترکیب بسازید یا سطح کلن را برای باز کردن جایگاه‌های بیشتر بالا ببرید.',
                  'Upgrade your heroes with Coins, fuse heroes in Chimera Lab, or raise your Clan Level for extra slots.'
                )}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  clearWaveTimer();
                  setPhase('STAGE_SELECT');
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1A202E] text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                {tr(lang, 'نقشه مراحل', 'Stage Map')}
              </button>
              <button
                type="button"
                onClick={() => startStage(activeStage)}
                className="px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#27354A] text-amber-300 border border-amber-400/35 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{tr(lang, 'نبرد دوباره', 'Replay')}</span>
              </button>
              {phase === 'VICTORY' && nextCampaignStage && (
                <button
                  type="button"
                  onClick={() => startStage(nextCampaignStage)}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg"
                >
                  <Swords size={15} aria-hidden="true" />
                  <span>
                    {tr(
                      lang,
                      `مرحله بعد (${nextCampaignStage.order})`,
                      `Next Stage (${nextCampaignStage.order})`
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
