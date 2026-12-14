export type ElementType = 'pyro' | 'volt' | 'terra' | 'void' | 'hydro';

export type RoleType = 'vanguard' | 'striker' | 'tactician' | 'mystic';

export type RarityType = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface LuckyChestDropReward {
  templateKey: string;
  rarity: RarityType;
  isNewHero: boolean;
  genesGranted: number;
  levelBonus: number;
}

export interface LuckyChestDef {
  id: 'chest-bronze' | 'chest-gold' | 'chest-mythic';
  titleFa: string;
  descriptionFa: string;
  imageUrl?: string;
  currency: 'coins' | 'gems';
  cost: number;
  cardCount: number;
  rates: Record<RarityType, number>;
  guaranteedMinRarity?: RarityType;
}

export type PrimaryStrength = 'hp' | 'atk' | 'def' | 'mp' | 'spd' | 'crit';

export type AttackAnimStyle =
  | 'axe_cleave'
  | 'hammer_smash'
  | 'wing_breath'
  | 'blade_dash'
  | 'staff_cast'
  | 'stinger_pierce'
  | 'frost_nova'
  | 'solar_slash';

export type SkillTargetType =
  | 'single_enemy'
  | 'all_enemies'
  | 'single_ally'
  | 'all_allies'
  | 'self';

export type StatusEffectType =
  | 'burn'
  | 'shock'
  | 'shield'
  | 'haste'
  | 'slow'
  | 'weaken'
  | 'regen';

export interface StatusEffectDef {
  type: StatusEffectType;
  durationSec: number;
  value: number;
}

export interface Skill {
  id: string;
  nameFa: string;
  descriptionFa: string;
  element: ElementType;
  kind: 'attack' | 'heal' | 'shield' | 'buff';
  powerMultiplier: number;
  cooldownSec: number;
  manaCost: number;
  targetType: SkillTargetType;
  statusEffect?: StatusEffectDef;
  lifestealFraction?: number;
  bonusShieldMult?: number;
  secondaryHitMult?: number;
  cleanseStatuses?: boolean;
}

export interface ShopSkillDef {
  id: string;
  rarity: RarityType;
  element: ElementType;
  currency: 'coins' | 'gems';
  price: number;
  compatibleRoles?: RoleType[];
  compatibleElements?: ElementType[];
  compatibleKeys?: string[];
  compatibilityLabelFa: string;
  compatibilityLabelEn: string;
  enName: string;
  enDesc: string;
  skill: Skill;
}

export interface MutationTraits {
  wings?: 'dragon' | 'frost' | 'void' | 'solar';
  material?: 'stone' | 'magma' | 'iron' | 'crystal' | 'obsidian' | 'venom';
  horns?: 'demon' | 'thunder' | 'crown';
  auraElement?: ElementType;
  infusedGeneKeys: string[];
  chimeraFormId?: string;
  fusedSummaryFa?: string;
}

export interface UnitStats {
  hp: number;
  atk: number;
  def: number;
  mp: number;
  crit: number;
}

export interface SpriteCropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CharacterTemplate {
  key: string;
  nameFa: string;
  titleFa: string;
  element: ElementType;
  role: RoleType;
  rarity: RarityType;
  primaryStrength: PrimaryStrength;
  secondaryStrength?: PrimaryStrength;
  tertiaryStrength?: PrimaryStrength;
  quaternaryStrength?: PrimaryStrength;
  quinaryStrength?: PrimaryStrength;
  senaryStrength?: PrimaryStrength;
  attackIntervalSec: number; // e.g., 1.8s fast striker vs 3.1s heavy hitter
  attackStyle: AttackAnimStyle;
  geneDropChance: number; // 1 to 50 percent
  geneFusionCost: number; // e.g., 50 for common, 10 for legendary
  grantTrait: {
    wings?: MutationTraits['wings'];
    material?: MutationTraits['material'];
    horns?: MutationTraits['horns'];
    labelFa: string;
  };
  fullBodyUrl: string;
  spriteCrop?: SpriteCropRect;
  baseStats: UnitStats;
  uniqueSkill: Skill;
  isBoss?: boolean;
}

export interface HeroUnit {
  id: string;
  templateKey: string;
  nameFa: string;
  titleFa: string;
  element: ElementType;
  secondaryElement?: ElementType;
  role: RoleType;
  rarity: RarityType;
  primaryStrength: PrimaryStrength;
  secondaryStrength?: PrimaryStrength;
  tertiaryStrength?: PrimaryStrength;
  quaternaryStrength?: PrimaryStrength;
  quinaryStrength?: PrimaryStrength;
  senaryStrength?: PrimaryStrength;
  attackStyle: AttackAnimStyle;
  fullBodyUrl: string;
  spriteCrop?: SpriteCropRect;
  upgradeCount: number; // Simple coin upgrades scaling progressively per level
  ascensionCount?: number; // Number of 3-card rarity ascensions performed
  attackIntervalSec: number;
  baseStats: UnitStats;
  uniqueSkill: Skill;
  equippedSkillId?: string;
  mutationTraits: MutationTraits;
}

export interface SquadSlot {
  slotIndex: 0 | 1 | 2 | 3 | 4 | 5;
  position: 'front' | 'back';
  heroId: string | null;
}

export interface ClanState {
  level: number; // Lv 1..12 (unlocks up to 6 squad slots & clan war perks)
  xp: number;
  maxXp: number;
  unlockedSlotIndices?: number[];
}

export interface EnemySpawn {
  templateKey: string;
  scaleMult: number;
  position: 'front' | 'back';
  isBoss?: boolean;
  chimeraFormId?: string;
}

export interface CampaignStage {
  id: string;
  order: number;
  nameFa: string;
  regionFa: string;
  descriptionFa: string;
  recommendedPower: number;
  isBossStage?: boolean;
  waves: EnemySpawn[][];
  rewards: {
    coins: number;
    gems: number;
    clanXp: number;
  };
}

export interface ActiveStatus {
  type: StatusEffectType;
  remainingSec: number;
  value: number;
}

export type DamageStage = 0 | 1 | 2 | 3 | 4;

export interface Combatant {
  uid: string;
  sourceId: string;
  templateKey: string;
  side: 'player' | 'enemy';
  nameFa: string;
  element: ElementType;
  secondaryElement?: ElementType;
  role: RoleType;
  rarity: RarityType;
  attackStyle: AttackAnimStyle;
  fullBodyUrl: string;
  spriteCrop?: SpriteCropRect;
  mutationTraits: MutationTraits;
  isBoss?: boolean;
  position: 'front' | 'back';
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  shield: number;
  atk: number;
  def: number;
  crit: number;
  attackIntervalSec: number;
  attackTimerSec: number; // Counts up to attackIntervalSec
  skillCooldownSec: number; // Counts down to 0 (Slot 1 innate skill)
  skillUnlocked: boolean; // Active skill unlocks at hero Lv 5+
  uniqueSkill: Skill;
  secondarySkill?: Skill; // Slot 2 shop skill (optional)
  secondarySkillCooldownSec?: number; // Counts down to 0 (Slot 2)
  lastCastSlot?: 1 | 2;
  statuses: ActiveStatus[];
  alive: boolean;
  geneDropChance: number;
  level?: number;
  enemyLevel?: number;
}

export interface FloatingText {
  id: string;
  targetUid: string;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'shield' | 'gene' | 'status' | 'gold';
}

export interface StorePackage {
  id: string;
  titleFa: string;
  descriptionFa: string;
  priceToman: number;
  originalPriceToman?: number;
  coinsGrant: number;
  gemsGrant: number;
  clanXpGrant: number;
  randomGenesCount: number;
  badgeFa?: string;
  enabled: boolean;
}

export interface VersionLogEntry {
  version: string;
  summaryFa: string;
  timestamp: string;
}

export interface GameSaveState {
  version: string;
  changelog: VersionLogEntry[];
  coins: number;
  gems: number;
  clan: ClanState;
  genes: Record<string, number>;
  roster: HeroUnit[];
  squad: SquadSlot[];
  clearedStageIds: string[];
  storePackages: StorePackage[];
  storeCatalogVersion?: number;
  characterOverrides: Record<
    string,
    {
      nameFa?: string;
      attackIntervalSec?: number;
      geneDropChance?: number;
      geneFusionCost?: number;
      atk?: number;
      hp?: number;
    }
  >;
  soundEnabled: boolean;
  musicEnabled?: boolean;
  language?: 'fa' | 'en';
  claimedQuestIds?: string[];
  lastDailyClaimDate?: string;
  dailyStoreDate?: string;
  dailyStoreFreeClaimed?: boolean;
  dailyStoreAdCount?: number;
  dailyStoreBoughtOfferIds?: string[];
  purchasedSkillIds?: string[];
  tutorialCompleted?: boolean;
  mineDate?: string;
  mineRunsToday?: number;
  mineLastRunAt?: number;
  mineHighestWave?: number;
  mineTotalGoldMined?: number;
  mineLevel?: number;
  autoSkillUnlocked?: boolean;
}

export type GameLanguage = 'fa' | 'en';

export type HeroSortBy = 'rarity' | 'power' | 'hp' | 'level';

export type SortDirection = 'asc' | 'desc';
