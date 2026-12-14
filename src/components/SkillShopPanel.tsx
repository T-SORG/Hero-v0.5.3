import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gem,
  Lock,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  AUTO_SKILL_UNLOCK_COST,
  CHARACTERS_24,
  CHARACTER_MAP,
  ELEMENT_META,
  RARITY_META,
  RARITY_ORDER,
  STATUS_META,
} from '../data/characters24';
import {
  SKILL_SHOP_CATALOG,
  getAvailableSkillCopyCount,
  getCompatibleTemplatesForSkill,
  getOwnedSkillCopyCount,
  getSkillEquippedHeroes,
  isSkillCompatibleWithHero,
} from '../data/skillsCatalog';
import {
  ElementType,
  GameLanguage,
  HeroUnit,
  RarityType,
  ShopSkillDef,
} from '../types/game';
import {
  getCharName,
  getElementName,
  getRarityName,
  getStatusLabel,
  tr,
} from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SkillEmblem } from './SkillEmblem';

interface SkillShopPanelProps {
  coins: number;
  gems: number;
  roster: HeroUnit[];
  purchasedSkillIds: string[];
  autoSkillUnlocked?: boolean;
  lang: GameLanguage;
  onBuySkill: (skillDef: ShopSkillDef) => boolean;
  onEquipSkill: (
    heroId: string,
    skillId: string | null,
    transferFromHeroId?: string
  ) => void;
  onUnlockAutoSkill?: () => boolean;
}

const TARGET_LABEL: Record<string, { fa: string; en: string }> = {
  single_enemy: { fa: 'تک دشمن', en: '1 Enemy' },
  all_enemies: { fa: 'کل دشمنان', en: 'All Enemies' },
  single_ally: { fa: '۱ هم‌تیمی', en: '1 Ally' },
  all_allies: { fa: 'کل هم‌تیمی‌ها', en: 'All Allies' },
  self: { fa: 'خود قهرمان', en: 'Self' },
};

export function SkillShopPanel({
  coins,
  gems,
  roster,
  purchasedSkillIds,
  autoSkillUnlocked = false,
  lang,
  onBuySkill,
  onEquipSkill,
  onUnlockAutoSkill,
}: SkillShopPanelProps) {
  const [rarityFilter, setRarityFilter] = useState<'all' | RarityType>('all');
  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [heroFilterKey, setHeroFilterKey] = useState<string>('all');
  const [equipModalSkill, setEquipModalSkill] = useState<ShopSkillDef | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const ownedSet = useMemo(() => new Set(purchasedSkillIds), [purchasedSkillIds]);
  const ownedTemplateKeys = useMemo(
    () => new Set(roster.map((h) => h.templateKey)),
    [roster]
  );

  const uniqueOwnedTemplates = useMemo(() => {
    const seen = new Set<string>();
    const list: { key: string; name: string }[] = [];
    for (const tpl of CHARACTERS_24) {
      if (ownedTemplateKeys.has(tpl.key) && !seen.has(tpl.key)) {
        seen.add(tpl.key);
        list.push({ key: tpl.key, name: getCharName(tpl, lang) });
      }
    }
    return list;
  }, [ownedTemplateKeys, lang]);

  const filteredSkills = useMemo(() => {
    return SKILL_SHOP_CATALOG.filter((s) => {
      if (rarityFilter !== 'all' && s.rarity !== rarityFilter) return false;
      if (elementFilter !== 'all' && s.element !== elementFilter) return false;
      if (onlyOwned && !ownedSet.has(s.id)) return false;
      if (heroFilterKey !== 'all') {
        const tpl = CHARACTER_MAP[heroFilterKey];
        if (tpl && !isSkillCompatibleWithHero(s, tpl)) return false;
      }
      return true;
    });
  }, [rarityFilter, elementFilter, onlyOwned, heroFilterKey, ownedSet]);

  const handlePurchaseCopy = (skillDef: ShopSkillDef, openModal = true) => {
    const ok = onBuySkill(skillDef);
    if (!ok) return;
    soundFx.playHeroLevelUp();
    const prevCount = getOwnedSkillCopyCount(skillDef.id, purchasedSkillIds);
    setNotice(
      tr(
        lang,
        prevCount > 0
          ? `یک عدد جدید از «${skillDef.skill.nameFa}» خریداری شد (مجموع ${prevCount + 1} عدد)!`
          : `اسکیل «${skillDef.skill.nameFa}» خریداری شد! می‌توانید روی جایگاه مهارت دوم یک قهرمان سازگار بگذارید.`,
        prevCount > 0
          ? `Bought another copy of "${skillDef.enName}" (${prevCount + 1} total)!`
          : `Purchased "${skillDef.enName}"! Equip it in a compatible hero's 2nd skill slot.`
      )
    );
    if (openModal) {
      setEquipModalSkill(skillDef);
    }
  };

  return (
    <div className="space-y-3">
      {/* Header & Filter Bar */}
      <div className="rounded-2xl bg-[#131823]/95 border border-cyan-400/25 p-3 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles size={16} className="text-cyan-300 shrink-0" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                {tr(lang, `اسکیل ها (${SKILL_SHOP_CATALOG.length} اسکیل)`, `Skills (${SKILL_SHOP_CATALOG.length} Skills)`)}
              </h2>
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-mono-num font-bold text-cyan-200">
                {ownedSet.size}/{SKILL_SHOP_CATALOG.length}
                {purchasedSkillIds.length > ownedSet.size
                  ? ` (${purchasedSkillIds.length})`
                  : ''}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {tr(
                lang,
                'هر اسکیل خریداری‌شده در «جایگاه مهارت دوم» یک قهرمان سازگار قرار می‌گیرد و برای استفاده هم‌زمان روی چند قهرمان باید چند عدد بخرید (یا از قهرمان دیگر جابه‌جا کنید).',
                'Each bought copy fits one compatible hero’s 2nd Skill Slot at a time. Buy extra copies to equip multiple heroes at once, or move a copy anytime.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOnlyOwned((v) => !v)}
            className={`min-h-[34px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              onlyOwned
                ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                : 'bg-[#0C111C] border-white/10 text-slate-300 hover:border-white/25'
            }`}
          >
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>
              {tr(
                lang,
                `خریداری‌شده‌ها (${ownedSet.size})`,
                `Owned (${ownedSet.size})`
              )}
            </span>
          </button>
        </div>

        {notice && (
          <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200 flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-300 hover:text-white cursor-pointer"
              aria-label={tr(lang, 'بستن', 'Close')}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {/* Rarity tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0A0E17] border border-white/10">
            <button
              type="button"
              onClick={() => setRarityFilter('all')}
              className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                rarityFilter === 'all'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tr(lang, 'همه رده‌ها', 'All Tiers')}
            </button>
            {RARITY_ORDER.map((rar) => {
              const rMeta = RARITY_META[rar];
              const active = rarityFilter === rar;
              return (
                <button
                  key={rar}
                  type="button"
                  onClick={() => setRarityFilter(rar)}
                  className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-white/15 text-white border border-white/25'
                      : `${rMeta.colorText} hover:bg-white/5`
                  }`}
                >
                  {getRarityName(rar, lang, rMeta.nameFa)}
                </button>
              );
            })}
          </div>

          {/* Element tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0A0E17] border border-white/10">
            <button
              type="button"
              onClick={() => setElementFilter('all')}
              className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                elementFilter === 'all'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tr(lang, 'همه عناصر', 'All')}
            </button>
            {(['pyro', 'volt', 'terra', 'hydro', 'void'] as ElementType[]).map((el) => {
              const active = elementFilter === el;
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => setElementFilter(el)}
                  className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                    active
                      ? 'bg-white/15 text-white border border-white/25'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <ElementIcon element={el} size={11} />
                  <span>{getElementName(el, lang, ELEMENT_META[el].nameFa)}</span>
                </button>
              );
            })}
          </div>

          {/* Filter by Owned Hero Compatibility */}
          <select
            value={heroFilterKey}
            onChange={(e) => setHeroFilterKey(e.target.value)}
            aria-label={tr(lang, 'فیلتر بر اساس قهرمان سازگار', 'Filter by compatible hero')}
            className="w-full sm:w-auto max-w-full min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#0A0E17] border border-white/15 text-[11px] font-bold text-slate-200 cursor-pointer"
          >
            <option value="all">
              {tr(lang, 'سازگار با: همه قهرمانان', 'Compatible: All Heroes')}
            </option>
            {uniqueOwnedTemplates.map((item) => (
              <option key={item.key} value={item.key}>
                {tr(lang, `سازگار با ${item.name}`, `Fits ${item.name}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Permanent Auto-Skill Purchase Card */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          autoSkillUnlocked
            ? 'bg-gradient-to-r from-[#10241E] to-[#0E1622] border-emerald-400/50'
            : 'bg-gradient-to-r from-[#1F1810] via-[#151B2B] to-[#111827] border-amber-400/45'
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
              autoSkillUnlocked
                ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                : 'bg-amber-500/20 border-amber-400/45 text-amber-300'
            }`}
          >
            {autoSkillUnlocked ? <CheckCircle2 size={20} aria-hidden="true" /> : <Lock size={19} aria-hidden="true" />}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-black text-white">
                {tr(lang, 'اسکیل خودکار نبرد (دائمی)', 'Battle Auto-Skill (Permanent)')}
              </h3>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                  autoSkillUnlocked
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-400/35'
                }`}
              >
                {autoSkillUnlocked ? tr(lang, 'فعال ✓', 'Unlocked ✓') : tr(lang, 'قفل · حالت دستی', 'Locked · Manual')}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {tr(
                lang,
                'پس از خرید، قهرمانان در نبردهای مرحله‌ای و معدن طلا به‌محض آماده شدن، اسکیل‌های خود را خودکار اجرا می‌کنند.',
                'Once unlocked, your heroes automatically cast ready skills across Campaign and Gold Mine battles.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap justify-end">
          {autoSkillUnlocked ? (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{tr(lang, 'خریداری و فعال شده', 'Purchased & Active')}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#090D16] border border-white/10 text-xs font-mono-num">
                <span className={`flex items-center gap-1 font-bold ${coins >= AUTO_SKILL_UNLOCK_COST.coins ? 'text-amber-300' : 'text-rose-400'}`}>
                  <Coins size={13} aria-hidden="true" />
                  {AUTO_SKILL_UNLOCK_COST.coins.toLocaleString('en-US')} {tr(lang, 'سکه', 'Coins')}
                </span>
                <span className="text-slate-600" aria-hidden="true">+</span>
                <span className={`flex items-center gap-1 font-bold ${gems >= AUTO_SKILL_UNLOCK_COST.gems ? 'text-sky-300' : 'text-rose-400'}`}>
                  <Gem size={13} aria-hidden="true" />
                  {AUTO_SKILL_UNLOCK_COST.gems} {tr(lang, 'الماس', 'Gems')}
                </span>
              </div>
              <button
                type="button"
                disabled={
                  !onUnlockAutoSkill ||
                  coins < AUTO_SKILL_UNLOCK_COST.coins ||
                  gems < AUTO_SKILL_UNLOCK_COST.gems
                }
                onClick={() => {
                  if (onUnlockAutoSkill?.()) {
                    soundFx.playQuestClaim();
                    setNotice(
                      tr(
                        lang,
                        'اسکیل خودکار با موفقیت خریداری و در نبردها فعال شد!',
                        'Auto-Skill unlocked and enabled for battle!'
                      )
                    );
                  }
                }}
                className="tactile-press px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-xs cursor-pointer shadow"
              >
                {coins >= AUTO_SKILL_UNLOCK_COST.coins && gems >= AUTO_SKILL_UNLOCK_COST.gems
                  ? tr(lang, 'خرید اسکیل خودکار', 'Unlock Auto-Skill')
                  : tr(lang, 'منابع ناکافی', 'Not Enough')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Skill Cards Grid */}
      {filteredSkills.length === 0 ? (
        <div className="rounded-2xl bg-[#131823]/90 border border-white/10 p-6 text-center text-xs text-slate-400">
          {tr(
            lang,
            'هیچ اسکیلی با فیلتر فعلی یافت نشد.',
            'No skills match the active filters.'
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredSkills.map((def) => {
            const ownedCopies = getOwnedSkillCopyCount(def.id, purchasedSkillIds);
            const isOwned = ownedCopies > 0;
            const canAfford =
              def.currency === 'coins' ? coins >= def.price : gems >= def.price;
            const rMeta = RARITY_META[def.rarity];
            const compatTemplates = getCompatibleTemplatesForSkill(def, CHARACTERS_24);
            const equippedHeroes = getSkillEquippedHeroes(def.id, roster);
            const freeCopies = getAvailableSkillCopyCount(def.id, purchasedSkillIds, roster);
            const targetInfo = TARGET_LABEL[def.skill.targetType] || {
              fa: def.skill.targetType,
              en: def.skill.targetType,
            };

            return (
              <div
                key={def.id}
                className={`relative overflow-hidden rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                  isOwned
                    ? 'bg-gradient-to-b from-[#132229] to-[#0E131D] border-emerald-400/50'
                    : `bg-[#121722]/95 ${rMeta.borderClass}`
                }`}
              >
                <span
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: rMeta.hex }}
                />

                <div className="space-y-2 pt-0.5">
                  {/* Top Title, Skill Emblem & Badges */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <SkillEmblem
                        skillId={def.id}
                        element={def.element}
                        kind={def.skill.kind}
                        rarity={def.rarity}
                        size="lg"
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <ElementIcon element={def.element} size={13} />
                          <h3 className="font-extrabold text-sm text-white leading-snug">
                            {lang === 'en' ? def.enName : def.skill.nameFa}
                          </h3>
                          {isOwned && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold font-mono-num text-emerald-300">
                              {tr(
                                lang,
                                `${ownedCopies} عدد`,
                                ownedCopies > 1 ? `${ownedCopies} Copies` : '1 Copy'
                              )}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                          {lang === 'en' ? def.enDesc : def.skill.descriptionFa}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md bg-black/35 border border-white/10 text-[10px] font-extrabold ${rMeta.colorText}`}
                    >
                      {getRarityName(def.rarity, lang, rMeta.nameFa)}
                    </span>
                  </div>

                  {/* Skill Technical Stats */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
                    <span className="px-2 py-0.5 rounded bg-[#0A0E16] border border-white/10 text-amber-300 font-bold">
                      ×{def.skill.powerMultiplier} {tr(lang, 'ضریب', 'Mult')}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0A0E16] border border-white/10 text-sky-300 font-bold">
                      {def.skill.manaCost} MP
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0A0E16] border border-white/10 text-cyan-200 font-bold">
                      CD {def.skill.cooldownSec}s
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0A0E16] border border-white/10 text-slate-200">
                      {lang === 'en' ? targetInfo.en : targetInfo.fa}
                    </span>
                    {def.skill.statusEffect && (
                      <span className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/35 text-violet-200 font-bold">
                        {getStatusLabel(
                          def.skill.statusEffect.type,
                          lang,
                          STATUS_META[def.skill.statusEffect.type].shortFa
                        )}{' '}
                        ({def.skill.statusEffect.durationSec}s)
                      </span>
                    )}
                    {def.skill.lifestealFraction && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/35 text-rose-200 font-bold">
                        +{Math.round(def.skill.lifestealFraction * 100)}% {tr(lang, 'جذب جان', 'Drain')}
                      </span>
                    )}
                    {def.skill.cleanseStatuses && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-bold">
                        {tr(lang, 'پاکسازی', 'Cleanse')}
                      </span>
                    )}
                  </div>

                  {/* Compatibility Row with Mini Portraits */}
                  <div className="p-2 rounded-xl bg-[#090D16]/90 border border-white/8 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Users size={11} className="text-cyan-300 shrink-0" aria-hidden="true" />
                        <span>
                          {tr(lang, 'سازگار با:', 'Fits:')}{' '}
                          <strong className="text-cyan-200">
                            {lang === 'en' ? def.compatibilityLabelEn : def.compatibilityLabelFa}
                          </strong>
                        </span>
                      </span>
                      <span className="text-[10px] font-mono-num text-slate-400 shrink-0">
                        {compatTemplates.length} {tr(lang, 'قهرمان', 'heroes')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 flex-wrap">
                      {compatTemplates.slice(0, 7).map((tpl) => {
                        const hasHero = ownedTemplateKeys.has(tpl.key);
                        return (
                          <div
                            key={tpl.key}
                            title={getCharName(tpl, lang)}
                            className={`w-7 h-7 rounded-lg bg-[#111726] border flex items-end justify-center overflow-hidden p-0.5 ${
                              hasHero ? 'border-emerald-400/60' : 'border-white/10 opacity-65'
                            }`}
                          >
                            <FullBodySprite
                              src={tpl.fullBodyUrl}
                              spriteCrop={tpl.spriteCrop}
                              templateKey={tpl.key}
                              nameFa={getCharName(tpl, lang)}
                              element={tpl.element}
                              facing="right"
                              className="w-6 h-6"
                            />
                          </div>
                        );
                      })}
                      {compatTemplates.length > 7 && (
                        <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-mono-num text-slate-300">
                          +{compatTemplates.length - 7}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                  {isOwned ? (
                    <>
                      <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5 min-w-0">
                        <ShieldCheck size={13} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {equippedHeroes.length > 0
                            ? tr(
                                lang,
                                `روی ${equippedHeroes.map((h) => h.nameFa).slice(0, 2).join('، ')}${equippedHeroes.length > 2 ? '…' : ''} · آزاد: ${freeCopies}`,
                                `On ${equippedHeroes.length}/${ownedCopies} · Free: ${freeCopies}`
                              )
                            : tr(
                                lang,
                                `آزاد برای نصب (${freeCopies} عدد)`,
                                `Ready (${freeCopies} free)`
                              )}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handlePurchaseCopy(def, false)}
                          title={tr(
                            lang,
                            'خرید یک عدد اضافه برای قهرمان دیگر',
                            'Buy another copy for an extra hero'
                          )}
                          className="tactile-press px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 disabled:opacity-35 disabled:cursor-not-allowed text-amber-200 font-extrabold text-[11px] flex items-center gap-1 cursor-pointer font-mono-num"
                        >
                          <span>+</span>
                          {def.currency === 'coins' ? (
                            <Coins size={11} className="text-amber-300" aria-hidden="true" />
                          ) : (
                            <Gem size={11} className="text-sky-300" aria-hidden="true" />
                          )}
                          <span>{def.price.toLocaleString('en-US')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playUiClick();
                            setEquipModalSkill(def);
                          }}
                          className="tactile-press px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Swords size={13} aria-hidden="true" />
                          <span>
                            {freeCopies > 0
                              ? tr(lang, 'جایگذاری در اسلات ۲', 'Equip Slot 2')
                              : tr(lang, 'مدیریت / جابه‌جایی', 'Manage / Move')}
                          </span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="flex items-center gap-1.5 text-xs font-extrabold font-mono-num">
                        {def.currency === 'coins' ? (
                          <>
                            <Coins size={14} className="text-amber-300" aria-hidden="true" />
                            <span className="text-amber-200">
                              {def.price.toLocaleString('en-US')}
                            </span>
                          </>
                        ) : (
                          <>
                            <Gem size={14} className="text-sky-300" aria-hidden="true" />
                            <span className="text-sky-200">
                              {def.price.toLocaleString('en-US')}
                            </span>
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handlePurchaseCopy(def, true)}
                        className="tactile-press px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs cursor-pointer shrink-0"
                      >
                        {canAfford
                          ? tr(lang, 'خرید اسکیل', 'Unlock Skill')
                          : tr(lang, 'منابع ناکافی', 'Not Enough')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Equip Skill Onto Owned Compatible Hero Modal (Slot 2 + Per-Copy Management) */}
      {equipModalSkill && (() => {
        const ownedCopies = getOwnedSkillCopyCount(equipModalSkill.id, purchasedSkillIds);
        const equippedHolders = getSkillEquippedHeroes(equipModalSkill.id, roster);
        const freeCopies = Math.max(0, ownedCopies - equippedHolders.length);
        const canAffordExtra =
          equipModalSkill.currency === 'coins'
            ? coins >= equipModalSkill.price
            : gems >= equipModalSkill.price;
        const compatOwned = roster.filter((h) =>
          isSkillCompatibleWithHero(equipModalSkill, h)
        );

        return (
          <div
            onClick={() => setEquipModalSkill(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#131823] border border-cyan-400/40 p-3.5 sm:p-5 space-y-3 shadow-2xl max-h-[90dvh] flex flex-col"
            >
              <div className="flex items-start justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SkillEmblem
                    skillId={equipModalSkill.id}
                    element={equipModalSkill.element}
                    kind={equipModalSkill.skill.kind}
                    rarity={equipModalSkill.rarity}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                      {tr(
                        lang,
                        `جایگاه مهارت دوم: «${equipModalSkill.skill.nameFa}»`,
                        `Slot 2: "${equipModalSkill.enName}"`
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      {tr(
                        lang,
                        'هر عدد هم‌زمان فقط روی ۱ قهرمان نصب می‌شود. برای چند قهرمان هم‌زمان، عدد اضافه بخرید یا از قهرمان دیگر جابه‌جا کنید.',
                        'Each copy serves 1 hero at a time. Buy extra copies for simultaneous heroes or move from another holder.'
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEquipModalSkill(null)}
                  className="p-1.5 rounded-lg bg-[#1A2233] border border-white/10 text-slate-400 hover:text-white cursor-pointer shrink-0"
                  aria-label={tr(lang, 'بستن', 'Close')}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Copy Pool Summary + Buy Another Copy */}
              <div className="p-2.5 rounded-xl bg-[#0A0E17] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
                <div className="flex items-center gap-3 font-mono-num">
                  <span className="text-slate-300">
                    {tr(lang, 'موجودی:', 'Owned:')}{' '}
                    <strong className="text-white">{ownedCopies}</strong>
                  </span>
                  <span className="text-slate-300">
                    {tr(lang, 'نصب‌شده:', 'Used:')}{' '}
                    <strong className="text-cyan-300">{equippedHolders.length}</strong>
                  </span>
                  <span className="text-slate-300">
                    {tr(lang, 'آزاد:', 'Free:')}{' '}
                    <strong className={freeCopies > 0 ? 'text-emerald-300' : 'text-amber-300'}>
                      {freeCopies}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canAffordExtra}
                  onClick={() => handlePurchaseCopy(equipModalSkill, false)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 disabled:opacity-35 disabled:cursor-not-allowed text-amber-200 font-extrabold text-[11px] flex items-center gap-1 cursor-pointer font-mono-num"
                >
                  <span>{tr(lang, '+ خرید ۱ عدد جدید', '+ Buy Copy')}</span>
                  <span>({equipModalSkill.price.toLocaleString('en-US')})</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
                {compatOwned.length === 0 ? (
                  <div className="p-5 rounded-xl bg-[#0B101A] border border-white/10 text-center text-xs text-slate-400">
                    {tr(
                      lang,
                      'هنوز قهرمان سازگاری با این اسکیل در تالار ندارید. ابتدا از جعبه شانس یا آزمایشگاه کیمرا قهرمان سازگار بگیرید.',
                      'No compatible heroes in your roster yet. Summon or pull one first!'
                    )}
                  </div>
                ) : (
                  compatOwned.map((hero) => {
                    const isEquippedHere = hero.equippedSkillId === equipModalSkill.id;
                    const heroName =
                      hero.mutationTraits.chimeraFormId || lang === 'fa'
                        ? hero.nameFa
                        : getCharName(hero.templateKey, lang, hero.nameFa);
                    const otherHolders = equippedHolders.filter((h) => h.id !== hero.id);

                    return (
                      <div
                        key={hero.id}
                        className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                          isEquippedHere
                            ? 'bg-emerald-500/15 border-emerald-400/50'
                            : 'bg-[#0C1018] border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-[#080B13] border border-white/10 p-1 flex items-end justify-center shrink-0">
                            <FullBodySprite
                              src={hero.fullBodyUrl}
                              spriteCrop={hero.spriteCrop}
                              templateKey={hero.templateKey}
                              nameFa={heroName}
                              element={hero.element}
                              mutationTraits={hero.mutationTraits}
                              facing="right"
                              className="w-9 h-9"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              {heroName}
                            </div>
                            <div className="text-[10.5px] text-slate-400 font-mono-num">
                              {tr(lang, `سطح ${hero.upgradeCount}`, `Lv ${hero.upgradeCount}`)} ·{' '}
                              {RARITY_META[hero.rarity].nameFa}
                            </div>
                          </div>
                        </div>

                        {isEquippedHere ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playUiClick();
                              onEquipSkill(hero.id, null);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 bg-rose-500/20 border border-rose-400/45 text-rose-200 hover:bg-rose-500/30"
                          >
                            {tr(lang, 'برداشتن از جایگاه ۲', 'Unequip Slot 2')}
                          </button>
                        ) : freeCopies > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playUiClick();
                              onEquipSkill(hero.id, equipModalSkill.id);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                          >
                            {tr(lang, 'قرار دادن در جایگاه ۲', 'Equip Slot 2')}
                          </button>
                        ) : otherHolders.length === 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playUiClick();
                              onEquipSkill(hero.id, equipModalSkill.id, otherHolders[0].id);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200"
                          >
                            {tr(
                              lang,
                              `جابه‌جایی از ${otherHolders[0].nameFa}`,
                              `Move from ${otherHolders[0].nameFa}`
                            )}
                          </button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1">
                            {otherHolders.map((holder) => (
                              <button
                                key={holder.id}
                                type="button"
                                onClick={() => {
                                  soundFx.playUiClick();
                                  onEquipSkill(hero.id, equipModalSkill.id, holder.id);
                                }}
                                className="px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200"
                              >
                                {tr(lang, `انتقال از ${holder.nameFa}`, `From ${holder.nameFa}`)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
