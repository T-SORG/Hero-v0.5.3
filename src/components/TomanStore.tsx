import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Coins,
  CreditCard,
  Gem,
  Gift,
  PackageOpen,
  PlayCircle,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Swords,
  Tv,
  X,
} from 'lucide-react';
import {
  CHARACTERS_24,
  CHARACTER_MAP,
  ELEMENT_META,
  LUCKY_CHESTS,
  RARITY_META,
  RARITY_ORDER,
} from '../data/characters24';
import { SKILL_SHOP_CATALOG } from '../data/skillsCatalog';
import {
  GameLanguage,
  HeroUnit,
  LuckyChestDef,
  LuckyChestDropReward,
  RarityType,
  ShopSkillDef,
  StorePackage,
} from '../types/game';
import {
  getCharName,
  getChestText,
  getElementName,
  getRarityName,
  tr,
} from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { getTodayKey } from './QuestsModal';
import { SkillEmblem } from './SkillEmblem';
import { SkillShopPanel } from './SkillShopPanel';

export type StoreTabMode = 'daily' | 'chests' | 'skills';

export interface DailyRandomReward {
  currency: 'coins' | 'gems';
  amount: number;
}

export interface DailyStoreOffer {
  id: string;
  kind: 'shard' | 'skill';
  currency: 'coins' | 'gems';
  price: number;
  templateKey?: string;
  shardCount?: number;
  skillDef?: ShopSkillDef;
}

function seedFromDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createDailyPrng(dateKey: string) {
  let s = seedFromDateKey(dateKey) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DAILY_SHARD_DEAL_CONFIG: Record<
  RarityType,
  { count: number; currency: 'coins' | 'gems'; price: number }
> = {
  common: { count: 12, currency: 'coins', price: 420 },
  rare: { count: 8, currency: 'coins', price: 680 },
  epic: { count: 6, currency: 'gems', price: 42 },
  legendary: { count: 4, currency: 'gems', price: 90 },
  mythic: { count: 2, currency: 'gems', price: 145 },
};

function buildDailyStoreOffers(dateKey: string): DailyStoreOffer[] {
  const rng = createDailyPrng(`daily-store-v1:${dateKey}`);
  const offers: DailyStoreOffer[] = [];

  // 3 Hero Shard sale boxes
  const heroPool = [...CHARACTERS_24.filter((c) => !c.isBoss)];
  for (let i = heroPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [heroPool[i], heroPool[j]] = [heroPool[j], heroPool[i]];
  }
  const pickedHeroes = heroPool.slice(0, 3);
  pickedHeroes.forEach((tpl, idx) => {
    const cfg = DAILY_SHARD_DEAL_CONFIG[tpl.rarity];
    offers.push({
      id: `daily-shard-${dateKey}-${idx}-${tpl.key}`,
      kind: 'shard',
      currency: cfg.currency,
      price: cfg.price,
      templateKey: tpl.key,
      shardCount: cfg.count,
    });
  });

  // 2 Skill sale boxes (15% daily discount)
  const skillPool = [...SKILL_SHOP_CATALOG];
  for (let i = skillPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [skillPool[i], skillPool[j]] = [skillPool[j], skillPool[i]];
  }
  const pickedSkills = skillPool.slice(0, 2);
  pickedSkills.forEach((sk, idx) => {
    const discountedPrice = Math.max(
      sk.currency === 'gems' ? 8 : 500,
      Math.round((sk.price * 0.85) / (sk.currency === 'gems' ? 1 : 50)) *
        (sk.currency === 'gems' ? 1 : 50)
    );
    offers.push({
      id: `daily-skill-${dateKey}-${idx}-${sk.id}`,
      kind: 'skill',
      currency: sk.currency,
      price: discountedPrice,
      skillDef: sk,
    });
  });

  return offers;
}

interface TomanStoreProps {
  coins: number;
  gems: number;
  packages: StorePackage[];
  roster: HeroUnit[];
  purchasedSkillIds: string[];
  autoSkillUnlocked?: boolean;
  dailyFreeClaimed: boolean;
  dailyAdCount: number;
  dailyBoughtOfferIds: string[];
  initialTab?: StoreTabMode;
  lang: GameLanguage;
  onPurchasePackage: (pkg: StorePackage) => string[];
  onOpenChest: (chest: LuckyChestDef) => LuckyChestDropReward[] | null;
  onBuySkill: (skillDef: ShopSkillDef) => boolean;
  onEquipSkill: (
    heroId: string,
    skillId: string | null,
    transferFromHeroId?: string
  ) => void;
  onUnlockAutoSkill?: () => boolean;
  onClaimDailyReward: (source: 'free' | 'ad') => DailyRandomReward | null;
  onBuyDailyOffer: (offer: DailyStoreOffer) => boolean;
}

export function TomanStore({
  coins,
  gems,
  packages,
  roster,
  purchasedSkillIds,
  autoSkillUnlocked = false,
  dailyFreeClaimed,
  dailyAdCount,
  dailyBoughtOfferIds,
  initialTab = 'chests',
  lang,
  onPurchasePackage,
  onOpenChest,
  onBuySkill,
  onEquipSkill,
  onUnlockAutoSkill,
  onClaimDailyReward,
  onBuyDailyOffer,
}: TomanStoreProps) {
  const [storeTab, setStoreTab] = useState<StoreTabMode>(initialTab);
  const [confirmPkg, setConfirmPkg] = useState<StorePackage | null>(null);
  const [inspectedChestId, setInspectedChestId] = useState<string | null>(null);
  const [expandedPkgId, setExpandedPkgId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    titleFa: string;
    grantedGenes: string[];
  } | null>(null);
  const [chestReveal, setChestReveal] = useState<{
    chest: LuckyChestDef;
    drops: LuckyChestDropReward[];
  } | null>(null);
  const [dailyNotice, setDailyNotice] = useState<{
    text: string;
    tone: 'coins' | 'gems' | 'item';
  } | null>(null);
  const [adWatchSecondsLeft, setAdWatchSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    setStoreTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (adWatchSecondsLeft === null || adWatchSecondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setAdWatchSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [adWatchSecondsLeft]);

  const todayKey = getTodayKey();
  const dailyOffers = useMemo(() => buildDailyStoreOffers(todayKey), [todayKey]);
  const dailyBoughtSet = useMemo(
    () => new Set(dailyBoughtOfferIds),
    [dailyBoughtOfferIds]
  );

  const enabledPackages = packages.filter((p) => p.enabled);

  const chestLockRef = useRef(0);

  const handleConfirmPurchase = () => {
    if (!confirmPkg) return;
    const grantedGenes = onPurchasePackage(confirmPkg);
    soundFx.playStoreBundle();
    setReceipt({ titleFa: confirmPkg.titleFa, grantedGenes });
    setConfirmPkg(null);
  };

  const handleSpinChest = (chest: LuckyChestDef) => {
    const now = Date.now();
    if (now - chestLockRef.current < 320) return;
    chestLockRef.current = now;
    const drops = onOpenChest(chest);
    if (!drops) return;
    soundFx.playChestOpen(chest.id);
    setChestReveal({ chest, drops });
  };

  const handleClaimFreeDaily = () => {
    if (dailyFreeClaimed) return;
    const reward = onClaimDailyReward('free');
    if (!reward) return;
    soundFx.playQuestClaim();
    setDailyNotice({
      tone: reward.currency,
      text: tr(
        lang,
        `پاداش رایگان روزانه دریافت شد: +${reward.amount.toLocaleString('en-US')} ${
          reward.currency === 'coins' ? 'سکه' : 'الماس'
        }!`,
        `Daily Free Reward claimed: +${reward.amount.toLocaleString('en-US')} ${
          reward.currency === 'coins' ? 'Coins' : 'Gems'
        }!`
      ),
    });
  };

  const handleFinishAdWatch = () => {
    if (adWatchSecondsLeft !== 0) return;
    setAdWatchSecondsLeft(null);
    const reward = onClaimDailyReward('ad');
    if (!reward) return;
    soundFx.playQuestClaim();
    setDailyNotice({
      tone: reward.currency,
      text: tr(
        lang,
        `پاداش تبلیغ دریافت شد: +${reward.amount.toLocaleString('en-US')} ${
          reward.currency === 'coins' ? 'سکه' : 'الماس'
        }!`,
        `Ad Reward claimed: +${reward.amount.toLocaleString('en-US')} ${
          reward.currency === 'coins' ? 'Coins' : 'Gems'
        }!`
      ),
    });
  };

  const handleBuyDailyBox = (offer: DailyStoreOffer) => {
    const ok = onBuyDailyOffer(offer);
    if (!ok) return;
    soundFx.playHeroLevelUp();
    if (offer.kind === 'shard' && offer.templateKey) {
      const tpl = CHARACTER_MAP[offer.templateKey];
      const charName = tpl ? getCharName(tpl, lang) : offer.templateKey;
      setDailyNotice({
        tone: 'item',
        text: tr(
          lang,
          `${offer.shardCount} نشان ${charName} با موفقیت خریداری شد!`,
          `Purchased ${offer.shardCount} ${charName} Shards!`
        ),
      });
    } else if (offer.kind === 'skill' && offer.skillDef) {
      setDailyNotice({
        tone: 'item',
        text: tr(
          lang,
          `اسکیل «${offer.skillDef.skill.nameFa}» به مجموعه مهارت‌های شما اضافه شد!`,
          `Skill "${offer.skillDef.enName}" added to your Skills!`
        ),
      });
    }
  };

  const dailyRewardAvailableCount =
    (!dailyFreeClaimed ? 1 : 0) + Math.max(0, 2 - dailyAdCount);

  const minPrice =
    enabledPackages.length > 0
      ? Math.min(...enabledPackages.map((p) => p.priceToman))
      : 0;

  return (
    <div className="h-full flex flex-col min-h-0 overflow-y-auto gap-2.5 pr-0.5 pb-6">
      {/* Store Section Tabs: Daily Rewards vs Chests & Packs vs Skill Shop */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="grid grid-cols-3 p-1 rounded-xl bg-[#0D121D] border border-white/10 gap-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStoreTab('daily')}
            className={`tactile-press min-h-[38px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              storeTab === 'daily'
                ? 'bg-emerald-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gift size={14} aria-hidden="true" />
            <span className="truncate">{tr(lang, 'پاداش روزانه', 'Daily Rewards')}</span>
            {dailyRewardAvailableCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono-num font-black leading-none ${
                  storeTab === 'daily'
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-emerald-400 text-slate-950'
                }`}
              >
                {!dailyFreeClaimed ? tr(lang, 'رایگان', 'Free') : dailyRewardAvailableCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setStoreTab('chests')}
            className={`tactile-press min-h-[38px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              storeTab === 'chests'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <PackageOpen size={14} aria-hidden="true" />
            <span className="truncate">{tr(lang, 'جعبه شانس و بسته‌ها', 'Chests & Packs')}</span>
          </button>
          <button
            type="button"
            onClick={() => setStoreTab('skills')}
            className={`tactile-press min-h-[38px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              storeTab === 'skills'
                ? 'bg-cyan-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Swords size={14} aria-hidden="true" />
            <span className="truncate">
              {tr(
                lang,
                `اسکیل ها (${SKILL_SHOP_CATALOG.length})`,
                `Skills (${SKILL_SHOP_CATALOG.length})`
              )}
            </span>
          </button>
        </div>
      </div>

      {storeTab === 'daily' ? (
        <section className="space-y-3 shrink-0">
          <div className="rounded-2xl bg-[#111622] border border-emerald-400/25 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <Gift size={16} className="text-emerald-300 shrink-0" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  {tr(lang, 'پاداش روزانه و پیشنهادهای امروز (۶ باکس)', 'Daily Rewards & Shop (6 Boxes)')}
                </h2>
              </div>
              <p className="text-[11px] text-slate-400">
                {tr(
                  lang,
                  'اولین باکس پاداش رایگان روزانه و سپس تا ۲ تبلیغ (سکه تا ۳۰۰ یا الماس تا ۸)، به همراه ۵ باکس فروش نشان و اسکیل روزانه.',
                  'Box 1 gives a Free Daily Reward then up to 2 Ad rewards (up to 300 Coins or 8 Gems), plus 5 daily Shard & Skill deals.'
                )}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#0B0F18] border border-white/10 text-[11px] font-mono-num text-emerald-300 font-bold">
              {tr(lang, `تبلیغ امروز: ${dailyAdCount}/2`, `Ads Today: ${dailyAdCount}/2`)}
            </span>
          </div>

          {dailyNotice && (
            <div className="animate-fade-slide-up p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>{dailyNotice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setDailyNotice(null)}
                className="text-emerald-300 hover:text-white cursor-pointer"
                aria-label={tr(lang, 'بستن', 'Close')}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* 6-BOX GRID: Box 1 = Free Daily -> Ad Watch (max 2/day), Boxes 2..6 = 3 Shards + 2 Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {/* BOX 1: Daily Free -> Watch Ad (max 2/day) */}
            {(() => {
              const adsRemaining = Math.max(0, 2 - dailyAdCount);
              const isFreePhase = !dailyFreeClaimed;
              const isDoneForToday = dailyFreeClaimed && adsRemaining <= 0;

              return (
                <div
                  className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    isFreePhase
                      ? 'bg-gradient-to-b from-[#11241E] to-[#0E141F] border-emerald-400/55'
                      : !isDoneForToday
                      ? 'bg-gradient-to-b from-[#171A2D] to-[#0F131E] border-amber-400/50'
                      : 'bg-[#0D111A] border-white/10 opacity-75'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-1.5 text-[10px]">
                      <span
                        className={`px-2 py-0.5 rounded font-extrabold ${
                          isFreePhase
                            ? 'bg-emerald-400 text-slate-950'
                            : !isDoneForToday
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {isFreePhase
                          ? tr(lang, 'باکس ۱ · رایگان روزانه', 'Box 1 · Free Daily')
                          : tr(lang, `باکس ۱ · تبلیغ روزانه (${dailyAdCount}/2)`, `Box 1 · Daily Ad (${dailyAdCount}/2)`)}
                      </span>
                      <span className="text-[10px] font-mono-num text-slate-400">
                        {isFreePhase
                          ? tr(lang, '۱× رایگان', '1x Free')
                          : tr(lang, `${adsRemaining} باقی‌مانده`, `${adsRemaining} left`)}
                      </span>
                    </div>

                    <div className="relative h-28 rounded-xl bg-gradient-to-b from-[#080B13] to-[#0D1422] border border-white/10 flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                      {isFreePhase ? (
                        <>
                          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 animate-chest-float">
                            <Gift size={26} aria-hidden="true" />
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-bold font-mono-num">
                            <span className="text-amber-300 flex items-center gap-0.5">
                              <Coins size={12} aria-hidden="true" />
                              {tr(lang, 'تا ۳۰۰ سکه', '≤300')}
                            </span>
                            <span className="text-slate-500">/</span>
                            <span className="text-sky-300 flex items-center gap-0.5">
                              <Gem size={12} aria-hidden="true" />
                              {tr(lang, 'تا ۸ الماس', '≤8')}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div
                            className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${
                              isDoneForToday
                                ? 'bg-slate-800/60 border-white/10 text-slate-400'
                                : 'bg-amber-500/20 border-amber-400/45 text-amber-300 animate-pulse'
                            }`}
                          >
                            <PlayCircle size={28} aria-hidden="true" />
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-bold font-mono-num">
                            <span className="text-amber-300 flex items-center gap-0.5">
                              <Coins size={12} aria-hidden="true" />
                              {tr(lang, 'تا ۳۰۰ سکه', '≤300')}
                            </span>
                            <span className="text-slate-500">/</span>
                            <span className="text-sky-300 flex items-center gap-0.5">
                              <Gem size={12} aria-hidden="true" />
                              {tr(lang, 'تا ۸ الماس', '≤8')}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div>
                      <h3 className="font-extrabold text-sm text-white">
                        {isFreePhase
                          ? tr(lang, 'صندوق هدیه رایگان روزانه', 'Daily Free Mystery Box')
                          : tr(lang, 'صندوق جایزه با دیدن تبلیغ', 'Watch-Ad Mystery Box')}
                      </h3>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {isFreePhase
                          ? tr(
                              lang,
                              'سکه تصادفی (حداکثر ۳۰۰) یا الماس تصادفی (حداکثر ۸) دریافت کنید.',
                              'Get random Coins (max 300) or Gems (max 8) free today.'
                            )
                          : isDoneForToday
                          ? tr(
                              lang,
                              'پاداش رایگان و ۲ تبلیغ امروز را دریافت کردید. فردا برگردید!',
                              'Today’s free box and 2 ad rewards claimed. Come back tomorrow!'
                            )
                          : tr(
                              lang,
                              `با تماشای تبلیغ یک پاداش رندوم دیگر بگیرید (سقف امروز ${dailyAdCount} از ۲).`,
                              `Watch a short ad for another random reward (${dailyAdCount}/2 used today).`
                            )}
                      </p>
                    </div>
                  </div>

                  {isFreePhase ? (
                    <button
                      type="button"
                      onClick={handleClaimFreeDaily}
                      className="tactile-press w-full min-h-[40px] py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow"
                    >
                      <Gift size={15} aria-hidden="true" />
                      <span>{tr(lang, 'دریافت رایگان', 'Claim Free')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isDoneForToday}
                      onClick={() => setAdWatchSecondsLeft(3)}
                      className="tactile-press w-full min-h-[40px] py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow"
                    >
                      <Tv size={15} aria-hidden="true" />
                      <span className="font-mono-num">
                        {isDoneForToday
                          ? tr(lang, 'تکمیل شده (۲/۲)', 'Completed (2/2)')
                          : tr(
                              lang,
                              `دیدن تبلیغ (${dailyAdCount}/2)`,
                              `Watch Ad (${dailyAdCount}/2)`
                            )}
                      </span>
                    </button>
                  )}
                </div>
              );
            })()}

            {/* BOXES 2..6: Daily Shards (3) & Skills (2) */}
            {dailyOffers.map((offer, idx) => {
              const boxNumber = idx + 2;
              const isBought = dailyBoughtSet.has(offer.id);
              const balance = offer.currency === 'coins' ? coins : gems;
              const canAfford = balance >= offer.price;

              if (offer.kind === 'shard' && offer.templateKey) {
                const tpl = CHARACTER_MAP[offer.templateKey];
                if (!tpl) return null;
                const rMeta = RARITY_META[tpl.rarity];
                const charName = getCharName(tpl, lang);

                return (
                  <div
                    key={offer.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isBought
                        ? 'bg-[#0B0E16] border-white/10 opacity-65'
                        : `bg-gradient-to-b from-[#141A28] to-[#0E131D] ${rMeta.borderClass}`
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5 text-[10px]">
                        <span className={`font-extrabold ${rMeta.colorText}`}>
                          {tr(lang, `باکس ${boxNumber} · فروش نشان`, `Box ${boxNumber} · Shards`)}
                        </span>
                        <span className="flex items-center gap-1 text-slate-300 font-bold">
                          <ElementIcon element={tpl.element} size={12} />
                          <span>{getRarityName(tpl.rarity, lang, rMeta.nameFa)}</span>
                        </span>
                      </div>

                      <div className="relative h-28 rounded-xl bg-gradient-to-b from-[#080B13] to-[#0D1322] border border-white/10 flex items-center justify-center overflow-hidden">
                        <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10.5px] font-extrabold text-cyan-200 font-mono-num">
                          ×{offer.shardCount} {tr(lang, 'نشان', 'Shards')}
                        </span>
                        <FullBodySprite
                          src={tpl.fullBodyUrl}
                          spriteCrop={tpl.spriteCrop}
                          templateKey={tpl.key}
                          nameFa={charName}
                          element={tpl.element}
                          facing="right"
                          className="w-20 h-20"
                        />
                      </div>

                      <div>
                        <h3 className="font-extrabold text-sm text-white truncate">
                          {tr(lang, `${offer.shardCount} نشان ${charName}`, `${offer.shardCount}× ${charName} Shards`)}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {getElementName(tpl.element, lang, ELEMENT_META[tpl.element].nameFa)} ·{' '}
                          {tr(lang, 'پیشنهاد ویژه امروز', 'Today’s Shard Deal')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBought || !canAfford}
                      onClick={() => handleBuyDailyBox(offer)}
                      className="tactile-press w-full min-h-[40px] py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow"
                    >
                      {isBought ? (
                        <>
                          <CheckCircle2 size={15} aria-hidden="true" />
                          <span>{tr(lang, 'خریداری شد', 'Purchased')}</span>
                        </>
                      ) : (
                        <>
                          {offer.currency === 'coins' ? (
                            <Coins size={15} aria-hidden="true" />
                          ) : (
                            <Gem size={15} aria-hidden="true" />
                          )}
                          <span className="font-mono-num">
                            {offer.price.toLocaleString('en-US')}{' '}
                            {offer.currency === 'coins'
                              ? tr(lang, 'سکه', 'Coins')
                              : tr(lang, 'الماس', 'Gems')}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              }

              if (offer.kind === 'skill' && offer.skillDef) {
                const sk = offer.skillDef;
                const rMeta = RARITY_META[sk.rarity];
                const skillTitle = lang === 'en' ? sk.enName : sk.skill.nameFa;

                return (
                  <div
                    key={offer.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isBought
                        ? 'bg-[#0B0E16] border-white/10 opacity-65'
                        : `bg-gradient-to-b from-[#181426] to-[#0E131D] ${rMeta.borderClass}`
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5 text-[10px]">
                        <span className={`font-extrabold ${rMeta.colorText}`}>
                          {tr(lang, `باکس ${boxNumber} · فروش اسکیل`, `Box ${boxNumber} · Skill`)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                          -15%
                        </span>
                      </div>

                      <div className="relative h-28 rounded-xl bg-gradient-to-b from-[#080B13] to-[#0D1322] border border-white/10 flex items-center justify-center">
                        <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded bg-black/70 text-[10px] font-extrabold text-amber-300">
                          {getRarityName(sk.rarity, lang, rMeta.nameFa)}
                        </span>
                        <SkillEmblem
                          skillId={sk.id}
                          element={sk.element}
                          kind={sk.skill.kind}
                          rarity={sk.rarity}
                          size="lg"
                        />
                      </div>

                      <div>
                        <h3 className="font-extrabold text-sm text-white truncate">
                          {skillTitle}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {lang === 'en' ? sk.compatibilityLabelEn : sk.compatibilityLabelFa}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBought || !canAfford}
                      onClick={() => handleBuyDailyBox(offer)}
                      className="tactile-press w-full min-h-[40px] py-2 px-3 rounded-xl bg-gradient-to-r from-fuchsia-400 to-violet-400 hover:from-fuchsia-300 hover:to-violet-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow"
                    >
                      {isBought ? (
                        <>
                          <CheckCircle2 size={15} aria-hidden="true" />
                          <span>{tr(lang, 'خریداری شد', 'Purchased')}</span>
                        </>
                      ) : (
                        <>
                          {offer.currency === 'coins' ? (
                            <Coins size={15} aria-hidden="true" />
                          ) : (
                            <Gem size={15} aria-hidden="true" />
                          )}
                          <span className="font-mono-num">
                            {offer.price.toLocaleString('en-US')}{' '}
                            {offer.currency === 'coins'
                              ? tr(lang, 'سکه', 'Coins')
                              : tr(lang, 'الماس', 'Gems')}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              }

              return null;
            })}
          </div>
        </section>
      ) : storeTab === 'skills' ? (
        <SkillShopPanel
          coins={coins}
          gems={gems}
          roster={roster}
          purchasedSkillIds={purchasedSkillIds}
          autoSkillUnlocked={autoSkillUnlocked}
          lang={lang}
          onBuySkill={onBuySkill}
          onEquipSkill={onEquipSkill}
          onUnlockAutoSkill={onUnlockAutoSkill}
        />
      ) : (
        <>
      {/* === COMPACT LUCKY CHESTS GRID === */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
        {LUCKY_CHESTS.map((chest) => {
          const balance = chest.currency === 'coins' ? coins : gems;
          const canAfford = balance >= chest.cost;
          const isMythic = chest.id === 'chest-mythic';
          const isGold = chest.id === 'chest-gold';
          const cText = getChestText(chest, lang);
          const isInspected = inspectedChestId === chest.id;

          const accentHex = isMythic
            ? '#FB7185'
            : isGold
            ? '#FBBF24'
            : '#38BDF8';

          return (
            <div
              key={chest.id}
              className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                isMythic
                  ? 'bg-gradient-to-b from-[#1D1221] to-[#111520] border-rose-400/45 hover:border-rose-400'
                  : isGold
                  ? 'bg-gradient-to-b from-[#1F1A11] to-[#111520] border-amber-400/40 hover:border-amber-400'
                  : 'bg-gradient-to-b from-[#131A26] to-[#10141F] border-sky-400/30 hover:border-sky-400/70'
              }`}
            >
              <div className="space-y-2.5">
                {/* Interactive Chest Artwork Frame */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={tr(
                    lang,
                    `نمایش شانس دراپ ${cText.title}`,
                    `Inspect drop rates for ${cText.title}`
                  )}
                  onClick={() =>
                    setInspectedChestId((prev) =>
                      prev === chest.id ? null : chest.id
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedChestId((prev) =>
                        prev === chest.id ? null : chest.id
                      );
                    }
                  }}
                  className="group relative h-28 sm:h-32 md:h-36 rounded-xl bg-gradient-to-b from-[#080B13] to-[#0D1322] border border-white/10 overflow-hidden flex items-center justify-center pb-5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <div
                    className="pointer-events-none absolute w-24 sm:w-28 md:w-32 h-24 sm:h-28 md:h-32 rounded-full blur-2xl opacity-35 transition-transform duration-500 group-hover:scale-125"
                    style={{ backgroundColor: accentHex }}
                  />

                  <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded bg-black/70 text-[10px] font-extrabold text-cyan-300 font-mono-num">
                    ×{chest.cardCount} {tr(lang, 'کارت', 'Cards')}
                  </span>

                  <span className="absolute bottom-1.5 inset-x-0 z-10 text-center text-[10px] text-slate-300/90 pointer-events-none">
                    {tr(lang, 'شانس دراپ روی جعبه', 'Hover for rates')}
                  </span>

                  {chest.imageUrl ? (
                    <div className="relative z-0 animate-chest-float transition-transform duration-300 group-hover:scale-105">
                      <FullBodySprite
                        src={chest.imageUrl}
                        templateKey={chest.id}
                        nameFa={cText.title}
                        element={
                          isMythic ? 'void' : isGold ? 'volt' : 'hydro'
                        }
                        className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28"
                      />
                    </div>
                  ) : (
                    <PackageOpen size={52} className="text-amber-300" />
                  )}

                  {/* Drop Rates Overlay */}
                  <div
                    className={`absolute inset-0 z-20 bg-[#070A12]/94 backdrop-blur-md p-3 flex flex-col justify-center gap-1 transition-opacity duration-200 ${
                      isInspected
                        ? 'opacity-100 pointer-events-auto'
                        : 'opacity-0 pointer-events-none group-hover:opacity-100 group-focus:opacity-100'
                    }`}
                  >
                    <div className="text-center text-[11px] font-extrabold text-white border-b border-white/10 pb-1">
                      {tr(lang, 'احتمال دراپ کارت‌ها:', 'Card Drop Rates:')}
                    </div>
                    <div className="space-y-1">
                      {RARITY_ORDER.map((rarity) => {
                        const rate = chest.rates[rarity];
                        const rMeta = RARITY_META[rarity];
                        return (
                          <div
                            key={rarity}
                            className="flex items-center gap-1.5 text-[10px]"
                          >
                            <span
                              className={`w-14 font-bold truncate ${rMeta.colorText}`}
                            >
                              {getRarityName(rarity, lang, rMeta.nameFa)}
                            </span>
                            <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, rate)}%`,
                                  backgroundColor: rMeta.hex,
                                }}
                              />
                            </div>
                            <span className="w-9 text-left font-mono-num font-bold text-slate-200">
                              {rate}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Title & Concise Subtitle */}
                <div>
                  <h2 className="font-extrabold text-sm sm:text-base text-white">
                    {cText.title}
                  </h2>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2 mt-0.5">
                    {cText.desc}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!canAfford}
                onClick={() => handleSpinChest(chest)}
                className={`tactile-press w-full min-h-[42px] py-2 px-3 rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow ${
                  isMythic
                    ? 'bg-gradient-to-r from-rose-500 to-fuchsia-500 hover:from-rose-400 hover:to-fuchsia-400 text-white'
                    : isGold
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950'
                    : 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950'
                }`}
              >
                {chest.currency === 'coins' ? (
                  <Coins size={15} aria-hidden="true" />
                ) : (
                  <Gem size={15} aria-hidden="true" />
                )}
                <span className="font-mono-num">
                  {tr(lang, 'باز کردن', 'Open')} · {chest.cost.toLocaleString('en-US')}{' '}
                  {chest.currency === 'coins'
                    ? tr(lang, 'سکه', 'Coins')
                    : tr(lang, 'الماس', 'Gems')}
                </span>
              </button>
            </div>
          );
        })}
      </section>

      {receipt && (
        <div className="animate-fade-slide-up p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 space-y-1 text-xs">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {tr(
                lang,
                `خرید «${receipt.titleFa}» با موفقیت انجام شد!`,
                `Purchased "${receipt.titleFa}" successfully!`
              )}
            </span>
          </div>
          {receipt.grantedGenes.length > 0 && (
            <div className="text-[11px] text-emerald-300">
              {tr(lang, 'نشان‌های دریافتی:', 'Received Shards:')}{' '}
              {receipt.grantedGenes.join(' · ')}
            </div>
          )}
        </div>
      )}

      {/* === ALWAYS-OPEN RESPONSIVE IN-APP PACKAGES GRID === */}
      <section className="rounded-2xl bg-[#111622] border border-white/10 overflow-hidden shrink-0">
        <div className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#141B2B] border-b border-white/10">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
            <ShoppingBag size={16} className="text-amber-300 shrink-0" aria-hidden="true" />
            <h2 className="font-extrabold text-xs sm:text-sm text-white">
              {tr(lang, 'بسته‌های خرید درون‌برنامه‌ای', 'In-App Resource Bundles')}
            </h2>
            <span className="text-[10.5px] sm:text-[11px] text-slate-400 font-mono-num">
              {tr(
                lang,
                `${enabledPackages.length} بسته · از ${minPrice.toLocaleString('en-US')} تومان`,
                `${enabledPackages.length} Packs · from ${minPrice.toLocaleString('en-US')} Toman`
              )}
            </span>
          </div>
        </div>

        <div className="p-2.5 sm:p-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {enabledPackages.map((pkg) => {
              const isExpanded = expandedPkgId === pkg.id;
              const isDiscounted = Boolean(
                pkg.originalPriceToman && pkg.originalPriceToman > pkg.priceToman
              );
              return (
                <div
                  key={pkg.id}
                  className={`rounded-xl p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-colors min-w-0 border ${
                    isDiscounted
                      ? 'bg-gradient-to-b from-[#1E111B] to-[#0B0F18] border-rose-400/55 hover:border-rose-400 shadow-lg shadow-rose-950/20'
                      : 'bg-[#0B0F18] border-white/10 hover:border-amber-400/45'
                  }`}
                >
                  {/* Compact Top Row: Title + Badge + Expand Details Trigger */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span className="font-extrabold text-xs sm:text-[13px] text-white truncate">
                        {pkg.titleFa}
                      </span>
                      {pkg.badgeFa && (
                        <span
                          className={`text-[9.5px] font-bold shrink-0 ${
                            isDiscounted ? 'text-rose-300' : 'text-cyan-300'
                          }`}
                        >
                          · {pkg.badgeFa}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPkgId((cur) => (cur === pkg.id ? null : pkg.id))
                      }
                      className="px-1.5 py-0.5 rounded bg-[#141B2B] hover:bg-[#1D273D] text-[10px] font-semibold text-slate-300 flex items-center gap-0.5 cursor-pointer shrink-0"
                    >
                      <span>{tr(lang, 'جزئیات', 'Info')}</span>
                      <ChevronDown
                        size={12}
                        className={`transition-transform duration-150 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Inline Compact Rewards Strip */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] sm:text-[11px] font-mono-num text-slate-300">
                    <span className="font-bold text-amber-300">
                      +{pkg.coinsGrant.toLocaleString('en-US')} {tr(lang, 'سکه', 'Coins')}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-bold text-sky-300">
                      +{pkg.gemsGrant.toLocaleString('en-US')} {tr(lang, 'الماس', 'Gems')}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-bold text-emerald-300">
                      +{pkg.clanXpGrant.toLocaleString('en-US')} XP
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-bold text-cyan-300">
                      +{pkg.randomGenesCount} {tr(lang, 'نشان', 'Shards')}
                    </span>
                  </div>

                  {/* Per-Card Accordion Details */}
                  {isExpanded && (
                    <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-white/5">
                      {pkg.descriptionFa}
                    </p>
                  )}

                  {/* Compact Bottom Row: Price + Buy Button */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5">
                    <div className="min-w-0 flex flex-wrap items-baseline gap-1.5 font-mono-num">
                      {isDiscounted && pkg.originalPriceToman && (
                        <span className="text-[10.5px] text-slate-500 line-through">
                          {pkg.originalPriceToman.toLocaleString('en-US')}
                        </span>
                      )}
                      <span
                        className={`text-xs sm:text-sm font-extrabold truncate ${
                          isDiscounted ? 'text-rose-300' : 'text-white'
                        }`}
                      >
                        {pkg.priceToman.toLocaleString('en-US')}{' '}
                        <span className="text-[10px] font-normal text-slate-400">
                          {tr(lang, 'تومان', 'Toman')}
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmPkg(pkg)}
                      className={`min-h-[34px] px-3 py-1.5 rounded-lg font-extrabold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        isDiscounted
                          ? 'bg-rose-500 hover:bg-rose-400 text-white'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      }`}
                    >
                      <CreditCard size={13} aria-hidden="true" />
                      <span>{tr(lang, 'خرید بسته', 'Buy')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
        </>
      )}

      {/* Lucky Chest Drop Reveal Modal */}
      {chestReveal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="animate-fade-slide-up w-full max-w-3xl rounded-2xl bg-[#111622] border border-amber-400/40 p-4 sm:p-5 space-y-4 shadow-2xl max-h-[92dvh] flex flex-col">
            <div className="flex items-center justify-between shrink-0 gap-2">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-amber-300 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    {tr(lang, 'پاداش', 'Rewards:')}{' '}
                    {getChestText(chestReveal.chest, lang).title}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {tr(
                      lang,
                      'کارت‌های جدید و تکراری به تالار اضافه شدند (۳ کارت تکراری هم‌رده = ارتقای کمیابی).',
                      'Cards added to Hero Hall (merge 3 duplicates to ascend rarity).'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChestReveal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label={tr(lang, 'بستن', 'Close')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 overflow-y-auto py-1 flex-1">
              {chestReveal.drops.map((drop, idx) => {
                const tpl = CHARACTER_MAP[drop.templateKey];
                if (!tpl) return null;
                const rMeta = RARITY_META[drop.rarity];
                return (
                  <div
                    key={`${drop.templateKey}-${idx}`}
                    style={{ animationDelay: `${idx * 55}ms` }}
                    className={`animate-fade-slide-up p-2.5 rounded-xl bg-[#0B0E14] border-2 ${rMeta.borderClass} flex flex-col items-center text-center justify-between gap-2`}
                  >
                    <div className="w-full flex items-center justify-between text-[10px]">
                      <span className={`font-extrabold ${rMeta.colorText}`}>
                        {getRarityName(drop.rarity, lang, rMeta.nameFa)}
                      </span>
                      <ElementIcon element={tpl.element} size={12} />
                    </div>

                    <FullBodySprite
                      src={tpl.fullBodyUrl}
                      spriteCrop={tpl.spriteCrop}
                      templateKey={tpl.key}
                      nameFa={getCharName(tpl, lang)}
                      element={tpl.element}
                      facing="right"
                      className="w-20 h-20"
                    />

                    <div className="space-y-1 w-full">
                      <div className="font-bold text-xs text-white truncate">
                        {getCharName(tpl, lang)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {getElementName(tpl.element, lang, ELEMENT_META[tpl.element].nameFa)}
                      </div>
                      <div
                        className={`text-[10px] font-extrabold font-mono-num py-0.5 px-1 rounded ${
                          drop.isNewHero
                            ? 'text-emerald-300 bg-emerald-500/15'
                            : 'text-cyan-300 bg-cyan-500/15'
                        }`}
                      >
                        {drop.isNewHero
                          ? tr(lang, `جدید! +${drop.genesGranted} نشان`, `NEW! +${drop.genesGranted}`)
                          : tr(lang, `تکراری +${drop.genesGranted} نشان`, `Dup +${drop.genesGranted}`)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 pt-2 border-t border-white/10">
              {((chestReveal.chest.currency === 'coins' ? coins : gems) >=
                chestReveal.chest.cost) && (
                <button
                  type="button"
                  onClick={() => handleSpinChest(chestReveal.chest)}
                  className="px-4 py-2 rounded-xl bg-[#192235] hover:bg-[#23304A] border border-cyan-400/40 text-cyan-300 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span className="font-mono-num">
                    {tr(lang, 'باز کردن مجدد', 'Open Again')} ({chestReveal.chest.cost})
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setChestReveal(null)}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer"
              >
                {tr(lang, 'تأیید و دریافت', 'Confirm & Collect')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulated Toman Gateway Modal */}
      {confirmPkg && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="animate-fade-slide-up w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl bg-[#131823] border border-white/15 p-4 sm:p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">
              {tr(
                lang,
                'تأیید خرید درون‌برنامه‌ای (شبیه‌ساز درگاه تومان)',
                'Confirm In-App Purchase'
              )}
            </h3>
            <div className="p-3.5 rounded-lg bg-[#0E121B] border border-white/10 space-y-1.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">{tr(lang, 'بسته انتخابی', 'Selected Pack')}</span>
                <span className="font-bold text-white text-end">{confirmPkg.titleFa}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">{tr(lang, 'مبلغ قابل پرداخت', 'Amount')}</span>
                <span className="font-bold text-amber-300 font-mono-num flex items-baseline gap-1.5">
                  {confirmPkg.originalPriceToman &&
                    confirmPkg.originalPriceToman > confirmPkg.priceToman && (
                      <span className="text-xs text-slate-500 line-through font-normal">
                        {confirmPkg.originalPriceToman.toLocaleString('en-US')}
                      </span>
                    )}
                  <span>
                    {confirmPkg.priceToman.toLocaleString('en-US')}{' '}
                    {tr(lang, 'تومان', 'Toman')}
                  </span>
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                lang,
                'این پیش‌نمایش برای تست فروشگاه درون‌برنامه‌ای پیش از اتصال به درگاه پرداخت در نسخه اندروید است.',
                'Offline test checkout preview ready for Android billing integration.'
              )}
            </p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmPkg(null)}
                className="px-4 py-2 rounded-lg bg-[#1A202E] text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {tr(lang, 'انصراف', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold cursor-pointer"
              >
                {tr(lang, 'پرداخت آزمایشی و دریافت', 'Confirm & Claim')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Simulated Rewarded Ad Watch Modal */}
      {adWatchSecondsLeft !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="animate-fade-slide-up w-full max-w-sm rounded-2xl bg-[#131823] border border-amber-400/45 p-4 sm:p-5 space-y-4 shadow-2xl text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/45 flex items-center justify-center text-amber-300">
              <PlayCircle size={30} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-white">
                {tr(lang, 'تماشای تبلیغ جایزه‌دار', 'Rewarded Ad Preview')}
              </h3>
              <p className="text-xs text-slate-400">
                {adWatchSecondsLeft > 0
                  ? tr(
                      lang,
                      `در حال پخش تبلیغ... ${adWatchSecondsLeft} ثانیه صبر کنید`,
                      `Watching ad... ${adWatchSecondsLeft}s remaining`
                    )
                  : tr(
                      lang,
                      'تبلیغ به پایان رسید! پاداش رندوم خود را دریافت کنید.',
                      'Ad complete! Claim your random Coins or Gems reward.'
                    )}
              </p>
            </div>

            <div className="w-full h-2 rounded-full bg-[#090D16] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700"
                style={{
                  width: `${Math.round(((3 - adWatchSecondsLeft) / 3) * 100)}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdWatchSecondsLeft(null)}
                className="px-4 py-2 rounded-xl bg-[#1A202E] text-slate-300 text-xs font-bold cursor-pointer"
              >
                {tr(lang, 'انصراف', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={adWatchSecondsLeft > 0}
                onClick={handleFinishAdWatch}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {tr(lang, 'دریافت پاداش', 'Claim Reward')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
