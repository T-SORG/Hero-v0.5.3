import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Clock,
  Coins,
  Crosshair,
  FastForward,
  Gem,
  Lock,
  Pause,
  Pickaxe,
  Play,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  AUTO_SKILL_UNLOCK_COST,
  CHARACTERS_24,
  ELEMENT_META,
  ElementSynergyBonus,
  GOLD_MINE_BACKDROP_URL,
  MIN_SKILL_UNLOCK_LEVEL,
  STATUS_META,
  computeElementSynergies,
  computeHeroPowerWithSynergy,
  createHeroFromTemplate,
  getEffectiveHeroStats,
  getUnlockedClanSlots,
  getUnlockedSlotIndices,
} from '../data/characters24';
import {
  ActiveStatus,
  CharacterTemplate,
  Combatant,
  DamageStage,
  ElementType,
  FloatingText,
  GameLanguage,
  GameSaveState,
  HeroUnit,
  RarityType,
  Skill,
} from '../types/game';
import { getCharName, getElementName, getStatusLabel, tr } from '../utils/i18n';
import { hasHeroVoice } from '../data/heroVoiceLines';
import { speakHeroVoice } from '../utils/heroVoice';
import { soundFx } from '../utils/soundFx';
import {
  DeathMaterialKind,
  getDeathMaterialKind,
  prewarmCombatSpriteStages,
} from '../utils/spriteCompositor';
import { AmbientBackdrop } from './AmbientBackdrop';
import { BattleVfxCanvas, BattleVfxHandle } from './BattleVfxCanvas';
import { buildPlayerCombatants, getElementMultiplier } from './CombatArena';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { getTodayKey } from './QuestsModal';
import { SkillEmblem } from './SkillEmblem';

export const MAX_MINE_RUNS_PER_DAY = 2;
export const MINE_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const MAX_MINE_GOLD_PER_RUN = 800;
export const MAX_MINE_GEMS_PER_RUN = 3;
export const TOTAL_MINE_WAVES = 7;
export const MAX_MINE_UPGRADES = 5;
export const MAX_MINE_LEVEL = 1 + MAX_MINE_UPGRADES; // Level 1..6 (5 upgrades)

export type MineTierId = 1 | 2 | 3;

export interface MineWaveConfig {
  count: number;
  minLv: number;
  maxLv: number;
  scaleMult: number;
  recommendedPower: number;
  rarityWeights: Record<RarityType, number>;
}

export interface MineStageTierConfig {
  id: MineTierId;
  waveCount: 3 | 5 | 7;
  unlockMineLevel: number;
  maxRewardMineLevel: number;
  maxGems: number;
  gemBonusChance: number;
  nameFa: string;
  nameEn: string;
  subtitleFa: string;
  subtitleEn: string;
  levelBonusPerMineLv: number;
  statScalePerMineLv: number;
  baseWaves: Omit<MineWaveConfig, 'recommendedPower'>[];
}

export const MINE_STAGE_TIERS: MineStageTierConfig[] = [
  {
    id: 1,
    waveCount: 3,
    unlockMineLevel: 1,
    maxRewardMineLevel: 2,
    maxGems: 2,
    gemBonusChance: 0.28,
    nameFa: 'بخش ۱ · تونل سطحی',
    nameEn: 'Tier 1 · Surface Tunnel',
    subtitleFa: '۳ موج سریع · سقف طلا تا سطح ۲ معدن',
    subtitleEn: '3 fast waves · Gold capped at Mine Lv 2',
    levelBonusPerMineLv: 3,
    statScalePerMineLv: 0.16,
    baseWaves: [
      {
        count: 3,
        minLv: 5,
        maxLv: 10,
        scaleMult: 0.68,
        rarityWeights: { common: 64, rare: 30, epic: 6, legendary: 0, mythic: 0 },
      },
      {
        count: 4,
        minLv: 11,
        maxLv: 18,
        scaleMult: 0.85,
        rarityWeights: { common: 40, rare: 44, epic: 14, legendary: 2, mythic: 0 },
      },
      {
        count: 4,
        minLv: 18,
        maxLv: 26,
        scaleMult: 1.04,
        rarityWeights: { common: 20, rare: 44, epic: 28, legendary: 8, mythic: 0 },
      },
    ],
  },
  {
    id: 2,
    waveCount: 5,
    unlockMineLevel: 3,
    maxRewardMineLevel: 4,
    maxGems: 3,
    gemBonusChance: 0.42,
    nameFa: 'بخش ۲ · دالان عمیق',
    nameEn: 'Tier 2 · Deep Gallery',
    subtitleFa: '۵ موج میانی · سقف طلا تا سطح ۴ معدن',
    subtitleEn: '5 mid waves · Gold capped at Mine Lv 4',
    levelBonusPerMineLv: 4,
    statScalePerMineLv: 0.18,
    baseWaves: [
      {
        count: 3,
        minLv: 16,
        maxLv: 24,
        scaleMult: 0.9,
        rarityWeights: { common: 28, rare: 48, epic: 20, legendary: 4, mythic: 0 },
      },
      {
        count: 4,
        minLv: 24,
        maxLv: 34,
        scaleMult: 1.08,
        rarityWeights: { common: 12, rare: 42, epic: 34, legendary: 12, mythic: 0 },
      },
      {
        count: 4,
        minLv: 34,
        maxLv: 44,
        scaleMult: 1.28,
        rarityWeights: { common: 4, rare: 30, epic: 44, legendary: 19, mythic: 3 },
      },
      {
        count: 5,
        minLv: 44,
        maxLv: 56,
        scaleMult: 1.5,
        rarityWeights: { common: 0, rare: 18, epic: 44, legendary: 30, mythic: 8 },
      },
      {
        count: 5,
        minLv: 54,
        maxLv: 68,
        scaleMult: 1.74,
        rarityWeights: { common: 0, rare: 8, epic: 38, legendary: 40, mythic: 14 },
      },
    ],
  },
  {
    id: 3,
    waveCount: 7,
    unlockMineLevel: 5,
    maxRewardMineLevel: 6,
    maxGems: 3,
    gemBonusChance: 0.56,
    nameFa: 'بخش ۳ · قلب اژدهای معدن',
    nameEn: 'Tier 3 · Dragon Core',
    subtitleFa: '۷ موج حماسی · حداکثر سقف استخراج معدن (تا سطح ۶)',
    subtitleEn: '7 epic waves · Full Mine gold ceiling (up to Lv 6)',
    levelBonusPerMineLv: 5,
    statScalePerMineLv: 0.2,
    baseWaves: [
      {
        count: 3,
        minLv: 28,
        maxLv: 38,
        scaleMult: 1.12,
        rarityWeights: { common: 8, rare: 34, epic: 42, legendary: 14, mythic: 2 },
      },
      {
        count: 4,
        minLv: 38,
        maxLv: 48,
        scaleMult: 1.32,
        rarityWeights: { common: 0, rare: 22, epic: 44, legendary: 28, mythic: 6 },
      },
      {
        count: 4,
        minLv: 48,
        maxLv: 58,
        scaleMult: 1.52,
        rarityWeights: { common: 0, rare: 12, epic: 40, legendary: 38, mythic: 10 },
      },
      {
        count: 5,
        minLv: 58,
        maxLv: 68,
        scaleMult: 1.74,
        rarityWeights: { common: 0, rare: 6, epic: 34, legendary: 44, mythic: 16 },
      },
      {
        count: 5,
        minLv: 66,
        maxLv: 78,
        scaleMult: 1.96,
        rarityWeights: { common: 0, rare: 2, epic: 26, legendary: 48, mythic: 24 },
      },
      {
        count: 6,
        minLv: 76,
        maxLv: 88,
        scaleMult: 2.18,
        rarityWeights: { common: 0, rare: 0, epic: 18, legendary: 50, mythic: 32 },
      },
      {
        count: 6,
        minLv: 86,
        maxLv: 100,
        scaleMult: 2.42,
        rarityWeights: { common: 0, rare: 0, epic: 10, legendary: 48, mythic: 42 },
      },
    ],
  },
];

export function getMineStageTier(tierId: MineTierId = 1): MineStageTierConfig {
  return MINE_STAGE_TIERS.find((t) => t.id === tierId) || MINE_STAGE_TIERS[0];
}

export function getMineGoldCap(mineLevel = 1): number {
  const upgrades = Math.max(0, Math.min(MAX_MINE_UPGRADES, Math.round(mineLevel) - 1));
  return Math.round(MAX_MINE_GOLD_PER_RUN * Math.pow(1.3, upgrades));
}

export function getMineTierGoldCap(tierId: MineTierId, mineLevel = 1): number {
  const tier = getMineStageTier(tierId);
  const clampedMineLv = Math.max(1, Math.min(MAX_MINE_LEVEL, Math.round(mineLevel)));
  const effectiveRewardLv = Math.min(clampedMineLv, tier.maxRewardMineLevel);
  return getMineGoldCap(effectiveRewardLv);
}

export function getMineTierWaves(tierId: MineTierId, mineLevel = 1): MineWaveConfig[] {
  const tier = getMineStageTier(tierId);
  const clampedMineLv = Math.max(1, Math.min(MAX_MINE_LEVEL, Math.round(mineLevel)));
  const extraSteps = Math.max(0, clampedMineLv - tier.unlockMineLevel);
  const lvShift = extraSteps * tier.levelBonusPerMineLv;
  const statFactor = 1 + extraSteps * tier.statScalePerMineLv;

  return tier.baseWaves.map((w) => {
    const minLv = Math.min(100, w.minLv + lvShift);
    const maxLv = Math.min(100, Math.max(minLv, w.maxLv + lvShift));
    const scaleMult = Number((w.scaleMult * statFactor).toFixed(3));
    const midLv = Math.round((minLv + maxLv) / 2);
    const recBase = 620 * Math.pow(1.046, midLv - 1) * scaleMult * (w.count / 4);
    const recommendedPower = Math.max(1200, Math.round(recBase / 100) * 100);
    return {
      ...w,
      minLv,
      maxLv,
      scaleMult,
      recommendedPower,
    };
  });
}

export function getMineDailyRunLimit(mineLevel = 1): number {
  const upgrades = Math.max(0, Math.min(MAX_MINE_UPGRADES, Math.round(mineLevel) - 1));
  return MAX_MINE_RUNS_PER_DAY + Math.floor(upgrades / 2);
}

export function getMineCooldownHours(mineLevel = 1): number {
  const upgrades = Math.max(0, Math.min(MAX_MINE_UPGRADES, Math.round(mineLevel) - 1));
  return Math.max(1, 6 - upgrades);
}

export function getMineCooldownMs(mineLevel = 1): number {
  return getMineCooldownHours(mineLevel) * 60 * 60 * 1000;
}

export function getMineUpgradeCost(mineLevel = 1): {
  coins: number;
  gems: number;
} {
  const lv = Math.max(1, Math.round(mineLevel));
  if (lv >= MAX_MINE_LEVEL) {
    return { coins: 0, gems: 0 };
  }
  const upgradesDone = lv - 1;
  return {
    coins: Math.round(3500 * Math.pow(1.55, upgradesDone)),
    gems: Math.round(55 * Math.pow(1.55, upgradesDone)),
  };
}

interface GoldMineArenaProps {
  save: GameSaveState;
  lang: GameLanguage;
  onConsumeMineEntry: () => void;
  onFinishMineRun: (
    coinsEarned: number,
    gemsEarned: number,
    highestWaveCleared: number,
    tierId?: MineTierId
  ) => void;
  onUpgradeMine?: () => boolean;
  onBattleActiveChange?: (active: boolean) => void;
  onNavigateView: (view: 'barracks' | 'heroes' | 'battle') => void;
  onUnlockAutoSkill?: () => boolean;
}

type MinePhase = 'LOBBY' | 'PLAYING' | 'PAUSED' | 'EXTRACTED' | 'VICTORY' | 'DEFEAT';

function pickRandomMineHeroTemplate(cfg: MineWaveConfig): CharacterTemplate {
  const pool = CHARACTERS_24.filter((c) => !c.isBoss);
  const weighted = pool.map((tpl) => ({
    tpl,
    w: Math.max(0, cfg.rarityWeights[tpl.rarity] || 0),
  }));
  const total = weighted.reduce((sum, item) => sum + item.w, 0);
  if (total <= 0) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  let roll = Math.random() * total;
  for (const item of weighted) {
    roll -= item.w;
    if (roll <= 0) return item.tpl;
  }
  return weighted[weighted.length - 1].tpl;
}

function buildMineWaveEnemies(
  waveIdx: number,
  waves: MineWaveConfig[]
): Combatant[] {
  const cfg = waves[Math.min(waves.length - 1, Math.max(0, waveIdx))];
  const enemies: Combatant[] = [];
  const frontSlots = Math.ceil(cfg.count / 2);

  for (let i = 0; i < cfg.count; i++) {
    const tpl = pickRandomMineHeroTemplate(cfg);
    const enemyLevel =
      cfg.minLv + Math.floor(Math.random() * (cfg.maxLv - cfg.minLv + 1));
    const baseHero = createHeroFromTemplate(tpl, `mine-hero-${waveIdx}-${i}`);
    const leveledHero: HeroUnit = {
      ...baseHero,
      upgradeCount: enemyLevel,
    };
    const eff = getEffectiveHeroStats(leveledHero);
    const hp = Math.max(240, Math.round(eff.hp * cfg.scaleMult));
    const atk = Math.max(38, Math.round(eff.atk * cfg.scaleMult));
    const def = Math.max(18, Math.round(eff.def * cfg.scaleMult));
    const unlocked = enemyLevel >= MIN_SKILL_UNLOCK_LEVEL;
    const position: 'front' | 'back' = i < frontSlots ? 'front' : 'back';

    enemies.push({
      uid: `mine-e-${waveIdx}-${i}-${tpl.key}-${Math.random().toString(36).slice(2, 6)}`,
      sourceId: tpl.key,
      templateKey: tpl.key,
      side: 'enemy',
      nameFa: tpl.nameFa,
      element: tpl.element,
      role: tpl.role,
      rarity: tpl.rarity,
      attackStyle: tpl.attackStyle,
      fullBodyUrl: tpl.fullBodyUrl,
      spriteCrop: tpl.spriteCrop,
      mutationTraits: { infusedGeneKeys: [] },
      isBoss: false,
      position,
      hp,
      maxHp: hp,
      mp: unlocked ? Math.min(eff.mp, 28 + waveIdx * 6) : 0,
      maxMp: eff.mp,
      shield: 0,
      atk,
      def,
      crit: eff.crit,
      attackIntervalSec: eff.attackIntervalSec,
      attackTimerSec: eff.attackIntervalSec * (0.14 + i * 0.08),
      skillCooldownSec: 2.4,
      skillUnlocked: unlocked,
      uniqueSkill: tpl.uniqueSkill,
      statuses: [],
      alive: true,
      geneDropChance: 0,
      enemyLevel,
    });
  }

  return enemies;
}

function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GoldMineArena({
  save,
  lang,
  onConsumeMineEntry,
  onFinishMineRun,
  onUpgradeMine,
  onBattleActiveChange,
  onNavigateView,
  onUnlockAutoSkill,
}: GoldMineArenaProps) {
  const [phase, setPhase] = useState<MinePhase>('LOBBY');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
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
  const [earnedGold, setEarnedGold] = useState(0);
  const [earnedGems, setEarnedGems] = useState(0);
  const [wavesClearedCount, setWavesClearedCount] = useState(0);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [autoSkills, setAutoSkills] = useState(() => Boolean(save.autoSkillUnlocked));
  const [autoSkillModalOpen, setAutoSkillModalOpen] = useState(false);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 3>(1);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);
  const [arenaShake, setArenaShake] = useState(false);
  const [confirmExtract, setConfirmExtract] = useState(false);
  const [priorityTargetUid, setPriorityTargetUid] = useState<string | null>(null);

  const arenaContainerRef = useRef<HTMLDivElement | null>(null);
  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const combatantsRef = useRef<Combatant[]>([]);
  combatantsRef.current = combatants;
  const priorityTargetUidRef = useRef<string | null>(null);
  priorityTargetUidRef.current = priorityTargetUid;

  const runGoldCeilingRef = useRef<number>(720);
  const earnedGoldRef = useRef<number>(0);
  const earnedGemsRef = useRef<number>(0);
  const wavesClearedRef = useRef<number>(0);
  const settledRef = useRef<boolean>(false);

  const waveTimerRef = useRef<number | null>(null);
  const activeTimersRef = useRef<Set<number>>(new Set());
  const hitCountsRef = useRef<Map<string, number>>(new Map());
  const confirmExtractTimerRef = useRef<number | null>(null);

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
    onBattleActiveChange?.(phase !== 'LOBBY');
    return () => onBattleActiveChange?.(false);
  }, [phase, onBattleActiveChange]);

  useEffect(() => {
    if (phase !== 'LOBBY') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    return () => {
      clearWaveTimer();
      if (confirmExtractTimerRef.current !== null) {
        window.clearTimeout(confirmExtractTimerRef.current);
      }
    };
  }, []);

  const mineLevel = Math.max(1, Math.min(MAX_MINE_LEVEL, Math.round(save.mineLevel || 1)));
  const highestUnlockedTierId: MineTierId =
    mineLevel >= 5 ? 3 : mineLevel >= 3 ? 2 : 1;
  const [selectedTierId, setSelectedTierId] = useState<MineTierId>(highestUnlockedTierId);
  const activeTierIdRef = useRef<MineTierId>(selectedTierId);
  const prevMineLevelRef = useRef<number>(mineLevel);

  useEffect(() => {
    if (mineLevel > prevMineLevelRef.current) {
      if (mineLevel >= 5 && prevMineLevelRef.current < 5) {
        setSelectedTierId(3);
      } else if (mineLevel >= 3 && prevMineLevelRef.current < 3) {
        setSelectedTierId(2);
      }
      prevMineLevelRef.current = mineLevel;
    }
  }, [mineLevel]);

  const effectiveTierId: MineTierId =
    selectedTierId > highestUnlockedTierId ? highestUnlockedTierId : selectedTierId;
  const selectedTier = getMineStageTier(effectiveTierId);
  const selectedTierWaves = useMemo(
    () => getMineTierWaves(effectiveTierId, mineLevel),
    [effectiveTierId, mineLevel]
  );

  const activeTier = getMineStageTier(
    phase === 'LOBBY' ? effectiveTierId : activeTierIdRef.current
  );
  const activeWaves = useMemo(
    () => getMineTierWaves(activeTier.id, mineLevel),
    [activeTier.id, mineLevel]
  );
  const activeWavesRef = useRef<MineWaveConfig[]>(activeWaves);
  activeWavesRef.current = activeWaves;

  const mineUpgradesDone = mineLevel - 1;
  const mineGlobalGoldCap = getMineGoldCap(mineLevel);
  const nextGlobalGoldCap =
    mineLevel < MAX_MINE_LEVEL ? getMineGoldCap(mineLevel + 1) : mineGlobalGoldCap;
  const currentGoldCap = getMineTierGoldCap(activeTier.id, mineLevel);
  const dailyRunLimit = getMineDailyRunLimit(mineLevel);
  const nextDailyRunLimit =
    mineLevel < MAX_MINE_LEVEL ? getMineDailyRunLimit(mineLevel + 1) : dailyRunLimit;
  const cooldownHours = getMineCooldownHours(mineLevel);
  const nextCooldownHours =
    mineLevel < MAX_MINE_LEVEL ? getMineCooldownHours(mineLevel + 1) : cooldownHours;
  const cooldownMs = getMineCooldownMs(mineLevel);
  const mineUpgradeCost = getMineUpgradeCost(mineLevel);
  const canUpgradeMine =
    mineLevel < MAX_MINE_LEVEL &&
    save.coins >= mineUpgradeCost.coins &&
    save.gems >= mineUpgradeCost.gems;

  const todayKey = getTodayKey();
  const runsToday =
    save.mineDate === todayKey
      ? Math.max(0, Math.min(dailyRunLimit, save.mineRunsToday || 0))
      : 0;
  const remainingRunsToday = Math.max(0, dailyRunLimit - runsToday);
  const lastRunAt = save.mineLastRunAt || 0;
  const cooldownRemainingMs =
    lastRunAt > 0 ? Math.max(0, lastRunAt + cooldownMs - nowMs) : 0;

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

  const canEnterMine =
    remainingRunsToday > 0 &&
    cooldownRemainingMs === 0 &&
    deployedHeroes.length > 0;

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

  const settleMineRewardsOnce = (
    endPhase: 'VICTORY' | 'EXTRACTED' | 'DEFEAT',
    clearedWaves: number
  ) => {
    if (settledRef.current) return;
    settledRef.current = true;
    const tierConf = getMineStageTier(activeTierIdRef.current);
    const tierGoldCap = getMineTierGoldCap(tierConf.id, mineLevel);
    const finalGold = Math.max(
      0,
      Math.min(tierGoldCap, Math.round(earnedGoldRef.current))
    );
    const finalGems = Math.max(
      0,
      Math.min(tierConf.maxGems, Math.round(earnedGemsRef.current))
    );
    setEarnedGold(finalGold);
    setEarnedGems(finalGems);
    setWavesClearedCount(clearedWaves);
    onFinishMineRun(finalGold, finalGems, clearedWaves, tierConf.id);
    setPhase(endPhase);
  };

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

        if (isCrit) {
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

  const awardGoldForEnemyKill = (enemyUid: string, currentWaveIdx: number, delayMs: number) => {
    const tierGoldCap = getMineTierGoldCap(activeTierIdRef.current, mineLevel);
    const remainingRoom = tierGoldCap - earnedGoldRef.current;
    const ceilingRoom = runGoldCeilingRef.current - earnedGoldRef.current;
    const maxAdd = Math.min(remainingRoom, ceilingRoom);
    if (maxAdd <= 0) return;

    const waves = activeWavesRef.current;
    const totalEnemies = Math.max(1, waves.reduce((s, w) => s + w.count, 0));
    const killBudget = runGoldCeilingRef.current * 0.56;
    const waveFactor = 0.8 + (currentWaveIdx / Math.max(1, waves.length - 1)) * 0.4;
    const baseDrop = (killBudget / totalEnemies) * waveFactor;
    const rolled = Math.round(baseDrop * (0.85 + Math.random() * 0.35));
    const gain = Math.max(1, Math.min(maxAdd, rolled));

    earnedGoldRef.current = Math.min(
      tierGoldCap,
      earnedGoldRef.current + gain
    );
    setEarnedGold(earnedGoldRef.current);

    scheduleTimer(() => {
      spawnFloat(
        enemyUid,
        tr(lang, `+${gain} طلا`, `+${gain} Gold`),
        'gold'
      );
    }, delayMs + 150);
  };

  const maybeAwardWaveClearLoot = (clearedWaveIdx: number) => {
    const tierConf = getMineStageTier(activeTierIdRef.current);
    const tierGoldCap = getMineTierGoldCap(tierConf.id, mineLevel);
    const waves = activeWavesRef.current;
    const isFinalWave = clearedWaveIdx >= waves.length - 1;
    const ceilingRoom = Math.min(
      tierGoldCap - earnedGoldRef.current,
      runGoldCeilingRef.current - earnedGoldRef.current
    );
    if (ceilingRoom > 0) {
      let waveGold: number;
      if (isFinalWave) {
        waveGold = ceilingRoom;
      } else {
        const waveClearBudget = runGoldCeilingRef.current * 0.44;
        const share = waveClearBudget / Math.max(1, waves.length);
        const progressWeight = 0.85 + (clearedWaveIdx / Math.max(1, waves.length - 1)) * 0.3;
        waveGold = Math.min(
          ceilingRoom,
          Math.round(share * progressWeight * (0.88 + Math.random() * 0.24))
        );
      }
      if (waveGold > 0) {
        earnedGoldRef.current = Math.min(
          tierGoldCap,
          earnedGoldRef.current + waveGold
        );
        setEarnedGold(earnedGoldRef.current);
      }
    }

    // Occasional lucky Gems chance per wave (up to tier max)
    if (earnedGemsRef.current < tierConf.maxGems) {
      const waveProgress = (clearedWaveIdx + 1) / Math.max(1, waves.length);
      const gemChance = tierConf.gemBonusChance * (0.65 + waveProgress * 0.55);
      if (Math.random() < gemChance) {
        const nextGems = Math.min(tierConf.maxGems, earnedGemsRef.current + 1);
        if (nextGems > earnedGemsRef.current) {
          earnedGemsRef.current = nextGems;
          setEarnedGems(nextGems);
          soundFx.playShardDrop();
          pushLog(
            tr(
              lang,
              `✨ رگه الماس کشف شد! (+1 الماس · کل ${nextGems}/${tierConf.maxGems})`,
              `✨ Gem vein discovered! (+1 Gem · ${nextGems}/${tierConf.maxGems})`
            )
          );
        }
      }
    }
  };

  const startMineExpedition = (tierOverride?: MineTierId) => {
    if (!canEnterMine) return;
    const chosenTierId = tierOverride ?? effectiveTierId;
    const chosenTier = getMineStageTier(chosenTierId);
    if (mineLevel < chosenTier.unlockMineLevel) return;

    clearWaveTimer();
    vfxRef.current?.clearAll();
    soundFx.playSectionEnter('mine');
    onConsumeMineEntry();

    activeTierIdRef.current = chosenTier.id;
    const runWaves = getMineTierWaves(chosenTier.id, mineLevel);
    activeWavesRef.current = runWaves;
    const tierGoldCap = getMineTierGoldCap(chosenTier.id, mineLevel);

    // Random run gold ceiling between 80% and 100% of this tier's gold cap
    const minCeiling = Math.round(tierGoldCap * 0.8);
    runGoldCeilingRef.current =
      minCeiling + Math.floor(Math.random() * (tierGoldCap - minCeiling + 1));
    earnedGoldRef.current = 0;
    earnedGemsRef.current = 0;
    wavesClearedRef.current = 0;
    settledRef.current = false;

    setEarnedGold(0);
    setEarnedGems(0);
    setWavesClearedCount(0);
    setConfirmExtract(false);

    const pUnits = buildPlayerCombatants(save);
    const voicedUnit = pUnits.find((u) => hasHeroVoice(u.templateKey));
    if (voicedUnit) {
      void speakHeroVoice(voicedUnit.templateKey, lang, 'deploy', {
        cooldownMs: 600,
      });
    }
    const eUnits = buildMineWaveEnemies(0, runWaves);
    const initialUnits = [...pUnits, ...eUnits];
    prewarmUnitsSprites(initialUnits);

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
    setBattleLog([
      tr(
        lang,
        `${chosenTier.nameFa} آغاز شد (${runWaves.length} موج · سقف ${tierGoldCap.toLocaleString('en-US')} سکه)!`,
        `${chosenTier.nameEn} started (${runWaves.length} waves · Max ${tierGoldCap.toLocaleString('en-US')} Gold)!`
      ),
    ]);
    setWaveBanner(
      tr(
        lang,
        `موج 1 از ${runWaves.length} · لول ${runWaves[0].minLv}–${runWaves[0].maxLv}`,
        `Wave 1 / ${runWaves.length} · Lv ${runWaves[0].minLv}–${runWaves[0].maxLv}`
      )
    );
    scheduleTimer(() => setWaveBanner(null), 1300);
    setPhase('PLAYING');
  };

  const handleCombatResolution = (
    units: Combatant[],
    waveCleared: boolean,
    lost: boolean
  ) => {
    if (waveTimerRef.current !== null || settledRef.current) return;
    if (lost) {
      waveTimerRef.current = window.setTimeout(() => {
        waveTimerRef.current = null;
        clearWaveTimer();
        soundFx.playDefeat();
        settleMineRewardsOnce('DEFEAT', wavesClearedRef.current);
      }, 420);
      return;
    }
    if (waveCleared) {
      const completedWaves = waveIndex + 1;
      wavesClearedRef.current = completedWaves;
      setWavesClearedCount(completedWaves);
      maybeAwardWaveClearLoot(waveIndex);

      const runWaves = activeWavesRef.current;
      const totalRunWaves = runWaves.length;
      const nextWave = waveIndex + 1;
      if (nextWave < totalRunWaves) {
        setPhase('PAUSED');
        waveTimerRef.current = window.setTimeout(() => {
          waveTimerRef.current = null;
          clearWaveTimer();
          if (settledRef.current) return;

          const healedPlayers = units
            .filter((c) => c.side === 'player' && c.alive)
            .map((p) => ({
              ...p,
              hp: Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.22)),
              mp: p.skillUnlocked ? Math.min(p.maxMp, p.mp + 30) : 0,
              attackTimerSec: p.attackIntervalSec * 0.3,
            }));
          const newEnemies = buildMineWaveEnemies(nextWave, runWaves);
          prewarmUnitsSprites(newEnemies);

          const lvRange = runWaves[nextWave];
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
              `موج ${nextWave + 1} از ${totalRunWaves} · لول ${lvRange.minLv}–${lvRange.maxLv}`,
              `Wave ${nextWave + 1} / ${totalRunWaves} · Lv ${lvRange.minLv}–${lvRange.maxLv}`
            )
          );
          setPhase('PLAYING');
          scheduleTimer(() => setWaveBanner(null), 1300);
        }, 640);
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
          settleMineRewardsOnce('VICTORY', totalRunWaves);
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
          if (next.side === 'enemy') {
            awardGoldForEnemyKill(next.uid, waveIndex, impactDelay);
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
            if (u.side === 'enemy') {
              awardGoldForEnemyKill(u.uid, waveIndex, impactDelay);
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
  }, [phase, speedMult, autoSkills, waveIndex, save.autoSkillUnlocked]);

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

  // === LOBBY SCREEN: COOLDOWN, DAILY LIMIT, RANDOM HERO WAVE PREVIEW & ENTRY ===
  if (phase === 'LOBBY') {
    return (
      <div
        dir={lang === 'en' ? 'ltr' : 'rtl'}
        className="relative w-full h-full overflow-hidden rounded-2xl border border-amber-400/25 bg-[#090D16] shadow-2xl flex flex-col"
      >
        {/* Background Gold Mine Cavern */}
        <img
          src={GOLD_MINE_BACKDROP_URL}
          alt={tr(lang, 'معدن طلا', 'Gold Mine Cavern')}
          loading="eager"
          decoding="sync"
          referrerPolicy="no-referrer"
          className="animate-bg-breeze absolute inset-0 w-full h-full object-cover object-center opacity-45 pointer-events-none select-none"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070A12]/80 via-[#090D16]/65 to-[#070A12]/95" />
        <AmbientBackdrop variant="arena" />

        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 flex flex-col justify-between gap-4">
          {/* Header & Key Rules */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg sm:text-2xl font-black text-amber-300 flex items-center gap-2 flex-wrap">
                  <Pickaxe size={22} className="text-amber-400 shrink-0" aria-hidden="true" />
                  <span>{tr(lang, 'معدن طلا', 'Gold Mine')}</span>
                  <span className="text-xs font-mono-num px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200">
                    {tr(lang, `سطح ${mineLevel}/${MAX_MINE_LEVEL}`, `Lv ${mineLevel}/${MAX_MINE_LEVEL}`)}
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  {tr(
                    lang,
                    'مبارزه استخراجی موج‌به‌موج در برابر هیروهای تصادفی با سطح صعودی',
                    'Wave-by-wave combat extraction against escalating random heroes'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateView('battle')}
                className="px-3 py-1.5 rounded-xl bg-[#131A28]/90 hover:bg-[#1A2438] border border-white/15 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                {tr(lang, 'نقشه مراحل', 'Campaign Map')}
              </button>
            </div>

            {/* Clean Typographic Rule Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              <div className="rounded-xl bg-[#0D1320]/90 border border-amber-400/30 p-3">
                <div className="text-[10.5px] text-slate-400 flex items-center gap-1">
                  <Coins size={12} className="text-amber-300" aria-hidden="true" />
                  <span>{tr(lang, 'سقف استخراج بخش انتخابی', 'Selected Tier Max')}</span>
                </div>
                <div className="text-base sm:text-lg font-black text-amber-300 font-mono-num mt-1">
                  {tr(
                    lang,
                    `تا ${getMineTierGoldCap(selectedTier.id, mineLevel).toLocaleString('en-US')} سکه`,
                    `Up to ${getMineTierGoldCap(selectedTier.id, mineLevel).toLocaleString('en-US')}`
                  )}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {mineLevel > selectedTier.maxRewardMineLevel
                    ? tr(
                        lang,
                        `سقف کامل این بخش (سطح ${selectedTier.maxRewardMineLevel})`,
                        `Tier max cap reached (Lv ${selectedTier.maxRewardMineLevel})`
                      )
                    : tr(
                        lang,
                        `سقف کل معدن: ${mineGlobalGoldCap.toLocaleString('en-US')} سکه`,
                        `Mine cap: ${mineGlobalGoldCap.toLocaleString('en-US')}`
                      )}
                </div>
              </div>

              <div className="rounded-xl bg-[#0D1320]/90 border border-sky-400/30 p-3">
                <div className="text-[10.5px] text-slate-400 flex items-center gap-1">
                  <Gem size={12} className="text-sky-300" aria-hidden="true" />
                  <span>{tr(lang, 'شانس گهگاهی الماس', 'Lucky Gem Bonus')}</span>
                </div>
                <div className="text-base sm:text-lg font-black text-sky-300 font-mono-num mt-1">
                  {tr(lang, `۱ تا ${selectedTier.maxGems} الماس`, `1 – ${selectedTier.maxGems} Gems`)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {tr(lang, `${selectedTier.waveCount} موج · شانس بیشتر در مراحل عمیق`, `${selectedTier.waveCount} waves · Higher in deep tiers`)}
                </div>
              </div>

              <div className="rounded-xl bg-[#0D1320]/90 border border-emerald-400/30 p-3">
                <div className="text-[10.5px] text-slate-400 flex items-center gap-1">
                  <Swords size={12} className="text-emerald-300" aria-hidden="true" />
                  <span>{tr(lang, 'سهمیه روزانه', 'Daily Entries')}</span>
                </div>
                <div className="text-base sm:text-lg font-black text-emerald-300 font-mono-num mt-1">
                  {remainingRunsToday}/{dailyRunLimit}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {tr(lang, `حداکثر ${dailyRunLimit} بار در روز`, `Max ${dailyRunLimit} runs per day`)}
                </div>
              </div>

              <div className="rounded-xl bg-[#0D1320]/90 border border-cyan-400/30 p-3">
                <div className="text-[10.5px] text-slate-400 flex items-center gap-1">
                  <Clock size={12} className="text-cyan-300" aria-hidden="true" />
                  <span>{tr(lang, 'زمان شارژ مجدد', 'Cooldown')}</span>
                </div>
                <div
                  dir="ltr"
                  className={`text-base sm:text-lg font-black font-mono-num tabular-nums mt-1 ${
                    cooldownRemainingMs > 0 ? 'text-rose-300' : 'text-cyan-300'
                  }`}
                >
                  {cooldownRemainingMs > 0
                    ? formatDurationMs(cooldownRemainingMs)
                    : tr(lang, 'آماده!', 'READY')}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {tr(lang, `فاصله هر ورود: ${cooldownHours} ساعت`, `${cooldownHours}h between runs`)}
                </div>
              </div>
            </div>

            {/* Gold Mine Upgrade Panel (5 Upgrades, +30% Cap, -1h Cooldown, +1 Daily Entry per 2 Upgrades) */}
            <div className="rounded-2xl bg-[#0D1320]/92 border border-amber-400/35 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                    <ArrowUpCircle size={15} className="text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{tr(lang, 'ارتقای معدن طلا', 'Upgrade Gold Mine')}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[10.5px] font-mono-num font-bold text-amber-300">
                    {tr(
                      lang,
                      `ارتقا ${mineUpgradesDone}/${MAX_MINE_UPGRADES}`,
                      `Upgrades ${mineUpgradesDone}/${MAX_MINE_UPGRADES}`
                    )}
                  </span>
                  {mineLevel < MAX_MINE_LEVEL ? (
                    <span className="text-[11px] font-bold text-emerald-300 font-mono-num">
                      {tr(
                        lang,
                        `سقف معدن: ${mineGlobalGoldCap.toLocaleString('en-US')} ← ${nextGlobalGoldCap.toLocaleString('en-US')} سکه (+۳۰٪) · فاصله: ${cooldownHours} ← ${nextCooldownHours} ساعت`,
                        `Mine Cap: ${mineGlobalGoldCap.toLocaleString('en-US')} → ${nextGlobalGoldCap.toLocaleString('en-US')} (+30%) · Cooldown: ${cooldownHours}h → ${nextCooldownHours}h`
                      )}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-emerald-300">
                      {tr(lang, 'حداکثر ظرفیت استخراج (سطح ۶) فعال است', 'Max Extraction Capacity (Lv 6) Active')}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {Array.from({ length: MAX_MINE_UPGRADES }, (_, idx) => {
                    const step = idx + 1;
                    const targetLv = step + 1;
                    const done = mineUpgradesDone >= step;
                    const isQuotaBonusStep = step % 2 === 0;
                    const unlocksTier =
                      targetLv === 3 ? '· ۵ موج' : targetLv === 5 ? '· ۷ موج' : '';
                    const unlocksTierEn =
                      targetLv === 3 ? '· 5-Wave' : targetLv === 5 ? '· 7-Wave' : '';
                    return (
                      <div
                        key={step}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-mono-num font-bold flex items-center gap-1 ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-[#090D16]/90 border-white/10 text-slate-400'
                        }`}
                      >
                        <span>
                          {tr(lang, `سطح ${targetLv}`, `Lv.${targetLv}`)}
                        </span>
                        <span className={done ? 'text-amber-200' : 'text-amber-300/80'}>
                          +30%
                        </span>
                        <span className={done ? 'text-sky-200' : 'text-sky-300/80'}>
                          {tr(lang, '· -۱س', '· -1h')}
                        </span>
                        {isQuotaBonusStep && (
                          <span className={done ? 'text-cyan-200' : 'text-cyan-300/85'}>
                            {tr(lang, '· +۱ سهمیه', '· +1 Run')}
                          </span>
                        )}
                        {unlocksTier && (
                          <span className={done ? 'text-emerald-200' : 'text-amber-300'}>
                            {tr(lang, unlocksTier, unlocksTierEn)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {mineLevel < MAX_MINE_LEVEL && (
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-300">
                    <span>
                      {nextDailyRunLimit > dailyRunLimit
                        ? tr(
                            lang,
                            `این ارتقا سهمیه روزانه را از ${dailyRunLimit} به ${nextDailyRunLimit} می‌رساند${
                              mineLevel + 1 === 3
                                ? ' و بخش ۵ موجی را باز می‌کند!'
                                : mineLevel + 1 === 5
                                ? ' و بخش ۷ موجی را باز می‌کند!'
                                : '!'
                            }`,
                            `This upgrade raises daily runs from ${dailyRunLimit} to ${nextDailyRunLimit}${
                              mineLevel + 1 === 3
                                ? ' and unlocks Tier 2 (5 Waves)!'
                                : mineLevel + 1 === 5
                                ? ' and unlocks Tier 3 (7 Waves)!'
                                : '!'
                            }`
                          )
                        : tr(
                            lang,
                            'بخش ۵ موجی در سطح ۳ و بخش ۷ موجی در سطح ۵ باز می‌شود؛ با هر ارتقای معدن، دشمنان تمام بخش‌ها هم قوی‌تر می‌شوند.',
                            'Tier 2 (5 waves) unlocks at Lv 3 and Tier 3 (7 waves) at Lv 5; mine upgrades strengthen enemies across all tiers.'
                          )}
                    </span>
                  </div>
                )}
              </div>

              {mineLevel < MAX_MINE_LEVEL ? (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#080C14] border border-white/10 text-[11px] font-mono-num">
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        save.coins >= mineUpgradeCost.coins ? 'text-amber-300' : 'text-rose-400'
                      }`}
                    >
                      <Coins size={12} aria-hidden="true" />
                      {mineUpgradeCost.coins.toLocaleString('en-US')} {tr(lang, 'سکه', 'Coins')}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">+</span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        save.gems >= mineUpgradeCost.gems ? 'text-sky-300' : 'text-rose-400'
                      }`}
                    >
                      <Gem size={12} aria-hidden="true" />
                      {mineUpgradeCost.gems.toLocaleString('en-US')} {tr(lang, 'الماس', 'Gems')}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!canUpgradeMine}
                    onClick={() => {
                      onUpgradeMine?.();
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    <ArrowUpCircle size={15} aria-hidden="true" />
                    <span>{tr(lang, 'ارتقا معدن (+۳۰٪)', 'Upgrade Mine (+30%)')}</span>
                  </button>
                </div>
              ) : (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 font-extrabold text-xs whitespace-nowrap shrink-0">
                  {tr(
                    lang,
                    `حداکثر سطح (${MAX_MINE_UPGRADES}/${MAX_MINE_UPGRADES}) · ${dailyRunLimit} سهمیه/روز`,
                    `Max Level (${MAX_MINE_UPGRADES}/${MAX_MINE_UPGRADES}) · ${dailyRunLimit}/day`
                  )}
                </div>
              )}
            </div>

            {/* 3 Mine Stage Selector Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
              {MINE_STAGE_TIERS.map((tier) => {
                const isUnlocked = mineLevel >= tier.unlockMineLevel;
                const isSelected = effectiveTierId === tier.id;
                const tierCap = getMineTierGoldCap(tier.id, mineLevel);
                const maxTierCap = getMineGoldCap(tier.maxRewardMineLevel);
                const isAtTierMaxCap = mineLevel >= tier.maxRewardMineLevel;
                const tierWaves = getMineTierWaves(tier.id, mineLevel);
                const firstWaveLv = tierWaves[0]?.minLv ?? 1;
                const lastWaveLv = tierWaves[tierWaves.length - 1]?.maxLv ?? 100;

                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => {
                      if (!isUnlocked) return;
                      soundFx.playUiClick();
                      setSelectedTierId(tier.id);
                    }}
                    className={`tactile-press text-start rounded-2xl border p-3 sm:p-3.5 transition-all flex flex-col justify-between gap-2 ${
                      !isUnlocked
                        ? 'bg-[#090D16]/75 border-slate-700/50 opacity-65 cursor-not-allowed'
                        : isSelected
                        ? 'bg-gradient-to-b from-[#1D160A] to-[#0E1320] border-amber-400 ring-1 ring-amber-300/60 shadow-[0_0_20px_rgba(251,191,36,0.22)] cursor-pointer'
                        : 'bg-[#0D1320]/90 border-white/15 hover:border-amber-400/45 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs sm:text-sm font-black ${
                            !isUnlocked
                              ? 'text-slate-400'
                              : isSelected
                              ? 'text-amber-300'
                              : 'text-white'
                          }`}
                        >
                          {tr(lang, tier.nameFa, tier.nameEn)}
                        </span>
                        {!isUnlocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-600/50 text-[10px] font-bold text-slate-300 shrink-0">
                            <Lock size={10} aria-hidden="true" />
                            <span>
                              {tr(
                                lang,
                                `سطح ${tier.unlockMineLevel}`,
                                `Lv ${tier.unlockMineLevel}`
                              )}
                            </span>
                          </span>
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-mono-num font-extrabold shrink-0 ${
                              isSelected
                                ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                                : 'bg-white/5 border-white/15 text-slate-200'
                            }`}
                          >
                            {tr(lang, `${tier.waveCount} موج`, `${tier.waveCount} Waves`)}
                          </span>
                        )}
                      </div>

                      <p className="text-[10.5px] text-slate-400">
                        {tr(lang, tier.subtitleFa, tier.subtitleEn)}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-white/10 space-y-1 text-[10.5px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">
                          {tr(lang, 'سقف طلا:', 'Max Gold:')}
                        </span>
                        <span
                          className={`font-mono-num font-black ${
                            isUnlocked ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          {isUnlocked
                            ? `${tierCap.toLocaleString('en-US')} ${tr(lang, 'سکه', 'Coins')}`
                            : `${getMineGoldCap(tier.unlockMineLevel).toLocaleString('en-US')}–${maxTierCap.toLocaleString('en-US')}`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">
                          {tr(lang, 'سطح دشمنان:', 'Enemy Lv:')}
                        </span>
                        <span dir="ltr" className="font-mono-num font-bold text-rose-300">
                          Lv {firstWaveLv}–{lastWaveLv}
                        </span>
                      </div>
                      <div className="text-[9.5px] font-bold text-slate-400">
                        {!isUnlocked
                          ? tr(
                              lang,
                              `با ارتقای معدن به سطح ${tier.unlockMineLevel} باز می‌شود`,
                              `Unlocks at Mine Lv ${tier.unlockMineLevel}`
                            )
                          : isAtTierMaxCap && tier.maxRewardMineLevel < MAX_MINE_LEVEL
                          ? tr(
                              lang,
                              `سقف جایزه روی حداکثر سطح ${tier.maxRewardMineLevel} (${maxTierCap.toLocaleString('en-US')} سکه) تثبیت شده`,
                              `Gold capped at Lv ${tier.maxRewardMineLevel} max (${maxTierCap.toLocaleString('en-US')})`
                            )
                          : tr(
                              lang,
                              `هم‌سطح با معدن سطح ${mineLevel} · با ارتقا قوی‌تر می‌شود`,
                              `Scaled to Mine Lv ${mineLevel} · Grows on upgrade`
                            )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Escalation Roadmap for Selected Mine Tier */}
          <div className="rounded-2xl bg-[#0B101B]/88 border border-white/12 p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-300 shrink-0" aria-hidden="true" />
                <span>
                  {tr(
                    lang,
                    `موج‌های ${selectedTier.nameFa} (قدرت دشمنان متناسب با معدن سطح ${mineLevel})`,
                    `${selectedTier.nameEn} Waves (Scaled to Mine Lv ${mineLevel})`
                  )}
                </span>
              </h2>
              <span className="text-[11px] font-mono-num text-slate-400">
                {tr(
                  lang,
                  `بهترین رکورد: موج ${save.mineHighestWave || 0} · کل استخراج: ${(save.mineTotalGoldMined || 0).toLocaleString('en-US')}`,
                  `Best Wave: ${save.mineHighestWave || 0} · Total Mined: ${(save.mineTotalGoldMined || 0).toLocaleString('en-US')}`
                )}
              </span>
            </div>

            <div
              className={`grid grid-cols-2 sm:grid-cols-3 ${
                selectedTierWaves.length === 3
                  ? 'lg:grid-cols-3'
                  : selectedTierWaves.length === 5
                  ? 'lg:grid-cols-5'
                  : 'lg:grid-cols-7'
              } gap-2`}
            >
              {selectedTierWaves.map((wc, idx) => {
                const enoughPower = squadPower >= wc.recommendedPower;
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#111827]/90 border border-white/10 px-2.5 py-2 flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-200">
                      <span>{tr(lang, `موج ${idx + 1}`, `Wave ${idx + 1}`)}</span>
                      <span className="font-mono-num text-[10px] text-slate-400">
                        {wc.count}x
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      className="text-xs font-black font-mono-num text-rose-300 tabular-nums"
                    >
                      Lv {wc.minLv}–{wc.maxLv}
                    </div>
                    <div
                      className={`text-[10px] font-extrabold font-mono-num tabular-nums ${
                        enoughPower ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {tr(
                        lang,
                        `پیشنهادی: ${wc.recommendedPower.toLocaleString('en-US')}`,
                        `Rec: ${wc.recommendedPower.toLocaleString('en-US')}`
                      )}
                    </div>
                    <div className="text-[9.5px] text-slate-400">
                      {(wc.rarityWeights.mythic || 0) >= 20
                        ? tr(lang, 'افسانه‌ای و اسطوره‌ای', 'Legendary & Mythic')
                        : (wc.rarityWeights.legendary || 0) >= 15
                        ? tr(lang, 'حماسی تا افسانه‌ای', 'Epic to Legendary')
                        : tr(lang, 'معمولی تا حماسی', 'Common to Epic')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Squad Check & Launch Bar */}
          <div className="rounded-2xl bg-[#0D1320]/94 border border-amber-400/35 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold text-white">
                <span>
                  {tr(
                    lang,
                    `ترکیب فعلی: ${deployedHeroes.length}/${unlockedSlots} قهرمان`,
                    `Active Squad: ${deployedHeroes.length}/${unlockedSlots} Heroes`
                  )}
                </span>
                <span className="text-amber-300 font-mono-num">
                  {squadPower.toLocaleString('en-US')} PWR
                </span>
              </div>
              {activeSynergyList.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeSynergyList.map((syn) => {
                    const em = ELEMENT_META[syn.element];
                    return (
                      <span
                        key={syn.element}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold ${em.colorText}`}
                        style={{
                          backgroundColor: `${em.hex}1A`,
                          borderColor: `${em.hex}55`,
                        }}
                      >
                        <ElementIcon element={syn.element} size={10} />
                        <span>
                          {getElementName(syn.element, lang, em.nameFa)} +{syn.totalBonusPct}%
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateView('barracks')}
                className="px-3 py-2.5 rounded-xl bg-[#1A2234] hover:bg-[#232E45] border border-cyan-400/35 text-cyan-300 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {tr(lang, 'چیدمان تیم', 'Formation')}
              </button>

              <button
                type="button"
                disabled={!canEnterMine}
                onClick={() => startMineExpedition(selectedTier.id)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl cursor-pointer whitespace-nowrap"
              >
                <Pickaxe size={16} aria-hidden="true" />
                <span>
                  {deployedHeroes.length === 0
                    ? tr(lang, 'ابتدا تیم بچینید', 'Deploy Squad First')
                    : remainingRunsToday <= 0
                    ? tr(
                        lang,
                        `سهمیه امروز تمام شد (${dailyRunLimit}/${dailyRunLimit})`,
                        `Daily Limit Reached (${dailyRunLimit}/${dailyRunLimit})`
                      )
                    : cooldownRemainingMs > 0
                    ? tr(
                        lang,
                        `صبر تا ${formatDurationMs(cooldownRemainingMs)}`,
                        `Wait ${formatDurationMs(cooldownRemainingMs)}`
                      )
                    : tr(
                        lang,
                        `ورود به ${selectedTier.nameFa} (${remainingRunsToday}/${dailyRunLimit})`,
                        `Enter ${selectedTier.nameEn} (${remainingRunsToday}/${dailyRunLimit})`
                      )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === REAL-TIME 6v6 GOLD MINE COMBAT ARENA ===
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

    const spriteSize = isSplitCluster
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
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center">
          {unitFloats.map((fl) => (
            <span
              key={fl.id}
              dir={/^[-+\d]/.test(fl.text) ? 'ltr' : undefined}
              className={`animate-float-dmg text-xs sm:text-sm font-extrabold whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                fl.tone === 'gold'
                  ? 'text-amber-300 text-sm sm:text-base drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                  : fl.tone === 'gene'
                  ? 'text-sky-300 text-sm sm:text-base'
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

        {isPriorityTarget && (
          <div className="pointer-events-none relative z-30 mb-0.5 px-1.5 py-0.5 rounded bg-rose-600 border border-amber-300 text-[8.5px] sm:text-[9px] font-black text-white flex items-center gap-1 shadow-[0_0_12px_rgba(244,63,94,0.85)] whitespace-nowrap">
            <Crosshair size={9} className="text-amber-200 shrink-0" aria-hidden="true" />
            <span>{tr(lang, 'اولویت حمله', 'TARGET')}</span>
          </div>
        )}

        <div
          role={skillReady || canSelectEnemyTarget ? 'button' : undefined}
          tabIndex={skillReady || canSelectEnemyTarget ? 0 : undefined}
          onClick={() => {
            if (skillReady) handleManualSkillCast(unit.uid);
            else if (canSelectEnemyTarget) handleTogglePriorityTarget();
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
          <div className="flex items-center justify-between gap-1 text-[8.5px] sm:text-[9.5px]">
            <span
              className={`truncate flex items-center gap-0.5 transition-all ${
                !unit.alive
                  ? 'line-through text-slate-400'
                  : skillReady
                  ? 'font-black text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                  : 'font-bold text-white'
              }`}
            >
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
              <div className="flex items-center gap-1 mt-0.5">
                <div className="flex-1 h-1 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-75"
                    style={{ width: `${attackPct}%` }}
                  />
                </div>
                <span
                  dir="ltr"
                  className="text-[8px] font-mono-num text-amber-300 leading-none tabular-nums"
                >
                  {remainingAttackSec.toFixed(1)}s
                </span>
              </div>

              {isPlayer && unit.skillUnlocked && (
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
                      skillReady ? 'text-amber-300 animate-pulse' : 'text-sky-300'
                    }`}
                  >
                    {skillReady ? tr(lang, '⚡آماده', '⚡RDY') : `${mpChargePct}%`}
                  </span>
                </div>
              )}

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

        <div
          data-combat-uid={unit.uid}
          onClick={canSelectEnemyTarget ? handleTogglePriorityTarget : undefined}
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
      className={`relative w-full h-full overflow-hidden sm:rounded-2xl border border-amber-400/25 bg-[#070A12] shadow-2xl flex flex-col justify-between ${
        arenaShake ? 'animate-hit-shake' : ''
      }`}
    >
      <img
        src={GOLD_MINE_BACKDROP_URL}
        alt={tr(lang, 'معدن طلا', 'Gold Mine Arena')}
        loading="eager"
        decoding="sync"
        referrerPolicy="no-referrer"
        className="animate-bg-breeze absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#08070C]/55 via-transparent to-[#09080A]/75 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-amber-950/25 via-transparent to-transparent pointer-events-none" />
      <AmbientBackdrop variant="arena" />

      <BattleVfxCanvas ref={vfxRef} containerRef={arenaContainerRef} />

      {/* === TOP GOLD MINE ARENA HUD === */}
      <div className="relative z-30 mx-1.5 mt-[max(0.5rem,env(safe-area-inset-top,0px))] sm:m-3 short-h:my-1 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 bg-[#0A0F1A]/88 backdrop-blur-md border border-amber-400/25 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 short-h:py-1 shadow-lg">
        <div className="flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-sm min-w-0">
          <span className="font-extrabold text-amber-300 flex items-center gap-1 truncate">
            <Pickaxe size={14} className="shrink-0" aria-hidden="true" />
            <span>{tr(lang, activeTier.nameFa, activeTier.nameEn)}</span>
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-slate-200 font-bold font-mono-num shrink-0">
            {tr(lang, `موج ${waveIndex + 1}/${activeWaves.length}`, `Wave ${waveIndex + 1}/${activeWaves.length}`)}
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="font-mono-num text-amber-300 font-black flex items-center gap-1 shrink-0">
            <Coins size={12} aria-hidden="true" />
            <span>
              {earnedGold.toLocaleString('en-US')}/{currentGoldCap.toLocaleString('en-US')}
            </span>
          </span>
          {earnedGems > 0 && (
            <span className="font-mono-num text-sky-300 font-black flex items-center gap-1 shrink-0">
              <Gem size={12} aria-hidden="true" />
              <span>+{earnedGems}</span>
            </span>
          )}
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
            className={`min-h-[28px] sm:min-h-[34px] px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-bold border whitespace-nowrap cursor-pointer flex items-center gap-1 ${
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
            className="min-h-[28px] sm:min-h-[34px] px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-bold bg-[#151C2B] text-slate-200 border border-white/15 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <FastForward size={12} aria-hidden="true" />
            <span className="font-mono-num">{speedMult}x</span>
          </button>

          <button
            type="button"
            onClick={() => setPhase((p) => (p === 'PAUSED' ? 'PLAYING' : 'PAUSED'))}
            className="min-h-[28px] sm:min-h-[34px] px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-bold bg-[#151C2B] text-slate-200 border border-white/15 flex items-center gap-1 whitespace-nowrap cursor-pointer"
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
              if (phase === 'PLAYING' && !confirmExtract) {
                setConfirmExtract(true);
                if (confirmExtractTimerRef.current !== null) {
                  window.clearTimeout(confirmExtractTimerRef.current);
                }
                confirmExtractTimerRef.current = window.setTimeout(() => {
                  setConfirmExtract(false);
                }, 3000);
                return;
              }
              if (confirmExtractTimerRef.current !== null) {
                window.clearTimeout(confirmExtractTimerRef.current);
              }
              setConfirmExtract(false);
              clearWaveTimer();
              vfxRef.current?.clearAll();
              soundFx.playVictory();
              settleMineRewardsOnce('EXTRACTED', wavesClearedRef.current);
            }}
            className={`min-h-[28px] sm:min-h-[34px] px-2.5 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold border whitespace-nowrap cursor-pointer transition-colors ${
              confirmExtract
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200 shadow'
                : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/45'
            }`}
          >
            {confirmExtract
              ? tr(lang, 'تأیید برداشت و خروج؟', 'Extract & Bank?')
              : tr(lang, 'برداشت و خروج', 'Extract')}
          </button>
        </div>
      </div>

      {/* Top-Left Skill Bar + Wave Banner & Focus Target */}
      <div
        dir="ltr"
        className="pointer-events-none relative z-30 px-1.5 sm:px-3 pt-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5"
      >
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
                  const mpPct1 = Math.min(
                    100,
                    Math.round((hero.mp / Math.max(1, hero.uniqueSkill.manaCost)) * 100)
                  );

                  return (
                    <button
                      key={hero.uid}
                      type="button"
                      disabled={!(ready1 || ready2) || phase !== 'PLAYING'}
                      onClick={() => handleManualSkillCast(hero.uid)}
                      className={`shrink-0 w-[86px] sm:w-[104px] text-start p-1 sm:p-1.5 rounded-lg border transition-all flex flex-col gap-0.5 ${
                        !hero.alive
                          ? 'opacity-35 bg-[#0B0F18] border-white/5 cursor-not-allowed'
                          : ready1 || ready2
                          ? 'bg-gradient-to-b from-[#2A210D] to-[#171209] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.4)] cursor-pointer hover:brightness-110'
                          : 'bg-[#0F1420]/90 border-white/10 cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px]">
                        <div className="flex items-center gap-0.5 min-w-0">
                          <ElementIcon element={hero.element} size={10} />
                          <span
                            className={`font-bold truncate ${
                              ready1 || ready2 ? 'text-amber-200' : 'text-white'
                            }`}
                          >
                            {hero.mutationTraits?.chimeraFormId || lang === 'fa'
                              ? hero.nameFa
                              : getCharName(hero.templateKey, lang, hero.nameFa)}
                          </span>
                        </div>
                        <span
                          className={`text-[8.5px] font-mono-num shrink-0 font-extrabold ${
                            ready1 || ready2 ? 'text-amber-300 animate-pulse' : 'text-slate-400'
                          }`}
                        >
                          {!hero.alive
                            ? tr(lang, 'افتاده', 'KO')
                            : ready1 || ready2
                            ? tr(lang, 'آماده', 'RDY')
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
                            ready1 || ready2
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                              : 'bg-sky-400'
                          }`}
                          style={{ width: `${mpPct1}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Wave Banner & Focus Target Pill */}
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
                const targetName = getCharName(focusedUnit.templateKey, lang, focusedUnit.nameFa);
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
                    <span>{tr(lang, `هدف: ${targetName}`, `Target: ${targetName}`)}</span>
                    <X size={11} className="text-rose-200 shrink-0" aria-hidden="true" />
                  </button>
                );
              }
              return null;
            })()}
          </div>
        </div>
      </div>

      {/* 6v6 Battlefield */}
      <div
        dir="ltr"
        className="relative z-10 flex-1 min-h-0 flex flex-col justify-end px-1 sm:px-4 lg:px-8 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 short-h:pb-3"
      >
        <div className="w-full max-h-[75%] sm:max-h-[70%] short-h:max-h-[78%] grid grid-cols-2 gap-1 sm:gap-5 items-end content-end">
          <div className="grid grid-cols-2 gap-0.5 sm:gap-2.5 items-end justify-items-center">
            <div>{renderFormationColumn(playerBack)}</div>
            <div>{renderFormationColumn(playerFront)}</div>
          </div>

          <div className="grid grid-cols-2 gap-0.5 sm:gap-2.5 items-end justify-items-center">
            <div>{renderFormationColumn(enemyFront)}</div>
            <div>{renderFormationColumn(enemyBack)}</div>
          </div>
        </div>
      </div>


      {/* === EXTRACTION RESULT MODAL === */}
      {(phase === 'VICTORY' || phase === 'EXTRACTED' || phase === 'DEFEAT') && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div
            dir={lang === 'en' ? 'ltr' : 'rtl'}
            className="animate-modal-pop w-full max-w-md rounded-2xl bg-[#131823] border border-amber-400/35 p-4 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              {phase === 'DEFEAT' ? (
                <AlertTriangle size={28} className="text-rose-400 shrink-0" />
              ) : (
                <Trophy size={28} className="text-amber-400 shrink-0" />
              )}
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white">
                  {phase === 'VICTORY'
                    ? tr(lang, 'فتح کامل معدن طلا!', 'Gold Mine Conquered!')
                    : phase === 'EXTRACTED'
                    ? tr(lang, 'استخراج موفقیت‌آمیز!', 'Loot Extracted!')
                    : tr(lang, 'عقب‌نشینی از معدن', 'Retreated from Mine')}
                </h2>
                <p className="text-xs text-slate-400">
                  {tr(
                    lang,
                    `${activeTier.nameFa} · ${wavesClearedCount} از ${activeWaves.length} موج پشت سر گذاشته شد`,
                    `${activeTier.nameEn} · ${wavesClearedCount} / ${activeWaves.length} Waves Cleared`
                  )}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0D121B] border border-white/10 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Coins size={15} className="text-amber-300" aria-hidden="true" />
                  <span>{tr(lang, 'طلای استخراج‌شده', 'Gold Mined')}</span>
                </span>
                <span className="font-black text-amber-300 font-mono-num">
                  +{earnedGold.toLocaleString('en-US')}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Gem size={15} className="text-sky-300" aria-hidden="true" />
                  <span>{tr(lang, 'الماس شانسی', 'Lucky Gems')}</span>
                </span>
                <span
                  className={`font-black font-mono-num ${
                    earnedGems > 0 ? 'text-sky-300' : 'text-slate-500'
                  }`}
                >
                  +{earnedGems}
                </span>
              </div>

              <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400">
                {tr(
                  lang,
                  `در معدن طلا هیچ نشان قهرمان یا XP کلن دراپ نمی‌شود. خنک‌سازی بعدی ${cooldownHours} ساعت است.`,
                  `Gold Mine yields Coins + rare Gems only (no Shards or Clan XP). ${cooldownHours}h cooldown started.`
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  clearWaveTimer();
                  vfxRef.current?.clearAll();
                  setPhase('LOBBY');
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-lg"
              >
                {tr(lang, 'بازگشت به ورودی معدن', 'Back to Mine')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
