import { Component, ErrorInfo, ReactNode, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Castle,
  ChevronDown,
  Coins,
  Gem,
  Gift,
  Globe,
  Music,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { BarracksClan } from './components/BarracksClan';
import { BossGuideModal } from './components/BossGuideModal';
import { BottomNavBar } from './components/BottomNavBar';
import { CombatArena } from './components/CombatArena';
import { GameGuideModal } from './components/GameGuideModal';
import {
  GoldMineArena,
  MAX_MINE_GEMS_PER_RUN,
  MAX_MINE_LEVEL,
  MineTierId,
  getMineDailyRunLimit,
  getMineGoldCap,
  getMineTierGoldCap,
  getMineUpgradeCost,
} from './components/GoldMineArena';
import { HeroGuideModal } from './components/HeroGuideModal';
import { HeroHall } from './components/HeroHall';
import { MutationLab } from './components/MutationLab';
import { OnlineGuildSoon } from './components/OnlineGuildSoon';
import {
  QuestDef,
  QuestsModal,
  countAvailableQuestRewards,
  getTodayKey,
} from './components/QuestsModal';
import { TitleScreen } from './components/TitleScreen';
import { SkillShopPanel } from './components/SkillShopPanel';
import { SpriteZoomModal } from './components/SpriteZoomModal';
import { SummonView } from './components/SummonView';
import {
  DailyRandomReward,
  DailyStoreOffer,
  StoreTabMode,
  TomanStore,
} from './components/TomanStore';
import { GameView, TownHub } from './components/TownHub';
import {
  ARENA_BACKDROP_URL,
  AUTO_SKILL_UNLOCK_COST,
  BOSS_KEY_BY_STAGE,
  BOSS_STAGE_BY_KEY,
  CHARACTERS_24,
  CHARACTER_MAP,
  DEFAULT_STORE_PACKAGES,
  INITIAL_ROSTER,
  INITIAL_SQUAD_6,
  MAX_CLAN_LEVEL,
  MAX_HERO_UPGRADE_LEVEL,
  MIN_HERO_START_LEVEL,
  NEXT_RARITY,
  RARITY_ORDER,
  RARITY_RANK,
  ascendDuplicateHeroes,
  createHeroFromTemplate,
  getAscensionCurrencyCost,
  getAscensionStepFactors,
  getClanUpgradeCost,
  getEffectiveStageRewards,
  getHeroAscensionGroupKey,
  getHeroSellPrice,
  getMultiUpgradePlan,
  getMythicSecondaryStrength,
  getUnlockedClanSlots,
  getUnlockedSlotIndices,
  pickWeightedTemplateByRarity,
  rollChestCharacterTemplates,
} from './data/characters24';
import { resolveChimeraById } from './data/chimeraCatalog';
import {
  SHOP_SKILL_MAP,
  getOwnedSkillCopyCount,
  isSkillCompatibleWithHero,
  sanitizeRosterEquippedSkills,
} from './data/skillsCatalog';
import {
  CampaignStage,
  GameLanguage,
  GameSaveState,
  HeroUnit,
  LuckyChestDef,
  LuckyChestDropReward,
  RarityType,
  ShopSkillDef,
  SquadSlot,
  StorePackage,
} from './types/game';
import { preloadAllGameAssets } from './utils/assetPreloader';
import {
  computeCanonicalChimeraStats,
  createFusedUniqueSkill,
  resolveFusionStrengths,
  summarizeRosterFusions,
} from './utils/fusionEngine';
import { getCharName, tr } from './utils/i18n';
import {
  syncPortraitViewportLock,
  tryNativePortraitLock,
} from './utils/portraitViewport';
import { soundFx } from './utils/soundFx';
import { prewarmHeroVoice, stopHeroVoice } from './utils/heroVoice';

const STORAGE_KEY = 'runiverse_mutants_save_v2';
const SESSION_SCREEN_KEY = 'cimera_session_screen_v1';
const SESSION_VIEW_KEY = 'cimera_session_view_v1';
const VALID_VIEWS: GameView[] = [
  'hub',
  'battle',
  'mine',
  'lab',
  'summon',
  'skills',
  'barracks',
  'heroes',
  'guild',
  'store',
  'admin',
];

function readInitialScreenMode(): 'title' | 'game' {
  try {
    return sessionStorage.getItem(SESSION_SCREEN_KEY) === 'game' ? 'game' : 'title';
  } catch {
    return 'title';
  }
}

function readInitialView(): GameView {
  try {
    const stored = sessionStorage.getItem(SESSION_VIEW_KEY) as GameView | null;
    if (stored && VALID_VIEWS.includes(stored)) {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return 'hub';
}

class GameErrorBoundary extends Component<
  {
    lang: GameLanguage;
    onRecoverHub: () => void;
    children: ReactNode;
  },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep error contained within active view so user is not kicked to title screen
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 min-h-0 flex items-center justify-center p-4">
          <div className="max-w-sm w-full rounded-2xl bg-[#131823]/95 border border-amber-400/35 p-5 text-center space-y-3 shadow-2xl">
            <h2 className="text-base font-extrabold text-amber-300">
              {tr(this.props.lang, 'خطای موقت در نمایش صفحه', 'Temporary View Error')}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {tr(
                this.props.lang,
                'پیشرفت شما ذخیره شده است. برای ادامه بدون خروج از بازی به قلعه برگردید.',
                'Your progress is safely saved. Return to the castle to continue.'
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onRecoverHub();
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {tr(this.props.lang, 'بازگشت به قلعه', 'Return to Castle')}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CURRENT_GAME_VERSION = '0.5.3';
const CURRENT_STORE_CATALOG_VERSION = 3;

const BASE_CHANGELOG: GameSaveState['changelog'] = [
  {
    version: '0.5.3',
    summaryFa:
      'بازطراحی کامل و خلوت‌سازی آزمایشگاه کیمرا (حذف تب‌ها و زیرتب‌های تکراری، نمایش یکپارچه آمار مقایسه و اسکیل در ایستگاه ترکیب و ادغام فهرست ترکیب‌ها در دانشنامه کیمرا با قابلیت تبدیل فوری)، نمایش نسخه و حجم بازی روی پس‌زمینه صفحه ورود پیش از شروع بازی، اصلاح جهت آینه‌ای قهرمانان و کیمراها از جمله شوالیه سایه‌ای کیمرا متناسب با جناح خودی و دشمن، و ارتقای آرت نبرد پویا برای تمام فرم‌های کیمرا و باس‌ها.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.5.2',
    summaryFa:
      'افزایش سقف ارتقای قهرمانان به سطح ۱۰۰، افزودن حضور فرم‌های جهش‌یافته کیمرا در مراحل کمپین و تنظیم لول متناسب تک‌تک یونیت‌ها از مرحله ۱ تا ۱۰۰ همراه با نمایش لول در میدان نبرد؛ بازطراحی کامل نشانگر مراحل عادی و باس‌ها روی نقشه نبرد با اتصال دقیق خط‌کش پیکسلی، بهبود اندازه یونیت‌ها در موبایل و تبلت، ارتقای کیفیت و وضوح تک‌تک اسپرایت‌ها بدون هیچ‌گونه پس‌زمینه اضافه، و بازسازی ژست نبرد (از جمله افعی سایه ابسیدین) و آرت سقوط متناسب با جنس هر یونیت و کیمرا.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.5.1',
    summaryFa:
      'افزودن ۱۰ اسکیل منحصربه‌فرد جدید با آیکون سفارشی در تمام ۵ سطح کمیابی از معمولی تا اسطوره‌ای (افزایش فروشگاه اسکیل به ۴۰ مهارت)، بازطراحی شکل مراحل نقشه کمپین (سنگ‌نشان‌های چندوجهی و دژهای باس)، فاصله‌گذاری متوازن‌تر و خطوط اتصال کوتاه‌تر و تمیزتر بین مراحل، تنظیم مجدد جوایز تمامی ۱۰۰ مرحله متناسب با درجه سختی، و اصلاح آینه‌شدن و جهت نگاه قهرمانان، باس‌ها و فرم‌های کیمرا (از جمله افعی سایه ابسیدین) متناسب با جناح خودی و دشمن.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.5.0',
    summaryFa:
      'افزودن ۳۰ مرحله جدید (مراحل ۷۱ تا ۱۰۰ در ۶ قلمرو تازه) همراه با ۶ باس اسطوره‌ای جدید، هرکدام با اسکیل اختصاصی و آیکون مهارت سفارشی و میدان نبرد «معبد اُمگا»؛ بازطراحی و یکپارچه‌سازی ابعاد واکنش‌گرا و نمایش خودکار حالت عمودی در موبایل و تبلت؛ بالانس کلن در سطح ۱۲ (+۶۰٪ دفاع خط مقدم، +۴۵٪ حمله خط عقبی و +۴۰٪ جان کل تیم) با امکان انتخاب دستی و بازنشانی قفل اسلات‌ها؛ نمایش آمار کامل قهرمان در پادگان و جایگزینی برچسب عنصر روی کارت‌های عرشه با پاداش هم‌افزایی عنصری (+۵٪ برای ۳ کارت هم‌عنصر و +۵٪ اضافه به‌ازای هر ۱۰ سطح بالاتر تمام ۳ کارت)؛ و پاک‌سازی کامل پس‌زمینه و مقیاس‌دهی باس‌ها و قهرمانان.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.4.0',
    summaryFa:
      'اختصاص تصویر کاملاً یکتا و غیرتکراری برای تمام اسکیل‌های اختصاصی قهرمانان، باس‌ها و تمامی ۱۱۱ فرم ترکیبی کیمرا، ساخت آرت و حالت‌های نبرد پویا برای حمله قهرمانان بدون برش یا جای‌ماندن اجزای بدن، طبیعی‌تر شدن افکت‌های صوتی برخورد سلاح و جادو و مدل فروپاشی دشمنان هنگام شکست، و تغییر نام بخش به «اسکیل ها».',
    timestamp: 'تغییرات',
  },
  {
    version: '0.3.8',
    summaryFa:
      'افزودن بخش «اسکیل ها» در فروشگاه با ۳۰ مهارت منحصربه‌فرد در ۵ کمیابی و قابلیت تجهیز روی قهرمانان سازگار (فعال از سطح ۵)، افزودن ۲ قهرمان جدید (کبرا طوفان‌زا و شوالیه ققنوس خاکستر)، گسترش نقشه به ۵۰ مرحله با ۱۰ باس و ۲ قلمرو جدید (کراکن ستاره‌خوار و پروردگار نور ابدی)، جابه‌جایی باکس عرشه کارت‌ها و خط مقدم در پادگان، و مقیاس‌دهی هزینه سکه و رشد آمار ارتقای هر سطح متناسب با کمیابی کارت.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.3.7',
    summaryFa:
      'رفع کامل باگ حذف‌شدن بخشی از پا و بدن جادوگر سنگی بازالت و سایر اسپرایت‌ها، رشد پلکانی درصد ارتقای آمار و قیمت سکه در هر سطح، افزودن ستاره کنار نشانگر «شاخص»، و بازشدن نمایش ظاهر تمامی قهرمانان و باس‌ها برای مشاهده کامل چهره.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.3.6',
    summaryFa:
      'افزودن نشانگر شفاف «شاخص» کنار آمار پتانسیل اصلی قهرمانان در تمامی بخش‌ها (تالار قهرمانان، آزمایشگاه ترکیب، احضار، بزرگ‌نمایی کارت، راهنمای کمیابی‌ها و راهنمای باس‌ها)، شروع کارت‌ها از سطح ۱ و امکان فروش کارت با نصف قیمت، و حذف کامل پس‌زمینه و مربع‌های تاریک اسپرایت‌ها (از جمله جادوگر سنگی بازالت و فرم‌های ترکیبی) به همراه حذف هاله خط‌دار زیر پای شخصیت‌های حاصل ترکیب.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.3.1',
    summaryFa:
      'قفل‌شدن قیافه شخصیت‌های به‌دست‌نیامده در تالار، آزمایشگاه و کتابچه راهنما با سایه تاریک، چینش دقیق کارت‌ها از معمولی به اسطوره‌ای و از ضعیف به قوی، دشوارتر شدن دستیابی به قهرمانان حماسی تا اسطوره‌ای و تعدیل واقعی شانس دراپ نشان در نبرد، افزودن هزینه سکه و الماس متناسب با قدرت و کمیابی به «ترکیب کیمرا» و «تکامل (۳×)»، و رفع کامل هاله سفید اطراف سلاح سرباز سفالین.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.3.0',
    summaryFa:
      'تغییر نام بازی به «عصر کیمرا: تاج اسطوره‌ها»، افزودن ۲۰ مرحله جدید و گسترش کمپین به ۴۰ مرحله همراه با ۸ باس کاملاً منحصربه‌فرد با ظاهر، انیمیشن و صدای اختصاصی (جدا از لیست ۲۴ قهرمان) و قابلیت افزودن باس‌های شکست‌خورده به کارت‌های خودتان، بازطراحی نقشه نبرد به‌صورت عمودی و اسکرول‌شونده به سمت بالا با قابلیت کشیدن با موس یا لمس، منحصربه‌فرد شدن حملات هر ۲۴ شخصیت، اضافه‌شدن بخش «ترکیب‌های آماده»، «کتاب راهنمای باس‌ها» با سایه قفل‌شده، «کتاب راهنمای آمار تمام هیروها در هر کمیابی»، منوی کشویی و پنجره‌ای قابل بستن برای صدا/موزیک/زبان/تنظیمات در نقشه نبرد، قابلیت کلیک روی دشمن برای اولویت‌دهی حمله، به‌روزرسانی جامع مأموریت‌ها، رفع باگ لکه سیاه اسپرایت‌ها و حل مشکل پارگی صفحه هنگام اسکرول (V-Sync).',
    timestamp: 'تغییرات',
  },
  {
    version: '0.2.5',
    summaryFa:
      'افزودن قابلیت بزرگ‌نمایی تمام شخصیت‌ها و «شخصیت حاصل ترکیب» با دو بار کلیک یا لمس و جلوگیری از انتخاب نوشته هنگام ضربه، بازطراحی «پلنگ اژدهابال کسوف» نزدیک‌تر به چهره اصلی و اصلاح «افعی بال‌یخی اقیانوس»، اصلاح تایمر زنده مبارزه و پنهان‌شدن کامل شماره‌ها زیر مه نقشه، قفل‌شدن حملات در جایگاه خود بدون پرتاب به سمت حریف، بازسازی افکت‌های صوتی رزمی، حذف پس‌زمینه اضافه در منوی شروع، و رفع مشکلات جزئی فریم و انیمیشن.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.2.4',
    summaryFa:
      'افزودن ۱۶ فرم ترکیبی جدید کیمرا، انتقال نوار اسکیل به گوشه پایین-چپ، بازشدن مهارت ویژه از سطح ۵، افکت‌های واقعی ۶۰ فریم و آرت ۳ مرحله‌ای زخمی‌شدن و جسد افتاده برای تمام شخصیت‌ها، همراه با رفع مشکلات جزئی تعادل نبرد.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.2.3',
    summaryFa:
      'باگ‌گیری جامع موج نبرد و هماهنگی افکت مهارت‌ها، اصلاح جهت‌گیری تک‌تک اسپرایت‌ها، بهینه‌سازی تناسب ابعاد تصاویر در موبایل و دسکتاپ، و رفع مشکلات جزئی نمایش کارت‌ها.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.2.2',
    summaryFa:
      'قانون آینه جهت‌گیری روبه‌روی هم قهرمانان و دشمنان در میدان نبرد، ادغام منابع و دکمه‌ها در صحنه بازی، و قفل‌شدن قاب تمام‌صفحه بدون اسکرول اضافه همراه با رفع مشکلات جزئی چیدمان.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.2.1',
    summaryFa:
      'انتقال کلن آنلاین به راست‌ترین تب و تالار قهرمانان به وسط کنار پادگان، تمام‌صفحه شدن میدان نبرد، روشن‌شدن نام قهرمان هنگام شارژ اسکیل، و رفع مشکلات جزئی صفحه‌بندی.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.2.0',
    summaryFa:
      'افزودن موسیقی متن پویا، مه‌گرفتگی ابری نقشه مراحل، باد زنده پس‌زمینه، چیدمان کارتی و کشیدنی پادگان، بخش کلن و چت آنلاین (به زودی)، و رفع مشکلات جزئی صدا و عملکرد.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.1.2',
    summaryFa:
      'چینش پیش‌فرض کارت‌ها از معمولی به اسطوره‌ای با قابلیت تغییر مرتب‌سازی و افزودن سیستم ترکیب ۳ کارت تکراری برای ارتقای مرتبه کمیابی.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.1.1',
    summaryFa:
      'بازطراحی آزمایشگاه کیمرا و فروشگاه با جعبه‌های شانس و نمایش شانس دراپ روی جعبه، یکپارچه‌سازی فونت وزیرمتن، و رفع مشکلات جزئی آیکون‌ها و فونت.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.1.0',
    summaryFa:
      'انتقال سکه، الماس، وضعیت کلن و تنظیمات به داخل نقشه قلعه، افزودن پشتیبانی کامل دو زبان فارسی و انگلیسی (FA/EN)، و بخش نبرد آنلاین (به زودی).',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.9',
    summaryFa:
      'افزودن صفحه ورود تمام‌صفحه، سیستم ۵ سطحی کمیابی تا اسطوره‌ای، هدیه روزانه و مأموریت‌ها، ارتقای سریع تا ۵ سطح، و رفع مشکلات جزئی ذخیره‌سازی.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.8',
    summaryFa:
      'بازطراحی نقشه مراحل دروازه نبرد و پادگان تاکتیکی، تغییر نام به تالار قهرمانان، تنظیم سقف ارتقا روی سطح ۵۰، و رفع مشکلات جزئی ناوبری.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.7',
    summaryFa:
      'متقارن‌سازی قوانین ترکیب در آزمایشگاه (نتیجه یکسان بدون وابستگی به ترتیب)، افزودن اسکیل اختصاصی برای فرم‌های ترکیبی و رفع مشکلات جزئی محاسبه قدرت.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.6',
    summaryFa:
      'قفل‌کردن ترکیب‌های ناسازگار با پیام «قابل ترکیب نیست»، بهبود راهنمای آزمایشگاه و رفع مشکلات جزئی نمایش کارت‌ها.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.5',
    summaryFa:
      'اضافه‌شدن یکجای تمام ۲۴ شخصیت و هیولای تمام‌آرت به همراه مجموعه کامل فرم‌های ترکیبی و جفتی کیمرا (۹۵ جفت یکتا) و رفع مشکلات جزئی اسپرایت‌ها.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.4',
    summaryFa:
      'بازکردن ۶ قهرمان آغازین در آزمایشگاه، تنظیم قوانین پیوند کارت‌ها و رفع مشکلات جزئی پیشرفت مراحل.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.3',
    summaryFa:
      'یکپارچه‌سازی فونت وزیرمتن، قراردادن نوشته‌های نقشه قلعه روی ساختمان‌ها و رفع مشکلات جزئی خوانایی متون.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.2',
    summaryFa:
      'راه‌اندازی نبرد هم‌زمان ۶ در مقابل ۶ با تایمر ضربه، کلن ۶ جایگاهی، نقشه قلعه، فروشگاه تومان، پنل مدیریت، و رفع مشکلات جزئی اولیه.',
    timestamp: 'تغییرات',
  },
  {
    version: '0.0.1',
    summaryFa: 'نسخه اولیه هسته بازی.',
    timestamp: 'تغییرات',
  },
];

const DUPLICATE_GENE_REWARD: Record<RarityType, number> = {
  common: 4,
  rare: 6,
  epic: 8,
  legendary: 12,
  mythic: 16,
};

function bumpSemver(version: string, kind: 'patch' | 'minor'): string {
  const parts = version.split('.').map((n) => parseInt(n, 10) || 0);
  const [maj, min, pat] = [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  if (kind === 'minor') return `${maj}.${min + 1}.0`;
  return `${maj}.${min}.${pat + 1}`;
}

function createInitialSave(): GameSaveState {
  return {
    version: CURRENT_GAME_VERSION,
    changelog: BASE_CHANGELOG,
    coins: 900,
    gems: 45,
    clan: {
      level: 1,
      xp: 40,
      maxXp: getClanUpgradeCost(1).xpNeeded,
      unlockedSlotIndices: [0],
    },
    genes: {
      pyro_imp: 12,
      clay_sentinel: 14,
      volt_lynx: 10,
      tide_goblin: 8,
      basalt_golem: 6,
      volt_fenrir: 6,
    },
    roster: INITIAL_ROSTER,
    squad: INITIAL_SQUAD_6,
    clearedStageIds: [],
    storePackages: DEFAULT_STORE_PACKAGES,
    storeCatalogVersion: CURRENT_STORE_CATALOG_VERSION,
    characterOverrides: {},
    soundEnabled: true,
    musicEnabled: true,
    language: 'fa',
    claimedQuestIds: [],
    purchasedSkillIds: [],
    autoSkillUnlocked: false,
    mineDate: undefined,
    mineRunsToday: 0,
    mineLastRunAt: undefined,
    mineHighestWave: 0,
    mineTotalGoldMined: 0,
    mineLevel: 1,
    tutorialCompleted: false,
  };
}

function loadSaveState(): GameSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as GameSaveState;
    if (!parsed || !Array.isArray(parsed.roster) || parsed.roster.length === 0) {
      return createInitialSave();
    }

    const rarityRanks = ['common', 'rare', 'epic', 'legendary', 'mythic'] as const;

    const migratedRoster: HeroUnit[] = parsed.roster.map((h) => {
      const clampedUpgrades = Math.max(
        MIN_HERO_START_LEVEL,
        Math.min(MAX_HERO_UPGRADE_LEVEL, h.upgradeCount || MIN_HERO_START_LEVEL)
      );
      const resolvedChimera = resolveChimeraById(h.mutationTraits?.chimeraFormId);
      if (resolvedChimera) {
        const tplA = CHARACTER_MAP[resolvedChimera.baseKey];
        const tplB = CHARACTER_MAP[resolvedChimera.donorKey];
        const rA = tplA ? rarityRanks.indexOf(tplA.rarity) : 0;
        const rB = tplB ? rarityRanks.indexOf(tplB.rarity) : 0;
        const naturalFusedRank =
          rA >= 3 && rB >= 3 ? Math.min(4, Math.max(rA, rB) + 1) : Math.max(rA, rB);
        const hRank = Math.max(0, rarityRanks.indexOf(h.rarity));
        const maxRank = Math.max(naturalFusedRank, hRank);
        const fusedRarity = rarityRanks[maxRank] || h.rarity;
        const chimeraAscSteps = Math.max(0, maxRank - naturalFusedRank);

        const baseSkill = createFusedUniqueSkill(resolvedChimera);
        let chimeraSkillMult = baseSkill.powerMultiplier;
        for (let i = 0; i < chimeraAscSteps; i++) {
          const stepRarity = RARITY_ORDER[naturalFusedRank + i + 1] || 'mythic';
          chimeraSkillMult = Number(
            (chimeraSkillMult + getAscensionStepFactors(stepRarity, true).skillGain).toFixed(2)
          );
        }
        const skillWithAscension = {
          ...baseSkill,
          powerMultiplier: chimeraSkillMult,
        };

        let nextBaseStats = h.baseStats;
        let nextInterval = h.attackIntervalSec;
        if (tplA && tplB) {
          const canon = computeCanonicalChimeraStats(tplA, tplB, chimeraAscSteps);
          nextBaseStats = canon.baseStats;
          nextInterval = canon.attackIntervalSec;
        }

        const isMythicPlusMythic = Boolean(
          tplA && tplB && tplA.rarity === 'mythic' && tplB.rarity === 'mythic'
        );

        const strengths =
          tplA && tplB
            ? resolveFusionStrengths(
                tplA,
                tplB,
                h,
                fusedRarity,
                isMythicPlusMythic
              )
            : {
                primaryStrength: h.primaryStrength,
                secondaryStrength: h.secondaryStrength,
                tertiaryStrength: h.tertiaryStrength,
              };

        return {
          ...h,
          rarity: fusedRarity,
          ascensionCount: chimeraAscSteps,
          primaryStrength: strengths.primaryStrength,
          secondaryStrength: strengths.secondaryStrength,
          tertiaryStrength: strengths.tertiaryStrength,
          upgradeCount: clampedUpgrades,
          attackIntervalSec: nextInterval,
          baseStats: nextBaseStats,
          nameFa: resolvedChimera.nameFa,
          fullBodyUrl: resolvedChimera.fullBodyUrl,
          spriteCrop: resolvedChimera.spriteCrop,
          uniqueSkill: skillWithAscension,
          mutationTraits: {
            ...h.mutationTraits,
            chimeraFormId: resolvedChimera.id,
          },
        };
      }
      const tpl = CHARACTER_MAP[h.templateKey];
      if (!tpl) return { ...h, upgradeCount: clampedUpgrades };
      const preservedRarity =
        RARITY_RANK[h.rarity] >= RARITY_RANK[tpl.rarity] ? h.rarity : tpl.rarity;
      const ascSteps = Math.max(
        0,
        RARITY_RANK[preservedRarity] - RARITY_RANK[tpl.rarity]
      );
      let canonHp = tpl.baseStats.hp;
      let canonAtk = tpl.baseStats.atk;
      let canonDef = tpl.baseStats.def;
      let canonMp = tpl.baseStats.mp;
      let canonCrit = tpl.baseStats.crit;
      let canonInt = tpl.attackIntervalSec;
      let canonSkillMult = tpl.uniqueSkill.powerMultiplier;
      for (let i = 0; i < ascSteps; i++) {
        const stepRarity = RARITY_ORDER[RARITY_RANK[tpl.rarity] + i + 1] || 'mythic';
        const {
          hpAtkMult,
          defMult,
          mpMult,
          critGain,
          spdFactor,
          skillGain,
        } = getAscensionStepFactors(stepRarity, false);
        canonHp = Math.round(canonHp * hpAtkMult);
        canonAtk = Math.round(canonAtk * hpAtkMult);
        canonDef = Math.round(canonDef * defMult);
        canonMp = Math.round(canonMp * mpMult);
        canonCrit = Math.min(55, canonCrit + critGain);
        canonInt = Number(Math.max(0.85, canonInt * spdFactor).toFixed(2));
        canonSkillMult = Number((canonSkillMult + skillGain).toFixed(2));
      }
      const preservedSecondary =
        tpl.secondaryStrength ||
        (!tpl.isBoss && preservedRarity === 'mythic'
          ? getMythicSecondaryStrength(tpl.primaryStrength, tpl.role)
          : undefined);
      return {
        ...h,
        nameFa: tpl.nameFa,
        titleFa: tpl.titleFa,
        rarity: preservedRarity,
        ascensionCount: ascSteps,
        primaryStrength: tpl.primaryStrength,
        secondaryStrength: preservedSecondary,
        tertiaryStrength: tpl.tertiaryStrength,
        quaternaryStrength: tpl.quaternaryStrength,
        quinaryStrength: tpl.quinaryStrength,
        senaryStrength: tpl.senaryStrength,
        upgradeCount: clampedUpgrades,
        attackIntervalSec: canonInt,
        baseStats: {
          hp: canonHp,
          atk: canonAtk,
          def: canonDef,
          mp: canonMp,
          crit: canonCrit,
        },
        fullBodyUrl: tpl.fullBodyUrl,
        spriteCrop: tpl.spriteCrop,
        uniqueSkill: {
          ...tpl.uniqueSkill,
          powerMultiplier: canonSkillMult,
        },
      };
    });

    const existingTemplates = new Set(migratedRoster.map((h) => h.templateKey));
    for (const starter of INITIAL_ROSTER) {
      if (!existingTemplates.has(starter.templateKey)) {
        migratedRoster.push(starter);
        existingTemplates.add(starter.templateKey);
      }
    }
    const clearedStageSet = new Set(
      Array.isArray(parsed.clearedStageIds) ? parsed.clearedStageIds : []
    );
    for (const [bossKey, reqStageId] of Object.entries(BOSS_STAGE_BY_KEY)) {
      if (clearedStageSet.has(reqStageId) && !existingTemplates.has(bossKey)) {
        const bossTpl = CHARACTER_MAP[bossKey];
        if (bossTpl && bossTpl.isBoss) {
          migratedRoster.unshift(createHeroFromTemplate(bossTpl, `boss-${bossKey}`));
          existingTemplates.add(bossKey);
        }
      }
    }

    // Validate squad references so sacrificed/missing IDs never block combat
    const validHeroIds = new Set(migratedRoster.map((h) => h.id));
    const baseSquad =
      Array.isArray(parsed.squad) && parsed.squad.length === 6
        ? parsed.squad
        : INITIAL_SQUAD_6;
    const cleanedSquad: SquadSlot[] = baseSquad.map((s) => ({
      ...s,
      heroId: s.heroId && validHeroIds.has(s.heroId) ? s.heroId : null,
    }));
    const safeClanLevel = Math.max(
      1,
      Math.min(MAX_CLAN_LEVEL, Math.round(parsed.clan?.level || 1))
    );
    const unlockedSlotIndices = getUnlockedSlotIndices({
      level: safeClanLevel,
      unlockedSlotIndices: parsed.clan?.unlockedSlotIndices,
    });

    if (
      !cleanedSquad.some((s) => Boolean(s.heroId)) &&
      migratedRoster[0] &&
      unlockedSlotIndices.length > 0
    ) {
      const targetIdx = unlockedSlotIndices[0];
      cleanedSquad[targetIdx] = {
        ...cleanedSquad[targetIdx],
        heroId: migratedRoster[0].id,
      };
    }

    const migratedGenes = { ...parsed.genes };

    const baseVersions = new Set(BASE_CHANGELOG.map((b) => b.version));
    const customEntries = (parsed.changelog || [])
      .filter((c) => c.timestamp !== 'خودکار' && !baseVersions.has(c.version))
      .map((c) => ({ ...c, timestamp: 'تغییرات' }));
    const nextChangelog = [...customEntries, ...BASE_CHANGELOG];
    const purchasedSkillIds = Array.isArray(parsed.purchasedSkillIds)
      ? parsed.purchasedSkillIds
      : [];
    const priorityHeroIds = new Set(
      cleanedSquad.map((s) => s.heroId).filter((id): id is string => Boolean(id))
    );
    const sanitizedRoster = sanitizeRosterEquippedSkills(
      migratedRoster,
      purchasedSkillIds,
      priorityHeroIds
    );

    const safeMineLevel =
      typeof parsed.mineLevel === 'number'
        ? Math.max(1, Math.min(MAX_MINE_LEVEL, Math.round(parsed.mineLevel)))
        : 1;
    const safeMineDailyLimit = getMineDailyRunLimit(safeMineLevel);

    return {
      ...parsed,
      version: customEntries.length > 0 ? parsed.version : CURRENT_GAME_VERSION,
      changelog: nextChangelog,
      storePackages:
        parsed.storeCatalogVersion === CURRENT_STORE_CATALOG_VERSION &&
        Array.isArray(parsed.storePackages) &&
        parsed.storePackages.length > 0
          ? parsed.storePackages
          : DEFAULT_STORE_PACKAGES,
      storeCatalogVersion: CURRENT_STORE_CATALOG_VERSION,
      clan: {
        level: safeClanLevel,
        xp: Math.max(0, parsed.clan?.xp ?? 0),
        maxXp: getClanUpgradeCost(safeClanLevel).xpNeeded,
        unlockedSlotIndices,
      },
      roster: sanitizedRoster,
      squad: cleanedSquad,
      genes: migratedGenes,
      musicEnabled: parsed.musicEnabled !== false,
      language: parsed.language === 'en' ? 'en' : 'fa',
      claimedQuestIds: parsed.claimedQuestIds || [],
      dailyStoreDate: parsed.dailyStoreDate,
      dailyStoreFreeClaimed: Boolean(parsed.dailyStoreFreeClaimed),
      dailyStoreAdCount:
        typeof parsed.dailyStoreAdCount === 'number'
          ? Math.max(0, Math.min(2, parsed.dailyStoreAdCount))
          : 0,
      dailyStoreBoughtOfferIds: Array.isArray(parsed.dailyStoreBoughtOfferIds)
        ? parsed.dailyStoreBoughtOfferIds
        : [],
      purchasedSkillIds,
      autoSkillUnlocked: Boolean(parsed.autoSkillUnlocked),
      mineDate: parsed.mineDate,
      mineRunsToday:
        typeof parsed.mineRunsToday === 'number'
          ? Math.max(0, Math.min(safeMineDailyLimit, parsed.mineRunsToday))
          : 0,
      mineLastRunAt:
        typeof parsed.mineLastRunAt === 'number' ? parsed.mineLastRunAt : undefined,
      mineHighestWave:
        typeof parsed.mineHighestWave === 'number' ? Math.max(0, parsed.mineHighestWave) : 0,
      mineTotalGoldMined:
        typeof parsed.mineTotalGoldMined === 'number'
          ? Math.max(0, parsed.mineTotalGoldMined)
          : 0,
      mineLevel: safeMineLevel,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
    };
  } catch {
    return createInitialSave();
  }
}

export default function App() {
  const [save, setSave] = useState<GameSaveState>(() => loadSaveState());
  const [screenMode, setScreenMode] = useState<'title' | 'game'>(() =>
    readInitialScreenMode()
  );
  const [view, setView] = useState<GameView>(() => readInitialView());
  const [storeInitialTab, setStoreInitialTab] = useState<StoreTabMode>('chests');
  const [questsOpen, setQuestsOpen] = useState(false);
  const [bossGuideOpen, setBossGuideOpen] = useState(false);
  const [heroGuideState, setHeroGuideState] = useState<{
    open: boolean;
    initialKey?: string;
  }>({ open: false });
  const [gameGuideState, setGameGuideState] = useState<{
    open: boolean;
    firstTime: boolean;
  }>({ open: false, firstTime: false });
  const [battleControlsOpen, setBattleControlsOpen] = useState(false);
  const [inLiveCombat, setInLiveCombat] = useState(false);
  const [labInitialHeroId, setLabInitialHeroId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      syncPortraitViewportLock();
    };
    const onFirstPointer = () => {
      tryNativePortraitLock();
    };
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.addEventListener('pointerdown', onFirstPointer, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.removeEventListener('pointerdown', onFirstPointer);
    };
  }, []);

  const lang: GameLanguage = save.language === 'en' ? 'en' : 'fa';

  const availableRewards = useMemo(
    () => countAvailableQuestRewards(save),
    [save]
  );

  const ascendReadyCount = useMemo(() => {
    const counts = new Map<string, { rarity: RarityType; count: number }>();
    for (const h of save.roster) {
      const k = getHeroAscensionGroupKey(h);
      const cur = counts.get(k);
      if (cur) cur.count += 1;
      else counts.set(k, { rarity: h.rarity, count: 1 });
    }
    let ready = 0;
    for (const item of counts.values()) {
      if (item.count >= 3 && Boolean(NEXT_RARITY[item.rarity])) ready += 1;
    }
    return ready;
  }, [save.roster]);

  const summonReadyCount = useMemo(
    () =>
      CHARACTERS_24.filter((tpl) => (save.genes[tpl.key] || 0) >= tpl.geneFusionCost)
        .length,
    [save.genes]
  );

  const fusionSummary = useMemo(
    () => summarizeRosterFusions(save.roster, save.genes, save.coins, save.gems),
    [save.roster, save.genes, save.coins, save.gems]
  );

  const unlockedClanSlots = getUnlockedClanSlots(save.clan.level);
  const squadHeroIds = useMemo(
    () => save.squad.map((s) => s.heroId).filter((id): id is string => Boolean(id)),
    [save.squad]
  );

  useEffect(() => {
    preloadAllGameAssets();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title =
      lang === 'en'
        ? 'Chimera Era: Mythic Crown | Tactical RPG'
        : 'عصر کیمرا: تاج اسطوره‌ها | Chimera Era';
  }, [lang]);

  useEffect(() => {
    soundFx.syncAudioPreferences(save.soundEnabled, save.musicEnabled !== false);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore quota errors
    }
  }, [save]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_SCREEN_KEY, screenMode);
      sessionStorage.setItem(SESSION_VIEW_KEY, view);
    } catch {
      // ignore sessionStorage quota/privacy errors
    }
  }, [screenMode, view]);

  useEffect(() => {
    if (view !== 'battle' || inLiveCombat) {
      setBattleControlsOpen(false);
    }
  }, [view, inLiveCombat]);

  useEffect(() => {
    if (screenMode === 'title') {
      soundFx.setMusicMood('title');
    } else if (inLiveCombat) {
      soundFx.setMusicMood('battle');
    } else {
      soundFx.setMusicMood('explore');
    }
  }, [screenMode, view, inLiveCombat]);

  useEffect(() => {
    if (screenMode === 'game' && !save.tutorialCompleted) {
      setGameGuideState({ open: true, firstTime: true });
    }
  }, [screenMode, save.tutorialCompleted]);

  const ownsClaySentinel = save.roster.some(
    (h) => h.templateKey === 'clay_sentinel'
  );
  useEffect(() => {
    if (screenMode === 'game' && save.soundEnabled && ownsClaySentinel) {
      prewarmHeroVoice('clay_sentinel', lang);
    }
  }, [screenMode, save.soundEnabled, ownsClaySentinel, lang]);

  const handleCompleteGameGuide = (targetView?: GameView) => {
    setGameGuideState({ open: false, firstTime: false });
    setSave((prev) =>
      prev.tutorialCompleted ? prev : { ...prev, tutorialCompleted: true }
    );
    if (targetView) {
      soundFx.unlockAndStartMusic();
      setScreenMode('game');
      setInLiveCombat(false);
      setView(targetView);
    }
  };

  const handleToggleLang = () => {
    stopHeroVoice();
    setSave((prev) => ({
      ...prev,
      language: prev.language === 'en' ? 'fa' : 'en',
    }));
  };

  const handleToggleSound = () => {
    setSave((prev) => {
      const next = !prev.soundEnabled;
      soundFx.syncAudioPreferences(next, prev.musicEnabled !== false);
      if (!next) stopHeroVoice();
      if (next) soundFx.playUiClick();
      return {
        ...prev,
        soundEnabled: next,
      };
    });
  };

  const handleToggleMusic = () => {
    setSave((prev) => {
      const nextMusic = prev.musicEnabled === false;
      soundFx.syncAudioPreferences(prev.soundEnabled, nextMusic);
      if (nextMusic) {
        soundFx.unlockAndStartMusic();
      }
      if (prev.soundEnabled) {
        soundFx.playUiClick();
      }
      return {
        ...prev,
        musicEnabled: nextMusic,
      };
    });
  };

  const handleBattleVictory = (
    stage: CampaignStage,
    droppedGenes: Record<string, number>
  ) => {
    setSave((prev) => {
      const nextGenes = { ...prev.genes };
      for (const [k, cnt] of Object.entries(droppedGenes)) {
        nextGenes[k] = (nextGenes[k] || 0) + cnt;
      }

      const isReplay = prev.clearedStageIds.includes(stage.id);
      const earned = getEffectiveStageRewards(stage, isReplay, prev.clan.level);
      const cleared = isReplay
        ? prev.clearedStageIds
        : [...prev.clearedStageIds, stage.id];

      const bossKey = BOSS_KEY_BY_STAGE[stage.id];
      const bossTpl = bossKey ? CHARACTER_MAP[bossKey] : undefined;
      let nextRoster = prev.roster;
      if (
        bossKey &&
        bossTpl &&
        bossTpl.isBoss &&
        !prev.roster.some((h) => h.templateKey === bossKey)
      ) {
        nextRoster = [
          createHeroFromTemplate(bossTpl, `boss-${bossKey}`),
          ...prev.roster,
        ];
      }

      return {
        ...prev,
        coins: prev.coins + earned.coins,
        gems: prev.gems + earned.gems,
        clan: { ...prev.clan, xp: prev.clan.xp + earned.clanXp },
        genes: nextGenes,
        roster: nextRoster,
        clearedStageIds: cleared,
      };
    });
  };

  const todayMineKey = getTodayKey();
  const mineDailyRunLimit = getMineDailyRunLimit(save.mineLevel || 1);
  const mineRunsUsedToday =
    save.mineDate === todayMineKey
      ? Math.max(0, Math.min(mineDailyRunLimit, save.mineRunsToday || 0))
      : 0;
  const remainingMineRuns = Math.max(0, mineDailyRunLimit - mineRunsUsedToday);

  const handleConsumeMineEntry = () => {
    const today = getTodayKey();
    const nowMs = Date.now();
    setSave((prev) => {
      const limit = getMineDailyRunLimit(prev.mineLevel || 1);
      const sameDay = prev.mineDate === today;
      const used = sameDay
        ? Math.max(0, Math.min(limit, prev.mineRunsToday || 0))
        : 0;
      if (used >= limit) return prev;
      return {
        ...prev,
        mineDate: today,
        mineRunsToday: used + 1,
        mineLastRunAt: nowMs,
      };
    });
  };

  const handleFinishMineRun = (
    coinsEarned: number,
    gemsEarned: number,
    highestWaveCleared: number,
    tierId?: MineTierId
  ) => {
    const safeGems = Math.max(0, Math.min(MAX_MINE_GEMS_PER_RUN, Math.round(gemsEarned)));
    setSave((prev) => {
      const mLv = prev.mineLevel || 1;
      const goldCap = tierId ? getMineTierGoldCap(tierId, mLv) : getMineGoldCap(mLv);
      const safeCoins = Math.max(0, Math.min(goldCap, Math.round(coinsEarned)));
      return {
        ...prev,
        coins: prev.coins + safeCoins,
        gems: prev.gems + safeGems,
        mineHighestWave: Math.max(prev.mineHighestWave || 0, highestWaveCleared),
        mineTotalGoldMined: (prev.mineTotalGoldMined || 0) + safeCoins,
      };
    });
  };

  const handleUpgradeMine = (): boolean => {
    const curLv = Math.max(1, Math.min(MAX_MINE_LEVEL, Math.round(save.mineLevel || 1)));
    if (curLv >= MAX_MINE_LEVEL) return false;
    const cost = getMineUpgradeCost(curLv);
    if (save.coins < cost.coins || save.gems < cost.gems) return false;

    soundFx.playHeroLevelUp();
    setSave((prev) => {
      const prevLv = Math.max(1, Math.min(MAX_MINE_LEVEL, Math.round(prev.mineLevel || 1)));
      if (prevLv >= MAX_MINE_LEVEL) return prev;
      const prevCost = getMineUpgradeCost(prevLv);
      if (prev.coins < prevCost.coins || prev.gems < prevCost.gems) return prev;
      return {
        ...prev,
        coins: prev.coins - prevCost.coins,
        gems: prev.gems - prevCost.gems,
        mineLevel: prevLv + 1,
      };
    });
    return true;
  };

  const handleRecruitBoss = (bossKey: string): boolean => {
    const reqStageId = BOSS_STAGE_BY_KEY[bossKey];
    const tpl = CHARACTER_MAP[bossKey];
    if (!reqStageId || !tpl || !tpl.isBoss) return false;
    if (!save.clearedStageIds.includes(reqStageId)) return false;
    if (save.roster.some((h) => h.templateKey === bossKey)) return false;

    const recruited = createHeroFromTemplate(tpl, `boss-${bossKey}`);
    setSave((prev) => {
      if (
        !prev.clearedStageIds.includes(reqStageId) ||
        prev.roster.some((h) => h.templateKey === bossKey)
      ) {
        return prev;
      }
      return {
        ...prev,
        roster: [recruited, ...prev.roster],
      };
    });
    return true;
  };

  const handleSimpleUpgrade = (heroId: string, levels = 1) => {
    const requestedLevels = Math.max(1, levels);
    setSave((prev) => {
      const target = prev.roster.find((h) => h.id === heroId);
      if (!target) return prev;
      const curLv = Math.max(
        MIN_HERO_START_LEVEL,
        target.upgradeCount || MIN_HERO_START_LEVEL
      );
      const { steps, totalCost } = getMultiUpgradePlan(
        curLv,
        prev.coins,
        requestedLevels,
        target.rarity
      );
      if (steps <= 0 || totalCost <= 0) return prev;

      soundFx.playHeroLevelUp();
      return {
        ...prev,
        coins: prev.coins - totalCost,
        roster: prev.roster.map((h) =>
          h.id === heroId
            ? {
                ...h,
                upgradeCount: Math.min(
                  MAX_HERO_UPGRADE_LEVEL,
                  Math.max(MIN_HERO_START_LEVEL, h.upgradeCount || MIN_HERO_START_LEVEL) +
                    steps
                ),
              }
            : h
        ),
      };
    });
  };

  const handleInfuseGene = (
    heroId: string,
    updatedHero: HeroUnit,
    geneKey: string,
    geneCost: number,
    coinCost: number,
    gemCost: number
  ) => {
    setSave((prev) => {
      if (
        prev.coins < coinCost ||
        prev.gems < gemCost ||
        (prev.genes[geneKey] || 0) < geneCost
      ) {
        return prev;
      }
      return {
        ...prev,
        coins: prev.coins - coinCost,
        gems: prev.gems - gemCost,
        genes: {
          ...prev.genes,
          [geneKey]: (prev.genes[geneKey] || 0) - geneCost,
        },
        roster: prev.roster.map((h) => (h.id === heroId ? updatedHero : h)),
      };
    });
  };

  const handleSummonHero = (
    newHero: HeroUnit,
    geneKey: string,
    geneCost: number
  ) => {
    setSave((prev) => {
      if ((prev.genes[geneKey] || 0) < geneCost) return prev;
      return {
        ...prev,
        genes: {
          ...prev.genes,
          [geneKey]: (prev.genes[geneKey] || 0) - geneCost,
        },
        roster: [newHero, ...prev.roster],
      };
    });
  };

  const handleAscendHeroes = (mainHeroId: string, sacrificeIds: string[]) => {
    if (sacrificeIds.length < 2) return;
    setSave((prev) => {
      const mainHero = prev.roster.find((h) => h.id === mainHeroId);
      if (!mainHero) return prev;

      const ascCost = getAscensionCurrencyCost(mainHero);
      if (prev.coins < ascCost.coins || prev.gems < ascCost.gems) return prev;

      const sacrificeSet = new Set(sacrificeIds.slice(0, 2));
      const sacrifices = prev.roster.filter((h) => sacrificeSet.has(h.id));
      const ascended = ascendDuplicateHeroes(mainHero, sacrifices);
      if (!ascended) return prev;

      soundFx.playFusionSuccess();

      const nextRoster = prev.roster
        .filter((h) => !sacrificeSet.has(h.id))
        .map((h) => (h.id === mainHeroId ? ascended : h));

      let mainAlreadyInSquad = prev.squad.some((s) => s.heroId === mainHeroId);
      const nextSquad = prev.squad.map((slot) => {
        if (slot.heroId && sacrificeSet.has(slot.heroId)) {
          if (!mainAlreadyInSquad) {
            mainAlreadyInSquad = true;
            return { ...slot, heroId: mainHeroId };
          }
          return { ...slot, heroId: null };
        }
        return slot;
      });

      return {
        ...prev,
        coins: prev.coins - ascCost.coins,
        gems: prev.gems - ascCost.gems,
        roster: nextRoster,
        squad: nextSquad,
      };
    });
  };

  const handleSellHero = (
    heroId: string
  ): { coins: number; gems: number } | null => {
    if (save.roster.length <= 1) return null;
    const target = save.roster.find((h) => h.id === heroId);
    if (!target) return null;

    const payout = getHeroSellPrice(target);
    soundFx.playStoreBundle();

    setSave((prev) => {
      if (prev.roster.length <= 1) return prev;
      const curTarget = prev.roster.find((h) => h.id === heroId);
      if (!curTarget) return prev;
      const curPayout = getHeroSellPrice(curTarget);
      const nextRoster = prev.roster.filter((h) => h.id !== heroId);
      let nextSquad = prev.squad.map((slot) =>
        slot.heroId === heroId ? { ...slot, heroId: null } : slot
      );
      if (!nextSquad.some((s) => Boolean(s.heroId)) && nextRoster[0]) {
        nextSquad = nextSquad.map((slot, idx) =>
          idx === 0 ? { ...slot, heroId: nextRoster[0].id } : slot
        );
      }
      return {
        ...prev,
        coins: prev.coins + curPayout.coins,
        gems: prev.gems + curPayout.gems,
        roster: nextRoster,
        squad: nextSquad,
      };
    });

    return { coins: payout.coins, gems: payout.gems };
  };

  const handleUpdateSquad = (nextSquad: SquadSlot[]) => {
    setSave((prev) => ({ ...prev, squad: nextSquad }));
  };

  const handleUpgradeClan = () => {
    setSave((prev) => {
      if (prev.clan.level >= MAX_CLAN_LEVEL) return prev;
      const cost = getClanUpgradeCost(prev.clan.level);
      if (
        prev.coins < cost.coins ||
        prev.gems < cost.gems ||
        prev.clan.xp < cost.xpNeeded
      ) {
        return prev;
      }
      soundFx.playVictory();
      const nextLv = prev.clan.level + 1;
      const currentUnlocked = getUnlockedSlotIndices(prev.clan);
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        gems: prev.gems - cost.gems,
        clan: {
          level: nextLv,
          xp: prev.clan.xp - cost.xpNeeded,
          maxXp: getClanUpgradeCost(nextLv).xpNeeded,
          unlockedSlotIndices: currentUnlocked,
        },
      };
    });
  };

  const handleUnlockAutoSkill = (): boolean => {
    if (save.autoSkillUnlocked) return true;
    if (
      save.coins < AUTO_SKILL_UNLOCK_COST.coins ||
      save.gems < AUTO_SKILL_UNLOCK_COST.gems
    ) {
      return false;
    }
    soundFx.playQuestClaim();
    setSave((prev) => {
      if (prev.autoSkillUnlocked) return prev;
      if (
        prev.coins < AUTO_SKILL_UNLOCK_COST.coins ||
        prev.gems < AUTO_SKILL_UNLOCK_COST.gems
      ) {
        return prev;
      }
      return {
        ...prev,
        coins: prev.coins - AUTO_SKILL_UNLOCK_COST.coins,
        gems: prev.gems - AUTO_SKILL_UNLOCK_COST.gems,
        autoSkillUnlocked: true,
      };
    });
    return true;
  };

  const handleUnlockClanSlot = (slotIndex: number) => {
    if (slotIndex < 0 || slotIndex >= 6) return;
    setSave((prev) => {
      const budget = getUnlockedClanSlots(prev.clan.level);
      const currentUnlocked = getUnlockedSlotIndices(prev.clan);
      if (currentUnlocked.length >= budget || currentUnlocked.includes(slotIndex)) {
        return prev;
      }
      soundFx.playSquadPlace();
      return {
        ...prev,
        clan: {
          ...prev.clan,
          unlockedSlotIndices: [...currentUnlocked, slotIndex],
        },
      };
    });
  };

  const handleResetClanSlots = () => {
    soundFx.playUiClick();
    setSave((prev) => ({
      ...prev,
      clan: {
        ...prev.clan,
        unlockedSlotIndices: [],
      },
      squad: prev.squad.map((slot) => ({ ...slot, heroId: null })),
    }));
  };

  const handlePurchasePackage = (pkg: StorePackage): string[] => {
    const rolledCounts: Record<string, number> = {};
    const grantedNames: string[] = [];
    for (let i = 0; i < pkg.randomGenesCount; i++) {
      const pick = pickWeightedTemplateByRarity();
      rolledCounts[pick.key] = (rolledCounts[pick.key] || 0) + 1;
      const label = getCharName(pick, lang);
      if (grantedNames.length < 5 && !grantedNames.includes(label)) {
        grantedNames.push(label);
      }
    }
    setSave((prev) => {
      const nextGenes = { ...prev.genes };
      for (const [key, qty] of Object.entries(rolledCounts)) {
        nextGenes[key] = (nextGenes[key] || 0) + qty;
      }
      return {
        ...prev,
        coins: prev.coins + pkg.coinsGrant,
        gems: prev.gems + pkg.gemsGrant,
        clan: { ...prev.clan, xp: prev.clan.xp + pkg.clanXpGrant },
        genes: nextGenes,
      };
    });
    return grantedNames;
  };

  const handleOpenChest = (
    chest: LuckyChestDef
  ): LuckyChestDropReward[] | null => {
    const balance = chest.currency === 'coins' ? save.coins : save.gems;
    if (balance < chest.cost) return null;

    const rolledTemplates = rollChestCharacterTemplates(chest);
    const simulatedOwned = new Set(save.roster.map((h) => h.templateKey));
    const dropRewards: LuckyChestDropReward[] = rolledTemplates.map((tpl) => {
      const alreadyOwned = simulatedOwned.has(tpl.key);
      if (!alreadyOwned) {
        simulatedOwned.add(tpl.key);
        return {
          templateKey: tpl.key,
          rarity: tpl.rarity,
          isNewHero: true,
          genesGranted: 5,
          levelBonus: 0,
        };
      }
      return {
        templateKey: tpl.key,
        rarity: tpl.rarity,
        isNewHero: false,
        genesGranted: DUPLICATE_GENE_REWARD[tpl.rarity],
        levelBonus: 0,
      };
    });

    const batchTag = Date.now().toString(36);
    setSave((prev) => {
      const curBal = chest.currency === 'coins' ? prev.coins : prev.gems;
      if (curBal < chest.cost) return prev;

      const nextGenes = { ...prev.genes };
      const nextRoster = prev.roster.map((h) => ({ ...h }));

      dropRewards.forEach((reward, idx) => {
        const tpl = CHARACTER_MAP[reward.templateKey];
        if (!tpl) return;
        nextGenes[tpl.key] = (nextGenes[tpl.key] || 0) + reward.genesGranted;

        // Add every pulled hero card (new OR duplicate) to roster so 3 duplicates can be merged to ascend rarity!
        nextRoster.unshift(
          createHeroFromTemplate(tpl, `chest-${batchTag}-${idx}`)
        );
      });

      return {
        ...prev,
        coins: chest.currency === 'coins' ? prev.coins - chest.cost : prev.coins,
        gems: chest.currency === 'gems' ? prev.gems - chest.cost : prev.gems,
        genes: nextGenes,
        roster: nextRoster,
      };
    });

    return dropRewards;
  };

  const handleBuySkill = (skillDef: ShopSkillDef): boolean => {
    const balance = skillDef.currency === 'coins' ? save.coins : save.gems;
    if (balance < skillDef.price) return false;

    setSave((prev) => {
      const prevOwned = prev.purchasedSkillIds || [];
      const curBal = skillDef.currency === 'coins' ? prev.coins : prev.gems;
      if (curBal < skillDef.price) return prev;
      return {
        ...prev,
        coins:
          skillDef.currency === 'coins' ? prev.coins - skillDef.price : prev.coins,
        gems:
          skillDef.currency === 'gems' ? prev.gems - skillDef.price : prev.gems,
        purchasedSkillIds: [...prevOwned, skillDef.id],
      };
    });
    return true;
  };

  const handleEquipSkill = (
    heroId: string,
    skillId: string | null,
    transferFromHeroId?: string
  ) => {
    setSave((prev) => {
      const targetHero = prev.roster.find((h) => h.id === heroId);
      if (!targetHero) return prev;

      // Unequip Slot 2 on targetHero
      if (!skillId) {
        if (!targetHero.equippedSkillId) return prev;
        return {
          ...prev,
          roster: prev.roster.map((h) =>
            h.id === heroId ? { ...h, equippedSkillId: undefined } : h
          ),
        };
      }

      if (targetHero.equippedSkillId === skillId) return prev;
      const def = SHOP_SKILL_MAP[skillId];
      if (!def || !isSkillCompatibleWithHero(def, targetHero)) return prev;

      const ownedCopies = getOwnedSkillCopyCount(
        skillId,
        prev.purchasedSkillIds || []
      );
      if (ownedCopies <= 0) return prev;

      const otherHolders = prev.roster.filter(
        (h) => h.id !== heroId && h.equippedSkillId === skillId
      );

      // Free copy available in inventory -> equip directly into Slot 2
      if (ownedCopies > otherHolders.length) {
        return {
          ...prev,
          roster: prev.roster.map((h) =>
            h.id === heroId ? { ...h, equippedSkillId: skillId } : h
          ),
        };
      }

      // All copies are in use -> must transfer from another compatible holder
      const sourceHolder =
        (transferFromHeroId &&
          otherHolders.find((h) => h.id === transferFromHeroId)) ||
        (otherHolders.length === 1 ? otherHolders[0] : undefined);
      if (!sourceHolder) return prev;

      return {
        ...prev,
        roster: prev.roster.map((h) => {
          if (h.id === heroId) return { ...h, equippedSkillId: skillId };
          if (h.id === sourceHolder.id) return { ...h, equippedSkillId: undefined };
          return h;
        }),
      };
    });
  };

  const handleClaimDaily = () => {
    const today = getTodayKey();
    setSave((prev) => {
      if (prev.lastDailyClaimDate === today) return prev;
      const nextGenes = { ...prev.genes };
      for (let i = 0; i < 3; i++) {
        const pick = pickWeightedTemplateByRarity();
        nextGenes[pick.key] = (nextGenes[pick.key] || 0) + 1;
      }
      return {
        ...prev,
        coins: prev.coins + 125,
        gems: prev.gems + 12,
        genes: nextGenes,
        lastDailyClaimDate: today,
      };
    });
  };

  const todayStoreKey = getTodayKey();
  const isSameDailyStoreDay = save.dailyStoreDate === todayStoreKey;
  const dailyStoreFreeClaimed = isSameDailyStoreDay
    ? Boolean(save.dailyStoreFreeClaimed)
    : false;
  const dailyStoreAdCount = isSameDailyStoreDay
    ? Math.max(0, Math.min(2, save.dailyStoreAdCount || 0))
    : 0;
  const dailyStoreBoughtOfferIds = isSameDailyStoreDay
    ? save.dailyStoreBoughtOfferIds || []
    : [];

  const handleClaimDailyStoreReward = (
    source: 'free' | 'ad'
  ): DailyRandomReward | null => {
    const today = getTodayKey();
    const sameDay = save.dailyStoreDate === today;
    const freeUsed = sameDay ? Boolean(save.dailyStoreFreeClaimed) : false;
    const adUsed = sameDay ? Math.max(0, Math.min(2, save.dailyStoreAdCount || 0)) : 0;

    if (source === 'free' && freeUsed) return null;
    if (source === 'ad' && (!freeUsed || adUsed >= 2)) return null;

    // Random Coins (80..300, max 300) OR Gems (2..8, max 8)
    const grantCoins = Math.random() < 0.58;
    const reward: DailyRandomReward = grantCoins
      ? {
          currency: 'coins',
          amount: Math.min(300, (Math.floor(Math.random() * 45) + 16) * 5), // 80..300 step 5
        }
      : {
          currency: 'gems',
          amount: Math.min(8, Math.floor(Math.random() * 7) + 2), // 2..8
        };

    setSave((prev) => {
      const pSameDay = prev.dailyStoreDate === today;
      const pFreeUsed = pSameDay ? Boolean(prev.dailyStoreFreeClaimed) : false;
      const pAdUsed = pSameDay ? Math.max(0, Math.min(2, prev.dailyStoreAdCount || 0)) : 0;
      const pBought = pSameDay ? prev.dailyStoreBoughtOfferIds || [] : [];

      if (source === 'free' && pFreeUsed) return prev;
      if (source === 'ad' && (!pFreeUsed || pAdUsed >= 2)) return prev;

      return {
        ...prev,
        coins: reward.currency === 'coins' ? prev.coins + reward.amount : prev.coins,
        gems: reward.currency === 'gems' ? prev.gems + reward.amount : prev.gems,
        dailyStoreDate: today,
        dailyStoreFreeClaimed: source === 'free' ? true : pFreeUsed,
        dailyStoreAdCount: source === 'ad' ? Math.min(2, pAdUsed + 1) : pAdUsed,
        dailyStoreBoughtOfferIds: pBought,
      };
    });

    return reward;
  };

  const handleBuyDailyOffer = (offer: DailyStoreOffer): boolean => {
    const today = getTodayKey();
    const balance = offer.currency === 'coins' ? save.coins : save.gems;
    if (balance < offer.price) return false;
    const alreadyBought =
      save.dailyStoreDate === today &&
      (save.dailyStoreBoughtOfferIds || []).includes(offer.id);
    if (alreadyBought) return false;

    setSave((prev) => {
      const pSameDay = prev.dailyStoreDate === today;
      const pBought = pSameDay ? prev.dailyStoreBoughtOfferIds || [] : [];
      if (pBought.includes(offer.id)) return prev;
      const curBal = offer.currency === 'coins' ? prev.coins : prev.gems;
      if (curBal < offer.price) return prev;

      const nextGenes = { ...prev.genes };
      let nextPurchasedSkills = prev.purchasedSkillIds || [];
      if (offer.kind === 'shard' && offer.templateKey && offer.shardCount) {
        nextGenes[offer.templateKey] =
          (nextGenes[offer.templateKey] || 0) + offer.shardCount;
      } else if (offer.kind === 'skill' && offer.skillDef) {
        nextPurchasedSkills = [...nextPurchasedSkills, offer.skillDef.id];
      } else {
        return prev;
      }

      return {
        ...prev,
        coins: offer.currency === 'coins' ? prev.coins - offer.price : prev.coins,
        gems: offer.currency === 'gems' ? prev.gems - offer.price : prev.gems,
        genes: nextGenes,
        purchasedSkillIds: nextPurchasedSkills,
        dailyStoreDate: today,
        dailyStoreFreeClaimed: pSameDay ? Boolean(prev.dailyStoreFreeClaimed) : false,
        dailyStoreAdCount: pSameDay
          ? Math.max(0, Math.min(2, prev.dailyStoreAdCount || 0))
          : 0,
        dailyStoreBoughtOfferIds: [...pBought, offer.id],
      };
    });

    return true;
  };

  const handleClaimQuest = (quest: QuestDef) => {
    setSave((prev) => {
      const claimed = prev.claimedQuestIds || [];
      if (claimed.includes(quest.id) || !quest.isCompleted(prev)) return prev;
      const nextGenes = { ...prev.genes };
      if (quest.geneKey && quest.geneCount) {
        nextGenes[quest.geneKey] =
          (nextGenes[quest.geneKey] || 0) + quest.geneCount;
      }
      return {
        ...prev,
        coins: prev.coins + quest.coins,
        gems: prev.gems + quest.gems,
        genes: nextGenes,
        claimedQuestIds: [...claimed, quest.id],
      };
    });
  };

  const handleAdminGrant = (patch: {
    coins?: number;
    gems?: number;
    clanLevel?: number;
    allGenesDelta?: number;
  }) => {
    setSave((prev) => {
      const nextGenes = { ...prev.genes };
      if (patch.allGenesDelta) {
        for (const tpl of CHARACTERS_24) {
          nextGenes[tpl.key] = (nextGenes[tpl.key] || 0) + patch.allGenesDelta;
        }
      }
      return {
        ...prev,
        coins: prev.coins + (patch.coins || 0),
        gems: prev.gems + (patch.gems || 0),
        clan: patch.clanLevel
          ? (() => {
              const nextClanLv = Math.max(
                1,
                Math.min(MAX_CLAN_LEVEL, Math.round(patch.clanLevel))
              );
              const nextBudget = getUnlockedClanSlots(nextClanLv);
              const nextUnlocked = getUnlockedSlotIndices({
                level: nextClanLv,
                unlockedSlotIndices: prev.clan.unlockedSlotIndices,
              }).slice(0, nextBudget);
              return {
                level: nextClanLv,
                xp: prev.clan.xp,
                maxXp: getClanUpgradeCost(nextClanLv).xpNeeded,
                unlockedSlotIndices: nextUnlocked,
              };
            })()
          : prev.clan,
        genes: nextGenes,
      };
    });
  };

  const handleUpdateCharacterOverride = (
    charKey: string,
    override: GameSaveState['characterOverrides'][string]
  ) => {
    setSave((prev) => ({
      ...prev,
      characterOverrides: {
        ...prev.characterOverrides,
        [charKey]: override,
      },
    }));
  };

  const handleUpdateStorePackage = (pkg: StorePackage) => {
    setSave((prev) => ({
      ...prev,
      storeCatalogVersion: CURRENT_STORE_CATALOG_VERSION,
      storePackages: prev.storePackages.map((p) => (p.id === pkg.id ? pkg : p)),
    }));
  };

  const handleBumpVersion = (kind: 'patch' | 'minor', summaryFa: string) => {
    setSave((prev) => {
      const nextVer = bumpSemver(prev.version, kind);
      return {
        ...prev,
        version: nextVer,
        changelog: [
          { version: nextVer, summaryFa, timestamp: 'تغییرات' },
          ...prev.changelog,
        ],
      };
    });
  };

  const handleResetSave = () => {
    setSave((prev) => ({
      ...createInitialSave(),
      language: prev.language || 'fa',
    }));
    setView('hub');
  };

  const BackIcon = lang === 'en' ? ArrowLeft : ArrowRight;

  return (
    <div className="h-full w-full overflow-hidden bg-[#06090F] text-slate-100 flex flex-col">
      {screenMode === 'title' ? (
        <TitleScreen
          version={save.version}
          changelog={save.changelog}
          soundEnabled={save.soundEnabled}
          musicEnabled={save.musicEnabled !== false}
          lang={lang}
          onStartGame={() => {
            soundFx.unlockAndStartMusic();
            setView('hub');
            setScreenMode('game');
          }}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleLang={handleToggleLang}
          onResetSave={handleResetSave}
          onOpenGameGuide={() => setGameGuideState({ open: true, firstTime: false })}
        />
      ) : view === 'hub' ? (
        <TownHub
          save={save}
          lang={lang}
          availableRewards={availableRewards}
          readyFusionCount={fusionSummary.uniqueReadyFormCount}
          remainingMineRuns={remainingMineRuns}
          onSelectView={(nextV) => {
            soundFx.unlockAndStartMusic();
            if (nextV === 'store') setStoreInitialTab('chests');
            if (nextV === 'lab') setLabInitialHeroId(null);
            setView(nextV);
          }}
          onOpenQuests={() => setQuestsOpen(true)}
          onOpenBossGuide={() => setBossGuideOpen(true)}
          onOpenHeroGuide={() => setHeroGuideState({ open: true })}
          onOpenGameGuide={() => setGameGuideState({ open: true, firstTime: false })}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleLang={handleToggleLang}
          onReturnTitle={() => setScreenMode('title')}
        />
      ) : (
        <div className="relative flex-1 min-h-0 w-full overflow-hidden flex flex-col">
          {/* Shared atmospheric backdrop behind sub-scenes isolated in GPU strict layer so scrolling lists never tear */}
          {view !== 'battle' && view !== 'mine' && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden gpu-strict">
              <img
                src={ARENA_BACKDROP_URL}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="animate-bg-breeze pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-20"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06090F]/80 via-[#080D18]/85 to-[#06090F]" />
              <AmbientBackdrop variant="castle" />
            </div>
          )}

          {/* Backdrop to dismiss sliding Battle Map Settings drawer cleanly */}
          {!inLiveCombat && view === 'battle' && battleControlsOpen && (
            <div
              aria-hidden="true"
              onClick={() => setBattleControlsOpen(false)}
              className="fixed inset-0 z-[38]"
            />
          )}

          {/* Bar-less Floating Corner HUD Integrated Directly Into Battle Map & Game Scenes */}
          {!inLiveCombat && (
            <div className="pointer-events-none absolute top-[max(0.5rem,env(safe-area-inset-top,0px))] inset-x-1.5 sm:inset-x-4 z-40 flex items-center justify-between gap-1 sm:gap-2 text-[10.5px] min-[380px]:text-[11px] sm:text-xs">
              <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setView('hub');
                  }}
                  className="min-h-[30px] sm:min-h-[32px] px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#0A0F19]/92 hover:bg-[#131C30] border border-white/15 text-amber-300 font-bold flex items-center gap-1 shadow-lg cursor-pointer shrink-0"
                >
                  <BackIcon size={12} aria-hidden="true" />
                  <Castle size={12} aria-hidden="true" />
                  <span className="hidden sm:inline">{tr(lang, 'قلعه', 'Castle')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStoreInitialTab('chests');
                    setView('store');
                  }}
                  className="min-h-[30px] sm:min-h-[32px] px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#0A0F19]/92 border border-amber-400/30 hover:border-amber-400/60 flex items-center gap-1 font-mono-num shadow-lg cursor-pointer shrink-0"
                >
                  <Coins size={11} className="text-amber-300" aria-hidden="true" />
                  <span className="font-bold text-amber-200">
                    {save.coins.toLocaleString('en-US')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStoreInitialTab('chests');
                    setView('store');
                  }}
                  className="min-h-[30px] sm:min-h-[32px] px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#0A0F19]/92 border border-sky-400/30 hover:border-sky-400/60 flex items-center gap-1 font-mono-num shadow-lg cursor-pointer shrink-0"
                >
                  <Gem size={11} className="text-sky-300" aria-hidden="true" />
                  <span className="font-bold text-sky-200">
                    {save.gems.toLocaleString('en-US')}
                  </span>
                </button>
              </div>

              <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    setQuestsOpen(true);
                  }}
                  className="min-h-[30px] sm:min-h-[32px] px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#0A0F19]/92 hover:bg-[#131C30] border border-amber-400/35 text-amber-300 font-bold flex items-center gap-1 shadow-lg cursor-pointer"
                  aria-label={tr(lang, 'مأموریت‌ها', 'Quests')}
                >
                  <Gift size={12} aria-hidden="true" />
                  {availableRewards > 0 && (
                    <span className="px-1 rounded bg-amber-400 text-slate-950 text-[9.5px] font-mono-num leading-tight">
                      {availableRewards}
                    </span>
                  )}
                </button>

                {view === 'battle' ? (
                  <>
                    {/* Sliding Collapsible Window Handle on Battle Map */}
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playUiClick();
                        setBattleControlsOpen((prev) => !prev);
                      }}
                      aria-expanded={battleControlsOpen}
                      aria-label={tr(lang, 'تنظیمات', 'Settings')}
                      className={`min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 py-1 rounded-xl border font-bold flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors ${
                        battleControlsOpen
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-[#0A0F19]/92 hover:bg-[#131C30] border-cyan-400/35 text-slate-100'
                      }`}
                    >
                      <Settings size={12} aria-hidden="true" />
                      <span>{tr(lang, 'تنظیمات', 'Settings')}</span>
                      <ChevronDown
                        size={12}
                        aria-hidden="true"
                        className={`transition-transform duration-200 ${
                          battleControlsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {/* Collapsible Sliding Windowed Panel for Sound, Music, Language & Settings */}
                    <div
                      className={`absolute top-full mt-1.5 end-0 z-50 w-56 max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-120px)] overflow-y-auto rounded-2xl bg-[#0D1320]/96 backdrop-blur-md border border-cyan-400/35 shadow-2xl p-2.5 space-y-1.5 origin-top transition-all duration-200 ease-out ${
                        battleControlsOpen
                          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                          : 'opacity-0 -translate-y-2 scale-95 pointer-events-none'
                      }`}
                    >
                      <div className="flex items-center justify-between px-1 pb-1.5 border-b border-white/10">
                        <span className="text-[11px] font-extrabold text-cyan-300 flex items-center gap-1.5">
                          <Settings size={12} aria-hidden="true" />
                          <span>{tr(lang, 'تنظیمات', 'Settings')}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playUiClick();
                            setBattleControlsOpen(false);
                          }}
                          className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white cursor-pointer"
                          aria-label={tr(lang, 'بستن کشویی', 'Collapse Drawer')}
                        >
                          <X size={12} />
                        </button>
                      </div>

                      {/* Sound Toggle */}
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#131B2C] hover:bg-[#1B263D] border border-white/10 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-slate-200">
                          {save.soundEnabled ? (
                            <Volume2 size={14} className="text-emerald-300" aria-hidden="true" />
                          ) : (
                            <VolumeX size={14} className="text-slate-500" aria-hidden="true" />
                          )}
                          <span>{tr(lang, 'افکت صوتی (صدا)', 'Sound Effects')}</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            save.soundEnabled
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-700/60 text-slate-400'
                          }`}
                        >
                          {save.soundEnabled ? tr(lang, 'روشن', 'ON') : tr(lang, 'خاموش', 'OFF')}
                        </span>
                      </button>

                      {/* Music Toggle */}
                      <button
                        type="button"
                        onClick={handleToggleMusic}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#131B2C] hover:bg-[#1B263D] border border-white/10 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-slate-200">
                          <Music
                            size={14}
                            className={
                              save.musicEnabled !== false ? 'text-amber-300' : 'text-slate-500'
                            }
                            aria-hidden="true"
                          />
                          <span>{tr(lang, 'موزیک پس‌زمینه', 'Music')}</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            save.musicEnabled !== false
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-700/60 text-slate-400'
                          }`}
                        >
                          {save.musicEnabled !== false
                            ? tr(lang, 'روشن', 'ON')
                            : tr(lang, 'خاموش', 'OFF')}
                        </span>
                      </button>

                      {/* Language Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playUiClick();
                          handleToggleLang();
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#131B2C] hover:bg-[#1B263D] border border-white/10 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-slate-200">
                          <Globe size={14} className="text-cyan-300" aria-hidden="true" />
                          <span>{tr(lang, 'زبان بازی', 'Language')}</span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-extrabold">
                          {lang === 'fa' ? 'فارسی (FA)' : 'English (EN)'}
                        </span>
                      </button>

                      {/* Go to Settings (Admin Tower) */}
                      <button
                        type="button"
                        onClick={() => {
                          setBattleControlsOpen(false);
                          setView('admin');
                        }}
                        className="w-full px-2.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 flex items-center justify-between gap-2 text-xs font-extrabold text-amber-200 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Settings size={14} className="text-amber-300" aria-hidden="true" />
                          <span>{tr(lang, 'ورود به بخش تنظیمات', 'Open Settings')}</span>
                        </span>
                        <span className="text-[10px] text-amber-300">←</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playUiClick();
                        handleToggleLang();
                      }}
                      className="min-h-[30px] sm:min-h-[32px] px-1.5 sm:px-2 py-1 rounded-xl bg-[#0A0F19]/92 hover:bg-[#131C30] border border-white/15 text-slate-200 font-bold flex items-center gap-1 shadow-lg cursor-pointer"
                      aria-label={tr(lang, 'تغییر زبان', 'Toggle language')}
                    >
                      <Globe size={11} className="text-cyan-300" aria-hidden="true" />
                      <span>{lang === 'fa' ? 'EN' : 'فا'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleMusic}
                      className={`min-h-[30px] sm:min-h-[32px] w-7 sm:w-8 rounded-xl bg-[#0A0F19]/92 hover:bg-[#131C30] border flex items-center justify-center shadow-lg cursor-pointer ${
                        save.musicEnabled !== false
                          ? 'border-amber-400/35 text-amber-300'
                          : 'border-white/15 text-slate-500'
                      }`}
                      aria-label={tr(lang, 'موزیک بازی', 'Game Music')}
                    >
                      <Music size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleSound}
                      className="min-h-[30px] sm:min-h-[32px] w-7 sm:w-8 rounded-xl bg-[#0A0F19]/92 hover:bg-[#131C30] border border-white/15 text-slate-200 flex items-center justify-center shadow-lg cursor-pointer"
                      aria-label={tr(lang, 'صدا', 'Sound')}
                    >
                      {save.soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setView(view === 'admin' ? 'hub' : 'admin');
                      }}
                      className={`min-h-[30px] sm:min-h-[32px] w-7 sm:w-8 rounded-xl border flex items-center justify-center shadow-lg cursor-pointer ${
                        view === 'admin'
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-[#0A0F19]/92 hover:bg-[#131C30] border-white/15 text-slate-300'
                      }`}
                      aria-label={tr(lang, 'برج مدیریت', 'Admin Tower')}
                    >
                      <Settings size={12} />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <main
            className={`relative z-10 flex-1 min-h-0 w-full flex flex-col overflow-hidden ${
              view === 'battle' || view === 'mine'
                ? inLiveCombat
                  ? 'max-w-[1440px] mx-auto p-0 sm:p-1.5'
                  : 'max-w-[1440px] mx-auto px-1.5 sm:px-3 pt-[calc(var(--hud-top)+env(safe-area-inset-top,0px))] pb-[calc(var(--nav-h)+env(safe-area-inset-bottom,0px))]'
                : 'max-w-[1320px] mx-auto px-2 sm:px-3.5 pt-[calc(var(--hud-top)+env(safe-area-inset-top,0px))] pb-[calc(var(--nav-h)+env(safe-area-inset-bottom,0px))]'
            }`}
          >
            <GameErrorBoundary
              key={view}
              lang={lang}
              onRecoverHub={() => {
                setInLiveCombat(false);
                setView('hub');
              }}
            >

          {view === 'battle' && (
            <CombatArena
              save={save}
              lang={lang}
              onBattleVictory={handleBattleVictory}
              onBattleActiveChange={setInLiveCombat}
              onOpenBossGuide={() => setBossGuideOpen(true)}
              onRecruitBoss={handleRecruitBoss}
              onOpenMine={() => {
                setInLiveCombat(false);
                setView('mine');
              }}
              onUnlockAutoSkill={handleUnlockAutoSkill}
              onNavigateView={(v) => {
                setInLiveCombat(false);
                if (v === 'lab') setLabInitialHeroId(null);
                setView(v);
              }}
            />
          )}

          {view === 'mine' && (
            <GoldMineArena
              save={save}
              lang={lang}
              onConsumeMineEntry={handleConsumeMineEntry}
              onFinishMineRun={handleFinishMineRun}
              onUpgradeMine={handleUpgradeMine}
              onBattleActiveChange={setInLiveCombat}
              onUnlockAutoSkill={handleUnlockAutoSkill}
              onNavigateView={(v) => {
                setInLiveCombat(false);
                setView(v);
              }}
            />
          )}

          {view === 'lab' && (
            <MutationLab
              roster={save.roster}
              genes={save.genes}
              coins={save.coins}
              gems={save.gems}
              lang={lang}
              initialHeroId={labInitialHeroId}
              onInfuseGene={handleInfuseGene}
              onAscendHeroes={handleAscendHeroes}
            />
          )}

          {view === 'summon' && (
            <SummonView
              roster={save.roster}
              genes={save.genes}
              lang={lang}
              onSummonHero={handleSummonHero}
            />
          )}

          {view === 'barracks' && (
            <BarracksClan
              roster={save.roster}
              squad={save.squad}
              clan={save.clan}
              coins={save.coins}
              gems={save.gems}
              lang={lang}
              onUpdateSquad={handleUpdateSquad}
              onUpgradeClan={handleUpgradeClan}
              onUnlockClanSlot={handleUnlockClanSlot}
              onResetClanSlots={handleResetClanSlots}
              onGoBattle={() => {
                setView('battle');
              }}
            />
          )}

          {view === 'heroes' && (
            <HeroHall
              roster={save.roster}
              genes={save.genes}
              coins={save.coins}
              gems={save.gems}
              purchasedSkillIds={save.purchasedSkillIds || []}
              squadHeroIds={squadHeroIds}
              lang={lang}
              onSimpleUpgrade={handleSimpleUpgrade}
              onAscendHeroes={handleAscendHeroes}
              onSellHero={handleSellHero}
              onEquipSkill={handleEquipSkill}
              onGoLab={(heroId) => {
                setLabInitialHeroId(heroId || null);
                setView('lab');
              }}
              onGoSkillShop={() => {
                setView('skills');
              }}
              onOpenHeroGuide={(heroKey) =>
                setHeroGuideState({ open: true, initialKey: heroKey })
              }
            />
          )}

          {view === 'skills' && (
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-6">
              <SkillShopPanel
                coins={save.coins}
                gems={save.gems}
                roster={save.roster}
                purchasedSkillIds={save.purchasedSkillIds || []}
                autoSkillUnlocked={Boolean(save.autoSkillUnlocked)}
                lang={lang}
                onBuySkill={handleBuySkill}
                onEquipSkill={handleEquipSkill}
                onUnlockAutoSkill={handleUnlockAutoSkill}
              />
            </div>
          )}

          {view === 'guild' && (
            <OnlineGuildSoon
              clan={save.clan}
              lang={lang}
              onGoBarracks={() => {
                setView('barracks');
              }}
              onGoBattle={() => {
                setView('battle');
              }}
            />
          )}

          {view === 'store' && (
            <TomanStore
              coins={save.coins}
              gems={save.gems}
              packages={save.storePackages}
              roster={save.roster}
              purchasedSkillIds={save.purchasedSkillIds || []}
              autoSkillUnlocked={Boolean(save.autoSkillUnlocked)}
              dailyFreeClaimed={dailyStoreFreeClaimed}
              dailyAdCount={dailyStoreAdCount}
              dailyBoughtOfferIds={dailyStoreBoughtOfferIds}
              initialTab={storeInitialTab}
              lang={lang}
              onPurchasePackage={handlePurchasePackage}
              onOpenChest={handleOpenChest}
              onBuySkill={handleBuySkill}
              onEquipSkill={handleEquipSkill}
              onUnlockAutoSkill={handleUnlockAutoSkill}
              onClaimDailyReward={handleClaimDailyStoreReward}
              onBuyDailyOffer={handleBuyDailyOffer}
            />
          )}

          {view === 'admin' && (
            <AdminPanel
              save={save}
              lang={lang}
              onAdminGrant={handleAdminGrant}
              onUpdateCharacterOverride={handleUpdateCharacterOverride}
              onUpdateStorePackage={handleUpdateStorePackage}
              onBumpVersion={handleBumpVersion}
            />
          )}
            </GameErrorBoundary>
          </main>
        </div>
      )}

      {/* Fixed Bottom Tab Bar across all game views (except active live combat) */}
      {screenMode === 'game' &&
        !((view === 'battle' || view === 'mine') && inLiveCombat) && (
        <BottomNavBar
          activeView={view}
          lang={lang}
          ascendReadyCount={ascendReadyCount}
          summonReadyCount={summonReadyCount}
          readyFusionCount={fusionSummary.uniqueReadyFormCount}
          purchasedSkillsCount={(save.purchasedSkillIds || []).length}
          remainingMineRuns={remainingMineRuns}
          clanSlotsLabel={`${unlockedClanSlots}/6`}
          onSelectView={(nextView) => {
            soundFx.unlockAndStartMusic();
            setInLiveCombat(false);
            if (nextView === 'store') setStoreInitialTab('chests');
            if (nextView === 'lab') setLabInitialHeroId(null);
            setView(nextView);
          }}
        />
      )}

      {questsOpen && (
        <QuestsModal
          save={save}
          lang={lang}
          onClaimDaily={handleClaimDaily}
          onClaimQuest={handleClaimQuest}
          onClose={() => setQuestsOpen(false)}
        />
      )}

      {bossGuideOpen && (
        <BossGuideModal
          save={save}
          lang={lang}
          onRecruitBoss={handleRecruitBoss}
          onClose={() => setBossGuideOpen(false)}
        />
      )}

      {heroGuideState.open && (
        <HeroGuideModal
          roster={save.roster}
          lang={lang}
          initialHeroKey={heroGuideState.initialKey}
          onClose={() => setHeroGuideState({ open: false })}
        />
      )}

      {gameGuideState.open && (
        <GameGuideModal
          lang={lang}
          isFirstTime={gameGuideState.firstTime}
          onComplete={handleCompleteGameGuide}
        />
      )}

      <SpriteZoomModal lang={lang} />
    </div>
  );
}
