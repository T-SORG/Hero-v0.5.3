import {
  Crown,
  Layers,
  Pickaxe,
  Shield,
  ShoppingBag,
  Swords,
  UserPlus,
  Wand2,
  Zap,
} from 'lucide-react';
import { GameLanguage } from '../types/game';
import { tr } from '../utils/i18n';
import type { GameView } from './TownHub';

interface BottomNavBarProps {
  activeView: GameView;
  lang: GameLanguage;
  ascendReadyCount: number;
  summonReadyCount: number;
  readyFusionCount?: number;
  purchasedSkillsCount?: number;
  remainingMineRuns?: number;
  clanSlotsLabel: string;
  onSelectView: (view: GameView) => void;
}

export function BottomNavBar({
  activeView,
  lang,
  ascendReadyCount,
  summonReadyCount,
  readyFusionCount = 0,
  purchasedSkillsCount = 0,
  remainingMineRuns = 2,
  clanSlotsLabel,
  onSelectView,
}: BottomNavBarProps) {
  const labBadge = ascendReadyCount + readyFusionCount;
  const heroReadyBadge = ascendReadyCount + readyFusionCount;

  // RTL order (index 0 = rightmost tab):
  // Guild (soon) | Skills | Summon (next to Lab) | Lab (Chimera) | Battle (center) | Mine | Cards | Barracks | Store
  const tabs: {
    id: GameView;
    label: string;
    mobileLabel?: string;
    icon: typeof Swords;
    isCenter?: boolean;
    badge?: string | number;
    soonTag?: string;
    accentClass: string;
  }[] = [
    {
      id: 'guild',
      label: tr(lang, 'کلن آنلاین', 'Clan'),
      mobileLabel: tr(lang, 'کلن', 'Clan'),
      icon: Crown,
      soonTag: tr(lang, 'زودی', 'Soon'),
      accentClass: 'from-sky-500/25 to-sky-500/5 border-sky-400/60 text-sky-300',
    },
    {
      id: 'skills',
      label: tr(lang, 'اسکیل ها', 'Skills'),
      icon: Zap,
      badge: purchasedSkillsCount > 0 ? purchasedSkillsCount : undefined,
      accentClass: 'from-fuchsia-500/25 to-fuchsia-500/5 border-fuchsia-400/60 text-fuchsia-300',
    },
    {
      id: 'summon',
      label: tr(lang, 'احضار و نشان', 'Summon'),
      mobileLabel: tr(lang, 'احضار', 'Summon'),
      icon: UserPlus,
      badge: summonReadyCount > 0 ? summonReadyCount : undefined,
      accentClass: 'from-cyan-500/25 to-cyan-500/5 border-cyan-400/60 text-cyan-300',
    },
    {
      id: 'lab',
      label: tr(lang, 'کیمرا', 'Lab'),
      icon: Wand2,
      badge: labBadge > 0 ? labBadge : undefined,
      accentClass: 'from-violet-500/25 to-violet-500/5 border-violet-400/60 text-violet-300',
    },
    {
      id: 'battle',
      label: tr(lang, 'نبرد', 'Battle'),
      icon: Swords,
      isCenter: true,
      accentClass: 'from-amber-400 to-orange-500 border-amber-200 text-slate-950',
    },
    {
      id: 'mine',
      label: tr(lang, 'معدن', 'Mine'),
      icon: Pickaxe,
      badge: remainingMineRuns > 0 ? remainingMineRuns : undefined,
      accentClass: 'from-amber-500/25 to-yellow-500/5 border-amber-400/60 text-amber-300',
    },
    {
      id: 'heroes',
      label: tr(lang, 'کارت‌ها', 'Cards'),
      icon: Layers,
      badge: heroReadyBadge > 0 ? heroReadyBadge : undefined,
      accentClass: 'from-cyan-500/25 to-cyan-500/5 border-cyan-400/60 text-cyan-300',
    },
    {
      id: 'barracks',
      label: tr(lang, 'پادگان', 'Deck'),
      icon: Shield,
      badge: clanSlotsLabel,
      accentClass: 'from-emerald-500/25 to-emerald-500/5 border-emerald-400/60 text-emerald-300',
    },
    {
      id: 'store',
      label: tr(lang, 'فروشگاه', 'Shop'),
      icon: ShoppingBag,
      accentClass: 'from-amber-500/25 to-amber-500/5 border-amber-400/60 text-amber-300',
    },
  ];

  return (
    <nav
      aria-label={tr(lang, 'نوار ناوبری اصلی بازی', 'Main game navigation')}
      dir={lang === 'en' ? 'ltr' : 'rtl'}
      className="fixed bottom-0 inset-x-0 z-40 h-[calc(var(--nav-h)+env(safe-area-inset-bottom,0px))] bg-[#0B101A]/96 border-t border-amber-400/25 shadow-[0_-6px_24px_rgba(0,0,0,0.6)] gpu-layer"
    >
      <div className="max-w-[1180px] mx-auto h-full px-0.5 sm:px-3 lg:px-5 grid grid-cols-9 items-end gap-0.5 sm:gap-1 lg:gap-1.5 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;

          if (tab.isCenter) {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectView(tab.id)}
                className={`relative -mt-1.5 sm:-mt-2.5 h-[calc(var(--nav-h)-4px)] short-h:mt-0 short-h:h-[44px] rounded-t-2xl rounded-b-xl border-x border-t flex flex-col items-center justify-center gap-0.5 sm:gap-1 transition-all cursor-pointer select-none shadow-lg ${
                  isActive
                    ? 'bg-gradient-to-b from-amber-400 to-orange-500 border-amber-200 text-slate-950 shadow-amber-500/30 -translate-y-0.5'
                    : 'bg-gradient-to-b from-[#1C2539] to-[#111724] border-amber-400/45 text-amber-300 hover:border-amber-300 hover:text-amber-200'
                }`}
              >
                <Icon className="w-[16px] h-[16px] sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px] short-h:w-4 short-h:h-4" strokeWidth={2.4} aria-hidden="true" />
                <span className="text-[9px] min-[380px]:text-[10px] sm:text-xs lg:text-[13px] short-h:text-[10px] font-black whitespace-nowrap leading-none">
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              className={`relative h-[calc(var(--nav-h)-10px)] short-h:h-[42px] rounded-xl border-t-2 flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-0.5 sm:px-1 transition-all cursor-pointer select-none ${
                isActive
                  ? `bg-gradient-to-b ${tab.accentClass}`
                  : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-[14px] h-[14px] min-[380px]:w-4 min-[380px]:h-4 sm:w-[18px] sm:h-[18px] lg:w-5 lg:h-5 short-h:w-3.5 short-h:h-3.5" aria-hidden="true" />
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -end-1.5 min-[380px]:-end-2 sm:-end-2.5 px-0.5 min-[380px]:px-1 min-w-[12px] sm:min-w-[15px] h-[12px] sm:h-[15px] rounded text-[7px] min-[380px]:text-[8px] sm:text-[9px] font-mono-num font-extrabold flex items-center justify-center leading-none shadow ${
                      typeof tab.badge === 'number'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-[#172133] border border-white/15 text-slate-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {tab.soonTag && (
                  <span className="absolute -top-1.5 -end-1.5 min-[380px]:-end-2 sm:-end-2.5 px-0.5 min-[380px]:px-1 h-[11px] sm:h-[14px] rounded bg-amber-400/95 text-slate-950 text-[6px] min-[380px]:text-[7px] sm:text-[8px] font-black flex items-center justify-center leading-none shadow">
                    {tab.soonTag}
                  </span>
                )}
              </div>
              {tab.mobileLabel ? (
                <>
                  <span className="sm:hidden text-[8px] min-[380px]:text-[9px] font-extrabold whitespace-nowrap truncate max-w-full leading-tight">
                    {tab.mobileLabel}
                  </span>
                  <span className="hidden sm:inline text-[11px] lg:text-xs font-extrabold whitespace-nowrap truncate max-w-full leading-tight">
                    {tab.label}
                  </span>
                </>
              ) : (
                <span className="text-[8px] min-[380px]:text-[9px] sm:text-[11px] lg:text-xs short-h:text-[9.5px] font-extrabold whitespace-nowrap truncate max-w-full leading-tight">
                  {tab.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
