import { useMemo, useState } from 'react';
import { CheckCircle2, Gift, Sparkles, Trophy, X } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters24';
import { GameLanguage, GameSaveState } from '../types/game';
import { getCharName, tr } from '../utils/i18n';
import { soundFx } from '../utils/soundFx';

export type QuestCategory = 'battle' | 'fusion' | 'growth';

export interface QuestDef {
  id: string;
  category: QuestCategory;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  coins: number;
  gems: number;
  geneKey?: string;
  geneCount?: number;
  getProgress: (save: GameSaveState) => { current: number; target: number };
  isCompleted: (save: GameSaveState) => boolean;
}

const STAGE_PROGRESS = (save: GameSaveState, target: number) => ({
  current: Math.min(target, save.clearedStageIds.length),
  target,
});

const BOSS_PROGRESS = (save: GameSaveState, stageId: string, stageNum: number) => ({
  current: save.clearedStageIds.includes(stageId)
    ? stageNum
    : Math.min(stageNum - 1, save.clearedStageIds.length),
  target: stageNum,
});

export const GAME_QUESTS: QuestDef[] = [
  // === CAMPAIGN & 8 UNIQUE BOSSES (40 STAGES) ===
  {
    id: 'q_first_win',
    category: 'battle',
    titleFa: 'اولین پیروزی در دروازه نبرد',
    titleEn: 'First Battle Victory',
    descFa: 'حداقل ۱ مرحله از نقشه سرزمین را فتح کنید.',
    descEn: 'Clear at least 1 campaign stage.',
    coins: 150,
    gems: 12,
    getProgress: (s) => STAGE_PROGRESS(s, 1),
    isCompleted: (s) => s.clearedStageIds.length >= 1,
  },
  {
    id: 'q_boss_1',
    category: 'battle',
    titleFa: 'باس اول: نگهبان سنگی دروازه',
    titleEn: '1st Boss: Stone Sentinel (Stage 5)',
    descFa: 'مرحله ۵ را فتح کنید و اولین باس سرزمین را شکست دهید.',
    descEn: 'Clear Stage 5 and defeat the first regional Boss.',
    coins: 225,
    gems: 22,
    geneKey: 'clay_sentinel',
    geneCount: 10,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-5', 5),
    isCompleted: (s) => s.clearedStageIds.includes('stage-5'),
  },
  {
    id: 'q_boss_2',
    category: 'battle',
    titleFa: 'باس دوم: فرمانده پولادین تالاب',
    titleEn: '2nd Boss: Steel Warlord (Stage 10)',
    descFa: 'مرحله ۱۰ را فتح کنید و بر باس تالاب غلبه کنید.',
    descEn: 'Clear Stage 10 and defeat the second Boss.',
    coins: 350,
    gems: 35,
    geneKey: 'iron_boar',
    geneCount: 9,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-10', 10),
    isCompleted: (s) => s.clearedStageIds.includes('stage-10'),
  },
  {
    id: 'q_boss_3',
    category: 'battle',
    titleFa: 'باس سوم: سیکلوپ بال‌اژدهای گدازه',
    titleEn: '3rd Boss: Lava Drake Cyclops (Stage 15)',
    descFa: 'مرحله ۱۵ را فتح کنید و باس آتشفشان بازالت را شکست دهید.',
    descEn: 'Clear Stage 15 and defeat the third Boss.',
    coins: 500,
    gems: 48,
    geneKey: 'crimson_cyclops',
    geneCount: 5,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-15', 15),
    isCompleted: (s) => s.clearedStageIds.includes('stage-15'),
  },
  {
    id: 'q_clear_all',
    category: 'battle',
    titleFa: 'باس چهارم و فتح میانه قاره (۲۰ مرحله)',
    titleEn: '4th Boss & Half-Continent (20 Stages)',
    descFa: '۲۰ مرحله نقشه نبرد (تا باس چهارم در محراب لیچ جهنمی) را فتح کنید.',
    descEn: 'Clear 20 stages on the Battle Map through the 4th Boss.',
    coins: 800,
    gems: 90,
    geneKey: 'plague_lich',
    geneCount: 6,
    getProgress: (s) => STAGE_PROGRESS(s, 20),
    isCompleted: (s) => s.clearedStageIds.length >= 20,
  },
  {
    id: 'q_boss_5',
    category: 'battle',
    titleFa: 'باس پنجم: افعی بال‌یخی اقیانوس',
    titleEn: '5th Boss: Ocean Frost Hydra (Stage 25)',
    descFa: 'به ارتفاعات تنگه یخبندان صعود کرده و باس مرحله ۲۵ را شکست دهید.',
    descEn: 'Clear Stage 25 and defeat the 5th Boss in the Frost Strait.',
    coins: 1200,
    gems: 120,
    geneKey: 'frost_phoenix',
    geneCount: 6,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-25', 25),
    isCompleted: (s) => s.clearedStageIds.includes('stage-25'),
  },
  {
    id: 'q_boss_6',
    category: 'battle',
    titleFa: 'باس ششم: پلنگ اژدهابال کسوف',
    titleEn: '6th Boss: Eclipse Drake Panther (Stage 30)',
    descFa: 'مرحله ۳۰ در معبد سایه را فتح کرده و پلنگ اژدهابال را شکست دهید.',
    descEn: 'Clear Stage 30 and defeat the 6th Boss in the Shadow Temple.',
    coins: 1700,
    gems: 160,
    geneKey: 'eclipse_panther',
    geneCount: 8,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-30', 30),
    isCompleted: (s) => s.clearedStageIds.includes('stage-30'),
  },
  {
    id: 'q_boss_7',
    category: 'battle',
    titleFa: 'باس هفتم: شیر آتش و یخ ابدی',
    titleEn: '7th Boss: Eternal Sun & Frost Lion (Stage 35)',
    descFa: 'در دژ خورشید و رعد پیروز شوید و باس مرحله ۳۵ را شکست دهید.',
    descEn: 'Clear Stage 35 and defeat the 7th Boss in the Sun Citadel.',
    coins: 2250,
    gems: 210,
    geneKey: 'solar_lion',
    geneCount: 6,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-35', 35),
    isCompleted: (s) => s.clearedStageIds.includes('stage-35'),
  },
  {
    id: 'q_clear_40',
    category: 'battle',
    titleFa: 'تاج اسطوره‌ها: فتح کامل ۴۰ مرحله',
    titleEn: 'Mythic Crown: Clear All 40 Stages',
    descFa: 'هر ۴۰ مرحله نقشه و باس هشتم (سالار چهاربازوی کیهانی) را شکست دهید.',
    descEn: 'Clear all 40 stages and defeat the Astral Four-Arm Overlord Boss.',
    coins: 3750,
    gems: 375,
    geneKey: 'boss_chimera',
    geneCount: 15,
    getProgress: (s) => STAGE_PROGRESS(s, 40),
    isCompleted: (s) =>
      s.clearedStageIds.length >= 40 && s.clearedStageIds.includes('stage-40'),
  },
  {
    id: 'q_boss_9',
    category: 'battle',
    titleFa: 'باس نهم: شهبانوی مرجانی سحابی',
    titleEn: '9th Boss: Coral Nebula Empress (Stage 45)',
    descFa: 'در تنگه سحابی و قلمرو نهم، باس مرحله ۴۵ را شکست دهید.',
    descEn: 'Clear Stage 45 and defeat the 9th Boss in the Nebula Trench.',
    coins: 4750,
    gems: 450,
    geneKey: 'volt_serpent',
    geneCount: 10,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-45', 45),
    isCompleted: (s) => s.clearedStageIds.includes('stage-45'),
  },
  {
    id: 'q_clear_50',
    category: 'battle',
    titleFa: 'فرمانروای نور ابدی: فتح ۵۰ مرحله',
    titleEn: 'Eternal Crown: Clear 50 Stages',
    descFa: '۵۰ مرحله نقشه و دهمین باس (پروردگار نور ابدی) را شکست دهید.',
    descEn: 'Clear 50 stages and defeat the 10th Boss: Eternal Primarch.',
    coins: 7500,
    gems: 750,
    geneKey: 'pyro_valkyr',
    geneCount: 12,
    getProgress: (s) => STAGE_PROGRESS(s, 50),
    isCompleted: (s) =>
      s.clearedStageIds.length >= 50 && s.clearedStageIds.includes('stage-50'),
  },
  {
    id: 'q_boss_11',
    category: 'battle',
    titleFa: 'باس یازدهم: کلوسوس رونیک ابسیدین (مرحله ۵۵)',
    titleEn: '11th Boss: Runic Obsidian Colossus (Stage 55)',
    descFa: 'به قلمرو یازدهم وارد شوید و باس مرحله ۵۵ را شکست دهید.',
    descEn: 'Clear Stage 55 and defeat the 11th Boss in the Crystal Rift.',
    coins: 9200,
    gems: 880,
    geneKey: 'obsidian_wraith',
    geneCount: 12,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-55', 55),
    isCompleted: (s) => s.clearedStageIds.includes('stage-55'),
  },
  {
    id: 'q_boss_12',
    category: 'battle',
    titleFa: 'باس دوازدهم: ایزدبانوی کسوف و خاکستر',
    titleEn: '12th Boss: Ashen Eclipse Sovereign (Stage 60)',
    descFa: 'مرحله ۶۰ در قلمرو کوره اختر را فتح کرده و ایزدبانوی کسوف را شکست دهید.',
    descEn: 'Clear Stage 60 and defeat the 12th Boss in the Starforge Caldera.',
    coins: 11500,
    gems: 1050,
    geneKey: 'eclipse_panther',
    geneCount: 12,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-60', 60),
    isCompleted: (s) => s.clearedStageIds.includes('stage-60'),
  },
  {
    id: 'q_boss_13',
    category: 'battle',
    titleFa: 'باس سیزدهم: آرکون طوفان بر فراز مناره رعد',
    titleEn: '13th Boss: Celestial Tempest Archon (Stage 65)',
    descFa: 'قلمرو سیزدهم را فتح کرده و آرکون طوفان در مرحله ۶۵ را شکست دهید.',
    descEn: 'Clear Stage 65 and defeat the 13th Boss atop the Tempest Spire.',
    coins: 14500,
    gems: 1300,
    geneKey: 'storm_valkyrie',
    geneCount: 14,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-65', 65),
    isCompleted: (s) => s.clearedStageIds.includes('stage-65'),
  },
  {
    id: 'q_clear_70',
    category: 'battle',
    titleFa: 'دریاسالار هفتاد: فتح کامل ۷۰ مرحله و ۱۴ باس',
    titleEn: 'Abyssal Admiral: Clear 70 Stages',
    descFa: 'هر ۷۰ مرحله نقشه و چهاردهمین باس (دریاسالار لنگر یخی) را شکست دهید.',
    descEn: 'Clear all 70 stages and defeat the 14th Boss: Abyssal Anchor Admiral.',
    coins: 20000,
    gems: 1800,
    geneKey: 'boss_void_leviathan',
    geneCount: 20,
    getProgress: (s) => STAGE_PROGRESS(s, 70),
    isCompleted: (s) =>
      s.clearedStageIds.length >= 70 && s.clearedStageIds.includes('stage-70'),
  },
  {
    id: 'q_boss_15',
    category: 'battle',
    titleFa: 'باس پانزدهم: نگهبان زمان آینه‌زره (مرحله ۷۵)',
    titleEn: '15th Boss: Astrolabe Chrono Warden (Stage 75)',
    descFa: 'ساعت‌خانه کیهان را فتح کرده و نگهبان زمان آینه‌زره را در مرحله ۷۵ شکست دهید.',
    descEn: 'Clear Stage 75 and defeat the 15th Boss inside the Astral Clockvault.',
    coins: 24000,
    gems: 2200,
    geneKey: 'boss_chrono_warden',
    geneCount: 16,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-75', 75),
    isCompleted: (s) => s.clearedStageIds.includes('stage-75'),
  },
  {
    id: 'q_boss_16',
    category: 'battle',
    titleFa: 'باس شانزدهم: بهیموث زمردین زهرآگین (مرحله ۸۰)',
    titleEn: '16th Boss: Emerald Venom Behemoth (Stage 80)',
    descFa: 'بیشه زهر و زمرد را فتح کرده و بهیموث زمردین را در مرحله ۸۰ شکست دهید.',
    descEn: 'Clear Stage 80 and defeat the 16th Boss at the Emerald Venomwood.',
    coins: 28000,
    gems: 2600,
    geneKey: 'boss_vermilion_behemoth',
    geneCount: 16,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-80', 80),
    isCompleted: (s) => s.clearedStageIds.includes('stage-80'),
  },
  {
    id: 'q_boss_17',
    category: 'battle',
    titleFa: 'باس هفدهم: آفرینشگر تاج‌ستاره (مرحله ۸۵)',
    titleEn: '17th Boss: Genesis Starblade Deity (Stage 85)',
    descFa: 'کوره اژدهای سه‌سر را پشت سر گذاشته و آفرینشگر تاج‌ستاره را در مرحله ۸۵ شکست دهید.',
    descEn: 'Clear Stage 85 and defeat the 17th Boss: Genesis Starblade Deity.',
    coins: 33000,
    gems: 3100,
    geneKey: 'boss_genesis_chimera',
    geneCount: 18,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-85', 85),
    isCompleted: (s) => s.clearedStageIds.includes('stage-85'),
  },
  {
    id: 'q_boss_18',
    category: 'battle',
    titleFa: 'باس هجدهم: هایدرای جهنم سه‌سر (مرحله ۹۰)',
    titleEn: '18th Boss: Tri-Head Inferno Hydra (Stage 90)',
    descFa: 'اقیانوس خلأ منجمد را فتح کرده و هایدرای جهنم سه‌سر را در مرحله ۹۰ شکست دهید.',
    descEn: 'Clear Stage 90 and defeat the 18th Boss: Tri-Head Inferno Hydra.',
    coins: 38000,
    gems: 3600,
    geneKey: 'boss_inferno_hydra',
    geneCount: 18,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-90', 90),
    isCompleted: (s) => s.clearedStageIds.includes('stage-90'),
  },
  {
    id: 'q_boss_19',
    category: 'battle',
    titleFa: 'باس نوزدهم: فرمانروای سپهر اختران (مرحله ۹۵)',
    titleEn: '19th Boss: Astral Star Sovereign (Stage 95)',
    descFa: 'سپهر فرمانروایان اختر را فتح کرده و فرمانروای سپهر را در مرحله ۹۵ شکست دهید.',
    descEn: 'Clear Stage 95 and defeat the 19th Boss atop the Astral Sovereign Sphere.',
    coins: 45000,
    gems: 4200,
    geneKey: 'boss_star_sovereign',
    geneCount: 20,
    getProgress: (s) => BOSS_PROGRESS(s, 'stage-95', 95),
    isCompleted: (s) => s.clearedStageIds.includes('stage-95'),
  },
  {
    id: 'q_clear_100',
    category: 'battle',
    titleFa: 'ارباب اُمگا: فتح کامل ۱۰۰ مرحله و ۲۰ باس',
    titleEn: 'Omega Lord: Clear All 100 Stages',
    descFa: 'هر ۱۰۰ مرحله نقشه و بیستمین باس نهایی (ارباب اُمگا: تاج بی‌نهایت) را شکست دهید.',
    descEn: 'Clear all 100 stages and defeat the 20th Final Boss: Omega Lord.',
    coins: 60000,
    gems: 5500,
    geneKey: 'boss_omega_chimera',
    geneCount: 25,
    getProgress: (s) => STAGE_PROGRESS(s, 100),
    isCompleted: (s) =>
      s.clearedStageIds.length >= 100 && s.clearedStageIds.includes('stage-100'),
  },
  {
    id: 'q_mine_first',
    category: 'battle',
    titleFa: 'استخراج از معدن طلا',
    titleEn: 'Gold Mine Extraction',
    descFa: 'وارد معدن طلا شوید و با شکست دشمنان، طلای معدن را استخراج کنید.',
    descEn: 'Enter the Gold Mine and extract mined Gold after defeating defenders.',
    coins: 300,
    gems: 15,
    getProgress: (s) => ({
      current: Math.min(1, s.mineTotalGoldMined || 0) > 0 ? 1 : 0,
      target: 1,
    }),
    isCompleted: (s) => (s.mineTotalGoldMined || 0) > 0,
  },

  // === CHIMERA FUSIONS & 3-CARD RARITY EVOLUTION ===
  {
    id: 'q_first_fusion',
    category: 'fusion',
    titleFa: 'اولین کیمرای آزمایشگاهی',
    titleEn: 'First Chimera Fusion',
    descFa: 'در آزمایشگاه کیمرا، ۱ قهرمان را با نشان هیولای دوم ترکیب کنید.',
    descEn: 'Fuse at least 1 hero with another monster in the Chimera Lab.',
    coins: 140,
    gems: 12,
    geneKey: 'ash_drake',
    geneCount: 6,
    getProgress: (s) => ({
      current: Math.min(
        1,
        s.roster.filter((h) => h.mutationTraits.infusedGeneKeys.length >= 1).length
      ),
      target: 1,
    }),
    isCompleted: (s) =>
      s.roster.some((h) => h.mutationTraits.infusedGeneKeys.length >= 1),
  },
  {
    id: 'q_fusion_3',
    category: 'fusion',
    titleFa: 'دانشمند ترکیب‌های آماده',
    titleEn: 'Chimera Researcher (3 Forms)',
    descFa: 'حداقل ۳ هیولای ترکیبی دارای فرم کیمرا در تالار بسازید.',
    descEn: 'Create at least 3 distinct Chimera-fused heroes.',
    coins: 450,
    gems: 45,
    geneKey: 'abyss_kraken',
    geneCount: 8,
    getProgress: (s) => ({
      current: Math.min(
        3,
        s.roster.filter((h) => Boolean(h.mutationTraits?.chimeraFormId)).length
      ),
      target: 3,
    }),
    isCompleted: (s) =>
      s.roster.filter((h) => Boolean(h.mutationTraits?.chimeraFormId)).length >= 3,
  },
  {
    id: 'q_fusion_6',
    category: 'fusion',
    titleFa: 'سپاه اسطوره‌ای کیمراها',
    titleEn: 'Chimera Legion (6 Forms)',
    descFa: 'تعداد کیمراهای ترکیبی خود را به ۶ قهرمان برسانید.',
    descEn: 'Own at least 6 Chimera-fused heroes in your roster.',
    coins: 1000,
    gems: 100,
    geneKey: 'thunder_griffin',
    geneCount: 6,
    getProgress: (s) => ({
      current: Math.min(
        6,
        s.roster.filter((h) => Boolean(h.mutationTraits?.chimeraFormId)).length
      ),
      target: 6,
    }),
    isCompleted: (s) =>
      s.roster.filter((h) => Boolean(h.mutationTraits?.chimeraFormId)).length >= 6,
  },
  {
    id: 'q_ascend_first',
    category: 'fusion',
    titleFa: 'تکامل سه‌کارت تکراری',
    titleEn: '3-Card Rarity Evolution',
    descFa: 'در بخش تکامل (۳×)، سه کارت هم‌رده را برای ارتقای کمیابی ادغام کنید.',
    descEn: 'Merge 3 identical-tier copies in Evolve (3x) to ascend rarity.',
    coins: 400,
    gems: 40,
    geneKey: 'obsidian_wraith',
    geneCount: 6,
    getProgress: (s) => ({
      current: s.roster.some((h) => (h.ascensionCount || 0) >= 1) ? 1 : 0,
      target: 1,
    }),
    isCompleted: (s) => s.roster.some((h) => (h.ascensionCount || 0) >= 1),
  },
  {
    id: 'q_mythic_hero',
    category: 'fusion',
    titleFa: 'بیداری قهرمان اسطوره‌ای',
    titleEn: 'Mythic Awakening',
    descFa: 'از طریق صندوق شانس، ترکیب یا تکامل صاحب ۱ قهرمان «اسطوره‌ای» شوید.',
    descEn: 'Obtain or evolve at least 1 Mythic-tier hero.',
    coins: 1250,
    gems: 130,
    geneKey: 'boss_chimera',
    geneCount: 8,
    getProgress: (s) => ({
      current: s.roster.some((h) => h.rarity === 'mythic') ? 1 : 0,
      target: 1,
    }),
    isCompleted: (s) => s.roster.some((h) => h.rarity === 'mythic'),
  },

  // === HERO TRAINING, CLAN & COLLECTION ===
  {
    id: 'q_hero_lv5',
    category: 'growth',
    titleFa: 'باز کردن اسکیل ویژه (سطح ۵)',
    titleEn: 'Unlock Unique Skill (Lv 5)',
    descFa: 'یک قهرمان را حداقل به سطح ۵ برسانید تا مهارت ویژه‌اش فعال شود.',
    descEn: 'Upgrade any hero to Level 5 to unlock their Unique Skill.',
    coins: 175,
    gems: 15,
    geneKey: 'volt_fenrir',
    geneCount: 8,
    getProgress: (s) => ({
      current: Math.min(
        5,
        s.roster.length > 0 ? Math.max(1, ...s.roster.map((h) => h.upgradeCount || 1)) : 0
      ),
      target: 5,
    }),
    isCompleted: (s) => s.roster.some((h) => h.upgradeCount >= 5),
  },
  {
    id: 'q_hero_lv20',
    category: 'growth',
    titleFa: 'جنگجوی کارآزموده (سطح ۲۰)',
    titleEn: 'Seasoned Champion (Lv 20)',
    descFa: 'یک قهرمان را در تالار به سطح ۲۰ برسانید.',
    descEn: 'Upgrade any hero to Level 20.',
    coins: 600,
    gems: 55,
    geneKey: 'storm_valkyrie',
    geneCount: 8,
    getProgress: (s) => ({
      current: Math.min(
        20,
        s.roster.length > 0 ? Math.max(1, ...s.roster.map((h) => h.upgradeCount || 1)) : 0
      ),
      target: 20,
    }),
    isCompleted: (s) => s.roster.some((h) => h.upgradeCount >= 20),
  },
  {
    id: 'q_hero_lv50',
    category: 'growth',
    titleFa: 'استاد نبرد کیهانی (سطح ۵۰)',
    titleEn: 'Cosmic Vanguard (Lv 50)',
    descFa: 'یک قهرمان را به سطح ۵۰ برسانید.',
    descEn: 'Upgrade any hero to Level 50.',
    coins: 2000,
    gems: 175,
    geneKey: 'crimson_cyclops',
    geneCount: 10,
    getProgress: (s) => ({
      current: Math.min(
        50,
        s.roster.length > 0 ? Math.max(1, ...s.roster.map((h) => h.upgradeCount || 1)) : 0
      ),
      target: 50,
    }),
    isCompleted: (s) => s.roster.some((h) => h.upgradeCount >= 50),
  },
  {
    id: 'q_hero_lv85',
    category: 'growth',
    titleFa: 'اوج قدرت اسطوره‌ای (حداکثر سطح ۱۰۰)',
    titleEn: 'Mythic Apex Mastery (Max Lv 100)',
    descFa: 'یک قهرمان را به سقف ارتقا یعنی سطح ۱۰۰ برسانید.',
    descEn: 'Upgrade any hero to the Level 100 cap.',
    coins: 7500,
    gems: 650,
    geneKey: 'pyro_valkyr',
    geneCount: 16,
    getProgress: (s) => ({
      current: Math.min(
        100,
        s.roster.length > 0 ? Math.max(1, ...s.roster.map((h) => h.upgradeCount || 1)) : 0
      ),
      target: 100,
    }),
    isCompleted: (s) => s.roster.some((h) => h.upgradeCount >= 100),
  },
  {
    id: 'q_clan_lv2',
    category: 'growth',
    titleFa: 'گسترش صفوف قبیله (سطح ۲)',
    titleEn: 'Expand Clan Ranks (Lv 2)',
    descFa: 'سطح کلن را در پادگان به ۲ برسانید تا جایگاه دوم نبرد باز شود.',
    descEn: 'Upgrade Clan Level to 2 in Barracks to unlock your 2nd squad slot.',
    coins: 200,
    gems: 20,
    getProgress: (s) => ({
      current: Math.min(2, s.clan.level),
      target: 2,
    }),
    isCompleted: (s) => s.clan.level >= 2,
  },
  {
    id: 'q_clan_lv6',
    category: 'growth',
    titleFa: 'قلعه نیرومند کلن (سطح ۶)',
    titleEn: 'Fortified Clan (Lv 6)',
    descFa: 'کلن را به سطح ۶ برسانید و ۴ جایگاه فعال نبرد را در پادگان پر کنید.',
    descEn: 'Reach Clan Lv 6 and deploy at least 4 active squad slots in Barracks.',
    coins: 1200,
    gems: 120,
    geneKey: 'emerald_treant',
    geneCount: 8,
    getProgress: (s) => ({
      current: Math.min(6, s.clan.level),
      target: 6,
    }),
    isCompleted: (s) =>
      s.clan.level >= 6 && s.squad.filter((sl) => Boolean(sl.heroId)).length >= 4,
  },
  {
    id: 'q_clan_lv10',
    category: 'growth',
    titleFa: 'لژیون کامل ۶ نفره (کلن سطح ۱۰)',
    titleEn: 'Full 6-Slot Legion (Clan Lv 10)',
    descFa: 'کلن را به سطح ۱۰ برسانید و هر ۶ جایگاه نبرد در پادگان را پر کنید.',
    descEn: 'Reach Clan Lv 10 and fill all 6 combat squad slots in Barracks.',
    coins: 2400,
    gems: 220,
    geneKey: 'abyss_kraken',
    geneCount: 10,
    getProgress: (s) => ({
      current: Math.min(10, s.clan.level),
      target: 10,
    }),
    isCompleted: (s) =>
      s.clan.level >= 10 && s.squad.filter((sl) => Boolean(sl.heroId)).length >= 6,
  },
  {
    id: 'q_clan_lv12',
    category: 'growth',
    titleFa: 'امپراتوری کلن (حداکثر سطح ۱۲)',
    titleEn: 'Imperial Clan Mastery (Max Lv 12)',
    descFa: 'سطح کلن را به سقف ۱۲ برسانید و نشان امپراتوری کلن را فعال کنید.',
    descEn: 'Reach the Lv 12 Clan cap to unlock the Supreme Imperial Crest aura.',
    coins: 4200,
    gems: 400,
    geneKey: 'boss_chimera',
    geneCount: 12,
    getProgress: (s) => ({
      current: Math.min(12, s.clan.level),
      target: 12,
    }),
    isCompleted: (s) => s.clan.level >= 12,
  },
  {
    id: 'q_roster_8',
    category: 'growth',
    titleFa: 'سپاه پرقدرت (۸ قهرمان)',
    titleEn: 'Growing Roster (8 Heroes)',
    descFa: 'تعداد قهرمانان تالار را به حداقل ۸ قهرمان برسانید.',
    descEn: 'Own at least 8 heroes in your Hero Hall.',
    coins: 250,
    gems: 30,
    getProgress: (s) => ({
      current: Math.min(8, s.roster.length),
      target: 8,
    }),
    isCompleted: (s) => s.roster.length >= 8,
  },
  {
    id: 'q_roster_16',
    category: 'growth',
    titleFa: 'کلکسیونر بزرگ قاره (۱۶ قهرمان)',
    titleEn: 'Grand Collector (16 Heroes)',
    descFa: 'حداقل ۱۶ قهرمان در تالار قهرمانان جمع‌آوری کنید.',
    descEn: 'Collect at least 16 heroes in your Hero Hall.',
    coins: 900,
    gems: 90,
    geneKey: 'coral_hydra',
    geneCount: 9,
    getProgress: (s) => ({
      current: Math.min(16, s.roster.length),
      target: 16,
    }),
    isCompleted: (s) => s.roster.length >= 16,
  },
  {
    id: 'q_first_skill_buy',
    category: 'growth',
    titleFa: 'استاد مهارت‌ها: اولین اسکیل ویژه',
    titleEn: 'Skill Tactician: First Special Skill',
    descFa: 'در بخش «اسکیل ها»، حداقل ۱ مهارت ویژه تهیه کنید.',
    descEn: 'Unlock at least 1 custom skill from the Skills section.',
    coins: 325,
    gems: 32,
    geneKey: 'volt_serpent',
    geneCount: 5,
    getProgress: (s) => ({
      current: Math.min(1, (s.purchasedSkillIds || []).length),
      target: 1,
    }),
    isCompleted: (s) => (s.purchasedSkillIds || []).length >= 1,
  },
];

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function countAvailableQuestRewards(save: GameSaveState): number {
  const claimed = new Set(save.claimedQuestIds || []);
  const questCount = GAME_QUESTS.filter(
    (q) => !claimed.has(q.id) && q.isCompleted(save)
  ).length;
  const dailyReady = save.lastDailyClaimDate !== getTodayKey() ? 1 : 0;
  return questCount + dailyReady;
}

interface QuestsModalProps {
  save: GameSaveState;
  lang: GameLanguage;
  onClaimDaily: () => void;
  onClaimQuest: (quest: QuestDef) => void;
  onClose: () => void;
}

export function QuestsModal({
  save,
  lang,
  onClaimDaily,
  onClaimQuest,
  onClose,
}: QuestsModalProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | QuestCategory>('all');
  const claimedSet = new Set(save.claimedQuestIds || []);
  const canClaimDaily = save.lastDailyClaimDate !== getTodayKey();

  const claimableQuests = useMemo(
    () => GAME_QUESTS.filter((q) => !claimedSet.has(q.id) && q.isCompleted(save)),
    [save, claimedSet]
  );

  const visibleQuests = useMemo(() => {
    const filtered =
      activeCategory === 'all'
        ? GAME_QUESTS
        : GAME_QUESTS.filter((q) => q.category === activeCategory);

    // Order: Ready-to-claim first, then incomplete, then claimed
    return [...filtered].sort((a, b) => {
      const aClaimed = claimedSet.has(a.id) ? 2 : a.isCompleted(save) ? 0 : 1;
      const bClaimed = claimedSet.has(b.id) ? 2 : b.isCompleted(save) ? 0 : 1;
      return aClaimed - bClaimed;
    });
  }, [activeCategory, save, claimedSet]);

  const completedCount = GAME_QUESTS.filter((q) => claimedSet.has(q.id)).length;

  const categoryTabs: { id: 'all' | QuestCategory; labelFa: string; labelEn: string }[] = [
    { id: 'all', labelFa: `همه (${GAME_QUESTS.length})`, labelEn: `All (${GAME_QUESTS.length})` },
    { id: 'battle', labelFa: 'نبرد، معدن و ۲۰ باس', labelEn: 'Battle, Mine & 20 Bosses' },
    { id: 'fusion', labelFa: 'کیمرا و تکامل', labelEn: 'Fusion & Evolve' },
    { id: 'growth', labelFa: 'ارتقا و کلن', labelEn: 'Growth & Clan' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[#131823] border border-white/15 p-3.5 sm:p-5 space-y-3.5 shadow-2xl max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy size={22} className="text-amber-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  {tr(lang, 'هدیه روزانه و مأموریت‌های پیشرفت', 'Daily Gift & Milestones')}
                </h2>
                <span className="text-[11px] font-mono-num text-emerald-300 font-bold">
                  {completedCount}/{GAME_QUESTS.length}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {tr(
                  lang,
                  'ماموریت‌های ۱۰۰ مرحله، ۲۰ باس، معدن طلا، ترکیب کیمرا، اسکیل ها و سطح ۱۰۰ را تکمیل کنید.',
                  'Complete objectives across 100 stages, 20 bosses, Gold Mine, fusions, Skills, evolutions, and Lv 100.'
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {claimableQuests.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playQuestClaim();
                  claimableQuests.forEach((q) => onClaimQuest(q));
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs whitespace-nowrap cursor-pointer"
              >
                {tr(
                  lang,
                  `دریافت همه (${claimableQuests.length})`,
                  `Claim All (${claimableQuests.length})`
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              aria-label={tr(lang, 'بستن', 'Close')}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Daily Gift Banner */}
        <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-l from-[#1C1A12] to-[#131A29] border border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Gift size={20} aria-hidden="true" />
            </div>
            <div>
              <div className="font-bold text-sm text-white">
                {tr(lang, 'هدیه روزانه فرمانده', 'Daily Commander Gift')}
              </div>
              <div className="text-xs text-amber-200 font-mono-num">
                {tr(
                  lang,
                  '+125 سکه · +12 الماس · +3 نشان تصادفی',
                  '+125 Coins · +12 Gems · +3 Random Shards'
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={!canClaimDaily}
            onClick={() => {
              soundFx.playQuestClaim();
              onClaimDaily();
            }}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer"
          >
            {canClaimDaily
              ? tr(lang, 'دریافت هدیه امروز', 'Claim Today')
              : tr(lang, 'امروز دریافت شد', 'Claimed Today')}
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#0B0F18] border border-white/10 rounded-xl shrink-0">
          {categoryTabs.map((tab) => {
            const active = activeCategory === tab.id;
            const readyInTab = GAME_QUESTS.filter(
              (q) =>
                (tab.id === 'all' || q.category === tab.id) &&
                !claimedSet.has(q.id) &&
                q.isCompleted(save)
            ).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`min-h-[34px] sm:min-h-[40px] px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span>{lang === 'en' ? tab.labelEn : tab.labelFa}</span>
                {readyInTab > 0 && (
                  <span
                    className={`px-1 rounded text-[9.5px] font-mono-num leading-tight ${
                      active
                        ? 'bg-slate-950/80 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {readyInTab}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Milestones List */}
        <div className="space-y-2.5 overflow-y-auto pl-1 flex-1 min-h-0">
          {visibleQuests.map((q) => {
            const done = q.isCompleted(save);
            const claimed = claimedSet.has(q.id);
            const prog = q.getProgress(save);
            const progPct = Math.min(
              100,
              Math.round((prog.current / Math.max(1, prog.target)) * 100)
            );
            const geneTpl = q.geneKey ? CHARACTER_MAP[q.geneKey] : undefined;
            const geneName = geneTpl
              ? getCharName(geneTpl, lang)
              : q.geneKey || null;

            return (
              <div
                key={q.id}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  claimed
                    ? 'bg-[#0B0E14] border-white/5 opacity-60'
                    : done
                    ? 'bg-[#122026] border-emerald-400/45'
                    : 'bg-[#0D111A] border-white/10'
                }`}
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-white flex items-center gap-1.5 min-w-0">
                      {claimed && (
                        <CheckCircle2
                          size={14}
                          className="text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">
                        {lang === 'en' ? q.titleEn : q.titleFa}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-300 shrink-0 tabular-nums">
                      {prog.current}/{prog.target}
                    </span>
                  </div>

                  <div className="text-xs text-slate-400">
                    {lang === 'en' ? q.descEn : q.descFa}
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-[#070A11] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        done ? 'bg-emerald-400' : 'bg-amber-400/80'
                      }`}
                      style={{ width: `${progPct}%` }}
                    />
                  </div>

                  <div className="text-[11px] font-mono-num text-amber-300 flex flex-wrap items-center gap-2 pt-0.5">
                    <span>+{q.coins.toLocaleString('en-US')} {tr(lang, 'سکه', 'Coins')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-300">
                      +{q.gems.toLocaleString('en-US')} {tr(lang, 'الماس', 'Gems')}
                    </span>
                    {geneName && q.geneCount && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-cyan-300 flex items-center gap-1">
                          <Sparkles size={11} aria-hidden="true" />
                          +{q.geneCount} {tr(lang, `نشان ${geneName}`, `${geneName} Shards`)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!done || claimed}
                  onClick={() => {
                    soundFx.playQuestClaim();
                    onClaimQuest(q);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    claimed
                      ? 'bg-[#1A202E] text-slate-500 cursor-default'
                      : done
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-[#1A202E] text-slate-400 disabled:opacity-50 cursor-not-allowed'
                  }`}
                >
                  {claimed
                    ? tr(lang, 'دریافت‌شده', 'Claimed')
                    : done
                    ? tr(lang, 'دریافت پاداش', 'Claim')
                    : tr(lang, 'ناتمام', 'In Progress')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
