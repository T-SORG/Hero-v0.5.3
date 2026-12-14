import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, UserPlus } from 'lucide-react';
import {
  CHARACTERS_24,
  ELEMENT_META,
  RARITY_META,
  RARITY_ORDER,
  RARITY_RANK,
  ROLE_META,
  computeTemplatePower,
  createHeroFromTemplate,
} from '../data/characters24';
import {
  CharacterTemplate,
  GameLanguage,
  HeroUnit,
  RarityType,
} from '../types/game';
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
import { SpriteZoomSkill, SpriteZoomStats } from './SpriteZoomModal';

function getTemplateZoomPayload(tpl: CharacterTemplate): {
  stats: SpriteZoomStats;
  skill: SpriteZoomSkill;
} {
  return {
    stats: {
      hp: tpl.baseStats.hp,
      atk: tpl.baseStats.atk,
      def: tpl.baseStats.def,
      mp: tpl.baseStats.mp,
      attackIntervalSec: tpl.attackIntervalSec,
      power: computeTemplatePower(tpl),
      crit: tpl.baseStats.crit,
      level: 1,
      primaryStrength: tpl.primaryStrength,
      secondaryStrength: tpl.secondaryStrength,
      tertiaryStrength: tpl.tertiaryStrength,
      quaternaryStrength: tpl.quaternaryStrength,
      quinaryStrength: tpl.quinaryStrength,
      senaryStrength: tpl.senaryStrength,
    },
    skill: {
      id: tpl.uniqueSkill.id,
      nameFa: tpl.uniqueSkill.nameFa,
      descriptionFa: tpl.uniqueSkill.descriptionFa,
      manaCost: tpl.uniqueSkill.manaCost,
      powerMultiplier: tpl.uniqueSkill.powerMultiplier,
      element: tpl.uniqueSkill.element,
      kind: tpl.uniqueSkill.kind,
      rarity: tpl.rarity,
    },
  };
}

interface SummonViewProps {
  roster: HeroUnit[];
  genes: Record<string, number>;
  lang: GameLanguage;
  onSummonHero: (
    newHero: HeroUnit,
    geneKey: string,
    geneCost: number
  ) => void;
}

export function SummonView({
  roster,
  genes,
  lang,
  onSummonHero,
}: SummonViewProps) {
  const [rarityFilter, setRarityFilter] = useState<'all' | RarityType>('all');
  const [onlyReady, setOnlyReady] = useState(false);
  const [flashSuccess, setFlashSuccess] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const triggerFlashSuccess = (msg: string, duration = 3200) => {
    setFlashSuccess(msg);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => setFlashSuccess(null), duration);
  };

  const ownedTemplateKeys = useMemo(
    () => new Set(roster.map((h) => h.templateKey)),
    [roster]
  );

  const totalShardsOwned = useMemo(
    () => Object.values(genes).reduce((sum, n) => sum + n, 0),
    [genes]
  );

  const readyToSummonCount = useMemo(
    () =>
      CHARACTERS_24.filter((tpl) => (genes[tpl.key] || 0) >= tpl.geneFusionCost)
        .length,
    [genes]
  );

  const sortedSummonPool = useMemo(() => {
    const filtered = CHARACTERS_24.filter((c) => {
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (onlyReady && (genes[c.key] || 0) < c.geneFusionCost) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      const aReady = (genes[a.key] || 0) >= a.geneFusionCost ? 1 : 0;
      const bReady = (genes[b.key] || 0) >= b.geneFusionCost ? 1 : 0;
      if (aReady !== bReady) return bReady - aReady;
      const rarDiff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
      if (rarDiff !== 0) return rarDiff;
      return computeTemplatePower(a) - computeTemplatePower(b);
    });
  }, [rarityFilter, onlyReady, genes]);

  return (
    <div className="h-full flex flex-col min-h-0 overflow-hidden gap-2.5">
      {/* Header Summary Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#101622]/90 border border-white/10 rounded-xl px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0">
            <UserPlus size={16} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black text-white truncate">
              {tr(lang, 'احضار و نشان قهرمانان', 'Summon & Shards')}
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              {tr(
                lang,
                'با جمع‌آوری نشان هر هیولا، کارت جدید یا نسخه تکراری آن را احضار کنید.',
                'Collect monster shards to summon new heroes or duplicate copies for evolution.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-mono-num shrink-0">
          <span className="text-slate-300">
            {tr(lang, 'مجموع نشان:', 'Shards:')}{' '}
            <strong className="text-cyan-300">
              {totalShardsOwned.toLocaleString('en-US')}
            </strong>
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-300">
            {tr(lang, 'آماده احضار:', 'Ready:')}{' '}
            <strong className="text-emerald-300">{readyToSummonCount}</strong>
          </span>
        </div>
      </div>

      {flashSuccess && (
        <div className="animate-fade-slide-up shrink-0 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={15} className="text-emerald-300 shrink-0" aria-hidden="true" />
          <span>{flashSuccess}</span>
        </div>
      )}

      {/* Filter Row */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#101622]/90 border border-white/10 rounded-xl p-1.5 sm:p-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setRarityFilter('all')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              rarityFilter === 'all'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tr(lang, 'همه', 'All')}
          </button>
          {RARITY_ORDER.map((rarity) => {
            const rMeta = RARITY_META[rarity];
            const active = rarityFilter === rarity;
            return (
              <button
                key={rarity}
                type="button"
                onClick={() => setRarityFilter(rarity)}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/15 text-white'
                    : `${rMeta.colorText} hover:bg-white/5`
                }`}
              >
                {getRarityName(rarity, lang, rMeta.nameFa)}
              </button>
            );
          })}
        </div>

        {readyToSummonCount > 0 && (
          <button
            type="button"
            onClick={() => setOnlyReady((v) => !v)}
            className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              onlyReady
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-[#0A0F18] border border-emerald-400/35 text-emerald-300'
            }`}
          >
            {tr(lang, `آماده احضار (${readyToSummonCount})`, `Ready (${readyToSummonCount})`)}
          </button>
        )}
      </div>

      {/* Summon Cards Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-6">
        {sortedSummonPool.length === 0 ? (
          <div className="py-12 px-4 rounded-2xl bg-[#101622] border border-white/10 text-center space-y-2 text-xs text-slate-400">
            <Sparkles size={20} className="mx-auto text-cyan-300" aria-hidden="true" />
            <p>
              {tr(
                lang,
                'هیچ قهرمانی با این فیلتر یافت نشد.',
                'No heroes match this filter.'
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setRarityFilter('all');
                setOnlyReady(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold cursor-pointer"
            >
              {tr(lang, 'نمایش همه', 'Show All')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {sortedSummonPool.map((tpl) => {
              const count = genes[tpl.key] || 0;
              const progressPct = Math.min(
                100,
                Math.round((count / Math.max(1, tpl.geneFusionCost)) * 100)
              );
              const canSummon = count >= tpl.geneFusionCost;
              const alreadyOwned = ownedTemplateKeys.has(tpl.key);
              const rMeta = RARITY_META[tpl.rarity];
              const charName = getCharName(tpl, lang);
              const zoomPayload = getTemplateZoomPayload(tpl);

              return (
                <div
                  key={tpl.key}
                  className={`relative overflow-hidden rounded-2xl bg-[#101622] border ${
                    canSummon ? 'border-emerald-400/55' : 'border-white/10'
                  } p-3 flex flex-col justify-between gap-2.5`}
                >
                  <span
                    className="absolute inset-x-0 top-0 h-[3px]"
                    style={{ backgroundColor: rMeta.hex }}
                  />

                  <div className="flex items-center gap-3 pt-0.5">
                    <div className="w-16 h-16 rounded-xl bg-[#0A0F18] p-1 overflow-hidden flex items-end justify-center shrink-0">
                      <FullBodySprite
                        src={tpl.fullBodyUrl}
                        spriteCrop={tpl.spriteCrop}
                        templateKey={tpl.key}
                        nameFa={charName}
                        element={tpl.element}
                        facing="right"
                        zoomable={true}
                        zoomOnClick={true}
                        zoomRarity={tpl.rarity}
                        zoomSubtitleFa={tpl.titleFa}
                        zoomStats={zoomPayload.stats}
                        zoomSkill={zoomPayload.skill}
                        className="w-14 h-14"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="font-extrabold text-sm text-white truncate">
                        {charName}
                      </h3>
                      <div className="text-[11px] text-slate-300 flex items-center gap-1.5 flex-wrap">
                        <span className={`font-bold ${rMeta.colorText}`}>
                          {getRarityName(tpl.rarity, lang, rMeta.nameFa)}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <ElementIcon element={tpl.element} size={11} />
                          <span>{getElementName(tpl.element, lang, ELEMENT_META[tpl.element].nameFa)}</span>
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400">
                          {getRoleName(tpl.role, lang, ROLE_META[tpl.role].nameFa)}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-amber-300/90 truncate">
                        {tpl.uniqueSkill.nameFa}
                      </div>
                    </div>
                  </div>

                  {/* Shard Progress Gauge */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-slate-400 font-sans">
                        {tr(lang, 'نشان موجود', 'Shards')}
                      </span>
                      <span className={`font-extrabold ${canSummon ? 'text-emerald-300' : 'text-cyan-300'}`}>
                        {count} / {tpl.geneFusionCost}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#070B12] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          canSummon ? 'bg-emerald-400' : 'bg-cyan-400'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canSummon}
                    onClick={() => {
                      const newHero = createHeroFromTemplate(
                        tpl,
                        Date.now().toString(36)
                      );
                      soundFx.playFusionSuccess();
                      onSummonHero(newHero, tpl.key, tpl.geneFusionCost);
                      triggerFlashSuccess(
                        tr(
                          lang,
                          `قهرمان «${charName}» با موفقیت احضار شد!`,
                          `Summoned "${charName}"!`
                        ),
                        3200
                      );
                    }}
                    className={`w-full min-h-[38px] py-2 px-4 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                      canSummon
                        ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                        : 'bg-[#182030] text-slate-300'
                    }`}
                  >
                    <UserPlus size={14} aria-hidden="true" />
                    <span className="font-mono-num">
                      {alreadyOwned
                        ? tr(lang, `احضار نسخه تکراری (${tpl.geneFusionCost})`, `Summon Copy (${tpl.geneFusionCost})`)
                        : tr(lang, `احضار قهرمان (${tpl.geneFusionCost})`, `Summon Hero (${tpl.geneFusionCost})`)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
