import { SpriteCropRect } from '../types/game';

export interface ExactFusionDef {
  id: string;
  nameFa: string;
  descriptionFa: string;
  baseKey: string;
  donorKey: string;
  fullBodyUrl: string;
  spriteCrop: SpriteCropRect;
}

const SHEET_LEGENDARY =
  '/src/assets/images/sheet_legendary_mutants_1796851218701.jpg';
const CHIMERA_1 = '/src/assets/images/chimera_sheet_1_1796851841564.jpg';
const CHIMERA_2 = '/src/assets/images/chimera_sheet_2_1796851842661.jpg';
const CHIMERA_3 = '/src/assets/images/chimera_sheet_3_1796851844626.jpg';
const CHIMERA_4 = '/src/assets/images/chimera_sheet_4_1796851845701.jpg';
const CHIMERA_5 = '/src/assets/images/chimera_sheet_5_1796851847024.jpg';
const CHIMERA_6 = '/src/assets/images/chimera_sheet_6_1796851846536.jpg';

const FUSION_7 =
  '/src/assets/images/fusion_sheet_wraith_golem_1796852350663.jpg';
const FUSION_8 =
  '/src/assets/images/fusion_sheet_lich_phoenix_1796852351844.jpg';
const FUSION_9 =
  '/src/assets/images/fusion_sheet_beasts_1_1796852350854.jpg';
const FUSION_10 =
  '/src/assets/images/fusion_sheet_kraken_griffin_1796852351950.jpg';
const FUSION_11 =
  '/src/assets/images/fusion_sheet_vanguard_striker_1796852352857.jpg';
const FUSION_12 =
  '/src/assets/images/fusion_sheet_final_hybrids_1796852352311.jpg';

const FUSION_13 =
  '/src/assets/images/fusion_sheet_wolf_variety_1796852706160.jpg';
const FUSION_14 =
  '/src/assets/images/fusion_sheet_hydra_variety_1796852706479.jpg';
const FUSION_15 =
  '/src/assets/images/fusion_sheet_drake_variety_1796852706967.jpg';
const FUSION_16 =
  '/src/assets/images/fusion_sheet_wraith_golem_plus_1796852709205.jpg';
const FUSION_17 =
  '/src/assets/images/fusion_sheet_elite_combos_1_1796852708691.jpg';
const FUSION_18 =
  '/src/assets/images/fusion_sheet_elite_combos_2_1796852709857.jpg';

const EXACT_19 =
  '/src/assets/images/fusion_sheet_exact_pairs_1_1796853599442.jpg';
const EXACT_20 =
  '/src/assets/images/fusion_sheet_exact_pairs_2_1796853599109.jpg';
const EXACT_21 =
  '/src/assets/images/fusion_sheet_exact_pairs_3_1796853600616.jpg';
const EXACT_22 =
  '/src/assets/images/fusion_sheet_exact_pairs_4_1796853600916.jpg';
const EXACT_23 =
  '/src/assets/images/fusion_sheet_exact_pairs_5_1796853601885.jpg';
const EXACT_24 =
  '/src/assets/images/fusion_sheet_exact_pairs_6_1796853602590.jpg';
const EXACT_25 =
  '/src/assets/images/fusion_sheet_exact_pairs_7_1796854000694.jpg';
const EXACT_26 =
  '/src/assets/images/fusion_sheet_exact_pairs_8_1796866924818.jpg';
const EXACT_27 =
  '/src/assets/images/fusion_sheet_exact_pairs_9_1796866925890.jpg';
const EXACT_28 =
  '/src/assets/images/fusion_sheet_exact_pairs_10_1796866924823.jpg';
const EXACT_29 =
  '/src/assets/images/fusion_sheet_exact_pairs_11_1796866924872.jpg';
const PANTHER_DRAKE_FIXED =
  '/src/assets/images/chimera_panther_drake_v2_1796868159682.jpg';
const HYDRA_PHOENIX_FIXED =
  '/src/assets/images/chimera_hydra_phoenix_fixed_1796868159369.jpg';
const VALKYRIE_GOBLIN_CLEAN =
  '/src/assets/images/valkyrie_plus_goblin_clean_1797107035894.jpg';
const SENTINEL_BAT_CLEAN =
  '/src/assets/images/sentinel_plus_bat_clean_1797107036031.jpg';
const PANTHER_LICH_CLEAN =
  '/src/assets/images/panther_plus_lich_clean_1797107035815.jpg';
const LYNX_GOBLIN_CLEAN =
  '/src/assets/images/lynx_plus_goblin_clean_1797107036890.jpg';
const LYNX_TORTOISE_CLEAN =
  '/src/assets/images/lynx_plus_tortoise_clean_1797107037733.jpg';
const LYNX_DRAKE_CLEAN =
  '/src/assets/images/lynx_plus_drake_clean_1797107038200.jpg';
const SENTINEL_TREANT_CLEAN =
  '/src/assets/images/sentinel_treant_clean_1797109474680.jpg';
const GOLEM_CYCLOPS_CLEAN =
  '/src/assets/images/golem_cyclops_clean_1797111441484.jpg';
const VALKYRIE_PHOENIX_CLEAN =
  '/src/assets/images/valkyrie_phoenix_clean_1797111443454.jpg';
const CHIMERA_TREANT_CLEAN =
  '/src/assets/images/chimera_treant_clean_1797111444575.jpg';
const SERPENT_SHEET_1 =
  '/src/assets/images/fusion_sheet_serpent_1_1797236456884.jpg';
const SERPENT_VALKYR_MIX =
  '/src/assets/images/fusion_sheet_serpent_valkyr_mix_1797236457481.jpg';
const VALKYR_SHEET_2 =
  '/src/assets/images/fusion_sheet_valkyr_2_1797236459735.jpg';
const SERPENT_KRAKEN_SLIMY_CLEAN =
  '/src/assets/images/serpent_kraken_slimy_single_clean.jpg';
const FULL_CLEAN_CROP: SpriteCropRect = { x: 0.01, y: 0.01, w: 0.98, h: 0.98 };

const Q_LINES = {
  tl: { x: 0.015, y: 0.015, w: 0.468, h: 0.468 },
  tr: { x: 0.517, y: 0.015, w: 0.468, h: 0.468 },
  bl: { x: 0.015, y: 0.517, w: 0.468, h: 0.468 },
  br: { x: 0.517, y: 0.517, w: 0.468, h: 0.468 },
};

const Q_CLEAN = {
  tl: { x: 0.005, y: 0.005, w: 0.49, h: 0.49 },
  tr: { x: 0.505, y: 0.005, w: 0.49, h: 0.49 },
  bl: { x: 0.005, y: 0.505, w: 0.49, h: 0.49 },
  br: { x: 0.505, y: 0.505, w: 0.49, h: 0.49 },
};

// Strict 1-to-1 Exact Paired Fusion Catalog — Zero duplicated forms per character, Zero illogical fallbacks!
export const EXACT_FUSIONS: ExactFusionDef[] = [
  // === 1. VOLT FENRIR (گرگ آذرخش) — 9 Exact Unique Forms ===
  {
    id: 'fenrir_plus_drake',
    nameFa: 'گرگ اژدهابال آتشین',
    descriptionFa: 'گرگ آذرخش ترکیب‌شده با بال‌ها و آتش سوزان اژدهای خاکستر',
    baseKey: 'volt_fenrir',
    donorKey: 'ash_drake',
    fullBodyUrl: CHIMERA_1,
    spriteCrop: Q_LINES.tl,
  },
  {
    id: 'fenrir_plus_golem',
    nameFa: 'گرگینه سنگی بال‌دار',
    descriptionFa: 'گرگ آذرخش با زره سنگ بازالت و قدرت سنگین غول',
    baseKey: 'volt_fenrir',
    donorKey: 'basalt_golem',
    fullBodyUrl: SHEET_LEGENDARY,
    spriteCrop: { x: 0.515, y: 0.004, w: 0.475, h: 0.48 },
  },
  {
    id: 'fenrir_plus_phoenix',
    nameFa: 'گرگینه بال‌یخی ققنوس',
    descriptionFa: 'گرگ آذرخش ترکیب‌شده با بال‌های بلورین یخ و تبر یخبندان ققنوس',
    baseKey: 'volt_fenrir',
    donorKey: 'frost_phoenix',
    fullBodyUrl: EXACT_19,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'fenrir_plus_hydra',
    nameFa: 'گرگینه کریستال مرجانی',
    descriptionFa: 'گرگ آذرخش با شانه‌های بلورین و تبر زمردی افعی مرجان',
    baseKey: 'volt_fenrir',
    donorKey: 'coral_hydra',
    fullBodyUrl: CHIMERA_1,
    spriteCrop: Q_LINES.tr,
  },
  {
    id: 'fenrir_plus_boar',
    nameFa: 'گرگ زره پولادین گراز',
    descriptionFa: 'گرگ آذرخش در زره میخ‌دار آهنی و شاخ‌های گراز آهنی',
    baseKey: 'volt_fenrir',
    donorKey: 'iron_boar',
    fullBodyUrl: FUSION_13,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'fenrir_plus_hound',
    nameFa: 'گرگ گدازه‌ای آتشفشان',
    descriptionFa: 'گرگ آذرخش شکافته‌شده با رگه‌های مذاب و یال آتش سگ گدازه',
    baseKey: 'volt_fenrir',
    donorKey: 'magma_hound',
    fullBodyUrl: FUSION_13,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'fenrir_plus_scorpion',
    nameFa: 'گرگ نیش‌دار زهرآگین',
    descriptionFa: 'گرگ آذرخش با زره کیتین و دم نیش‌دار عقرب زهرآگین',
    baseKey: 'volt_fenrir',
    donorKey: 'venom_scorpion',
    fullBodyUrl: FUSION_13,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'fenrir_plus_griffin',
    nameFa: 'گرگ شیردال صاعقه',
    descriptionFa: 'گرگ آذرخش با بال‌های طلایی و تاج رعد شیردال آذرخش',
    baseKey: 'volt_fenrir',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_13,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'fenrir_plus_wraith',
    nameFa: 'گرگ سایه‌ای ابسیدین',
    descriptionFa: 'گرگ آذرخش در زره تاریک و صاعقه بنفش شبح ابسیدین',
    baseKey: 'volt_fenrir',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_8,
    spriteCrop: Q_CLEAN.br,
  },

  // === 2. BASALT GOLEM (غول بازالت) — 8 Exact Unique Forms ===
  {
    id: 'golem_plus_sentinel',
    nameFa: 'غول سپردار رونی',
    descriptionFa: 'غول بازالت مسلح به سپر غول‌پیکر سنگی و زره سرباز سفالین',
    baseKey: 'basalt_golem',
    donorKey: 'clay_sentinel',
    fullBodyUrl: EXACT_19,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'golem_plus_boar',
    nameFa: 'غول پولادین گراز',
    descriptionFa: 'غول بازالت با زره میخ‌دار آهنی، عاج‌های بزرگ و پتک گراز آهنی',
    baseKey: 'basalt_golem',
    donorKey: 'iron_boar',
    fullBodyUrl: EXACT_20,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'golem_plus_wraith',
    nameFa: 'غول سایه و سنگ',
    descriptionFa: 'غول بازالت پوشیده از کلاه‌خود شاخ‌دار و هاله سایه شبح ابسیدین',
    baseKey: 'basalt_golem',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_7,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'golem_plus_drake',
    nameFa: 'غول سنگی بال‌دار',
    descriptionFa: 'غول بازالت با بال‌های عظیم سنگی اژدهای خاکستر و پتک رونی',
    baseKey: 'basalt_golem',
    donorKey: 'ash_drake',
    fullBodyUrl: CHIMERA_2,
    spriteCrop: Q_LINES.tl,
  },
  {
    id: 'golem_plus_hound',
    nameFa: 'غول مذاب آتشفشان',
    descriptionFa: 'غول بازالت با رگه‌های گدازه مذاب و مشت‌های آتشین سگ گدازه',
    baseKey: 'basalt_golem',
    donorKey: 'magma_hound',
    fullBodyUrl: CHIMERA_2,
    spriteCrop: Q_LINES.tr,
  },
  {
    id: 'golem_plus_hydra',
    nameFa: 'غول کریستال مرجانی',
    descriptionFa: 'غول بازالت پوشیده از کریستال‌های فیروزه‌ای افعی مرجان',
    baseKey: 'basalt_golem',
    donorKey: 'coral_hydra',
    fullBodyUrl: FUSION_7,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'golem_plus_cyclops',
    nameFa: 'غول صاعقه تک‌چشم',
    descriptionFa: 'غول بازالت با شاخ‌های رعدآسا، چشم گدازه‌ای سیکلوپ و پتک برقی',
    baseKey: 'basalt_golem',
    donorKey: 'crimson_cyclops',
    fullBodyUrl: GOLEM_CYCLOPS_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'golem_plus_treant',
    nameFa: 'غول خزه و جنگل کهن',
    descriptionFa: 'غول بازالت در همزیستی با خزه، ریشه و بلورهای سبز درخت‌مرد',
    baseKey: 'basalt_golem',
    donorKey: 'emerald_treant',
    fullBodyUrl: FUSION_16,
    spriteCrop: { x: 0.516, y: 0.505, w: 0.479, h: 0.49 },
  },

  // === 3. OBSIDIAN WRAITH (شبح ابسیدین) ===
  {
    id: 'wraith_plus_lich',
    nameFa: 'شبح لیچ جمجمه',
    descriptionFa: 'شبح ابسیدین با تاج شاخ‌دار و عصای جمجمه لیچ طاعون',
    baseKey: 'obsidian_wraith',
    donorKey: 'plague_lich',
    fullBodyUrl: CHIMERA_3,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'wraith_plus_scorpion',
    nameFa: 'شبح نیش‌دار عقرب',
    descriptionFa: 'شبح ابسیدین با چنگال زهرآگین و دم نیش‌دار عقرب',
    baseKey: 'obsidian_wraith',
    donorKey: 'venom_scorpion',
    fullBodyUrl: CHIMERA_4,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'wraith_plus_phoenix',
    nameFa: 'شبح بلورین یخ',
    descriptionFa: 'شبح ابسیدین در زره یخی و بال‌های بلورین ققنوس یخ',
    baseKey: 'obsidian_wraith',
    donorKey: 'frost_phoenix',
    fullBodyUrl: FUSION_16,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'wraith_plus_lion',
    nameFa: 'شبح تاج‌دار خورشید',
    descriptionFa: 'شبح ابسیدین در زره زرین و شمشیرهای شعله‌ور لئون',
    baseKey: 'obsidian_wraith',
    donorKey: 'solar_lion',
    fullBodyUrl: FUSION_16,
    spriteCrop: { x: 0.532, y: 0.005, w: 0.463, h: 0.49 },
  },

  // === 4. CORAL HYDRA (افعی مرجان) — 7 Exact Unique Forms ===
  {
    id: 'hydra_plus_drake',
    nameFa: 'افعی اژدهابال مرجانی',
    descriptionFa: 'افعی مرجان ترکیب‌شده با بال‌های اژدهای خاکستر و دو نیزه',
    baseKey: 'coral_hydra',
    donorKey: 'ash_drake',
    fullBodyUrl: CHIMERA_2,
    spriteCrop: Q_LINES.bl,
  },
  {
    id: 'hydra_plus_kraken',
    nameFa: 'افعی اختاپوسی ژرفا',
    descriptionFa: 'افعی مرجان با شاخک‌های اقیانوسی اختاپوس ژرفا و گوی آب',
    baseKey: 'coral_hydra',
    donorKey: 'abyss_kraken',
    fullBodyUrl: CHIMERA_2,
    spriteCrop: Q_LINES.br,
  },
  {
    id: 'hydra_plus_wraith',
    nameFa: 'افعی سایه ابسیدین',
    descriptionFa: 'افعی مرجان در زره بنفش شبح ابسیدین با بال‌های شب',
    baseKey: 'coral_hydra',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_14,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'hydra_plus_griffin',
    nameFa: 'افعی طوفان آذرخش',
    descriptionFa: 'افعی مرجان با باله‌های برقی طلایی و نیزه صاعقه شیردال',
    baseKey: 'coral_hydra',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_14,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'hydra_plus_hound',
    nameFa: 'افعی گدازه‌ای آتشفشان',
    descriptionFa: 'افعی مرجان با فلس آتشفشانی و نیزه مذاب سگ گدازه',
    baseKey: 'coral_hydra',
    donorKey: 'magma_hound',
    fullBodyUrl: FUSION_14,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'hydra_plus_phoenix',
    nameFa: 'افعی بال‌یخی اقیانوس',
    descriptionFa: 'افعی مرجان با بال‌های بلورین و نیزه یخبندان ققنوس یخ',
    baseKey: 'coral_hydra',
    donorKey: 'frost_phoenix',
    fullBodyUrl: HYDRA_PHOENIX_FIXED,
    spriteCrop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
  },

  // === 5. ASH DRAKE (اژدهای خاکستر) ===
  {
    id: 'drake_plus_boar',
    nameFa: 'اژدهای زره پولادین',
    descriptionFa: 'اژدهای خاکستر پوشیده در زره سنگین پولادین گراز آهنی',
    baseKey: 'ash_drake',
    donorKey: 'iron_boar',
    fullBodyUrl: CHIMERA_1,
    spriteCrop: Q_LINES.br,
  },
  {
    id: 'drake_plus_wraith',
    nameFa: 'اژدهای سایه و کسوف',
    descriptionFa: 'اژدهای خاکستر با کالبد ابسیدین و نفس بنفش شبح',
    baseKey: 'ash_drake',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_15,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'drake_plus_griffin',
    nameFa: 'اژدهای طوفان رعد',
    descriptionFa: 'اژدهای خاکستر با بال‌های برقی و شاخ صاعقه شیردال آذرخش',
    baseKey: 'ash_drake',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_15,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'drake_plus_scorpion',
    nameFa: 'اژدهای سمی و نیش‌دار',
    descriptionFa: 'اژدهای خاکستر با فلس زمردی و دم نیش‌دار عقرب زهرآگین',
    baseKey: 'ash_drake',
    donorKey: 'venom_scorpion',
    fullBodyUrl: FUSION_15,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'drake_plus_lion',
    nameFa: 'اژدهای تاج‌خورشید زرین',
    descriptionFa: 'اژدهای خاکستر با تاج خورشید و بال‌های طلایی لئون',
    baseKey: 'ash_drake',
    donorKey: 'solar_lion',
    fullBodyUrl: EXACT_19,
    spriteCrop: Q_CLEAN.bl,
  },

  // === 6. LEON (لئون) — 5 Exact Unique Forms ===
  {
    id: 'lion_plus_griffin',
    nameFa: 'شیر بال‌خورشید شیردال',
    descriptionFa: 'لئون با بال‌های طلایی شیردال و دو شمشیر شعله‌ور',
    baseKey: 'solar_lion',
    donorKey: 'thunder_griffin',
    fullBodyUrl: CHIMERA_3,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'lion_plus_golem',
    nameFa: 'شیر سنگی تاج‌دار',
    descriptionFa: 'لئون با زره سنگی بازالت و شمشیرهای سنگ‌شکن',
    baseKey: 'solar_lion',
    donorKey: 'basalt_golem',
    fullBodyUrl: CHIMERA_3,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'lion_plus_phoenix',
    nameFa: 'شیر بلورین یخ و خورشید',
    descriptionFa: 'لئون در زره یخ و طلا با دو شمشیر ققنوس یخ',
    baseKey: 'solar_lion',
    donorKey: 'frost_phoenix',
    fullBodyUrl: FUSION_15,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'lion_plus_imp',
    nameFa: 'شیر دوزخی شاخ‌دار',
    descriptionFa: 'لئون با شاخ‌های اهریمنی و شمشیر گدازه‌ای شراره',
    baseKey: 'solar_lion',
    donorKey: 'pyro_imp',
    fullBodyUrl: EXACT_20,
    spriteCrop: Q_CLEAN.bl,
  },

  // === 7. FROST PHOENIX (ققنوس یخ) ===
  {
    id: 'phoenix_plus_drake',
    nameFa: 'ققنوس دوگانه یخ و آتش',
    descriptionFa: 'ققنوس یخ ترکیب‌شده با بال و شعله‌های گدازه‌ای اژدهای خاکستر',
    baseKey: 'frost_phoenix',
    donorKey: 'ash_drake',
    fullBodyUrl: FUSION_7,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'phoenix_plus_bat',
    nameFa: 'ققنوس کسوف تاریک',
    descriptionFa: 'ققنوس یخ ترکیب‌شده با پرهای سایه و بال‌های خفاش خون‌آشام',
    baseKey: 'frost_phoenix',
    donorKey: 'shadow_bat',
    fullBodyUrl: FUSION_8,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'phoenix_plus_tortoise',
    nameFa: 'ققنوس لاک‌بلورین یخ',
    descriptionFa: 'ققنوس یخ مجهز به سینه و سپر کریستال زمردی لاک‌پشت',
    baseKey: 'frost_phoenix',
    donorKey: 'crystal_tortoise',
    fullBodyUrl: EXACT_20,
    spriteCrop: Q_CLEAN.br,
  },

  // === 8. IRON BOAR (گراز آهنی) ===
  {
    id: 'boar_plus_griffin',
    nameFa: 'گراز پولادین صاعقه',
    descriptionFa: 'گراز آهنی با شاخ‌های طلایی آذرخش و گرز برقی شیردال',
    baseKey: 'iron_boar',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_12,
    spriteCrop: { x: 0.005, y: 0.005, w: 0.544, h: 0.49 },
  },
  {
    id: 'boar_plus_phoenix',
    nameFa: 'گراز پولادین یخ',
    descriptionFa: 'گراز آهنی پوشیده از شاخک‌های یخبندان ققنوس یخ',
    baseKey: 'iron_boar',
    donorKey: 'frost_phoenix',
    fullBodyUrl: FUSION_17,
    spriteCrop: Q_CLEAN.tl,
  },

  // === 9. VENOM SCORPION (عقرب زهرآگین) ===
  {
    id: 'scorpion_plus_hound',
    nameFa: 'عقرب گدازه‌ای آتشفشان',
    descriptionFa: 'عقرب زهرآگین با پوسته مذاب و چنگال‌های سگ گدازه',
    baseKey: 'venom_scorpion',
    donorKey: 'magma_hound',
    fullBodyUrl: CHIMERA_4,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'scorpion_plus_griffin',
    nameFa: 'عقرب صاعقه آذرخش',
    descriptionFa: 'عقرب زهرآگین با زره لاجوردی و نیش برقی شیردال آذرخش',
    baseKey: 'venom_scorpion',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_17,
    spriteCrop: { x: 0.516, y: 0.005, w: 0.479, h: 0.49 },
  },
  {
    id: 'scorpion_plus_tortoise',
    nameFa: 'عقرب زره کریستال',
    descriptionFa: 'عقرب زهرآگین پوشیده در صفحات زمردین لاک‌پشت کریستال',
    baseKey: 'venom_scorpion',
    donorKey: 'crystal_tortoise',
    fullBodyUrl: EXACT_21,
    spriteCrop: Q_CLEAN.tr,
  },

  // === 10. PLAGUE LICH (لیچ طاعون) — 4 Exact Unique Forms ===
  {
    id: 'lich_plus_phoenix',
    nameFa: 'لیچ یخ‌بسته بال‌دار',
    descriptionFa: 'لیچ طاعون با زره یخی و بال‌های بلورین ققنوس یخ',
    baseKey: 'plague_lich',
    donorKey: 'frost_phoenix',
    fullBodyUrl: FUSION_8,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'lich_plus_drake',
    nameFa: 'لیچ اژدهابال دوزخ',
    descriptionFa: 'لیچ طاعون با بال‌های آتشین و پوسته اژدهای خاکستر',
    baseKey: 'plague_lich',
    donorKey: 'ash_drake',
    fullBodyUrl: FUSION_8,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'lich_plus_griffin',
    nameFa: 'لیچ طوفان و صاعقه',
    descriptionFa: 'لیچ طاعون با ردای آذرخش و عصای جمجمه شیردال',
    baseKey: 'plague_lich',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_18,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'lich_plus_golem',
    nameFa: 'لیچ سنگ‌تنه گورستان',
    descriptionFa: 'لیچ طاعون با زره صخره‌ای غول بازالت و عصای سنگی جمجمه',
    baseKey: 'plague_lich',
    donorKey: 'basalt_golem',
    fullBodyUrl: EXACT_21,
    spriteCrop: Q_CLEAN.tl,
  },

  // === 11. BOSS CHIMERA (کیمرای تاج‌دار) — 5 Exact Unique Forms ===
  {
    id: 'chimera_plus_lion',
    nameFa: 'امپراتور کبیر کیمرا',
    descriptionFa: 'کیمرای تاج‌دار با بال دوگانه آتش و تاج زرین لئون',
    baseKey: 'boss_chimera',
    donorKey: 'solar_lion',
    fullBodyUrl: CHIMERA_6,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'chimera_plus_wraith',
    nameFa: 'شوالیه سایه‌ای کیمرا',
    descriptionFa: 'کیمرای تاج‌دار با بال‌های شب و زره شبح ابسیدین',
    baseKey: 'boss_chimera',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: SHEET_LEGENDARY,
    spriteCrop: Q_LINES.br,
  },
  {
    id: 'chimera_plus_tortoise',
    nameFa: 'کیمرای الماس‌زره',
    descriptionFa: 'کیمرای تاج‌دار در زره درخشان لاک‌پشت کریستال و شمشیرهای منشوری',
    baseKey: 'boss_chimera',
    donorKey: 'crystal_tortoise',
    fullBodyUrl: EXACT_24,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'chimera_plus_drake',
    nameFa: 'کیمرای اژدهابال دوزخ',
    descriptionFa: 'کیمرای تاج‌دار با بال‌های عظیم گدازه و شمشیر آتشین اژدهای خاکستر',
    baseKey: 'boss_chimera',
    donorKey: 'ash_drake',
    fullBodyUrl: EXACT_25,
    spriteCrop: Q_LINES.tl,
  },
  {
    id: 'chimera_plus_griffin',
    nameFa: 'کیمرای شیردال طوفان',
    descriptionFa: 'کیمرای تاج‌دار در زره رعدآسا با تبر طوفان و بال‌های شیردال آذرخش',
    baseKey: 'boss_chimera',
    donorKey: 'thunder_griffin',
    fullBodyUrl: EXACT_25,
    spriteCrop: Q_LINES.tr,
  },

  // === 12. PYRO IMP (شراره اهریمنی) — 3 Exact Unique Forms ===
  {
    id: 'imp_plus_drake',
    nameFa: 'شراره اهریمن بال‌دار',
    descriptionFa: 'شراره اهریمنی با بال‌های اژدهای خاکستر و دو شمشیر آتش',
    baseKey: 'pyro_imp',
    donorKey: 'ash_drake',
    fullBodyUrl: CHIMERA_6,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'imp_plus_fenrir',
    nameFa: 'اهریمن گرگ‌صاعقه',
    descriptionFa: 'شراره اهریمنی با یال برقی و دندان‌های گرگ آذرخش',
    baseKey: 'pyro_imp',
    donorKey: 'volt_fenrir',
    fullBodyUrl: FUSION_12,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'imp_plus_lich',
    nameFa: 'اهریمن جمجمه دوزخ',
    descriptionFa: 'شراره اهریمنی با نقاب جمجمه و عصای نفرین لیچ طاعون',
    baseKey: 'pyro_imp',
    donorKey: 'plague_lich',
    fullBodyUrl: EXACT_23,
    spriteCrop: Q_CLEAN.bl,
  },

  // === 13. VOLT LYNX (وشق صاعقه) — 4 Exact Unique Forms ===
  {
    id: 'lynx_plus_drake',
    nameFa: 'وشق بال‌آتش طوفان',
    descriptionFa: 'وشق صاعقه با بال‌های آتشین اژدهای خاکستر و دم شعله‌ور',
    baseKey: 'volt_lynx',
    donorKey: 'ash_drake',
    fullBodyUrl: LYNX_DRAKE_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'lynx_plus_tortoise',
    nameFa: 'وشق زره کریستالی',
    descriptionFa: 'وشق صاعقه با تیغه‌های کریستالی لاک‌پشت و پنجه‌های بلورین',
    baseKey: 'volt_lynx',
    donorKey: 'crystal_tortoise',
    fullBodyUrl: LYNX_TORTOISE_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'lynx_plus_panther',
    nameFa: 'وشق یال‌صاعقه کسوف',
    descriptionFa: 'وشق صاعقه با کالبد تاریک پلنگ کسوف و یال درخشان رعد',
    baseKey: 'volt_lynx',
    donorKey: 'eclipse_panther',
    fullBodyUrl: CHIMERA_5,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'lynx_plus_fenrir',
    nameFa: 'وشق آلفای طوفان',
    descriptionFa: 'وشق صاعقه ترکیب‌شده با هیکل نیرومند و پنجه‌های گرگ آذرخش',
    baseKey: 'volt_lynx',
    donorKey: 'volt_fenrir',
    fullBodyUrl: EXACT_23,
    spriteCrop: { x: 0.005, y: 0.005, w: 0.49, h: 0.486 },
  },

  // === 14. CLAY SENTINEL (سرباز سفالین) — 3 Exact Unique Forms ===
  {
    id: 'sentinel_plus_boar',
    nameFa: 'سرباز سنگ و پولاد',
    descriptionFa: 'سرباز سفالین با زره میخ‌دار گراز آهنی و پتک رونی',
    baseKey: 'clay_sentinel',
    donorKey: 'iron_boar',
    fullBodyUrl: CHIMERA_6,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'sentinel_plus_phoenix',
    nameFa: 'سرباز بلور و یخ',
    descriptionFa: 'سرباز سفالین با زره یخی ققنوس و سپر بلورین',
    baseKey: 'clay_sentinel',
    donorKey: 'frost_phoenix',
    fullBodyUrl: FUSION_12,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'sentinel_plus_wraith',
    nameFa: 'سرباز ابسیدین سایه',
    descriptionFa: 'سرباز سفالین با سپر جادویی بنفش و کلاه‌خود شبح ابسیدین',
    baseKey: 'clay_sentinel',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: EXACT_23,
    spriteCrop: Q_CLEAN.br,
  },

  // === 15. TIDE GOBLIN (جادوگر باتلاق) — 3 Exact Unique Forms ===
  {
    id: 'goblin_plus_kraken',
    nameFa: 'جادوگر اختاپوسی',
    descriptionFa: 'جادوگر باتلاق با پاهای اختاپوس ژرفا و گوی اقیانوس',
    baseKey: 'tide_goblin',
    donorKey: 'abyss_kraken',
    fullBodyUrl: CHIMERA_6,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'goblin_plus_imp',
    nameFa: 'جادوگر بخار و گدازه',
    descriptionFa: 'جادوگر باتلاق با شاخ آتشین و عصای گدازه‌ای شراره اهریمنی',
    baseKey: 'tide_goblin',
    donorKey: 'pyro_imp',
    fullBodyUrl: FUSION_12,
    spriteCrop: { x: 0.549, y: 0.005, w: 0.446, h: 0.49 },
  },
  {
    id: 'goblin_plus_hydra',
    nameFa: 'جادوگر مرجان سه‌شاخ',
    descriptionFa: 'جادوگر باتلاق در زره مرجانی و نیزه سه‌شاخ افعی مرجان',
    baseKey: 'tide_goblin',
    donorKey: 'coral_hydra',
    fullBodyUrl: EXACT_24,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'goblin_plus_golem',
    nameFa: 'جادوگر سنگی بازالت',
    descriptionFa: 'جادوگر باتلاق پوشیده در دستکش‌های صخره‌ای غول بازالت و عصای رونی',
    baseKey: 'tide_goblin',
    donorKey: 'basalt_golem',
    fullBodyUrl: EXACT_25,
    spriteCrop: Q_LINES.br,
  },

  // === 16. SHADOW BAT (خفاش خون‌آشام) ===
  {
    id: 'bat_plus_panther',
    nameFa: 'خفاش کسوف ستاره‌ای',
    descriptionFa: 'خفاش خون‌آشام با کالبد پلنگ کسوف و پنجه‌های شب',
    baseKey: 'shadow_bat',
    donorKey: 'eclipse_panther',
    fullBodyUrl: CHIMERA_5,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'bat_plus_cyclops',
    nameFa: 'خفاش خون‌آشام شاخ‌دار',
    descriptionFa: 'خفاش خون‌آشام با هیکل تنومند و شاخ‌های سیکلوپ خشمگین',
    baseKey: 'shadow_bat',
    donorKey: 'crimson_cyclops',
    fullBodyUrl: FUSION_11,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'bat_plus_wraith',
    nameFa: 'خفاش شبح خنجردار',
    descriptionFa: 'خفاش خون‌آشام با شنل و خنجرهای سایه‌ای شبح ابسیدین',
    baseKey: 'shadow_bat',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: EXACT_24,
    spriteCrop: Q_CLEAN.tl,
  },

  // === 17. MAGMA HOUND (سگ گدازه) ===
  {
    id: 'hound_plus_drake',
    nameFa: 'سگ گدازه بال‌دار',
    descriptionFa: 'سگ گدازه با بال‌های آتشین اژدهای خاکستر',
    baseKey: 'magma_hound',
    donorKey: 'ash_drake',
    fullBodyUrl: FUSION_9,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'hound_plus_wraith',
    nameFa: 'سگ گدازه سایه',
    descriptionFa: 'سگ گدازه با زره ابسیدین شبح و شعله‌های بنفش',
    baseKey: 'magma_hound',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_18,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'hound_plus_cyclops',
    nameFa: 'سگ گدازه تک‌چشم شاخ‌دار',
    descriptionFa: 'سگ گدازه با چشم آتشین و شاخ‌های عظیم سیکلوپ خشمگین',
    baseKey: 'magma_hound',
    donorKey: 'crimson_cyclops',
    fullBodyUrl: EXACT_22,
    spriteCrop: Q_CLEAN.br,
  },

  // === 18. STORM VALKYRIE (والکیری رعد) — 4 Exact Unique Forms ===
  {
    id: 'valkyrie_plus_phoenix',
    nameFa: 'والکیری ققنوس یخ',
    descriptionFa: 'والکیری رعد با بال‌های بلورین ققنوس یخ و نیزه یخبندان',
    baseKey: 'storm_valkyrie',
    donorKey: 'frost_phoenix',
    fullBodyUrl: VALKYRIE_PHOENIX_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'valkyrie_plus_drake',
    nameFa: 'والکیری بال‌اژدهای آتشین',
    descriptionFa: 'والکیری رعد در زره فلس اژدهای خاکستر با نیزه آذرخش و آتش',
    baseKey: 'storm_valkyrie',
    donorKey: 'ash_drake',
    fullBodyUrl: FUSION_11,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'valkyrie_plus_wraith',
    nameFa: 'والکیری سایه‌های شب',
    descriptionFa: 'والکیری رعد در زره بنفش شبح ابسیدین با بال‌های تاریک',
    baseKey: 'storm_valkyrie',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_17,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'valkyrie_plus_griffin',
    nameFa: 'والکیری شیردال زرین',
    descriptionFa: 'والکیری رعد با بال‌های طلایی و سپر رعدآسای شیردال',
    baseKey: 'storm_valkyrie',
    donorKey: 'thunder_griffin',
    fullBodyUrl: EXACT_21,
    spriteCrop: Q_CLEAN.br,
  },

  // === 19. CRYSTAL TORTOISE (لاک‌پشت کریستال) — 3 Exact Unique Forms ===
  {
    id: 'tortoise_plus_hound',
    nameFa: 'لاک‌پشت آتشفشان کریستال',
    descriptionFa: 'لاک‌پشت کریستال با لاک آتشفشانی و بلورهای مذاب سگ گدازه',
    baseKey: 'crystal_tortoise',
    donorKey: 'magma_hound',
    fullBodyUrl: FUSION_9,
    spriteCrop: { x: 0.005, y: 0.505, w: 0.455, h: 0.49 },
  },
  {
    id: 'tortoise_plus_griffin',
    nameFa: 'لاک‌پشت بال‌صاعقه',
    descriptionFa: 'لاک‌پشت کریستال با بال‌های طلایی و شاخ صاعقه شیردال',
    baseKey: 'crystal_tortoise',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_9,
    spriteCrop: { x: 0.465, y: 0.505, w: 0.53, h: 0.49 },
  },
  {
    id: 'tortoise_plus_treant',
    nameFa: 'لاک‌پشت کریستال جنگل',
    descriptionFa: 'لاک‌پشت کریستال آمیخته با ریشه‌ها و بلورهای درخت‌مرد کهن',
    baseKey: 'crystal_tortoise',
    donorKey: 'emerald_treant',
    fullBodyUrl: CHIMERA_5,
    spriteCrop: Q_CLEAN.br,
  },

  // === 20. ABYSS KRAKEN (اختاپوس ژرفا) — 5 Exact Unique Forms ===
  {
    id: 'kraken_plus_wraith',
    nameFa: 'اختاپوس سایه‌های ژرفا',
    descriptionFa: 'اختاپوس ژرفا با زره ابسیدین و شاخک‌های سایه‌ای شبح',
    baseKey: 'abyss_kraken',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_10,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'kraken_plus_griffin',
    nameFa: 'اختاپوس طوفان رعد',
    descriptionFa: 'اختاپوس ژرفا با بال‌های برقی و منقار شیردال آذرخش',
    baseKey: 'abyss_kraken',
    donorKey: 'thunder_griffin',
    fullBodyUrl: FUSION_10,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'kraken_plus_hound',
    nameFa: 'اختاپوس گدازه‌ای آتشفشان',
    descriptionFa: 'اختاپوس ژرفا با بازوهای مذاب و زره آتشفشانی سگ گدازه',
    baseKey: 'abyss_kraken',
    donorKey: 'magma_hound',
    fullBodyUrl: FUSION_18,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'kraken_plus_phoenix',
    nameFa: 'اختاپوس یخبندان ژرفا',
    descriptionFa: 'اختاپوس ژرفا با باله‌های یخ‌زده و گوی بلورین ققنوس یخ',
    baseKey: 'abyss_kraken',
    donorKey: 'frost_phoenix',
    fullBodyUrl: EXACT_22,
    spriteCrop: Q_CLEAN.bl,
  },

  // === 21. ECLIPSE PANTHER (پلنگ کسوف) ===
  {
    id: 'panther_plus_drake',
    nameFa: 'پلنگ اژدهابال کسوف',
    descriptionFa: 'پلنگ کسوف با بال‌های اژدها و دم شعله‌ور بنفش',
    baseKey: 'eclipse_panther',
    donorKey: 'ash_drake',
    fullBodyUrl: PANTHER_DRAKE_FIXED,
    spriteCrop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 },
  },
  {
    id: 'panther_plus_wraith',
    nameFa: 'پلنگ سایه‌ای ابسیدین',
    descriptionFa: 'پلنگ کسوف در زره تیغ‌دار ابسیدین و دو خنجر بنفش شبح',
    baseKey: 'eclipse_panther',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: EXACT_25,
    spriteCrop: Q_LINES.bl,
  },

  // === 22. CRIMSON CYCLOPS (سیکلوپ خشمگین) ===
  {
    id: 'cyclops_plus_fenrir',
    nameFa: 'سیکلوپ شاخ‌صاعقه',
    descriptionFa: 'سیکلوپ خشمگین با شاخ‌های طلایی آذرخش و گرز گرگ صاعقه',
    baseKey: 'crimson_cyclops',
    donorKey: 'volt_fenrir',
    fullBodyUrl: CHIMERA_4,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'cyclops_plus_boar',
    nameFa: 'سیکلوپ زره پولادین',
    descriptionFa: 'سیکلوپ خشمگین با زره میخ‌دار گراز آهنی و پتک سنگین',
    baseKey: 'crimson_cyclops',
    donorKey: 'iron_boar',
    fullBodyUrl: CHIMERA_4,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'cyclops_plus_wraith',
    nameFa: 'سیکلوپ سایه و شب',
    descriptionFa: 'سیکلوپ خشمگین در زره ابسیدین شبح و چشم لیزری بنفش',
    baseKey: 'crimson_cyclops',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_17,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'cyclops_plus_drake',
    nameFa: 'سیکلوپ اژدهابال دوزخ',
    descriptionFa: 'سیکلوپ خشمگین با بال‌های آتشین اژدهای خاکستر و گرز گدازه',
    baseKey: 'crimson_cyclops',
    donorKey: 'ash_drake',
    fullBodyUrl: EXACT_21,
    spriteCrop: Q_CLEAN.bl,
  },

  // === 23. THUNDER GRIFFIN (شیردال آذرخش) ===
  {
    id: 'griffin_plus_phoenix',
    nameFa: 'شیردال یخ و آذرخش',
    descriptionFa: 'شیردال آذرخش با زره بلورین و پرهای یخی ققنوس یخ',
    baseKey: 'thunder_griffin',
    donorKey: 'frost_phoenix',
    fullBodyUrl: FUSION_10,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'griffin_plus_wraith',
    nameFa: 'شیردال کسوف تاریک',
    descriptionFa: 'شیردال آذرخش با زره ابسیدین و پنجه‌های شبح',
    baseKey: 'thunder_griffin',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_10,
    spriteCrop: Q_CLEAN.br,
  },

  // === 24. EMERALD TREANT (درخت‌مرد کهن) ===
  {
    id: 'treant_plus_imp',
    nameFa: 'درخت‌مرد شعله‌ور',
    descriptionFa: 'درخت‌مرد کهن با قلب گدازه و آتش شراره اهریمنی',
    baseKey: 'emerald_treant',
    donorKey: 'pyro_imp',
    fullBodyUrl: CHIMERA_5,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'treant_plus_wraith',
    nameFa: 'درخت‌مرد سایه و شب',
    descriptionFa: 'درخت‌مرد کهن با چوب تاریک و برگ‌های بنفش شبح ابسیدین',
    baseKey: 'emerald_treant',
    donorKey: 'obsidian_wraith',
    fullBodyUrl: FUSION_18,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'treant_plus_hydra',
    nameFa: 'درخت‌مرد مرجانی اقیانوس',
    descriptionFa: 'درخت‌مرد کهن پوشیده از شاخه‌های مرجان و نیزه سه‌شاخ افعی',
    baseKey: 'emerald_treant',
    donorKey: 'coral_hydra',
    fullBodyUrl: EXACT_22,
    spriteCrop: Q_CLEAN.tr,
  },

  // === NEW EXPANSION FUSIONS FOR LOW-COUNT HEROES (16 Exact Unique Forms) ===
  {
    id: 'sentinel_plus_valkyrie',
    nameFa: 'سرباز بال‌دار والکیری',
    descriptionFa: 'سرباز سفالین در زره برنز-فیروزه‌ای با بال‌های طوفان، سپر رونی و نیزه آذرخش والکیری',
    baseKey: 'clay_sentinel',
    donorKey: 'storm_valkyrie',
    fullBodyUrl: EXACT_26,
    spriteCrop: Q_LINES.tl,
  },
  {
    id: 'lynx_plus_valkyrie',
    nameFa: 'وشق بال‌زرین صاعقه',
    descriptionFa: 'وشق صاعقه با بال‌های زرین والکیری، زره شانه طلایی و رعد آبی پرشتاب',
    baseKey: 'volt_lynx',
    donorKey: 'storm_valkyrie',
    fullBodyUrl: EXACT_26,
    spriteCrop: Q_LINES.tr,
  },
  {
    id: 'panther_plus_scorpion',
    nameFa: 'پلنگ کسوف زهرآگین',
    descriptionFa: 'پلنگ کسوف در زره ابسیدین با چشمان سمی و دم نیش‌دار عقرب زهرآگین',
    baseKey: 'eclipse_panther',
    donorKey: 'venom_scorpion',
    fullBodyUrl: EXACT_26,
    spriteCrop: Q_LINES.bl,
  },
  {
    id: 'bat_plus_goblin',
    nameFa: 'شمن بال‌خفاشی تالاب',
    descriptionFa: 'ترکیب جادوگر باتلاق و خفاش خون‌آشام با بال‌های تاریک و عصای گرداب فیروزه‌ای',
    baseKey: 'shadow_bat',
    donorKey: 'tide_goblin',
    fullBodyUrl: EXACT_26,
    spriteCrop: Q_LINES.br,
  },
  {
    id: 'sentinel_plus_treant',
    nameFa: 'نگهبان جنگل کهن',
    descriptionFa: 'سرباز سفالین روییده از تنه درخت‌مرد، کریستال‌های زمردی، سپر خزه‌دار و پتک ریشه‌ای',
    baseKey: 'clay_sentinel',
    donorKey: 'emerald_treant',
    fullBodyUrl: SENTINEL_TREANT_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'panther_plus_lich',
    nameFa: 'پلنگ جمجمه نفرین',
    descriptionFa: 'پلنگ کسوف با کلاه‌خود استخوانی لیچ طاعون، قفسه زره سمی و پنجه‌های سایه',
    baseKey: 'eclipse_panther',
    donorKey: 'plague_lich',
    fullBodyUrl: PANTHER_LICH_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'bat_plus_kraken',
    nameFa: 'خفاش ژرفای اقیانوس',
    descriptionFa: 'خفاش خون‌آشام آمیخته با اختاپوس ژرفا، شاخک‌های درخشان و باله‌های آبی',
    baseKey: 'shadow_bat',
    donorKey: 'abyss_kraken',
    fullBodyUrl: EXACT_27,
    spriteCrop: Q_LINES.bl,
  },
  {
    id: 'lynx_plus_goblin',
    nameFa: 'وشق طوفان و موج',
    descriptionFa: 'وشق صاعقه با گردنبند شمنی جادوگر باتلاق، باله‌های آبی و رعد فیروزه‌ای',
    baseKey: 'volt_lynx',
    donorKey: 'tide_goblin',
    fullBodyUrl: LYNX_GOBLIN_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'chimera_plus_treant',
    nameFa: 'امپراتور کیمرا و جنگل',
    descriptionFa: 'امپراتور کیمرا در زره چوب زمردین با شاخ‌های بلورین و بال‌های تیغ‌دار درخت‌مرد',
    baseKey: 'boss_chimera',
    donorKey: 'emerald_treant',
    fullBodyUrl: CHIMERA_TREANT_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'chimera_plus_imp',
    nameFa: 'امپراتور کیمرای دوزخی',
    descriptionFa: 'امپراتور کیمرا آمیخته با آتش شراره اهریمنی و دو خنجر شعله‌ور مذاب',
    baseKey: 'boss_chimera',
    donorKey: 'pyro_imp',
    fullBodyUrl: EXACT_28,
    spriteCrop: Q_LINES.tr,
  },
  {
    id: 'sentinel_plus_bat',
    nameFa: 'گارد گارگویل سایه',
    descriptionFa: 'سرباز سفالین تبدیل‌شده به شوالیه گارگویل با بال‌های سنگی خفاش و تبرزین بنفش',
    baseKey: 'clay_sentinel',
    donorKey: 'shadow_bat',
    fullBodyUrl: SENTINEL_BAT_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'valkyrie_plus_goblin',
    nameFa: 'والکیری سه‌شاخ اقیانوس',
    descriptionFa: 'والکیری رعد با جادوی تالابی جادوگر باتلاق و نیزه سه‌شاخ برقی موج‌ها',
    baseKey: 'storm_valkyrie',
    donorKey: 'tide_goblin',
    fullBodyUrl: VALKYRIE_GOBLIN_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'lynx_plus_chimera',
    nameFa: 'وشق تاج‌دار کیمرا',
    descriptionFa: 'وشق صاعقه آراسته به تاج طلایی، یال زرین و پنجه‌های رعدآسای امپراتور کیمرا',
    baseKey: 'volt_lynx',
    donorKey: 'boss_chimera',
    fullBodyUrl: EXACT_29,
    spriteCrop: Q_LINES.tl,
  },
  {
    id: 'panther_plus_imp',
    nameFa: 'پلنگ شعله‌های دوزخ',
    descriptionFa: 'پلنگ کسوف در شعله‌های سرکش و شاخ‌های منحنی شراره اهریمنی',
    baseKey: 'eclipse_panther',
    donorKey: 'pyro_imp',
    fullBodyUrl: EXACT_29,
    spriteCrop: Q_LINES.tr,
  },
  {
    id: 'valkyrie_plus_treant',
    nameFa: 'والکیری زمردین جنگل',
    descriptionFa: 'والکیری رعد در زره برگ‌های زمردی درخت‌مرد کهن با نیزه و سپر بلورین',
    baseKey: 'storm_valkyrie',
    donorKey: 'emerald_treant',
    fullBodyUrl: EXACT_29,
    spriteCrop: Q_LINES.bl,
  },
  {
    id: 'sentinel_plus_goblin',
    nameFa: 'سرباز مرجانی تالاب',
    descriptionFa: 'سرباز سفالین با زره مرجانی و خزه‌ای جادوگر باتلاق، سپر مروارید و لنگر سنگین',
    baseKey: 'clay_sentinel',
    donorKey: 'tide_goblin',
    fullBodyUrl: EXACT_29,
    spriteCrop: Q_LINES.br,
  },

  // === VOLT SERPENT & PYRO VALKYR EXPANSION (12 Exact Unique Forms) ===
  {
    id: 'serpent_plus_boar',
    nameFa: 'کبرای زره پولادین',
    descriptionFa: 'کبرا طوفان‌زا در زره میخ‌دار آهنی و کلاه‌خود عاج‌دار گراز آهنی با تبرزین برقی سنگین',
    baseKey: 'volt_serpent',
    donorKey: 'iron_boar',
    fullBodyUrl: SERPENT_SHEET_1,
    spriteCrop: { x: 0.01, y: 0.01, w: 0.48, h: 0.48 },
  },
  {
    id: 'serpent_plus_kraken',
    nameFa: 'کبرای ژرفای اقیانوس',
    descriptionFa: 'کبرا طوفان‌زا آمیخته با شاخک‌های درخشان اختاپوس ژرفا، زره مرجانی و نیزه‌های لزج و زهرآلود اعماق',
    baseKey: 'volt_serpent',
    donorKey: 'abyss_kraken',
    fullBodyUrl: SERPENT_KRAKEN_SLIMY_CLEAN,
    spriteCrop: FULL_CLEAN_CROP,
  },
  {
    id: 'serpent_plus_scorpion',
    nameFa: 'کبرای نیش زهرآگین',
    descriptionFa: 'کبرا طوفان‌زا با زره کیتین زمردی، دم نیش‌دار عقرب زهرآگین و دو نیزه سمی رعدآسا',
    baseKey: 'volt_serpent',
    donorKey: 'venom_scorpion',
    fullBodyUrl: SERPENT_SHEET_1,
    spriteCrop: { x: 0.01, y: 0.51, w: 0.48, h: 0.48 },
  },
  {
    id: 'serpent_plus_panther',
    nameFa: 'کبرای کسوف سایه',
    descriptionFa: 'کبرا طوفان‌زا در پیوند با پلنگ کسوف، زره ابسیدین سایه‌دار و نیزه هلالی آذرخش بنفش',
    baseKey: 'volt_serpent',
    donorKey: 'eclipse_panther',
    fullBodyUrl: SERPENT_SHEET_1,
    spriteCrop: { x: 0.51, y: 0.51, w: 0.48, h: 0.48 },
  },
  {
    id: 'serpent_plus_lion',
    nameFa: 'کبرای تاج خورشید',
    descriptionFa: 'کبرا طوفان‌زا آراسته به یال شعله‌ور، تاج زرین لئون و نیزه خورشید و رعد اسطوره‌ای',
    baseKey: 'volt_serpent',
    donorKey: 'solar_lion',
    fullBodyUrl: SERPENT_VALKYR_MIX,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'serpent_plus_valkyr',
    nameFa: 'شوالیه کبرای ققنوس',
    descriptionFa: 'پیوند کبرا طوفان‌زا و شوالیه ققنوس خاکستر با زره اژدها، شمشیر آذرخش‌سوز و سپر ققنوس',
    baseKey: 'volt_serpent',
    donorKey: 'pyro_valkyr',
    fullBodyUrl: SERPENT_VALKYR_MIX,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'valkyr_plus_tortoise',
    nameFa: 'شوالیه ققنوس کریستال',
    descriptionFa: 'شوالیه ققنوس خاکستر در زره بلورین لاک‌پشت کریستال با سپر عظیم فیروزه‌ای و تیغه مذاب',
    baseKey: 'pyro_valkyr',
    donorKey: 'crystal_tortoise',
    fullBodyUrl: SERPENT_VALKYR_MIX,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'valkyr_plus_lich',
    nameFa: 'شوالیه استخوانی نفرین',
    descriptionFa: 'شوالیه ققنوس خاکستر با کلاه‌خود جمجمه شعله‌ور لیچ طاعون، ردای سایه و شمشیر رونی سبز',
    baseKey: 'pyro_valkyr',
    donorKey: 'plague_lich',
    fullBodyUrl: SERPENT_VALKYR_MIX,
    spriteCrop: Q_CLEAN.br,
  },
  {
    id: 'valkyr_plus_lynx',
    nameFa: 'شوالیه وشق صاعقه',
    descriptionFa: 'شوالیه ققنوس خاکستر آمیخته با چابکی وشق صاعقه، شنل رعدآتشین و شمشیر برق‌آسا',
    baseKey: 'pyro_valkyr',
    donorKey: 'volt_lynx',
    fullBodyUrl: VALKYR_SHEET_2,
    spriteCrop: Q_CLEAN.tl,
  },
  {
    id: 'valkyr_plus_bat',
    nameFa: 'شوالیه خون‌آشام خاکستر',
    descriptionFa: 'شوالیه ققنوس خاکستر با بال‌های اهریمنی خفاش خون‌آشام، زره سرخ تیره و شمشیر آتش خون',
    baseKey: 'pyro_valkyr',
    donorKey: 'shadow_bat',
    fullBodyUrl: VALKYR_SHEET_2,
    spriteCrop: Q_CLEAN.tr,
  },
  {
    id: 'valkyr_plus_cyclops',
    nameFa: 'شوالیه سیکلوپ آتشفشان',
    descriptionFa: 'شوالیه ققنوس خاکستر با زره غول‌پیکر سیکلوپ خشمگین، تک‌چشم آتشین و شمشیر سنگین گدازه',
    baseKey: 'pyro_valkyr',
    donorKey: 'crimson_cyclops',
    fullBodyUrl: VALKYR_SHEET_2,
    spriteCrop: Q_CLEAN.bl,
  },
  {
    id: 'valkyr_plus_chimera',
    nameFa: 'امپراتور شوالیه کیمرا',
    descriptionFa: 'پیوند شوالیه ققنوس خاکستر و کیمرای تاج‌دار با یال زرین، بال‌های کیهانی، تاج شاهانه و تیغه اختر',
    baseKey: 'pyro_valkyr',
    donorKey: 'boss_chimera',
    fullBodyUrl: VALKYR_SHEET_2,
    spriteCrop: Q_CLEAN.br,
  },
];

export const CHIMERA_MAP: Record<string, ExactFusionDef> = Object.fromEntries(
  EXACT_FUSIONS.map((c) => [c.id, c])
);

export const CHIMERA_ID_ALIASES: Record<string, string> = {
  wraith_plus_golem: 'golem_plus_wraith',
  wraith_plus_bat: 'bat_plus_wraith',
  wraith_plus_valkyrie: 'valkyrie_plus_wraith',
  hydra_plus_golem: 'golem_plus_hydra',
  drake_plus_phoenix: 'phoenix_plus_drake',
  boar_plus_drake: 'drake_plus_boar',
  boar_plus_golem: 'golem_plus_boar',
  scorpion_plus_wraith: 'wraith_plus_scorpion',
  phoenix_plus_griffin: 'griffin_plus_phoenix',
  hound_plus_golem: 'golem_plus_hound',
  kraken_plus_hydra: 'hydra_plus_kraken',
  panther_plus_bat: 'bat_plus_panther',
  panther_plus_lynx: 'lynx_plus_panther',
  lion_plus_chimera: 'chimera_plus_lion',
  griffin_plus_lion: 'lion_plus_griffin',
  griffin_plus_valkyrie: 'valkyrie_plus_griffin',
  treant_plus_tortoise: 'tortoise_plus_treant',
};

export function resolveChimeraById(id?: string): ExactFusionDef | null {
  if (!id) return null;
  const canonical = CHIMERA_ID_ALIASES[id] || id;
  return CHIMERA_MAP[canonical] || null;
}

const PAIR_MAP: Record<string, ExactFusionDef> = Object.fromEntries(
  EXACT_FUSIONS.flatMap((c) => [
    [`${c.baseKey}__${c.donorKey}`, c],
    [`${c.donorKey}__${c.baseKey}`, c],
  ])
);

export function getExactFusion(
  keyA: string,
  keyB: string
): ExactFusionDef | null {
  if (!keyA || !keyB || keyA === keyB) return null;
  return PAIR_MAP[`${keyA}__${keyB}`] || null;
}

export function getPartnerKeyForFusion(
  fusion: ExactFusionDef,
  heroKey: string
): string {
  return fusion.baseKey === heroKey ? fusion.donorKey : fusion.baseKey;
}

export function getSupportedFusionsForHero(heroKey: string): ExactFusionDef[] {
  return EXACT_FUSIONS.filter(
    (f) => f.baseKey === heroKey || f.donorKey === heroKey
  );
}
