import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Coins,
  Gem,
  GripVertical,
  Lock,
  RotateCcw,
  Shield,
  Swords,
  Unlock,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  ARENA_BACKDROP_URL,
  ELEMENT_META,
  ElementSynergyBonus,
  MAX_CLAN_LEVEL,
  MAX_HERO_UPGRADE_LEVEL,
  RARITY_META,
  computeElementSynergies,
  computeHeroPower,
  computeHeroPowerWithSynergy,
  getClanBonuses,
  getClanLevelUnlockLabel,
  getClanUpgradeCost,
  getEffectiveHeroStats,
  getNextClanSlotUnlockLevel,
  getUnlockedClanSlots,
  getUnlockedSlotIndices,
  sortHeroes,
} from '../data/characters24';
import {
  ClanState,
  GameLanguage,
  HeroSortBy,
  HeroUnit,
  SortDirection,
  SquadSlot,
} from '../types/game';
import { getCharName, getElementName, getRarityName, tr } from '../utils/i18n';
import { toLocalClientPoint } from '../utils/portraitViewport';
import { hasHeroVoice } from '../data/heroVoiceLines';
import { speakHeroVoice } from '../utils/heroVoice';
import { soundFx } from '../utils/soundFx';
import { AmbientBackdrop } from './AmbientBackdrop';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SortTabBar } from './SortTabBar';

interface BarracksClanProps {
  roster: HeroUnit[];
  squad: SquadSlot[];
  clan: ClanState;
  coins: number;
  gems: number;
  lang: GameLanguage;
  onUpdateSquad: (next: SquadSlot[]) => void;
  onUpgradeClan: () => void;
  onUnlockClanSlot: (slotIndex: number) => void;
  onResetClanSlots: () => void;
  onGoBattle: () => void;
}

type DragPayload =
  | { kind: 'hero'; heroId: string }
  | { kind: 'slot'; slotIndex: number };

interface PointerGhostState {
  payload: DragPayload;
  hero: HeroUnit;
  x: number;
  y: number;
}

export function BarracksClan({
  roster,
  squad,
  clan,
  coins,
  gems,
  lang,
  onUpdateSquad,
  onUpgradeClan,
  onUnlockClanSlot,
  onResetClanSlots,
  onGoBattle,
}: BarracksClanProps) {
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [inspectedHeroId, setInspectedHeroId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<HeroSortBy>('rarity');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [activeDrag, setActiveDrag] = useState<DragPayload | null>(null);
  const [hoverDropSlot, setHoverDropSlot] = useState<number | null>(null);
  const [pointerGhost, setPointerGhost] = useState<PointerGhostState | null>(null);

  const dragPayloadRef = useRef<DragPayload | null>(null);
  const pointerStartRef = useRef<{
    payload: DragPayload;
    hero: HeroUnit;
    x: number;
    y: number;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const slotBudget = getUnlockedClanSlots(clan.level);
  const unlockedIndices = useMemo(() => getUnlockedSlotIndices(clan), [clan]);
  const unlockedSet = useMemo(() => new Set(unlockedIndices), [unlockedIndices]);
  const unlockedSlots = unlockedIndices.length;
  const remainingUnlockChoices = Math.max(0, slotBudget - unlockedSlots);
  const nextSlotLevel = getNextClanSlotUnlockLevel(clan.level);
  const effectiveSelectedSlotIdx = unlockedSet.has(selectedSlotIdx)
    ? selectedSlotIdx
    : (unlockedIndices[0] ?? -1);

  const clanBonuses = getClanBonuses(clan.level);
  const clanCost = getClanUpgradeCost(clan.level);
  const canUpgradeClan =
    clan.level < MAX_CLAN_LEVEL &&
    coins >= clanCost.coins &&
    gems >= clanCost.gems &&
    clan.xp >= clanCost.xpNeeded;
  const nextClanUnlockText =
    clan.level < MAX_CLAN_LEVEL
      ? getClanLevelUnlockLabel(clan.level + 1, lang)
      : tr(lang, 'حداکثر سطح کلن فعال شد', 'Max Clan Level Active');

  const heroMap = useMemo(
    () => new Map(roster.map((h) => [h.id, h])),
    [roster]
  );

  const assignedSlotByHeroId = useMemo(() => {
    const map = new Map<string, SquadSlot>();
    for (const s of squad) {
      if (s.heroId && unlockedSet.has(s.slotIndex)) map.set(s.heroId, s);
    }
    return map;
  }, [squad, unlockedSet]);

  const activeHeroes = useMemo(() => {
    return squad
      .filter((s) => unlockedSet.has(s.slotIndex))
      .map((s) => (s.heroId ? heroMap.get(s.heroId) : undefined))
      .filter((h): h is HeroUnit => Boolean(h));
  }, [squad, unlockedSet, heroMap]);

  const elementSynergies = useMemo(
    () => computeElementSynergies(activeHeroes),
    [activeHeroes]
  );

  const activeSynergyList = useMemo(
    () =>
      Object.values(elementSynergies).filter((s): s is ElementSynergyBonus =>
        Boolean(s)
      ),
    [elementSynergies]
  );

  const squadTotals = useMemo(() => {
    if (activeHeroes.length === 0) {
      return { power: 0, totalHp: 0, totalAtk: 0, avgSpeed: '0.0' };
    }
    let power = 0;
    let totalHp = 0;
    let totalAtk = 0;
    let spdSum = 0;
    for (const h of activeHeroes) {
      const eff = getEffectiveHeroStats(h);
      const synPct = elementSynergies[h.element]?.totalBonusPct ?? 0;
      const synMult = 1 + synPct / 100;
      power += computeHeroPowerWithSynergy(h, synPct);
      totalHp += Math.round(eff.hp * synMult);
      totalAtk += Math.round(eff.atk * synMult);
      spdSum += eff.attackIntervalSec;
    }
    return {
      power,
      totalHp,
      totalAtk,
      avgSpeed: (spdSum / activeHeroes.length).toFixed(2),
    };
  }, [activeHeroes, elementSynergies]);

  const sortedRoster = useMemo(
    () => sortHeroes(roster, sortBy, sortDir),
    [roster, sortBy, sortDir]
  );

  const assignHeroToSlot = (heroId: string, targetSlotIdx: number) => {
    if (!unlockedSet.has(targetSlotIdx)) return;
    soundFx.playSquadPlace();
    const existing = squad.find((s) => s.heroId === heroId);
    const next = squad.map((s) => ({ ...s }));
    if (existing) {
      if (existing.slotIndex === targetSlotIdx) return;
      const prevTarget = next[targetSlotIdx].heroId;
      next[existing.slotIndex].heroId = prevTarget;
      next[targetSlotIdx].heroId = heroId;
    } else {
      next[targetSlotIdx].heroId = heroId;
    }
    const assignedHero = roster.find((h) => h.id === heroId);
    if (assignedHero && hasHeroVoice(assignedHero.templateKey)) {
      void speakHeroVoice(assignedHero.templateKey, lang, 'deploy', {
        cooldownMs: 700,
      });
    }
    setSelectedSlotIdx(targetSlotIdx);
    onUpdateSquad(next);
  };

  const swapSlots = (sourceSlotIdx: number, targetSlotIdx: number) => {
    if (
      sourceSlotIdx === targetSlotIdx ||
      !unlockedSet.has(sourceSlotIdx) ||
      !unlockedSet.has(targetSlotIdx)
    ) {
      return;
    }
    soundFx.playSquadPlace();
    const next = squad.map((s) => ({ ...s }));
    const aHero = next[sourceSlotIdx].heroId;
    const bHero = next[targetSlotIdx].heroId;
    next[sourceSlotIdx].heroId = bHero;
    next[targetSlotIdx].heroId = aHero;
    setSelectedSlotIdx(targetSlotIdx);
    onUpdateSquad(next);
  };

  const executeDrop = (payload: DragPayload, targetSlotIdx: number) => {
    if (!unlockedSet.has(targetSlotIdx)) return;
    if (payload.kind === 'hero') {
      assignHeroToSlot(payload.heroId, targetSlotIdx);
    } else {
      swapSlots(payload.slotIndex, targetSlotIdx);
    }
  };

  const handleAssignHero = (heroId: string) => {
    setInspectedHeroId(heroId);
    if (effectiveSelectedSlotIdx < 0) return;
    assignHeroToSlot(heroId, effectiveSelectedSlotIdx);
  };

  const handleClearSlot = (slotIdx: number) => {
    if (activeHeroes.length <= 1) return;
    soundFx.playUiClick();
    onUpdateSquad(
      squad.map((s) => (s.slotIndex === slotIdx ? { ...s, heroId: null } : s))
    );
  };

  const handleAutoBestSquad = () => {
    if (roster.length === 0 || unlockedSlots === 0) return;
    soundFx.playSquadPlace();
    const topHeroes = [...roster]
      .sort((a, b) => computeHeroPower(b) - computeHeroPower(a))
      .slice(0, unlockedSlots);

    const unlockedFrontSlots = squad.filter(
      (s) => unlockedSet.has(s.slotIndex) && s.position === 'front'
    );
    const unlockedBackSlots = squad.filter(
      (s) => unlockedSet.has(s.slotIndex) && s.position === 'back'
    );

    const sortedByTankiness = [...topHeroes].sort((a, b) => {
      const aVanguard = a.role === 'vanguard' ? 1 : 0;
      const bVanguard = b.role === 'vanguard' ? 1 : 0;
      if (aVanguard !== bVanguard) return bVanguard - aVanguard;
      return getEffectiveHeroStats(b).hp - getEffectiveHeroStats(a).hp;
    });

    const frontHeroes = sortedByTankiness.slice(0, unlockedFrontSlots.length);
    const frontIds = new Set(frontHeroes.map((h) => h.id));
    const backHeroes = topHeroes.filter((h) => !frontIds.has(h.id));

    const assignments = new Map<number, string | null>();
    unlockedFrontSlots.forEach((s, i) => {
      assignments.set(s.slotIndex, frontHeroes[i]?.id || null);
    });
    unlockedBackSlots.forEach((s, i) => {
      assignments.set(s.slotIndex, backHeroes[i]?.id || null);
    });

    onUpdateSquad(
      squad.map((s) => ({
        ...s,
        heroId: assignments.has(s.slotIndex) ? assignments.get(s.slotIndex)! : null,
      }))
    );
  };

  // === Touch / Pen Pointer Drag Handlers (mobile-friendly card dragging!) ===
  const handleTouchPointerDown = (
    e: React.PointerEvent,
    payload: DragPayload,
    hero: HeroUnit
  ) => {
    // Only use custom pointer drag for touch/pen so desktop native HTML5 DnD works cleanly
    if (e.pointerType === 'mouse') return;
    pointerStartRef.current = {
      payload,
      hero,
      x: e.clientX,
      y: e.clientY,
    };
  };

  const handleTouchPointerMove = (e: React.PointerEvent) => {
    const start = pointerStartRef.current;
    if (!start || e.pointerType === 'mouse') return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist > 8) {
      suppressNextClickRef.current = true;
      const ghostPt = toLocalClientPoint(e.clientX, e.clientY);
      setPointerGhost({
        payload: start.payload,
        hero: start.hero,
        x: ghostPt.x,
        y: ghostPt.y,
      });
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const slotNode = el?.closest('[data-squad-slot]');
      if (slotNode) {
        const sIdx = Number(slotNode.getAttribute('data-squad-slot'));
        setHoverDropSlot(Number.isFinite(sIdx) && unlockedSet.has(sIdx) ? sIdx : null);
      } else {
        setHoverDropSlot(null);
      }
    }
  };

  const handleTouchPointerEnd = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    if (pointerGhost) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const slotNode = el?.closest('[data-squad-slot]');
      if (slotNode) {
        const sIdx = Number(slotNode.getAttribute('data-squad-slot'));
        if (Number.isFinite(sIdx) && unlockedSet.has(sIdx)) {
          executeDrop(pointerGhost.payload, sIdx);
        }
      }
    }
    pointerStartRef.current = null;
    setPointerGhost(null);
    setHoverDropSlot(null);
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 60);
  };

  useEffect(() => {
    const resetDrag = () => {
      if (!pointerStartRef.current && !pointerGhost) return;
      pointerStartRef.current = null;
      setPointerGhost(null);
      setHoverDropSlot(null);
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);
    };
    window.addEventListener('pointercancel', resetDrag);
    window.addEventListener('blur', resetDrag);
    window.addEventListener('pointerup', resetDrag);
    return () => {
      window.removeEventListener('pointercancel', resetDrag);
      window.removeEventListener('blur', resetDrag);
      window.removeEventListener('pointerup', resetDrag);
    };
  }, [pointerGhost]);

  const frontSlots = squad.filter((s) => s.position === 'front');
  const backSlots = squad.filter((s) => s.position === 'back');

  const clanXpPct =
    clan.level >= MAX_CLAN_LEVEL
      ? 100
      : Math.min(100, Math.round((clan.xp / Math.max(1, clanCost.xpNeeded)) * 100));

  const renderTacticalPedestal = (slot: SquadSlot) => {
    const locked = !unlockedSet.has(slot.slotIndex);
    const canUnlockThisSlot = locked && remainingUnlockChoices > 0;
    const hero = !locked && slot.heroId ? heroMap.get(slot.heroId) : null;
    const isSelected = !locked && effectiveSelectedSlotIdx === slot.slotIndex;
    const isDropOver = !locked && hoverDropSlot === slot.slotIndex;
    const eff = hero ? getEffectiveHeroStats(hero) : null;

    return (
      <div
        key={slot.slotIndex}
        data-squad-slot={slot.slotIndex}
        dir="rtl"
        role="button"
        tabIndex={locked && !canUnlockThisSlot ? -1 : 0}
        draggable={!locked && Boolean(hero)}
        onDragStart={(e) => {
          if (locked || !hero) return;
          const payload: DragPayload = { kind: 'slot', slotIndex: slot.slotIndex };
          dragPayloadRef.current = payload;
          setActiveDrag(payload);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', JSON.stringify(payload));
        }}
        onDragEnd={() => {
          dragPayloadRef.current = null;
          setActiveDrag(null);
          setHoverDropSlot(null);
        }}
        onDragOver={(e) => {
          if (locked) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (hoverDropSlot !== slot.slotIndex) {
            setHoverDropSlot(slot.slotIndex);
          }
        }}
        onDragLeave={() => {
          if (hoverDropSlot === slot.slotIndex) {
            setHoverDropSlot(null);
          }
        }}
        onDrop={(e) => {
          if (locked) return;
          e.preventDefault();
          let payload = dragPayloadRef.current;
          if (!payload) {
            try {
              payload = JSON.parse(e.dataTransfer.getData('text/plain')) as DragPayload;
            } catch {
              payload = null;
            }
          }
          if (payload) {
            executeDrop(payload, slot.slotIndex);
          }
          dragPayloadRef.current = null;
          setActiveDrag(null);
          setHoverDropSlot(null);
        }}
        onPointerDown={(e) => {
          if (!locked && hero) {
            handleTouchPointerDown(e, { kind: 'slot', slotIndex: slot.slotIndex }, hero);
          }
        }}
        onPointerMove={handleTouchPointerMove}
        onPointerUp={handleTouchPointerEnd}
        onPointerCancel={handleTouchPointerEnd}
        onClick={() => {
          if (suppressNextClickRef.current) return;
          if (canUnlockThisSlot) {
            onUnlockClanSlot(slot.slotIndex);
            setSelectedSlotIdx(slot.slotIndex);
            return;
          }
          if (locked) return;
          setSelectedSlotIdx(slot.slotIndex);
          if (hero) {
            setInspectedHeroId(hero.id);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            if (canUnlockThisSlot) {
              e.preventDefault();
              onUnlockClanSlot(slot.slotIndex);
              setSelectedSlotIdx(slot.slotIndex);
            } else if (!locked) {
              e.preventDefault();
              setSelectedSlotIdx(slot.slotIndex);
            }
          }
        }}
        className={`relative rounded-xl border p-1 sm:p-2 min-h-[96px] sm:min-h-[120px] short-h:min-h-[88px] flex flex-col justify-between gap-1 transition-all touch-none ${
          canUnlockThisSlot
            ? 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-400/75 border-dashed shadow-[0_0_18px_rgba(16,185,129,0.28)] cursor-pointer'
            : locked
            ? 'bg-[#090C12]/70 border-white/5 opacity-65 cursor-not-allowed'
            : isDropOver
            ? 'bg-amber-500/20 border-amber-300 ring-2 ring-amber-400 scale-[1.03] shadow-[0_0_24px_rgba(251,191,36,0.45)] cursor-grabbing'
            : isSelected
            ? 'bg-[#172235]/95 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.2)] cursor-grab'
            : 'bg-[#0D131E]/90 border-white/15 hover:border-amber-400/50 cursor-grab'
        }`}
      >
        <div className="flex items-center justify-between text-[9.5px] sm:text-[10px] shrink-0">
          <span
            className={`font-semibold font-mono-num ${
              canUnlockThisSlot
                ? 'text-emerald-300'
                : isDropOver || isSelected
                ? 'text-amber-300'
                : 'text-slate-400'
            }`}
          >
            {tr(lang, `#${slot.slotIndex + 1}`, `Slot ${slot.slotIndex + 1}`)}
          </span>
          {hero && activeHeroes.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClearSlot(slot.slotIndex);
              }}
              className="text-slate-400 hover:text-rose-400 p-0.5 cursor-pointer"
              aria-label={tr(lang, 'حذف قهرمان از جایگاه', 'Remove hero')}
            >
              <X size={12} />
            </button>
          )}
        </div>

        {canUnlockThisSlot ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-1 text-center text-emerald-200 px-0.5">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center animate-pulse">
              <Unlock size={13} className="text-emerald-300" aria-hidden="true" />
            </div>
            <span className="text-[9.5px] sm:text-[10px] font-extrabold leading-tight">
              {tr(lang, 'باز کردن جایگاه', 'Unlock Slot')}
            </span>
          </div>
        ) : locked ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-0.5 text-center text-slate-500">
            <Lock size={14} aria-hidden="true" />
            <span className="text-[9.5px] font-medium">
              {nextSlotLevel
                ? tr(lang, `کلن ${nextSlotLevel}`, `Clan Lv ${nextSlotLevel}`)
                : tr(lang, 'قفل', 'Locked')}
            </span>
          </div>
        ) : hero && eff ? (
          <div className="flex-1 flex flex-col items-center justify-end text-center gap-1 min-w-0">
            <div className="w-full h-12 sm:h-16 flex items-end justify-center overflow-hidden">
              <FullBodySprite
                src={hero.fullBodyUrl}
                spriteCrop={hero.spriteCrop}
                templateKey={hero.templateKey}
                nameFa={
                  hero.mutationTraits.chimeraFormId || lang === 'fa'
                    ? hero.nameFa
                    : getCharName(hero.templateKey, lang, hero.nameFa)
                }
                element={hero.element}
                mutationTraits={hero.mutationTraits}
                facing="right"
                className="w-12 h-12 sm:w-16 sm:h-16"
              />
            </div>
            <div className="font-bold text-[10px] sm:text-[11px] text-white truncate w-full leading-tight">
              {hero.mutationTraits.chimeraFormId || lang === 'fa'
                ? hero.nameFa
                : getCharName(hero.templateKey, lang, hero.nameFa)}
            </div>
            <div className="flex text-[9px] sm:text-[9.5px] font-mono-num text-amber-300 items-center justify-center gap-1 leading-none">
              <span>
                {tr(lang, 'س', 'Lv')}{hero.upgradeCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>{eff.attackIntervalSec}s</span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-0.5 text-slate-400">
            <div
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-dashed flex items-center justify-center text-xs font-mono-num ${
                isDropOver || activeDrag
                  ? 'border-amber-400 text-amber-300'
                  : 'border-white/20'
              }`}
            >
              +
            </div>
            <span className="text-[9.5px]">
              {isDropOver
                ? tr(lang, 'رها کنید', 'Drop')
                : isSelected
                ? tr(lang, 'کارت بکشید', 'Drag Card')
                : tr(lang, 'خالی', 'Empty')}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col min-h-0 overflow-hidden">
      {/* === CLASH ROYALE DRAG-AND-DROP CARD DECK + TACTICAL FORMATION STAGE (SWAPPED) === */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-2.5 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden pb-6 lg:pb-0">
        {/* Card Deck Grid (Now First: Top on mobile/portrait tablet, Right in RTL desktop) */}
        <div className="lg:col-span-6 shrink-0 lg:shrink lg:min-h-0 lg:h-full bg-[#131823]/90 backdrop-blur-sm border border-white/10 rounded-2xl p-2.5 sm:p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] shrink-0">
            <span className="font-bold text-white">
              {effectiveSelectedSlotIdx >= 0
                ? tr(
                    lang,
                    `عرشه کارت‌ها · جایگاه ${effectiveSelectedSlotIdx + 1} (${effectiveSelectedSlotIdx < 3 ? 'مقدم' : 'عقبی'})`,
                    `Card Deck · Slot ${effectiveSelectedSlotIdx + 1} (${effectiveSelectedSlotIdx < 3 ? 'Front' : 'Back'})`
                  )
                : tr(lang, 'ابتدا یک جایگاه باز کنید', 'Unlock a Slot First')}
            </span>
            <span className="text-slate-400 font-mono-num">
              {sortedRoster.length} {tr(lang, 'کارت', 'Cards')}
            </span>
          </div>

          <div className="shrink-0">
            <SortTabBar
              sortBy={sortBy}
              direction={sortDir}
              lang={lang}
              compact={true}
              onChangeSortBy={setSortBy}
              onToggleDirection={() =>
                setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
              }
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-2.5 auto-rows-max content-start max-h-[38vh] short-h:max-h-[34vh] overflow-y-auto lg:max-h-none lg:flex-1 lg:min-h-0 lg:pl-1 pt-0.5 pb-4">
            {sortedRoster.map((hero) => {
              const assignedSlot = assignedSlotByHeroId.get(hero.id);
              const rMeta = RARITY_META[hero.rarity];
              const elemMeta = ELEMENT_META[hero.element];
              const elemHex = elemMeta.hex;
              const elemLabel = getElementName(hero.element, lang, elemMeta.nameFa);
              const isCurrentSlotHero =
                effectiveSelectedSlotIdx >= 0 &&
                assignedSlot?.slotIndex === effectiveSelectedSlotIdx;
              const heroLabel =
                hero.mutationTraits.chimeraFormId || lang === 'fa'
                  ? hero.nameFa
                  : getCharName(hero.templateKey, lang, hero.nameFa);

              return (
                <div
                  key={hero.id}
                  role="button"
                  tabIndex={0}
                  draggable={true}
                  onDragStart={(e) => {
                    const payload: DragPayload = { kind: 'hero', heroId: hero.id };
                    dragPayloadRef.current = payload;
                    setActiveDrag(payload);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', JSON.stringify(payload));
                  }}
                  onDragEnd={() => {
                    dragPayloadRef.current = null;
                    setActiveDrag(null);
                    setHoverDropSlot(null);
                  }}
                  onPointerDown={(e) =>
                    handleTouchPointerDown(e, { kind: 'hero', heroId: hero.id }, hero)
                  }
                  onPointerMove={handleTouchPointerMove}
                  onPointerUp={handleTouchPointerEnd}
                  onPointerCancel={handleTouchPointerEnd}
                  onClick={() => {
                    if (suppressNextClickRef.current) return;
                    handleAssignHero(hero.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleAssignHero(hero.id);
                    }
                  }}
                  className={`group relative overflow-hidden rounded-2xl border-2 p-2 flex flex-col justify-between gap-1.5 transition-all select-none touch-pan-y cursor-grab active:cursor-grabbing ${
                    isCurrentSlotHero
                      ? 'bg-gradient-to-b from-[#1D2A42] to-[#111724] border-amber-400 shadow-lg shadow-amber-500/15 -translate-y-0.5'
                      : assignedSlot
                      ? 'bg-gradient-to-b from-[#12222E] to-[#0D131E] border-emerald-400/55 hover:border-amber-400'
                      : `bg-gradient-to-b from-[#161D2C] to-[#0B0F18] ${rMeta.borderClass} hover:border-amber-400/80 hover:-translate-y-0.5`
                  }`}
                >
                  {/* Clash-Style Top Rarity Header Ribbon */}
                  <span
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ backgroundColor: rMeta.hex }}
                  />

                  {/* Top Row: Element Badge + Slot Indicator */}
                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-extrabold shadow-sm ${elemMeta.colorText}`}
                      style={{
                        backgroundColor: `${elemHex}1F`,
                        borderColor: `${elemHex}55`,
                      }}
                    >
                      <ElementIcon element={hero.element} size={11} />
                      <span>{elemLabel}</span>
                    </span>

                    <div className="flex items-center gap-1">
                      {assignedSlot ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-extrabold text-emerald-300 font-mono-num">
                          #{assignedSlot.slotIndex + 1}
                        </span>
                      ) : (
                        <GripVertical
                          size={12}
                          className="text-slate-500 group-hover:text-amber-300"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>

                  {/* Center Framed Portrait */}
                  <div className="relative h-20 sm:h-24 lg:h-28 w-full flex items-end justify-center rounded-xl bg-[#090D16]/85 border border-white/10 p-1.5 overflow-hidden touch-none">
                    <div
                      className="pointer-events-none absolute bottom-1 w-16 h-8 rounded-full blur-lg opacity-35"
                      style={{ backgroundColor: elemHex }}
                    />
                    <FullBodySprite
                      src={hero.fullBodyUrl}
                      spriteCrop={hero.spriteCrop}
                      templateKey={hero.templateKey}
                      nameFa={heroLabel}
                      element={hero.element}
                      mutationTraits={hero.mutationTraits}
                      facing="right"
                      className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24"
                    />
                  </div>

                  {/* Card Footer: Name + Rarity + Power/Level */}
                  <div className="space-y-1 text-center leading-tight pt-0.5">
                    <div className="font-extrabold text-[11.5px] sm:text-xs text-white line-clamp-1">
                      {heroLabel}
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-mono-num px-0.5 pt-1 border-t border-white/5">
                      <span className={`font-bold truncate ${rMeta.colorText}`}>
                        {getRarityName(hero.rarity, lang, rMeta.nameFa)}
                      </span>
                      <span className="text-amber-300 font-bold whitespace-nowrap shrink-0">
                        {tr(lang, 'س', 'L')}{hero.upgradeCount} · {computeHeroPower(hero)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {(() => {
            const inspectedHero = inspectedHeroId ? heroMap.get(inspectedHeroId) : null;
            if (!inspectedHero) return null;
            const iEff = getEffectiveHeroStats(inspectedHero);
            const iPower = computeHeroPower(inspectedHero);
            const iRarity = RARITY_META[inspectedHero.rarity];
            const iName =
              inspectedHero.mutationTraits.chimeraFormId || lang === 'fa'
                ? inspectedHero.nameFa
                : getCharName(inspectedHero.templateKey, lang, inspectedHero.nameFa);
            const iSkillUnlocked = (inspectedHero.upgradeCount || 1) >= 5;

            return (
              <div className="shrink-0 rounded-xl bg-[#0A0F18]/95 border border-amber-400/35 p-2 sm:p-2.5 space-y-1.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FullBodySprite
                      src={inspectedHero.fullBodyUrl}
                      spriteCrop={inspectedHero.spriteCrop}
                      templateKey={inspectedHero.templateKey}
                      nameFa={iName}
                      element={inspectedHero.element}
                      mutationTraits={inspectedHero.mutationTraits}
                      facing="right"
                      zoomable={false}
                      className="w-9 h-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-xs text-white truncate">
                          {iName}
                        </span>
                        <span className={`text-[10px] font-bold ${iRarity.colorText}`}>
                          {getRarityName(inspectedHero.rarity, lang, iRarity.nameFa)}
                        </span>
                        <span className="text-[10px] font-mono-num text-amber-300 font-bold">
                          Lv.{inspectedHero.upgradeCount}/{MAX_HERO_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {inspectedHero.uniqueSkill.nameFa}
                        {!iSkillUnlocked && (
                          <span className="text-slate-500">
                            {' '}
                            ({tr(lang, 'اسکیل در Lv.5', 'Skill Lv.5')})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[10px] font-mono-num font-extrabold text-amber-300">
                      {tr(lang, 'قدرت', 'PWR')} {iPower.toLocaleString('en-US')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setInspectedHeroId(null)}
                      aria-label={tr(lang, 'بستن آمار قهرمان', 'Close hero stats')}
                      className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-center font-mono-num">
                  <div className="px-1.5 py-1 rounded-lg bg-[#111826] border border-white/5">
                    <div className="text-[9px] text-slate-400">HP</div>
                    <div className="text-[11px] font-extrabold text-emerald-400">
                      {iEff.hp.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="px-1.5 py-1 rounded-lg bg-[#111826] border border-white/5">
                    <div className="text-[9px] text-slate-400">ATK</div>
                    <div className="text-[11px] font-extrabold text-orange-400">
                      {iEff.atk.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="px-1.5 py-1 rounded-lg bg-[#111826] border border-white/5">
                    <div className="text-[9px] text-slate-400">DEF</div>
                    <div className="text-[11px] font-extrabold text-cyan-300">
                      {iEff.def.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="px-1.5 py-1 rounded-lg bg-[#111826] border border-white/5">
                    <div className="text-[9px] text-slate-400">MP</div>
                    <div className="text-[11px] font-extrabold text-sky-300">
                      {iEff.mp.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="px-1.5 py-1 rounded-lg bg-[#111826] border border-white/5">
                    <div className="text-[9px] text-slate-400">CRIT</div>
                    <div className="text-[11px] font-extrabold text-amber-300">
                      {iEff.crit}%
                    </div>
                  </div>
                  <div className="px-1.5 py-1 rounded-lg bg-[#111826] border border-white/5">
                    <div className="text-[9px] text-slate-400">{tr(lang, 'سرعت', 'SPD')}</div>
                    <div className="text-[11px] font-extrabold text-violet-300">
                      {iEff.attackIntervalSec}s
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Tactical Battlefield Formation Arena with Integrated Clan & Battle Controls (Now Second) */}
        <div className="lg:col-span-6 flex flex-col gap-2 min-h-0 shrink-0 lg:shrink">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D111A] p-2.5 sm:p-3.5 flex-1 min-h-0 flex flex-col justify-between gap-2">
            <img
              src={ARENA_BACKDROP_URL}
              alt={tr(lang, 'زمین تمرین پادگان', 'Barracks Grounds')}
              loading="eager"
              decoding="sync"
              referrerPolicy="no-referrer"
              className="animate-bg-breeze absolute inset-0 w-full h-full object-cover opacity-32 pointer-events-none select-none"
            />
            <AmbientBackdrop variant="barracks" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0A0E17]/70 via-[#0C121D]/55 to-[#090C12]/82 pointer-events-none" />

            {/* Integrated In-Field Clan & Squad Controls (No External Top Bar!) */}
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                  <span className="px-2 py-1 rounded-lg bg-[#0B101A]/85 border border-emerald-400/30 font-extrabold text-emerald-300 flex items-center gap-1 font-mono-num">
                    <Users size={12} aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `کلن ${clan.level}/${MAX_CLAN_LEVEL} (${unlockedSlots}/${slotBudget} باز)`,
                        `Clan ${clan.level}/${MAX_CLAN_LEVEL} (${unlockedSlots}/${slotBudget} Open)`
                      )}
                    </span>
                  </span>
                  {clan.level < MAX_CLAN_LEVEL && (
                    <div className="flex flex-wrap items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0B101A]/85 border border-white/10 font-mono-num text-[10px]">
                      <span className={clan.xp >= clanCost.xpNeeded ? 'text-emerald-300 font-bold' : 'text-slate-300'}>
                        XP {clan.xp.toLocaleString('en-US')}/{clanCost.xpNeeded.toLocaleString('en-US')}
                      </span>
                      <div className="w-10 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div className="h-full bg-emerald-400" style={{ width: `${clanXpPct}%` }} />
                      </div>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-0.5 font-bold ${coins >= clanCost.coins ? 'text-amber-300' : 'text-rose-400'}`}>
                        <Coins size={10} aria-hidden="true" />
                        {clanCost.coins.toLocaleString('en-US')} {tr(lang, 'سکه', 'Coins')}
                      </span>
                      {clanCost.gems > 0 && (
                        <span className={`inline-flex items-center gap-0.5 font-bold ${gems >= clanCost.gems ? 'text-sky-300' : 'text-rose-400'}`}>
                          <Gem size={10} aria-hidden="true" />
                          {clanCost.gems.toLocaleString('en-US')} {tr(lang, 'الماس', 'Gems')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={unlockedSlots === 0}
                    onClick={handleAutoBestSquad}
                    className="tactile-press px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 text-cyan-200 border border-cyan-400/35 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <Wand2 size={12} aria-hidden="true" />
                    <span>{tr(lang, 'چیدمان خودکار', 'Auto Best')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={unlockedSlots === 0}
                    onClick={onResetClanSlots}
                    title={tr(
                      lang,
                      'قفل‌کردن دوباره همه جایگاه‌ها و انتخاب مجدد',
                      'Reset all unlocked slots and choose again'
                    )}
                    className="tactile-press px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 text-rose-200 border border-rose-400/35 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw size={12} aria-hidden="true" />
                    <span>{tr(lang, 'ریست جایگاه‌ها', 'Reset Slots')}</span>
                  </button>

                  {clan.level < MAX_CLAN_LEVEL && (
                    <button
                      type="button"
                      disabled={!canUpgradeClan}
                      onClick={onUpgradeClan}
                      className="tactile-press px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer font-mono-num"
                    >
                      <ArrowUpCircle size={12} aria-hidden="true" />
                      <span>
                        {clanCost.gems > 0
                          ? tr(
                              lang,
                              `ارتقا کلن (${clanCost.coins.toLocaleString('en-US')} سکه + ${clanCost.gems.toLocaleString('en-US')} الماس)`,
                              `Lv Up (${clanCost.coins.toLocaleString('en-US')} Coins + ${clanCost.gems.toLocaleString('en-US')} Gems)`
                            )
                          : tr(
                              lang,
                              `ارتقا کلن (${clanCost.coins.toLocaleString('en-US')} سکه)`,
                              `Lv Up (${clanCost.coins.toLocaleString('en-US')} Coins)`
                            )}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onGoBattle}
                    className="tactile-press px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <Swords size={12} aria-hidden="true" />
                    <span>{tr(lang, 'نبرد', 'Battle')}</span>
                  </button>
                </div>
              </div>

              {remainingUnlockChoices > 0 && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/50 text-[11px] font-extrabold text-emerald-200 animate-pulse">
                  <span className="flex items-center gap-1.5">
                    <Unlock size={13} className="text-emerald-300 shrink-0" aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `${remainingUnlockChoices} قفل جایگاه آماده انتخاب است! روی هر جایگاه قفل‌شده (خط مقدم یا عقبی) کلیک کنید.`,
                        `${remainingUnlockChoices} slot unlock available! Tap any locked slot (Front or Back) to open it.`
                      )}
                    </span>
                  </span>
                </div>
              )}

              {/* Active Clan Bonuses & Next Level Milestone Strip */}
              <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 px-2.5 py-1 rounded-lg bg-[#090D16]/85 border border-white/10 text-[10px]">
                <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-emerald-300 font-bold">
                  {clanBonuses.teamHpPct > 0 && (
                    <span>+{clanBonuses.teamHpPct}% HP</span>
                  )}
                  {clanBonuses.teamAtkPct > 0 && (
                    <span className="text-rose-300">+{clanBonuses.teamAtkPct}% ATK</span>
                  )}
                  {clanBonuses.coinLootPct > 0 && (
                    <span className="text-amber-300">
                      +{clanBonuses.coinLootPct}% {tr(lang, 'سکه', 'Coins')}
                    </span>
                  )}
                  {clanBonuses.startMana > 0 && (
                    <span className="text-sky-300">
                      +{clanBonuses.startMana} MP
                    </span>
                  )}
                  {clanBonuses.critPct > 0 && (
                    <span className="text-orange-300">
                      +{clanBonuses.critPct}% Crit
                    </span>
                  )}
                  {clanBonuses.teamHpPct === 0 &&
                    clanBonuses.coinLootPct === 0 &&
                    clanBonuses.startMana === 0 && (
                      <span className="font-sans text-slate-300 font-semibold">
                        {tr(lang, 'پاداش پایه آرایش فعال است', 'Base formation bonus active')}
                      </span>
                    )}
                </div>
                <div className="text-cyan-200/95 font-semibold truncate">
                  {clan.level < MAX_CLAN_LEVEL
                    ? tr(
                        lang,
                        `سطح ${clan.level + 1}: ${nextClanUnlockText}`,
                        `Lv ${clan.level + 1}: ${nextClanUnlockText}`
                      )
                    : nextClanUnlockText}
                </div>
              </div>

              {/* 3-Card Same-Element Synergy Bonus Strip */}
              {(activeSynergyList.length > 0 || unlockedSlots >= 3) && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg bg-[#090D16]/85 border border-white/10 text-[10px]">
                  {activeSynergyList.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeSynergyList.map((syn) => {
                        const em = ELEMENT_META[syn.element];
                        const elName = getElementName(syn.element, lang, em.nameFa);
                        return (
                          <span
                            key={syn.element}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${em.colorText}`}
                            style={{
                              backgroundColor: `${em.hex}1A`,
                              borderColor: `${em.hex}55`,
                            }}
                          >
                            <ElementIcon element={syn.element} size={11} />
                            <span>
                              {tr(
                                lang,
                                `هم‌افزایی ${elName} (${syn.count})`,
                                `${elName} Synergy (${syn.count})`
                              )}
                            </span>
                            <span className="font-mono-num text-white font-extrabold">
                              +{syn.totalBonusPct}%
                            </span>
                            {syn.levelBonusPct > 0 && (
                              <span className="font-mono-num text-[9px] text-slate-300/90">
                                ({tr(lang, `${syn.baseBonusPct}% پایه + ${syn.levelBonusPct}% سطح`, `${syn.baseBonusPct}% + ${syn.levelBonusPct}% Lv`)})
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-slate-400">
                      {tr(
                        lang,
                        '۳ کارت هم‌عنصر در ترکیب: +5% پاداش عنصر (+4% هر ۱۰ سطح بالای ۱۰)',
                        '3 same-element cards: +5% element bonus (+4% every 10 Lv above 10)'
                      )}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div
              dir="ltr"
              className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-2 items-stretch my-auto"
            >
              {/* Backline Column */}
              <div className="space-y-1">
                <div
                  dir={lang === 'en' ? 'ltr' : 'rtl'}
                  className="flex items-center justify-between text-[10.5px] px-1"
                >
                  <span className="font-bold text-amber-300 flex items-center gap-1">
                    <Swords size={11} aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `خط عقبی (+${clanBonuses.backAtkPct}% حمله)`,
                        `Backline (+${clanBonuses.backAtkPct}% ATK)`
                      )}
                    </span>
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
                  {backSlots.map(renderTacticalPedestal)}
                </div>
              </div>

              {/* Frontline Column */}
              <div className="space-y-1">
                <div
                  dir={lang === 'en' ? 'ltr' : 'rtl'}
                  className="flex items-center justify-between text-[10.5px] px-1"
                >
                  <span className="font-bold text-cyan-300 flex items-center gap-1">
                    <Shield size={11} aria-hidden="true" />
                    <span>
                      {tr(
                        lang,
                        `خط مقدم (+${clanBonuses.frontDefPct}% دفاع)`,
                        `Frontline (+${clanBonuses.frontDefPct}% DEF)`
                      )}
                    </span>
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
                  {frontSlots.map(renderTacticalPedestal)}
                </div>
              </div>
            </div>
          </div>

          {/* Squad Tactical Metrics Strip */}
          <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-1.5 bg-[#131823]/90 backdrop-blur-sm border border-white/10 rounded-xl p-2 font-mono-num text-center shrink-0">
            <div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'قدرت تیم', 'Power')}</div>
              <div className="text-xs sm:text-sm font-bold text-amber-300">
                {squadTotals.power.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'جان (HP)', 'Total HP')}</div>
              <div className="text-xs sm:text-sm font-bold text-emerald-400">
                {squadTotals.totalHp.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'حمله (ATK)', 'Total ATK')}</div>
              <div className="text-xs sm:text-sm font-bold text-orange-400">
                {squadTotals.totalAtk.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] text-slate-400">{tr(lang, 'سرعت', 'Avg Spd')}</div>
              <div className="text-xs sm:text-sm font-bold text-cyan-300">
                {squadTotals.avgSpeed}s
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Pointer Drag Ghost Card on Touchscreens */}
      {pointerGhost && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-24 rounded-2xl bg-[#162033]/95 border-2 border-amber-400 p-2 shadow-2xl flex flex-col items-center gap-1"
          style={{ left: pointerGhost.x, top: pointerGhost.y }}
        >
          <FullBodySprite
            src={pointerGhost.hero.fullBodyUrl}
            spriteCrop={pointerGhost.hero.spriteCrop}
            templateKey={pointerGhost.hero.templateKey}
            nameFa={pointerGhost.hero.nameFa}
            element={pointerGhost.hero.element}
            mutationTraits={pointerGhost.hero.mutationTraits}
            facing="right"
            zoomable={false}
            className="w-14 h-14"
          />
          <span className="text-[10px] font-extrabold text-amber-200 truncate w-full text-center">
            {pointerGhost.hero.mutationTraits.chimeraFormId || lang === 'fa'
              ? pointerGhost.hero.nameFa
              : getCharName(pointerGhost.hero.templateKey, lang, pointerGhost.hero.nameFa)}
          </span>
        </div>
      )}
    </div>
  );
}
