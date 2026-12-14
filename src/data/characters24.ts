import {
  CampaignStage,
  CharacterTemplate,
  ClanState,
  ElementType,
  HeroSortBy,
  HeroUnit,
  LuckyChestDef,
  PrimaryStrength,
  RarityType,
  RoleType,
  SortDirection,
  SquadSlot,
  StatusEffectType,
  StorePackage,
} from '../types/game';
import { resolveChimeraById } from './chimeraCatalog';

export const SIMPLE_UPGRADE_COIN_COST = 100;
export const MIN_HERO_START_LEVEL = 1;
export const MAX_HERO_UPGRADE_LEVEL = 100;
export const MIN_SKILL_UNLOCK_LEVEL = 5;

export const UPGRADE_TIER_COIN_COSTS = [
  100, // Lv 1..4
  160, // Lv 5..9
  240, // Lv 10..14
  340, // Lv 15..19
  460, // Lv 20..24
  600, // Lv 25..29
  760, // Lv 30..34
  950, // Lv 35..39
  1160, // Lv 40..44
  1400, // Lv 45..49
];

export const RARITY_UPGRADE_COST_MULT: Record<RarityType, number> = {
  common: 1.0,
  rare: 1.35,
  epic: 1.75,
  legendary: 2.25,
  mythic: 2.85,
};

export const RARITY_UPGRADE_COST_INCREASE_PCT: Record<RarityType, number> = {
  common: 0.2,
  rare: 0.2875,
  epic: 0.375,
  legendary: 0.4625,
  mythic: 0.55,
};

export const RARITY_UPGRADE_STAT_MULT: Record<RarityType, number> = {
  common: 1.0,
  rare: 1.2,
  epic: 1.45,
  legendary: 1.75,
  mythic: 2.85,
};

export const MYTHIC_POWER_STAT_MULT = 1.24;

export interface AscensionStepFactors {
  hpAtkMult: number;
  defMult: number;
  mpMult: number;
  critGain: number;
  spdFactor: number;
  skillGain: number;
}

export function getAscensionStepFactors(
  targetRarity: RarityType,
  isChimera = false
): AscensionStepFactors {
  const isMythicStep = targetRarity === 'mythic';
  if (isChimera) {
    return {
      hpAtkMult: isMythicStep ? 1.055 : 1.05,
      defMult: isMythicStep ? 1.05 : 1.045,
      mpMult: isMythicStep ? 1.045 : 1.04,
      critGain: isMythicStep ? 2 : 1,
      spdFactor: isMythicStep ? 0.99 : 0.992,
      skillGain: isMythicStep ? 0.18 : 0.12,
    };
  }
  return {
    hpAtkMult: isMythicStep ? 1.11 : 1.09,
    defMult: isMythicStep ? 1.1 : 1.08,
    mpMult: isMythicStep ? 1.08 : 1.06,
    critGain: isMythicStep ? 3 : 2,
    spdFactor: isMythicStep ? 0.975 : 0.985,
    skillGain: isMythicStep ? 0.2 : 0.14,
  };
}

export interface ChimeraTierProfile {
  statMult: number;
  mpMult: number;
  spdMult: number;
  upgMult: number;
  fuseHpAtk: number;
  fuseSpdMult: number;
}

export function getChimeraTierProfile(
  hiRank: number,
  loRank: number
): ChimeraTierProfile {
  if (hiRank >= 4) {
    if (loRank >= 4) {
      return { statMult: 1.4, mpMult: 1.22, spdMult: 0.89, upgMult: 3.45, fuseHpAtk: 1.24, fuseSpdMult: 0.89 };
    }
    if (loRank === 3) {
      return { statMult: 1.29, mpMult: 1.18, spdMult: 0.91, upgMult: 3.16, fuseHpAtk: 1.18, fuseSpdMult: 0.91 };
    }
    if (loRank === 2) {
      return { statMult: 1.21, mpMult: 1.14, spdMult: 0.93, upgMult: 3.04, fuseHpAtk: 1.13, fuseSpdMult: 0.94 };
    }
    if (loRank === 1) {
      return { statMult: 1.17, mpMult: 1.12, spdMult: 0.945, upgMult: 2.82, fuseHpAtk: 1.14, fuseSpdMult: 0.935 };
    }
    return { statMult: 1.08, mpMult: 1.09, spdMult: 0.985, upgMult: 3.04, fuseHpAtk: 1.01, fuseSpdMult: 1.04 };
  }
  if (hiRank === 3 && loRank === 3) {
    return { statMult: 1.01, mpMult: 1.04, spdMult: 0.99, upgMult: 2.15, fuseHpAtk: 0.98, fuseSpdMult: 1.03 };
  }
  if (hiRank === 3) {
    const upg = loRank === 2 ? 1.96 : loRank === 1 ? 1.88 : 1.8;
    return { statMult: 1.0, mpMult: 1.03, spdMult: 0.995, upgMult: upg, fuseHpAtk: 0.94, fuseSpdMult: 1.05 };
  }
  if (hiRank === 2) {
    const upg = loRank === 2 ? 1.9 : loRank === 1 ? 1.84 : 1.79;
    return { statMult: 1.0, mpMult: 1.02, spdMult: 1.0, upgMult: upg, fuseHpAtk: 0.98, fuseSpdMult: 1.02 };
  }
  if (hiRank === 1) {
    const upg = loRank === 1 ? 1.82 : 1.78;
    return { statMult: 1.0, mpMult: 1.01, spdMult: 1.0, upgMult: upg, fuseHpAtk: 1.02, fuseSpdMult: 1.0 };
  }
  return { statMult: 1.0, mpMult: 1.0, spdMult: 1.0, upgMult: 1.76, fuseHpAtk: 1.04, fuseSpdMult: 0.99 };
}

const ASCENDED_MYTHIC_HERO_PROFILE: Record<
  RarityType,
  { statMult: number; mpMult: number; spdMult: number; upgMult: number }
> = {
  common: { statMult: 1.01, mpMult: 1.03, spdMult: 0.99, upgMult: 1.78 },
  rare: { statMult: 1.03, mpMult: 1.05, spdMult: 0.985, upgMult: 1.86 },
  epic: { statMult: 1.05, mpMult: 1.07, spdMult: 0.98, upgMult: 1.98 },
  legendary: { statMult: 1.08, mpMult: 1.08, spdMult: 0.97, upgMult: 2.15 },
  mythic: { statMult: MYTHIC_POWER_STAT_MULT, mpMult: 1.16, spdMult: 0.94, upgMult: RARITY_UPGRADE_STAT_MULT.mythic },
};

const ASCENDED_MYTHIC_BOSS_PROFILE: Record<
  RarityType,
  { statMult: number; mpMult: number; spdMult: number; upgMult: number }
> = {
  common: { statMult: 1.01, mpMult: 1.03, spdMult: 0.99, upgMult: 1.76 },
  rare: { statMult: 1.02, mpMult: 1.04, spdMult: 0.99, upgMult: 1.78 },
  epic: { statMult: 1.03, mpMult: 1.05, spdMult: 0.99, upgMult: 1.8 },
  legendary: { statMult: 1.02, mpMult: 1.05, spdMult: 0.99, upgMult: 1.76 },
  mythic: { statMult: MYTHIC_POWER_STAT_MULT, mpMult: 1.16, spdMult: 0.94, upgMult: RARITY_UPGRADE_STAT_MULT.mythic },
};

export function getUpgradeStepCoinCost(
  currentLevel: number,
  rarity: RarityType = 'common'
): number {
  const lv = Math.max(MIN_HERO_START_LEVEL, currentLevel || MIN_HERO_START_LEVEL);
  if (lv >= MAX_HERO_UPGRADE_LEVEL) return 0;
  const step = lv - MIN_HERO_START_LEVEL;
  const basePerLevel = 100 + step * 10 + 0.35 * step * step;
  const rarityMult =
    (RARITY_UPGRADE_COST_MULT[rarity] ?? 1) *
    (1 + (RARITY_UPGRADE_COST_INCREASE_PCT[rarity] ?? 0.2));
  const raw = basePerLevel * rarityMult;
  return Math.max(5, Math.round(raw / 5) * 5);
}

export function getTotalUpgradeCoinsSpent(
  level: number,
  rarity: RarityType = 'common'
): number {
  const target = Math.min(
    MAX_HERO_UPGRADE_LEVEL,
    Math.max(MIN_HERO_START_LEVEL, level || MIN_HERO_START_LEVEL)
  );
  let total = 0;
  for (let lv = MIN_HERO_START_LEVEL; lv < target; lv++) {
    total += getUpgradeStepCoinCost(lv, rarity);
  }
  return total;
}

export function getMultiUpgradePlan(
  currentLevel: number,
  coins: number,
  maxSteps = 5,
  rarity: RarityType = 'common'
): { steps: number; totalCost: number } {
  let lv = Math.max(MIN_HERO_START_LEVEL, currentLevel || MIN_HERO_START_LEVEL);
  let steps = 0;
  let totalCost = 0;
  while (steps < maxSteps && lv < MAX_HERO_UPGRADE_LEVEL) {
    const stepCost = getUpgradeStepCoinCost(lv, rarity);
    if (coins < totalCost + stepCost) break;
    totalCost += stepCost;
    lv++;
    steps++;
  }
  return { steps, totalCost };
}

export function getNextLevelStepBonusPercent(
  currentLevel: number,
  isPrimary: boolean,
  rarity: RarityType = 'common'
): number {
  const lv = Math.max(MIN_HERO_START_LEVEL, currentLevel || MIN_HERO_START_LEVEL);
  if (lv >= MAX_HERO_UPGRADE_LEVEL) return 0;
  const stepIdx = lv - MIN_HERO_START_LEVEL;
  const base = isPrimary ? 0.5 : 0.3;
  const inc = isPrimary ? 0.2 : 0.1;
  const mult = RARITY_UPGRADE_STAT_MULT[rarity] ?? 1;
  return Number(((base + stepIdx * inc) * mult).toFixed(1));
}

export function getCumulativeUpgradeFraction(
  level: number,
  isPrimary: boolean,
  rarity: RarityType = 'common',
  upgradeStatMultOverride?: number
): number {
  const n = Math.max(
    0,
    Math.min(MAX_HERO_UPGRADE_LEVEL, level || MIN_HERO_START_LEVEL) -
      MIN_HERO_START_LEVEL
  );
  if (n === 0) return 0;
  const base = isPrimary ? 0.005 : 0.003;
  const inc = isPrimary ? 0.002 : 0.001;
  const mult = upgradeStatMultOverride ?? (RARITY_UPGRADE_STAT_MULT[rarity] ?? 1);
  return (n * base + (inc * n * (n - 1)) / 2) * mult;
}

export function isHeroSkillUnlocked(levelOrHero: number | Pick<HeroUnit, 'upgradeCount'>): boolean {
  const lv =
    typeof levelOrHero === 'number'
      ? levelOrHero
      : levelOrHero.upgradeCount || MIN_HERO_START_LEVEL;
  return lv >= MIN_SKILL_UNLOCK_LEVEL;
}

export const ARENA_BACKDROP_URL =
  '/src/assets/images/arena_citadel_courtyard_1796912316357.jpg';

export interface ArenaStageTheme {
  key: string;
  nameFa: string;
  nameEn: string;
  imageUrl: string;
  imgFilterClass?: string;
  scrimClass: string;
  floorMistClass: string;
}

export const ARENA_STAGE_THEMES: ArenaStageTheme[] = [
  {
    key: 'ashen_gate',
    nameFa: 'دروازه خاکستر',
    nameEn: 'Ashen Gate',
    imageUrl: '/src/assets/images/arena_ashen_gate_1796981500214.jpg',
    scrimClass: 'bg-gradient-to-b from-[#08090F]/55 via-transparent to-[#09080C]/72',
    floorMistClass: 'bg-gradient-to-t from-amber-950/20 via-transparent to-transparent',
  },
  {
    key: 'coral_coast',
    nameFa: 'ساحل مرجانی',
    nameEn: 'Coral Coast',
    imageUrl: '/src/assets/images/arena_coral_coast_1796981500877.jpg',
    scrimClass: 'bg-gradient-to-b from-[#04101A]/52 via-transparent to-[#061119]/70',
    floorMistClass: 'bg-gradient-to-t from-cyan-950/20 via-transparent to-transparent',
  },
  {
    key: 'basalt_volcano',
    nameFa: 'آتشفشان بازالت',
    nameEn: 'Basalt Volcano',
    imageUrl: '/src/assets/images/arena_basalt_volcano_1796981500435.jpg',
    scrimClass: 'bg-gradient-to-b from-[#120605]/55 via-transparent to-[#120504]/74',
    floorMistClass: 'bg-gradient-to-t from-orange-950/24 via-transparent to-transparent',
  },
  {
    key: 'shadow_plains',
    nameFa: 'دشت تاریک',
    nameEn: 'Shadow Plains',
    imageUrl: '/src/assets/images/arena_shadow_plains_1796981501371.jpg',
    scrimClass: 'bg-gradient-to-b from-[#06090F]/58 via-transparent to-[#050A09]/74',
    floorMistClass: 'bg-gradient-to-t from-emerald-950/22 via-transparent to-transparent',
  },
  {
    key: 'frost_gorge',
    nameFa: 'تنگه یخبندان',
    nameEn: 'Frostbite Gorge',
    imageUrl: '/src/assets/images/arena_frost_gorge_1796981503362.jpg',
    scrimClass: 'bg-gradient-to-b from-[#050D1A]/52 via-transparent to-[#06101B]/72',
    floorMistClass: 'bg-gradient-to-t from-sky-950/22 via-transparent to-transparent',
  },
  {
    key: 'shadow_temple',
    nameFa: 'معبد سایه',
    nameEn: 'Shadow Temple',
    imageUrl: '/src/assets/images/arena_runiverse_backdrop_1796848711166.jpg',
    scrimClass: 'bg-gradient-to-b from-[#090612]/58 via-transparent to-[#080610]/74',
    floorMistClass: 'bg-gradient-to-t from-violet-950/24 via-transparent to-transparent',
  },
  {
    key: 'sunsteel_citadel',
    nameFa: 'دژ خورشید',
    nameEn: 'Sunsteel Citadel',
    imageUrl: '/src/assets/images/arena_citadel_courtyard_1796912316357.jpg',
    scrimClass: 'bg-gradient-to-b from-[#060910]/58 via-transparent to-[#060910]/74',
    floorMistClass: 'bg-gradient-to-t from-amber-900/18 via-transparent to-transparent',
  },
  {
    key: 'chimera_throne',
    nameFa: 'عرش کهکشانی',
    nameEn: 'Astral Warlord Throne',
    imageUrl: '/src/assets/images/arena_basalt_volcano_1796981500435.jpg',
    imgFilterClass: 'hue-rotate-[258deg] saturate-125 brightness-95',
    scrimClass: 'bg-gradient-to-b from-[#130618]/58 via-transparent to-[#0F0516]/76',
    floorMistClass: 'bg-gradient-to-t from-fuchsia-950/25 via-transparent to-transparent',
  },
  {
    key: 'abyssal_trench',
    nameFa: 'مغاک سحابی',
    nameEn: 'Nebula Trench',
    imageUrl: '/src/assets/images/arena_shadow_plains_1796981501371.jpg',
    imgFilterClass: 'hue-rotate-[115deg] saturate-150 contrast-110 brightness-90',
    scrimClass: 'bg-gradient-to-b from-[#040819]/60 via-transparent to-[#040615]/78',
    floorMistClass: 'bg-gradient-to-t from-indigo-950/28 via-transparent to-transparent',
  },
  {
    key: 'eternal_crown',
    nameFa: 'تاج ابدیت',
    nameEn: 'Crown of Eternity',
    imageUrl: '/src/assets/images/arena_eternal_crown_1796981505382.jpg',
    scrimClass: 'bg-gradient-to-b from-[#0C0818]/54 via-transparent to-[#090612]/74',
    floorMistClass: 'bg-gradient-to-t from-amber-950/20 via-transparent to-transparent',
  },
  {
    key: 'crystal_rift',
    nameFa: 'برزخ سنگ و بلور',
    nameEn: 'Obsidian Crystal Rift',
    imageUrl: '/src/assets/images/arena_frost_gorge_1796981503362.jpg',
    imgFilterClass: 'hue-rotate-[172deg] saturate-135 contrast-110 brightness-90',
    scrimClass: 'bg-gradient-to-b from-[#0D0914]/56 via-transparent to-[#0E0A08]/76',
    floorMistClass: 'bg-gradient-to-t from-amber-950/26 via-transparent to-transparent',
  },
  {
    key: 'starforge_caldera',
    nameFa: 'کوره اختران سوخته',
    nameEn: 'Starforge Caldera',
    imageUrl: '/src/assets/images/arena_basalt_volcano_1796981500435.jpg',
    imgFilterClass: 'hue-rotate-[335deg] saturate-150 contrast-112 brightness-92',
    scrimClass: 'bg-gradient-to-b from-[#16050A]/58 via-transparent to-[#140507]/78',
    floorMistClass: 'bg-gradient-to-t from-rose-950/28 via-transparent to-transparent',
  },
  {
    key: 'tempest_spire',
    nameFa: 'تالار طوفان یخ‌زده',
    nameEn: 'Tempest Spire',
    imageUrl: '/src/assets/images/arena_coral_coast_1796981500877.jpg',
    imgFilterClass: 'hue-rotate-[32deg] saturate-145 contrast-112 brightness-88',
    scrimClass: 'bg-gradient-to-b from-[#040E1C]/58 via-transparent to-[#050C1B]/78',
    floorMistClass: 'bg-gradient-to-t from-cyan-950/28 via-transparent to-transparent',
  },
  {
    key: 'genesis_throne',
    nameFa: 'تخت نهایی آفرینش',
    nameEn: 'Genesis Apex Throne',
    imageUrl: '/src/assets/images/arena_genesis_throne_1797006296331.jpg',
    scrimClass: 'bg-gradient-to-b from-[#080716]/54 via-transparent to-[#090614]/76',
    floorMistClass: 'bg-gradient-to-t from-violet-950/26 via-transparent to-transparent',
  },
  {
    key: 'chronos_vault',
    nameFa: 'ساعت‌خانه کیهان',
    nameEn: 'Astral Chronovault',
    imageUrl: '/src/assets/images/arena_eternal_crown_1796981505382.jpg',
    imgFilterClass: 'hue-rotate-[192deg] saturate-135 contrast-110 brightness-92',
    scrimClass: 'bg-gradient-to-b from-[#050E1E]/56 via-transparent to-[#060C18]/76',
    floorMistClass: 'bg-gradient-to-t from-cyan-950/26 via-transparent to-transparent',
  },
  {
    key: 'venom_sanctum',
    nameFa: 'بیشه زهر و زمرد',
    nameEn: 'Verdant Venom Sanctum',
    imageUrl: '/src/assets/images/arena_shadow_plains_1796981501371.jpg',
    imgFilterClass: 'hue-rotate-[38deg] saturate-150 contrast-112 brightness-88',
    scrimClass: 'bg-gradient-to-b from-[#04140B]/58 via-transparent to-[#05120A]/78',
    floorMistClass: 'bg-gradient-to-t from-emerald-950/28 via-transparent to-transparent',
  },
  {
    key: 'inferno_abyss',
    nameFa: 'کوره اژدهای سه‌سر',
    nameEn: 'Infernal Hydra Abyss',
    imageUrl: '/src/assets/images/arena_basalt_volcano_1796981500435.jpg',
    imgFilterClass: 'hue-rotate-[350deg] saturate-160 contrast-114 brightness-90',
    scrimClass: 'bg-gradient-to-b from-[#170505]/58 via-transparent to-[#140404]/78',
    floorMistClass: 'bg-gradient-to-t from-red-950/28 via-transparent to-transparent',
  },
  {
    key: 'void_abyss_sea',
    nameFa: 'اقیانوس خلأ منجمد',
    nameEn: 'Abyssal Void Trench',
    imageUrl: '/src/assets/images/arena_frost_gorge_1796981503362.jpg',
    imgFilterClass: 'hue-rotate-[222deg] saturate-145 contrast-112 brightness-88',
    scrimClass: 'bg-gradient-to-b from-[#04081B]/58 via-transparent to-[#040717]/78',
    floorMistClass: 'bg-gradient-to-t from-indigo-950/28 via-transparent to-transparent',
  },
  {
    key: 'star_dominion',
    nameFa: 'سپهر فرمانروایان اختر',
    nameEn: 'Astral Star Dominion',
    imageUrl: '/src/assets/images/arena_omega_sanctum_1797115979302.jpg',
    imgFilterClass: 'hue-rotate-[28deg] saturate-125 contrast-108 brightness-95',
    scrimClass: 'bg-gradient-to-b from-[#06091B]/54 via-transparent to-[#060818]/76',
    floorMistClass: 'bg-gradient-to-t from-sky-950/24 via-transparent to-transparent',
  },
  {
    key: 'omega_sanctum',
    nameFa: 'معبد بی‌نهایت اُمگا',
    nameEn: 'Omega Infinity Sanctum',
    imageUrl: '/src/assets/images/arena_omega_sanctum_1797115979302.jpg',
    scrimClass: 'bg-gradient-to-b from-[#090616]/52 via-transparent to-[#080514]/76',
    floorMistClass: 'bg-gradient-to-t from-purple-950/26 via-transparent to-transparent',
  },
];

export const ARENA_STAGE_BACKDROP_URLS: string[] = Array.from(
  new Set(ARENA_STAGE_THEMES.map((t) => t.imageUrl))
);

export function getArenaThemeForStage(stageOrder: number): ArenaStageTheme {
  const safeOrder = Math.max(1, Math.floor(stageOrder || 1));
  const blockIndex = Math.min(
    ARENA_STAGE_THEMES.length - 1,
    Math.floor((safeOrder - 1) / 5)
  );
  return ARENA_STAGE_THEMES[blockIndex];
}

export const GOLD_MINE_BACKDROP_URL =
  '/src/assets/images/arena_gold_mine_1797006296515.jpg';

export const BATTLE_MAP_URL =
  '/src/assets/images/battle_campaign_map_1796854196796.jpg';

export const BATTLE_VERTICAL_MAP_URL =
  '/src/assets/images/battle_vertical_map_1796908957236.jpg';

export const TOWN_MAP_URL =
  '/src/assets/images/town_hub_map_1796850242170.jpg';

export const TITLE_SPLASH_URL =
  '/src/assets/images/title_splash_art_1796854518177.jpg';

export const CHEST_ART_URLS = {
  bronze: '/src/assets/images/chest_bronze_art_1796855365648.jpg',
  gold: '/src/assets/images/chest_gold_art_1796855365567.jpg',
  mythic: '/src/assets/images/chest_mythic_art_1796855365202.jpg',
};

export const SPRITE_URLS = {
  ashDrake: '/src/assets/images/sprite_ash_drake_1796849154593.jpg',
  voltFenrir: '/src/assets/images/sprite_volt_fenrir_1796849158673.jpg',
  basaltGolem: '/src/assets/images/sprite_basalt_golem_1796849155193.jpg',
  obsidianWraith: '/src/assets/images/sprite_obsidian_wraith_1796849154977.jpg',
  coralHydra: '/src/assets/images/sprite_coral_hydra_1796849156018.jpg',
  bossChimera: '/src/assets/images/sprite_boss_chimera_1796849156244.jpg',
  solarLion: '/src/assets/images/sprite_solar_lion_1796850243063.jpg',
  frostPhoenix: '/src/assets/images/frost_phoenix_clean_1797111440500.jpg',
  voltLynx: '/src/assets/images/volt_lynx_clean_1797113301387.jpg',
  ironBoar: '/src/assets/images/sprite_iron_boar_1796850244701.jpg',
  venomScorpion: '/src/assets/images/sprite_venom_scorpion_1796850244535.jpg',
  plagueLich: '/src/assets/images/sprite_plague_lich_1796850244628.jpg',
  sheetCommon: '/src/assets/images/sheet_common_monsters_1796851216439.jpg',
  sheetBeast: '/src/assets/images/sheet_beast_monsters_1796851216531.jpg',
  sheetEpic: '/src/assets/images/sheet_epic_monsters_1796851217973.jpg',
  sheetLegendary: '/src/assets/images/sheet_legendary_mutants_1796851218701.jpg',
  bossesSheet1: '/src/assets/images/bosses_realm_1_4_1796910278924.jpg',
  bossesSheet2: '/src/assets/images/bosses_realm_5_8_1796910279150.jpg',
  voltSerpent: '/src/assets/images/hero_volt_serpent_1796928755774.jpg',
  pyroValkyr: '/src/assets/images/hero_pyro_valkyr_1796928757637.jpg',
  bossCelestialKraken: '/src/assets/images/boss_celestial_kraken_1796928757492.jpg',
  bossEternalPrimarch: '/src/assets/images/boss_eternal_primarch_hq_1797107009609.jpg',
  bossMagmadon: '/src/assets/images/magmadon_boss_large_1797111438117.jpg',
  bossObsidianColossus: '/src/assets/images/boss_obsidian_colossus_1797006292866.jpg',
  bossEclipseEmpress: '/src/assets/images/boss_eclipse_empress_1797006293966.jpg',
  bossTempestArchon: '/src/assets/images/tempest_archon_clean_1797111439840.jpg',
  bossGenesisChimera: '/src/assets/images/boss_genesis_chimera_1797006295159.jpg',
  bossesPair1516: '/src/assets/images/bosses_realm_15_16_pair_1797115975633.jpg',
  bossesPair1718: '/src/assets/images/bosses_realm_17_18_pair_1797115976308.jpg',
  bossStarSovereign: '/src/assets/images/boss_star_sovereign_1797115975911.jpg',
  bossOmegaChimera: '/src/assets/images/boss_omega_chimera_1797115977084.jpg',
};

const Q_LINES = {
  tl: { x: 0.015, y: 0.015, w: 0.468, h: 0.468 },
  tr: { x: 0.517, y: 0.015, w: 0.468, h: 0.468 },
  bl: { x: 0.015, y: 0.517, w: 0.468, h: 0.468 },
  br: { x: 0.517, y: 0.517, w: 0.468, h: 0.468 },
};

const Q_CLEAN = {
  tl: { x: 0.01, y: 0.01, w: 0.48, h: 0.48 },
  tr: { x: 0.51, y: 0.01, w: 0.48, h: 0.48 },
  bl: { x: 0.01, y: 0.51, w: 0.48, h: 0.48 },
  br: { x: 0.51, y: 0.51, w: 0.48, h: 0.48 },
};

export const ELEMENT_META: Record<
  ElementType,
  { nameFa: string; colorText: string; hex: string; strongAgainst: ElementType; weakAgainst: ElementType }
> = {
  pyro: { nameFa: 'آتش', colorText: 'text-orange-400', hex: '#F97316', strongAgainst: 'terra', weakAgainst: 'hydro' },
  volt: { nameFa: 'آذرخش', colorText: 'text-amber-300', hex: '#FBBF24', strongAgainst: 'hydro', weakAgainst: 'terra' },
  terra: { nameFa: 'سنگ', colorText: 'text-emerald-400', hex: '#34D399', strongAgainst: 'volt', weakAgainst: 'pyro' },
  hydro: { nameFa: 'آب و یخ', colorText: 'text-cyan-300', hex: '#22D3EE', strongAgainst: 'pyro', weakAgainst: 'volt' },
  void: { nameFa: 'سایه', colorText: 'text-violet-300', hex: '#A78BFA', strongAgainst: 'void', weakAgainst: 'void' },
};

export const RARITY_ORDER: RarityType[] = [
  'common',
  'rare',
  'epic',
  'legendary',
  'mythic',
];

export const RARITY_RANK: Record<RarityType, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  mythic: 4,
};

export const NEXT_RARITY: Record<RarityType, RarityType | null> = {
  common: 'rare',
  rare: 'epic',
  epic: 'legendary',
  legendary: 'mythic',
  mythic: null,
};

export function sortByRarityAsc<T extends { rarity: RarityType }>(
  items: T[],
  tieBreaker?: (a: T, b: T) => number
): T[] {
  return [...items].sort((a, b) => {
    const diff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
    if (diff !== 0) return diff;
    return tieBreaker ? tieBreaker(a, b) : 0;
  });
}

export function sortByRarityDesc<T extends { rarity: RarityType }>(
  items: T[],
  tieBreaker?: (a: T, b: T) => number
): T[] {
  return [...items].sort((a, b) => {
    const diff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
    if (diff !== 0) return diff;
    return tieBreaker ? tieBreaker(a, b) : 0;
  });
}

export const RARITY_META: Record<
  RarityType,
  { nameFa: string; colorText: string; borderClass: string; hex: string }
> = {
  common: {
    nameFa: 'معمولی',
    colorText: 'text-slate-300',
    borderClass: 'border-slate-400/35',
    hex: '#94A3B8',
  },
  rare: {
    nameFa: 'کمیاب',
    colorText: 'text-sky-300',
    borderClass: 'border-sky-400/45',
    hex: '#38BDF8',
  },
  epic: {
    nameFa: 'حماسی',
    colorText: 'text-violet-300',
    borderClass: 'border-violet-400/50',
    hex: '#A78BFA',
  },
  legendary: {
    nameFa: 'افسانه‌ای',
    colorText: 'text-amber-300',
    borderClass: 'border-amber-400/60',
    hex: '#FBBF24',
  },
  mythic: {
    nameFa: 'اسطوره‌ای',
    colorText: 'text-rose-400',
    borderClass: 'border-rose-400/75',
    hex: '#FB7185',
  },
};

export const STRENGTH_META: Record<PrimaryStrength, { nameFa: string; nameEn: string }> = {
  hp: { nameFa: 'جان (HP)', nameEn: 'Max HP' },
  atk: { nameFa: 'قدرت ضربه (ATK)', nameEn: 'Attack (ATK)' },
  def: { nameFa: 'دفاع (DEF)', nameEn: 'Defense (DEF)' },
  mp: { nameFa: 'انرژی جادو (MP)', nameEn: 'Max Mana (MP)' },
  spd: { nameFa: 'سرعت حمله (تایم)', nameEn: 'Attack Speed' },
  crit: { nameFa: 'ضربه مهلک (CRIT)', nameEn: 'Crit Chance' },
};

const PERSIAN_KEY_DIGITS: Record<number, string> = {
  2: '۲',
  3: '۳',
  4: '۴',
  5: '۵',
  6: '۶',
};

export function formatKeyCountBadge(count: number, lang: 'fa' | 'en'): string {
  if (count <= 1) return lang === 'en' ? 'Key' : 'شاخص';
  if (lang === 'en') return `${count} Keys`;
  return `${PERSIAN_KEY_DIGITS[count] || count} شاخص`;
}

export const ROLE_META: Record<RoleType, { nameFa: string }> = {
  vanguard: { nameFa: 'خط‌شکن' },
  striker: { nameFa: 'مهاجم' },
  tactician: { nameFa: 'تاکتیسین' },
  mystic: { nameFa: 'پشتیبان' },
};

export const STATUS_META: Record<StatusEffectType, { shortFa: string; isPositive: boolean }> = {
  burn: { shortFa: 'سوختگی', isPositive: false },
  shock: { shortFa: 'شوک', isPositive: false },
  shield: { shortFa: 'سپر', isPositive: true },
  haste: { shortFa: 'شتاب', isPositive: true },
  slow: { shortFa: 'کندی', isPositive: false },
  weaken: { shortFa: 'تضعیف', isPositive: false },
  regen: { shortFa: 'ترمیم', isPositive: true },
};

// === 26 UNIQUE HEROES ===
export const CHARACTERS_24: CharacterTemplate[] = [
  {
    key: 'volt_fenrir',
    nameFa: 'گرگ آذرخش',
    titleFa: 'تبرزن طوفان',
    element: 'volt',
    role: 'striker',
    rarity: 'rare',
    primaryStrength: 'spd',
    attackIntervalSec: 1.9,
    attackStyle: 'axe_cleave',
    geneDropChance: 14,
    geneFusionCost: 28,
    grantTrait: { horns: 'thunder', labelFa: 'شاخ صاعقه + شتاب حمله' },
    fullBodyUrl: SPRITE_URLS.voltFenrir,
    baseStats: { hp: 860, atk: 126, def: 54, mp: 102, crit: 22 },
    uniqueSkill: {
      id: 'sk_volt_fenrir',
      nameFa: 'تبر رعد ویرانگر',
      descriptionFa: 'گرگ تبر خود را بالا برده و با صاعقه به دشمنان ضربه می‌زند.',
      element: 'volt',
      kind: 'attack',
      powerMultiplier: 1.85,
      cooldownSec: 5.5,
      manaCost: 40,
      targetType: 'single_enemy',
      statusEffect: { type: 'shock', durationSec: 3, value: 20 },
    },
  },
  {
    key: 'ash_drake',
    nameFa: 'اژدهای خاکستر',
    titleFa: 'ارباب بال‌دار گدازه',
    element: 'pyro',
    role: 'striker',
    rarity: 'epic',
    primaryStrength: 'atk',
    attackIntervalSec: 2.3,
    attackStyle: 'wing_breath',
    geneDropChance: 5,
    geneFusionCost: 55,
    grantTrait: { wings: 'dragon', labelFa: 'بال اژدها + آسیب آتشین' },
    fullBodyUrl: SPRITE_URLS.ashDrake,
    baseStats: { hp: 1260, atk: 188, def: 84, mp: 128, crit: 20 },
    uniqueSkill: {
      id: 'sk_ash_drake',
      nameFa: 'نفس آتشین بال‌گسترده',
      descriptionFa: 'با گشودن بال‌ها تمام دشمنان را در موج گدازه می‌سوزاند.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 1.55,
      cooldownSec: 6.5,
      manaCost: 45,
      targetType: 'all_enemies',
      statusEffect: { type: 'burn', durationSec: 4, value: 10 },
    },
  },
  {
    key: 'basalt_golem',
    nameFa: 'غول بازالت',
    titleFa: 'سنگ‌تنه پتک‌دار',
    element: 'terra',
    role: 'vanguard',
    rarity: 'rare',
    primaryStrength: 'hp',
    attackIntervalSec: 3.0,
    attackStyle: 'hammer_smash',
    geneDropChance: 13,
    geneFusionCost: 30,
    grantTrait: { material: 'stone', labelFa: 'بدن سنگی + زره و جان بالا' },
    fullBodyUrl: SPRITE_URLS.basaltGolem,
    baseStats: { hp: 1560, atk: 150, def: 112, mp: 92, crit: 10 },
    uniqueSkill: {
      id: 'sk_basalt_golem',
      nameFa: 'کوبش پتک زمین‌لرزه',
      descriptionFa: 'پتک سنگی را بر زمین کوبیده و به کل تیم سپر محافظ می‌دهد.',
      element: 'terra',
      kind: 'shield',
      powerMultiplier: 1.6,
      cooldownSec: 7.0,
      manaCost: 40,
      targetType: 'all_allies',
      statusEffect: { type: 'shield', durationSec: 5, value: 28 },
    },
  },
  {
    key: 'coral_hydra',
    nameFa: 'افعی مرجان',
    titleFa: 'نگهبان نیزه سه‌شاخ',
    element: 'hydro',
    role: 'mystic',
    rarity: 'rare',
    primaryStrength: 'mp',
    attackIntervalSec: 2.3,
    attackStyle: 'staff_cast',
    geneDropChance: 13,
    geneFusionCost: 28,
    grantTrait: { material: 'crystal', labelFa: 'پوسته مرجانی + شفای تیم' },
    fullBodyUrl: SPRITE_URLS.coralHydra,
    baseStats: { hp: 1020, atk: 114, def: 76, mp: 145, crit: 14 },
    uniqueSkill: {
      id: 'sk_coral_hydra',
      nameFa: 'فواره حیات اقیانوس',
      descriptionFa: 'نیزه سه‌شاخ را برافراشته و جان تمام هم‌تیمی‌ها را ترمیم می‌کند.',
      element: 'hydro',
      kind: 'heal',
      powerMultiplier: 1.5,
      cooldownSec: 6.0,
      manaCost: 45,
      targetType: 'all_allies',
      statusEffect: { type: 'regen', durationSec: 4, value: 12 },
    },
  },
  {
    key: 'obsidian_wraith',
    nameFa: 'شبح ابسیدین',
    titleFa: 'خنجرکش سایه‌ها',
    element: 'void',
    role: 'tactician',
    rarity: 'epic',
    primaryStrength: 'spd',
    attackIntervalSec: 1.72,
    attackStyle: 'blade_dash',
    geneDropChance: 4,
    geneFusionCost: 52,
    grantTrait: { material: 'obsidian', labelFa: 'پوسته ابسیدین + ضربه برق‌آسا' },
    fullBodyUrl: SPRITE_URLS.obsidianWraith,
    baseStats: { hp: 1080, atk: 162, def: 70, mp: 130, crit: 28 },
    uniqueSkill: {
      id: 'sk_obsidian_wraith',
      nameFa: 'برش دوگانه اختری',
      descriptionFa: 'با سرعت نور یورش برده و ضعیف‌ترین دشمن را شکاف می‌دهد.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 2.15,
      cooldownSec: 5.0,
      manaCost: 35,
      targetType: 'single_enemy',
      statusEffect: { type: 'weaken', durationSec: 4, value: 20 },
    },
  },
  {
    key: 'solar_lion',
    nameFa: 'لئون',
    titleFa: 'پهلوان زرین‌زره',
    element: 'pyro',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'hp',
    attackIntervalSec: 2.4,
    attackStyle: 'solar_slash',
    geneDropChance: 0.8,
    geneFusionCost: 110,
    grantTrait: { horns: 'crown', labelFa: 'تاج خورشیدی + آسیب عظیم' },
    fullBodyUrl: SPRITE_URLS.solarLion,
    baseStats: { hp: 2150, atk: 268, def: 142, mp: 185, crit: 28 },
    uniqueSkill: {
      id: 'sk_solar_lion',
      nameFa: 'شمشیر آفتاب سوزان',
      descriptionFa: 'شمشیر طلایی را فرود آورده و به تمام دشمنان ضربه خورشیدی می‌زند.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 1.9,
      cooldownSec: 6.5,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'haste', durationSec: 4, value: 20 },
    },
  },
  {
    key: 'frost_phoenix',
    nameFa: 'ققنوس یخ',
    titleFa: 'روح بال‌بلوری شمال',
    element: 'hydro',
    role: 'mystic',
    rarity: 'legendary',
    primaryStrength: 'mp',
    attackIntervalSec: 1.98,
    attackStyle: 'frost_nova',
    geneDropChance: 1.5,
    geneFusionCost: 85,
    grantTrait: { wings: 'frost', labelFa: 'بال‌های یخی + کنترل سرعت' },
    fullBodyUrl: SPRITE_URLS.frostPhoenix,
    baseStats: { hp: 1580, atk: 212, def: 106, mp: 205, crit: 24 },
    uniqueSkill: {
      id: 'sk_frost_phoenix',
      nameFa: 'توفان بال‌های بلورین',
      descriptionFa: 'تمام دشمنان را منجمد و کند کرده و سرعت ضربه آن‌ها را کاهش می‌دهد.',
      element: 'hydro',
      kind: 'attack',
      powerMultiplier: 1.75,
      cooldownSec: 6.0,
      manaCost: 45,
      targetType: 'all_enemies',
      statusEffect: { type: 'slow', durationSec: 4, value: 25 },
    },
  },
  {
    key: 'iron_boar',
    nameFa: 'گراز آهنی',
    titleFa: 'گرزدار پولادین',
    element: 'terra',
    role: 'vanguard',
    rarity: 'rare',
    primaryStrength: 'hp',
    attackIntervalSec: 3.05,
    attackStyle: 'hammer_smash',
    geneDropChance: 12,
    geneFusionCost: 32,
    grantTrait: { material: 'iron', labelFa: 'زره پولادین + ضربه سنگین' },
    fullBodyUrl: SPRITE_URLS.ironBoar,
    baseStats: { hp: 1580, atk: 160, def: 112, mp: 88, crit: 12 },
    uniqueSkill: {
      id: 'sk_iron_boar',
      nameFa: 'ضربه سنگین گرز میخ‌دار',
      descriptionFa: 'ضربه سهمگین 3.05 ثانیه‌ای که زره دشمن را در هم می‌شکند.',
      element: 'terra',
      kind: 'attack',
      powerMultiplier: 2.35,
      cooldownSec: 6.5,
      manaCost: 40,
      targetType: 'single_enemy',
      statusEffect: { type: 'weaken', durationSec: 4, value: 25 },
    },
  },
  {
    key: 'venom_scorpion',
    nameFa: 'عقرب زهرآگین',
    titleFa: 'شوالیه نیش زمردی',
    element: 'terra',
    role: 'striker',
    rarity: 'epic',
    primaryStrength: 'spd',
    attackIntervalSec: 1.8,
    attackStyle: 'stinger_pierce',
    geneDropChance: 6,
    geneFusionCost: 45,
    grantTrait: { material: 'venom', labelFa: 'کیتین زهرآلود + سرعت نیش' },
    fullBodyUrl: SPRITE_URLS.venomScorpion,
    baseStats: { hp: 1150, atk: 168, def: 84, mp: 122, crit: 26 },
    uniqueSkill: {
      id: 'sk_venom_scorpion',
      nameFa: 'نیش سمی داس‌گونه',
      descriptionFa: 'ضربه سریع با نیش دم و مسموم کردن مستمر دشمن.',
      element: 'terra',
      kind: 'attack',
      powerMultiplier: 1.95,
      cooldownSec: 5.0,
      manaCost: 35,
      targetType: 'single_enemy',
      statusEffect: { type: 'burn', durationSec: 5, value: 11 },
    },
  },
  {
    key: 'plague_lich',
    nameFa: 'لیچ طاعون',
    titleFa: 'جادوگر عصای جمجمه',
    element: 'void',
    role: 'mystic',
    rarity: 'epic',
    primaryStrength: 'mp',
    attackIntervalSec: 2.25,
    attackStyle: 'staff_cast',
    geneDropChance: 4,
    geneFusionCost: 50,
    grantTrait: { horns: 'demon', labelFa: 'شاخ جادویی + انرژی سیاه' },
    fullBodyUrl: SPRITE_URLS.plagueLich,
    baseStats: { hp: 1180, atk: 182, def: 78, mp: 185, crit: 22 },
    uniqueSkill: {
      id: 'sk_plague_lich',
      nameFa: 'گوی نفرین باستانی',
      descriptionFa: 'پرتاب موج نفرین از عصا به کل میدان و تضعیف دشمنان.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 1.65,
      cooldownSec: 6.0,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'weaken', durationSec: 4, value: 22 },
    },
  },
  {
    key: 'boss_chimera',
    nameFa: 'کیمرای تاج‌دار',
    titleFa: 'امپراتور جهش‌یافته‌ها',
    element: 'void',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'spd',
    attackIntervalSec: 2.45,
    attackStyle: 'solar_slash',
    geneDropChance: 0.5,
    geneFusionCost: 120,
    grantTrait: { wings: 'void', labelFa: 'بال کیمرای تاریک + قدرت نهایی' },
    fullBodyUrl: SPRITE_URLS.bossChimera,
    baseStats: { hp: 2540, atk: 292, def: 158, mp: 210, crit: 30 },
    uniqueSkill: {
      id: 'sk_boss_chimera',
      nameFa: 'فرمان قیامت کیمرا',
      descriptionFa: 'حمله همه‌جانبه با شمشیر عظیم تاریکی به تمام حریفان.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 2.0,
      cooldownSec: 6.8,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 3, value: 25 },
    },
  },
  // === 13 PAINTED FULL-BODY MONSTERS FROM ART SHEETS (Total 24/24 Painted Characters!) ===
  {
    key: 'pyro_imp',
    nameFa: 'شراره اهریمنی',
    titleFa: 'جنگجوی کوچک آتش',
    element: 'pyro',
    role: 'striker',
    rarity: 'common',
    primaryStrength: 'spd',
    attackIntervalSec: 1.8,
    attackStyle: 'blade_dash',
    geneDropChance: 24,
    geneFusionCost: 18,
    grantTrait: { material: 'magma', labelFa: 'بدن گدازه‌ای + سرعت بالا' },
    fullBodyUrl: SPRITE_URLS.sheetCommon,
    spriteCrop: Q_LINES.tl,
    baseStats: { hp: 650, atk: 98, def: 40, mp: 88, crit: 16 },
    uniqueSkill: {
      id: 'sk_pyro_imp',
      nameFa: 'خنجر جرقه',
      descriptionFa: 'حمله سریع دوگانه با احتمال سوختگی.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 1.55,
      cooldownSec: 4.5,
      manaCost: 30,
      targetType: 'single_enemy',
      statusEffect: { type: 'burn', durationSec: 3, value: 8 },
    },
  },
  {
    key: 'volt_lynx',
    nameFa: 'وشق صاعقه',
    titleFa: 'چابک‌ترین شکارچی',
    element: 'volt',
    role: 'striker',
    rarity: 'common',
    primaryStrength: 'spd',
    attackIntervalSec: 1.72,
    attackStyle: 'blade_dash',
    geneDropChance: 21,
    geneFusionCost: 18,
    grantTrait: { horns: 'thunder', labelFa: 'شاخ برقی + سرعت 1.72 ثانیه' },
    fullBodyUrl: SPRITE_URLS.voltLynx,
    baseStats: { hp: 620, atk: 92, def: 38, mp: 90, crit: 24 },
    uniqueSkill: {
      id: 'sk_volt_lynx',
      nameFa: 'جهش برق‌آسا',
      descriptionFa: 'یورش برق‌آسا و افزایش سرعت خودی.',
      element: 'volt',
      kind: 'buff',
      powerMultiplier: 1.2,
      cooldownSec: 5.0,
      manaCost: 30,
      targetType: 'self',
      statusEffect: { type: 'haste', durationSec: 4, value: 25 },
    },
  },
  {
    key: 'clay_sentinel',
    nameFa: 'سرباز سفالین',
    titleFa: 'سپردار دژ',
    element: 'terra',
    role: 'vanguard',
    rarity: 'common',
    primaryStrength: 'hp',
    attackIntervalSec: 2.85,
    attackStyle: 'hammer_smash',
    geneDropChance: 22,
    geneFusionCost: 20,
    grantTrait: { material: 'stone', labelFa: 'بدن سفالی/سنگی' },
    fullBodyUrl: SPRITE_URLS.sheetCommon,
    spriteCrop: Q_LINES.bl,
    baseStats: { hp: 1020, atk: 88, def: 80, mp: 75, crit: 8 },
    uniqueSkill: {
      id: 'sk_clay_sentinel',
      nameFa: 'دیوار سنگی',
      descriptionFa: 'ایجاد سپر دفاعی روی خود و ضربه به دشمن جلویی.',
      element: 'terra',
      kind: 'shield',
      powerMultiplier: 1.35,
      cooldownSec: 5.5,
      manaCost: 30,
      targetType: 'self',
      secondaryHitMult: 0.95,
      statusEffect: { type: 'shield', durationSec: 4, value: 22 },
    },
  },
  {
    key: 'tide_goblin',
    nameFa: 'جادوگر باتلاق',
    titleFa: 'شفاگر مرطوب',
    element: 'hydro',
    role: 'mystic',
    rarity: 'common',
    primaryStrength: 'mp',
    attackIntervalSec: 2.35,
    attackStyle: 'staff_cast',
    geneDropChance: 20,
    geneFusionCost: 20,
    grantTrait: { material: 'venom', labelFa: 'پوسته آبزی' },
    fullBodyUrl: SPRITE_URLS.sheetCommon,
    spriteCrop: Q_LINES.br,
    baseStats: { hp: 700, atk: 84, def: 46, mp: 125, crit: 12 },
    uniqueSkill: {
      id: 'sk_tide_goblin',
      nameFa: 'باران ترمیم',
      descriptionFa: 'شفای هم‌تیمی زخمی و ترمیم تدریجی.',
      element: 'hydro',
      kind: 'heal',
      powerMultiplier: 1.65,
      cooldownSec: 5.0,
      manaCost: 35,
      targetType: 'single_ally',
      statusEffect: { type: 'regen', durationSec: 3, value: 10 },
    },
  },
  {
    key: 'shadow_bat',
    nameFa: 'خفاش خون‌آشام',
    titleFa: 'بال‌دار شب',
    element: 'void',
    role: 'tactician',
    rarity: 'common',
    primaryStrength: 'spd',
    attackIntervalSec: 1.85,
    attackStyle: 'wing_breath',
    geneDropChance: 18,
    geneFusionCost: 22,
    grantTrait: { wings: 'void', labelFa: 'بال شبانه + مکش جان' },
    fullBodyUrl: SPRITE_URLS.sheetBeast,
    spriteCrop: Q_CLEAN.tl,
    baseStats: { hp: 650, atk: 94, def: 42, mp: 95, crit: 20 },
    uniqueSkill: {
      id: 'sk_shadow_bat',
      nameFa: 'جیغ تاریکی',
      descriptionFa: 'تضعیف قدرت حمله دشمنان در میدان.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 1.3,
      cooldownSec: 5.5,
      manaCost: 35,
      targetType: 'all_enemies',
      statusEffect: { type: 'weaken', durationSec: 3, value: 15 },
    },
  },
  {
    key: 'magma_hound',
    nameFa: 'سگ گدازه',
    titleFa: 'شکارچی آتشفشان',
    element: 'pyro',
    role: 'striker',
    rarity: 'rare',
    primaryStrength: 'atk',
    attackIntervalSec: 2.15,
    attackStyle: 'axe_cleave',
    geneDropChance: 11,
    geneFusionCost: 30,
    grantTrait: { material: 'magma', labelFa: 'پوسته آتشفشانی' },
    fullBodyUrl: SPRITE_URLS.sheetBeast,
    spriteCrop: Q_CLEAN.tr,
    baseStats: { hp: 900, atk: 134, def: 54, mp: 98, crit: 20 },
    uniqueSkill: {
      id: 'sk_magma_hound',
      nameFa: 'آرواره مذاب',
      descriptionFa: 'گاز آتشین با آسیب سوختگی قوی.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 1.9,
      cooldownSec: 5.5,
      manaCost: 38,
      targetType: 'single_enemy',
      statusEffect: { type: 'burn', durationSec: 4, value: 12 },
    },
  },
  {
    key: 'storm_valkyrie',
    nameFa: 'والکیری رعد',
    titleFa: 'نیزه‌دار آسمان',
    element: 'volt',
    role: 'tactician',
    rarity: 'epic',
    primaryStrength: 'spd',
    attackIntervalSec: 1.85,
    attackStyle: 'solar_slash',
    geneDropChance: 4,
    geneFusionCost: 50,
    grantTrait: { wings: 'solar', labelFa: 'بال‌های نورانی طوفان' },
    fullBodyUrl: SPRITE_URLS.sheetEpic,
    spriteCrop: Q_LINES.tl,
    baseStats: { hp: 1200, atk: 172, def: 80, mp: 145, crit: 24 },
    uniqueSkill: {
      id: 'sk_storm_valkyrie',
      nameFa: 'فرود نیزه رعد',
      descriptionFa: 'افزایش سرعت حمله تمام هم‌تیمی‌ها و شوک دشمن.',
      element: 'volt',
      kind: 'buff',
      powerMultiplier: 1.1,
      cooldownSec: 6.0,
      manaCost: 42,
      targetType: 'all_allies',
      secondaryHitMult: 0.8,
      statusEffect: { type: 'haste', durationSec: 4, value: 25 },
    },
  },
  {
    key: 'crystal_tortoise',
    nameFa: 'لاک‌پشت کریستال',
    titleFa: 'دژ زنده زمین',
    element: 'terra',
    role: 'vanguard',
    rarity: 'rare',
    primaryStrength: 'hp',
    attackIntervalSec: 2.9,
    attackStyle: 'hammer_smash',
    geneDropChance: 10,
    geneFusionCost: 32,
    grantTrait: { material: 'crystal', labelFa: 'زره کریستال درخشان' },
    fullBodyUrl: SPRITE_URLS.sheetBeast,
    spriteCrop: Q_CLEAN.br,
    baseStats: { hp: 1540, atk: 118, def: 120, mp: 105, crit: 10 },
    uniqueSkill: {
      id: 'sk_crystal_tortoise',
      nameFa: 'پوسته الماس',
      descriptionFa: 'سپر قدرتمند روی تمام اعضای خط مقدم و عقبی.',
      element: 'terra',
      kind: 'shield',
      powerMultiplier: 1.75,
      cooldownSec: 6.5,
      manaCost: 45,
      targetType: 'all_allies',
      statusEffect: { type: 'shield', durationSec: 5, value: 30 },
    },
  },
  {
    key: 'abyss_kraken',
    nameFa: 'اختاپوس ژرفا',
    titleFa: 'هیولای شاخک‌دار',
    element: 'hydro',
    role: 'tactician',
    rarity: 'epic',
    primaryStrength: 'mp',
    attackIntervalSec: 2.35,
    attackStyle: 'staff_cast',
    geneDropChance: 5,
    geneFusionCost: 48,
    grantTrait: { material: 'crystal', labelFa: 'شاخک‌های آبی + کندسازی' },
    fullBodyUrl: SPRITE_URLS.sheetEpic,
    spriteCrop: Q_LINES.tr,
    baseStats: { hp: 1380, atk: 168, def: 94, mp: 170, crit: 18 },
    uniqueSkill: {
      id: 'sk_abyss_kraken',
      nameFa: 'گرداب شاخک‌ها',
      descriptionFa: 'ضربه آبی گسترده و کند کردن زمان حمله تمام دشمنان.',
      element: 'hydro',
      kind: 'attack',
      powerMultiplier: 1.55,
      cooldownSec: 6.0,
      manaCost: 45,
      targetType: 'all_enemies',
      statusEffect: { type: 'slow', durationSec: 4, value: 25 },
    },
  },
  {
    key: 'eclipse_panther',
    nameFa: 'پلنگ کسوف',
    titleFa: 'شکارچی بی‌صدا',
    element: 'void',
    role: 'striker',
    rarity: 'rare',
    primaryStrength: 'spd',
    attackIntervalSec: 1.75,
    attackStyle: 'blade_dash',
    geneDropChance: 11,
    geneFusionCost: 34,
    grantTrait: { material: 'obsidian', labelFa: 'چابکی کسوف + ضربه 1.75 ثانیه' },
    fullBodyUrl: SPRITE_URLS.sheetBeast,
    spriteCrop: Q_CLEAN.bl,
    baseStats: { hp: 840, atk: 130, def: 50, mp: 104, crit: 28 },
    uniqueSkill: {
      id: 'sk_eclipse_panther',
      nameFa: 'پنجه‌های سایه',
      descriptionFa: 'ضربه متوالی مرگبار با شانس بالای کریتیکال.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 2.05,
      cooldownSec: 4.8,
      manaCost: 35,
      targetType: 'single_enemy',
    },
  },
  {
    key: 'crimson_cyclops',
    nameFa: 'سیکلوپ خشمگین',
    titleFa: 'غول تک‌چشم آتشین',
    element: 'pyro',
    role: 'vanguard',
    rarity: 'legendary',
    primaryStrength: 'atk',
    attackIntervalSec: 2.65,
    attackStyle: 'hammer_smash',
    geneDropChance: 2.5,
    geneFusionCost: 75,
    grantTrait: { horns: 'demon', labelFa: 'شاخ غول‌پیکر + ضربه سنگین' },
    fullBodyUrl: SPRITE_URLS.sheetEpic,
    spriteCrop: Q_LINES.bl,
    baseStats: { hp: 2240, atk: 248, def: 134, mp: 125, crit: 18 },
    uniqueSkill: {
      id: 'sk_crimson_cyclops',
      nameFa: 'کوبش و پرتو چشم',
      descriptionFa: 'ضربه فوق‌سنگین ۲.۶۵ ثانیه‌ای همراه با لیزر آتشین.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 2.4,
      cooldownSec: 6.8,
      manaCost: 45,
      targetType: 'single_enemy',
      statusEffect: { type: 'burn', durationSec: 4, value: 14 },
    },
  },
  {
    key: 'thunder_griffin',
    nameFa: 'شیردال آذرخش',
    titleFa: 'نگهبان آسمان رعد',
    element: 'volt',
    role: 'striker',
    rarity: 'legendary',
    primaryStrength: 'spd',
    attackIntervalSec: 1.78,
    attackStyle: 'wing_breath',
    geneDropChance: 2,
    geneFusionCost: 80,
    grantTrait: { wings: 'solar', labelFa: 'بال‌های زرین رعد' },
    fullBodyUrl: SPRITE_URLS.sheetLegendary,
    spriteCrop: { x: 0.01, y: 0.004, w: 0.475, h: 0.48 },
    baseStats: { hp: 1620, atk: 214, def: 102, mp: 160, crit: 28 },
    uniqueSkill: {
      id: 'sk_thunder_griffin',
      nameFa: 'طوفان پرهای برقی',
      descriptionFa: 'حمله هوایی به تمام دشمنان و شوک شدید.',
      element: 'volt',
      kind: 'attack',
      powerMultiplier: 1.8,
      cooldownSec: 5.8,
      manaCost: 45,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 3, value: 25 },
    },
  },
  {
    key: 'emerald_treant',
    nameFa: 'درخت‌مرد کهن',
    titleFa: 'حافظ جنگل سنگی',
    element: 'terra',
    role: 'mystic',
    rarity: 'epic',
    primaryStrength: 'hp',
    attackIntervalSec: 2.65,
    attackStyle: 'staff_cast',
    geneDropChance: 5,
    geneFusionCost: 48,
    grantTrait: { material: 'stone', labelFa: 'پوسته چوب‌سنگ + ترمیم' },
    fullBodyUrl: SPRITE_URLS.sheetEpic,
    spriteCrop: Q_LINES.br,
    baseStats: { hp: 1850, atk: 152, def: 122, mp: 165, crit: 14 },
    uniqueSkill: {
      id: 'sk_emerald_treant',
      nameFa: 'ریشه‌های حیات',
      descriptionFa: 'شفا و افزایش دفاع تمام هم‌تیمی‌ها به طور همزمان.',
      element: 'terra',
      kind: 'heal',
      powerMultiplier: 1.45,
      cooldownSec: 6.2,
      manaCost: 45,
      targetType: 'all_allies',
      statusEffect: { type: 'regen', durationSec: 4, value: 14 },
    },
  },
  {
    key: 'volt_serpent',
    nameFa: 'کبرا طوفان‌زا',
    titleFa: 'نگهبان نیزه‌دار صاعقه',
    element: 'volt',
    role: 'tactician',
    rarity: 'epic',
    primaryStrength: 'spd',
    attackIntervalSec: 1.82,
    attackStyle: 'stinger_pierce',
    geneDropChance: 5,
    geneFusionCost: 48,
    grantTrait: { horns: 'thunder', labelFa: 'فلس رعد + نیزه آذرخش' },
    fullBodyUrl: SPRITE_URLS.voltSerpent,
    baseStats: { hp: 1280, atk: 178, def: 84, mp: 152, crit: 25 },
    uniqueSkill: {
      id: 'sk_volt_serpent',
      nameFa: 'نیزه رعد افعی',
      descriptionFa: 'پرتاب نیزه صاعقه‌دار به تمام دشمنان همراه با شوک الکتریکی قوی.',
      element: 'volt',
      kind: 'attack',
      powerMultiplier: 1.72,
      cooldownSec: 5.6,
      manaCost: 42,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 3, value: 24 },
    },
  },
  {
    key: 'pyro_valkyr',
    nameFa: 'شوالیه ققنوس خاکستر',
    titleFa: 'پالادین زره مذاب',
    element: 'pyro',
    role: 'vanguard',
    rarity: 'legendary',
    primaryStrength: 'hp',
    attackIntervalSec: 2.15,
    attackStyle: 'solar_slash',
    geneDropChance: 2.5,
    geneFusionCost: 78,
    grantTrait: { material: 'magma', labelFa: 'زره ققنوس مذاب + سپر آتشین' },
    fullBodyUrl: SPRITE_URLS.pyroValkyr,
    baseStats: { hp: 2200, atk: 216, def: 142, mp: 145, crit: 22 },
    uniqueSkill: {
      id: 'sk_pyro_valkyr',
      nameFa: 'شمشیر و سپر ققنوس',
      descriptionFa: 'کوبش شمشیر مذاب روی دشمنان همراه با سوختگی و ایجاد سپر بر خود.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 2.05,
      cooldownSec: 6.0,
      manaCost: 45,
      targetType: 'all_enemies',
      bonusShieldMult: 0.22,
      statusEffect: { type: 'burn', durationSec: 4, value: 18 },
    },
  },
];

// === 20 EXCLUSIVE REALM BOSSES (Strictly monotonic HP, ATK & Power progression) ===
export const REALM_BOSS_TEMPLATES: CharacterTemplate[] = [
  {
    key: 'boss_titan_slag',
    nameFa: 'تیتان آهنین خاکستر',
    titleFa: 'باس قلمرو اول · دروازه خاکستر',
    element: 'terra',
    role: 'vanguard',
    rarity: 'epic',
    primaryStrength: 'hp',
    attackIntervalSec: 2.8,
    attackStyle: 'hammer_smash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'iron', labelFa: 'کوره گدازه و پتک سنگین' },
    fullBodyUrl: SPRITE_URLS.bossesSheet1,
    spriteCrop: Q_LINES.tl,
    isBoss: true,
    baseStats: { hp: 1650, atk: 195, def: 118, mp: 110, crit: 14 },
    uniqueSkill: {
      id: 'sk_boss_titan_slag',
      nameFa: 'کوبش پتک آتشفشانی',
      descriptionFa: 'کوبش ویرانگر پتک گداخته به تمام دشمنان همراه با آسیب سوختگی و شکست زره.',
      element: 'terra',
      kind: 'attack',
      powerMultiplier: 1.55,
      cooldownSec: 5.8,
      manaCost: 45,
      targetType: 'all_enemies',
      statusEffect: { type: 'burn', durationSec: 3, value: 18 },
    },
  },
  {
    key: 'boss_leviathan',
    nameFa: 'لویاتان طوفان اقیانوس',
    titleFa: 'باس قلمرو دوم · ساحل مرجانی',
    element: 'hydro',
    role: 'mystic',
    rarity: 'epic',
    primaryStrength: 'atk',
    attackIntervalSec: 2.4,
    attackStyle: 'frost_nova',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'crystal', labelFa: 'اژدهای دریا + سه‌شاخ رعد' },
    fullBodyUrl: SPRITE_URLS.bossesSheet1,
    spriteCrop: Q_LINES.tr,
    isBoss: true,
    baseStats: { hp: 2050, atk: 235, def: 135, mp: 130, crit: 18 },
    uniqueSkill: {
      id: 'sk_boss_leviathan',
      nameFa: 'طوفان سه‌شاخ اقیانوس',
      descriptionFa: 'فوران موج الکتریکی و سه‌شاخ اقیانوسی بر تمام دشمنان با اثر شوک.',
      element: 'hydro',
      kind: 'attack',
      powerMultiplier: 1.65,
      cooldownSec: 5.8,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 3, value: 20 },
    },
  },
  {
    key: 'boss_magmadon',
    nameFa: 'مگمادون پادشاه گدازه',
    titleFa: 'باس قلمرو سوم · آتشفشان بازالت',
    element: 'pyro',
    role: 'vanguard',
    rarity: 'legendary',
    primaryStrength: 'hp',
    attackIntervalSec: 2.55,
    attackStyle: 'wing_breath',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'dragon', material: 'magma', labelFa: 'آتشفشان زنده + نفس گدازه' },
    fullBodyUrl: SPRITE_URLS.bossMagmadon,
    isBoss: true,
    baseStats: { hp: 2550, atk: 295, def: 162, mp: 135, crit: 20 },
    uniqueSkill: {
      id: 'sk_boss_magmadon',
      nameFa: 'فوران دهانه آتشفشان',
      descriptionFa: 'باران گدازه و نفس اژدهای ابسیدین روی کل میدان دشمن با سوختگی شدید.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 1.75,
      cooldownSec: 6.2,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'burn', durationSec: 4, value: 26 },
    },
  },
  {
    key: 'boss_dread_reaper',
    nameFa: 'نکرومنسر استخوان‌سوار',
    titleFa: 'باس قلمرو چهارم · دشت تاریک',
    element: 'void',
    role: 'mystic',
    rarity: 'legendary',
    primaryStrength: 'mp',
    attackIntervalSec: 2.25,
    attackStyle: 'staff_cast',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { horns: 'crown', labelFa: 'داس نفرین و تاج جمجمه' },
    fullBodyUrl: SPRITE_URLS.bossesSheet1,
    spriteCrop: Q_LINES.br,
    isBoss: true,
    baseStats: { hp: 3150, atk: 360, def: 190, mp: 150, crit: 24 },
    uniqueSkill: {
      id: 'sk_boss_dread_reaper',
      nameFa: 'داس دروگر ارواح',
      descriptionFa: 'شکاف نفرین بنفش روی تمام حریفان همراه با تضعیف شدید حمله دشمنان.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 1.8,
      cooldownSec: 6.0,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'weaken', durationSec: 4, value: 26 },
    },
  },
  {
    key: 'boss_glacier_ymir',
    nameFa: 'یمیر یخ‌زره شمالی',
    titleFa: 'باس قلمرو پنجم · تنگه یخبندان',
    element: 'hydro',
    role: 'vanguard',
    rarity: 'legendary',
    primaryStrength: 'hp',
    secondaryStrength: 'atk',
    attackIntervalSec: 2.55,
    attackStyle: 'hammer_smash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'crystal', labelFa: 'زره یخ باستانی و تبر بلورین' },
    fullBodyUrl: SPRITE_URLS.bossesSheet2,
    spriteCrop: Q_CLEAN.tl,
    isBoss: true,
    baseStats: { hp: 3900, atk: 460, def: 235, mp: 145, crit: 20 },
    uniqueSkill: {
      id: 'sk_boss_glacier_ymir',
      nameFa: 'شکاف یخبندان ابدی',
      descriptionFa: 'ضربه تبر یخی عظیم به تمام دشمنان همراه با یخ‌زدگی و کندشدن سرعت حمله.',
      element: 'hydro',
      kind: 'attack',
      powerMultiplier: 1.85,
      cooldownSec: 6.2,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'slow', durationSec: 4, value: 28 },
    },
  },
  {
    key: 'boss_shadow_seraph',
    nameFa: 'سراف تاریکی سایه‌بال',
    titleFa: 'باس قلمرو ششم · معبد سایه',
    element: 'void',
    role: 'striker',
    rarity: 'mythic',
    primaryStrength: 'spd',
    secondaryStrength: 'atk',
    attackIntervalSec: 2.0,
    attackStyle: 'blade_dash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'void', labelFa: 'چهار بال کسوف + تیغه دوقلو' },
    fullBodyUrl: SPRITE_URLS.bossesSheet2,
    spriteCrop: Q_CLEAN.tr,
    isBoss: true,
    baseStats: { hp: 4750, atk: 540, def: 265, mp: 165, crit: 28 },
    uniqueSkill: {
      id: 'sk_boss_shadow_seraph',
      nameFa: 'ضربت چهاربال کسوف',
      descriptionFa: 'باران تیغه‌های کیهانی و شوک تاریکی بر تمام دشمنان با احتمال ضربه مرگبار بالا.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 1.95,
      cooldownSec: 5.8,
      manaCost: 50,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 3, value: 25 },
    },
  },
  {
    key: 'boss_solar_wyrm',
    nameFa: 'امپراتور اژدهای خورشید',
    titleFa: 'باس قلمرو هفتم · دژ خورشید',
    element: 'pyro',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'hp',
    attackIntervalSec: 2.2,
    attackStyle: 'solar_slash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { horns: 'crown', labelFa: 'زره زرین خورشید + نیزه نور' },
    fullBodyUrl: SPRITE_URLS.bossesSheet2,
    spriteCrop: Q_CLEAN.bl,
    isBoss: true,
    baseStats: { hp: 5800, atk: 650, def: 315, mp: 175, crit: 27 },
    uniqueSkill: {
      id: 'sk_boss_solar_wyrm',
      nameFa: 'نیزه فروزان تاج خورشید',
      descriptionFa: 'انفجار نور خورشیدی و نیزه زرین روی تمام دشمنان با آسیب آتشین مداوم.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 2.05,
      cooldownSec: 6.0,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'burn', durationSec: 4, value: 30 },
    },
  },
  {
    key: 'boss_astral_overlord',
    nameFa: 'سالار چهاربازوی کیهانی',
    titleFa: 'باس نهایی مرحله ۴۰ · عرش کهکشانی',
    element: 'void',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'hp',
    attackIntervalSec: 2.1,
    attackStyle: 'solar_slash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'void', horns: 'crown', labelFa: 'چهار بازوی اسطوره‌ای + بال کهکشانی' },
    fullBodyUrl: SPRITE_URLS.bossesSheet2,
    spriteCrop: Q_CLEAN.br,
    isBoss: true,
    baseStats: { hp: 7100, atk: 775, def: 365, mp: 185, crit: 32 },
    uniqueSkill: {
      id: 'sk_boss_astral_overlord',
      nameFa: 'فرمان نهایی چهاربازو',
      descriptionFa: 'حمله کوبنده چهاربازو با تبرزن کیهانی به تمام دشمنان همراه با شوک سنگین.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 2.25,
      cooldownSec: 6.2,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 4, value: 32 },
    },
  },
  {
    key: 'boss_celestial_kraken',
    nameFa: 'شهبانوی مرجانی سحابی',
    titleFa: 'باس قلمرو نهم · مغاک سحابی',
    element: 'hydro',
    role: 'mystic',
    rarity: 'mythic',
    primaryStrength: 'mp',
    secondaryStrength: 'hp',
    attackIntervalSec: 2.05,
    attackStyle: 'frost_nova',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'crystal', labelFa: 'تاج مرجان کیهانی + سه‌شاخ سحابی' },
    fullBodyUrl: SPRITE_URLS.bossCelestialKraken,
    isBoss: true,
    baseStats: { hp: 8600, atk: 915, def: 420, mp: 200, crit: 31 },
    uniqueSkill: {
      id: 'sk_boss_celestial_kraken',
      nameFa: 'سونامی سه‌شاخ سحابی',
      descriptionFa: 'احضار سونامی ستاره‌ای و شاخک‌های سحابی بر کل میدان نبرد همراه با کندسازی شدید.',
      element: 'hydro',
      kind: 'attack',
      powerMultiplier: 2.35,
      cooldownSec: 5.8,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'slow', durationSec: 4, value: 32 },
    },
  },
  {
    key: 'boss_eternal_primarch',
    nameFa: 'پرایمارک تاج ابدیت',
    titleFa: 'باس نهایی مرحله ۵۰ · اوج تاج اسطوره‌ها',
    element: 'void',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'hp',
    attackIntervalSec: 1.98,
    attackStyle: 'solar_slash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'solar', horns: 'crown', labelFa: 'تاج ابدیت + دو تیغه اختر' },
    fullBodyUrl: SPRITE_URLS.bossEternalPrimarch,
    isBoss: true,
    baseStats: { hp: 10400, atk: 1085, def: 485, mp: 215, crit: 35 },
    uniqueSkill: {
      id: 'sk_boss_eternal_primarch',
      nameFa: 'حکم ابدی دو تیغه اختر',
      descriptionFa: 'شکاف دو تیغه اختر کیهانی بر تمام دشمنان همراه با جذب جان و تضعیف سنگین.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 2.55,
      cooldownSec: 5.8,
      manaCost: 55,
      targetType: 'all_enemies',
      lifestealFraction: 0.15,
      statusEffect: { type: 'weaken', durationSec: 4, value: 30 },
    },
  },
  {
    key: 'boss_obsidian_colossus',
    nameFa: 'کلوسوس رونیک ابسیدین',
    titleFa: 'باس قلمرو یازدهم · برزخ سنگ و بلور',
    element: 'terra',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'hp',
    secondaryStrength: 'atk',
    attackIntervalSec: 2.15,
    attackStyle: 'hammer_smash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'obsidian', labelFa: 'زره ابسیدین گداخته + پتک رونیک' },
    fullBodyUrl: SPRITE_URLS.bossObsidianColossus,
    isBoss: true,
    baseStats: { hp: 12600, atk: 1290, def: 565, mp: 210, crit: 29 },
    uniqueSkill: {
      id: 'sk_boss_obsidian_colossus',
      nameFa: 'زلزله پتک ابسیدین',
      descriptionFa: 'کوبش مهیب پتک سنگ و بلور بر کل میدان نبرد همراه با شکست دفاع و سوختگی گدازه‌ای.',
      element: 'terra',
      kind: 'attack',
      powerMultiplier: 2.65,
      cooldownSec: 5.9,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'burn', durationSec: 4, value: 34 },
    },
  },
  {
    key: 'boss_eclipse_empress',
    nameFa: 'ایزدبانوی کسوف و خاکستر',
    titleFa: 'باس قلمرو دوازدهم · کوره اختران سوخته',
    element: 'pyro',
    role: 'striker',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'spd',
    attackIntervalSec: 1.88,
    attackStyle: 'solar_slash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'solar', horns: 'crown', labelFa: 'بال‌های ققنوس کسوف + تیغه گدازه' },
    fullBodyUrl: SPRITE_URLS.bossEclipseEmpress,
    isBoss: true,
    baseStats: { hp: 15200, atk: 1520, def: 640, mp: 225, crit: 38 },
    uniqueSkill: {
      id: 'sk_boss_eclipse_empress',
      nameFa: 'شکاف تاج کسوف آتشین',
      descriptionFa: 'حمله طوفانی تیغه کسوف به تمام دشمنان با آسیب آتشین مداوم و جذب جان.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 2.75,
      cooldownSec: 5.6,
      manaCost: 55,
      targetType: 'all_enemies',
      lifestealFraction: 0.14,
      statusEffect: { type: 'burn', durationSec: 4, value: 38 },
    },
  },
  {
    key: 'boss_tempest_archon',
    nameFa: 'آرکون طوفان و برف',
    titleFa: 'باس قلمرو سیزدهم · تالار طوفان یخ‌زده',
    element: 'volt',
    role: 'mystic',
    rarity: 'mythic',
    primaryStrength: 'mp',
    secondaryStrength: 'spd',
    tertiaryStrength: 'atk',
    attackIntervalSec: 1.85,
    attackStyle: 'frost_nova',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'crystal', labelFa: 'زره‌پوش رعد و برف + تبرزین صاعقه' },
    fullBodyUrl: SPRITE_URLS.bossTempestArchon,
    isBoss: true,
    baseStats: { hp: 18300, atk: 1790, def: 730, mp: 245, crit: 37 },
    uniqueSkill: {
      id: 'sk_boss_tempest_archon',
      nameFa: 'طوفان آذرخش یخبندان',
      descriptionFa: 'بارش صاعقه و کولاک کیهانی روی همه حریفان همراه با شوک الکتریکی سنگین.',
      element: 'volt',
      kind: 'attack',
      powerMultiplier: 2.85,
      cooldownSec: 5.5,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 4, value: 36 },
    },
  },
  {
    key: 'boss_void_leviathan',
    nameFa: 'دریاسالار لنگر یخی',
    titleFa: 'باس قلمرو چهاردهم · مرحله ۷۰ و اعماق اقیانوس',
    element: 'hydro',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'hp',
    secondaryStrength: 'atk',
    tertiaryStrength: 'spd',
    attackIntervalSec: 1.92,
    attackStyle: 'frost_nova',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'crystal', labelFa: 'زره مرجانی اعماق + لنگر یخی' },
    fullBodyUrl: SPRITE_URLS.bossesPair1718,
    spriteCrop: { x: 0.515, y: 0.02, w: 0.485, h: 0.96 },
    isBoss: true,
    baseStats: { hp: 22000, atk: 2100, def: 830, mp: 260, crit: 38 },
    uniqueSkill: {
      id: 'sk_boss_void_leviathan',
      nameFa: 'گرداب لنگر یخی اعماق',
      descriptionFa: 'احضار موج منجمد و کوبش لنگر بلورین اعماق روی تمام دشمنان همراه با کندسازی.',
      element: 'hydro',
      kind: 'attack',
      powerMultiplier: 3.1,
      cooldownSec: 5.5,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'slow', durationSec: 4, value: 40 },
    },
  },
  {
    key: 'boss_chrono_warden',
    nameFa: 'نگهبان زمان آینه‌زره',
    titleFa: 'باس قلمرو پانزدهم · ساعت‌خانه کیهان',
    element: 'volt',
    role: 'tactician',
    rarity: 'mythic',
    primaryStrength: 'spd',
    secondaryStrength: 'mp',
    tertiaryStrength: 'atk',
    attackIntervalSec: 1.78,
    attackStyle: 'staff_cast',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'iron', labelFa: 'اسطرلاب کیهانی + نیزه زمان' },
    fullBodyUrl: SPRITE_URLS.bossesPair1516,
    spriteCrop: { x: 0.02, y: 0.02, w: 0.46, h: 0.96 },
    isBoss: true,
    baseStats: { hp: 26400, atk: 2460, def: 940, mp: 270, crit: 39 },
    uniqueSkill: {
      id: 'sk_boss_chrono_warden',
      nameFa: 'حلقه توقف و صاعقه زمان',
      descriptionFa: 'تلاقی چرخ‌دنده‌های زمان و آذرخش آسمانی روی تمام حریفان با شوک و کاهش شتاب.',
      element: 'volt',
      kind: 'attack',
      powerMultiplier: 3.18,
      cooldownSec: 5.3,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'shock', durationSec: 4, value: 38 },
    },
  },
  {
    key: 'boss_vermilion_behemoth',
    nameFa: 'بهیموث زمردین زهرآگین',
    titleFa: 'باس قلمرو شانزدهم · بیشه زهر و زمرد',
    element: 'terra',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'hp',
    secondaryStrength: 'atk',
    tertiaryStrength: 'mp',
    attackIntervalSec: 1.95,
    attackStyle: 'hammer_smash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { material: 'venom', labelFa: 'زره زمردین + تبر زهرآلود سنگ' },
    fullBodyUrl: SPRITE_URLS.bossesPair1516,
    spriteCrop: { x: 0.506, y: 0.02, w: 0.49, h: 0.96 },
    isBoss: true,
    baseStats: { hp: 31600, atk: 2880, def: 1070, mp: 255, crit: 34 },
    uniqueSkill: {
      id: 'sk_boss_vermilion_behemoth',
      nameFa: 'طوفان تبر زهرآلود زمین',
      descriptionFa: 'کوبش ویرانگر تبر زهر و سنگ بر کل دشمنان همراه با شکستن توان حمله.',
      element: 'terra',
      kind: 'attack',
      powerMultiplier: 3.28,
      cooldownSec: 5.6,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'weaken', durationSec: 4, value: 40 },
    },
  },
  {
    key: 'boss_genesis_chimera',
    nameFa: 'آفرینشگر تاج‌ستاره',
    titleFa: 'باس قلمرو هفدهم · مرحله ۸۵ و کوره اختران',
    element: 'void',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'hp',
    tertiaryStrength: 'spd',
    quaternaryStrength: 'mp',
    attackIntervalSec: 1.78,
    attackStyle: 'solar_slash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'void', horns: 'crown', labelFa: 'چهار بال کهکشانی + دو شمشیر آفرینش' },
    fullBodyUrl: SPRITE_URLS.bossGenesisChimera,
    isBoss: true,
    baseStats: { hp: 37800, atk: 3360, def: 1210, mp: 290, crit: 42 },
    uniqueSkill: {
      id: 'sk_boss_genesis_chimera',
      nameFa: 'فروپاشی دو تیغه آفرینش',
      descriptionFa: 'حکم آفرینشگر تاج‌ستاره بر تمام میدان نبرد با آسیب ویرانگر، جذب جان و تضعیف دشمنان.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 3.4,
      cooldownSec: 5.4,
      manaCost: 55,
      targetType: 'all_enemies',
      lifestealFraction: 0.18,
      statusEffect: { type: 'weaken', durationSec: 4, value: 38 },
    },
  },
  {
    key: 'boss_inferno_hydra',
    nameFa: 'هایدرای جهنم سه‌سر',
    titleFa: 'باس قلمرو هجدهم · مرحله ۹۰ و گرداب آتش',
    element: 'pyro',
    role: 'mystic',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'mp',
    tertiaryStrength: 'hp',
    quaternaryStrength: 'spd',
    attackIntervalSec: 1.8,
    attackStyle: 'wing_breath',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'dragon', material: 'magma', labelFa: 'سه سر اژدهای گدازه + دو تیغه آتش' },
    fullBodyUrl: SPRITE_URLS.bossesPair1718,
    spriteCrop: { x: 0.004, y: 0.02, w: 0.486, h: 0.96 },
    isBoss: true,
    baseStats: { hp: 45200, atk: 3920, def: 1370, mp: 305, crit: 41 },
    uniqueSkill: {
      id: 'sk_boss_inferno_hydra',
      nameFa: 'نفس سه‌گانه جهنم سوزان',
      descriptionFa: 'گرداب آتش سه‌سر از فراز میدان بر سر تمام دشمنان با سوختگی شدید.',
      element: 'pyro',
      kind: 'attack',
      powerMultiplier: 3.5,
      cooldownSec: 5.4,
      manaCost: 55,
      targetType: 'all_enemies',
      statusEffect: { type: 'burn', durationSec: 4, value: 46 },
    },
  },
  {
    key: 'boss_star_sovereign',
    nameFa: 'فرمانروای سپهر اختران',
    titleFa: 'باس قلمرو نوزدهم · سپهر فرمانروایان اختر',
    element: 'volt',
    role: 'striker',
    rarity: 'mythic',
    primaryStrength: 'spd',
    secondaryStrength: 'atk',
    tertiaryStrength: 'hp',
    quaternaryStrength: 'mp',
    quinaryStrength: 'crit',
    attackIntervalSec: 1.68,
    attackStyle: 'blade_dash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'solar', horns: 'crown', labelFa: 'چهار بال اختر + دو نیزه صاعقه' },
    fullBodyUrl: SPRITE_URLS.bossStarSovereign,
    isBoss: true,
    baseStats: { hp: 54000, atk: 4580, def: 1550, mp: 320, crit: 44 },
    uniqueSkill: {
      id: 'sk_boss_star_sovereign',
      nameFa: 'تندباد دوتیغه کهکشانی',
      descriptionFa: 'حمله برق‌آسا با دوتیغه ستاره‌ای به تمام دشمنان همراه با جذب جان و شوک.',
      element: 'volt',
      kind: 'attack',
      powerMultiplier: 3.6,
      cooldownSec: 5.2,
      manaCost: 55,
      targetType: 'all_enemies',
      lifestealFraction: 0.16,
      statusEffect: { type: 'shock', durationSec: 4, value: 44 },
    },
  },
  {
    key: 'boss_omega_chimera',
    nameFa: 'ارباب اُمگا: تاج بی‌نهایت',
    titleFa: 'باس نهایی مرحله ۱۰۰ · معبد بی‌نهایت اُمگا',
    element: 'void',
    role: 'vanguard',
    rarity: 'mythic',
    primaryStrength: 'atk',
    secondaryStrength: 'hp',
    tertiaryStrength: 'def',
    quaternaryStrength: 'mp',
    quinaryStrength: 'spd',
    senaryStrength: 'crit',
    attackIntervalSec: 1.7,
    attackStyle: 'solar_slash',
    geneDropChance: 0,
    geneFusionCost: 999,
    grantTrait: { wings: 'void', horns: 'crown', labelFa: 'شش بال بی‌نهایت + تبرزین اُمگا' },
    fullBodyUrl: SPRITE_URLS.bossOmegaChimera,
    isBoss: true,
    baseStats: { hp: 65000, atk: 5350, def: 1780, mp: 350, crit: 46 },
    uniqueSkill: {
      id: 'sk_boss_omega_chimera',
      nameFa: 'نابودی بی‌نهایت کیهانی',
      descriptionFa: 'نیرومندترین حکم ارباب اُمگا بر کل میدان نبرد با آسیب عظیم، جذب جان و تضعیف سنگین.',
      element: 'void',
      kind: 'attack',
      powerMultiplier: 3.85,
      cooldownSec: 5.2,
      manaCost: 55,
      targetType: 'all_enemies',
      lifestealFraction: 0.2,
      statusEffect: { type: 'weaken', durationSec: 4, value: 42 },
    },
  },
];

export const REALM_BOSS_KEYS = new Set(REALM_BOSS_TEMPLATES.map((b) => b.key));

export const BOSS_STAGE_BY_KEY: Record<string, string> = {
  boss_titan_slag: 'stage-5',
  boss_leviathan: 'stage-10',
  boss_magmadon: 'stage-15',
  boss_dread_reaper: 'stage-20',
  boss_glacier_ymir: 'stage-25',
  boss_shadow_seraph: 'stage-30',
  boss_solar_wyrm: 'stage-35',
  boss_astral_overlord: 'stage-40',
  boss_celestial_kraken: 'stage-45',
  boss_eternal_primarch: 'stage-50',
  boss_obsidian_colossus: 'stage-55',
  boss_eclipse_empress: 'stage-60',
  boss_tempest_archon: 'stage-65',
  boss_void_leviathan: 'stage-70',
  boss_chrono_warden: 'stage-75',
  boss_vermilion_behemoth: 'stage-80',
  boss_genesis_chimera: 'stage-85',
  boss_inferno_hydra: 'stage-90',
  boss_star_sovereign: 'stage-95',
  boss_omega_chimera: 'stage-100',
};

export const BOSS_KEY_BY_STAGE: Record<string, string> = Object.fromEntries(
  Object.entries(BOSS_STAGE_BY_KEY).map(([k, st]) => [st, k])
);

export const CHARACTER_MAP: Record<string, CharacterTemplate> = Object.fromEntries(
  [...CHARACTERS_24, ...REALM_BOSS_TEMPLATES].map((c) => [c.key, c])
);

export function getMythicSecondaryStrength(
  primary: PrimaryStrength,
  role?: RoleType
): PrimaryStrength {
  const byRole: Record<RoleType, PrimaryStrength[]> = {
    vanguard: ['hp', 'atk', 'spd', 'mp'],
    striker: ['atk', 'spd', 'hp', 'mp'],
    mystic: ['mp', 'hp', 'atk', 'spd'],
    tactician: ['spd', 'mp', 'hp', 'atk'],
  };
  const fallbackOrder: PrimaryStrength[] = role
    ? byRole[role]
    : ['hp', 'atk', 'spd', 'mp'];
  return fallbackOrder.find((s) => s !== primary) || (primary === 'hp' ? 'atk' : 'hp');
}

export function createHeroFromTemplate(
  tpl: CharacterTemplate,
  idSuffix?: string
): HeroUnit {
  const secondaryStrength =
    tpl.secondaryStrength ||
    (!tpl.isBoss && tpl.rarity === 'mythic'
      ? getMythicSecondaryStrength(tpl.primaryStrength, tpl.role)
      : undefined);
  return {
    id: `hero-${tpl.key}-${idSuffix || 'base'}`,
    templateKey: tpl.key,
    nameFa: tpl.nameFa,
    titleFa: tpl.titleFa,
    element: tpl.element,
    role: tpl.role,
    rarity: tpl.rarity,
    primaryStrength: tpl.primaryStrength,
    secondaryStrength,
    tertiaryStrength: tpl.tertiaryStrength,
    quaternaryStrength: tpl.quaternaryStrength,
    quinaryStrength: tpl.quinaryStrength,
    senaryStrength: tpl.senaryStrength,
    attackStyle: tpl.attackStyle,
    fullBodyUrl: tpl.fullBodyUrl,
    spriteCrop: tpl.spriteCrop,
    upgradeCount: MIN_HERO_START_LEVEL,
    attackIntervalSec: tpl.attackIntervalSec,
    baseStats: { ...tpl.baseStats },
    uniqueSkill: { ...tpl.uniqueSkill },
    mutationTraits: { infusedGeneKeys: [] },
  };
}

export function getHeroKeyStrengths(
  hero: Pick<
    HeroUnit,
    | 'primaryStrength'
    | 'secondaryStrength'
    | 'tertiaryStrength'
    | 'quaternaryStrength'
    | 'quinaryStrength'
    | 'senaryStrength'
  >
): PrimaryStrength[] {
  const keys: PrimaryStrength[] = [];
  for (const k of [
    hero.primaryStrength,
    hero.secondaryStrength,
    hero.tertiaryStrength,
    hero.quaternaryStrength,
    hero.quinaryStrength,
    hero.senaryStrength,
  ]) {
    if (k && !keys.includes(k)) keys.push(k);
  }
  return keys;
}

export function hasHeroKeyStrength(
  hero: Pick<
    HeroUnit,
    | 'primaryStrength'
    | 'secondaryStrength'
    | 'tertiaryStrength'
    | 'quaternaryStrength'
    | 'quinaryStrength'
    | 'senaryStrength'
  >,
  key: PrimaryStrength
): boolean {
  return (
    hero.primaryStrength === key ||
    hero.secondaryStrength === key ||
    hero.tertiaryStrength === key ||
    hero.quaternaryStrength === key ||
    hero.quinaryStrength === key ||
    hero.senaryStrength === key
  );
}

export function getHeroStatScalingProfile(hero: HeroUnit): {
  statMult: number;
  mpMult: number;
  spdMult: number;
  upgMult: number;
} {
  let upgMult = RARITY_UPGRADE_STAT_MULT[hero.rarity] ?? 1;
  let statMult = hero.rarity === 'mythic' ? MYTHIC_POWER_STAT_MULT : 1;
  let mpMult = hero.rarity === 'mythic' ? 1.16 : 1;
  let spdMult = hero.rarity === 'mythic' ? 0.94 : 1;

  const chimera = resolveChimeraById(hero.mutationTraits?.chimeraFormId);
  if (chimera) {
    const tplA = CHARACTER_MAP[chimera.baseKey];
    const tplB = CHARACTER_MAP[chimera.donorKey];
    if (tplA && tplB && hero.rarity === 'mythic') {
      const rA = RARITY_RANK[tplA.rarity];
      const rB = RARITY_RANK[tplB.rarity];
      const p = getChimeraTierProfile(Math.max(rA, rB), Math.min(rA, rB));
      statMult = p.statMult;
      mpMult = p.mpMult;
      spdMult = p.spdMult;
      upgMult = p.upgMult;
    }
    return { statMult, mpMult, spdMult, upgMult };
  }

  const tpl = CHARACTER_MAP[hero.templateKey];
  const originRarity = tpl?.rarity ?? hero.rarity;
  if (hero.rarity === 'mythic' && originRarity !== 'mythic') {
    const p = tpl?.isBoss
      ? ASCENDED_MYTHIC_BOSS_PROFILE[originRarity]
      : ASCENDED_MYTHIC_HERO_PROFILE[originRarity];
    statMult = p.statMult;
    mpMult = p.mpMult;
    spdMult = p.spdMult;
    upgMult = p.upgMult;
  }

  return { statMult, mpMult, spdMult, upgMult };
}

export function getHeroMutationPowerMult(infusedCount: number): number {
  if (infusedCount <= 0) return 1;
  return 1 + 0.14 + Math.min(2, Math.max(0, infusedCount - 1)) * 0.01;
}

// Compute effective stats applying progressive per-level upgrade scaling above Lv 1
export function getEffectiveHeroStats(hero: HeroUnit): {
  hp: number;
  atk: number;
  def: number;
  mp: number;
  crit: number;
  attackIntervalSec: number;
} {
  const lv = Math.max(
    MIN_HERO_START_LEVEL,
    hero.upgradeCount || MIN_HERO_START_LEVEL
  );
  const { statMult, mpMult, spdMult, upgMult } = getHeroStatScalingProfile(hero);
  const hpBonus = getCumulativeUpgradeFraction(lv, hasHeroKeyStrength(hero, 'hp'), hero.rarity, upgMult);
  const atkBonus = getCumulativeUpgradeFraction(lv, hasHeroKeyStrength(hero, 'atk'), hero.rarity, upgMult);
  const defBonus = getCumulativeUpgradeFraction(lv, hasHeroKeyStrength(hero, 'def'), hero.rarity, upgMult);
  const mpBonus = getCumulativeUpgradeFraction(lv, hasHeroKeyStrength(hero, 'mp'), hero.rarity, upgMult);
  const spdBonus = getCumulativeUpgradeFraction(lv, hasHeroKeyStrength(hero, 'spd'), hero.rarity, upgMult);
  const critBonus = hasHeroKeyStrength(hero, 'crit')
    ? Math.min(24, Math.round((lv - 1) * 0.24))
    : 0;

  const hp = Math.round(hero.baseStats.hp * (1 + hpBonus) * statMult);
  const atk = Math.round(hero.baseStats.atk * (1 + atkBonus) * statMult);
  const def = Math.round(hero.baseStats.def * (1 + defBonus) * statMult);
  const mp = Math.round(hero.baseStats.mp * (1 + mpBonus) * mpMult);
  const attackIntervalSec = Number(
    Math.max(0.7, (hero.attackIntervalSec * spdMult) / (1 + spdBonus * 0.45)).toFixed(2)
  );

  return {
    hp,
    atk,
    def,
    mp,
    crit: Math.min(80, hero.baseStats.crit + critBonus),
    attackIntervalSec,
  };
}

export function computeHeroPower(hero: HeroUnit): number {
  const s = getEffectiveHeroStats(hero);
  const mutBonus = getHeroMutationPowerMult(hero.mutationTraits.infusedGeneKeys.length);
  const dps = s.atk / s.attackIntervalSec;
  return Math.round((s.hp * 0.35 + dps * 18 + s.def * 2.2 + s.mp * 1.1) * mutBonus);
}

export interface ElementSynergyBonus {
  element: ElementType;
  count: number;
  minTop3Level: number;
  levelTier: number;
  baseBonusPct: number;
  levelBonusPct: number;
  totalBonusPct: number;
}

export function computeElementSynergies(
  heroes: HeroUnit[]
): Record<ElementType, ElementSynergyBonus | undefined> {
  const grouped: Record<ElementType, HeroUnit[]> = {
    pyro: [],
    volt: [],
    terra: [],
    hydro: [],
    void: [],
  };

  for (const h of heroes) {
    if (h && grouped[h.element]) {
      grouped[h.element].push(h);
    }
  }

  const result: Record<ElementType, ElementSynergyBonus | undefined> = {
    pyro: undefined,
    volt: undefined,
    terra: undefined,
    hydro: undefined,
    void: undefined,
  };

  (Object.keys(grouped) as ElementType[]).forEach((el) => {
    const list = grouped[el];
    if (list.length < 3) return;
    const top3Levels = list
      .map((h) => Math.max(MIN_HERO_START_LEVEL, h.upgradeCount || MIN_HERO_START_LEVEL))
      .sort((a, b) => b - a)
      .slice(0, 3);
    const minTop3Level = Math.min(...top3Levels);
    const levelTier =
      minTop3Level > 10
        ? minTop3Level >= 20
          ? Math.floor(minTop3Level / 10)
          : 1
        : 0;
    const baseBonusPct = 5;
    const levelBonusPct = levelTier * 4;
    result[el] = {
      element: el,
      count: list.length,
      minTop3Level,
      levelTier,
      baseBonusPct,
      levelBonusPct,
      totalBonusPct: baseBonusPct + levelBonusPct,
    };
  });

  return result;
}

export function computeHeroPowerWithSynergy(
  hero: HeroUnit,
  synergyBonusPct = 0
): number {
  if (synergyBonusPct <= 0) return computeHeroPower(hero);
  const s = getEffectiveHeroStats(hero);
  const synMult = 1 + synergyBonusPct / 100;
  const mutBonus = getHeroMutationPowerMult(hero.mutationTraits.infusedGeneKeys.length);
  const hp = Math.round(s.hp * synMult);
  const atk = Math.round(s.atk * synMult);
  const def = Math.round(s.def * synMult);
  const dps = atk / s.attackIntervalSec;
  return Math.round((hp * 0.35 + dps * 18 + def * 2.2 + s.mp * 1.1) * mutBonus);
}

export function computeTemplatePower(tpl: CharacterTemplate): number {
  const mythicMult = tpl.rarity === 'mythic' ? MYTHIC_POWER_STAT_MULT : 1;
  const mythicMpMult = tpl.rarity === 'mythic' ? 1.16 : 1;
  const mythicSpeedMult = tpl.rarity === 'mythic' ? 0.94 : 1;
  const hp = Math.round(tpl.baseStats.hp * mythicMult);
  const atk = Math.round(tpl.baseStats.atk * mythicMult);
  const def = Math.round(tpl.baseStats.def * mythicMult);
  const mp = Math.round(tpl.baseStats.mp * mythicMpMult);
  const interval = Math.max(0.7, tpl.attackIntervalSec * mythicSpeedMult);
  const dps = atk / interval;
  return Math.round(hp * 0.35 + dps * 18 + def * 2.2 + mp * 1.1);
}

const FUSION_PRICING_TIER: Record<
  RarityType,
  {
    minCoins: number;
    minGems: number;
    powerAnchor: number;
    coinsPerPower: number;
    gemsPerPower: number;
    infusionStepCoins: number;
    infusionStepGems: number;
  }
> = {
  common: {
    minCoins: 550,
    minGems: 18,
    powerAnchor: 1900,
    coinsPerPower: 0.55,
    gemsPerPower: 0.022,
    infusionStepCoins: 240,
    infusionStepGems: 10,
  },
  rare: {
    minCoins: 1250,
    minGems: 45,
    powerAnchor: 2450,
    coinsPerPower: 0.52,
    gemsPerPower: 0.024,
    infusionStepCoins: 420,
    infusionStepGems: 18,
  },
  epic: {
    minCoins: 2400,
    minGems: 100,
    powerAnchor: 3250,
    coinsPerPower: 0.62,
    gemsPerPower: 0.028,
    infusionStepCoins: 650,
    infusionStepGems: 28,
  },
  legendary: {
    minCoins: 4000,
    minGems: 185,
    powerAnchor: 4200,
    coinsPerPower: 0.72,
    gemsPerPower: 0.036,
    infusionStepCoins: 950,
    infusionStepGems: 40,
  },
  mythic: {
    minCoins: 6000,
    minGems: 300,
    powerAnchor: 5700,
    coinsPerPower: 1.05,
    gemsPerPower: 0.048,
    infusionStepCoins: 1400,
    infusionStepGems: 55,
  },
};

function computeProjectedFusionBasePower(
  baseHero: HeroUnit,
  partnerTemplate: CharacterTemplate,
  tierRarity: RarityType
): number {
  const baseTpl = CHARACTER_MAP[baseHero.templateKey];
  const refStats = baseTpl ? baseTpl.baseStats : baseHero.baseStats;
  const refInterval = baseTpl ? baseTpl.attackIntervalSec : baseHero.attackIntervalSec;
  const rA = baseTpl ? RARITY_RANK[baseTpl.rarity] : RARITY_RANK[baseHero.rarity];
  const rB = RARITY_RANK[partnerTemplate.rarity];
  const p = getChimeraTierProfile(Math.max(rA, rB), Math.min(rA, rB));

  const synHp = Math.round(
    Math.max(refStats.hp, partnerTemplate.baseStats.hp) * p.fuseHpAtk +
      Math.min(refStats.hp, partnerTemplate.baseStats.hp) * 0.12
  );
  const synAtk = Math.round(
    Math.max(refStats.atk, partnerTemplate.baseStats.atk) * p.fuseHpAtk +
      Math.min(refStats.atk, partnerTemplate.baseStats.atk) * 0.12
  );
  const synDef = Math.round(
    Math.max(refStats.def, partnerTemplate.baseStats.def) * (p.fuseHpAtk - 0.01) +
      Math.min(refStats.def, partnerTemplate.baseStats.def) * 0.1
  );
  const synMp = Math.round(
    Math.max(refStats.mp, partnerTemplate.baseStats.mp) * p.fuseHpAtk +
      Math.min(refStats.mp, partnerTemplate.baseStats.mp) * 0.1
  );
  const avgInt = (refInterval + partnerTemplate.attackIntervalSec) / 2;
  const minInt = Math.min(refInterval, partnerTemplate.attackIntervalSec);
  const synInterval = Math.max(1.15, (avgInt * 0.65 + minInt * 0.35) * p.fuseSpdMult);

  const mythicMult = tierRarity === 'mythic' ? p.statMult : 1;
  const mythicMpMult = tierRarity === 'mythic' ? p.mpMult : 1;
  const mythicSpdMult = tierRarity === 'mythic' ? p.spdMult : 1;
  const effHp = synHp * mythicMult;
  const effAtk = synAtk * mythicMult;
  const effDef = synDef * mythicMult;
  const effMp = synMp * mythicMpMult;
  const effInt = Math.max(0.7, synInterval * mythicSpdMult);
  const mutCount = (baseHero.mutationTraits?.infusedGeneKeys?.length || 0) + 1;
  const mutBonus = getHeroMutationPowerMult(mutCount);
  return Math.round(
    (effHp * 0.35 + (effAtk / effInt) * 18 + effDef * 2.2 + effMp * 1.1) * mutBonus
  );
}

export function getFusionCurrencyCost(
  baseHero: HeroUnit,
  partnerTemplate: CharacterTemplate,
  resultRarity?: RarityType
): { coins: number; gems: number } {
  const baseRank = RARITY_RANK[baseHero.rarity];
  const partnerRank = RARITY_RANK[partnerTemplate.rarity];
  const tierRank = Math.max(
    baseRank,
    partnerRank,
    resultRarity ? RARITY_RANK[resultRarity] : 0
  );
  const tierRarity = RARITY_ORDER[Math.min(4, tierRank)] || 'common';
  const minParentRank = Math.min(baseRank, partnerRank);
  const isDoubleMythic = baseRank >= RARITY_RANK.mythic && partnerRank >= RARITY_RANK.mythic;

  const cfg = FUSION_PRICING_TIER[tierRarity];
  const projectedPower = computeProjectedFusionBasePower(
    baseHero,
    partnerTemplate,
    tierRarity
  );
  const powerDelta = Math.max(0, projectedPower - cfg.powerAnchor);
  const infusedBonus = baseHero.mutationTraits?.infusedGeneKeys?.length || 0;
  const heroLevel = Math.max(
    MIN_HERO_START_LEVEL,
    baseHero.upgradeCount || MIN_HERO_START_LEVEL
  );
  const cappedExtraLevels = Math.min(35, Math.max(0, heroLevel - 1));
  const levelCoins = cappedExtraLevels * (tierRank + 1) * 8;
  const levelGems = Math.floor(cappedExtraLevels * (tierRank + 1) * 0.35);

  if (tierRarity === 'mythic') {
    const basePartCoins = isDoubleMythic
      ? 9600 + Math.min(1800, powerDelta * 0.45)
      : Math.min(
          8600,
          6000 +
            minParentRank * 480 +
            Math.min(1300, powerDelta * 0.35)
        );
    const basePartGems = isDoubleMythic
      ? 455 + Math.min(75, Math.round(powerDelta * 0.02))
      : Math.min(
          415,
          300 +
            minParentRank * 22 +
            Math.min(55, Math.round(powerDelta * 0.015))
        );

    const extraInfusionCoins =
      infusedBonus * (isDoubleMythic ? cfg.infusionStepCoins + 300 : cfg.infusionStepCoins);
    const extraInfusionGems =
      infusedBonus * (isDoubleMythic ? cfg.infusionStepGems + 15 : cfg.infusionStepGems);

    const coins = Math.max(
      isDoubleMythic ? 9600 : cfg.minCoins,
      Math.round((basePartCoins + extraInfusionCoins + levelCoins) / 10) * 10
    );
    const gems = Math.max(
      isDoubleMythic ? 455 : cfg.minGems,
      Math.round(basePartGems + extraInfusionGems + levelGems)
    );
    return { coins, gems };
  }

  const rawCoins =
    cfg.minCoins +
    powerDelta * cfg.coinsPerPower +
    infusedBonus * cfg.infusionStepCoins +
    levelCoins;
  const rawGems =
    cfg.minGems +
    powerDelta * cfg.gemsPerPower +
    infusedBonus * cfg.infusionStepGems +
    levelGems;

  const coins = Math.max(cfg.minCoins, Math.round(rawCoins / 10) * 10);
  const gems = Math.max(cfg.minGems, Math.round(rawGems));
  return { coins, gems };
}

const ASCENSION_PRICING_TIER: Record<
  RarityType,
  {
    minCoins: number;
    minGems: number;
    powerAnchor: number;
    coinsPerPower: number;
    gemsPerPower: number;
  }
> = {
  common: { minCoins: 450, minGems: 15, powerAnchor: 1100, coinsPerPower: 0.4, gemsPerPower: 0.015 },
  rare: { minCoins: 850, minGems: 32, powerAnchor: 1200, coinsPerPower: 0.55, gemsPerPower: 0.02 },
  epic: { minCoins: 1750, minGems: 75, powerAnchor: 1650, coinsPerPower: 0.65, gemsPerPower: 0.025 },
  legendary: { minCoins: 3400, minGems: 165, powerAnchor: 2200, coinsPerPower: 0.78, gemsPerPower: 0.032 },
  mythic: { minCoins: 6000, minGems: 300, powerAnchor: 2800, coinsPerPower: 1.0, gemsPerPower: 0.045 },
};

export function getAscensionCurrencyCost(mainHero: HeroUnit): {
  coins: number;
  gems: number;
} {
  const nextRarity = NEXT_RARITY[mainHero.rarity];
  if (!nextRarity) return { coins: 0, gems: 0 };
  const cfg = ASCENSION_PRICING_TIER[nextRarity];
  const tpl = CHARACTER_MAP[mainHero.templateKey];
  const baseUnit: HeroUnit = {
    ...mainHero,
    upgradeCount: MIN_HERO_START_LEVEL,
    baseStats: tpl ? { ...tpl.baseStats } : mainHero.baseStats,
  };
  const intrinsicPower = computeHeroPower(baseUnit);
  const effectivePower = computeHeroPower(mainHero);
  const cappedBonusPower = Math.min(2500, Math.max(0, effectivePower - intrinsicPower) * 0.2);
  const powerDelta = Math.max(0, intrinsicPower - cfg.powerAnchor) + cappedBonusPower;
  const coins = Math.max(
    cfg.minCoins,
    Math.round((cfg.minCoins + powerDelta * cfg.coinsPerPower) / 10) * 10
  );
  const gems = Math.max(
    cfg.minGems,
    Math.round(cfg.minGems + powerDelta * cfg.gemsPerPower)
  );
  return { coins, gems };
}

const SELL_BASE_VALUE: Record<RarityType, { coins: number; gems: number }> = {
  common: { coins: 400, gems: 0 },
  rare: { coins: 900, gems: 20 },
  epic: { coins: 2000, gems: 60 },
  legendary: { coins: 4200, gems: 140 },
  mythic: { coins: 8000, gems: 300 },
};

export function getHeroSellPrice(hero: HeroUnit): {
  coins: number;
  gems: number;
  fullCoins: number;
  fullGems: number;
} {
  const base = SELL_BASE_VALUE[hero.rarity];
  const upgradeCoinsSpent = getTotalUpgradeCoinsSpent(
    hero.upgradeCount || MIN_HERO_START_LEVEL,
    hero.rarity
  );
  const infusedCount = hero.mutationTraits?.infusedGeneKeys?.length || 0;
  const isBoss = REALM_BOSS_KEYS.has(hero.templateKey);
  const fullCoins =
    base.coins +
    upgradeCoinsSpent +
    infusedCount * 500 +
    (isBoss ? 1000 : 0);
  const fullGems = base.gems + infusedCount * 20 + (isBoss ? 40 : 0);

  return {
    coins: Math.floor(fullCoins / 2),
    gems: Math.floor(fullGems / 2),
    fullCoins,
    fullGems,
  };
}

export function sortHeroes(
  heroes: HeroUnit[],
  sortBy: HeroSortBy = 'rarity',
  direction: SortDirection = 'asc'
): HeroUnit[] {
  const dir = direction === 'asc' ? 1 : -1;
  return [...heroes].sort((a, b) => {
    const powA = computeHeroPower(a);
    const powB = computeHeroPower(b);
    const rarDiff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];

    let primary = 0;
    if (sortBy === 'rarity') {
      primary = rarDiff;
    } else if (sortBy === 'power') {
      primary = powA - powB;
    } else if (sortBy === 'hp') {
      primary = getEffectiveHeroStats(a).hp - getEffectiveHeroStats(b).hp;
    } else if (sortBy === 'level') {
      primary = (a.upgradeCount || 0) - (b.upgradeCount || 0);
    }

    if (primary !== 0) return primary * dir;
    if (rarDiff !== 0) return rarDiff * dir;
    if (powA !== powB) return (powA - powB) * dir;
    return a.id.localeCompare(b.id);
  });
}

export function sortTemplates(
  templates: CharacterTemplate[],
  sortBy: HeroSortBy = 'rarity',
  direction: SortDirection = 'asc'
): CharacterTemplate[] {
  const dir = direction === 'asc' ? 1 : -1;
  return [...templates].sort((a, b) => {
    const powA = computeTemplatePower(a);
    const powB = computeTemplatePower(b);
    const rarDiff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];

    let primary = 0;
    if (sortBy === 'rarity' || sortBy === 'level') {
      primary = rarDiff;
    } else if (sortBy === 'power') {
      primary = powA - powB;
    } else if (sortBy === 'hp') {
      primary = a.baseStats.hp - b.baseStats.hp;
    }

    if (primary !== 0) return primary * dir;
    if (rarDiff !== 0) return rarDiff * dir;
    return (powA - powB) * dir;
  });
}

export function getHeroDuplicateIdentityKey(hero: HeroUnit): string {
  const chimeraId = hero.mutationTraits?.chimeraFormId?.trim();
  const infused = [...(hero.mutationTraits?.infusedGeneKeys || [])].sort();
  if (chimeraId) {
    return infused.length > 1
      ? `chimera:${chimeraId}:${infused.join(',')}`
      : `chimera:${chimeraId}`;
  }
  if (infused.length > 0) {
    return `mut:${hero.templateKey}:${infused.join(',')}`;
  }
  return `base:${hero.templateKey}`;
}

export function getHeroAscensionGroupKey(hero: HeroUnit): string {
  return `${getHeroDuplicateIdentityKey(hero)}::${hero.rarity}`;
}

export function ascendDuplicateHeroes(
  mainHero: HeroUnit,
  sacrifices: HeroUnit[]
): HeroUnit | null {
  const nextRarity = NEXT_RARITY[mainHero.rarity];
  if (!nextRarity || sacrifices.length < 2) return null;

  const validSacrifices = sacrifices.slice(0, 2);
  const mainIdentity = getHeroDuplicateIdentityKey(mainHero);
  if (
    validSacrifices.some(
      (s) =>
        s.id === mainHero.id ||
        getHeroDuplicateIdentityKey(s) !== mainIdentity ||
        s.rarity !== mainHero.rarity
    )
  ) {
    return null;
  }

  const combinedLevel = Math.min(
    MAX_HERO_UPGRADE_LEVEL,
    Math.max(
      MIN_HERO_START_LEVEL,
      (mainHero.upgradeCount || MIN_HERO_START_LEVEL) +
        validSacrifices.reduce(
          (sum, s) =>
            sum +
            Math.max(
              0,
              (s.upgradeCount || MIN_HERO_START_LEVEL) - MIN_HERO_START_LEVEL
            ),
          0
        )
    )
  );

  const isMythicStep = nextRarity === 'mythic';
  const isChimera = Boolean(mainHero.mutationTraits?.chimeraFormId);
  const {
    hpAtkMult,
    defMult,
    mpMult,
    critGain,
    spdFactor,
    skillGain,
  } = getAscensionStepFactors(nextRarity, isChimera);

  const nextSecondaryStrength =
    mainHero.secondaryStrength ||
    (isMythicStep
      ? getMythicSecondaryStrength(mainHero.primaryStrength, mainHero.role)
      : undefined);

  return {
    ...mainHero,
    rarity: nextRarity,
    secondaryStrength: nextSecondaryStrength,
    upgradeCount: combinedLevel,
    ascensionCount: (mainHero.ascensionCount || 0) + 1,
    attackIntervalSec: Number(
      Math.max(0.85, mainHero.attackIntervalSec * spdFactor).toFixed(2)
    ),
    baseStats: {
      hp: Math.round(mainHero.baseStats.hp * hpAtkMult),
      atk: Math.round(mainHero.baseStats.atk * hpAtkMult),
      def: Math.round(mainHero.baseStats.def * defMult),
      mp: Math.round(mainHero.baseStats.mp * mpMult),
      crit: Math.min(55, mainHero.baseStats.crit + critGain),
    },
    uniqueSkill: {
      ...mainHero.uniqueSkill,
      powerMultiplier: Number(
        (mainHero.uniqueSkill.powerMultiplier + skillGain).toFixed(2)
      ),
    },
    equippedSkillId: mainHero.equippedSkillId,
  };
}

export interface RarityProjectedStats {
  rarity: RarityType;
  available: boolean;
  isBaseRarity: boolean;
  ascensionsNeeded: number;
  hp: number;
  atk: number;
  def: number;
  mp: number;
  crit: number;
  attackIntervalSec: number;
  skillMultiplier: number;
  power: number;
}

export function computeHeroStatsForRarity(
  tpl: CharacterTemplate,
  targetRarity: RarityType,
  upgradeLevel = MIN_HERO_START_LEVEL
): RarityProjectedStats {
  const baseRank = RARITY_RANK[tpl.rarity];
  const targetRank = RARITY_RANK[targetRarity];

  if (targetRank < baseRank) {
    return {
      rarity: targetRarity,
      available: false,
      isBaseRarity: false,
      ascensionsNeeded: 0,
      hp: 0,
      atk: 0,
      def: 0,
      mp: 0,
      crit: 0,
      attackIntervalSec: tpl.attackIntervalSec,
      skillMultiplier: tpl.uniqueSkill.powerMultiplier,
      power: 0,
    };
  }

  let hp = tpl.baseStats.hp;
  let atk = tpl.baseStats.atk;
  let def = tpl.baseStats.def;
  let mp = tpl.baseStats.mp;
  let crit = tpl.baseStats.crit;
  let attackIntervalSec = tpl.attackIntervalSec;
  let skillMultiplier = tpl.uniqueSkill.powerMultiplier;

  const ascensionsNeeded = targetRank - baseRank;
  for (let i = 0; i < ascensionsNeeded; i++) {
    const stepRarity = RARITY_ORDER[baseRank + i + 1] || 'mythic';
    const {
      hpAtkMult,
      defMult,
      mpMult,
      critGain,
      spdFactor,
      skillGain,
    } = getAscensionStepFactors(stepRarity, false);
    hp = Math.round(hp * hpAtkMult);
    atk = Math.round(atk * hpAtkMult);
    def = Math.round(def * defMult);
    mp = Math.round(mp * mpMult);
    crit = Math.min(55, crit + critGain);
    attackIntervalSec = Number(
      Math.max(0.85, attackIntervalSec * spdFactor).toFixed(2)
    );
    skillMultiplier = Number((skillMultiplier + skillGain).toFixed(2));
  }

  const simulatedHero: HeroUnit = {
    ...createHeroFromTemplate(tpl, 'guide'),
    rarity: targetRarity,
    secondaryStrength:
      tpl.secondaryStrength ||
      (!tpl.isBoss && targetRarity === 'mythic'
        ? getMythicSecondaryStrength(tpl.primaryStrength, tpl.role)
        : undefined),
    upgradeCount: upgradeLevel,
    ascensionCount: ascensionsNeeded,
    attackIntervalSec,
    baseStats: { hp, atk, def, mp, crit },
    uniqueSkill: { ...tpl.uniqueSkill, powerMultiplier: skillMultiplier },
  };
  const eff = getEffectiveHeroStats(simulatedHero);
  const power = computeHeroPower(simulatedHero);

  return {
    rarity: targetRarity,
    available: true,
    isBaseRarity: ascensionsNeeded === 0,
    ascensionsNeeded,
    hp: eff.hp,
    atk: eff.atk,
    def: eff.def,
    mp: eff.mp,
    crit: eff.crit,
    attackIntervalSec: eff.attackIntervalSec,
    skillMultiplier,
    power,
  };
}

export const MAX_CLAN_LEVEL = 12;

export const CLAN_SLOT_UNLOCK_LEVELS = [1, 2, 4, 6, 8, 10] as const;

export function getRequiredClanLevelForSlot(slotIndex: number): number {
  return CLAN_SLOT_UNLOCK_LEVELS[Math.min(CLAN_SLOT_UNLOCK_LEVELS.length - 1, Math.max(0, slotIndex))];
}

export function getUnlockedClanSlots(clanLevel: number): number {
  const lv = Math.max(1, Math.min(MAX_CLAN_LEVEL, clanLevel));
  let unlocked = 0;
  for (const reqLv of CLAN_SLOT_UNLOCK_LEVELS) {
    if (lv >= reqLv) unlocked += 1;
  }
  return Math.max(1, unlocked);
}

export function getUnlockedSlotIndices(clan: Pick<ClanState, 'level' | 'unlockedSlotIndices'>): number[] {
  const budget = getUnlockedClanSlots(clan.level);
  if (Array.isArray(clan.unlockedSlotIndices)) {
    const unique: number[] = [];
    for (const raw of clan.unlockedSlotIndices) {
      const idx = Math.floor(raw);
      if (Number.isFinite(idx) && idx >= 0 && idx < 6 && !unique.includes(idx)) {
        unique.push(idx);
      }
      if (unique.length >= budget) break;
    }
    return unique;
  }
  return Array.from({ length: budget }, (_, i) => i);
}

export function getNextClanSlotUnlockLevel(clanLevel: number): number | null {
  for (const reqLv of CLAN_SLOT_UNLOCK_LEVELS) {
    if (reqLv > clanLevel) return reqLv;
  }
  return null;
}

export const AUTO_SKILL_UNLOCK_COST = {
  coins: 5000,
  gems: 20,
} as const;

const CLAN_XP_BY_LEVEL = [
  450,   // Lv 1 -> Lv 2
  1100,  // Lv 2 -> Lv 3 (>= 1,000 XP)
  2200,  // Lv 3 -> Lv 4
  3800,  // Lv 4 -> Lv 5
  6000,  // Lv 5 -> Lv 6
  9500,  // Lv 6 -> Lv 7
  14500, // Lv 7 -> Lv 8
  22000, // Lv 8 -> Lv 9
  33000, // Lv 9 -> Lv 10
  50000, // Lv 10 -> Lv 11
  75000, // Lv 11 -> Lv 12
] as const;

export function getClanUpgradeCost(clanLevel: number): {
  coins: number;
  gems: number;
  xpNeeded: number;
} {
  if (clanLevel >= MAX_CLAN_LEVEL) {
    return { coins: 0, gems: 0, xpNeeded: 0 };
  }
  const lv = Math.max(1, clanLevel);
  const coins = 1000 * Math.pow(2, lv - 1);
  const gems =
    lv < 6
      ? 0
      : lv === 6
      ? 50
      : Math.round((50 * Math.pow(1.3, lv - 6)) / 5) * 5;
  return {
    coins,
    gems,
    xpNeeded: CLAN_XP_BY_LEVEL[lv - 1] ?? 75000,
  };
}

export interface ClanBonuses {
  frontDefPct: number;
  backAtkPct: number;
  teamHpPct: number;
  teamAtkPct: number;
  coinLootPct: number;
  critPct: number;
  startMana: number;
}

const CLAN_BACK_ATK_BY_LEVEL = [5, 8, 11, 15, 18, 22, 25, 29, 33, 37, 41, 45];
const CLAN_TEAM_HP_BY_LEVEL = [0, 0, 5, 8, 12, 16, 20, 24, 28, 32, 36, 40];

export function getClanBonuses(clanLevel: number): ClanBonuses {
  const lv = Math.max(1, Math.min(MAX_CLAN_LEVEL, clanLevel));
  return {
    frontDefPct: lv * 5,
    backAtkPct: CLAN_BACK_ATK_BY_LEVEL[lv - 1] ?? 45,
    teamHpPct: CLAN_TEAM_HP_BY_LEVEL[lv - 1] ?? 40,
    teamAtkPct: lv >= 12 ? 12 : 0,
    coinLootPct: lv >= 11 ? 20 : lv >= 5 ? 10 : 0,
    critPct: lv >= 11 ? 6 : lv >= 7 ? 3 : 0,
    startMana: lv >= 12 ? 25 : lv >= 7 ? 15 : 0,
  };
}

export function getClanLevelUnlockLabel(
  level: number,
  lang: 'fa' | 'en'
): string {
  switch (level) {
    case 1:
      return lang === 'en' ? '1st Slot Choice · Front +5% DEF / Back +5% ATK' : 'انتخاب جایگاه اول · مقدم +5% دفاع / عقبی +5% حمله';
    case 2:
      return lang === 'en' ? '+1 Selectable Slot (2/6) · Front +10% DEF / Back +8% ATK' : '+1 جایگاه انتخابی (۲/۶) · مقدم +10% دفاع / عقبی +8% حمله';
    case 3:
      return lang === 'en' ? 'Front +15% DEF · Back +11% ATK · +5% Team HP' : 'مقدم +15% دفاع · عقبی +11% · +5% جان کل تیم';
    case 4:
      return lang === 'en' ? '+1 Selectable Slot (3/6) · Front +20% DEF / +8% HP' : '+1 جایگاه انتخابی (۳/۶) · مقدم +20% دفاع / +8% جان';
    case 5:
      return lang === 'en' ? 'Back +18% ATK · +12% Team HP · +10% Coins' : 'عقبی +18% حمله · +12% جان کل تیم · +10% سکه';
    case 6:
      return lang === 'en' ? '+1 Selectable Slot (4/6) · Front +30% DEF / +16% HP' : '+1 جایگاه انتخابی (۴/۶) · مقدم +30% دفاع / +16% جان';
    case 7:
      return lang === 'en' ? '+20% Team HP · +15 MP · +3% Crit' : '+20% جان کل تیم · +15 مانا · +3% کریت';
    case 8:
      return lang === 'en' ? '+1 Selectable Slot (5/6) · Front +40% DEF / +24% HP' : '+1 جایگاه انتخابی (۵/۶) · مقدم +40% دفاع / +24% جان';
    case 9:
      return lang === 'en' ? 'Front +45% DEF · Back +33% ATK · +28% HP' : 'مقدم +45% دفاع · عقبی +33% حمله · +28% جان';
    case 10:
      return lang === 'en' ? 'Final Slot Choice (6/6) · +50% DEF / +32% HP' : 'انتخاب جایگاه پایانی (۶/۶) · +50% دفاع / +32% جان';
    case 11:
      return lang === 'en' ? '+36% Team HP · +55% DEF · +20% Coins · +6% Crit' : '+36% جان کل تیم · +55% دفاع · +20% سکه · +6% کریت';
    case 12:
      return lang === 'en' ? 'Imperial Crest: +40% HP · +60% DEF · +45% Back ATK · +12% ATK · +25 MP' : 'نشان امپراتوری: +40% جان کل تیم · +60% دفاع · +45% عقبی · +12% حمله تیم · +25 مانا';
    default:
      return '';
  }
}

// Start with 6 starter heroes (4 Common + 2 Rare) so Epic+ rarity heroes must be truly earned
export const INITIAL_ROSTER: HeroUnit[] = [
  createHeroFromTemplate(CHARACTER_MAP.pyro_imp, 'starter_c1'),
  createHeroFromTemplate(CHARACTER_MAP.volt_lynx, 'starter_c4'),
  createHeroFromTemplate(CHARACTER_MAP.clay_sentinel, 'starter_c2'),
  createHeroFromTemplate(CHARACTER_MAP.tide_goblin, 'starter_c3'),
  createHeroFromTemplate(CHARACTER_MAP.volt_fenrir, 'starter1'),
  createHeroFromTemplate(CHARACTER_MAP.basalt_golem, 'starter2'),
];

export const INITIAL_SQUAD_6: SquadSlot[] = [
  { slotIndex: 0, position: 'front', heroId: INITIAL_ROSTER[4].id },
  { slotIndex: 1, position: 'front', heroId: null },
  { slotIndex: 2, position: 'front', heroId: null },
  { slotIndex: 3, position: 'back', heroId: null },
  { slotIndex: 4, position: 'back', heroId: null },
  { slotIndex: 5, position: 'back', heroId: null },
];

export const CAMPAIGN_STAGES: CampaignStage[] = [
  // === REALM 1: دروازه خاکستر و سنگ (Stages 1-5, Boss at 5) ===
  {
    id: 'stage-1',
    order: 1,
    nameFa: 'نگهبانان دروازه',
    regionFa: 'دروازه خاکستر',
    descriptionFa: 'نبرد آغازین با هیولاهای عادی و احتمال دراپ تصادفی نشان بر پایه شانس هر دشمن.',
    recommendedPower: 550,
    waves: [
      [{ templateKey: 'pyro_imp', scaleMult: 0.58, position: 'front' }],
      [
        { templateKey: 'pyro_imp', scaleMult: 0.62, position: 'front' },
        { templateKey: 'volt_lynx', scaleMult: 0.58, position: 'back' },
      ],
    ],
    rewards: { coins: 110, gems: 12, clanXp: 40 },
  },
  {
    id: 'stage-2',
    order: 2,
    nameFa: 'کمینگاه جرقه‌ها',
    regionFa: 'دروازه خاکستر',
    descriptionFa: 'مقابله با سرعت بالای وشق صاعقه و سرباز سفالین.',
    recommendedPower: 750,
    waves: [
      [
        { templateKey: 'clay_sentinel', scaleMult: 0.68, position: 'front' },
        { templateKey: 'volt_lynx', scaleMult: 0.66, position: 'back' },
      ],
      [
        { templateKey: 'clay_sentinel', scaleMult: 0.72, position: 'front' },
        { templateKey: 'pyro_imp', scaleMult: 0.72, position: 'back' },
      ],
    ],
    rewards: { coins: 140, gems: 15, clanXp: 45 },
  },
  {
    id: 'stage-3',
    order: 3,
    nameFa: 'دژ سفالین',
    regionFa: 'دروازه خاکستر',
    descriptionFa: 'خط مقدم مقاوم با پشتیبانی خفاش خون‌آشام.',
    recommendedPower: 980,
    waves: [
      [
        { templateKey: 'clay_sentinel', scaleMult: 0.76, position: 'front' },
        { templateKey: 'shadow_bat', scaleMult: 0.74, position: 'back' },
      ],
      [
        { templateKey: 'clay_sentinel', scaleMult: 0.8, position: 'front' },
        { templateKey: 'pyro_imp', scaleMult: 0.78, position: 'back' },
        { templateKey: 'shadow_bat', scaleMult: 0.76, position: 'back' },
      ],
    ],
    rewards: { coins: 180, gems: 19, clanXp: 55 },
  },
  {
    id: 'stage-4',
    order: 4,
    nameFa: 'تندباد خاکستر',
    regionFa: 'دروازه خاکستر',
    descriptionFa: 'پیش‌درآمد باس اول با سگ گدازه و نیروهای آتشین.',
    recommendedPower: 1200,
    waves: [
      [
        { templateKey: 'clay_sentinel', scaleMult: 0.82, position: 'front' },
        { templateKey: 'volt_lynx', scaleMult: 0.82, position: 'back' },
      ],
      [
        { templateKey: 'magma_hound', scaleMult: 0.86, position: 'front' },
        { templateKey: 'pyro_imp', scaleMult: 0.84, position: 'back' },
        { templateKey: 'tide_goblin', scaleMult: 0.82, position: 'back' },
      ],
    ],
    rewards: { coins: 220, gems: 24, clanXp: 70 },
  },
  {
    id: 'stage-5',
    order: 5,
    nameFa: 'کوره تیتان خاکستر',
    regionFa: 'دروازه خاکستر',
    descriptionFa: 'باس اول: «تیتان آهنین خاکستر» با کوره گداخته و پتک آتشفشانی!',
    recommendedPower: 1500,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'clay_sentinel', scaleMult: 0.88, position: 'front' },
        { templateKey: 'magma_hound', scaleMult: 0.88, position: 'back' },
        { templateKey: 'shadow_bat', scaleMult: 0.86, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_titan_slag',
          isBoss: true,
          scaleMult: 1.15,
          position: 'front',
        },
        { templateKey: 'tide_goblin', scaleMult: 0.9, position: 'back' },
        { templateKey: 'volt_lynx', scaleMult: 0.88, position: 'back' },
      ],
    ],
    rewards: { coins: 310, gems: 34, clanXp: 100 },
  },

  // === REALM 2: ساحل مرجانی (Stages 6-10, Boss at 10) ===
  {
    id: 'stage-6',
    order: 6,
    nameFa: 'موج‌های مرجان',
    regionFa: 'ساحل مرجانی',
    descriptionFa: 'تیم شفابخش آبی با افعی مرجان و لاک‌پشت کریستال.',
    recommendedPower: 1750,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 0.92, position: 'front' },
        { templateKey: 'tide_goblin', scaleMult: 0.92, position: 'back' },
      ],
      [
        { templateKey: 'crystal_tortoise', scaleMult: 0.94, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 0.94, position: 'back' },
        { templateKey: 'eclipse_panther', scaleMult: 0.92, position: 'back' },
      ],
    ],
    rewards: { coins: 310, gems: 34, clanXp: 100 },
  },
  {
    id: 'stage-7',
    order: 7,
    nameFa: 'شکارچیان ساحل',
    regionFa: 'ساحل مرجانی',
    descriptionFa: 'حملات سریع گرگ آذرخش و پلنگ کسوف.',
    recommendedPower: 2050,
    waves: [
      [
        { templateKey: 'basalt_golem', scaleMult: 0.94, position: 'front' },
        { templateKey: 'volt_fenrir', scaleMult: 0.94, position: 'back' },
        { templateKey: 'shadow_bat', scaleMult: 0.92, position: 'back' },
      ],
      [
        { templateKey: 'basalt_golem', scaleMult: 0.96, position: 'front' },
        { templateKey: 'volt_fenrir', scaleMult: 0.96, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 0.94, position: 'back' },
      ],
    ],
    rewards: { coins: 360, gems: 39, clanXp: 115 },
  },
  {
    id: 'stage-8',
    order: 8,
    nameFa: 'تالاب مه‌آلود',
    regionFa: 'ساحل مرجانی',
    descriptionFa: 'نبرد تالاب مقابل اختاپوس ژرفا و شکارچیان سایه.',
    recommendedPower: 2350,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 0.98, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 0.98, position: 'back' },
        { templateKey: 'eclipse_panther', scaleMult: 0.96, position: 'back' },
      ],
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.0, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 0.98, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 1.0, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 0.98, position: 'back' },
      ],
    ],
    rewards: { coins: 410, gems: 45, clanXp: 130 },
  },
  {
    id: 'stage-9',
    order: 9,
    nameFa: 'گذرگاه صخره و آب',
    regionFa: 'ساحل مرجانی',
    descriptionFa: 'پیشروی در موج‌های تند با گراز آهنی و لاک‌پشت کریستال.',
    recommendedPower: 2680,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.0, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 1.0, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 0.98, position: 'back' },
      ],
      [
        { templateKey: 'iron_boar', scaleMult: 1.02, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.02, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 1.02, position: 'back' },
        { templateKey: 'eclipse_panther', scaleMult: 1.0, position: 'back' },
      ],
    ],
    rewards: { coins: 470, gems: 50, clanXp: 145 },
  },
  {
    id: 'stage-10',
    order: 10,
    nameFa: 'گرداب لویاتان اقیانوس',
    regionFa: 'ساحل مرجانی',
    descriptionFa: 'باس دوم: «لویاتان طوفان اقیانوس» با تاج مرجانی و نیزه صاعقه!',
    recommendedPower: 3100,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.04, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 1.04, position: 'back' },
        { templateKey: 'volt_fenrir', scaleMult: 1.04, position: 'back' },
      ],
      [
        { templateKey: 'iron_boar', scaleMult: 1.06, position: 'front' },
        {
          templateKey: 'boss_leviathan',
          isBoss: true,
          scaleMult: 1.25,
          position: 'back',
        },
        { templateKey: 'coral_hydra', scaleMult: 1.04, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.02, position: 'back' },
      ],
    ],
    rewards: { coins: 675, gems: 75, clanXp: 210 },
  },

  // === REALM 3: آتشفشان بازالت (Stages 11-15, Boss at 15) ===
  {
    id: 'stage-11',
    order: 11,
    nameFa: 'کوره پولاد',
    regionFa: 'آتشفشان بازالت',
    descriptionFa: 'خط مقدم سنگین گراز آهنی و غول بازالت در دامنه‌های گدازه.',
    recommendedPower: 3450,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.06, position: 'front' },
        { templateKey: 'magma_hound', scaleMult: 1.06, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.04, position: 'back' },
      ],
      [
        { templateKey: 'iron_boar', scaleMult: 1.08, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.08, position: 'front' },
        { templateKey: 'magma_hound', scaleMult: 1.06, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.05, position: 'back' },
      ],
    ],
    rewards: { coins: 675, gems: 75, clanXp: 210 },
  },
  {
    id: 'stage-12',
    order: 12,
    nameFa: 'گذرگاه زهر و آتش',
    regionFa: 'آتشفشان بازالت',
    descriptionFa: 'آسیب مستمر عقرب زهرآگین و اژدهای خاکستر.',
    recommendedPower: 3850,
    waves: [
      [
        { templateKey: 'basalt_golem', chimeraFormId: 'golem_plus_sentinel', scaleMult: 1.07, position: 'front' },
        { templateKey: 'venom_scorpion', scaleMult: 1.08, position: 'back' },
        { templateKey: 'magma_hound', scaleMult: 1.08, position: 'back' },
      ],
      [
        { templateKey: 'iron_boar', scaleMult: 1.1, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.1, position: 'front' },
        { templateKey: 'venom_scorpion', scaleMult: 1.09, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.08, position: 'back' },
      ],
    ],
    rewards: { coins: 675, gems: 75, clanXp: 210 },
  },
  {
    id: 'stage-13',
    order: 13,
    nameFa: 'قلعه گدازه',
    regionFa: 'آتشفشان بازالت',
    descriptionFa: 'نبرد سنگین ۴ به ۴ با اژدهای خاکستر و درخت‌مرد کهن.',
    recommendedPower: 4250,
    waves: [
      [
        { templateKey: 'emerald_treant', scaleMult: 1.1, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.1, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.1, position: 'back' },
        { templateKey: 'volt_fenrir', scaleMult: 1.09, position: 'back' },
      ],
      [
        { templateKey: 'emerald_treant', scaleMult: 1.12, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.12, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.12, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.1, position: 'back' },
      ],
    ],
    rewards: { coins: 725, gems: 80, clanXp: 230 },
  },
  {
    id: 'stage-14',
    order: 14,
    nameFa: 'دره فوران آتشفشان',
    regionFa: 'آتشفشان بازالت',
    descriptionFa: 'محاصره تیم توسط سیکلوپ خشمگین و اژدهایان خاکستر.',
    recommendedPower: 4700,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.12, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.12, position: 'front' },
        { templateKey: 'ash_drake', chimeraFormId: 'drake_plus_scorpion', scaleMult: 1.11, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.12, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.14, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.14, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.14, position: 'back' },
        { templateKey: 'magma_hound', scaleMult: 1.12, position: 'back' },
      ],
    ],
    rewards: { coins: 800, gems: 85, clanXp: 250 },
  },
  {
    id: 'stage-15',
    order: 15,
    nameFa: 'تاج آتشفشان مگمادون',
    regionFa: 'آتشفشان بازالت',
    descriptionFa: 'باس سوم: «مگمادون پادشاه گدازه» با آتشفشان پشت و پنجه‌های گدازه!',
    recommendedPower: 5250,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'emerald_treant', scaleMult: 1.14, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.14, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.14, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.14, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_magmadon',
          isBoss: true,
          scaleMult: 1.35,
          position: 'front',
        },
        { templateKey: 'iron_boar', scaleMult: 1.15, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.15, position: 'back' },
        { templateKey: 'magma_hound', scaleMult: 1.14, position: 'back' },
      ],
    ],
    rewards: { coins: 1025, gems: 110, clanXp: 320 },
  },

  // === REALM 4: دشت تاریک و نفرین (Stages 16-20, Boss at 20) ===
  {
    id: 'stage-16',
    order: 16,
    nameFa: 'دشت ارواح',
    regionFa: 'دشت تاریک',
    descriptionFa: 'ظهور شبح ابسیدین و حملات برق‌آسای سایه.',
    recommendedPower: 5750,
    waves: [
      [
        { templateKey: 'basalt_golem', scaleMult: 1.16, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.16, position: 'back' },
        { templateKey: 'eclipse_panther', scaleMult: 1.15, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.14, position: 'back' },
      ],
      [
        { templateKey: 'emerald_treant', scaleMult: 1.17, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.17, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.17, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.16, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.15, position: 'back' },
      ],
    ],
    rewards: { coins: 1025, gems: 110, clanXp: 320 },
  },
  {
    id: 'stage-17',
    order: 17,
    nameFa: 'طوفان والکیری',
    regionFa: 'دشت تاریک',
    descriptionFa: 'افزایش شتاب دشمنان با والکیری رعد و گرگ آذرخش.',
    recommendedPower: 6250,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.18, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.18, position: 'front' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.18, position: 'back' },
        { templateKey: 'volt_fenrir', scaleMult: 1.18, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.2, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.2, position: 'front' },
        { templateKey: 'storm_valkyrie', chimeraFormId: 'valkyrie_plus_wraith', scaleMult: 1.18, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.2, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.18, position: 'back' },
      ],
    ],
    rewards: { coins: 1025, gems: 115, clanXp: 330 },
  },
  {
    id: 'stage-18',
    order: 18,
    nameFa: 'تالار نفرین باستانی',
    regionFa: 'دشت تاریک',
    descriptionFa: 'ترکیب نفرین لیچ طاعون و ققنوس یخ.',
    recommendedPower: 6800,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.2, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.2, position: 'front' },
        { templateKey: 'plague_lich', scaleMult: 1.2, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.2, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.22, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.22, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.2, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.22, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.2, position: 'back' },
      ],
    ],
    rewards: { coins: 1125, gems: 120, clanXp: 350 },
  },
  {
    id: 'stage-19',
    order: 19,
    nameFa: 'قلعه صاعقه و سایه',
    regionFa: 'دشت تاریک',
    descriptionFa: 'حمله هوایی شیردال آذرخش و سپاه تاریکی.',
    recommendedPower: 7400,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.23, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.23, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 1.22, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.22, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.21, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', chimeraFormId: 'cyclops_plus_boar', scaleMult: 1.23, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.25, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 1.25, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.24, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.24, position: 'back' },
      ],
    ],
    rewards: { coins: 1225, gems: 135, clanXp: 380 },
  },
  {
    id: 'stage-20',
    order: 20,
    nameFa: 'محراب دروگر ارواح',
    regionFa: 'دشت تاریک',
    descriptionFa: 'باس چهارم: «نکرومنسر استخوان‌سوار» با داس نفرین بنفش و جمجمه تاج‌دار!',
    recommendedPower: 8200,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.26, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.26, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.26, position: 'back' },
        { templateKey: 'shadow_bat', scaleMult: 1.25, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.25, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.28, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.28, position: 'front' },
        {
          templateKey: 'boss_dread_reaper',
          isBoss: true,
          scaleMult: 1.48,
          position: 'back',
        },
        { templateKey: 'obsidian_wraith', scaleMult: 1.26, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.26, position: 'back' },
      ],
    ],
    rewards: { coins: 1675, gems: 180, clanXp: 525 },
  },

  // === REALM 5: تنگه یخبندان اقیانوس (Stages 21-25, Boss at 25) ===
  {
    id: 'stage-21',
    order: 21,
    nameFa: 'پله‌های برفی و بلور',
    regionFa: 'تنگه یخبندان',
    descriptionFa: 'صعود به قله‌های یخ‌زده برابر ارتش ۶ نفره بلورین.',
    recommendedPower: 9000,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.3, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.3, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.3, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.3, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.28, position: 'back' },
      ],
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.32, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.32, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.32, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.32, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.32, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.3, position: 'back' },
      ],
    ],
    rewards: { coins: 1700, gems: 180, clanXp: 525 },
  },
  {
    id: 'stage-22',
    order: 22,
    nameFa: 'کولاک ققنوس یخ',
    regionFa: 'تنگه یخبندان',
    descriptionFa: 'حملات گروهی ققنوس یخ همراه با کندسازی شدید.',
    recommendedPower: 9800,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.34, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.34, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.34, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.34, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.34, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.36, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.36, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.36, position: 'front' },
        { templateKey: 'frost_phoenix', chimeraFormId: 'phoenix_plus_tortoise', scaleMult: 1.34, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.35, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.35, position: 'back' },
      ],
    ],
    rewards: { coins: 1725, gems: 180, clanXp: 525 },
  },
  {
    id: 'stage-23',
    order: 23,
    nameFa: 'میدان یخ‌بندان ژرفا',
    regionFa: 'تنگه یخبندان',
    descriptionFa: 'ترکیب سپر سنگی، شفای مرجانی و موج‌های یخ و صاعقه.',
    recommendedPower: 10700,
    waves: [
      [
        { templateKey: 'emerald_treant', scaleMult: 1.38, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.38, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.38, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 1.38, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.38, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.36, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.4, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.4, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.4, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.4, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.4, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.38, position: 'back' },
      ],
    ],
    rewards: { coins: 1750, gems: 190, clanXp: 550 },
  },
  {
    id: 'stage-24',
    order: 24,
    nameFa: 'دروازه سه‌شاخ یخی',
    regionFa: 'تنگه یخبندان',
    descriptionFa: 'نگهبانان بلورین پیش از مقر باس پنجم.',
    recommendedPower: 11600,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.4, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.42, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.42, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 1.42, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.42, position: 'back' },
        { templateKey: 'abyss_kraken', chimeraFormId: 'kraken_plus_phoenix', scaleMult: 1.4, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.44, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.44, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.44, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.44, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.44, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.43, position: 'back' },
      ],
    ],
    rewards: { coins: 1875, gems: 200, clanXp: 575 },
  },
  {
    id: 'stage-25',
    order: 25,
    nameFa: 'کاخ یمیر یخ‌زره',
    regionFa: 'تنگه یخبندان',
    descriptionFa: 'باس پنجم: «یمیر یخ‌زره شمالی» با زره بلورین یخ و تبر افسانه‌ای!',
    recommendedPower: 12800,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.45, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.45, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.45, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 1.45, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.45, position: 'back' },
      ],
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.48, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.48, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.46, position: 'front' },
        {
          templateKey: 'boss_glacier_ymir',
          isBoss: true,
          scaleMult: 1.62,
          position: 'front',
        },
        { templateKey: 'frost_phoenix', scaleMult: 1.46, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.46, position: 'back' },
      ],
    ],
    rewards: { coins: 2350, gems: 260, clanXp: 750 },
  },

  // === REALM 6: معبد سایه کسوف (Stages 26-30, Boss at 30) ===
  {
    id: 'stage-26',
    order: 26,
    nameFa: 'پاسگاه کسوف',
    regionFa: 'معبد سایه',
    descriptionFa: 'شبیخون قاتلان سایه، پلنگ کسوف و شبح ابسیدین.',
    recommendedPower: 13800,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.48, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.48, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 1.48, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.48, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.48, position: 'back' },
        { templateKey: 'shadow_bat', scaleMult: 1.48, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.5, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 1.5, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 1.5, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.5, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.5, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.48, position: 'back' },
      ],
    ],
    rewards: { coins: 2350, gems: 260, clanXp: 750 },
  },
  {
    id: 'stage-27',
    order: 27,
    nameFa: 'تاریک‌دره ابسیدین',
    regionFa: 'معبد سایه',
    descriptionFa: 'نبرد سرعتی در معبد تاریکی با گرگ صاعقه و شبح.',
    recommendedPower: 14900,
    waves: [
      [
        { templateKey: 'iron_boar', scaleMult: 1.52, position: 'front' },
        { templateKey: 'volt_fenrir', scaleMult: 1.52, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 1.52, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.52, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.52, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.5, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.54, position: 'front' },
        { templateKey: 'volt_fenrir', chimeraFormId: 'fenrir_plus_wraith', scaleMult: 1.52, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.54, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.54, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.54, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.54, position: 'back' },
      ],
    ],
    rewards: { coins: 2350, gems: 260, clanXp: 750 },
  },
  {
    id: 'stage-28',
    order: 28,
    nameFa: 'تختگاه نفرین سایه',
    regionFa: 'معبد سایه',
    descriptionFa: 'سقوط جادوهای زهر و سایه بر سر خط مقدم کلن.',
    recommendedPower: 16100,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.55, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.56, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.56, position: 'front' },
        { templateKey: 'plague_lich', scaleMult: 1.56, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.56, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 1.56, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.58, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.58, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 1.58, position: 'front' },
        { templateKey: 'plague_lich', scaleMult: 1.58, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.58, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.58, position: 'back' },
      ],
    ],
    rewards: { coins: 2550, gems: 280, clanXp: 800 },
  },
  {
    id: 'stage-29',
    order: 29,
    nameFa: 'نگهبانان ماه کسوف',
    regionFa: 'معبد سایه',
    descriptionFa: 'آخرین مانع پیش از ظهور شکارچی بال‌دار شب.',
    recommendedPower: 17400,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.6, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 1.6, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 1.6, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.6, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.6, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.6, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.62, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.62, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.62, position: 'front' },
        { templateKey: 'obsidian_wraith', chimeraFormId: 'wraith_plus_lich', scaleMult: 1.6, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.62, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.62, position: 'back' },
      ],
    ],
    rewards: { coins: 2750, gems: 300, clanXp: 850 },
  },
  {
    id: 'stage-30',
    order: 30,
    nameFa: 'محفل سراف تاریکی',
    regionFa: 'معبد سایه',
    descriptionFa: 'باس ششم: «سراف تاریکی سایه‌بال» با چهار بال پرقدرت و هاله کسوف بنفش!',
    recommendedPower: 18900,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.63, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.64, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.64, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.64, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.64, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.64, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_shadow_seraph',
          isBoss: true,
          scaleMult: 1.8,
          position: 'front',
        },
        { templateKey: 'crimson_cyclops', scaleMult: 1.66, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.66, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.66, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.66, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.66, position: 'back' },
      ],
    ],
    rewards: { coins: 3700, gems: 400, clanXp: 1150 },
  },

  // === REALM 7: دژ خورشید و رعد (Stages 31-35, Boss at 35) ===
  {
    id: 'stage-31',
    order: 31,
    nameFa: 'پل آسمانی خورشید',
    regionFa: 'دژ خورشید',
    descriptionFa: 'ورود به قلمرو طلایی با لژیون لئون و والکیری رعد.',
    recommendedPower: 20200,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.68, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.68, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.68, position: 'front' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.68, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.68, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.68, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.7, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.7, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.7, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 1.7, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.7, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.7, position: 'back' },
      ],
    ],
    rewards: { coins: 3750, gems: 400, clanXp: 1150 },
  },
  {
    id: 'stage-32',
    order: 32,
    nameFa: 'تالار تندباد طلایی',
    regionFa: 'دژ خورشید',
    descriptionFa: 'ضربات سریع ۶ به ۶ بین اسطوره‌های آتش، یخ و آذرخش.',
    recommendedPower: 21500,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.72, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 1.72, position: 'front' },
        { templateKey: 'volt_fenrir', scaleMult: 1.72, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 1.72, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.72, position: 'back' },
        { templateKey: 'coral_hydra', chimeraFormId: 'hydra_plus_wraith', scaleMult: 1.7, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.74, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.74, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.74, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 1.74, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.74, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.74, position: 'back' },
      ],
    ],
    rewards: { coins: 3800, gems: 400, clanXp: 1150 },
  },
  {
    id: 'stage-33',
    order: 33,
    nameFa: 'گارد زرین امپراتور',
    regionFa: 'دژ خورشید',
    descriptionFa: 'مقاومت فولادی لاک‌پشت و گراز با حملات کوبنده خورشیدی.',
    recommendedPower: 22900,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 1.76, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 1.76, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.76, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.76, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.76, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.76, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.78, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.78, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.78, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 1.78, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.78, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.78, position: 'back' },
      ],
    ],
    rewards: { coins: 3850, gems: 400, clanXp: 1150 },
  },
  {
    id: 'stage-34',
    order: 34,
    nameFa: 'حصار نور و آتش',
    regionFa: 'دژ خورشید',
    descriptionFa: 'پیش‌درآمد باس هفتم برابر قدرتمندترین لژیون خورشید.',
    recommendedPower: 24300,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.8, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.8, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.8, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.8, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.8, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.8, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', chimeraFormId: 'lion_plus_griffin', scaleMult: 1.8, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.82, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.82, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 1.82, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.82, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.82, position: 'back' },
      ],
    ],
    rewards: { coins: 3900, gems: 410, clanXp: 1175 },
  },
  {
    id: 'stage-35',
    order: 35,
    nameFa: 'تاج خورشید زرین',
    regionFa: 'دژ خورشید',
    descriptionFa: 'باس هفتم: «امپراتور اژدهای خورشید» با زره طلایی و نیزه شعله‌ور خورشید!',
    recommendedPower: 26000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.84, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.84, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.84, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.84, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.84, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.84, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_solar_wyrm',
          isBoss: true,
          scaleMult: 2.0,
          position: 'front',
        },
        { templateKey: 'crimson_cyclops', scaleMult: 1.86, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.86, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.86, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.86, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.86, position: 'back' },
      ],
    ],
    rewards: { coins: 4600, gems: 500, clanXp: 1450 },
  },

  // === REALM 8: عرش کهکشانی اختر (Stages 36-40, Final Apex Boss at 40) ===
  {
    id: 'stage-36',
    order: 36,
    nameFa: 'دروازه نخبگان آسمانی',
    regionFa: 'عرش کهکشانی',
    descriptionFa: 'ورود به ارگ معلق اسطوره‌ها در بالاترین نقطه قاره.',
    recommendedPower: 27800,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.88, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 1.88, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.88, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 1.88, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.88, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.88, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.9, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.9, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.9, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.9, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.9, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.9, position: 'back' },
      ],
    ],
    rewards: { coins: 4650, gems: 500, clanXp: 1450 },
  },
  {
    id: 'stage-37',
    order: 37,
    nameFa: 'شوالیه‌های ابدیت',
    regionFa: 'عرش کهکشانی',
    descriptionFa: 'مصاف با ترکیب قهرمانان اسطوره‌ای در حیاط تختگاه.',
    recommendedPower: 29600,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 1.92, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.92, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.92, position: 'front' },
        { templateKey: 'storm_valkyrie', scaleMult: 1.92, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.92, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 1.92, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.94, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 1.94, position: 'front' },
        { templateKey: 'eclipse_panther', chimeraFormId: 'panther_plus_wraith', scaleMult: 1.92, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.94, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 1.94, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.94, position: 'back' },
      ],
    ],
    rewards: { coins: 4700, gems: 500, clanXp: 1450 },
  },
  {
    id: 'stage-38',
    order: 38,
    nameFa: 'نگهبانان امپراتوری',
    regionFa: 'عرش کهکشانی',
    descriptionFa: 'حمایت هم‌زمان یخ، صاعقه، آتش و سایه از تختگاه نهایی.',
    recommendedPower: 31500,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 1.96, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 1.96, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 1.96, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 1.96, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 1.96, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 1.96, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 1.98, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 1.98, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 1.98, position: 'front' },
        { templateKey: 'obsidian_wraith', scaleMult: 1.98, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 1.98, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 1.98, position: 'back' },
      ],
    ],
    rewards: { coins: 4800, gems: 520, clanXp: 1500 },
  },
  {
    id: 'stage-39',
    order: 39,
    nameFa: 'آستانه تاج و تخت',
    regionFa: 'عرش کهکشانی',
    descriptionFa: 'آخرین سپاه سلطنتی پیش از رویارویی با سالار چهاربازوی کیهانی.',
    recommendedPower: 33600,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 2.0, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.0, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 2.0, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 2.0, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.0, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.0, position: 'back' },
      ],
      [
        { templateKey: 'boss_chimera', chimeraFormId: 'chimera_plus_lion', scaleMult: 1.82, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.02, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.02, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 2.02, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.02, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 2.02, position: 'back' },
      ],
    ],
    rewards: { coins: 5100, gems: 560, clanXp: 1600 },
  },
  {
    id: 'stage-40',
    order: 40,
    nameFa: 'تختگاه سالار چهاربازو',
    regionFa: 'عرش کهکشانی',
    descriptionFa: 'باس هشتم (باس نهایی مرحله ۴۰): «سالار چهاربازوی کیهانی» با بال‌های کهکشانی!',
    recommendedPower: 36500,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 2.05, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.05, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 2.05, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 2.05, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.05, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.05, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_astral_overlord',
          isBoss: true,
          scaleMult: 2.25,
          position: 'front',
        },
        { templateKey: 'solar_lion', scaleMult: 2.08, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.08, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 2.08, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.08, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.08, position: 'back' },
      ],
    ],
    rewards: { coins: 6850, gems: 750, clanXp: 2150 },
  },

  // === REALM 9: مغاک سحابی (Stages 41-45, Boss #9 at 45) ===
  {
    id: 'stage-41',
    order: 41,
    nameFa: 'شکاف جزر و مد ستاره‌ای',
    regionFa: 'مغاک سحابی',
    descriptionFa: 'ورود به مغاک کیهانی اقیانوس فراتر از عرش کهکشانی.',
    recommendedPower: 38500,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 2.12, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 2.12, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 2.12, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 2.12, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.12, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.12, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 2.14, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.14, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.14, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 2.14, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 2.14, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.14, position: 'back' },
      ],
    ],
    rewards: { coins: 6900, gems: 750, clanXp: 2150 },
  },
  {
    id: 'stage-42',
    order: 42,
    nameFa: 'صخره افعی‌های صاعقه',
    regionFa: 'مغاک سحابی',
    descriptionFa: 'کبرا طوفان‌زا فرماندهی حمله رعد و آبی این صخره‌ها را بر عهده دارد.',
    recommendedPower: 41000,
    waves: [
      [
        { templateKey: 'basalt_golem', scaleMult: 2.16, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 2.16, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 2.16, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.16, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 2.16, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.16, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.18, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 2.18, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.18, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.18, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.18, position: 'back' },
        { templateKey: 'coral_hydra', chimeraFormId: 'hydra_plus_phoenix', scaleMult: 2.16, position: 'back' },
      ],
    ],
    rewards: { coins: 6950, gems: 750, clanXp: 2150 },
  },
  {
    id: 'stage-43',
    order: 43,
    nameFa: 'برخورد گدازه و اقیانوس',
    regionFa: 'مغاک سحابی',
    descriptionFa: 'شوالیه ققنوس خاکستر با زره مذاب در خط مقدم این دژ دفاع می‌کند.',
    recommendedPower: 43800,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.2, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.2, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.2, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 2.2, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 2.2, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.2, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.22, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.22, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 2.22, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 2.22, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.22, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.22, position: 'back' },
      ],
    ],
    rewards: { coins: 7000, gems: 750, clanXp: 2150 },
  },
  {
    id: 'stage-44',
    order: 44,
    nameFa: 'آستانه مرجان اختران',
    regionFa: 'مغاک سحابی',
    descriptionFa: 'گارد سحابی پیش از تالار شهبانوی مرجانی سحابی.',
    recommendedPower: 46800,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.25, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.25, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 2.25, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.25, position: 'back' },
        { templateKey: 'abyss_kraken', chimeraFormId: 'kraken_plus_griffin', scaleMult: 2.22, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.25, position: 'back' },
      ],
      [
        { templateKey: 'boss_leviathan', scaleMult: 1.95, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 2.28, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.28, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.28, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.28, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.28, position: 'back' },
      ],
    ],
    rewards: { coins: 7050, gems: 750, clanXp: 2200 },
  },
  {
    id: 'stage-45',
    order: 45,
    nameFa: 'کاخ شهبانوی مرجانی',
    regionFa: 'مغاک سحابی',
    descriptionFa: 'باس نهم (مرحله ۴۵): «شهبانوی مرجانی سحابی» با تاج مرجان و سه‌شاخ ستاره‌ای!',
    recommendedPower: 50500,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.28, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.28, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 2.28, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.28, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 2.28, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.28, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_celestial_kraken',
          isBoss: true,
          scaleMult: 2.52,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 2.3, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.3, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.3, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.3, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.3, position: 'back' },
      ],
    ],
    rewards: { coins: 8650, gems: 950, clanXp: 2700 },
  },

  // === REALM 10: اوج تاج ابدیت (Stages 46-50, Apex Final Boss #10 at 50) ===
  {
    id: 'stage-46',
    order: 46,
    nameFa: 'پل هاله‌های آسمانی',
    regionFa: 'تاج ابدیت',
    descriptionFa: 'گام نهادن به قلمرو دهم و واپسین قلعه تاج اسطوره‌ها.',
    recommendedPower: 53500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.32, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.32, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.32, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.32, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.32, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.32, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.35, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 2.35, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.35, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 2.35, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 2.35, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 2.35, position: 'back' },
      ],
    ],
    rewards: { coins: 8700, gems: 950, clanXp: 2700 },
  },
  {
    id: 'stage-47',
    order: 47,
    nameFa: 'سپاه دو تیغه نور و آتش',
    regionFa: 'تاج ابدیت',
    descriptionFa: 'اتحاد شوالیه ققنوس و لئون در نبرد ۶v6.',
    recommendedPower: 56800,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.38, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.38, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 2.38, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.38, position: 'back' },
        { templateKey: 'storm_valkyrie', chimeraFormId: 'valkyrie_plus_drake', scaleMult: 2.35, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 2.38, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.4, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.4, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 2.4, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 2.4, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.4, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 2.4, position: 'back' },
      ],
    ],
    rewards: { coins: 8750, gems: 950, clanXp: 2700 },
  },
  {
    id: 'stage-48',
    order: 48,
    nameFa: 'هم‌گرایی طوفان و اختر',
    regionFa: 'تاج ابدیت',
    descriptionFa: 'تمام عناصر در اوج قدرت برای شکستن خط دفاعی شما صف‌آرایی کرده‌اند.',
    recommendedPower: 60200,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.44, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.44, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.44, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.44, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.44, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.44, position: 'back' },
      ],
      [
        { templateKey: 'boss_solar_wyrm', scaleMult: 2.15, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 2.46, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.46, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 2.46, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 2.46, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 2.46, position: 'back' },
      ],
    ],
    rewards: { coins: 8850, gems: 975, clanXp: 2800 },
  },
  {
    id: 'stage-49',
    order: 49,
    nameFa: 'آزمون حاملان تاج',
    regionFa: 'تاج ابدیت',
    descriptionFa: 'نگهبانان سلطنتی سالار چهاربازوی کیهانی پیش از تخت ابدی.',
    recommendedPower: 64000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.5, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.5, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.5, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.5, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.5, position: 'back' },
        { templateKey: 'frost_phoenix', chimeraFormId: 'phoenix_plus_drake', scaleMult: 2.47, position: 'back' },
      ],
      [
        { templateKey: 'boss_astral_overlord', scaleMult: 2.25, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 2.52, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.52, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.52, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.52, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.52, position: 'back' },
      ],
    ],
    rewards: { coins: 9400, gems: 1025, clanXp: 2950 },
  },
  {
    id: 'stage-50',
    order: 50,
    nameFa: 'عرش نهایی پرایمارک ابدیت',
    regionFa: 'تاج ابدیت',
    descriptionFa: 'باس نهایی مرحله ۵۰ (باس دهم): «پرایمارک تاج ابدیت» با هاله اختر و دو شمشیر کیهانی!',
    recommendedPower: 69000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.55, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.55, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 2.55, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.55, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.55, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.55, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_eternal_primarch',
          isBoss: true,
          scaleMult: 2.82,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 2.58, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.58, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.58, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 2.58, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.58, position: 'back' },
      ],
    ],
    rewards: { coins: 12600, gems: 1375, clanXp: 3950 },
  },

  // === REALM 11: برزخ سنگ و بلور (Stages 51-55, Boss #11 at 55) ===
  {
    id: 'stage-51',
    order: 51,
    nameFa: 'دروازه صخره‌های بلورین',
    regionFa: 'برزخ سنگ و بلور',
    descriptionFa: 'آغاز سفر به چهار قلمرو فراتر از تاج اسطوره‌ها در میان غول‌های سنگی و بلوری.',
    recommendedPower: 74500,
    waves: [
      [
        { templateKey: 'basalt_golem', scaleMult: 2.75, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 2.75, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 2.75, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.75, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.75, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.75, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.82, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.82, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 2.82, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 2.82, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 2.82, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 2.82, position: 'back' },
      ],
    ],
    rewards: { coins: 12700, gems: 1375, clanXp: 4000 },
  },
  {
    id: 'stage-52',
    order: 52,
    nameFa: 'معدن تاریک سنگ‌های رونیک',
    regionFa: 'برزخ سنگ و بلور',
    descriptionFa: 'سنگ‌های تیتانی با هاله‌های زمینی و صاعقه‌ای مسیر صعود را بسته‌اند.',
    recommendedPower: 79500,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 2.88, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 2.88, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 2.88, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 2.88, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 2.88, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 2.88, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 2.94, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 2.94, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 2.94, position: 'front' },
        { templateKey: 'ash_drake', chimeraFormId: 'drake_plus_lion', scaleMult: 2.9, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 2.94, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 2.94, position: 'back' },
      ],
    ],
    rewards: { coins: 12800, gems: 1375, clanXp: 4050 },
  },
  {
    id: 'stage-53',
    order: 53,
    nameFa: 'تنگه پتک‌های آتشفشانی',
    regionFa: 'برزخ سنگ و بلور',
    descriptionFa: 'تیتان‌ها و غول‌های ابسیدین با دفاع سنگین و حملات سهمگین صف‌آرایی کرده‌اند.',
    recommendedPower: 84500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.0, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 3.0, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 3.0, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.0, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 3.0, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 3.0, position: 'back' },
      ],
      [
        { templateKey: 'boss_titan_slag', scaleMult: 2.65, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.05, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.05, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 3.05, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 3.05, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 3.05, position: 'back' },
      ],
    ],
    rewards: { coins: 12900, gems: 1375, clanXp: 4100 },
  },
  {
    id: 'stage-54',
    order: 54,
    nameFa: 'دیواره ابسیدین بی‌نهایت',
    regionFa: 'برزخ سنگ و بلور',
    descriptionFa: 'آخرین سپاه سنگی پیش از ورود به محراب کلوسوس رونیک ابسیدین.',
    recommendedPower: 90000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.12, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 3.12, position: 'front' },
        { templateKey: 'basalt_golem', chimeraFormId: 'golem_plus_cyclops', scaleMult: 3.08, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.12, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 3.12, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.12, position: 'back' },
      ],
      [
        { templateKey: 'solar_lion', scaleMult: 3.16, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 3.16, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.16, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 3.16, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.16, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 3.16, position: 'back' },
      ],
    ],
    rewards: { coins: 13000, gems: 1425, clanXp: 4150 },
  },
  {
    id: 'stage-55',
    order: 55,
    nameFa: 'محراب کلوسوس ابسیدین',
    regionFa: 'برزخ سنگ و بلور',
    descriptionFa: 'باس یازدهم (مرحله ۵۵): «کلوسوس رونیک ابسیدین» با پتک گدازه‌ای و نقش‌های فیروزه‌ای!',
    recommendedPower: 97000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.2, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.2, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 3.2, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.2, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.2, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 3.2, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_obsidian_colossus',
          isBoss: true,
          scaleMult: 3.2,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 3.24, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 3.24, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.24, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 3.24, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.24, position: 'back' },
      ],
    ],
    rewards: { coins: 16100, gems: 1750, clanXp: 5050 },
  },

  // === REALM 12: کوره اختران سوخته (Stages 56-60, Boss #12 at 60) ===
  {
    id: 'stage-56',
    order: 56,
    nameFa: 'رودخانه گدازه‌های اختر',
    regionFa: 'کوره اختران سوخته',
    descriptionFa: 'ورود به قلمرو دوازدهم؛ جایی که خاکستر ستارگان شعله‌ور می‌سوزد.',
    recommendedPower: 103000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.3, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.3, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.3, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 3.3, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 3.3, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.3, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.35, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 3.35, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 3.35, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 3.35, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.35, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 3.35, position: 'back' },
      ],
    ],
    rewards: { coins: 16200, gems: 1775, clanXp: 5100 },
  },
  {
    id: 'stage-57',
    order: 57,
    nameFa: 'دژ بال‌های ققنوس خاکستر',
    regionFa: 'کوره اختران سوخته',
    descriptionFa: 'نگهبانان آتشین و اژدهاهای خاکستر با حملات پیاپی صف بسته‌اند.',
    recommendedPower: 109500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.4, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.4, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 3.4, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 3.4, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 3.4, position: 'back' },
        { templateKey: 'coral_hydra', chimeraFormId: 'hydra_plus_griffin', scaleMult: 3.36, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.45, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 3.45, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.45, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.45, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.45, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 3.45, position: 'back' },
      ],
    ],
    rewards: { coins: 16300, gems: 1800, clanXp: 5150 },
  },
  {
    id: 'stage-58',
    order: 58,
    nameFa: 'میدان خورشیدگرفتگی',
    regionFa: 'کوره اختران سوخته',
    descriptionFa: 'در زیر سایه کسوف، امپراتوران گدازه و خورشید فرمان حمله می‌دهند.',
    recommendedPower: 116500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.52, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.52, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 3.52, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.52, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 3.52, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.52, position: 'back' },
      ],
      [
        { templateKey: 'boss_solar_wyrm', scaleMult: 2.95, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 3.56, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.56, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 3.56, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.56, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 3.56, position: 'back' },
      ],
    ],
    rewards: { coins: 16600, gems: 1825, clanXp: 5200 },
  },
  {
    id: 'stage-59',
    order: 59,
    nameFa: 'تالار تاج شعله‌ور',
    regionFa: 'کوره اختران سوخته',
    descriptionFa: 'آخرین خط دفاعی محافظان سلطنتی پیش از نبرد با ایزدبانوی کسوف و خاکستر.',
    recommendedPower: 124000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.62, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.62, position: 'front' },
        { templateKey: 'crimson_cyclops', chimeraFormId: 'cyclops_plus_drake', scaleMult: 3.58, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.62, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 3.62, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 3.62, position: 'back' },
      ],
      [
        { templateKey: 'boss_magmadon', scaleMult: 3.05, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 3.66, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 3.66, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.66, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.66, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.66, position: 'back' },
      ],
    ],
    rewards: { coins: 17600, gems: 1925, clanXp: 5550 },
  },
  {
    id: 'stage-60',
    order: 60,
    nameFa: 'عرش ایزدبانوی کسوف و خاکستر',
    regionFa: 'کوره اختران سوخته',
    descriptionFa: 'باس دوازدهم (مرحله ۶۰): «ایزدبانوی کسوف و خاکستر» با بال‌های شعله‌ور و شمشیر گدازه‌ای!',
    recommendedPower: 133000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.72, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.72, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 3.72, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.72, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 3.72, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.72, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_eclipse_empress',
          isBoss: true,
          scaleMult: 3.65,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 3.76, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.76, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.76, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 3.76, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.76, position: 'back' },
      ],
    ],
    rewards: { coins: 23500, gems: 2550, clanXp: 7350 },
  },

  // === REALM 13: تالار طوفان یخ‌زده (Stages 61-65, Boss #13 at 65) ===
  {
    id: 'stage-61',
    order: 61,
    nameFa: 'برج صاعقه‌های منجمد',
    regionFa: 'تالار طوفان یخ‌زده',
    descriptionFa: 'ورود به قلمرو سیزدهم؛ قلمرو رعد و بوران سهمگین بر فراز ابرها.',
    recommendedPower: 140500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.84, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 3.84, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 3.84, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.84, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.84, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 3.84, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.88, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.88, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 3.88, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 3.88, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 3.88, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 3.88, position: 'back' },
      ],
    ],
    rewards: { coins: 23700, gems: 2575, clanXp: 7400 },
  },
  {
    id: 'stage-62',
    order: 62,
    nameFa: 'گذرگاه بوران الکتریکی',
    regionFa: 'تالار طوفان یخ‌زده',
    descriptionFa: 'مارهای رعد و ققنوس‌های یخ‌زده در هماهنگی کامل حمله می‌کنند.',
    recommendedPower: 148500,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 3.94, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 3.94, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 3.94, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.94, position: 'back' },
        { templateKey: 'thunder_griffin', chimeraFormId: 'griffin_plus_phoenix', scaleMult: 3.9, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 3.94, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 3.98, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 3.98, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 3.98, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 3.98, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 3.98, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 3.98, position: 'back' },
      ],
    ],
    rewards: { coins: 23900, gems: 2600, clanXp: 7450 },
  },
  {
    id: 'stage-63',
    order: 63,
    nameFa: 'آشیانه ابرهای توفانی',
    regionFa: 'تالار طوفان یخ‌زده',
    descriptionFa: 'لشکر یخ و صاعقه با یورش سریع و کنترل جمعیت در این تالار می‌جنگد.',
    recommendedPower: 157000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.05, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.05, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 4.05, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.05, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 4.05, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.05, position: 'back' },
      ],
      [
        { templateKey: 'boss_glacier_ymir', scaleMult: 3.3, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 4.1, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.1, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 4.1, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 4.1, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 4.1, position: 'back' },
      ],
    ],
    rewards: { coins: 24100, gems: 2625, clanXp: 7500 },
  },
  {
    id: 'stage-64',
    order: 64,
    nameFa: 'دالان رعد بی‌امان',
    regionFa: 'تالار طوفان یخ‌زده',
    descriptionFa: 'گارد برگزیده آرکون طوفان پیش از نبرد با فرمانده رعد و برف.',
    recommendedPower: 166000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.16, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.16, position: 'front' },
        { templateKey: 'crystal_tortoise', chimeraFormId: 'tortoise_plus_griffin', scaleMult: 4.12, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.16, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.16, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.16, position: 'back' },
      ],
      [
        { templateKey: 'boss_celestial_kraken', scaleMult: 3.35, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 4.2, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.2, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.2, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 4.2, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 4.2, position: 'back' },
      ],
    ],
    rewards: { coins: 24300, gems: 2650, clanXp: 7550 },
  },
  {
    id: 'stage-65',
    order: 65,
    nameFa: 'قله آرکون طوفان و برف',
    regionFa: 'تالار طوفان یخ‌زده',
    descriptionFa: 'باس سیزدهم (مرحله ۶۵): «آرکون طوفان و برف» با تبرزین صاعقه و طوفان یخی!',
    recommendedPower: 176500,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.26, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.26, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 4.26, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.26, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.26, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.26, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_tempest_archon',
          isBoss: true,
          scaleMult: 4.18,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 4.3, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.3, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.3, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.3, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 4.3, position: 'back' },
      ],
    ],
    rewards: { coins: 28500, gems: 3100, clanXp: 8950 },
  },

  // === REALM 14: تخت نهایی آفرینش (Stages 66-70, Apex Final Boss #14 at 70) ===
  {
    id: 'stage-66',
    order: 66,
    nameFa: 'پل کهکشان آفرینش',
    regionFa: 'تخت نهایی آفرینش',
    descriptionFa: 'ورود به چهاردهمین و نهایی‌ترین قلمرو جهان؛ فراتر از افق اسطوره‌ها.',
    recommendedPower: 185000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.36, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.36, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.36, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.36, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.36, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 4.36, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.42, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 4.42, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 4.42, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 4.42, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.42, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 4.42, position: 'back' },
      ],
    ],
    rewards: { coins: 28700, gems: 3125, clanXp: 9000 },
  },
  {
    id: 'stage-67',
    order: 67,
    nameFa: 'دژ ستارگان جاودان',
    regionFa: 'تخت نهایی آفرینش',
    descriptionFa: 'نخبه‌ترین قهرمانان اسطوره‌ای در دفاع از تخت نهایی آفرینش ایستاده‌اند.',
    recommendedPower: 194500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.48, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.48, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 4.48, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.48, position: 'back' },
        { templateKey: 'storm_valkyrie', chimeraFormId: 'valkyrie_plus_phoenix', scaleMult: 4.44, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 4.48, position: 'back' },
      ],
      [
        { templateKey: 'boss_shadow_seraph', scaleMult: 3.65, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 4.52, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.52, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 4.52, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.52, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 4.52, position: 'back' },
      ],
    ],
    rewards: { coins: 28900, gems: 3150, clanXp: 9050 },
  },
  {
    id: 'stage-68',
    order: 68,
    nameFa: 'میدان هم‌جوشی اختران',
    regionFa: 'تخت نهایی آفرینش',
    descriptionFa: 'در آستانه تخت آفرینش، باس‌های کهکشانی همراه سپاه کامل می‌جنگند.',
    recommendedPower: 204000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.58, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.58, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.58, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.58, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.58, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 4.58, position: 'back' },
      ],
      [
        { templateKey: 'boss_astral_overlord', scaleMult: 3.75, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 4.62, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 4.62, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.62, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.62, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 4.62, position: 'back' },
      ],
    ],
    rewards: { coins: 29100, gems: 3175, clanXp: 9100 },
  },
  {
    id: 'stage-69',
    order: 69,
    nameFa: 'پیشگاه پرایمارک و دریاسالار',
    regionFa: 'تخت نهایی آفرینش',
    descriptionFa: 'واپسین مانع پیش از قله ۷۰؛ حتی پرایمارک تاج ابدیت پیش روی دریاسالار لنگر یخی نگهبان است!',
    recommendedPower: 215000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.68, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.68, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.68, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.68, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.68, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.68, position: 'back' },
      ],
      [
        { templateKey: 'boss_eternal_primarch', scaleMult: 3.9, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 4.72, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.72, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.72, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 4.72, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 4.72, position: 'back' },
      ],
    ],
    rewards: { coins: 29800, gems: 3250, clanXp: 9350 },
  },
  {
    id: 'stage-70',
    order: 70,
    nameFa: 'تخت دریاسالار لنگر یخی',
    regionFa: 'تخت نهایی آفرینش',
    descriptionFa: 'باس چهاردهم (مرحله ۷۰): «دریاسالار لنگر یخی» با زره مرجانی و لنگر بلورین اعماق!',
    recommendedPower: 230000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.78, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.78, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.78, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.78, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.78, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.78, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_void_leviathan',
          isBoss: true,
          scaleMult: 4.8,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 4.82, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.82, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.82, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.82, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 4.82, position: 'back' },
      ],
    ],
    rewards: { coins: 39500, gems: 4325, clanXp: 12400 },
  },

  // === REALM 15: ساعت‌خانه کیهان (Stages 71-75, Boss #15 at 75) ===
  {
    id: 'stage-71',
    order: 71,
    nameFa: 'دروازه ساعت‌خانه کیهان',
    regionFa: 'ساعت‌خانه کیهان',
    descriptionFa: 'گام نهادن به قلمرو پانزدهم؛ تالار چرخ‌دنده‌های زرین زمان و آذرخش اختران.',
    recommendedPower: 244000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.9, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 4.9, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 4.9, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.9, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 4.9, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 4.9, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 4.95, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 4.95, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 4.95, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 4.95, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 4.95, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 4.95, position: 'back' },
      ],
    ],
    rewards: { coins: 39750, gems: 4350, clanXp: 12500 },
  },
  {
    id: 'stage-72',
    order: 72,
    nameFa: 'گذرگاه اسطرلاب زرین',
    regionFa: 'ساعت‌خانه کیهان',
    descriptionFa: 'سربازان آینه‌زره و مارهای رعد مسیر چرخ‌دنده‌های زمان را می‌پایند.',
    recommendedPower: 253000,
    waves: [
      [
        { templateKey: 'solar_lion', scaleMult: 5.0, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 5.0, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 5.0, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.0, position: 'back' },
        { templateKey: 'abyss_kraken', chimeraFormId: 'kraken_plus_wraith', scaleMult: 4.95, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.0, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.05, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.05, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.05, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.05, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.05, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 5.05, position: 'back' },
      ],
    ],
    rewards: { coins: 40000, gems: 4375, clanXp: 12600 },
  },
  {
    id: 'stage-73',
    order: 73,
    nameFa: 'میدان صاعقه و تقدیر',
    regionFa: 'ساعت‌خانه کیهان',
    descriptionFa: 'آرکون طوفان و برف با همراهی نگهبانان زمان سد راه صعود شماست.',
    recommendedPower: 262000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.1, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.1, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.1, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.1, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.1, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.1, position: 'back' },
      ],
      [
        { templateKey: 'boss_tempest_archon', scaleMult: 4.55, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 5.12, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 5.12, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.12, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.12, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 5.12, position: 'back' },
      ],
    ],
    rewards: { coins: 40250, gems: 4400, clanXp: 12700 },
  },
  {
    id: 'stage-74',
    order: 74,
    nameFa: 'آستانه تالار زمان',
    regionFa: 'ساعت‌خانه کیهان',
    descriptionFa: 'نگهبانان نخبه‌ پیش از ورود به عرش نگهبان زمان آینه‌زره صف بسته‌اند.',
    recommendedPower: 271000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.16, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.16, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.16, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.16, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 5.16, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.16, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.2, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.2, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 5.2, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.2, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.2, position: 'back' },
        { templateKey: 'coral_hydra', chimeraFormId: 'hydra_plus_kraken', scaleMult: 5.14, position: 'back' },
      ],
    ],
    rewards: { coins: 40500, gems: 4425, clanXp: 12800 },
  },
  {
    id: 'stage-75',
    order: 75,
    nameFa: 'تالار نگهبان زمان آینه‌زره',
    regionFa: 'ساعت‌خانه کیهان',
    descriptionFa: 'باس پانزدهم (مرحله ۷۵): «نگهبان زمان آینه‌زره» با اسطرلاب کیهانی و تبرزین صاعقه!',
    recommendedPower: 280000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.22, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.22, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.22, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.22, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.22, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.22, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_chrono_warden',
          isBoss: true,
          scaleMult: 5.15,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 5.25, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.25, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.25, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.25, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 5.25, position: 'back' },
      ],
    ],
    rewards: { coins: 44250, gems: 4825, clanXp: 13900 },
  },

  // === REALM 16: بیشه زهر و زمرد (Stages 76-80, Boss #16 at 80) ===
  {
    id: 'stage-76',
    order: 76,
    nameFa: 'جنگل خارهای زمردین',
    regionFa: 'بیشه زهر و زمرد',
    descriptionFa: 'ورود به قلمرو شانزدهم؛ بیشه باستانی درختان زمرد و بخارهای زهرآلود.',
    recommendedPower: 290000,
    waves: [
      [
        { templateKey: 'emerald_treant', scaleMult: 5.3, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.3, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 5.3, position: 'front' },
        { templateKey: 'venom_scorpion', scaleMult: 5.3, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 5.3, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.3, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.35, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.35, position: 'front' },
        { templateKey: 'basalt_golem', scaleMult: 5.35, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.35, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 5.35, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.35, position: 'back' },
      ],
    ],
    rewards: { coins: 44500, gems: 4875, clanXp: 14000 },
  },
  {
    id: 'stage-77',
    order: 77,
    nameFa: 'مرداب سنگ‌های مسموم',
    regionFa: 'بیشه زهر و زمرد',
    descriptionFa: 'موجودات زرهی سنگین با پشتیبانی جادوگران زهر و یخ حمله می‌کنند.',
    recommendedPower: 300000,
    waves: [
      [
        { templateKey: 'crimson_cyclops', scaleMult: 5.4, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 5.4, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.4, position: 'front' },
        { templateKey: 'venom_scorpion', chimeraFormId: 'scorpion_plus_griffin', scaleMult: 5.34, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 5.4, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 5.4, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.44, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.44, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 5.44, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 5.44, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.44, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 5.44, position: 'back' },
      ],
    ],
    rewards: { coins: 44750, gems: 4925, clanXp: 14100 },
  },
  {
    id: 'stage-78',
    order: 78,
    nameFa: 'سنگر کلوسوس جنگلی',
    regionFa: 'بیشه زهر و زمرد',
    descriptionFa: 'کلوسوس ابسیدین به همراه ارتش زمردین از دره محافظت می‌کند.',
    recommendedPower: 311000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.48, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.48, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 5.48, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.48, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.48, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 5.48, position: 'back' },
      ],
      [
        { templateKey: 'boss_obsidian_colossus', scaleMult: 4.8, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 5.52, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.52, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.52, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.52, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 5.52, position: 'back' },
      ],
    ],
    rewards: { coins: 45000, gems: 4975, clanXp: 14200 },
  },
  {
    id: 'stage-79',
    order: 79,
    nameFa: 'محوطه تبرهای کهن',
    regionFa: 'بیشه زهر و زمرد',
    descriptionFa: 'نگهبانان نیرومند بیشه پیش از نبرد سرنوشت‌ساز با بهیموث زمردین.',
    recommendedPower: 321500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.56, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.56, position: 'front' },
        { templateKey: 'emerald_treant', chimeraFormId: 'treant_plus_hydra', scaleMult: 5.5, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.56, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.56, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.56, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.6, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.6, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.6, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 5.6, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.6, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 5.6, position: 'back' },
      ],
    ],
    rewards: { coins: 45250, gems: 5025, clanXp: 14300 },
  },
  {
    id: 'stage-80',
    order: 80,
    nameFa: 'محراب بهیموث زمردین',
    regionFa: 'بیشه زهر و زمرد',
    descriptionFa: 'باس شانزدهم (مرحله ۸۰): «بهیموث زمردین زهرآگین» با تبر عظیم سنگ و زهر!',
    recommendedPower: 332000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.64, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 5.64, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.64, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.64, position: 'back' },
        { templateKey: 'venom_scorpion', scaleMult: 5.64, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.64, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_vermilion_behemoth',
          isBoss: true,
          scaleMult: 5.55,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 5.66, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.66, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.66, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.66, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.66, position: 'back' },
      ],
    ],
    rewards: { coins: 56250, gems: 6125, clanXp: 17600 },
  },

  // === REALM 17: کوره اژدهای سه‌سر (Stages 81-85, Boss #17 at 85) ===
  {
    id: 'stage-81',
    order: 81,
    nameFa: 'دهلیز نفس‌های گداخته',
    regionFa: 'کوره اژدهای سه‌سر',
    descriptionFa: 'ورود به قلمرو هفدهم؛ غارهای سوزان گدازه و اژدهایان خاکستری.',
    recommendedPower: 342500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.72, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.72, position: 'front' },
        { templateKey: 'magma_hound', scaleMult: 5.72, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 5.72, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 5.72, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.72, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.76, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.76, position: 'front' },
        { templateKey: 'iron_boar', scaleMult: 5.76, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 5.76, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.76, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 5.76, position: 'back' },
      ],
    ],
    rewards: { coins: 56750, gems: 6175, clanXp: 17700 },
  },
  {
    id: 'stage-82',
    order: 82,
    nameFa: 'دره اخگرهای سه‌گانه',
    regionFa: 'کوره اژدهای سه‌سر',
    descriptionFa: 'ترکیب ویرانگر شعله‌های اژدها و تیغه‌های آتشین والکیری‌ها.',
    recommendedPower: 353000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.8, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.8, position: 'front' },
        { templateKey: 'eclipse_panther', chimeraFormId: 'panther_plus_drake', scaleMult: 5.74, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 5.8, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 5.8, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 5.8, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.84, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 5.84, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.84, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.84, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.84, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.84, position: 'back' },
      ],
    ],
    rewards: { coins: 57250, gems: 6225, clanXp: 17800 },
  },
  {
    id: 'stage-83',
    order: 83,
    nameFa: 'میدان کسوف و گدازه',
    regionFa: 'کوره اژدهای سه‌سر',
    descriptionFa: 'ایزدبانوی کسوف و خاکستر سپاه آتشین خود را در عمق کوره فرماندهی می‌کند.',
    recommendedPower: 364000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.88, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.88, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.88, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 5.88, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 5.88, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 5.88, position: 'back' },
      ],
      [
        { templateKey: 'boss_eclipse_empress', scaleMult: 5.15, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 5.92, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 5.92, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 5.92, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.92, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 5.92, position: 'back' },
      ],
    ],
    rewards: { coins: 57750, gems: 6275, clanXp: 17900 },
  },
  {
    id: 'stage-84',
    order: 84,
    nameFa: 'دروازه شعله‌های دوزخی',
    regionFa: 'کوره اژدهای سه‌سر',
    descriptionFa: 'آخرین سپاه آتشین پیش از روبه‌روشدن با آفرینشگر تاج‌ستاره.',
    recommendedPower: 375000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 5.96, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 5.96, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 5.96, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 5.96, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 5.96, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 5.96, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.0, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.0, position: 'front' },
        { templateKey: 'solar_lion', chimeraFormId: 'lion_plus_phoenix', scaleMult: 5.94, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 6.0, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 6.0, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.0, position: 'back' },
      ],
    ],
    rewards: { coins: 58250, gems: 6325, clanXp: 18000 },
  },
  {
    id: 'stage-85',
    order: 85,
    nameFa: 'تخت آفرینشگر تاج‌ستاره',
    regionFa: 'کوره اژدهای سه‌سر',
    descriptionFa: 'باس هفدهم (مرحله ۸۵): «آفرینشگر تاج‌ستاره» با چهار بال کیهانی و دو شمشیر آفرینش!',
    recommendedPower: 386000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.04, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.04, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.04, position: 'front' },
        { templateKey: 'ash_drake', scaleMult: 6.04, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 6.04, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.04, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_genesis_chimera',
          isBoss: true,
          scaleMult: 5.98,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 6.06, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.06, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.06, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.06, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.06, position: 'back' },
      ],
    ],
    rewards: { coins: 60500, gems: 6575, clanXp: 18900 },
  },

  // === REALM 18: اقیانوس خلأ منجمد (Stages 86-90, Boss #18 at 90) ===
  {
    id: 'stage-86',
    order: 86,
    nameFa: 'سواحل بلورین خلأ',
    regionFa: 'اقیانوس خلأ منجمد',
    descriptionFa: 'ورود به قلمرو هجدهم؛ دریای کیهانی منجمد و سپاهیان ژرفای اعماق.',
    recommendedPower: 396500,
    waves: [
      [
        { templateKey: 'crystal_tortoise', scaleMult: 6.12, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 6.12, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.12, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 6.12, position: 'back' },
        { templateKey: 'coral_hydra', scaleMult: 6.12, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.12, position: 'back' },
      ],
      [
        { templateKey: 'crimson_cyclops', scaleMult: 6.16, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 6.16, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 6.16, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.16, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.16, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.16, position: 'back' },
      ],
    ],
    rewards: { coins: 61000, gems: 6625, clanXp: 19100 },
  },
  {
    id: 'stage-87',
    order: 87,
    nameFa: 'تنگه گرداب‌های ستاره‌ای',
    regionFa: 'اقیانوس خلأ منجمد',
    descriptionFa: 'یورش‌های آبی و صاعقه‌ای با کندسازی شدید میدان نبرد را فرا گرفته‌اند.',
    recommendedPower: 407000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.2, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.2, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.2, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 6.2, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 6.2, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.2, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.24, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.24, position: 'front' },
        { templateKey: 'iron_boar', chimeraFormId: 'boar_plus_griffin', scaleMult: 6.18, position: 'front' },
        { templateKey: 'coral_hydra', scaleMult: 6.24, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 6.24, position: 'back' },
        { templateKey: 'plague_lich', scaleMult: 6.24, position: 'back' },
      ],
    ],
    rewards: { coins: 61500, gems: 6675, clanXp: 19300 },
  },
  {
    id: 'stage-88',
    order: 88,
    nameFa: 'مغاک شهبانوی مرجانی',
    regionFa: 'اقیانوس خلأ منجمد',
    descriptionFa: 'شهبانوی مرجانی سحابی با موج‌های سونامی در پیشگاه هایدرای جهنم سه‌سر ایستاده است.',
    recommendedPower: 418000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.28, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.28, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.28, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 6.28, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.28, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 6.28, position: 'back' },
      ],
      [
        { templateKey: 'boss_celestial_kraken', scaleMult: 5.5, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 6.32, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.32, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 6.32, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 6.32, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.32, position: 'back' },
      ],
    ],
    rewards: { coins: 62000, gems: 6725, clanXp: 19500 },
  },
  {
    id: 'stage-89',
    order: 89,
    nameFa: 'عمق تاریک اقیانوس بیکران',
    regionFa: 'اقیانوس خلأ منجمد',
    descriptionFa: 'واپسین سنگر یخ و آتش پیش از ظهور هایدرای جهنم سه‌سر.',
    recommendedPower: 429000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.36, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.36, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.36, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.36, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.36, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 6.36, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.4, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 6.4, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.4, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 6.4, position: 'back' },
        { templateKey: 'coral_hydra', chimeraFormId: 'hydra_plus_wraith', scaleMult: 6.34, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.4, position: 'back' },
      ],
    ],
    rewards: { coins: 62500, gems: 6775, clanXp: 19700 },
  },
  {
    id: 'stage-90',
    order: 90,
    nameFa: 'تخت هایدرای جهنم سه‌سر',
    regionFa: 'اقیانوس خلأ منجمد',
    descriptionFa: 'باس هجدهم (مرحله ۹۰): «هایدرای جهنم سه‌سر» با بال‌های گدازه و گرداب آتشین!',
    recommendedPower: 440000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.44, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.44, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.44, position: 'front' },
        { templateKey: 'abyss_kraken', scaleMult: 6.44, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.44, position: 'back' },
        { templateKey: 'volt_serpent', scaleMult: 6.44, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_inferno_hydra',
          isBoss: true,
          scaleMult: 6.45,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 6.48, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.48, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.48, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.48, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.48, position: 'back' },
      ],
    ],
    rewards: { coins: 73500, gems: 8000, clanXp: 23000 },
  },

  // === REALM 19: سپهر فرمانروایان اختر (Stages 91-95, Boss #19 at 95) ===
  {
    id: 'stage-91',
    order: 91,
    nameFa: 'پل ستارگان تابان',
    regionFa: 'سپهر فرمانروایان اختر',
    descriptionFa: 'ورود به نوزدهمین قلمرو؛ جایی که تنها نخبه‌ترین لشکرهای اسطوره‌ای دوام می‌آورند.',
    recommendedPower: 450500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.54, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.54, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.54, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.54, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.54, position: 'back' },
        { templateKey: 'storm_valkyrie', scaleMult: 6.54, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.58, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.58, position: 'front' },
        { templateKey: 'eclipse_panther', scaleMult: 6.58, position: 'front' },
        { templateKey: 'frost_phoenix', scaleMult: 6.58, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 6.58, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.58, position: 'back' },
      ],
    ],
    rewards: { coins: 74000, gems: 8075, clanXp: 23200 },
  },
  {
    id: 'stage-92',
    order: 92,
    nameFa: 'تالار دوتیغه‌های نور و رعد',
    regionFa: 'سپهر فرمانروایان اختر',
    descriptionFa: 'سرعت حمله برق‌آسا و هم‌افزایی عنصر آذرخش و نور کیهانی.',
    recommendedPower: 461000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.62, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.62, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 6.62, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.62, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.62, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.62, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.66, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.66, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.66, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.66, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.66, position: 'back' },
        { templateKey: 'plague_lich', chimeraFormId: 'lich_plus_drake', scaleMult: 6.6, position: 'back' },
      ],
    ],
    rewards: { coins: 74500, gems: 8150, clanXp: 23400 },
  },
  {
    id: 'stage-93',
    order: 93,
    nameFa: 'پیشگاه نگهبان زمان و اختران',
    regionFa: 'سپهر فرمانروایان اختر',
    descriptionFa: 'بازگشت نگهبان زمان در کنار جنگجویان برگزیده سپهر اختران!',
    recommendedPower: 471500,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.7, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.7, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.7, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.7, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.7, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.7, position: 'back' },
      ],
      [
        { templateKey: 'boss_chrono_warden', scaleMult: 5.85, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 6.74, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.74, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.74, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 6.74, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.74, position: 'back' },
      ],
    ],
    rewards: { coins: 75000, gems: 8225, clanXp: 23600 },
  },
  {
    id: 'stage-94',
    order: 94,
    nameFa: 'آستانه تاج کهکشانی',
    regionFa: 'سپهر فرمانروایان اختر',
    descriptionFa: 'آخرین سپاه محافظ سپهر پیش از رویارویی با فرمانروای سپهر اختران.',
    recommendedPower: 482000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.78, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.78, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 6.78, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.78, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.78, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.78, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.84, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.84, position: 'front' },
        { templateKey: 'emerald_treant', scaleMult: 6.84, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.84, position: 'back' },
        { templateKey: 'ash_drake', chimeraFormId: 'drake_plus_wraith', scaleMult: 6.78, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.84, position: 'back' },
      ],
    ],
    rewards: { coins: 75500, gems: 8300, clanXp: 23800 },
  },
  {
    id: 'stage-95',
    order: 95,
    nameFa: 'عرش فرمانروای سپهر اختران',
    regionFa: 'سپهر فرمانروایان اختر',
    descriptionFa: 'باس نوزدهم (مرحله ۹۵): «فرمانروای سپهر اختران» با چهار بال کهکشانی و دوتیغه رعد!',
    recommendedPower: 492000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.88, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.88, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.88, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.88, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.88, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.88, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_star_sovereign',
          isBoss: true,
          scaleMult: 6.95,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 6.92, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.92, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.92, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 6.92, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.92, position: 'back' },
      ],
    ],
    rewards: { coins: 78500, gems: 8625, clanXp: 24800 },
  },

  // === REALM 20: معبد بی‌نهایت اُمگا (Stages 96-100, Final Apex Boss #20 at 100) ===
  {
    id: 'stage-96',
    order: 96,
    nameFa: 'ورودی معبد بی‌نهایت اُمگا',
    regionFa: 'معبد بی‌نهایت اُمگا',
    descriptionFa: 'آغاز بیستمین و واپسین قلمرو جهان؛ معبد کیهانی ارباب اُمگا.',
    recommendedPower: 503000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 6.98, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 6.98, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 6.98, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 6.98, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 6.98, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 6.98, position: 'back' },
      ],
      [
        { templateKey: 'pyro_valkyr', scaleMult: 7.04, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 7.04, position: 'front' },
        { templateKey: 'emerald_treant', chimeraFormId: 'treant_plus_wraith', scaleMult: 6.98, position: 'front' },
        { templateKey: 'thunder_griffin', scaleMult: 7.04, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 7.04, position: 'back' },
        { templateKey: 'ash_drake', scaleMult: 7.04, position: 'back' },
      ],
    ],
    rewards: { coins: 79250, gems: 8700, clanXp: 25000 },
  },
  {
    id: 'stage-97',
    order: 97,
    nameFa: 'تالار ستون‌های ازلی',
    regionFa: 'معبد بی‌نهایت اُمگا',
    descriptionFa: 'جنگجویان ابدی و هایدرای جهنم سه‌سر در تالار مرکزی سنگر گرفته‌اند.',
    recommendedPower: 514000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 7.1, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.1, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 7.1, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.1, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 7.1, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 7.1, position: 'back' },
      ],
      [
        { templateKey: 'boss_inferno_hydra', scaleMult: 6.25, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 7.14, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.14, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.14, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 7.14, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 7.14, position: 'back' },
      ],
    ],
    rewards: { coins: 80000, gems: 8775, clanXp: 25200 },
  },
  {
    id: 'stage-98',
    order: 98,
    nameFa: 'دروازه نبرد آفرینشگر تاج‌ستاره',
    regionFa: 'معبد بی‌نهایت اُمگا',
    descriptionFa: 'آفرینشگر تاج‌ستاره همراه با سپاه کامل در مسیر قله ۱۰۰ ایستاده است!',
    recommendedPower: 526000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 7.2, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.2, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 7.2, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.2, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 7.2, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 7.2, position: 'back' },
      ],
      [
        { templateKey: 'boss_genesis_chimera', scaleMult: 6.45, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 7.25, position: 'front' },
        { templateKey: 'crystal_tortoise', scaleMult: 7.25, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.25, position: 'back' },
        { templateKey: 'abyss_kraken', scaleMult: 7.25, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 7.25, position: 'back' },
      ],
    ],
    rewards: { coins: 80750, gems: 8850, clanXp: 25400 },
  },
  {
    id: 'stage-99',
    order: 99,
    nameFa: 'آستانه واپسین بی‌نهایت',
    regionFa: 'معبد بی‌نهایت اُمگا',
    descriptionFa: 'آخرین مانع پیش از قله ۱۰۰؛ فرمانروای سپهر اختران در کنار نخبه‌ترین لشکر.',
    recommendedPower: 538000,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 7.3, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.3, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 7.3, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.3, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 7.3, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 7.3, position: 'back' },
      ],
      [
        { templateKey: 'boss_star_sovereign', scaleMult: 6.7, position: 'front' },
        { templateKey: 'pyro_valkyr', scaleMult: 7.36, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.36, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.36, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 7.36, position: 'back' },
        { templateKey: 'obsidian_wraith', chimeraFormId: 'wraith_plus_lion', scaleMult: 7.3, position: 'back' },
      ],
    ],
    rewards: { coins: 81500, gems: 8925, clanXp: 25600 },
  },
  {
    id: 'stage-100',
    order: 100,
    nameFa: 'تخت ارباب اُمگا: تاج بی‌نهایت',
    regionFa: 'معبد بی‌نهایت اُمگا',
    descriptionFa: 'باس نهایی مرحله ۱۰۰ (باس بیستم): «ارباب اُمگا: تاج بی‌نهایت» با شش بال کهکشانی و تبرزین آفرینش!',
    recommendedPower: 550000,
    isBossStage: true,
    waves: [
      [
        { templateKey: 'pyro_valkyr', scaleMult: 7.42, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.42, position: 'front' },
        { templateKey: 'crimson_cyclops', scaleMult: 7.42, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.42, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 7.42, position: 'back' },
        { templateKey: 'frost_phoenix', scaleMult: 7.42, position: 'back' },
      ],
      [
        {
          templateKey: 'boss_omega_chimera',
          isBoss: true,
          scaleMult: 7.55,
          position: 'front',
        },
        { templateKey: 'pyro_valkyr', scaleMult: 7.48, position: 'front' },
        { templateKey: 'solar_lion', scaleMult: 7.48, position: 'front' },
        { templateKey: 'volt_serpent', scaleMult: 7.48, position: 'back' },
        { templateKey: 'thunder_griffin', scaleMult: 7.48, position: 'back' },
        { templateKey: 'obsidian_wraith', scaleMult: 7.48, position: 'back' },
      ],
    ],
    rewards: { coins: 91000, gems: 9925, clanXp: 28500 },
  },
];

export function getEffectiveStageRewards(
  stage: CampaignStage,
  isReplay: boolean,
  clanLevel = 1
): { coins: number; gems: number; clanXp: number } {
  const coinBonusMult = 1 + getClanBonuses(clanLevel).coinLootPct / 100;
  if (!isReplay) {
    return {
      coins: Math.round(stage.rewards.coins * coinBonusMult),
      gems: stage.rewards.gems,
      clanXp: stage.rewards.clanXp,
    };
  }
  return {
    coins: Math.max(1, Math.round((stage.rewards.coins / 3) * coinBonusMult)),
    gems: 0,
    clanXp: Math.max(1, Math.round(stage.rewards.clanXp / 5)),
  };
}

export const DEFAULT_STORE_PACKAGES: StorePackage[] = [
  {
    id: 'pkg-starter',
    titleFa: 'کیسه سکه و شتاب',
    descriptionFa: 'مناسب ارتقای ساده قهرمانان و باز کردن اسلات کلن.',
    priceToman: 19900,
    coinsGrant: 1200,
    gemsGrant: 40,
    clanXpGrant: 80,
    randomGenesCount: 5,
    badgeFa: 'اقتصادی',
    enabled: true,
  },
  {
    id: 'pkg-tier-2',
    titleFa: 'بسته شتاب و نشان‌ها',
    descriptionFa: 'شامل ۵,۲۰۰ سکه، ۱۰۰ الماس، ۱۴۰ تجربه کلن و ۱۰ نشان تصادفی قهرمانان.',
    priceToman: 37900,
    coinsGrant: 5200,
    gemsGrant: 100,
    clanXpGrant: 140,
    randomGenesCount: 10,
    badgeFa: 'پرفروش',
    enabled: true,
  },
  {
    id: 'pkg-tier-3',
    titleFa: 'بسته ویژه آزمایشگاه',
    descriptionFa: 'شامل ۴,۵۰۰ سکه، ۲۳۰ الماس، ۲۲۰ تجربه کلن و ۱۵ نشان تصادفی قهرمانان با تخفیف ویژه.',
    originalPriceToman: 55900,
    priceToman: 49900,
    coinsGrant: 4500,
    gemsGrant: 230,
    clanXpGrant: 220,
    randomGenesCount: 15,
    badgeFa: 'آف ویژه',
    enabled: true,
  },
  {
    id: 'pkg-tier-4',
    titleFa: 'صندوق نشان و الماس',
    descriptionFa: 'شامل ۵,۸۰۰ سکه، ۳۲۵ الماس، ۳۵۰ تجربه کلن و ۲۰ نشان تصادفی قهرمانان.',
    priceToman: 83900,
    coinsGrant: 5800,
    gemsGrant: 325,
    clanXpGrant: 350,
    randomGenesCount: 20,
    badgeFa: 'محبوب',
    enabled: true,
  },
  {
    id: 'pkg-tier-5',
    titleFa: 'منشور فرماندهی کلن',
    descriptionFa: 'جهش سریع تجربه کلن همراه با ۸,۲۰۰ سکه، ۴۶۵ الماس و ۲۵ نشان تصادفی.',
    priceToman: 121900,
    coinsGrant: 8200,
    gemsGrant: 465,
    clanXpGrant: 450,
    randomGenesCount: 25,
    badgeFa: 'توصیه شده',
    enabled: true,
  },
  {
    id: 'pkg-tier-6',
    titleFa: 'گنجینه نخبگان کیمرا',
    descriptionFa: 'شامل ۱۲,۰۰۰ سکه، ۶۰۰ الماس، ۶۰۰ تجربه کلن و ۳۲ نشان تصادفی برای ترکیب‌های پیشرفته.',
    priceToman: 158900,
    coinsGrant: 12000,
    gemsGrant: 600,
    clanXpGrant: 600,
    randomGenesCount: 32,
    badgeFa: 'حرفه‌ای',
    enabled: true,
  },
  {
    id: 'pkg-tier-7',
    titleFa: 'صندوق سلطنتی کیمرا',
    descriptionFa: 'منابع سنگین شامل ۱۶,۰۰۰ سکه، ۷۵۰ الماس، ۹۰۰ تجربه کلن و ۴۰ نشان تصادفی کمیاب تا اسطوره‌ای.',
    priceToman: 189900,
    coinsGrant: 16000,
    gemsGrant: 750,
    clanXpGrant: 900,
    randomGenesCount: 40,
    badgeFa: 'سلطنتی',
    enabled: true,
  },
  {
    id: 'pkg-legendary',
    titleFa: 'صندوق بزرگ کیمرا',
    descriptionFa: 'عظیم‌ترین گنجینه بازی شامل ۲۰,۰۰۰ سکه، ۱,۰۰۰ الماس، ۱,۲۰۰ تجربه کلن و ۵۰ نشان قهرمانان با تخفیف ویژه.',
    originalPriceToman: 219900,
    priceToman: 213900,
    coinsGrant: 20000,
    gemsGrant: 1000,
    clanXpGrant: 1200,
    randomGenesCount: 50,
    badgeFa: 'اسطوره‌ای · آف ویژه',
    enabled: true,
  },
];

export const LUCKY_CHESTS: LuckyChestDef[] = [
  {
    id: 'chest-bronze',
    titleFa: 'جعبه شانس برنزی',
    descriptionFa: 'دراپ 1 کارت شخصیت از سطح معمولی تا اسطوره‌ای (شانس بسیار نادر برای رده‌های بالا).',
    imageUrl: CHEST_ART_URLS.bronze,
    currency: 'coins',
    cost: 550,
    cardCount: 1,
    rates: {
      common: 72,
      rare: 24.5,
      epic: 3,
      legendary: 0.4,
      mythic: 0.1,
    },
  },
  {
    id: 'chest-gold',
    titleFa: 'جعبه شانس زرین',
    descriptionFa: 'دراپ 3 کارت شخصیت با حداقل 1 کارت کمیاب تضمینی و شانس دشوار برای حماسی تا اسطوره‌ای.',
    imageUrl: CHEST_ART_URLS.gold,
    currency: 'gems',
    cost: 160,
    cardCount: 3,
    guaranteedMinRarity: 'rare',
    rates: {
      common: 44,
      rare: 43,
      epic: 10.5,
      legendary: 2.1,
      mythic: 0.4,
    },
  },
  {
    id: 'chest-mythic',
    titleFa: 'جعبه شانس اسطوره‌ای',
    descriptionFa: 'دراپ 5 کارت نخبگان با تضمین حداقل 1 کارت حماسی و احتمال ویژه افسانه‌ای و اسطوره‌ای.',
    imageUrl: CHEST_ART_URLS.mythic,
    currency: 'gems',
    cost: 450,
    cardCount: 5,
    guaranteedMinRarity: 'epic',
    rates: {
      common: 0,
      rare: 62,
      epic: 30,
      legendary: 6.5,
      mythic: 1.5,
    },
  },
];

function rollRarityFromRates(
  rates: Record<RarityType, number>,
  minRarity?: RarityType
): RarityType {
  const minIdx = minRarity ? RARITY_ORDER.indexOf(minRarity) : 0;
  const entries = RARITY_ORDER.filter((_, idx) => idx >= minIdx).map((r) => ({
    rarity: r,
    weight: Math.max(0, rates[r] || 0),
  }));
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  if (total <= 0) return minRarity || 'common';
  let roll = Math.random() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.rarity;
  }
  return entries[entries.length - 1].rarity;
}

const SHARD_DROP_RARITY_WEIGHTS: Record<RarityType, number> = {
  common: 54,
  rare: 30,
  epic: 11,
  legendary: 4,
  mythic: 1,
};

export function pickWeightedTemplateByRarity(): CharacterTemplate {
  const rolledRarity = rollRarityFromRates(SHARD_DROP_RARITY_WEIGHTS);
  const pool = CHARACTERS_24.filter((c) => c.rarity === rolledRarity);
  const safePool = pool.length > 0 ? pool : CHARACTERS_24;
  return safePool[Math.floor(Math.random() * safePool.length)];
}

export function rollChestCharacterTemplates(
  chest: LuckyChestDef
): CharacterTemplate[] {
  const results: CharacterTemplate[] = [];
  for (let i = 0; i < chest.cardCount; i++) {
    // Last card honors guaranteedMinRarity if present
    const minRarity =
      i === chest.cardCount - 1 ? chest.guaranteedMinRarity : undefined;
    const rolledRarity = rollRarityFromRates(chest.rates, minRarity);
    const pool = CHARACTERS_24.filter((c) => c.rarity === rolledRarity);
    const safePool = pool.length > 0 ? pool : CHARACTERS_24;
    const picked = safePool[Math.floor(Math.random() * safePool.length)];
    results.push(picked);
  }
  return results;
}

