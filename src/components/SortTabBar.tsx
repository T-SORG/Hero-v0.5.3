import type { ReactNode } from 'react';
import { ArrowDownUp, ArrowUpDown } from 'lucide-react';
import { GameLanguage, HeroSortBy, SortDirection } from '../types/game';
import { tr } from '../utils/i18n';

interface SortTabBarProps {
  sortBy: HeroSortBy;
  direction: SortDirection;
  lang: GameLanguage;
  showLevel?: boolean;
  compact?: boolean;
  trailingSlot?: ReactNode;
  onChangeSortBy: (sortBy: HeroSortBy) => void;
  onToggleDirection: () => void;
}

export function SortTabBar({
  sortBy,
  direction,
  lang,
  showLevel = true,
  compact = false,
  trailingSlot,
  onChangeSortBy,
  onToggleDirection,
}: SortTabBarProps) {
  const tabs: { id: HeroSortBy; labelFa: string; labelEn: string }[] = [
    { id: 'rarity', labelFa: 'کمیابی', labelEn: 'Rarity' },
    { id: 'power', labelFa: 'قدرت', labelEn: 'Power' },
    { id: 'hp', labelFa: 'جان', labelEn: 'HP' },
    ...(showLevel
      ? [{ id: 'level' as const, labelFa: 'لول', labelEn: 'Level' }]
      : []),
  ];

  const dirLabel =
    direction === 'asc'
      ? sortBy === 'rarity'
        ? tr(lang, 'معمولی ← اسطوره‌ای', 'Common → Mythic')
        : tr(lang, 'ضعیف ← قوی', 'Weak → Strong')
      : sortBy === 'rarity'
      ? tr(lang, 'اسطوره‌ای ← معمولی', 'Mythic → Common')
      : tr(lang, 'قوی ← ضعیف', 'Strong → Weak');

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 rounded-xl bg-[#0D121D]/96 border border-white/10 ${
        compact ? 'p-1.5 sm:p-2' : 'p-2 sm:p-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0">
        <span className="text-[11px] sm:text-xs font-bold text-slate-400 px-1 whitespace-nowrap">
          {tr(lang, 'چینش:', 'Sort:')}
        </span>
        {tabs.map((tab) => {
          const active = sortBy === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSortBy(tab.id)}
              className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-[#141B2B] text-slate-300 hover:text-white hover:bg-[#1B2438]'
              }`}
            >
              {tr(lang, tab.labelFa, tab.labelEn)}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onToggleDirection}
          className="min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded-lg bg-[#141B2B] hover:bg-[#1C263B] border border-cyan-400/25 text-[11px] sm:text-xs font-bold text-cyan-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          title={tr(lang, 'تغییر جهت چینش از بالا به پایین', 'Toggle sort direction')}
        >
          {direction === 'asc' ? (
            <ArrowUpDown size={12} aria-hidden="true" />
          ) : (
            <ArrowDownUp size={12} aria-hidden="true" />
          )}
          <span>{dirLabel}</span>
        </button>
      </div>

      {trailingSlot && (
        <div className="flex items-center gap-1.5 flex-wrap shrink-0 max-w-full">{trailingSlot}</div>
      )}
    </div>
  );
}
