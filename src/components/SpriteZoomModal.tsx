import { useEffect, useState } from 'react';
import { Flame, Star, Volume2, X, ZoomIn } from 'lucide-react';
import { ELEMENT_META, RARITY_META, hasHeroKeyStrength } from '../data/characters24';
import { hasHeroVoice } from '../data/heroVoiceLines';
import { FacingDirection } from '../data/spriteOrientation';
import {
  ElementType,
  GameLanguage,
  MutationTraits,
  PrimaryStrength,
  RarityType,
  Skill,
  SpriteCropRect,
} from '../types/game';
import { getElementName, getRarityName, tr } from '../utils/i18n';
import { speakHeroVoice } from '../utils/heroVoice';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SkillEmblem } from './SkillEmblem';

export interface SpriteZoomStats {
  hp: number;
  atk: number;
  def: number;
  mp: number;
  attackIntervalSec: number;
  power?: number;
  crit?: number;
  level?: number;
  primaryStrength?: PrimaryStrength;
  secondaryStrength?: PrimaryStrength;
  tertiaryStrength?: PrimaryStrength;
  quaternaryStrength?: PrimaryStrength;
  quinaryStrength?: PrimaryStrength;
  senaryStrength?: PrimaryStrength;
}

export interface SpriteZoomSkill {
  id?: string;
  nameFa: string;
  descriptionFa?: string;
  manaCost: number;
  powerMultiplier: number;
  element?: ElementType;
  kind?: Skill['kind'];
  rarity?: RarityType;
}

export interface SpriteZoomDetail {
  src: string;
  spriteCrop?: SpriteCropRect;
  templateKey?: string;
  chimeraFormId?: string;
  nameFa: string;
  subtitleFa?: string;
  element: ElementType;
  rarity?: RarityType;
  mutationTraits?: MutationTraits;
  facing?: FacingDirection;
  stats?: SpriteZoomStats;
  skill?: SpriteZoomSkill;
}

const ZOOM_EVENT_NAME = 'chimera:open-sprite-zoom';

export function openSpriteZoom(detail: SpriteZoomDetail): void {
  if (typeof window === 'undefined') return;
  soundFx.playUiClick();
  window.dispatchEvent(new CustomEvent<SpriteZoomDetail>(ZOOM_EVENT_NAME, { detail }));
}

interface SpriteZoomModalProps {
  lang: GameLanguage;
}

export function SpriteZoomModal({ lang }: SpriteZoomModalProps) {
  const [detail, setDetail] = useState<SpriteZoomDetail | null>(null);

  useEffect(() => {
    const handleOpen = (e: Event) => {
      const custom = e as CustomEvent<SpriteZoomDetail>;
      if (custom.detail?.src) {
        setDetail(custom.detail);
        if (hasHeroVoice(custom.detail.templateKey)) {
          void speakHeroVoice(custom.detail.templateKey, lang, 'greet', {
            force: true,
          });
        }
      }
    };
    window.addEventListener(ZOOM_EVENT_NAME, handleOpen);
    return () => window.removeEventListener(ZOOM_EVENT_NAME, handleOpen);
  }, [lang]);

  useEffect(() => {
    if (!detail) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetail(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detail]);

  if (!detail) return null;

  const elemMeta = ELEMENT_META[detail.element];
  const rarityMeta = detail.rarity ? RARITY_META[detail.rarity] : null;
  const hasStats = Boolean(detail.stats);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={detail.nameFa}
      onClick={() => setDetail(null)}
      className="fixed inset-0 z-[120] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-[fadeIn_140ms_ease-out]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={() => setDetail(null)}
        className="relative max-w-md w-full max-h-[92dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#131B2E] via-[#0C1220] to-[#080C15] border border-white/15 p-4 sm:p-5 shadow-2xl flex flex-col items-center text-center gap-2.5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full blur-3xl opacity-25"
          style={{
            background: `radial-gradient(circle, ${elemMeta.hex}, transparent 70%)`,
          }}
        />

        {hasHeroVoice(detail.templateKey) && (
          <button
            type="button"
            onClick={() =>
              void speakHeroVoice(detail.templateKey, lang, 'greet', {
                force: true,
              })
            }
            aria-label={tr(lang, 'پخش صدای قهرمان', 'Play hero voice')}
            className="absolute top-3 start-3 z-20 w-8 h-8 rounded-full bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Volume2 size={15} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setDetail(null)}
          aria-label={tr(lang, 'بستن تصویر بزرگ', 'Close preview')}
          className="absolute top-3 end-3 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-slate-300">
          <ElementIcon element={detail.element} size={13} />
          <span>{getElementName(detail.element, lang, elemMeta.nameFa)}</span>
          {detail.rarity && rarityMeta && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className={rarityMeta.colorText}>
                {getRarityName(detail.rarity, lang, rarityMeta.nameFa)}
              </span>
            </>
          )}
          {detail.stats && typeof detail.stats.level === 'number' && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-num text-amber-300">
                Lv.{detail.stats.level}
              </span>
            </>
          )}
        </div>

        <div
          className={`relative z-10 flex items-center justify-center rounded-2xl bg-[#070B13]/85 border border-white/10 p-2.5 shadow-inner ${
            hasStats
              ? 'w-36 h-36 sm:w-52 sm:h-52 short-h:w-28 short-h:h-28'
              : 'w-52 h-52 sm:w-72 sm:h-72 short-h:w-36 short-h:h-36'
          }`}
        >
          <FullBodySprite
            src={detail.src}
            spriteCrop={detail.spriteCrop}
            templateKey={detail.templateKey}
            chimeraFormId={detail.chimeraFormId}
            nameFa={detail.nameFa}
            element={detail.element}
            mutationTraits={detail.mutationTraits}
            facing={detail.facing || 'right'}
            zoomable={false}
            className={
              hasStats
                ? 'w-32 h-32 sm:w-44 sm:h-44 short-h:w-24 short-h:h-24'
                : 'w-44 h-44 sm:w-64 sm:h-64 short-h:w-32 short-h:h-32'
            }
          />
        </div>

        <div className="relative z-10 space-y-1 w-full">
          <h3 className="text-base sm:text-lg font-extrabold text-amber-200 leading-tight">
            {detail.nameFa}
          </h3>
          {detail.subtitleFa && (
            <p className="text-xs text-slate-300">{detail.subtitleFa}</p>
          )}
        </div>

        {detail.stats && (
          <div className="relative z-10 w-full grid grid-cols-3 gap-1.5 font-mono-num pt-0.5">
            {(
              [
                {
                  label: tr(lang, 'جان', 'HP'),
                  value: detail.stats.hp.toLocaleString('en-US'),
                  color: 'text-emerald-400',
                  potKey: 'hp' as PrimaryStrength,
                },
                {
                  label: tr(lang, 'حمله', 'ATK'),
                  value: detail.stats.atk.toLocaleString('en-US'),
                  color: 'text-orange-400',
                  potKey: 'atk' as PrimaryStrength,
                },
                {
                  label: tr(lang, 'دفاع', 'DEF'),
                  value: detail.stats.def.toLocaleString('en-US'),
                  color: 'text-cyan-300',
                  potKey: 'def' as PrimaryStrength,
                },
                {
                  label: tr(lang, 'مانا', 'MP'),
                  value: detail.stats.mp.toLocaleString('en-US'),
                  color: 'text-sky-300',
                  potKey: 'mp' as PrimaryStrength,
                },
                {
                  label: tr(lang, 'سرعت ضربه', 'SPD'),
                  value: `${detail.stats.attackIntervalSec}s`,
                  color: 'text-amber-300',
                  potKey: 'spd' as PrimaryStrength,
                },
                ...(typeof detail.stats.crit === 'number' &&
                detail.stats.primaryStrength &&
                hasHeroKeyStrength(
                  {
                    primaryStrength: detail.stats.primaryStrength,
                    secondaryStrength: detail.stats.secondaryStrength,
                    tertiaryStrength: detail.stats.tertiaryStrength,
                    quaternaryStrength: detail.stats.quaternaryStrength,
                    quinaryStrength: detail.stats.quinaryStrength,
                    senaryStrength: detail.stats.senaryStrength,
                  },
                  'crit'
                )
                  ? [
                      {
                        label: tr(lang, 'کریتیکال', 'CRIT'),
                        value: `${detail.stats.crit}%`,
                        color: 'text-rose-300',
                        potKey: 'crit' as PrimaryStrength,
                      },
                      ...(typeof detail.stats.power === 'number'
                        ? [
                            {
                              label: tr(lang, 'قدرت کل', 'POWER'),
                              value: detail.stats.power.toLocaleString('en-US'),
                              color: 'text-amber-200',
                              potKey: undefined,
                            },
                          ]
                        : []),
                    ]
                  : typeof detail.stats.power === 'number'
                  ? [
                      {
                        label: tr(lang, 'قدرت کل', 'POWER'),
                        value: detail.stats.power.toLocaleString('en-US'),
                        color: 'text-amber-200',
                        potKey: undefined,
                      },
                    ]
                  : typeof detail.stats.crit === 'number'
                  ? [
                      {
                        label: tr(lang, 'کریتیکال', 'CRIT'),
                        value: `${detail.stats.crit}%`,
                        color: 'text-rose-300',
                        potKey: 'crit' as PrimaryStrength,
                      },
                    ]
                  : []),
              ] as Array<{
                label: string;
                value: string;
                color: string;
                potKey?: PrimaryStrength;
              }>
            ).map((stat) => {
              const isPotential = Boolean(
                stat.potKey &&
                  detail.stats?.primaryStrength &&
                  hasHeroKeyStrength(
                    {
                      primaryStrength: detail.stats.primaryStrength,
                      secondaryStrength: detail.stats.secondaryStrength,
                      tertiaryStrength: detail.stats.tertiaryStrength,
                      quaternaryStrength: detail.stats.quaternaryStrength,
                      quinaryStrength: detail.stats.quinaryStrength,
                      senaryStrength: detail.stats.senaryStrength,
                    },
                    stat.potKey
                  )
              );
              return (
                <div
                  key={stat.label}
                  className={`rounded-xl px-2 py-1.5 text-center border ${
                    isPotential
                      ? 'bg-emerald-950/30 border-emerald-400/45 shadow-[0_0_12px_rgba(16,185,129,0.12)]'
                      : 'bg-[#070B13]/90 border-white/10'
                  }`}
                >
                  <div className="text-[10px] text-slate-300 font-sans flex items-center justify-center gap-1">
                    <span>{stat.label}</span>
                    {isPotential && (
                      <span className="px-1 py-px rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[8.5px] font-extrabold leading-none inline-flex items-center gap-0.5">
                        <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>{tr(lang, 'شاخص', 'Key')}</span>
                      </span>
                    )}
                  </div>
                  <div
                    dir="ltr"
                    className={`text-xs sm:text-sm font-extrabold tabular-nums mt-0.5 ${stat.color}`}
                  >
                    {stat.value}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {detail.skill && (
          <div className="relative z-10 w-full rounded-xl bg-[#090E18]/95 border border-amber-400/25 p-2.5 text-start flex items-start gap-2.5">
            <SkillEmblem
              skillId={detail.skill.id || 'default'}
              element={detail.skill.element || detail.element}
              kind={detail.skill.kind}
              rarity={detail.skill.rarity || detail.rarity}
              size="sm"
              className="mt-0.5"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-extrabold text-amber-300 flex items-center gap-1 min-w-0 truncate">
                  <Flame size={12} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{detail.skill.nameFa}</span>
                </span>
                <span
                  dir="ltr"
                  className="font-mono-num text-[10.5px] font-bold text-sky-300 shrink-0"
                >
                  {detail.skill.manaCost} MP · ×{detail.skill.powerMultiplier}
                </span>
              </div>
              {detail.skill.descriptionFa && (
                <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                  {detail.skill.descriptionFa}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="relative z-10 pt-0.5 flex items-center justify-center gap-1.5 text-[10.5px] text-slate-400">
          <ZoomIn size={12} aria-hidden="true" />
          <span>
            {tr(
              lang,
              'برای بستن، بیرون کادر یا روی ضربدر بزنید',
              'Tap outside or press Esc to close'
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
