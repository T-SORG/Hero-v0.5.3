import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  FlaskConical,
  Gem,
  Gift,
  Layers,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP, ELEMENT_META, RARITY_META } from '../data/characters24';
import { EXACT_FUSIONS } from '../data/chimeraCatalog';
import { ElementType, GameLanguage, RarityType } from '../types/game';
import { getCharName, getElementName, getRarityName, tr } from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SkillEmblem } from './SkillEmblem';
import type { GameView } from './TownHub';

interface GameGuideModalProps {
  lang: GameLanguage;
  isFirstTime?: boolean;
  onComplete: (targetView?: GameView) => void;
}

interface GuideStepMeta {
  id: string;
  numLabel: string;
  shortTitleFa: string;
  shortTitleEn: string;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
}

const GUIDE_STEPS: GuideStepMeta[] = [
  {
    id: 'castle',
    numLabel: '01',
    shortTitleFa: 'قلعه و هدف',
    shortTitleEn: 'Castle',
    titleFa: 'خوش‌آمدید به قلعه عصر کیمرا',
    titleEn: 'Welcome to Chimera Era Citadel',
    subtitleFa: 'ساختمان‌های اصلی قلعه و مسیر پیشرفت از سطح ۱ تا تاج اسطوره‌ها',
    subtitleEn: 'Explore the citadel buildings and your path from Level 1 to Mythic Crown',
  },
  {
    id: 'battle',
    numLabel: '02',
    shortTitleFa: 'پادگان و نبرد',
    shortTitleEn: 'Squad & Battle',
    titleFa: 'چیدمان خط مقدم و نبرد هم‌زمان ۶ در مقابل ۶',
    titleEn: 'Formation Strategy & Live 6v6 Combat',
    subtitleFa: 'چگونه جایگاه‌های کلن را باز کنید و تیم را هوشمندانه بچینید',
    subtitleEn: 'Unlock clan slots, balance frontline tanks, and focus priority targets',
  },
  {
    id: 'growth',
    numLabel: '03',
    shortTitleFa: 'ارتقا و تکامل',
    shortTitleEn: 'Upgrade & 3x',
    titleFa: 'سطح ۵، مهارت‌ها و تکامل سه‌کارت (۳×)',
    titleEn: 'Level 5 Skills & 3-Card Rarity Ascension',
    subtitleFa: 'کلید قدرتمندشدن سریع قهرمانان و عبور از مراحل سخت',
    subtitleEn: 'Unlock unique abilities at Lv 5 and merge 3 copies to climb rarities',
  },
  {
    id: 'chimera',
    numLabel: '04',
    shortTitleFa: 'آزمایشگاه کیمرا',
    shortTitleEn: 'Chimera Lab',
    titleFa: 'احضار با نشان و ترکیب افسانه‌ای کیمرا',
    titleEn: 'Shard Summoning & Chimera Fusion',
    subtitleFa: 'ساخت هیولاهای جهش‌یافته منحصربه‌فرد از پیوند دو قهرمان',
    subtitleEn: `Collect hero shards and fuse compatible pairs into ${EXACT_FUSIONS.length} unique Mutants`,
  },
  {
    id: 'bosses',
    numLabel: '05',
    shortTitleFa: 'باس‌ها و جوایز',
    shortTitleEn: 'Bosses & Gifts',
    titleFa: 'استخدام باس‌ها، صندوق شانس و جوایز روزانه',
    titleEn: 'Boss Recruitment, Lucky Chests & Daily Quests',
    subtitleFa: 'باس‌های شکست‌خورده را به سپاه خود اضافه کنید و منابع روزانه بگیرید',
    subtitleEn: 'Recruit defeated stage bosses, claim milestones, and open chests',
  },
];

const ALL_ELEMENTS: ElementType[] = ['pyro', 'hydro', 'volt', 'terra', 'void'];
const RARITY_LADDER: RarityType[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export function GameGuideModal({
  lang,
  isFirstTime = false,
  onComplete,
}: GameGuideModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const currentStep = GUIDE_STEPS[stepIndex] || GUIDE_STEPS[0];
  const isLast = stepIndex === GUIDE_STEPS.length - 1;
  const isFirst = stepIndex === 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFx.playUiClick();
        onComplete();
      } else if (e.key === 'ArrowRight') {
        setStepIndex((prev) =>
          lang === 'en'
            ? Math.min(GUIDE_STEPS.length - 1, prev + 1)
            : Math.max(0, prev - 1)
        );
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) =>
          lang === 'en'
            ? Math.max(0, prev - 1)
            : Math.min(GUIDE_STEPS.length - 1, prev + 1)
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lang, onComplete]);

  const NextArrow = lang === 'en' ? ArrowRight : ArrowLeft;
  const PrevArrow = lang === 'en' ? ArrowLeft : ArrowRight;

  const starterPyro = CHARACTER_MAP.pyro_imp;
  const starterVolt = CHARACTER_MAP.volt_fenrir;
  const bossChimera = CHARACTER_MAP.boss_chimera;

  const progressPct = Math.round(((stepIndex + 1) / GUIDE_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-guide-title"
    >
      <div
        dir={lang === 'en' ? 'ltr' : 'rtl'}
        className="animate-modal-pop w-full max-w-2xl rounded-2xl bg-[#111622] border border-amber-400/30 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Top Progress Line */}
        <div className="h-1 w-full bg-[#090D14] shrink-0">
          <div
            className="h-full bg-gradient-to-l from-amber-400 to-cyan-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Header */}
        <div className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2.5 sm:pb-3 border-b border-white/10 flex items-start justify-between gap-2.5 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
              <Compass size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-bold tabular-nums">
                <span>
                  {isFirstTime
                    ? tr(lang, 'راهنمای شروع سریع', 'First-Time Commander Guide')
                    : tr(lang, 'راهنمای بازی', 'Game Guide')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-cyan-300">
                  {stepIndex + 1}/{GUIDE_STEPS.length}
                </span>
              </div>
              <h2
                id="game-guide-title"
                className="text-base sm:text-lg font-black text-white leading-snug"
              >
                {lang === 'en' ? currentStep.titleEn : currentStep.titleFa}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {lang === 'en' ? currentStep.subtitleEn : currentStep.subtitleFa}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              onComplete();
            }}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer shrink-0"
            aria-label={tr(lang, 'بستن راهنما', 'Close Guide')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Interactive Step Switcher */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#0C1019] border-b border-white/10 shrink-0 overflow-x-auto">
          <div className="grid grid-cols-5 gap-1.5 min-w-[460px]">
            {GUIDE_STEPS.map((st, idx) => {
              const active = idx === stepIndex;
              const visited = idx < stepIndex;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    setStepIndex(idx);
                  }}
                  className={`min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 border ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-300 font-black'
                      : visited
                      ? 'bg-[#151E2E] text-emerald-300 border-emerald-500/25 hover:bg-[#1B263B]'
                      : 'bg-[#121824] text-slate-400 border-white/5 hover:text-slate-200 hover:bg-[#182030]'
                  }`}
                >
                  <span className="font-mono-num opacity-80">{st.numLabel}</span>
                  <span className="truncate">
                    {lang === 'en' ? st.shortTitleEn : st.shortTitleFa}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Step Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4">
          {stepIndex === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Visual Citadel Hero Preview */}
              <div className="md:col-span-5 rounded-xl bg-[#0B0F18] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-around gap-2 py-2">
                  {starterPyro && (
                    <div className="w-24 h-28 flex items-center justify-center">
                      <FullBodySprite
                        src={starterPyro.fullBodyUrl}
                        spriteCrop={starterPyro.spriteCrop}
                        templateKey={starterPyro.key}
                        nameFa={getCharName(starterPyro, lang)}
                        element={starterPyro.element}
                        attackStyle={starterPyro.attackStyle}
                        facing={lang === 'en' ? 'right' : 'left'}
                        className="w-full h-full"
                      />
                    </div>
                  )}
                  {starterVolt && (
                    <div className="w-24 h-28 flex items-center justify-center">
                      <FullBodySprite
                        src={starterVolt.fullBodyUrl}
                        spriteCrop={starterVolt.spriteCrop}
                        templateKey={starterVolt.key}
                        nameFa={getCharName(starterVolt, lang)}
                        element={starterVolt.element}
                        attackStyle={starterVolt.attackStyle}
                        facing={lang === 'en' ? 'left' : 'right'}
                        className="w-full h-full"
                      />
                    </div>
                  )}
                </div>

                <div className="border-t border-white/10 pt-3 space-y-1.5 text-center">
                  <div className="text-xs font-extrabold text-amber-300">
                    {tr(lang, 'تدارکات آغازین فرمانده', 'Starter Commander Supplies')}
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs font-mono-num text-slate-200">
                    <span className="flex items-center gap-1 text-amber-200">
                      <Coins size={13} className="text-amber-300" aria-hidden="true" />
                      900
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 text-sky-200">
                      <Gem size={13} className="text-sky-300" aria-hidden="true" />
                      45
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-emerald-300 font-bold">
                      {tr(lang, '۶ قهرمان پایه', '6 Heroes')}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 Key Buildings Summary */}
              <div className="md:col-span-7 space-y-2.5">
                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <Swords size={18} className="text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, '۱. دروازه نبرد (۱۰۰ مرحله + ۲۰ باس) و معدن طلا', '1. Battle Gate (100 Stages + 20 Bosses) & Gold Mine')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'مبارزات هم‌زمان برای کسب سکه، الماس، XP کلن و نشان، به همراه «معدن طلا» با قابلیت ۵ ارتقا (هر ارتقا +۳۰٪ سقف استخراج و ۱ ساعت کاهش انتظار، و هر ۲ ارتقا +۱ سهمیه روزانه)!',
                        'Fight real-time waves for Coins, Gems, Clan XP & Shards, plus an upgradeable Gold Mine (up to 5 upgrades: +30% gold cap & -1h cooldown each, +1 daily run every 2 upgrades)!'
                      )}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <Shield size={18} className="text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, '۲. پادگان و چیدمان کلن', '2. Barracks & Squad Slots')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'پیش از نبرد وارد پادگان شوید، جایگاه‌های ۶ نفره را پر کنید و کلن را تا سطح ۱۲ ارتقا دهید.',
                        'Deploy heroes into Frontline/Backline slots and level your Clan up to Lv 12.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <Layers size={18} className="text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, '۳. تالار قهرمانان و اسکیل ها', '3. Hero Hall & Skills')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'سطح قهرمانان را تا سقف ۱۰۰ بالا ببرید، ۳ کارت تکراری را تکامل دهید و مهارت ویژه نصب کنید.',
                        'Upgrade heroes up to Lv 100, evolve 3 identical cards, and equip special skills.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <FlaskConical size={18} className="text-violet-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, '۴. آزمایشگاه کیمرا و فروشگاه', '4. Chimera Lab & Market')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'قهرمانان جدید احضار کنید، دو هیولا را به کیمرا پیوند بزنید یا صندوق شانس باز کنید.',
                        'Summon locked heroes with shards, fuse Chimera hybrids, or open chests.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {stepIndex === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Visual 2x3 Squad Board */}
              <div className="md:col-span-6 rounded-xl bg-[#0B0F18] border border-white/10 p-4 space-y-3">
                <div className="text-xs font-extrabold text-white flex items-center justify-between">
                  <span>{tr(lang, 'الگوی چیدمان ۶ جایگاهی', '6-Slot Formation Layout')}</span>
                  <span className="text-[11px] font-mono-num text-emerald-300">
                    {tr(lang, 'کلن ۱ → ۱۲', 'Clan Lv 1 → 12')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-[#11192A] border border-sky-400/30 p-2.5 space-y-1.5">
                    <div className="text-[11px] font-extrabold text-sky-300 text-center">
                      {tr(lang, 'خط پشتیبانی (عقب)', 'Backline (Safe)')}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 text-[11px] text-slate-300">
                      <div className="h-9 rounded bg-[#0B111E] border border-white/10 flex items-center justify-center">
                        {tr(lang, 'جادوگر / درمانگر', 'Mystic / Healer')}
                      </div>
                      <div className="h-9 rounded bg-[#0B111E] border border-white/10 flex items-center justify-center">
                        {tr(lang, 'مهاجم دورزن / سریع', 'Tactician / Striker')}
                      </div>
                      <div className="h-9 rounded bg-[#0B111E] border border-white/10 flex items-center justify-center">
                        {tr(lang, 'اسکیل پشتیبان', 'Back Support')}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#191511] border border-amber-400/35 p-2.5 space-y-1.5">
                    <div className="text-[11px] font-extrabold text-amber-300 text-center">
                      {tr(lang, 'خط مقدم (جلو)', 'Frontline (Shield)')}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 text-[11px] text-slate-200">
                      <div className="h-9 rounded bg-[#120E0B] border border-amber-400/25 flex items-center justify-center font-bold text-amber-200">
                        {tr(lang, 'سپر / تانک جان‌سخت', 'High-HP Vanguard')}
                      </div>
                      <div className="h-9 rounded bg-[#120E0B] border border-white/10 flex items-center justify-center">
                        {tr(lang, 'مبارز نزدیک‌زن', 'Melee Striker')}
                      </div>
                      <div className="h-9 rounded bg-[#120E0B] border border-white/10 flex items-center justify-center">
                        {tr(lang, 'مدافع زرهی', 'Armored Defender')}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {tr(
                    lang,
                    'دشمنان همیشه اول به خط مقدم حمله می‌کنند. قهرمانان پرجان (مثل غول بازالت یا نگهبان سفالین) را جلو و جادوگران را عقب بگذارید.',
                    'Enemies strike Frontline first. Place high-HP Vanguards up front to shield fragile Mystics & Strikers in the back.'
                  )}
                </p>
              </div>

              {/* Combat Controls */}
              <div className="md:col-span-6 space-y-2.5 flex flex-col justify-between">
                <div className="p-3.5 rounded-xl bg-[#0D121D] border border-white/10 space-y-1">
                  <div className="text-xs font-extrabold text-amber-300">
                    {tr(lang, 'باز کردن جایگاه‌های جدید کلن', 'Unlocking Squad Slots')}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      lang,
                      'در شروع بازی ۱ جایگاه باز است. با ارتقای کلن تا سطح ۱۲ در سطوح ۲، ۴، ۶، ۸ و ۱۰ مجوز باز کردن جایگاه جدید می‌گیرید و خودتان انتخاب می‌کنید کدام قفل در خط مقدم یا عقبی باز شود؛ همچنین هر زمان می‌توانید از پادگان جایگاه‌های بازشده را ریست و دوباره انتخاب کنید.',
                      'You start with 1/6 slots unlocked. Upgrading your Clan up to Lv 12 grants new slot unlock picks at Lv 2, 4, 6, 8, and 10—choose any locked Frontline or Backline slot to open, or reset unlocked slots anytime in Barracks.'
                    )}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0D121D] border border-white/10 space-y-1">
                  <div className="text-xs font-extrabold text-cyan-300">
                    {tr(lang, 'قفل‌کردن هدف در میدان نبرد', 'Tap Enemy to Focus Fire')}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      lang,
                      'حمله قهرمانان به‌صورت خودکار انجام می‌شود، اما در حین نبرد می‌توانید روی هر دشمن کلیک یا لمس کنید تا تمام تیمتان اول آن دشمن را از پا درآورد.',
                      'Combat plays in real time, and you can tap any enemy sprite mid-battle to command your whole team to focus-fire that target.'
                    )}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0D121D] border border-white/10 space-y-1">
                  <div className="text-xs font-extrabold text-emerald-300">
                    {tr(lang, 'تکرار مراحل برای جمع‌آوری منابع', 'Replay Stages for Farming')}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      lang,
                      'اگر مرحله‌ای سخت بود، مراحل قبلی را دوباره بازی کنید تا سکه و نشان بیشتری بگیرید و تیمتان را قوی‌تر کنید.',
                      'Stuck on a tough wave? Replay earlier stages to farm extra Coins, Clan XP, and Hero Shards.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {stepIndex === 2 && (
            <div className="space-y-4">
              {/* Rarity Ladder */}
              <div className="rounded-xl bg-[#0B0F18] border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    {tr(lang, 'نردبان تکامل سه‌کارت (۳×)', '3-Card Rarity Ascension Path')}
                  </span>
                  <span className="text-[11px] text-amber-300 font-bold">
                    {tr(lang, '۳ کارت هم‌رده ← ۱ کارت قوی‌تر', '3 Identical Copies → Higher Tier')}
                  </span>
                </div>

                <div className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {RARITY_LADDER.map((rar, idx) => {
                    const meta = RARITY_META[rar];
                    return (
                      <div
                        key={rar}
                        className={`p-2 rounded-lg border bg-[#0E1422] text-center space-y-0.5 ${meta.borderClass}`}
                      >
                        <div className="text-[10px] font-mono-num text-slate-400">
                          0{idx + 1}
                        </div>
                        <div className={`text-[11px] sm:text-xs font-black ${meta.colorText}`}>
                          {getRarityName(rar, lang, meta.nameFa)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0D121D] border border-white/10 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-amber-400/40 shrink-0">
                      <SkillEmblem
                        skillId="sk_pyro_imp"
                        element="pyro"
                        size="md"
                        className="w-full h-full"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-amber-300">
                        {tr(lang, 'قانون کلیدی سطح ۵!', 'The Level 5 Power Spike!')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tr(lang, 'شروع هر قهرمان از سطح ۱ تا سقف ۱۰۰', 'Upgrade from Lv 1 up to Lv 100')}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      lang,
                      'قهرمانان از سطح ۱ بدون مهارت ویژه می‌جنگند. به محض ارتقا به «سطح ۵» در تالار قهرمانان، اسکیل اختصاصی آن‌ها باز می‌شود و قدرت تیم چند برابر می‌گردد.',
                      'Heroes start at Level 1. Upgrading a hero to Level 5 unlocks their Unique Skill in combat and opens their custom Skill slot.'
                    )}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0D121D] border border-white/10 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-fuchsia-400/40 shrink-0 flex items-center justify-center bg-fuchsia-500/15">
                      <Zap size={20} className="text-fuchsia-300" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-fuchsia-300">
                        {tr(lang, 'بخش اسکیل ها (۴۰ مهارت)', 'Skills Shop (40 Custom Skills)')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tr(lang, 'تجهیز روی قهرمانان هم‌عنصر یا هم‌نقش', 'Equip on compatible Lv 5+ heroes')}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      lang,
                      'در تب «اسکیل ها» مهارت‌های تهاجمی، سپر، شفا یا سرعتی بخرید و روی هر قهرمان سطح ۵ به بالا نصب کنید تا نقش جنگی او را تغییر دهید.',
                      'Purchase offensive, heal, or shield skills in the Skills tab and equip them onto compatible Lv 5+ heroes to customize your squad.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {stepIndex === 3 && (
            <div className="space-y-4">
              {/* Chimera Fusion Formula Card */}
              <div className="rounded-xl bg-[#0B0F18] border border-violet-400/25 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="space-y-1.5 text-center sm:text-start">
                  <div className="text-xs font-extrabold text-violet-300">
                    {tr(
                      lang,
                      `آزمایشگاه کیمرا · ${EXACT_FUSIONS.length} فرم جهش‌یافته`,
                      `Chimera Lab · ${EXACT_FUSIONS.length} Hybrid Forms`
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                    {tr(
                      lang,
                      'با نشان‌های به‌دست‌آمده می‌توانید قهرمانان قفل‌شده را احضار کنید، یا در بخش «ترکیب کیمرا» دو قهرمان سازگار را ادغام کنید تا یک جهش‌یافته قدرتمند با اسکیل ترکیبی خلق شود.',
                      'Use collected Hero Shards to summon locked heroes, or fuse two compatible heroes in Chimera Fusion to forge a stronger mutant with hybrid skills.'
                    )}
                  </p>
                  <div className="text-[11px] text-emerald-300 font-bold">
                    {tr(
                      lang,
                      'نکته: ترتیب قرارگیری دو هیولا در ترکیب یکسان است و تب «ترکیب‌های آماده» جفت‌های آماده را نشان می‌دهد.',
                      'Tip: Fusion order is symmetric, and the "Ready Fusions" tab lists every pair you can fuse right now.'
                    )}
                  </div>
                </div>

                <div className="w-24 h-24 rounded-xl bg-[#131A29] border border-violet-400/35 p-1.5 flex items-center justify-center shrink-0">
                  <SkillEmblem
                    skillId="sk_fus_pyro_imp__basalt_golem"
                    element="pyro"
                    size="lg"
                    className="w-full h-full"
                  />
                </div>
              </div>

              {/* 5 Elements Strip */}
              <div className="rounded-xl bg-[#0D121D] border border-white/10 p-3.5 space-y-2.5">
                <div className="text-xs font-extrabold text-white">
                  {tr(lang, 'پنج عنصر اصلی بازی', 'The 5 Elemental Affinities')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ALL_ELEMENTS.map((el) => {
                    const em = ELEMENT_META[el];
                    return (
                      <div
                        key={el}
                        className="p-2.5 rounded-lg bg-[#090D16] border border-white/10 flex items-center gap-2"
                      >
                        <ElementIcon element={el} size={16} />
                        <div className="min-w-0">
                          <div className={`text-xs font-bold ${em.colorText}`}>
                            {getElementName(el, lang, em.nameFa)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {stepIndex === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Boss Preview */}
              <div className="md:col-span-5 rounded-xl bg-[#0B0F18] border border-rose-400/25 p-4 flex flex-col items-center justify-between gap-2 text-center">
                <div className="text-[11px] font-extrabold text-rose-300">
                  {tr(lang, 'باس‌های قلمرو (هر ۵ مرحله ۱ باس)', 'Realm Bosses (Every 5 Stages)')}
                </div>
                {bossChimera && (
                  <div className="w-32 h-32 flex items-center justify-center">
                    <FullBodySprite
                      src={bossChimera.fullBodyUrl}
                      spriteCrop={bossChimera.spriteCrop}
                      templateKey={bossChimera.key}
                      nameFa={getCharName(bossChimera, lang)}
                      element={bossChimera.element}
                      attackStyle={bossChimera.attackStyle}
                      facing={lang === 'en' ? 'right' : 'left'}
                      className="w-full h-full"
                    />
                  </div>
                )}
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {tr(
                    lang,
                    'پس از شکست دادن هر باس در مراحل ۵، ۱۰، ۱۵... تا ۱۰۰، از «کتاب باس‌ها» او را به سپاه خود اضافه کنید!',
                    'Defeat any Boss at Stages 5, 10, 15... up to 100, then open the Boss Guidebook to recruit that Boss!'
                  )}
                </p>
              </div>

              {/* 3 Final Growth Tips */}
              <div className="md:col-span-7 space-y-2.5">
                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <Gift size={18} className="text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, 'هدیه روزانه و مأموریت‌ها', 'Daily Commander Gift & Milestones')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'همین حالا روی دکمه «هدیه و مأموریت‌ها» بالای صفحه بزنید و سکه و الماس روزانه رایگان بگیرید.',
                        'Tap "Quests & Gift" at the top of the Castle to claim your free daily Coins, Gems, and Shards.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <Sparkles size={18} className="text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, 'صندوق شانس در فروشگاه', 'Lucky Chests in Market')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'با سکه و الماس صندوق برنزی، طلایی یا اسطوره‌ای باز کنید تا قهرمانان کمیاب‌تر و کارت تکراری برای تکامل ۳× بگیرید.',
                        'Open Bronze, Gold, or Mythic Chests for rarer heroes and duplicates for 3x Ascension.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0D121D] border border-white/10 flex items-start gap-3">
                  <div className="flex items-center gap-1 text-rose-300 shrink-0 mt-0.5">
                    <BookOpen size={16} aria-hidden="true" />
                    <BookMarked size={16} className="text-cyan-300" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {tr(lang, 'کتاب باس‌ها و کتاب هیروها', 'Boss & Hero Guidebooks')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                      {tr(
                        lang,
                        'در پایین صفحه قلعه می‌توانید آمار تمام قهرمانان را در هر ۵ رده کمیابی مقایسه کنید و هر زمان خواستید این راهنما را دوباره باز کنید.',
                        'Check the bottom-left Castle buttons anytime to inspect all hero tiers, recruit bosses, or reopen this guide.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0C1019] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  setStepIndex((prev) => Math.max(0, prev - 1));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#161D2C] hover:bg-[#1E283C] border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PrevArrow size={14} aria-hidden="true" />
                <span>{tr(lang, 'قبلی', 'Previous')}</span>
              </button>
            )}

            {!isLast && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onComplete();
                }}
                className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                {tr(lang, 'رد کردن راهنما', 'Skip Guide')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isLast ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    onComplete('battle');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#172133] hover:bg-[#1F2D45] border border-amber-400/40 text-amber-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Swords size={14} aria-hidden="true" />
                  <span>{tr(lang, 'ورود به اولین نبرد', 'First Battle')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playStartGame();
                    onComplete();
                  }}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{tr(lang, 'ورود به قلعه و شروع', 'Enter Castle')}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  setStepIndex((prev) => Math.min(GUIDE_STEPS.length - 1, prev + 1));
                }}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <span>{tr(lang, 'مرحله بعد', 'Next')}</span>
                <NextArrow size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
