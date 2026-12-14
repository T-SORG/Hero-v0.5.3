import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Gem,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Star,
  Swords,
  Timer,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import {
  CAMPAIGN_STAGES,
  CHARACTER_MAP,
  ELEMENT_META,
  ROLE_META,
  STRENGTH_META,
  formatKeyCountBadge,
  getHeroKeyStrengths,
  hasHeroKeyStrength,
} from '../data/characters24';
import { ExactFusionDef, resolveChimeraById } from '../data/chimeraCatalog';
import {
  CampaignStage,
  CharacterTemplate,
  GameLanguage,
  GameSaveState,
  Skill,
} from '../types/game';
import { createFusedUniqueSkill } from '../utils/fusionEngine';
import {
  getCharName,
  getElementName,
  getRoleName,
  getStageInfo,
  tr,
} from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SkillEmblem } from './SkillEmblem';

interface BossGuideModalProps {
  save: GameSaveState;
  lang: GameLanguage;
  onRecruitBoss?: (bossKey: string) => boolean;
  onClose: () => void;
}

interface BossCodexEntry {
  bossNumber: number;
  stage: CampaignStage;
  tpl: CharacterTemplate;
  chimera?: ExactFusionDef;
  displayNameFa: string;
  displayNameEn: string;
  hp: number;
  atk: number;
  def: number;
  crit: number;
  intervalSec: number;
  dropChance: number;
  scaleMult: number;
  waveCount: number;
  finalWaveEnemyCount: number;
  skill: Skill;
  reached: boolean;
  defeated: boolean;
  ownedInRoster: boolean;
}

const ROLE_EN_FALLBACK: Record<string, string> = {
  vanguard: 'Vanguard',
  striker: 'Striker',
  tactician: 'Tactician',
  mystic: 'Mystic',
};

export function buildBossCodexEntries(save: GameSaveState): BossCodexEntry[] {
  const clearedSet = new Set(save.clearedStageIds || []);
  const bossStages = CAMPAIGN_STAGES.filter(
    (st) => st.isBossStage || st.order % 5 === 0
  );

  return bossStages.map((stage, idx) => {
    const finalWave = stage.waves[stage.waves.length - 1] || [];
    const bossSpawn =
      finalWave.find((sp) => sp.isBoss) ||
      finalWave[0] || {
        templateKey: 'basalt_golem',
        scaleMult: 1,
        position: 'front' as const,
      };

    const tpl = CHARACTER_MAP[bossSpawn.templateKey] || CHARACTER_MAP.basalt_golem;
    const chimera =
      (bossSpawn.chimeraFormId
        ? resolveChimeraById(bossSpawn.chimeraFormId)
        : undefined) || undefined;
    const ov = save.characterOverrides[tpl.key];

    const hp = Math.round((ov?.hp ?? tpl.baseStats.hp) * bossSpawn.scaleMult);
    const atk = Math.round((ov?.atk ?? tpl.baseStats.atk) * bossSpawn.scaleMult);
    const def = Math.round(tpl.baseStats.def * bossSpawn.scaleMult);
    const intervalSec = ov?.attackIntervalSec ?? tpl.attackIntervalSec;
    const dropChance = ov?.geneDropChance ?? tpl.geneDropChance;
    const skill = chimera ? createFusedUniqueSkill(chimera) : tpl.uniqueSkill;

    const prevStageId = `stage-${stage.order - 1}`;
    const defeated = clearedSet.has(stage.id);
    const reached = stage.order === 1 || defeated || clearedSet.has(prevStageId);

    const displayNameFa = ov?.nameFa || chimera?.nameFa || tpl.nameFa;
    const donorTpl = chimera ? CHARACTER_MAP[chimera.donorKey] : undefined;
    const displayNameEn = chimera
      ? `${getCharName(tpl, 'en')} × ${donorTpl ? getCharName(donorTpl, 'en') : chimera.donorKey}`
      : getCharName(tpl, 'en');

    const ownedInRoster = save.roster.some((h) => h.templateKey === tpl.key);

    return {
      bossNumber: idx + 1,
      stage,
      tpl,
      chimera,
      displayNameFa,
      displayNameEn,
      hp,
      atk,
      def,
      crit: tpl.baseStats.crit,
      intervalSec,
      dropChance,
      scaleMult: bossSpawn.scaleMult,
      waveCount: stage.waves.length,
      finalWaveEnemyCount: finalWave.length,
      skill,
      reached,
      defeated,
      ownedInRoster,
    };
  });
}

export function BossGuideModal({
  save,
  lang,
  onRecruitBoss,
  onClose,
}: BossGuideModalProps) {
  const entries = useMemo(() => buildBossCodexEntries(save), [save]);
  const defaultIdx = useMemo(() => {
    const frontierIdx = entries.findIndex((e) => e.reached && !e.defeated);
    if (frontierIdx >= 0) return frontierIdx;
    const lastReached = [...entries].reverse().findIndex((e) => e.reached);
    if (lastReached >= 0) return entries.length - 1 - lastReached;
    return 0;
  }, [entries]);

  const [selectedBossNumber, setSelectedBossNumber] = useState<number>(
    entries[defaultIdx]?.bossNumber || 1
  );

  const selectedEntry =
    entries.find((e) => e.bossNumber === selectedBossNumber) || entries[0];

  const reachedCount = entries.filter((e) => e.reached).length;
  const defeatedCount = entries.filter((e) => e.defeated).length;

  const sInfo = getStageInfo(selectedEntry.stage, lang);
  const elMeta = ELEMENT_META[selectedEntry.tpl.element];
  const roleMeta = ROLE_META[selectedEntry.tpl.role];
  const elLabel = getElementName(selectedEntry.tpl.element, lang, elMeta.nameFa);
  const roleLabel = getRoleName(
    selectedEntry.tpl.role,
    lang,
    roleMeta?.nameFa || ROLE_EN_FALLBACK[selectedEntry.tpl.role]
  );

  return (
    <div
      dir={lang === 'en' ? 'ltr' : 'rtl'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-[#111623] border border-amber-400/35 p-3.5 sm:p-5 space-y-3.5 shadow-2xl max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <BookOpen size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {tr(lang, 'کتاب راهنمای باس‌های قلمرو', 'Realm Boss Guidebook')}
                </h2>
                <span dir="ltr" className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-[11px] font-mono-num font-bold text-amber-300">
                  {tr(
                    lang,
                    `${reachedCount}/${entries.length} کشف‌شده · ${defeatedCount}/${entries.length} شکست‌خورده`,
                    `${reachedCount}/${entries.length} Revealed · ${defeatedCount}/${entries.length} Defeated`
                  )}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {tr(
                  lang,
                  `مشاهده ظاهر، مهارت و آمار کامل هر ${entries.length} باس قلمرو (پس از شکست هر باس، کارت آن به‌صورت خودکار به کلکسیون شما اضافه می‌شود).`,
                  `Inspect the full appearance, skill, and combat stats of all ${entries.length} Realm Bosses (defeated bosses are automatically added to your cards).`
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

        {/* Main Body: Scrollable 8-Boss Selector + Selected Boss Inspector */}
        <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 gap-3 overflow-y-auto md:overflow-hidden vsync-scroll">
          {/* Left / Top: All Realm Boss Cards (Right-side bosses moved left, left-side moved right) */}
          <div
            dir={lang === 'en' ? 'rtl' : 'ltr'}
            className="md:col-span-5 md:h-full md:overflow-y-auto md:pl-1 grid grid-cols-2 gap-2 content-start shrink-0 pb-1 min-w-0 vsync-scroll"
          >
            {entries.map((entry) => {
              const active = entry.bossNumber === selectedEntry.bossNumber;
              const stageInfo = getStageInfo(entry.stage, lang);
              const bossName =
                lang === 'en' ? entry.displayNameEn : entry.displayNameFa;

              return (
                <button
                  key={entry.stage.id}
                  dir={lang === 'en' ? 'ltr' : 'rtl'}
                  type="button"
                  onClick={() => setSelectedBossNumber(entry.bossNumber)}
                  className={`relative rounded-xl border p-2 flex flex-col items-center text-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#1E263B] to-[#131929] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                      : 'bg-[#0D121D] border-white/10 hover:border-amber-400/45'
                  }`}
                >
                  {/* Top Stage & Status Strip */}
                  <div className="w-full flex items-center justify-between gap-1 text-[9.5px] font-mono-num">
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold ${
                        entry.reached
                          ? 'bg-rose-500/20 text-rose-200 border border-rose-400/35'
                          : 'bg-slate-800/80 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {tr(lang, `مرحله ${entry.stage.order}`, `St ${entry.stage.order}`)}
                    </span>
                    {entry.defeated ? (
                      <CheckCircle2
                        size={13}
                        className="text-emerald-400 shrink-0"
                        aria-label={tr(lang, 'شکست‌خورده', 'Defeated')}
                      />
                    ) : entry.reached ? (
                      <Crown
                        size={13}
                        className="text-amber-300 shrink-0"
                        aria-label={tr(lang, 'در دسترس', 'Available')}
                      />
                    ) : (
                      <Lock
                        size={12}
                        className="text-slate-400 shrink-0"
                        aria-label={tr(lang, 'مرحله پیش‌رو', 'Upcoming Stage')}
                      />
                    )}
                  </div>

                  {/* Full-Color Boss Sprite */}
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
                    <FullBodySprite
                      src={entry.chimera?.fullBodyUrl || entry.tpl.fullBodyUrl}
                      spriteCrop={entry.chimera?.spriteCrop || entry.tpl.spriteCrop}
                      templateKey={entry.tpl.key}
                      chimeraFormId={entry.chimera?.id}
                      nameFa={bossName}
                      element={entry.tpl.element}
                      mutationTraits={
                        entry.chimera
                          ? { chimeraFormId: entry.chimera.id, infusedGeneKeys: [] }
                          : undefined
                      }
                      facing="left"
                      zoomable={false}
                      className="w-16 h-16 sm:w-20 sm:h-20"
                    />
                  </div>

                  <div className="w-full space-y-0.5">
                    <div className="text-[11px] font-extrabold truncate text-white">
                      {bossName}
                    </div>
                    <div className="text-[9.5px] text-slate-400 truncate">
                      {stageInfo.region}
                    </div>
                    {entry.reached ? (
                      <div className="text-[9.5px] font-mono-num text-amber-300/90 pt-0.5">
                        {`HP ${entry.hp.toLocaleString('en-US')} · ATK ${entry.atk.toLocaleString('en-US')}`}
                      </div>
                    ) : (
                      <div className="text-[9.5px] text-slate-500 pt-0.5 flex items-center justify-center gap-1">
                        <Lock size={9} aria-hidden="true" />
                        <span>{tr(lang, 'آمار مخفی', 'Stats Hidden')}</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Detailed Boss Spotlight Panel */}
          <div className="md:col-span-7 md:h-full md:overflow-y-auto rounded-2xl bg-[#0D121D] border border-white/10 p-3 sm:p-4 space-y-3.5 min-w-0 vsync-scroll">
            {/* Boss Spotlight Visual Banner */}
            <div className="relative rounded-xl border p-3 sm:p-4 flex flex-col sm:flex-row items-center gap-3.5 overflow-hidden bg-gradient-to-br from-[#171E31] via-[#121826] to-[#1A1320] border-amber-400/35">
              {/* Soft Ambient Radial Highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-25"
                style={{
                  background: `radial-gradient(circle, ${elMeta.hex} 0%, transparent 70%)`,
                }}
              />

              {/* Large Boss Sprite (Always Full Color & Zoomable) */}
              <div className="relative w-24 h-24 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center rounded-xl bg-[#090C14]/80 border border-white/10">
                <FullBodySprite
                  src={
                    selectedEntry.chimera?.fullBodyUrl ||
                    selectedEntry.tpl.fullBodyUrl
                  }
                  spriteCrop={
                    selectedEntry.chimera?.spriteCrop ||
                    selectedEntry.tpl.spriteCrop
                  }
                  templateKey={selectedEntry.tpl.key}
                  chimeraFormId={selectedEntry.chimera?.id}
                  nameFa={
                    lang === 'en'
                      ? selectedEntry.displayNameEn
                      : selectedEntry.displayNameFa
                  }
                  element={selectedEntry.tpl.element}
                  mutationTraits={
                    selectedEntry.chimera
                      ? {
                          chimeraFormId: selectedEntry.chimera.id,
                          infusedGeneKeys: [],
                        }
                      : undefined
                  }
                  facing="left"
                  zoomable={selectedEntry.reached}
                  zoomOnClick={selectedEntry.reached}
                  zoomRarity={selectedEntry.reached ? selectedEntry.tpl.rarity : undefined}
                  zoomSubtitleFa={
                    selectedEntry.reached
                      ? `${sInfo.region} · ${tr(
                          lang,
                          `مرحله ${selectedEntry.stage.order}`,
                          `Stage ${selectedEntry.stage.order}`
                        )}`
                      : undefined
                  }
                  zoomStats={
                    selectedEntry.reached
                      ? {
                          hp: selectedEntry.hp,
                          atk: selectedEntry.atk,
                          def: selectedEntry.def,
                          mp: selectedEntry.tpl.baseStats.mp,
                          attackIntervalSec: selectedEntry.intervalSec,
                          crit: selectedEntry.crit,
                          primaryStrength: selectedEntry.tpl.primaryStrength,
                          secondaryStrength: selectedEntry.tpl.secondaryStrength,
                          tertiaryStrength: selectedEntry.tpl.tertiaryStrength,
                          quaternaryStrength: selectedEntry.tpl.quaternaryStrength,
                          quinaryStrength: selectedEntry.tpl.quinaryStrength,
                          senaryStrength: selectedEntry.tpl.senaryStrength,
                        }
                      : undefined
                  }
                  zoomSkill={
                    selectedEntry.reached
                      ? {
                          id: selectedEntry.skill.id,
                          nameFa: selectedEntry.skill.nameFa,
                          descriptionFa: selectedEntry.skill.descriptionFa,
                          manaCost: selectedEntry.skill.manaCost,
                          powerMultiplier: selectedEntry.skill.powerMultiplier,
                          element: selectedEntry.skill.element,
                          kind: selectedEntry.skill.kind,
                          rarity: selectedEntry.tpl.rarity,
                        }
                      : undefined
                  }
                  className="w-22 h-22 sm:w-28 sm:h-28"
                />
              </div>

              {/* Boss Title & Status Summary */}
              <div className="flex-1 min-w-0 text-center sm:text-start space-y-1.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[10.5px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 font-mono-num flex items-center gap-1">
                    <Crown size={11} aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `باس ${selectedEntry.bossNumber} · مرحله ${selectedEntry.stage.order}`,
                        `Boss ${selectedEntry.bossNumber} · Stage ${selectedEntry.stage.order}`
                      )}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#0A0E17] border border-white/10 text-slate-300">
                    {sInfo.region}
                  </span>
                  {selectedEntry.defeated ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                      {tr(lang, 'شکست داده شده', 'Defeated')}
                    </span>
                  ) : !selectedEntry.reached ? (
                    <span className="px-2 py-0.5 rounded bg-slate-800/75 border border-slate-600/50 text-slate-300 inline-flex items-center gap-1">
                      <Lock size={10} aria-hidden="true" />
                      <span>
                        {tr(
                          lang,
                          `مرحله ${selectedEntry.stage.order - 1} برای نبرد نیاز است`,
                          `Clear St ${selectedEntry.stage.order - 1} to Battle`
                        )}
                      </span>
                    </span>
                  ) : null}
                </div>

                <h3 className="text-lg sm:text-xl font-black text-white">
                  {lang === 'en'
                    ? selectedEntry.displayNameEn
                    : selectedEntry.displayNameFa}
                </h3>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-bold ${elMeta.colorText}`}
                  >
                    <ElementIcon element={selectedEntry.tpl.element} size={13} />
                    <span>{elLabel}</span>
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-cyan-300 font-bold">{roleLabel}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300">
                    {lang === 'en'
                      ? selectedEntry.tpl.grantTrait.labelFa
                      : selectedEntry.chimera?.descriptionFa || selectedEntry.tpl.titleFa}
                  </span>
                </div>
                {selectedEntry.reached ? (
                  (() => {
                    const bossKeys = getHeroKeyStrengths(selectedEntry.tpl);
                    return (
                      <div className="text-[11px] text-slate-300 flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                        <span>{tr(lang, 'پتانسیل شاخص:', 'Key Potential:')}</span>
                        <strong className="text-emerald-300">
                          {bossKeys
                            .map((k) =>
                              lang === 'en' ? STRENGTH_META[k].nameEn : STRENGTH_META[k].nameFa
                            )
                            .join(' + ')}
                        </strong>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-extrabold leading-none inline-flex items-center gap-0.5">
                          <Star size={9} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                          <span>{formatKeyCountBadge(bossKeys.length, lang)}</span>
                        </span>
                      </div>
                    );
                  })()
                ) : (
                  <div className="text-[11px] text-slate-400 flex items-center justify-center sm:justify-start gap-1.5">
                    <Lock size={11} className="text-slate-400 shrink-0" aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        'پتانسیل شاخص و آمار تا رسیدن به این مرحله مخفی است.',
                        'Key stats & strengths stay hidden until you reach this stage.'
                      )}
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-slate-300 leading-relaxed pt-0.5">
                  {sInfo.desc}
                </p>
                {selectedEntry.defeated && (
                  <div className="pt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    {selectedEntry.ownedInRoster ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-extrabold">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>
                          {tr(lang, 'در کارت‌های شما موجود است ✓', 'In Your Hero Cards ✓')}
                        </span>
                      </span>
                    ) : onRecruitBoss ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (onRecruitBoss(selectedEntry.tpl.key)) {
                            soundFx.playQuestClaim();
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 text-[11px] font-black shadow-lg cursor-pointer"
                      >
                        <UserPlus size={13} aria-hidden="true" />
                        <span>
                          {tr(lang, 'افزودن باس به کارت‌های من', 'Add Boss to My Cards')}
                        </span>
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {!selectedEntry.reached ? (
              <div className="rounded-xl bg-[#090D16] border border-slate-700/60 p-5 sm:p-6 text-center space-y-2.5">
                <div className="w-11 h-11 mx-auto rounded-full bg-slate-800/80 border border-slate-600/50 flex items-center justify-center text-amber-300">
                  <Lock size={20} aria-hidden="true" />
                </div>
                <div className="text-sm font-extrabold text-white">
                  {tr(
                    lang,
                    'آمار و مهارت‌های باس هنوز باز نشده است',
                    'Boss Stats & Combat Intel Locked'
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                  {tr(
                    lang,
                    `برای مشاهده آمار دقیق مبارزه (جان، حمله، دفاع، مانا، کریت، سرعت)، پتانسیل شاخص، مهارت ویژه و نقطه ضعف این باس، ابتدا مرحله ${selectedEntry.stage.order - 1} را فتح کنید و به مرحله ${selectedEntry.stage.order} برسید.`,
                    `Clear Stage ${selectedEntry.stage.order - 1} and reach Stage ${selectedEntry.stage.order} to reveal this boss's exact HP, ATK, DEF, MP, Crit, Speed, Key Strengths, Signature Skill, and Weakness.`
                  )}
                </p>
              </div>
            ) : (
              <>
                {/* Exact Combat Stats Grid */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                      <Swords size={14} aria-hidden="true" />
                      <span>
                        {tr(lang, 'آمار دقیق نبرد باس', 'Exact Boss Combat Stats')}
                      </span>
                    </div>
                    <div className="text-[10.5px] font-mono-num text-violet-300 flex items-center gap-1 px-2 py-0.5 rounded bg-[#090D16] border border-violet-400/25">
                      <Zap size={11} className="text-violet-400" aria-hidden="true" />
                      <span className="font-sans">{tr(lang, 'قدرت تیم پیشنهادی:', 'Rec. Power:')}</span>
                      <span className="font-extrabold">
                        {selectedEntry.stage.recommendedPower.toLocaleString('en-US')}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-num">
                    {(() => {
                      const isHpKey = hasHeroKeyStrength(selectedEntry.tpl, 'hp');
                      const isAtkKey = hasHeroKeyStrength(selectedEntry.tpl, 'atk');
                      const isDefKey = hasHeroKeyStrength(selectedEntry.tpl, 'def');
                      const isMpKey = hasHeroKeyStrength(selectedEntry.tpl, 'mp');
                      const isCritKey = hasHeroKeyStrength(selectedEntry.tpl, 'crit');
                      const isSpdKey = hasHeroKeyStrength(selectedEntry.tpl, 'spd');
                      const keyBadge = (
                        <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[8.5px] font-extrabold leading-none inline-flex items-center gap-0.5">
                          <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                          <span>{tr(lang, 'شاخص', 'Key')}</span>
                        </span>
                      );
                      return (
                        <>
                    <div
                      className={`p-2.5 rounded-xl border ${
                        isHpKey
                          ? 'bg-emerald-950/30 border-emerald-400/45'
                          : 'bg-[#090D16] border-white/10'
                      }`}
                    >
                      <div className="text-[10px] text-slate-300 flex items-center justify-between gap-1 font-sans">
                        <span className="flex items-center gap-1">
                          <Heart size={11} className="text-emerald-400" aria-hidden="true" />
                          <span>{tr(lang, 'جان (HP)', 'Health (HP)')}</span>
                        </span>
                        {isHpKey && keyBadge}
                      </div>
                      <div className="text-sm font-black text-emerald-300 mt-0.5">
                        {selectedEntry.hp.toLocaleString('en-US')}
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-xl border ${
                        isAtkKey
                          ? 'bg-emerald-950/30 border-emerald-400/45'
                          : 'bg-[#090D16] border-white/10'
                      }`}
                    >
                      <div className="text-[10px] text-slate-300 flex items-center justify-between gap-1 font-sans">
                        <span className="flex items-center gap-1">
                          <Swords size={11} className="text-rose-400" aria-hidden="true" />
                          <span>{tr(lang, 'قدرت حمله (ATK)', 'Attack (ATK)')}</span>
                        </span>
                        {isAtkKey && keyBadge}
                      </div>
                      <div className="text-sm font-black text-rose-300 mt-0.5">
                        {selectedEntry.atk.toLocaleString('en-US')}
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-xl border ${
                        isDefKey
                          ? 'bg-emerald-950/30 border-emerald-400/45'
                          : 'bg-[#090D16] border-white/10'
                      }`}
                    >
                      <div className="text-[10px] text-slate-300 flex items-center justify-between gap-1 font-sans">
                        <span className="flex items-center gap-1">
                          <Shield size={11} className="text-sky-400" aria-hidden="true" />
                          <span>{tr(lang, 'دفاع (DEF)', 'Defense (DEF)')}</span>
                        </span>
                        {isDefKey && keyBadge}
                      </div>
                      <div className="text-sm font-black text-sky-300 mt-0.5">
                        {selectedEntry.def.toLocaleString('en-US')}
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-xl border ${
                        isMpKey
                          ? 'bg-emerald-950/30 border-emerald-400/45'
                          : 'bg-[#090D16] border-white/10'
                      }`}
                    >
                      <div className="text-[10px] text-slate-300 flex items-center justify-between gap-1 font-sans">
                        <span className="flex items-center gap-1">
                          <Sparkles size={11} className="text-sky-300" aria-hidden="true" />
                          <span>{tr(lang, 'مانا (MP)', 'Mana (MP)')}</span>
                        </span>
                        {isMpKey && keyBadge}
                      </div>
                      <div className="text-sm font-black text-sky-300 mt-0.5">
                        {selectedEntry.tpl.baseStats.mp.toLocaleString('en-US')}
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-xl border ${
                        isCritKey
                          ? 'bg-emerald-950/30 border-emerald-400/45'
                          : 'bg-[#090D16] border-white/10'
                      }`}
                    >
                      <div className="text-[10px] text-slate-300 flex items-center justify-between gap-1 font-sans">
                        <span className="flex items-center gap-1">
                          <Flame size={11} className="text-amber-400" aria-hidden="true" />
                          <span>{tr(lang, 'شانس ضربه مرگبار', 'Crit Chance')}</span>
                        </span>
                        {isCritKey && keyBadge}
                      </div>
                      <div className="text-sm font-black text-amber-300 mt-0.5">
                        {selectedEntry.crit}%
                      </div>
                    </div>

                    <div
                      className={`p-2.5 rounded-xl border ${
                        isSpdKey
                          ? 'bg-emerald-950/30 border-emerald-400/45'
                          : 'bg-[#090D16] border-white/10'
                      }`}
                    >
                      <div className="text-[10px] text-slate-300 flex items-center justify-between gap-1 font-sans">
                        <span className="flex items-center gap-1">
                          <Timer size={11} className="text-cyan-400" aria-hidden="true" />
                          <span>{tr(lang, 'فاصله هر حمله', 'Attack Speed')}</span>
                        </span>
                        {isSpdKey && keyBadge}
                      </div>
                      <div className="text-sm font-black text-cyan-300 mt-0.5">
                        {selectedEntry.intervalSec}s
                      </div>
                    </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Boss Signature Skill */}
                <div className="p-3 rounded-xl bg-[#090D16] border border-amber-400/25 flex items-start gap-2.5">
                  <SkillEmblem
                    skillId={selectedEntry.skill.id}
                    element={selectedEntry.skill.element}
                    kind={selectedEntry.skill.kind}
                    rarity={selectedEntry.tpl.rarity}
                    size="sm"
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5 min-w-0">
                        <Sparkles size={13} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {tr(lang, 'مهارت ویژه باس:', 'Boss Signature Skill:')} {selectedEntry.skill.nameFa}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 shrink-0">
                        ×{selectedEntry.skill.powerMultiplier} DMG · {selectedEntry.skill.cooldownSec}s
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {selectedEntry.skill.descriptionFa}
                    </p>
                  </div>
                </div>

                {/* Stage Formation & Victory Rewards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#090D16] border border-white/10 space-y-1">
                    <div className="text-[10.5px] font-bold text-cyan-300">
                      {tr(lang, 'ترکیب نبرد و ضعف عنصری', 'Battle & Elemental Intel')}
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono-num">
                      {tr(
                        lang,
                        `${selectedEntry.waveCount} موج · ${selectedEntry.finalWaveEnemyCount} دشمن در موج باس · ضریب ×${selectedEntry.scaleMult}`,
                        `${selectedEntry.waveCount} Waves · ${selectedEntry.finalWaveEnemyCount} Final Wave Units · ×${selectedEntry.scaleMult}`
                      )}
                    </div>
                    <div className="text-[11px] text-emerald-300">
                      {tr(lang, 'نقطه ضعف باس:', 'Boss Weak To:')}{' '}
                      <span className="font-bold">
                        {getElementName(
                          elMeta.weakAgainst,
                          lang,
                          ELEMENT_META[elMeta.weakAgainst].nameFa
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#090D16] border border-white/10 space-y-1">
                    <div className="text-[10.5px] font-bold text-amber-300">
                      {tr(lang, 'جایزه فتح مرحله و دراپ نشان', 'Victory Rewards & Shard Drop')}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px]">
                      <span className="text-amber-200 flex items-center gap-1">
                        <Coins size={11} className="text-amber-300" aria-hidden="true" />
                        +{selectedEntry.stage.rewards.coins.toLocaleString('en-US')}
                      </span>
                      <span className="text-sky-200 flex items-center gap-1">
                        <Gem size={11} className="text-sky-300" aria-hidden="true" />
                        +{selectedEntry.stage.rewards.gems.toLocaleString('en-US')}
                      </span>
                      <span className="text-cyan-300">
                        {tr(lang, `شانس نشان: ${selectedEntry.dropChance}%`, `Shard Drop: ${selectedEntry.dropChance}%`)}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
