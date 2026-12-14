import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  BookOpen,
  CheckCircle2,
  Coins,
  Crown,
  Gem,
  Layers,
  Lock,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { hasHeroVoice } from '../data/heroVoiceLines';
import { speakHeroVoice } from '../utils/heroVoice';
import {
  CHARACTERS_24,
  ELEMENT_META,
  MAX_HERO_UPGRADE_LEVEL,
  MIN_HERO_START_LEVEL,
  MIN_SKILL_UNLOCK_LEVEL,
  NEXT_RARITY,
  RARITY_META,
  REALM_BOSS_KEYS,
  ROLE_META,
  STRENGTH_META,
  ascendDuplicateHeroes,
  computeHeroPower,
  computeTemplatePower,
  formatKeyCountBadge,
  getAscensionCurrencyCost,
  getEffectiveHeroStats,
  getHeroAscensionGroupKey,
  getHeroDuplicateIdentityKey,
  getHeroKeyStrengths,
  getHeroSellPrice,
  getMultiUpgradePlan,
  getNextLevelStepBonusPercent,
  getUpgradeStepCoinCost,
  hasHeroKeyStrength,
  isHeroSkillUnlocked,
  sortHeroes,
  sortTemplates,
} from '../data/characters24';
import {
  SKILL_SHOP_CATALOG,
  getAvailableSkillCopyCount,
  getOwnedSkillCopyCount,
  getSkillEquippedHeroes,
  isSkillCompatibleWithHero,
  resolveHeroSecondarySkill,
} from '../data/skillsCatalog';
import {
  GameLanguage,
  HeroSortBy,
  HeroUnit,
  PrimaryStrength,
  SortDirection,
} from '../types/game';
import { summarizeRosterFusions } from '../utils/fusionEngine';
import {
  getCharName,
  getElementName,
  getRarityName,
  getRoleName,
  tr,
} from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SkillEmblem } from './SkillEmblem';
import { SortTabBar } from './SortTabBar';

interface HeroHallProps {
  roster: HeroUnit[];
  genes: Record<string, number>;
  coins: number;
  gems: number;
  purchasedSkillIds?: string[];
  squadHeroIds?: string[];
  lang: GameLanguage;
  onSimpleUpgrade: (heroId: string, levels?: number) => void;
  onAscendHeroes: (mainHeroId: string, sacrificeIds: string[]) => void;
  onSellHero?: (heroId: string) => { coins: number; gems: number } | null;
  onEquipSkill?: (
    heroId: string,
    skillId: string | null,
    transferFromHeroId?: string
  ) => void;
  onGoLab: (heroId?: string) => void;
  onGoSkillShop?: () => void;
  onOpenHeroGuide?: (heroKey?: string) => void;
}

export function HeroHall({
  roster,
  genes,
  coins,
  gems,
  purchasedSkillIds = [],
  squadHeroIds,
  lang,
  onSimpleUpgrade,
  onAscendHeroes,
  onSellHero,
  onEquipSkill,
  onGoLab,
  onGoSkillShop,
  onOpenHeroGuide,
}: HeroHallProps) {
  const [sortBy, setSortBy] = useState<HeroSortBy>('rarity');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [ascendNotice, setAscendNotice] = useState<string | null>(null);
  const [sellConfirmId, setSellConfirmId] = useState<string | null>(null);
  const ascendTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (ascendTimerRef.current !== null) {
        window.clearTimeout(ascendTimerRef.current);
      }
    };
  }, []);

  const sortedRoster = useMemo(
    () => sortHeroes(roster, sortBy, sortDir),
    [roster, sortBy, sortDir]
  );

  const sortedEncyclopedia = useMemo(
    () => sortTemplates(CHARACTERS_24, sortBy, sortDir),
    [sortBy, sortDir]
  );

  const ownedTemplateKeys = useMemo(
    () => new Set(roster.map((h) => h.templateKey)),
    [roster]
  );

  // Count how many copies exist for each exact character identity + rarity group
  const copyGroupCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of roster) {
      const k = getHeroAscensionGroupKey(h);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return counts;
  }, [roster]);

  const [filter, setFilter] = useState<'owned' | 'all24'>('owned');
  const [onlyReadyCombine, setOnlyReadyCombine] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'stats' | 'evolve' | 'skill'>('stats');
  const [skillSlotPickerOpen, setSkillSlotPickerOpen] = useState(false);

  const fusionSummary = useMemo(
    () => summarizeRosterFusions(roster, genes, coins, gems),
    [roster, genes, coins, gems]
  );

  const readyCombineRosterCount = useMemo(
    () =>
      sortedRoster.filter((h) => {
        const fuseReady =
          (fusionSummary.byHeroId.get(h.id)?.readyShardsPartners.length || 0) > 0;
        const gCount = copyGroupCounts.get(getHeroAscensionGroupKey(h)) || 1;
        const ascendReady = gCount >= 3 && Boolean(NEXT_RARITY[h.rarity]);
        return fuseReady || ascendReady;
      }).length,
    [sortedRoster, fusionSummary, copyGroupCounts]
  );

  const displayedRoster = useMemo(
    () =>
      onlyReadyCombine
        ? sortedRoster.filter((h) => {
            const fuseReady =
              (fusionSummary.byHeroId.get(h.id)?.readyShardsPartners.length || 0) > 0;
            const gCount = copyGroupCounts.get(getHeroAscensionGroupKey(h)) || 1;
            const ascendReady = gCount >= 3 && Boolean(NEXT_RARITY[h.rarity]);
            return fuseReady || ascendReady;
          })
        : sortedRoster,
    [onlyReadyCombine, sortedRoster, fusionSummary, copyGroupCounts]
  );
  const [selectedHeroId, setSelectedHeroId] = useState<string>(
    sortedRoster[0]?.id || roster[0]?.id || ''
  );

  const selectedHero = useMemo(
    () =>
      sortedRoster.find((h) => h.id === selectedHeroId) ||
      sortedRoster[0] ||
      null,
    [sortedRoster, selectedHeroId]
  );

  useEffect(() => {
    setSellConfirmId(null);
    setSkillSlotPickerOpen(false);
  }, [selectedHero?.id]);

  const selectedLevel = selectedHero
    ? Math.max(MIN_HERO_START_LEVEL, selectedHero.upgradeCount || MIN_HERO_START_LEVEL)
    : MIN_HERO_START_LEVEL;

  const sameRarityDuplicates = useMemo(() => {
    if (!selectedHero) return [];
    const selectedIdentity = getHeroDuplicateIdentityKey(selectedHero);
    return roster
      .filter(
        (h) =>
          h.id !== selectedHero.id &&
          getHeroDuplicateIdentityKey(h) === selectedIdentity &&
          h.rarity === selectedHero.rarity
      )
      .sort(
        (a, b) =>
          (a.upgradeCount || MIN_HERO_START_LEVEL) -
          (b.upgradeCount || MIN_HERO_START_LEVEL)
      );
  }, [roster, selectedHero]);

  const nextRarity = selectedHero ? NEXT_RARITY[selectedHero.rarity] : null;
  const hasEnoughDuplicates =
    Boolean(selectedHero) &&
    Boolean(nextRarity) &&
    sameRarityDuplicates.length >= 2;
  const ascendCost = useMemo(
    () =>
      selectedHero ? getAscensionCurrencyCost(selectedHero) : { coins: 0, gems: 0 },
    [selectedHero]
  );
  const canAffordAscend = coins >= ascendCost.coins && gems >= ascendCost.gems;
  const canAscend = hasEnoughDuplicates && canAffordAscend;
  const ascendPreview =
    hasEnoughDuplicates && selectedHero
      ? ascendDuplicateHeroes(selectedHero, sameRarityDuplicates.slice(0, 2))
      : null;

  const sellPrice = useMemo(
    () => (selectedHero ? getHeroSellPrice(selectedHero) : null),
    [selectedHero]
  );
  const canSellSelected = Boolean(selectedHero && onSellHero && roster.length > 1);
  const isSelectedInSquad = Boolean(
    selectedHero && squadHeroIds?.includes(selectedHero.id)
  );

  const eff = selectedHero ? getEffectiveHeroStats(selectedHero) : null;
  const isMaxLevel = Boolean(
    selectedHero && selectedLevel >= MAX_HERO_UPGRADE_LEVEL
  );
  const nextLevelHero =
    selectedHero && !isMaxLevel
      ? { ...selectedHero, upgradeCount: selectedLevel + 1 }
      : null;
  const nextLevelEff = nextLevelHero ? getEffectiveHeroStats(nextLevelHero) : null;
  const curPower = selectedHero ? computeHeroPower(selectedHero) : 0;
  const nextLevelPower = nextLevelHero ? computeHeroPower(nextLevelHero) : curPower;
  const heroRarity = selectedHero?.rarity || 'common';
  const nextUpgradeCost = getUpgradeStepCoinCost(selectedLevel, heroRarity);
  const nextPrimaryStepPct = getNextLevelStepBonusPercent(selectedLevel, true, heroRarity);
  const nextSecondaryStepPct = getNextLevelStepBonusPercent(selectedLevel, false, heroRarity);
  const canSimpleUpgrade = !isMaxLevel && coins >= nextUpgradeCost;
  const quickPlan = selectedHero
    ? getMultiUpgradePlan(selectedLevel, coins, 5, heroRarity)
    : { steps: 0, totalCost: 0 };
  const maxAffordableSteps = quickPlan.steps;

  return (
    <div className="h-full flex flex-col min-h-0 overflow-hidden gap-2">
      {/* Sort Tab Bar merged with Owned/Encyclopedia Mode Switch */}
      <SortTabBar
        sortBy={sortBy}
        direction={sortDir}
        lang={lang}
        showLevel={filter === 'owned'}
        compact={true}
        onChangeSortBy={setSortBy}
        onToggleDirection={() =>
          setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        }
        trailingSlot={
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {filter === 'owned' && (
              <button
                type="button"
                onClick={() => setOnlyReadyCombine((v) => !v)}
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  onlyReadyCombine
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : readyCombineRosterCount > 0
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/45 text-emerald-200'
                    : 'bg-[#090D16]/90 border-white/10 text-slate-400'
                }`}
              >
                <Sparkles size={12} aria-hidden="true" />
                <span>
                  {tr(
                    lang,
                    `آماده ترکیب و تکامل (${readyCombineRosterCount})`,
                    `Ready Combine (${readyCombineRosterCount})`
                  )}
                </span>
              </button>
            )}
            {onOpenHeroGuide && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onOpenHeroGuide(
                    selectedHero && !REALM_BOSS_KEYS.has(selectedHero.templateKey)
                      ? selectedHero.templateKey
                      : undefined
                  );
                }}
                className="min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg bg-[#090D16]/90 hover:bg-[#162033] border border-cyan-400/40 text-cyan-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <BookOpen size={12} aria-hidden="true" />
                <span>{tr(lang, 'کتاب آمار کمیابی‌ها', 'Rarity Stats Guide')}</span>
              </button>
            )}
            <div className="flex items-center gap-1 p-0.5 bg-[#090D16]/90 border border-white/10 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setFilter('owned')}
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  filter === 'owned'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tr(lang, `کارت‌ها (${roster.length})`, `Owned (${roster.length})`)}
              </button>
              <button
                type="button"
                onClick={() => setFilter('all24')}
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  filter === 'all24'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tr(
                  lang,
                  `کلکسیون (${CHARACTERS_24.length})`,
                  `Collection (${CHARACTERS_24.length})`
                )}
              </button>
            </div>
          </div>
        }
      />

      {ascendNotice && (
        <div className="animate-fade-slide-up shrink-0 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-300 shrink-0" aria-hidden="true" />
          <span>{ascendNotice}</span>
        </div>
      )}

      {filter === 'owned' && selectedHero && eff ? (
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-2.5 overflow-hidden">
          {/* Roster Picker (Horizontal strip on mobile/portrait tablet, scrollable column on desktop) */}
          <div className="lg:col-span-4 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto shrink-0 lg:h-full pb-1 lg:pb-0 lg:pl-1">
            {displayedRoster.length === 0 ? (
              <div className="w-full p-4 rounded-xl bg-[#131823]/92 border border-white/10 text-center space-y-2 text-xs text-slate-400">
                <p>
                  {tr(
                    lang,
                    'هیچ قهرمانی فعلاً آماده ترکیب یا تکامل سه‌کارت نیست.',
                    'No hero is ready for fusion or 3-card evolution right now.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setOnlyReadyCombine(false)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 font-bold cursor-pointer"
                >
                  {tr(lang, 'نمایش همه کارت‌ها', 'Show All Cards')}
                </button>
              </div>
            ) : (
            displayedRoster.map((h) => {
              const hEff = getEffectiveHeroStats(h);
              const heroLabel =
                h.mutationTraits.chimeraFormId || lang === 'fa'
                  ? h.nameFa
                  : getCharName(h.templateKey, lang, h.nameFa);
              const groupCount =
                copyGroupCounts.get(getHeroAscensionGroupKey(h)) || 1;
              const readyToAscend =
                groupCount >= 3 && Boolean(NEXT_RARITY[h.rarity]);
              const readyFusionCount =
                fusionSummary.byHeroId.get(h.id)?.readyShardsPartners.length || 0;
              const anyReady = readyToAscend || readyFusionCount > 0;

              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    setSelectedHeroId(h.id);
                    if (hasHeroVoice(h.templateKey)) {
                      void speakHeroVoice(h.templateKey, lang, 'greet', {
                        force: true,
                      });
                    }
                  }}
                  className={`min-w-[172px] sm:min-w-[205px] lg:min-w-0 lg:w-full shrink-0 text-start p-2 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
                    h.id === selectedHero.id
                      ? 'bg-[#192233] border-amber-400'
                      : anyReady
                      ? 'bg-[#101F24]/95 border-emerald-400/50 hover:border-emerald-300'
                      : 'bg-[#131823]/92 border-white/10 hover:border-white/25'
                  }`}
                >
                  <FullBodySprite
                    src={h.fullBodyUrl}
                    spriteCrop={h.spriteCrop}
                    templateKey={h.templateKey}
                    nameFa={heroLabel}
                    element={h.element}
                    mutationTraits={h.mutationTraits}
                    facing="right"
                    className="w-12 h-12 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-xs text-white truncate flex items-center gap-1">
                        {REALM_BOSS_KEYS.has(h.templateKey) && (
                          <Crown size={11} className="text-rose-400 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{heroLabel}</span>
                      </span>
                      <span className="text-[10px] font-mono-num text-amber-300 shrink-0">
                        {tr(lang, 'Lv', 'Lv')}{' '}
                        {Math.max(
                          MIN_HERO_START_LEVEL,
                          h.upgradeCount || MIN_HERO_START_LEVEL
                        )}
                        /{MAX_HERO_UPGRADE_LEVEL}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 flex-wrap">
                      <ElementIcon element={h.element} size={10} />
                      <span className={`font-semibold ${RARITY_META[h.rarity].colorText}`}>
                        {getRarityName(h.rarity, lang, RARITY_META[h.rarity].nameFa)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-slate-300">
                        {computeHeroPower(h)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-emerald-300">
                        {hEff.hp}
                      </span>
                      {readyFusionCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-bold font-mono-num text-[9px] leading-tight">
                            ★ {readyFusionCount} {tr(lang, 'ترکیب', 'Fuse')}
                          </span>
                        </>
                      )}
                      {groupCount >= 2 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono-num font-bold ${
                              readyToAscend ? 'text-emerald-300' : 'text-cyan-300'
                            }`}
                          >
                            {readyToAscend
                              ? tr(lang, `×${groupCount} تکامل!`, `×${groupCount}!`)
                              : `×${groupCount}/3`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
            )}
          </div>

          {/* Selected Hero Showcase, Upgrade & 3-Card Rarity Ascension */}
          <div className="lg:col-span-8 flex-1 min-h-0 overflow-y-auto bg-[#131823]/92 backdrop-blur-sm border border-white/10 rounded-xl p-3 sm:p-4 pb-6 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <FullBodySprite
                  src={selectedHero.fullBodyUrl}
                  spriteCrop={selectedHero.spriteCrop}
                  templateKey={selectedHero.templateKey}
                  nameFa={
                    selectedHero.mutationTraits.chimeraFormId || lang === 'fa'
                      ? selectedHero.nameFa
                      : getCharName(selectedHero.templateKey, lang, selectedHero.nameFa)
                  }
                  element={selectedHero.element}
                  mutationTraits={selectedHero.mutationTraits}
                  facing="right"
                  zoomOnClick={true}
                  zoomRarity={selectedHero.rarity}
                  zoomSubtitleFa={selectedHero.titleFa}
                  zoomStats={{
                    hp: eff.hp,
                    atk: eff.atk,
                    def: eff.def,
                    mp: eff.mp,
                    attackIntervalSec: eff.attackIntervalSec,
                    power: curPower,
                    crit: eff.crit,
                    level: selectedLevel,
                    primaryStrength: selectedHero.primaryStrength,
                    secondaryStrength: selectedHero.secondaryStrength,
                    tertiaryStrength: selectedHero.tertiaryStrength,
                    quaternaryStrength: selectedHero.quaternaryStrength,
                    quinaryStrength: selectedHero.quinaryStrength,
                    senaryStrength: selectedHero.senaryStrength,
                  }}
                  zoomSkill={{
                    id: selectedHero.uniqueSkill.id,
                    nameFa: selectedHero.uniqueSkill.nameFa,
                    descriptionFa: selectedHero.uniqueSkill.descriptionFa,
                    manaCost: selectedHero.uniqueSkill.manaCost,
                    powerMultiplier: selectedHero.uniqueSkill.powerMultiplier,
                    element: selectedHero.uniqueSkill.element,
                    kind: selectedHero.uniqueSkill.kind,
                    rarity: selectedHero.rarity,
                  }}
                  className="w-20 h-20 sm:w-24 sm:h-24 shrink-0"
                />
                <div className="space-y-1.5">
                  <div className="text-xs font-medium flex flex-wrap items-center gap-2">
                    {REALM_BOSS_KEYS.has(selectedHero.templateKey) && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/45 text-[10px] font-extrabold text-rose-200 flex items-center gap-1">
                        <Crown size={10} aria-hidden="true" />
                        <span>{tr(lang, 'باس قلمرو', 'Realm Boss')}</span>
                      </span>
                    )}
                    <span className={`font-bold ${RARITY_META[selectedHero.rarity].colorText}`}>
                      {getRarityName(
                        selectedHero.rarity,
                        lang,
                        RARITY_META[selectedHero.rarity].nameFa
                      )}
                    </span>
                    {Boolean(selectedHero.ascensionCount) && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-extrabold text-amber-300 font-mono-num">
                        +{selectedHero.ascensionCount}★
                      </span>
                    )}
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="text-amber-300">
                      {getRoleName(
                        selectedHero.role,
                        lang,
                        ROLE_META[selectedHero.role].nameFa
                      )}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="font-mono-num text-amber-300">
                      {tr(lang, 'سطح', 'Lv')} {selectedLevel} /{' '}
                      {MAX_HERO_UPGRADE_LEVEL}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg sm:text-2xl font-bold text-white leading-tight">
                      {selectedHero.mutationTraits.chimeraFormId || lang === 'fa'
                        ? selectedHero.nameFa
                        : getCharName(selectedHero.templateKey, lang, selectedHero.nameFa)}
                    </h2>
                    {hasHeroVoice(selectedHero.templateKey) && (
                      <button
                        type="button"
                        onClick={() =>
                          void speakHeroVoice(selectedHero.templateKey, lang, 'greet', {
                            force: true,
                          })
                        }
                        aria-label={tr(lang, 'پخش صدای قهرمان', 'Play hero voice')}
                        className="tactile-press w-7 h-7 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/45 text-amber-300 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      >
                        <Volume2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {(() => {
                    const heroKeys = getHeroKeyStrengths(selectedHero);
                    return (
                      <div className="text-xs text-slate-300 flex items-center gap-1.5 flex-wrap">
                        <span>{tr(lang, 'پتانسیل شاخص:', 'Key Potential:')}</span>
                        <span className="text-emerald-300 font-bold">
                          {heroKeys
                            .map((k) =>
                              lang === 'en' ? STRENGTH_META[k].nameEn : STRENGTH_META[k].nameFa
                            )
                            .join(' + ')}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9.5px] font-extrabold leading-none inline-flex items-center gap-0.5">
                          <Star size={9} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                          <span>{formatKeyCountBadge(heroKeys.length, lang)}</span>
                        </span>
                      </div>
                    );
                  })()}
                  <div className="w-full max-w-[192px] h-1.5 rounded-full bg-[#0B0F18] overflow-hidden mt-1">
                    <div
                      className="h-full bg-amber-400 transition-all duration-200"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (selectedLevel / MAX_HERO_UPGRADE_LEVEL) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:flex lg:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!canSimpleUpgrade}
                  onClick={() => onSimpleUpgrade(selectedHero.id, 1)}
                  className="tactile-press px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-md"
                >
                  <ArrowUpCircle size={16} aria-hidden="true" />
                  <span>
                    {isMaxLevel
                      ? tr(
                          lang,
                          `حداکثر سطح (${MAX_HERO_UPGRADE_LEVEL}/${MAX_HERO_UPGRADE_LEVEL})`,
                          `Max Level (${MAX_HERO_UPGRADE_LEVEL}/${MAX_HERO_UPGRADE_LEVEL})`
                        )
                      : tr(
                          lang,
                          `ارتقاء به سطح ${selectedLevel + 1} (${nextUpgradeCost.toLocaleString('en-US')} سکه)`,
                          `Upgrade Lv ${selectedLevel + 1} (${nextUpgradeCost.toLocaleString('en-US')} Coins)`
                        )}
                  </span>
                </button>
                {!isMaxLevel && maxAffordableSteps >= 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      onSimpleUpgrade(selectedHero.id, maxAffordableSteps)
                    }
                    className="tactile-press px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer font-mono-num"
                  >
                    <ArrowUpCircle size={14} aria-hidden="true" />
                    <span>
                      {tr(lang, 'ارتقای سریع', 'Quick')} +{maxAffordableSteps}{' '}
                      {tr(lang, 'سطح', 'Lv')} (
                      {quickPlan.totalCost.toLocaleString('en-US')}{' '}
                      {tr(lang, 'سکه', 'Coins')})
                    </span>
                  </button>
                )}
                {!REALM_BOSS_KEYS.has(selectedHero.templateKey) && (() => {
                  const selectedReadyFuseCount =
                    fusionSummary.byHeroId.get(selectedHero.id)?.readyShardsPartners.length || 0;
                  return (
                  <button
                    type="button"
                    onClick={() => onGoLab(selectedHero.id)}
                    className={`tactile-press px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedReadyFuseCount > 0
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/55 text-emerald-200 font-extrabold shadow'
                        : 'bg-[#1A2234] hover:bg-[#232E45] text-cyan-300'
                    }`}
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    <span>{tr(lang, 'ترکیب در آزمایشگاه کیمرا', 'Fuse in Chimera Lab')}</span>
                    {selectedReadyFuseCount > 0 && (
                      <span className="px-1.5 py-px rounded bg-emerald-400 text-slate-950 text-[10px] font-black font-mono-num">
                        ★ {selectedReadyFuseCount}
                      </span>
                    )}
                  </button>
                  );
                })()}
                {onSellHero && sellPrice && (
                  <button
                    type="button"
                    disabled={!canSellSelected}
                    onClick={() => {
                      soundFx.playUiClick();
                      setSellConfirmId((prev) =>
                        prev === selectedHero.id ? null : selectedHero.id
                      );
                    }}
                    className="tactile-press px-4 py-2 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-400/35 text-rose-200 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {canSellSelected
                        ? tr(lang, 'فروش کارت (نصف قیمت)', 'Sell Card (50%)')
                        : tr(lang, 'تنها کارت باقی‌مانده', 'Last Remaining Card')}
                    </span>
                    {canSellSelected && (
                      <span className="font-mono-num flex items-center gap-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                          <Coins size={11} aria-hidden="true" />
                          +{sellPrice.coins.toLocaleString('en-US')}
                        </span>
                        {sellPrice.gems > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-sky-300">
                            <Gem size={11} aria-hidden="true" />
                            +{sellPrice.gems.toLocaleString('en-US')}
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {sellConfirmId === selectedHero.id && sellPrice && onSellHero && (
              <div className="animate-fade-slide-up p-3 rounded-xl bg-rose-950/35 border border-rose-400/45 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-1 text-xs">
                  <div className="font-extrabold text-rose-200 flex flex-wrap items-center gap-1.5">
                    <span>
                      {tr(
                        lang,
                        'فروش این کارت به نصف قیمت ارزش کل:',
                        'Confirm selling this card at 50% value:'
                      )}
                    </span>
                    <span className="font-mono-num inline-flex items-center gap-2 text-amber-300">
                      <span className="inline-flex items-center gap-1">
                        <Coins size={12} aria-hidden="true" />
                        +{sellPrice.coins.toLocaleString('en-US')}{' '}
                        {tr(lang, 'سکه', 'Coins')}
                      </span>
                      {sellPrice.gems > 0 && (
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <Gem size={12} aria-hidden="true" />
                          +{sellPrice.gems.toLocaleString('en-US')}{' '}
                          {tr(lang, 'الماس', 'Gems')}
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {isSelectedInSquad
                      ? tr(
                          lang,
                          'هشدار: این قهرمان هم‌اکنون در ترکیب نبرد پادگان قرار دارد و پس از فروش از جایگاه خارج می‌شود.',
                          'Notice: This hero is currently in your Barracks battle squad and will be removed from its slot.'
                        )
                      : tr(
                          lang,
                          `ارزش کامل کارت ${sellPrice.fullCoins.toLocaleString('en-US')} سکه${sellPrice.fullGems > 0 ? ` و ${sellPrice.fullGems.toLocaleString('en-US')} الماس` : ''} است (فروش به نصف قیمت).`,
                          `Full value is ${sellPrice.fullCoins.toLocaleString('en-US')} Coins${sellPrice.fullGems > 0 ? ` and ${sellPrice.fullGems.toLocaleString('en-US')} Gems` : ''} (refunds 50%).`
                        )}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const soldHero = selectedHero;
                      const displayName =
                        soldHero.mutationTraits.chimeraFormId || lang === 'fa'
                          ? soldHero.nameFa
                          : getCharName(soldHero.templateKey, lang, soldHero.nameFa);
                      const fallbackNext = sortedRoster.find(
                        (h) => h.id !== soldHero.id
                      );
                      const payout = onSellHero(soldHero.id);
                      if (payout) {
                        setSellConfirmId(null);
                        if (fallbackNext) {
                          setSelectedHeroId(fallbackNext.id);
                        }
                        const gemPartFa =
                          payout.gems > 0
                            ? ` و +${payout.gems.toLocaleString('en-US')} الماس`
                            : '';
                        const gemPartEn =
                          payout.gems > 0
                            ? ` and +${payout.gems.toLocaleString('en-US')} Gems`
                            : '';
                        setAscendNotice(
                          tr(
                            lang,
                            `کارت «${displayName}» با نصف قیمت فروخته شد: +${payout.coins.toLocaleString('en-US')} سکه${gemPartFa} دریافت کردید.`,
                            `Sold "${displayName}" for half price: +${payout.coins.toLocaleString('en-US')} Coins${gemPartEn}.`
                          )
                        );
                        if (ascendTimerRef.current !== null) {
                          window.clearTimeout(ascendTimerRef.current);
                        }
                        ascendTimerRef.current = window.setTimeout(
                          () => setAscendNotice(null),
                          3500
                        );
                      }
                    }}
                    className="tactile-press px-3.5 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap"
                  >
                    {tr(lang, 'تایید فروش', 'Confirm Sell')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiClick();
                      setSellConfirmId(null);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0E131E] hover:bg-[#192235] border border-white/15 text-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <X size={12} aria-hidden="true" />
                    <span>{tr(lang, 'انصراف', 'Cancel')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Organized Inspector Sub-Section Tabs */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
              <div className="grid grid-cols-3 p-1 rounded-xl bg-[#0B0F18] border border-white/10 gap-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setInspectorTab('stats')}
                  className={`tactile-press min-h-[34px] sm:min-h-[40px] px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    inspectorTab === 'stats'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tr(lang, 'آمار نبرد', 'Stats')}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('evolve')}
                  className={`tactile-press min-h-[34px] sm:min-h-[40px] px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer flex items-center justify-center gap-1 transition-colors ${
                    inspectorTab === 'evolve'
                      ? 'bg-cyan-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers size={12} aria-hidden="true" />
                  <span>{tr(lang, 'تکامل رده', 'Evolution')}</span>
                  {nextRarity && (
                    <span
                      className={`text-[10px] font-mono-num px-1 rounded ${
                        inspectorTab === 'evolve'
                          ? 'bg-slate-950/20 text-slate-950'
                          : canAscend
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {1 + sameRarityDuplicates.length}/3
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('skill')}
                  className={`tactile-press min-h-[34px] sm:min-h-[40px] px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer flex items-center justify-center gap-1 transition-colors ${
                    inspectorTab === 'skill'
                      ? 'bg-violet-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles size={12} aria-hidden="true" />
                  <span>{tr(lang, 'اسکیل اختصاصی', 'Skill')}</span>
                </button>
              </div>
              <div className="text-[11px] font-mono-num text-slate-400 flex items-center gap-1.5">
                <span>{tr(lang, 'قدرت کل:', 'Total PWR:')}</span>
                <span className="font-extrabold text-amber-300">{curPower.toLocaleString('en-US')}</span>
              </div>
            </div>

            {inspectorTab === 'stats' && (
              <div className="animate-fade-slide-up space-y-2.5">
                <div className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-7 gap-2">
                  {(
                    [
                      {
                        key: 'hp',
                        label: tr(lang, 'جان', 'HP'),
                        potKey: 'hp' as PrimaryStrength,
                        cur: eff.hp,
                        next: nextLevelEff?.hp,
                        color: 'text-emerald-400',
                      },
                      {
                        key: 'atk',
                        label: tr(lang, 'حمله', 'ATK'),
                        potKey: 'atk' as PrimaryStrength,
                        cur: eff.atk,
                        next: nextLevelEff?.atk,
                        color: 'text-orange-400',
                      },
                      {
                        key: 'def',
                        label: tr(lang, 'دفاع', 'DEF'),
                        potKey: 'def' as PrimaryStrength,
                        cur: eff.def,
                        next: nextLevelEff?.def,
                        color: 'text-cyan-300',
                      },
                      {
                        key: 'mp',
                        label: tr(lang, 'مانا', 'MP'),
                        potKey: 'mp' as PrimaryStrength,
                        cur: eff.mp,
                        next: nextLevelEff?.mp,
                        color: 'text-sky-300',
                      },
                      {
                        key: 'spd',
                        label: tr(lang, 'زمان ضربه', 'Speed'),
                        potKey: 'spd' as PrimaryStrength,
                        cur: `${eff.attackIntervalSec}s`,
                        next: nextLevelEff ? `${nextLevelEff.attackIntervalSec}s` : undefined,
                        color: 'text-amber-300',
                      },
                      {
                        key: 'crit',
                        label: tr(lang, 'کریت', 'Crit'),
                        potKey: 'crit' as PrimaryStrength,
                        cur: `${eff.crit}%`,
                        next: nextLevelEff ? `${nextLevelEff.crit}%` : undefined,
                        color: 'text-rose-300',
                      },
                      {
                        key: 'pwr',
                        label: tr(lang, 'قدرت کل', 'Power'),
                        potKey: undefined,
                        cur: curPower,
                        next: nextLevelEff ? nextLevelPower : undefined,
                        color: 'text-white',
                      },
                    ] as Array<{
                      key: string;
                      label: string;
                      potKey?: PrimaryStrength;
                      cur: number | string;
                      next: number | string | undefined;
                      color: string;
                    }>
                  ).map((stat) => {
                    const hasDelta =
                      stat.next !== undefined && String(stat.next) !== String(stat.cur);
                    const isPotential = Boolean(
                      stat.potKey && hasHeroKeyStrength(selectedHero, stat.potKey)
                    );
                    return (
                      <div
                        key={stat.key}
                        className={`p-2.5 rounded-lg border ${
                          isPotential
                            ? 'bg-emerald-950/25 border-emerald-400/45 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                            : 'bg-[#0E121B] border-white/5'
                        }`}
                      >
                        <div className="text-[9.5px] text-slate-300 flex items-center justify-between gap-1 min-w-0">
                          <span className="truncate">{stat.label}</span>
                          {isPotential && (
                            <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[8.5px] font-extrabold leading-none shrink-0 inline-flex items-center gap-0.5">
                              <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                              <span>{tr(lang, 'شاخص', 'Key')}</span>
                            </span>
                          )}
                        </div>
                        {hasDelta ? (
                          <div
                            dir="ltr"
                            className={`flex flex-row items-center gap-1 text-xs sm:text-sm font-bold font-mono-num mt-0.5 tabular-nums ${stat.color}`}
                          >
                            <span>{stat.cur}</span>
                            <ArrowRight size={10} className="shrink-0 opacity-80" aria-hidden="true" />
                            <span>{stat.next}</span>
                          </div>
                        ) : (
                          <div
                            dir="ltr"
                            className={`text-sm sm:text-base font-bold font-mono-num mt-0.5 text-start ${stat.color}`}
                          >
                            {stat.cur}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isMaxLevel
                    ? tr(
                        lang,
                        `این قهرمان به حداکثر سطح (${MAX_HERO_UPGRADE_LEVEL}) رسیده و مهارت اختصاصی آن کاملاً فعال است.`,
                        `This hero has reached the max level (${MAX_HERO_UPGRADE_LEVEL}) with its unique skill fully unlocked.`
                      )
                    : tr(
                        lang,
                        `رشد پله‌ای ارتقای بعدی: +${nextPrimaryStepPct}% آمار شاخص و +${nextSecondaryStepPct}% سایر آمار (افزایش ۰.۲٪ شاخص و افزایش ۲۰٪ تا ۵۵٪ هزینه سکه در هر سطح بر اساس کمیابی). در سطح ۵ مهارت اختصاصی آزاد می‌شود.`,
                        `Next upgrade step: +${nextPrimaryStepPct}% Key stat & +${nextSecondaryStepPct}% other stats (+20% to +55% coin cost scaling by card rarity per level). Lv 5 unlocks the unique skill.`
                      )}
                </p>

                {/* Dual Hero Skill Slots Beneath Stats: Slot 1 (Fixed Innate) + Slot 2 (Bought Shop Skill) */}
                {(() => {
                  const skillOpen = isHeroSkillUnlocked(selectedHero);
                  const innateSkill = selectedHero.uniqueSkill;
                  const secondaryResolved = resolveHeroSecondarySkill(
                    selectedHero,
                    purchasedSkillIds
                  );
                  const compatibleOwned = SKILL_SHOP_CATALOG.filter(
                    (def) =>
                      getOwnedSkillCopyCount(def.id, purchasedSkillIds) > 0 &&
                      isSkillCompatibleWithHero(def, selectedHero)
                  );
                  return (
                    <div className="space-y-2">
                      {/* Slot 1: Permanent Innate Skill (Cannot be unequipped or moved) */}
                      <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-l from-[#141522] to-[#0B101C] border border-amber-400/30 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SkillEmblem
                            skillId={innateSkill.id}
                            element={innateSkill.element}
                            kind={innateSkill.kind}
                            rarity={selectedHero.rarity}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                              <span className="text-amber-300 font-bold">
                                {tr(lang, 'مهارت اصلی:', 'Main Skill:')}
                              </span>
                              <span className="font-extrabold text-white truncate">
                                {innateSkill.nameFa}
                              </span>
                              <span className="px-1.5 py-px rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[9.5px] font-bold inline-flex items-center gap-0.5">
                                <Lock size={9} aria-hidden="true" />
                                <span>{tr(lang, 'اختصاصی · غیرقابل جابه‌جایی', 'Locked to Hero')}</span>
                              </span>
                              <span
                                className={`px-1.5 py-px rounded text-[9.5px] font-extrabold font-mono-num inline-flex items-center gap-0.5 ${
                                  skillOpen
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                                    : 'bg-white/5 text-slate-400 border border-white/10'
                                }`}
                              >
                                {skillOpen
                                  ? tr(lang, 'فعال (Lv 5+)', 'Active (Lv 5+)')
                                  : tr(
                                      lang,
                                      `قفل تا سطح ${MIN_SKILL_UNLOCK_LEVEL}`,
                                      `Locked < Lv ${MIN_SKILL_UNLOCK_LEVEL}`
                                    )}
                              </span>
                            </div>
                            <div
                              dir="ltr"
                              className="text-[10.5px] font-mono-num text-sky-300 mt-0.5 flex items-center gap-2 flex-wrap"
                            >
                              <span>×{innateSkill.powerMultiplier}</span>
                              <span className="text-slate-600">·</span>
                              <span>{innateSkill.manaCost} MP</span>
                              <span className="text-slate-600">·</span>
                              <span>CD {innateSkill.cooldownSec}s</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Slot 2: Bought Skill Slot (1 copy per hero, movable across compatible heroes) */}
                      <div className="p-3 rounded-xl bg-gradient-to-l from-[#101727] to-[#0B101C] border border-cyan-400/35 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {secondaryResolved ? (
                              <SkillEmblem
                                skillId={secondaryResolved.def.id}
                                element={secondaryResolved.skill.element}
                                kind={secondaryResolved.skill.kind}
                                rarity={secondaryResolved.def.rarity}
                                size="md"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-[#090D16] border border-dashed border-cyan-400/40 flex items-center justify-center text-cyan-300/70 shrink-0">
                                <Sparkles size={15} aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                                <span className="text-cyan-300 font-bold">
                                  {tr(lang, 'جایگاه مهارت دوم:', 'Skill Slot 2:')}
                                </span>
                                {secondaryResolved ? (
                                  <span className="font-extrabold text-white truncate">
                                    {lang === 'en'
                                      ? secondaryResolved.def.enName
                                      : secondaryResolved.skill.nameFa}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 font-semibold">
                                    {tr(lang, 'خالی — اسکیل خریداری‌شده بگذارید', 'Empty — Equip bought skill')}
                                  </span>
                                )}
                              </div>
                              {secondaryResolved && (
                                <div
                                  dir="ltr"
                                  className="text-[10.5px] font-mono-num text-sky-300 mt-0.5 flex items-center gap-2 flex-wrap"
                                >
                                  <span>×{secondaryResolved.skill.powerMultiplier}</span>
                                  <span className="text-slate-600">·</span>
                                  <span>{secondaryResolved.skill.manaCost} MP</span>
                                  <span className="text-slate-600">·</span>
                                  <span>CD {secondaryResolved.skill.cooldownSec}s</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            {secondaryResolved && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFx.playUiClick();
                                  onEquipSkill?.(selectedHero.id, null);
                                }}
                                className="tactile-press px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                {tr(lang, 'برداشتن', 'Unequip')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                soundFx.playUiClick();
                                setSkillSlotPickerOpen((v) => !v);
                              }}
                              className={`tactile-press px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer whitespace-nowrap transition-colors ${
                                skillSlotPickerOpen
                                  ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                                  : 'bg-[#152036] hover:bg-[#1D2B48] border-cyan-400/45 text-cyan-200'
                              }`}
                            >
                              {skillSlotPickerOpen
                                ? tr(lang, 'بستن جایگاه', 'Close Slot')
                                : tr(
                                    lang,
                                    `انتخاب / جابه‌جایی (${compatibleOwned.length})`,
                                    `Set / Move (${compatibleOwned.length})`
                                  )}
                            </button>
                            {onGoSkillShop && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFx.playUiClick();
                                  onGoSkillShop();
                                }}
                                className="tactile-press px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                {tr(lang, 'فروشگاه اسکیل', 'Skill Shop')}
                              </button>
                            )}
                          </div>
                        </div>

                        {skillSlotPickerOpen && (
                          <div className="pt-2 border-t border-white/10 space-y-2">
                            <div className="text-[11px] text-slate-300 font-semibold">
                              {tr(
                                lang,
                                'مهارت خریداری‌شده را برای جایگاه دوم انتخاب کنید (هر عدد هم‌زمان روی ۱ قهرمان است):',
                                'Choose a bought skill for Slot 2 (each copy serves 1 hero at a time):'
                              )}
                            </div>
                            {compatibleOwned.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {compatibleOwned.map((def) => {
                                  const isEquippedHere = selectedHero.equippedSkillId === def.id;
                                  const ownedCopies = getOwnedSkillCopyCount(def.id, purchasedSkillIds);
                                  const holders = getSkillEquippedHeroes(def.id, roster);
                                  const otherHolders = holders.filter((h) => h.id !== selectedHero.id);
                                  const freeCopies = getAvailableSkillCopyCount(
                                    def.id,
                                    purchasedSkillIds,
                                    roster
                                  );
                                  const rMeta = RARITY_META[def.rarity];

                                  if (isEquippedHere) {
                                    return (
                                      <button
                                        key={def.id}
                                        type="button"
                                        onClick={() => {
                                          soundFx.playUiClick();
                                          onEquipSkill?.(selectedHero.id, null);
                                        }}
                                        className="p-2 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer transition-colors bg-emerald-500/18 border-emerald-400 text-emerald-200"
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <SkillEmblem
                                            skillId={def.id}
                                            element={def.element}
                                            kind={def.skill.kind}
                                            rarity={def.rarity}
                                            size="sm"
                                          />
                                          <div className="min-w-0">
                                            <div className="text-[11px] font-extrabold truncate">
                                              {lang === 'en' ? def.enName : def.skill.nameFa}
                                            </div>
                                            <div className="text-[9.5px] font-mono-num text-emerald-300">
                                              {tr(lang, 'نصب‌شده · کلیک برای برداشتن', 'Equipped · Click to remove')}
                                            </div>
                                          </div>
                                        </div>
                                        <CheckCircle2 size={14} className="text-emerald-300 shrink-0" aria-hidden="true" />
                                      </button>
                                    );
                                  }

                                  if (freeCopies > 0) {
                                    return (
                                      <button
                                        key={def.id}
                                        type="button"
                                        onClick={() => {
                                          soundFx.playUiClick();
                                          onEquipSkill?.(selectedHero.id, def.id);
                                        }}
                                        className="p-2 rounded-lg border text-start flex items-center justify-between gap-2 cursor-pointer transition-colors bg-[#090D16] border-white/10 text-slate-200 hover:border-cyan-400/50"
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <SkillEmblem
                                            skillId={def.id}
                                            element={def.element}
                                            kind={def.skill.kind}
                                            rarity={def.rarity}
                                            size="sm"
                                          />
                                          <div className="min-w-0">
                                            <div className="text-[11px] font-extrabold truncate">
                                              {lang === 'en' ? def.enName : def.skill.nameFa}
                                            </div>
                                            <div className="text-[9.5px] font-mono-num flex items-center gap-1 flex-wrap">
                                              <span className={rMeta.colorText}>
                                                {getRarityName(def.rarity, lang, rMeta.nameFa)}
                                              </span>
                                              <span className="text-slate-500">·</span>
                                              <span className="text-amber-300">×{def.skill.powerMultiplier}</span>
                                              <span className="text-slate-500">·</span>
                                              <span className="text-emerald-300">
                                                {tr(lang, `${freeCopies}/${ownedCopies} آزاد`, `${freeCopies}/${ownedCopies} free`)}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                        <span className="text-[10px] font-extrabold text-cyan-300 shrink-0">
                                          {tr(lang, 'نصب', 'Equip')}
                                        </span>
                                      </button>
                                    );
                                  }

                                  // All copies held by other compatible heroes -> allow transfer
                                  return (
                                    <div
                                      key={def.id}
                                      className="p-2 rounded-lg border bg-[#090D16] border-amber-400/30 flex items-center justify-between gap-2"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <SkillEmblem
                                          skillId={def.id}
                                          element={def.element}
                                          kind={def.skill.kind}
                                          rarity={def.rarity}
                                          size="sm"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-[11px] font-extrabold text-white truncate">
                                            {lang === 'en' ? def.enName : def.skill.nameFa}
                                          </div>
                                          <div className="text-[9.5px] text-amber-300 truncate">
                                            {tr(
                                              lang,
                                              `روی ${otherHolders.map((h) => h.nameFa).join('، ')}`,
                                              `On ${otherHolders.map((h) => h.nameFa).join(', ')}`
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                                        {otherHolders.map((holder) => (
                                          <button
                                            key={holder.id}
                                            type="button"
                                            onClick={() => {
                                              soundFx.playUiClick();
                                              onEquipSkill?.(selectedHero.id, def.id, holder.id);
                                            }}
                                            className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 text-[10px] font-extrabold cursor-pointer"
                                          >
                                            {otherHolders.length === 1
                                              ? tr(lang, 'جابه‌جایی', 'Move')
                                              : tr(lang, `از ${holder.nameFa}`, `From ${holder.nameFa}`)}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400">
                                {tr(
                                  lang,
                                  'هنوز اسکیل سازگار خریداری‌شده‌ای برای این قهرمان ندارید. از بخش «اسکیل ها» مهارت مناسبش را بخرید.',
                                  'No compatible bought skills for this hero yet. Visit Skills to unlock one!'
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {inspectorTab === 'evolve' && (
              <div className="animate-fade-slide-up p-3.5 rounded-xl bg-gradient-to-l from-[#101826] to-[#151324] border border-cyan-400/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-cyan-300">
                    <Layers size={16} aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        'ترکیب ۳ کارت و تکامل رده',
                        '3-Card Duplicate Evolution'
                      )}
                    </span>
                  </div>
                  <span className="text-xs font-mono-num font-bold text-slate-300">
                    {nextRarity
                      ? tr(
                          lang,
                          `موجودی هم‌رده: ${1 + sameRarityDuplicates.length} از 3`,
                          `Copies: ${1 + sameRarityDuplicates.length} / 3`
                        )
                      : tr(lang, 'حداکثر رده (اسطوره‌ای)', 'Max Tier Reached')}
                  </span>
                </div>

                {nextRarity ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-300 space-y-1.5">
                      <div>
                        {tr(lang, 'تکامل به:', 'Evolve to:')}{' '}
                        <span className={`font-bold ${RARITY_META[selectedHero.rarity].colorText}`}>
                          {getRarityName(selectedHero.rarity, lang, RARITY_META[selectedHero.rarity].nameFa)}
                        </span>
                        {' ← '}
                        <span className={`font-extrabold ${RARITY_META[nextRarity].colorText}`}>
                          {getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}
                        </span>
                      </div>
                      {ascendPreview ? (
                        <div
                          dir="ltr"
                          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold font-mono-num tabular-nums"
                        >
                          {(
                            [
                              {
                                label: 'HP',
                                potKey: 'hp' as PrimaryStrength,
                                cur: selectedHero.baseStats.hp,
                                next: ascendPreview.baseStats.hp,
                                color: 'text-emerald-300',
                              },
                              {
                                label: 'ATK',
                                potKey: 'atk' as PrimaryStrength,
                                cur: selectedHero.baseStats.atk,
                                next: ascendPreview.baseStats.atk,
                                color: 'text-orange-300',
                              },
                              {
                                label: 'DEF',
                                potKey: 'def' as PrimaryStrength,
                                cur: selectedHero.baseStats.def,
                                next: ascendPreview.baseStats.def,
                                color: 'text-cyan-300',
                              },
                              {
                                label: 'MP',
                                potKey: 'mp' as PrimaryStrength,
                                cur: selectedHero.baseStats.mp,
                                next: ascendPreview.baseStats.mp,
                                color: 'text-sky-300',
                              },
                              {
                                label: 'SPD',
                                potKey: 'spd' as PrimaryStrength,
                                cur: `${selectedHero.attackIntervalSec}s`,
                                next: `${ascendPreview.attackIntervalSec}s`,
                                color: 'text-indigo-200',
                              },
                              {
                                label: 'CRIT',
                                potKey: 'crit' as PrimaryStrength,
                                cur: `${selectedHero.baseStats.crit}%`,
                                next: `${ascendPreview.baseStats.crit}%`,
                                color: 'text-rose-300',
                              },
                              {
                                label: tr(lang, 'قدرت', 'PWR'),
                                potKey: undefined,
                                cur: computeHeroPower(selectedHero),
                                next: computeHeroPower(ascendPreview),
                                color: 'text-amber-300',
                              },
                            ] as Array<{
                              label: string;
                              potKey?: PrimaryStrength;
                              cur: number | string;
                              next: number | string;
                              color: string;
                            }>
                          ).map((item) => {
                            const isPotential = Boolean(
                              item.potKey && hasHeroKeyStrength(ascendPreview, item.potKey)
                            );
                            return (
                              <span
                                key={item.label}
                                className={`inline-flex flex-row items-center gap-1 ${item.color} ${
                                  isPotential
                                    ? 'px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-400/35'
                                    : ''
                                }`}
                              >
                                <span className="text-slate-300 font-semibold">{item.label}</span>
                                {isPotential && (
                                  <span className="px-1 py-px rounded bg-emerald-500/20 text-emerald-300 text-[8.5px] font-sans font-extrabold leading-none inline-flex items-center gap-0.5">
                                    <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                                    <span>{tr(lang, 'شاخص', 'Key')}</span>
                                  </span>
                                )}
                                <span>{item.cur}</span>
                                <ArrowRight size={10} className="shrink-0 opacity-85" aria-hidden="true" />
                                <span>{item.next}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400">
                          {tr(
                            lang,
                            `با داشتن 2 کارت تکراری دیگر (${2 - sameRarityDuplicates.length} کارت باقی‌مانده)، هر 3 کارت ترکیب شده و قوی‌تر می‌شوند.`,
                            `Collect ${2 - sameRarityDuplicates.length} more duplicate card(s) from Chests or Summoning to merge 3 copies.`
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num pt-0.5">
                        <span className="text-slate-400 font-sans">
                          {tr(lang, 'هزینه تکامل:', 'Cost:')}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            coins >= ascendCost.coins ? 'text-amber-300' : 'text-rose-300'
                          }`}
                        >
                          <Coins size={11} aria-hidden="true" />
                          <span>{ascendCost.coins.toLocaleString('en-US')}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            gems >= ascendCost.gems ? 'text-sky-300' : 'text-rose-300'
                          }`}
                        >
                          <Gem size={11} aria-hidden="true" />
                          <span>{ascendCost.gems.toLocaleString('en-US')}</span>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAscend}
                      onClick={() => {
                        if (!canAscend || !nextRarity) return;
                        const sacrifices = sameRarityDuplicates.slice(0, 2);
                        onAscendHeroes(
                          selectedHero.id,
                          sacrifices.map((s) => s.id)
                        );
                        const selectedDisplayName =
                          selectedHero.mutationTraits.chimeraFormId || lang === 'fa'
                            ? selectedHero.nameFa
                            : getCharName(
                                selectedHero.templateKey,
                                lang,
                                selectedHero.nameFa
                              );
                        setAscendNotice(
                          tr(
                            lang,
                            `۳ کارت «${selectedDisplayName}» ترکیب شدند و به رده «${RARITY_META[nextRarity].nameFa}» تکامل یافتند!`,
                            `Merged 3 copies of "${selectedDisplayName}" into ${getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}!`
                          )
                        );
                        if (ascendTimerRef.current !== null) {
                          window.clearTimeout(ascendTimerRef.current);
                        }
                        ascendTimerRef.current = window.setTimeout(
                          () => setAscendNotice(null),
                          3500
                        );
                      }}
                      className="tactile-press px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 shadow"
                    >
                      <Sparkles size={14} aria-hidden="true" />
                      <span>
                        {!hasEnoughDuplicates
                          ? tr(
                              lang,
                              `نیاز به ${2 - sameRarityDuplicates.length} کارت تکراری دیگر`,
                              `Need ${2 - sameRarityDuplicates.length} More Duplicate(s)`
                            )
                          : coins < ascendCost.coins
                          ? tr(
                              lang,
                              `نیازمند ${ascendCost.coins.toLocaleString('en-US')} سکه`,
                              `Need ${ascendCost.coins.toLocaleString('en-US')} Coins`
                            )
                          : gems < ascendCost.gems
                          ? tr(
                              lang,
                              `نیازمند ${ascendCost.gems.toLocaleString('en-US')} الماس`,
                              `Need ${ascendCost.gems.toLocaleString('en-US')} Gems`
                            )
                          : tr(
                              lang,
                              `تکامل ۳ کارت ← ${RARITY_META[nextRarity].nameFa}`,
                              `Merge 3x → ${getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}`
                            )}
                      </span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-rose-300 font-semibold">
                    {tr(
                      lang,
                      'این قهرمان به بالاترین رده (اسطوره‌ای) رسیده است.',
                      'This hero has already reached the highest Mythic tier!'
                    )}
                  </p>
                )}
              </div>
            )}

            {inspectorTab === 'skill' && (() => {
              const skillOpen = isHeroSkillUnlocked(selectedHero);
              const innateSkill = selectedHero.uniqueSkill;
              const secondaryResolved = resolveHeroSecondarySkill(
                selectedHero,
                purchasedSkillIds
              );
              const compatibleOwnedShopSkills = SKILL_SHOP_CATALOG.filter(
                (def) =>
                  getOwnedSkillCopyCount(def.id, purchasedSkillIds) > 0 &&
                  isSkillCompatibleWithHero(def, selectedHero)
              );

              return (
                <div className="animate-fade-slide-up space-y-2.5">
                  {/* Slot 1: Default Hero-Exclusive Skill */}
                  <div
                    className={`p-3.5 rounded-xl bg-[#0E121B] border space-y-2 ${
                      skillOpen ? 'border-amber-400/35' : 'border-white/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-2.5 font-bold text-white flex-wrap">
                        <SkillEmblem
                          skillId={innateSkill.id}
                          element={innateSkill.element}
                          kind={innateSkill.kind}
                          rarity={selectedHero.rarity}
                          size="lg"
                        />
                        <ElementIcon element={innateSkill.element} size={15} />
                        <span>
                          {tr(lang, 'مهارت اصلی:', 'Main Skill:')}{' '}
                          {innateSkill.nameFa}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-400/35 text-[10px] font-bold inline-flex items-center gap-1">
                          <Lock size={10} aria-hidden="true" />
                          <span>{tr(lang, 'اختصاصی · غیرقابل برداشت و جابه‌جایی', 'Hero Exclusive · Locked')}</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold font-mono-num flex items-center gap-1 ${
                            skillOpen
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                          }`}
                        >
                          {!skillOpen && <Lock size={10} aria-hidden="true" />}
                          <span>
                            {skillOpen
                              ? tr(lang, 'فعال (سطح ۵+)', 'Active (Lv 5+)')
                              : tr(
                                  lang,
                                  `قفل · باز شدن در سطح ${MIN_SKILL_UNLOCK_LEVEL} (${selectedLevel}/${MIN_SKILL_UNLOCK_LEVEL})`,
                                  `Locked · Unlocks at Lv ${MIN_SKILL_UNLOCK_LEVEL} (${selectedLevel}/${MIN_SKILL_UNLOCK_LEVEL})`
                                )}
                          </span>
                        </span>
                      </div>
                      <span className="text-[11px] font-mono-num text-sky-300">
                        {innateSkill.manaCost} MP ·{' '}
                        {tr(lang, 'کول‌داون', 'CD')} {innateSkill.cooldownSec}s · ×
                        {innateSkill.powerMultiplier}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {innateSkill.descriptionFa}
                    </p>
                  </div>

                  {/* Slot 2: Secondary Bought Skill */}
                  <div
                    className={`p-3.5 rounded-xl bg-[#0E131E] border space-y-2 ${
                      secondaryResolved ? 'border-cyan-400/45' : 'border-dashed border-cyan-400/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-2.5 font-bold text-white flex-wrap">
                        {secondaryResolved ? (
                          <>
                            <SkillEmblem
                              skillId={secondaryResolved.def.id}
                              element={secondaryResolved.skill.element}
                              kind={secondaryResolved.skill.kind}
                              rarity={secondaryResolved.def.rarity}
                              size="lg"
                            />
                            <ElementIcon element={secondaryResolved.skill.element} size={15} />
                            <span>
                              {tr(lang, 'مهارت دوم (فروشگاهی):', 'Skill 2 (Shop):')}{' '}
                              {lang === 'en'
                                ? secondaryResolved.def.enName
                                : secondaryResolved.skill.nameFa}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                soundFx.playUiClick();
                                onEquipSkill?.(selectedHero.id, null);
                              }}
                              className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-[10px] font-extrabold cursor-pointer"
                            >
                              {tr(lang, 'برداشتن از جایگاه دوم', 'Unequip Slot 2')}
                            </button>
                          </>
                        ) : (
                          <span className="text-cyan-200">
                            {tr(
                              lang,
                              'جایگاه مهارت دوم: خالی (یکی از اسکیل‌های خریداری‌شده را قرار دهید)',
                              'Skill Slot 2: Empty (Choose a compatible bought skill below)'
                            )}
                          </span>
                        )}
                      </div>
                      {secondaryResolved && (
                        <span className="text-[11px] font-mono-num text-sky-300">
                          {secondaryResolved.skill.manaCost} MP ·{' '}
                          {tr(lang, 'کول‌داون', 'CD')} {secondaryResolved.skill.cooldownSec}s · ×
                          {secondaryResolved.skill.powerMultiplier}
                        </span>
                      )}
                    </div>
                    {secondaryResolved && (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {lang === 'en'
                          ? secondaryResolved.def.enDesc
                          : secondaryResolved.skill.descriptionFa}
                      </p>
                    )}
                  </div>

                  {/* Slot 2 Inventory / Transfer Picker */}
                  <div className="p-3 rounded-xl bg-[#0C1018] border border-white/10 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-cyan-200">
                        {tr(
                          lang,
                          `گذاشتن یا جابه‌جایی در جایگاه مهارت دوم (${compatibleOwnedShopSkills.length} اسکیل سازگار)`,
                          `Equip / Move into Skill Slot 2 (${compatibleOwnedShopSkills.length} compatible)`
                        )}
                      </span>
                      {onGoSkillShop && (
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playUiClick();
                            onGoSkillShop();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold cursor-pointer"
                        >
                          {tr(lang, 'فروشگاه اسکیل (خرید)', 'Visit Skill Shop')}
                        </button>
                      )}
                    </div>

                    {compatibleOwnedShopSkills.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        {tr(
                          lang,
                          'هیچ اسکیل سازگار خریداری‌شده‌ای ندارید. هر عدد خریداری‌شده فقط روی ۱ قهرمان استفاده می‌شود و قابل خرید دوباره برای قهرمانان دیگر است.',
                          'No compatible bought skills yet. Each copy equips 1 hero at a time and can be bought multiple times.'
                        )}
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {compatibleOwnedShopSkills.map((def) => {
                          const isEquippedHere = selectedHero.equippedSkillId === def.id;
                          const ownedCopies = getOwnedSkillCopyCount(def.id, purchasedSkillIds);
                          const holders = getSkillEquippedHeroes(def.id, roster);
                          const otherHolders = holders.filter((h) => h.id !== selectedHero.id);
                          const freeCopies = getAvailableSkillCopyCount(
                            def.id,
                            purchasedSkillIds,
                            roster
                          );
                          const rMeta = RARITY_META[def.rarity];

                          if (isEquippedHere) {
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => {
                                  soundFx.playUiClick();
                                  onEquipSkill?.(selectedHero.id, null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors bg-emerald-500/20 border-emerald-400 text-emerald-200"
                              >
                                <SkillEmblem
                                  skillId={def.id}
                                  element={def.element}
                                  kind={def.skill.kind}
                                  rarity={def.rarity}
                                  size="xs"
                                />
                                <span>{lang === 'en' ? def.enName : def.skill.nameFa}</span>
                                <span className="text-[9.5px] text-emerald-300">
                                  ({tr(lang, 'در جایگاه ۲ ✓', 'In Slot 2 ✓')})
                                </span>
                              </button>
                            );
                          }

                          if (freeCopies > 0) {
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => {
                                  soundFx.playUiClick();
                                  onEquipSkill?.(selectedHero.id, def.id);
                                }}
                                className="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors bg-[#121826] border-white/10 text-slate-200 hover:border-cyan-400/50"
                              >
                                <SkillEmblem
                                  skillId={def.id}
                                  element={def.element}
                                  kind={def.skill.kind}
                                  rarity={def.rarity}
                                  size="xs"
                                />
                                <span>{lang === 'en' ? def.enName : def.skill.nameFa}</span>
                                <span className={`text-[9.5px] font-mono-num ${rMeta.colorText}`}>
                                  ({freeCopies}/{ownedCopies} {tr(lang, 'آزاد', 'free')})
                                </span>
                              </button>
                            );
                          }

                          return otherHolders.map((holder) => (
                            <button
                              key={`${def.id}-${holder.id}`}
                              type="button"
                              onClick={() => {
                                soundFx.playUiClick();
                                onEquipSkill?.(selectedHero.id, def.id, holder.id);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors bg-[#121826] border-amber-400/35 text-amber-200 hover:border-cyan-400"
                            >
                              <SkillEmblem
                                skillId={def.id}
                                element={def.element}
                                kind={def.skill.kind}
                                rarity={def.rarity}
                                size="xs"
                              />
                              <span>{lang === 'en' ? def.enName : def.skill.nameFa}</span>
                              <span className="text-[9.5px] text-cyan-300">
                                ({tr(lang, `جابه‌جایی از ${holder.nameFa}`, `Move from ${holder.nameFa}`)})
                              </span>
                            </button>
                          ));
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      ) : (
        /* === ALL 24 CHARACTERS ENCYCLOPEDIA (DEFAULT: COMMON -> MYTHIC, WEAK -> STRONG) === */
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedEncyclopedia.map((tpl) => {
            const isOwned = ownedTemplateKeys.has(tpl.key);
            return (
            <div
              key={tpl.key}
              className={`p-3.5 rounded-xl bg-[#131823] border ${RARITY_META[tpl.rarity].borderClass} flex flex-col justify-between gap-2.5 h-full`}
            >
              <div className="flex items-center gap-3">
                <div className="relative w-20 h-20 rounded-xl bg-[#090D16] border border-white/10 p-1.5 overflow-hidden flex items-end justify-center shrink-0">
                  <FullBodySprite
                    src={tpl.fullBodyUrl}
                    spriteCrop={tpl.spriteCrop}
                    templateKey={tpl.key}
                    nameFa={getCharName(tpl, lang)}
                    element={tpl.element}
                    facing="right"
                    zoomable={true}
                    zoomOnClick={true}
                    zoomRarity={tpl.rarity}
                    zoomSubtitleFa={tpl.titleFa}
                    zoomStats={{
                      hp: tpl.baseStats.hp,
                      atk: tpl.baseStats.atk,
                      def: tpl.baseStats.def,
                      mp: tpl.baseStats.mp,
                      attackIntervalSec: tpl.attackIntervalSec,
                      power: computeTemplatePower(tpl),
                      crit: tpl.baseStats.crit,
                      level: MIN_HERO_START_LEVEL,
                      primaryStrength: tpl.primaryStrength,
                      secondaryStrength: tpl.secondaryStrength,
                      tertiaryStrength: tpl.tertiaryStrength,
                      quaternaryStrength: tpl.quaternaryStrength,
                      quinaryStrength: tpl.quinaryStrength,
                      senaryStrength: tpl.senaryStrength,
                    }}
                    zoomSkill={{
                      id: tpl.uniqueSkill.id,
                      nameFa: tpl.uniqueSkill.nameFa,
                      descriptionFa: tpl.uniqueSkill.descriptionFa,
                      manaCost: tpl.uniqueSkill.manaCost,
                      powerMultiplier: tpl.uniqueSkill.powerMultiplier,
                      element: tpl.uniqueSkill.element,
                      kind: tpl.uniqueSkill.kind,
                      rarity: tpl.rarity,
                    }}
                    className="w-16 h-16"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs sm:text-sm text-white truncate">
                      {getCharName(tpl, lang)}
                    </span>
                    <span className={`text-[10px] font-bold shrink-0 ${RARITY_META[tpl.rarity].colorText}`}>
                      {getRarityName(tpl.rarity, lang, RARITY_META[tpl.rarity].nameFa)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap">
                    <ElementIcon element={tpl.element} size={11} />
                    <span>{getElementName(tpl.element, lang, ELEMENT_META[tpl.element].nameFa)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-amber-300">
                      {tr(lang, 'قدرت', 'PWR')} {computeTemplatePower(tpl)}
                    </span>
                    <span aria-hidden="true">·</span>
                    {(() => {
                      const tplKeys = getHeroKeyStrengths(tpl);
                      const formatTplKeyVal = (k: PrimaryStrength) =>
                        k === 'hp'
                          ? `HP ${tpl.baseStats.hp}`
                          : k === 'atk'
                          ? `ATK ${tpl.baseStats.atk}`
                          : k === 'def'
                          ? `DEF ${tpl.baseStats.def}`
                          : k === 'mp'
                          ? `MP ${tpl.baseStats.mp}`
                          : k === 'crit'
                          ? `CRIT ${tpl.baseStats.crit}%`
                          : `SPD ${tpl.attackIntervalSec}s`;
                      return (
                        <span className="font-mono-num text-emerald-300 inline-flex items-center gap-1 flex-wrap">
                          <span>{tplKeys.map(formatTplKeyVal).join(' · ')}</span>
                          <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[8.5px] font-sans font-extrabold leading-none inline-flex items-center gap-0.5">
                            <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                            <span>{formatKeyCountBadge(tplKeys.length, lang)}</span>
                          </span>
                        </span>
                      );
                    })()}
                  </div>
                  <div className="text-[10px] text-cyan-300 font-mono-num flex items-center gap-1.5 flex-wrap">
                    <span>
                      {tr(lang, 'دراپ:', 'Drop:')} {tpl.geneDropChance}%
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {tr(lang, 'نشان:', 'Shards:')} {genes[tpl.key] || 0}/{tpl.geneFusionCost}
                    </span>
                    <span
                      className={`font-sans ${
                        isOwned ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      · {isOwned ? tr(lang, 'در کلکسیون', 'Owned') : tr(lang, 'دریافت‌نشده', 'Unowned')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 text-xs text-slate-300 space-y-1.5">
                <div className="font-semibold text-white text-[11px] flex items-center gap-1.5">
                  <SkillEmblem
                    skillId={tpl.uniqueSkill.id}
                    element={tpl.uniqueSkill.element}
                    kind={tpl.uniqueSkill.kind}
                    rarity={tpl.rarity}
                    size="xs"
                  />
                  <span className="truncate">
                    {tr(lang, 'اسکیل:', 'Skill:')} {tpl.uniqueSkill.nameFa}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-2">
                  {tpl.uniqueSkill.descriptionFa}
                </p>
                {onOpenHeroGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiClick();
                      onOpenHeroGuide(tpl.key);
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#090D16] hover:bg-[#172136] border border-cyan-400/30 text-cyan-300 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <BookOpen size={11} aria-hidden="true" />
                    <span>{tr(lang, 'مشاهده آمار روی همه کمیابی‌ها', 'View Stats Across Rarities')}</span>
                  </button>
                )}
              </div>
            </div>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
}
