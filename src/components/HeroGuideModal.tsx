import { useMemo, useState } from 'react';
import {
  BookOpen,
  Flame,
  FlaskConical,
  Heart,
  Layers,
  Lock,
  Search,
  Shield,
  Sparkles,
  Star,
  Swords,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARACTERS_24,
  CHARACTER_MAP,
  ELEMENT_META,
  MAX_HERO_UPGRADE_LEVEL,
  RARITY_META,
  RARITY_ORDER,
  ROLE_META,
  STRENGTH_META,
  computeHeroStatsForRarity,
  computeTemplatePower,
  formatKeyCountBadge,
  getHeroKeyStrengths,
  getMythicSecondaryStrength,
  hasHeroKeyStrength,
  sortTemplates,
} from '../data/characters24';
import {
  getPartnerKeyForFusion,
  getSupportedFusionsForHero,
} from '../data/chimeraCatalog';
import { ElementType, GameLanguage, HeroUnit } from '../types/game';
import {
  getCharName,
  getElementName,
  getRarityName,
  getRoleName,
  tr,
} from '../utils/i18n';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';

interface HeroGuideModalProps {
  roster: HeroUnit[];
  lang: GameLanguage;
  initialHeroKey?: string;
  onClose: () => void;
}

const ELEMENT_FILTERS: Array<'all' | ElementType> = [
  'all',
  'pyro',
  'volt',
  'terra',
  'hydro',
  'void',
];

export function HeroGuideModal({
  roster,
  lang,
  initialHeroKey,
  onClose,
}: HeroGuideModalProps) {
  const ownedKeys = useMemo(
    () => new Set(roster.map((h) => h.templateKey)),
    [roster]
  );
  const orderedHeroes = useMemo(
    () => sortTemplates(CHARACTERS_24, 'rarity', 'asc'),
    []
  );

  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewLevel, setPreviewLevel] = useState<1 | number>(1);
  const [selectedKey, setSelectedKey] = useState<string>(() => {
    if (initialHeroKey && CHARACTERS_24.some((c) => c.key === initialHeroKey)) {
      return initialHeroKey;
    }
    return orderedHeroes[0]?.key || 'pyro_imp';
  });

  const filteredHeroes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedHeroes.filter((tpl) => {
      if (elementFilter !== 'all' && tpl.element !== elementFilter) {
        return false;
      }
      if (!q) return true;
      const fa = tpl.nameFa.toLowerCase();
      const en = getCharName(tpl, 'en').toLowerCase();
      return fa.includes(q) || en.includes(q) || tpl.key.includes(q);
    });
  }, [orderedHeroes, elementFilter, searchQuery]);

  const selectedTpl =
    CHARACTER_MAP[selectedKey] && !CHARACTER_MAP[selectedKey].isBoss
      ? CHARACTER_MAP[selectedKey]
      : filteredHeroes[0] || orderedHeroes[0];

  const rarityRows = useMemo(
    () =>
      RARITY_ORDER.map((r) =>
        computeHeroStatsForRarity(selectedTpl, r, previewLevel)
      ),
    [selectedTpl, previewLevel]
  );

  const mythicPower =
    rarityRows[rarityRows.length - 1]?.power || computeTemplatePower(selectedTpl);
  const elMeta = ELEMENT_META[selectedTpl.element];
  const rMeta = RARITY_META[selectedTpl.rarity];
  const isSelectedOwned = ownedKeys.has(selectedTpl.key);
  const heroFusions = useMemo(
    () => getSupportedFusionsForHero(selectedTpl.key),
    [selectedTpl.key]
  );

  return (
    <div
      dir={lang === 'en' ? 'ltr' : 'rtl'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl bg-[#111623] border border-cyan-400/35 p-3.5 sm:p-5 space-y-3 shadow-2xl max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
              <BookOpen size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {tr(
                    lang,
                    'کتاب راهنمای آمار قهرمانان در هر کمیابی',
                    'Heroes Rarity Stats Guidebook'
                  )}
                </h2>
                <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-mono-num font-bold text-cyan-300">
                  {tr(
                    lang,
                    `${CHARACTERS_24.length} قهرمان · ۵ رده کمیابی`,
                    `${CHARACTERS_24.length} Heroes · 5 Rarities`
                  )}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {tr(
                  lang,
                  'هر قهرمان را انتخاب کنید تا دقیق‌ترین آمار جان، حمله، دفاع، مانا، کریت، سرعت و قدرت کل او را در تمام رده‌های کمیابی ببینید.',
                  'Pick any hero to inspect exact HP, ATK, DEF, MP, Crit, Speed, and Total Power across every achievable rarity tier.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1A2233] border border-white/10 text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label={tr(lang, 'بستن', 'Close')}
          >
            <X size={17} />
          </button>
        </div>

        {/* Element Filter + Search + Level Preview Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1">
            {ELEMENT_FILTERS.map((el) => {
              const active = elementFilter === el;
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => setElementFilter(el)}
                  className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                    active
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                      : 'bg-[#0B101A] text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {el !== 'all' && <ElementIcon element={el} size={11} />}
                  <span>
                    {el === 'all'
                      ? tr(lang, `همه (${CHARACTERS_24.length})`, `All (${CHARACTERS_24.length})`)
                      : getElementName(el, lang, ELEMENT_META[el].nameFa)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {/* Search input */}
            <div className="relative flex-1 sm:flex-initial min-w-[140px]">
              <Search
                size={12}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(lang, 'جستجوی قهرمان...', 'Search hero...')}
                className="w-full sm:w-44 ps-7 pe-2.5 py-1.5 rounded-lg bg-[#090D16] border border-white/15 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            {/* Level 1 vs Max Lv 100 Preview Toggle */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#090D16] border border-white/10">
              <button
                type="button"
                onClick={() => setPreviewLevel(1)}
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-md text-[10.5px] font-bold cursor-pointer font-mono-num ${
                  previewLevel === 1
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tr(lang, 'سطح پایه (Lv 1)', 'Base (Lv 1)')}
              </button>
              <button
                type="button"
                onClick={() => setPreviewLevel(MAX_HERO_UPGRADE_LEVEL)}
                className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-md text-[10.5px] font-bold cursor-pointer font-mono-num ${
                  previewLevel === MAX_HERO_UPGRADE_LEVEL
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tr(lang, `حداکثر (Lv ${MAX_HERO_UPGRADE_LEVEL})`, `Max (Lv ${MAX_HERO_UPGRADE_LEVEL})`)}
              </button>
            </div>
          </div>
        </div>

        {/* Main Split Layout */}
        <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 gap-3 overflow-y-auto md:overflow-hidden vsync-scroll">
          {/* Left: 24 Hero Selector */}
          <div className="md:col-span-5 lg:col-span-4 md:h-full md:overflow-y-auto md:pl-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 gap-1.5 content-start shrink-0 pb-1 min-w-0 vsync-scroll">
            {filteredHeroes.length === 0 ? (
              <div className="col-span-full p-4 rounded-xl bg-[#0D121D] border border-white/10 text-center text-xs text-slate-400">
                {tr(lang, 'قهرمانی با این فیلتر یافت نشد.', 'No heroes match this filter.')}
              </div>
            ) : (
              filteredHeroes.map((tpl) => {
                const active = tpl.key === selectedTpl.key;
                const tplRarity = RARITY_META[tpl.rarity];
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => setSelectedKey(tpl.key)}
                    className={`rounded-xl border p-2 flex items-center gap-2 text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#182235] border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.18)]'
                        : 'bg-[#0D121D] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="relative w-11 h-11 rounded-lg bg-[#080B12] border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                      <FullBodySprite
                        src={tpl.fullBodyUrl}
                        spriteCrop={tpl.spriteCrop}
                        templateKey={tpl.key}
                        nameFa={getCharName(tpl, lang)}
                        element={tpl.element}
                        facing="right"
                        zoomable={false}
                        className="w-10 h-10"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-extrabold text-white truncate">
                        {getCharName(tpl, lang)}
                      </div>
                      <div className="flex items-center gap-1 text-[9.5px] mt-0.5 flex-wrap">
                        <ElementIcon element={tpl.element} size={10} />
                        <span className={`font-bold ${tplRarity.colorText}`}>
                          {getRarityName(tpl.rarity, lang, tplRarity.nameFa)}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="font-mono-num text-amber-300">
                          {computeTemplatePower(tpl)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Rarity Comparison Table for Selected Hero */}
          <div className="md:col-span-7 lg:col-span-8 md:h-full md:overflow-y-auto rounded-2xl bg-[#0D121D] border border-white/10 p-3 sm:p-4 space-y-3 min-w-0 vsync-scroll">
            {/* Hero Spotlight Banner */}
            <div className="relative rounded-xl bg-gradient-to-br from-[#161F33] via-[#111726] to-[#121A2B] border border-white/10 p-3 flex flex-col sm:flex-row items-center gap-3.5 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-25"
                style={{
                  background: `radial-gradient(circle, ${elMeta.hex} 0%, transparent 70%)`,
                }}
              />
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#090C14]/90 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                <FullBodySprite
                  src={selectedTpl.fullBodyUrl}
                  spriteCrop={selectedTpl.spriteCrop}
                  templateKey={selectedTpl.key}
                  nameFa={getCharName(selectedTpl, lang)}
                  element={selectedTpl.element}
                  facing="right"
                  zoomable={true}
                  zoomOnClick={true}
                  zoomRarity={selectedTpl.rarity}
                  zoomSubtitleFa={`${getElementName(selectedTpl.element, lang, elMeta.nameFa)} · ${getRarityName(selectedTpl.rarity, lang, rMeta.nameFa)}`}
                  zoomStats={{
                    hp: selectedTpl.baseStats.hp,
                    atk: selectedTpl.baseStats.atk,
                    def: selectedTpl.baseStats.def,
                    mp: selectedTpl.baseStats.mp,
                    attackIntervalSec: selectedTpl.attackIntervalSec,
                    power: computeTemplatePower(selectedTpl),
                    crit: selectedTpl.baseStats.crit,
                    level: 1,
                    primaryStrength: selectedTpl.primaryStrength,
                  }}
                  zoomSkill={{
                    id: selectedTpl.uniqueSkill.id,
                    nameFa: selectedTpl.uniqueSkill.nameFa,
                    descriptionFa: selectedTpl.uniqueSkill.descriptionFa,
                    manaCost: selectedTpl.uniqueSkill.manaCost,
                    powerMultiplier: selectedTpl.uniqueSkill.powerMultiplier,
                    element: selectedTpl.uniqueSkill.element,
                    kind: selectedTpl.uniqueSkill.kind,
                    rarity: selectedTpl.rarity,
                  }}
                  className="w-22 h-22 sm:w-24 sm:h-24"
                />
              </div>

              <div className="flex-1 min-w-0 text-center sm:text-start space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[10.5px] font-bold">
                  <span
                    className={`px-2 py-0.5 rounded bg-[#090D16] border ${rMeta.borderClass} ${rMeta.colorText}`}
                  >
                    {tr(lang, 'رده پایه:', 'Base:')}{' '}
                    {getRarityName(selectedTpl.rarity, lang, rMeta.nameFa)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded bg-[#090D16] border border-white/10 inline-flex items-center gap-1 ${elMeta.colorText}`}
                  >
                    <ElementIcon element={selectedTpl.element} size={11} />
                    <span>{getElementName(selectedTpl.element, lang, elMeta.nameFa)}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#090D16] border border-white/10 text-cyan-300">
                    {getRoleName(
                      selectedTpl.role,
                      lang,
                      ROLE_META[selectedTpl.role].nameFa
                    )}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[9.5px] ${
                      isSelectedOwned
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                        : 'bg-[#090D16] border-white/10 text-slate-400'
                    }`}
                  >
                    {isSelectedOwned
                      ? tr(lang, 'در کلکسیون ✓', 'Owned ✓')
                      : tr(lang, 'هنوز دریافت نشده', 'Not Yet Owned')}
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-black text-white">
                  {getCharName(selectedTpl, lang)}
                </h3>

                <div className="text-[11px] text-slate-300 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  {(() => {
                    const tplKeys = getHeroKeyStrengths(selectedTpl);
                    return (
                      <span className="inline-flex items-center gap-1.5 flex-wrap">
                        <span>{tr(lang, 'پتانسیل شاخص:', 'Key Potential:')}</span>
                        <strong className="text-emerald-300">
                          {tplKeys
                            .map((k) =>
                              lang === 'en' ? STRENGTH_META[k].nameEn : STRENGTH_META[k].nameFa
                            )
                            .join(' + ')}
                        </strong>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-extrabold leading-none inline-flex items-center gap-0.5">
                          <Star size={9} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                          <span>{formatKeyCountBadge(tplKeys.length, lang)}</span>
                        </span>
                      </span>
                    );
                  })()}
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-amber-300 font-semibold">
                    {tr(lang, 'اسکیل:', 'Skill:')} {selectedTpl.uniqueSkill.nameFa}
                  </span>
                </div>
              </div>
            </div>

            {/* Compatible Chimera Fusions Strip */}
            <div className="rounded-xl bg-[#090D16] border border-violet-400/25 px-3 py-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-extrabold text-violet-300 flex items-center gap-1.5">
                  <FlaskConical size={13} aria-hidden="true" />
                  <span>
                    {tr(
                      lang,
                      `فرم‌های ترکیبی کیمرا (${heroFusions.length})`,
                      `Compatible Chimera Fusions (${heroFusions.length})`
                    )}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {tr(
                    lang,
                    'با هر دو نقش اصلی یا شریک در آزمایشگاه کیمرا قابل ساخت است',
                    'Works as either Hero 1 or Hero 2 in Chimera Lab'
                  )}
                </span>
              </div>
              {heroFusions.length === 0 ? (
                <div className="text-[10.5px] text-slate-400">
                  {tr(lang, 'فعلاً فرم ترکیبی ثبت نشده است.', 'No Chimera forms registered yet.')}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {heroFusions.map((form) => {
                    const partnerKey = getPartnerKeyForFusion(form, selectedTpl.key);
                    const partnerTpl = CHARACTER_MAP[partnerKey];
                    const partnerName = partnerTpl
                      ? getCharName(partnerTpl, lang)
                      : partnerKey;
                    const pEl = partnerTpl ? ELEMENT_META[partnerTpl.element] : null;
                    return (
                      <button
                        key={form.id}
                        type="button"
                        onClick={() => {
                          if (partnerTpl && !partnerTpl.isBoss) {
                            setElementFilter('all');
                            setSearchQuery('');
                            setSelectedKey(partnerKey);
                          }
                        }}
                        title={form.descriptionFa}
                        className="px-2 py-1 rounded-lg bg-[#111726] hover:bg-[#192338] border border-white/10 hover:border-violet-400/45 text-[10.5px] flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {partnerTpl && (
                          <ElementIcon element={partnerTpl.element} size={10} />
                        )}
                        <span className="font-bold text-white">{form.nameFa}</span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className={pEl ? pEl.colorText : 'text-cyan-300'}>
                          + {partnerName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 5 Rarity Tiers Breakdown */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
                  <Layers size={14} aria-hidden="true" />
                  <span>
                    {tr(
                      lang,
                      `جدول آمار روی تمام کمیابی‌ها (${previewLevel === 1 ? 'سطح ۱' : `حداکثر سطح ${MAX_HERO_UPGRADE_LEVEL}`})`,
                      `Stats Across Every Rarity (${previewLevel === 1 ? 'Lv 1' : `Max Lv ${MAX_HERO_UPGRADE_LEVEL}`})`
                    )}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {tr(
                    lang,
                    'هر ارتقای کمیابی نیازمند ترکیب ۳ کارت هم‌رده است',
                    'Each rarity tier merges 3 same-tier duplicate cards'
                  )}
                </span>
              </div>

              <div className="space-y-2">
                {rarityRows.map((row) => {
                  const meta = RARITY_META[row.rarity];
                  const rName = getRarityName(row.rarity, lang, meta.nameFa);
                  const copiesNeeded = Math.pow(3, row.ascensionsNeeded);
                  const powerBarPct =
                    row.available && mythicPower > 0
                      ? Math.max(8, Math.round((row.power / mythicPower) * 100))
                      : 0;

                  if (!row.available) {
                    return (
                      <div
                        key={row.rarity}
                        className="rounded-xl bg-[#090C14]/70 border border-white/5 px-3 py-2 flex items-center justify-between gap-2 opacity-60"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.hex }}
                          />
                          <span className={`text-xs font-bold ${meta.colorText}`}>
                            {rName}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-400 flex items-center gap-1">
                          <Lock size={11} aria-hidden="true" />
                          <span>
                            {tr(
                              lang,
                              `موجود نیست — حداقل رده شروع: ${getRarityName(selectedTpl.rarity, lang, rMeta.nameFa)}`,
                              `Unavailable — Starts at ${getRarityName(selectedTpl.rarity, lang, rMeta.nameFa)}`
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={row.rarity}
                      className={`rounded-xl bg-[#090D16] border p-2.5 sm:p-3 space-y-2 ${
                        row.isBaseRarity
                          ? 'border-cyan-400/45 shadow-[0_0_12px_rgba(34,211,238,0.08)]'
                          : meta.borderClass
                      }`}
                    >
                      {/* Row Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.hex }}
                          />
                          <span className={`text-xs sm:text-sm font-black ${meta.colorText}`}>
                            {rName}
                          </span>
                          {row.isBaseRarity ? (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[9.5px] font-bold text-cyan-200">
                              {tr(lang, 'رده پایه (شروع)', 'Base Rarity')}
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[9.5px] font-mono-num text-slate-300">
                              {tr(
                                lang,
                                `+${row.ascensionsNeeded} تکامل (${copiesNeeded} کارت پایه)`,
                                `+${row.ascensionsNeeded} Merge (${copiesNeeded} base cards)`
                              )}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 font-mono-num">
                          <span className="text-[10px] text-slate-400">
                            {tr(lang, 'قدرت کل:', 'PWR:')}
                          </span>
                          <span className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1">
                            <Zap size={12} className="text-amber-400" aria-hidden="true" />
                            {row.power.toLocaleString('en-US')}
                          </span>
                        </div>
                      </div>

                      {/* Stat Chips */}
                      {(() => {
                        const rowStrengths = {
                          ...selectedTpl,
                          secondaryStrength:
                            selectedTpl.secondaryStrength ||
                            (!selectedTpl.isBoss && row.rarity === 'mythic'
                              ? getMythicSecondaryStrength(
                                  selectedTpl.primaryStrength,
                                  selectedTpl.role
                                )
                              : undefined),
                        };
                        const isHpKey = hasHeroKeyStrength(rowStrengths, 'hp');
                        const isAtkKey = hasHeroKeyStrength(rowStrengths, 'atk');
                        const isDefKey = hasHeroKeyStrength(rowStrengths, 'def');
                        const isMpKey = hasHeroKeyStrength(rowStrengths, 'mp');
                        const isCritKey = hasHeroKeyStrength(rowStrengths, 'crit');
                        const isSpdKey = hasHeroKeyStrength(rowStrengths, 'spd');
                        const keyStarBadge = (
                          <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[8px] font-sans font-extrabold leading-none inline-flex items-center gap-0.5">
                            <Star size={7} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                            <span>{tr(lang, 'شاخص', 'Key')}</span>
                          </span>
                        );
                        return (
                      <div className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-7 gap-1.5 font-mono-num text-center">
                        <div
                          className={`px-1.5 py-1 rounded-lg border ${
                            isHpKey
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-[#0F1522] border-white/5'
                          }`}
                        >
                          <div className="text-[9px] text-slate-300 flex items-center justify-center gap-0.5">
                            <Heart size={9} className="text-emerald-400" aria-hidden="true" />
                            <span>HP</span>
                            {isHpKey && keyStarBadge}
                          </div>
                          <div className="text-[11px] font-extrabold text-emerald-300">
                            {row.hp.toLocaleString('en-US')}
                          </div>
                        </div>

                        <div
                          className={`px-1.5 py-1 rounded-lg border ${
                            isAtkKey
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-[#0F1522] border-white/5'
                          }`}
                        >
                          <div className="text-[9px] text-slate-300 flex items-center justify-center gap-0.5">
                            <Swords size={9} className="text-rose-400" aria-hidden="true" />
                            <span>ATK</span>
                            {isAtkKey && keyStarBadge}
                          </div>
                          <div className="text-[11px] font-extrabold text-rose-300">
                            {row.atk.toLocaleString('en-US')}
                          </div>
                        </div>

                        <div
                          className={`px-1.5 py-1 rounded-lg border ${
                            isDefKey
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-[#0F1522] border-white/5'
                          }`}
                        >
                          <div className="text-[9px] text-slate-400 flex items-center justify-center gap-0.5">
                            <Shield size={9} className="text-sky-400" aria-hidden="true" />
                            <span>DEF</span>
                            {isDefKey && keyStarBadge}
                          </div>
                          <div className="text-[11px] font-extrabold text-sky-300">
                            {row.def.toLocaleString('en-US')}
                          </div>
                        </div>

                        <div
                          className={`px-1.5 py-1 rounded-lg border ${
                            isMpKey
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-[#0F1522] border-white/5'
                          }`}
                        >
                          <div className="text-[9px] text-slate-300 flex items-center justify-center gap-0.5">
                            <span>MP</span>
                            {isMpKey && keyStarBadge}
                          </div>
                          <div className="text-[11px] font-extrabold text-cyan-300">
                            {row.mp}
                          </div>
                        </div>

                        <div
                          className={`px-1.5 py-1 rounded-lg border ${
                            isCritKey
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-[#0F1522] border-white/5'
                          }`}
                        >
                          <div className="text-[9px] text-slate-400 flex items-center justify-center gap-0.5">
                            <Flame size={9} className="text-amber-400" aria-hidden="true" />
                            <span>Crit</span>
                            {isCritKey && keyStarBadge}
                          </div>
                          <div className="text-[11px] font-extrabold text-amber-300">
                            {row.crit}%
                          </div>
                        </div>

                        <div
                          className={`px-1.5 py-1 rounded-lg border ${
                            isSpdKey
                              ? 'bg-emerald-950/30 border-emerald-400/45'
                              : 'bg-[#0F1522] border-white/5'
                          }`}
                        >
                          <div className="text-[9px] text-slate-300 flex items-center justify-center gap-0.5">
                            <Timer size={9} className="text-indigo-300" aria-hidden="true" />
                            <span>{tr(lang, 'سرعت', 'SPD')}</span>
                            {isSpdKey && keyStarBadge}
                          </div>
                          <div className="text-[11px] font-extrabold text-indigo-200">
                            {row.attackIntervalSec}s
                          </div>
                        </div>

                        <div className="col-span-full min-[380px]:col-span-3 sm:col-span-1 px-1.5 py-1 rounded-lg bg-[#0F1522] border border-white/5">
                          <div className="text-[9px] text-slate-400 flex items-center justify-center gap-0.5">
                            <Sparkles size={9} className="text-violet-300" aria-hidden="true" />
                            <span>{tr(lang, 'اسکیل', 'Skill')}</span>
                          </div>
                          <div className="text-[11px] font-extrabold text-violet-300">
                            ×{row.skillMultiplier}
                          </div>
                        </div>
                      </div>
                        );
                      })()}

                      {/* Relative Power Meter */}
                      <div className="h-1 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${powerBarPct}%`,
                            backgroundColor: meta.hex,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
