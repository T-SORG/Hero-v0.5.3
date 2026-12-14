import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Coins,
  Flame,
  Gem,
  Lock,
  Maximize2,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  CHARACTERS_24,
  CHARACTER_MAP,
  ELEMENT_META,
  NEXT_RARITY,
  RARITY_META,
  RARITY_ORDER,
  RARITY_RANK,
  REALM_BOSS_KEYS,
  ascendDuplicateHeroes,
  computeHeroPower,
  computeTemplatePower,
  createHeroFromTemplate,
  formatKeyCountBadge,
  getAscensionCurrencyCost,
  getAscensionStepFactors,
  getEffectiveHeroStats,
  getFusionCurrencyCost,
  getHeroAscensionGroupKey,
  getHeroKeyStrengths,
  getMythicSecondaryStrength,
  hasHeroKeyStrength,
} from '../data/characters24';
import {
  EXACT_FUSIONS,
  getExactFusion,
  getPartnerKeyForFusion,
  getSupportedFusionsForHero,
} from '../data/chimeraCatalog';
import {
  CharacterTemplate,
  ElementType,
  GameLanguage,
  HeroUnit,
  PrimaryStrength,
  RarityType,
} from '../types/game';
import {
  createFusedUniqueSkill,
  getHeroFusionReadiness,
  previewGeneMutation,
  summarizeRosterFusions,
} from '../utils/fusionEngine';
import {
  getCharName,
  getElementName,
  getRarityName,
  tr,
} from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { ElementIcon } from './ElementIcon';
import { FullBodySprite } from './FullBodySprite';
import { SkillEmblem } from './SkillEmblem';
import {
  openSpriteZoom,
  SpriteZoomSkill,
  SpriteZoomStats,
} from './SpriteZoomModal';

function getHeroZoomPayload(hero: HeroUnit): {
  rarity: RarityType;
  stats: SpriteZoomStats;
  skill: SpriteZoomSkill;
} {
  const eff = getEffectiveHeroStats(hero);
  return {
    rarity: hero.rarity,
    stats: {
      hp: eff.hp,
      atk: eff.atk,
      def: eff.def,
      mp: eff.mp,
      attackIntervalSec: eff.attackIntervalSec,
      power: computeHeroPower(hero),
      crit: eff.crit,
      level: hero.upgradeCount || 1,
      primaryStrength: hero.primaryStrength,
      secondaryStrength: hero.secondaryStrength,
      tertiaryStrength: hero.tertiaryStrength,
      quaternaryStrength: hero.quaternaryStrength,
      quinaryStrength: hero.quinaryStrength,
      senaryStrength: hero.senaryStrength,
    },
    skill: {
      id: hero.uniqueSkill.id,
      nameFa: hero.uniqueSkill.nameFa,
      descriptionFa: hero.uniqueSkill.descriptionFa,
      manaCost: hero.uniqueSkill.manaCost,
      powerMultiplier: hero.uniqueSkill.powerMultiplier,
      element: hero.uniqueSkill.element,
      kind: hero.uniqueSkill.kind,
      rarity: hero.rarity,
    },
  };
}

function getTemplateZoomPayload(
  tpl: CharacterTemplate,
  ownedCopy?: HeroUnit | null
): {
  rarity: RarityType;
  stats: SpriteZoomStats;
  skill: SpriteZoomSkill;
} {
  if (ownedCopy) {
    return getHeroZoomPayload(ownedCopy);
  }
  return {
    rarity: tpl.rarity,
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

interface MutationLabProps {
  roster: HeroUnit[];
  genes: Record<string, number>;
  coins: number;
  gems: number;
  lang: GameLanguage;
  initialHeroId?: string | null;
  onInfuseGene: (
    heroId: string,
    updatedHero: HeroUnit,
    geneKey: string,
    geneCost: number,
    coinCost: number,
    gemCost: number
  ) => void;
  onAscendHeroes: (mainHeroId: string, sacrificeIds: string[]) => void;
}

export function MutationLab({
  roster,
  genes,
  coins,
  gems,
  lang,
  initialHeroId,
  onInfuseGene,
  onAscendHeroes,
}: MutationLabProps) {
  const [mode, setMode] = useState<'fusion' | 'ascend'>('fusion');
  const [onlyReadyBaseHeroes, setOnlyReadyBaseHeroes] = useState(false);

  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogElemFilter, setCatalogElemFilter] = useState<'all' | ElementType>('all');
  const [catalogStatusFilter, setCatalogStatusFilter] = useState<'all' | 'ready' | 'unlocked'>('all');

  const [flashSuccess, setFlashSuccess] = useState<string | null>(null);
  const [fusionShowcase, setFusionShowcase] = useState<{
    stage: 'converging' | 'emerged';
    baseHero: HeroUnit;
    partnerTpl: CharacterTemplate;
    resultHero: HeroUnit;
    baseName: string;
    partnerName: string;
  } | null>(null);

  const flashTimerRef = useRef<number | null>(null);
  const showcaseTimersRef = useRef<number[]>([]);

  const clearShowcaseTimers = () => {
    showcaseTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    showcaseTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      clearShowcaseTimers();
    };
  }, []);

  const triggerFlashSuccess = (msg: string, duration = 3600) => {
    setFlashSuccess(msg);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => setFlashSuccess(null), duration);
  };

  const fusionSummary = useMemo(
    () => summarizeRosterFusions(roster, genes, coins, gems),
    [roster, genes, coins, gems]
  );

  // Ready-to-fuse heroes first, then Common -> Mythic, then by power
  const sortedRoster = useMemo(() => {
    return roster
      .filter((h) => !REALM_BOSS_KEYS.has(h.templateKey))
      .sort((a, b) => {
        const aInfo = fusionSummary.byHeroId.get(a.id);
        const bInfo = fusionSummary.byHeroId.get(b.id);
        const aTier =
          (aInfo?.craftableNowPartners.length || 0) > 0
            ? 2
            : (aInfo?.readyShardsPartners.length || 0) > 0
            ? 1
            : 0;
        const bTier =
          (bInfo?.craftableNowPartners.length || 0) > 0
            ? 2
            : (bInfo?.readyShardsPartners.length || 0) > 0
            ? 1
            : 0;
        if (aTier !== bTier) return bTier - aTier;
        const rarDiff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
        if (rarDiff !== 0) return rarDiff;
        return computeHeroPower(a) - computeHeroPower(b);
      });
  }, [roster, fusionSummary]);

  const ascendGroups = useMemo(() => {
    const map = new Map<string, HeroUnit[]>();
    for (const h of sortedRoster) {
      const key = getHeroAscensionGroupKey(h);
      const list = map.get(key) || [];
      list.push(h);
      map.set(key, list);
    }
    return Array.from(map.entries())
      .map(([groupKey, copies]) => {
        const ordered = [...copies].sort(
          (a, b) =>
            (b.upgradeCount || 0) - (a.upgradeCount || 0) ||
            (b.equippedSkillId ? 1 : 0) - (a.equippedSkillId ? 1 : 0)
        );
        const mainHero = ordered[0];
        const sacrifices = ordered.slice(1).reverse();
        const nextRarity = NEXT_RARITY[mainHero.rarity];
        const ascCost = getAscensionCurrencyCost(mainHero);
        return {
          groupKey,
          mainHero,
          sacrifices,
          totalCount: copies.length,
          nextRarity,
          ascCost,
          canAscend: Boolean(nextRarity) && copies.length >= 3,
        };
      })
      .sort((a, b) => {
        if (a.canAscend !== b.canAscend) return a.canAscend ? -1 : 1;
        if ((a.totalCount >= 2) !== (b.totalCount >= 2)) {
          return a.totalCount >= 2 ? -1 : 1;
        }
        const rarDiff = RARITY_RANK[a.mainHero.rarity] - RARITY_RANK[b.mainHero.rarity];
        if (rarDiff !== 0) return rarDiff;
        return computeHeroPower(a.mainHero) - computeHeroPower(b.mainHero);
      });
  }, [sortedRoster]);

  const readyAscendCount = useMemo(
    () => ascendGroups.filter((g) => g.canAscend).length,
    [ascendGroups]
  );

  const [selectedAscendGroupKey, setSelectedAscendGroupKey] = useState<string>('');
  const activeAscendGroup = useMemo(
    () =>
      ascendGroups.find((g) => g.groupKey === selectedAscendGroupKey) ||
      ascendGroups[0] ||
      null,
    [ascendGroups, selectedAscendGroupKey]
  );

  const [selectedHeroId, setSelectedHeroId] = useState<string>(
    () => sortedRoster[0]?.id || ''
  );
  const [selectedShardKey, setSelectedShardKey] = useState<string>(() => {
    const firstHero = sortedRoster[0];
    if (!firstHero) return 'basalt_golem';
    const info = fusionSummary.byHeroId.get(firstHero.id);
    if (info?.craftableNowPartners[0]) return info.craftableNowPartners[0];
    if (info?.readyShardsPartners[0]) return info.readyShardsPartners[0];
    const firstCompat = getSupportedFusionsForHero(firstHero.templateKey)[0];
    return firstCompat ? getPartnerKeyForFusion(firstCompat, firstHero.templateKey) : 'basalt_golem';
  });

  useEffect(() => {
    if (!initialHeroId) return;
    const target = roster.find(
      (h) => h.id === initialHeroId && !REALM_BOSS_KEYS.has(h.templateKey)
    );
    if (!target) return;
    setMode('fusion');
    setSelectedHeroId(target.id);
    const readiness = getHeroFusionReadiness(target, genes, coins, gems);
    const preferredPartner =
      readiness.craftableNowPartners[0] || readiness.readyShardsPartners[0];
    if (preferredPartner) {
      setSelectedShardKey(preferredPartner);
    } else {
      const firstSupported = getSupportedFusionsForHero(target.templateKey)[0];
      if (firstSupported) {
        setSelectedShardKey(getPartnerKeyForFusion(firstSupported, target.templateKey));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHeroId]);

  const selectedHero = useMemo(
    () =>
      sortedRoster.find((h) => h.id === selectedHeroId) ||
      sortedRoster[0] ||
      null,
    [sortedRoster, selectedHeroId]
  );

  const selectedHeroReadiness = selectedHero
    ? fusionSummary.byHeroId.get(selectedHero.id)
    : undefined;

  const readyPartnerKeysForHero = useMemo(
    () => new Set(selectedHeroReadiness?.readyShardsPartners || []),
    [selectedHeroReadiness]
  );

  const craftablePartnerKeysForHero = useMemo(
    () => new Set(selectedHeroReadiness?.craftableNowPartners || []),
    [selectedHeroReadiness]
  );

  const compatiblePartners = useMemo(() => {
    if (!selectedHero) return [];
    const compatList = CHARACTERS_24.filter(
      (tpl) =>
        tpl.key !== selectedHero.templateKey &&
        Boolean(getExactFusion(selectedHero.templateKey, tpl.key))
    );

    const getPartnerTier = (tpl: CharacterTemplate): number => {
      if (selectedHero.mutationTraits.infusedGeneKeys.includes(tpl.key)) return 1;
      if (craftablePartnerKeysForHero.has(tpl.key)) return 4;
      if (readyPartnerKeysForHero.has(tpl.key)) return 3;
      return 2;
    };

    return compatList.sort((a, b) => {
      const tierDiff = getPartnerTier(b) - getPartnerTier(a);
      if (tierDiff !== 0) return tierDiff;
      const rarDiff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
      if (rarDiff !== 0) return rarDiff;
      return computeTemplatePower(a) - computeTemplatePower(b);
    });
  }, [selectedHero, readyPartnerKeysForHero, craftablePartnerKeysForHero]);

  const selectedPartnerTpl = useMemo(() => {
    const matched = compatiblePartners.find((tpl) => tpl.key === selectedShardKey);
    return matched || compatiblePartners[0] || CHARACTER_MAP[selectedShardKey] || CHARACTERS_24[0];
  }, [compatiblePartners, selectedShardKey]);

  const activePartnerKey = selectedPartnerTpl.key;
  const ownedShardCount = genes[activePartnerKey] || 0;
  const requiredShardCount = selectedPartnerTpl.geneFusionCost;

  const isSameSpecies =
    Boolean(selectedHero) && selectedHero?.templateKey === activePartnerKey;

  const alreadyFusedThisPartner =
    Boolean(selectedHero) &&
    Boolean(selectedHero?.mutationTraits.infusedGeneKeys.includes(activePartnerKey));

  const previewResult = useMemo(() => {
    if (!selectedHero) return null;
    return previewGeneMutation(selectedHero, selectedPartnerTpl);
  }, [selectedHero, selectedPartnerTpl]);

  const previewMutant = previewResult?.mutatedHero || null;
  const previewFusionInfo = previewResult?.fusionDef || null;
  const isCompatible = Boolean(previewResult?.compatible && previewMutant);

  const fusionCost = useMemo(() => {
    if (!selectedHero) return { coins: 200, gems: 10 };
    return getFusionCurrencyCost(
      selectedHero,
      selectedPartnerTpl,
      previewMutant?.rarity
    );
  }, [selectedHero, selectedPartnerTpl, previewMutant?.rarity]);

  const canFuse =
    Boolean(selectedHero) &&
    isCompatible &&
    !isSameSpecies &&
    !alreadyFusedThisPartner &&
    ownedShardCount >= requiredShardCount &&
    coins >= fusionCost.coins &&
    gems >= fusionCost.gems;

  const handleSelectHero = (hero: HeroUnit) => {
    setSelectedHeroId(hero.id);
    const readiness = fusionSummary.byHeroId.get(hero.id);
    const preferred =
      readiness?.craftableNowPartners[0] || readiness?.readyShardsPartners[0];
    if (preferred) {
      setSelectedShardKey(preferred);
      return;
    }
    const firstSupported = getSupportedFusionsForHero(hero.templateKey)[0];
    if (firstSupported) {
      setSelectedShardKey(
        getPartnerKeyForFusion(firstSupported, hero.templateKey)
      );
    }
  };

  const executeFusion = (hero: HeroUnit, partnerTpl: CharacterTemplate) => {
    if (!hero || hero.templateKey === partnerTpl.key) return;
    if (hero.mutationTraits.infusedGeneKeys.includes(partnerTpl.key)) return;
    if ((genes[partnerTpl.key] || 0) < partnerTpl.geneFusionCost) return;

    const preview = previewGeneMutation(hero, partnerTpl);
    if (!preview.compatible || !preview.mutatedHero) return;

    const cost = getFusionCurrencyCost(
      hero,
      partnerTpl,
      preview.mutatedHero.rarity
    );
    if (coins < cost.coins || gems < cost.gems) return;

    const mutated = preview.mutatedHero;
    const baseNameStr = hero.mutationTraits.chimeraFormId
      ? hero.nameFa
      : getCharName(hero.templateKey, lang, hero.nameFa);
    const partnerNameStr = getCharName(partnerTpl, lang);

    soundFx.playFusionSuccess();
    onInfuseGene(
      hero.id,
      mutated,
      partnerTpl.key,
      partnerTpl.geneFusionCost,
      cost.coins,
      cost.gems
    );

    clearShowcaseTimers();
    setFusionShowcase({
      stage: 'converging',
      baseHero: hero,
      partnerTpl,
      resultHero: mutated,
      baseName: baseNameStr,
      partnerName: partnerNameStr,
    });

    const t1 = window.setTimeout(() => {
      soundFx.playHeroLevelUp();
      setFusionShowcase((cur) =>
        cur ? { ...cur, stage: 'emerged' } : null
      );
    }, 680);
    const t2 = window.setTimeout(() => {
      setFusionShowcase(null);
    }, 3400);
    showcaseTimersRef.current = [t1, t2];

    triggerFlashSuccess(
      tr(
        lang,
        `ترکیب «${baseNameStr}» و «${partnerNameStr}» انجام شد و «${mutated.nameFa}» خلق گردید!`,
        `Fused "${baseNameStr}" with "${partnerNameStr}" into "${mutated.nameFa}"!`
      ),
      4000
    );
  };

  const handleFuse = () => {
    if (!selectedHero || !canFuse) return;
    executeFusion(selectedHero, selectedPartnerTpl);
  };

  const totalShardsOwned = useMemo(
    () => Object.values(genes).reduce((sum, n) => sum + n, 0),
    [genes]
  );

  const currentEff = selectedHero ? getEffectiveHeroStats(selectedHero) : null;
  const previewEff = previewMutant ? getEffectiveHeroStats(previewMutant) : null;

  const baseDisplayName = selectedHero
    ? selectedHero.mutationTraits.chimeraFormId
      ? selectedHero.nameFa
      : getCharName(selectedHero.templateKey, lang, selectedHero.nameFa)
    : '';

  const partnerDisplayName = getCharName(selectedPartnerTpl, lang);

  // Unified Chimera Catalog & Recipes Data
  const catalogData = useMemo(() => {
    const items = EXACT_FUSIONS.map((form, index) => {
      const baseTpl = CHARACTER_MAP[form.baseKey];
      const donorTpl = CHARACTER_MAP[form.donorKey];
      const ownedMutant =
        roster.find((h) => h.mutationTraits?.chimeraFormId === form.id) || null;
      const isUnlocked = Boolean(ownedMutant);

      const baseOwned = roster.find(
        (h) =>
          h.templateKey === form.baseKey &&
          !h.mutationTraits.infusedGeneKeys.includes(form.donorKey)
      );
      const donorOwned = roster.find(
        (h) =>
          h.templateKey === form.donorKey &&
          !h.mutationTraits.infusedGeneKeys.includes(form.baseKey)
      );
      const baseShardsReady = Boolean(
        baseTpl && (genes[form.baseKey] || 0) >= baseTpl.geneFusionCost
      );
      const donorShardsReady = Boolean(
        donorTpl && (genes[form.donorKey] || 0) >= donorTpl.geneFusionCost
      );

      let selectableHero: HeroUnit | null = null;
      let selectablePartnerKey = form.donorKey;
      let isShardsReady = false;

      if (baseOwned && donorShardsReady) {
        selectableHero = baseOwned;
        selectablePartnerKey = form.donorKey;
        isShardsReady = true;
      } else if (donorOwned && baseShardsReady) {
        selectableHero = donorOwned;
        selectablePartnerKey = form.baseKey;
        isShardsReady = true;
      } else if (baseOwned) {
        selectableHero = baseOwned;
        selectablePartnerKey = form.donorKey;
      } else if (donorOwned) {
        selectableHero = donorOwned;
        selectablePartnerKey = form.baseKey;
      }

      const partnerTpl = CHARACTER_MAP[selectablePartnerKey] || donorTpl;
      const ownedShardQty = genes[selectablePartnerKey] || 0;
      const neededShardQty = partnerTpl?.geneFusionCost || 20;

      const rA = baseTpl ? RARITY_RANK[baseTpl.rarity] : 0;
      const rB = donorTpl ? RARITY_RANK[donorTpl.rarity] : 0;
      const maxRank = Math.max(rA, rB);
      const fusedRank = rA >= 3 && rB >= 3 ? Math.min(4, maxRank + 1) : maxRank;
      const fusedRarity =
        ownedMutant?.rarity || RARITY_ORDER[fusedRank] || 'rare';
      const fusedSkill = ownedMutant?.uniqueSkill || createFusedUniqueSkill(form);

      const previewUnit =
        ownedMutant ||
        (baseTpl && donorTpl
          ? previewGeneMutation(
              createHeroFromTemplate(baseTpl, `guide-m-${form.id}`),
              donorTpl
            ).mutatedHero
          : null);
      const previewPower = previewUnit ? computeHeroPower(previewUnit) : 0;
      const zoomPayload = previewUnit ? getHeroZoomPayload(previewUnit) : null;

      const fusionCost =
        selectableHero && partnerTpl
          ? getFusionCurrencyCost(selectableHero, partnerTpl, fusedRarity)
          : null;

      const isCraftableNow = Boolean(
        selectableHero &&
          isShardsReady &&
          partnerTpl &&
          fusionCost &&
          coins >= fusionCost.coins &&
          gems >= fusionCost.gems
      );

      return {
        index: index + 1,
        form,
        baseTpl,
        donorTpl,
        partnerTpl,
        isUnlocked,
        isShardsReady,
        isCraftableNow,
        selectableHero,
        selectablePartnerKey,
        ownedShardQty,
        neededShardQty,
        fusionCost,
        fusedRarity,
        fusedSkill,
        previewTraits: previewUnit?.mutationTraits || {
          infusedGeneKeys: [form.donorKey],
          chimeraFormId: form.id,
        },
        previewPower,
        zoomPayload,
        primaryElement: baseTpl?.element || 'void',
        secondaryElement: donorTpl?.element || 'void',
      };
    });

    const unlockedCount = items.filter((item) => item.isUnlocked).length;
    const readyCount = items.filter((item) => item.isShardsReady).length;
    return { items, unlockedCount, readyCount };
  }, [roster, genes, coins, gems]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return catalogData.items
      .filter((item) => {
        if (catalogStatusFilter === 'unlocked' && !item.isUnlocked) return false;
        if (catalogStatusFilter === 'ready' && !item.isShardsReady) return false;
        if (
          catalogElemFilter !== 'all' &&
          item.primaryElement !== catalogElemFilter &&
          item.secondaryElement !== catalogElemFilter
        ) {
          return false;
        }
        if (!q) return true;
        const searchText = [
          item.form.nameFa,
          item.form.descriptionFa,
          item.fusedSkill.nameFa,
          item.baseTpl?.nameFa,
          item.baseTpl ? getCharName(item.baseTpl, 'en') : '',
          item.donorTpl?.nameFa,
          item.donorTpl ? getCharName(item.donorTpl, 'en') : '',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchText.includes(q);
      })
      .sort((a, b) => {
        if (a.isCraftableNow !== b.isCraftableNow) return a.isCraftableNow ? -1 : 1;
        if (a.isShardsReady !== b.isShardsReady) return a.isShardsReady ? -1 : 1;
        if (a.isUnlocked !== b.isUnlocked) return a.isUnlocked ? -1 : 1;
        return a.index - b.index;
      });
  }, [
    catalogData.items,
    catalogSearch,
    catalogElemFilter,
    catalogStatusFilter,
  ]);

  const handleAscendAllReady = () => {
    const readyGroups = ascendGroups.filter((g) => g.canAscend);
    if (readyGroups.length === 0) return;
    let remCoins = coins;
    let remGems = gems;
    let count = 0;
    for (const g of readyGroups) {
      if (remCoins < g.ascCost.coins || remGems < g.ascCost.gems) continue;
      const twoSacrifices = g.sacrifices.slice(0, 2);
      if (twoSacrifices.length === 2) {
        onAscendHeroes(
          g.mainHero.id,
          twoSacrifices.map((s) => s.id)
        );
        remCoins -= g.ascCost.coins;
        remGems -= g.ascCost.gems;
        count++;
      }
    }
    if (count > 0) {
      triggerFlashSuccess(
        tr(
          lang,
          `${count} گروه کارت آماده با موفقیت ارتقای کمیابی یافتند!`,
          `Ascended ${count} ready card sets!`
        ),
        3600
      );
    } else {
      triggerFlashSuccess(
        tr(
          lang,
          'سکه یا الماس کافی برای تکامل کارت‌های آماده ندارید.',
          'Not enough Coins or Gems to evolve ready card sets.'
        ),
        3200
      );
    }
  };

  return (
    <div className="h-full flex flex-col min-h-0 overflow-hidden gap-2.5">
      {/* === CLEAN 1-ROW LAB HEADER (2 PRIMARY MODES + CATALOG BUTTON) === */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={tr(lang, 'حالت‌های آزمایشگاه کیمرا', 'Chimera Lab Modes')}
          className="grid grid-cols-2 p-1 bg-[#0B101A]/90 border border-white/10 rounded-xl gap-1 w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'fusion'}
            onClick={() => setMode('fusion')}
            className={`tactile-press min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'fusion'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>{tr(lang, 'ترکیب کیمرا', 'Fusion')}</span>
            {fusionSummary.uniqueReadyFormCount > 0 && (
              <span
                className={`font-mono-num text-[10.5px] font-black ${
                  mode === 'fusion' ? 'text-slate-900' : 'text-emerald-300'
                }`}
              >
                ({fusionSummary.uniqueReadyFormCount})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'ascend'}
            onClick={() => setMode('ascend')}
            className={`tactile-press min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5 ${
              mode === 'ascend'
                ? 'bg-emerald-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Star size={14} aria-hidden="true" />
            <span>{tr(lang, 'تکامل (۳×)', 'Evolve (3×)')}</span>
            {readyAscendCount > 0 && (
              <span
                className={`font-mono-num text-[10.5px] font-black ${
                  mode === 'ascend' ? 'text-slate-900' : 'text-emerald-300'
                }`}
              >
                ({readyAscendCount})
              </span>
            )}
          </button>
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300 font-mono-num">
            <span>
              {tr(lang, 'نشان‌ها:', 'Shards:')}{' '}
              <strong className="text-cyan-300">{totalShardsOwned.toLocaleString('en-US')}</strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>
              {tr(lang, 'آماده:', 'Ready:')}{' '}
              <strong className="text-emerald-300">{fusionSummary.uniqueReadyFormCount}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              setCatalogOpen(true);
            }}
            className="tactile-press min-h-[38px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#111827] hover:bg-[#192338] border border-amber-400/35 text-amber-200 font-extrabold text-xs flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookMarked size={14} className="text-amber-300 shrink-0" aria-hidden="true" />
            <span>{tr(lang, 'دانشنامه کیمرا', 'Chimera Catalog')}</span>
            <span className="font-mono-num text-[11px] text-slate-300">
              {catalogData.unlockedCount}/{EXACT_FUSIONS.length}
            </span>
          </button>
        </div>
      </div>

      {flashSuccess && (
        <div className="animate-fade-slide-up shrink-0 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={15} className="text-emerald-300 shrink-0" aria-hidden="true" />
          <span>{flashSuccess}</span>
        </div>
      )}

      {/* === TAB 1: CHIMERA FUSION === */}
      {mode === 'fusion' && selectedHero && currentEff ? (
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-3 overflow-y-auto lg:overflow-hidden pb-4 lg:pb-0">
          {/* Left/Main: Compatible Partners Strip + Fusion Altar */}
          <div className="lg:col-span-7 flex flex-col justify-between lg:h-full lg:overflow-y-auto bg-[#101622]/90 border border-white/10 rounded-2xl p-3 sm:p-4 gap-3">
            {/* Compatible Partners ONLY for the selected owned hero */}
            <div className="space-y-2 pb-2.5 border-b border-white/10">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-cyan-300 truncate">
                  {tr(
                    lang,
                    `گزینه‌های قابل ترکیب با «${baseDisplayName}»`,
                    `Compatible Partners for "${baseDisplayName}"`
                  )}
                </span>
                <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                  {compatiblePartners.length} {tr(lang, 'مورد قابل ترکیب', 'Compatible')}
                </span>
              </div>

              {compatiblePartners.length === 0 ? (
                <div className="py-3 px-3 rounded-xl bg-[#0A0F18] border border-white/10 text-xs text-slate-400 text-center">
                  {tr(
                    lang,
                    'برای این قهرمان هیولای سازگاری ثبت نشده است.',
                    'No compatible fusion partners found for this hero.'
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {compatiblePartners.map((tpl) => {
                    const count = genes[tpl.key] || 0;
                    const enough = count >= tpl.geneFusionCost;
                    const selected = tpl.key === activePartnerKey;
                    const exactMatch = getExactFusion(selectedHero.templateKey, tpl.key);
                    const fusedAlready = selectedHero.mutationTraits.infusedGeneKeys.includes(tpl.key);
                    const isReadyPartner = Boolean(exactMatch && enough && !fusedAlready);
                    const rMeta = RARITY_META[tpl.rarity];

                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => setSelectedShardKey(tpl.key)}
                        className={`w-full relative overflow-hidden text-start p-2 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#162538] border-cyan-400 shadow'
                            : isReadyPartner
                            ? 'bg-[#0E2024] border-emerald-400/45 hover:border-emerald-300'
                            : 'bg-[#0A0F18] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="absolute inset-x-0 top-0 h-[2px]"
                          style={{ backgroundColor: rMeta.hex }}
                        />
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="w-11 h-11 rounded-lg bg-[#070B12] p-0.5 overflow-hidden flex items-end justify-center shrink-0">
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
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1">
                              <ElementIcon element={tpl.element} size={11} />
                              <span className="font-extrabold text-xs text-white truncate">
                                {getCharName(tpl, lang)}
                              </span>
                            </div>
                            {exactMatch && (
                              <div className="text-[10.5px] text-amber-300 font-bold truncate">
                                → {exactMatch.nameFa}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-end font-mono-num">
                          <div
                            dir="ltr"
                            className={`text-xs font-extrabold tabular-nums ${
                              enough ? 'text-emerald-400' : 'text-slate-200'
                            }`}
                          >
                            {count}/{tpl.geneFusionCost}
                          </div>
                          <div className="text-[9.5px] font-sans font-bold">
                            {fusedAlready ? (
                              <span className="text-slate-400">{tr(lang, 'ترکیب‌شده', 'Fused')}</span>
                            ) : isReadyPartner ? (
                              <span className="text-emerald-300">{tr(lang, 'آماده', 'Ready')}</span>
                            ) : (
                              <span className={rMeta.colorText}>
                                {getRarityName(tpl.rarity, lang, rMeta.nameFa)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3-Pedestal Visual Equation */}
            <div className="grid grid-cols-2 sm:grid-cols-11 gap-2 items-stretch">
              {/* Base Hero */}
              {(() => {
                const baseZoom = getHeroZoomPayload(selectedHero);
                return (
                  <button
                    type="button"
                    onClick={() =>
                      openSpriteZoom({
                        src: selectedHero.fullBodyUrl,
                        spriteCrop: selectedHero.spriteCrop,
                        templateKey: selectedHero.templateKey,
                        chimeraFormId: selectedHero.mutationTraits?.chimeraFormId,
                        nameFa: baseDisplayName,
                        subtitleFa: selectedHero.titleFa,
                        element: selectedHero.element,
                        rarity: baseZoom.rarity,
                        mutationTraits: selectedHero.mutationTraits,
                        facing: 'right',
                        stats: baseZoom.stats,
                        skill: baseZoom.skill,
                      })
                    }
                    className="col-span-1 sm:col-span-3 rounded-xl bg-[#0A0F18] border border-white/10 hover:border-white/25 p-2 flex flex-col items-center justify-between text-center gap-1 cursor-zoom-in transition-colors"
                  >
                    <span className="text-[10px] font-bold text-slate-400">
                      {tr(lang, 'قهرمان شما', 'Your Hero')}
                    </span>
                    <FullBodySprite
                      src={selectedHero.fullBodyUrl}
                      spriteCrop={selectedHero.spriteCrop}
                      templateKey={selectedHero.templateKey}
                      nameFa={baseDisplayName}
                      element={selectedHero.element}
                      mutationTraits={selectedHero.mutationTraits}
                      facing="right"
                      zoomable={false}
                      className="w-16 h-16 sm:w-[72px] sm:h-[72px]"
                    />
                    <div className="w-full min-w-0">
                      <div className="font-bold text-xs text-white truncate">
                        {baseDisplayName}
                      </div>
                      <div className={`text-[10px] font-bold ${RARITY_META[selectedHero.rarity].colorText}`}>
                        {getRarityName(selectedHero.rarity, lang, RARITY_META[selectedHero.rarity].nameFa)}
                      </div>
                    </div>
                  </button>
                );
              })()}

              {/* Plus */}
              <div className="hidden sm:flex sm:col-span-1 items-center justify-center text-cyan-300">
                <Plus size={18} aria-hidden="true" />
              </div>

              {/* Partner Monster */}
              {(() => {
                const partnerZoom = getTemplateZoomPayload(selectedPartnerTpl);
                return (
                  <button
                    type="button"
                    onClick={() =>
                      openSpriteZoom({
                        src: selectedPartnerTpl.fullBodyUrl,
                        spriteCrop: selectedPartnerTpl.spriteCrop,
                        templateKey: selectedPartnerTpl.key,
                        nameFa: partnerDisplayName,
                        subtitleFa: selectedPartnerTpl.titleFa,
                        element: selectedPartnerTpl.element,
                        rarity: partnerZoom.rarity,
                        facing: 'left',
                        stats: partnerZoom.stats,
                        skill: partnerZoom.skill,
                      })
                    }
                    className="col-span-1 sm:col-span-3 rounded-xl bg-[#0A0F18] border border-cyan-400/25 hover:border-cyan-300/50 p-2 flex flex-col items-center justify-between text-center gap-1 cursor-zoom-in transition-colors"
                  >
                    <span className="text-[10px] font-bold text-cyan-300">
                      {tr(lang, 'جفت سازگار', 'Partner')}
                    </span>
                    <FullBodySprite
                      src={selectedPartnerTpl.fullBodyUrl}
                      spriteCrop={selectedPartnerTpl.spriteCrop}
                      templateKey={selectedPartnerTpl.key}
                      nameFa={partnerDisplayName}
                      element={selectedPartnerTpl.element}
                      facing="left"
                      zoomable={false}
                      className="w-16 h-16 sm:w-[72px] sm:h-[72px]"
                    />
                    <div className="w-full min-w-0">
                      <div className="font-bold text-xs text-cyan-200 truncate">
                        {partnerDisplayName}
                      </div>
                      <div className={`text-[10px] font-bold ${RARITY_META[selectedPartnerTpl.rarity].colorText}`}>
                        {getRarityName(selectedPartnerTpl.rarity, lang, RARITY_META[selectedPartnerTpl.rarity].nameFa)}
                      </div>
                    </div>
                  </button>
                );
              })()}

              {/* Arrow */}
              <div className="col-span-2 sm:col-span-1 flex items-center justify-center">
                <ArrowLeft
                  size={18}
                  className={`-rotate-90 sm:rotate-0 transition-colors ${
                    lang === 'en' ? 'sm:rotate-180' : ''
                  } ${isCompatible ? 'text-amber-400' : 'text-rose-400/60'}`}
                  aria-hidden="true"
                />
              </div>

              {/* Result Pedestal */}
              {isCompatible && previewMutant ? (
                (() => {
                  const resultZoom = getHeroZoomPayload(previewMutant);
                  const keyCount = getHeroKeyStrengths(previewMutant).length;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        openSpriteZoom({
                          src: previewMutant.fullBodyUrl,
                          spriteCrop: previewMutant.spriteCrop,
                          templateKey: previewMutant.templateKey,
                          chimeraFormId: previewMutant.mutationTraits?.chimeraFormId,
                          nameFa: previewMutant.nameFa,
                          subtitleFa: previewMutant.titleFa,
                          element: previewMutant.element,
                          rarity: resultZoom.rarity,
                          mutationTraits: previewMutant.mutationTraits,
                          facing: 'right',
                          stats: resultZoom.stats,
                          skill: resultZoom.skill,
                        })
                      }
                      title={tr(lang, 'برای بزرگ‌نمایی و آمار کامل کلیک کنید', 'Click to inspect full form')}
                      className="relative col-span-2 sm:col-span-3 rounded-xl bg-gradient-to-b from-amber-500/12 to-[#0A0F18] border border-amber-400/50 hover:border-amber-300 p-2 flex flex-col items-center justify-between text-center gap-1 cursor-zoom-in transition-colors"
                    >
                      <Maximize2
                        size={12}
                        className="absolute top-2 end-2 text-amber-300/80"
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-extrabold text-amber-300">
                        {tr(lang, 'نتیجه کیمرا', 'Chimera Result')}
                      </span>
                      <FullBodySprite
                        src={previewMutant.fullBodyUrl}
                        spriteCrop={previewMutant.spriteCrop}
                        templateKey={previewMutant.templateKey}
                        chimeraFormId={previewMutant.mutationTraits?.chimeraFormId}
                        nameFa={previewMutant.nameFa}
                        element={previewMutant.element}
                        mutationTraits={previewMutant.mutationTraits}
                        facing="right"
                        zoomable={false}
                        className="w-20 h-20 sm:w-[82px] sm:h-[82px]"
                      />
                      <div className="w-full min-w-0">
                        <div className="font-extrabold text-xs text-amber-200 truncate">
                          {previewMutant.nameFa}
                        </div>
                        <div className="text-[10px] font-bold flex items-center justify-center gap-1">
                          <span className={RARITY_META[previewMutant.rarity].colorText}>
                            {getRarityName(previewMutant.rarity, lang, RARITY_META[previewMutant.rarity].nameFa)}
                          </span>
                          {keyCount >= 2 && (
                            <>
                              <span className="text-slate-600" aria-hidden="true">·</span>
                              <span className="text-emerald-300">
                                {formatKeyCountBadge(keyCount, lang)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })()
              ) : (
                <div className="col-span-2 sm:col-span-3 rounded-xl bg-rose-950/15 border border-dashed border-rose-500/40 p-3 flex flex-col items-center justify-center text-center gap-1 min-h-[120px]">
                  <Lock size={20} className="text-rose-300" aria-hidden="true" />
                  <span className="text-xs font-bold text-rose-300">
                    {tr(lang, 'ترکیب ناممکن', 'Incompatible')}
                  </span>
                </div>
              )}
            </div>

            {/* Direct Unified Stats + Unique Skill Preview */}
            <div className="pt-2.5 border-t border-white/10 space-y-2.5">
              {isCompatible && previewFusionInfo && previewMutant && previewEff ? (
                <>
                  <p className="text-xs text-slate-300 text-center leading-relaxed">
                    {previewFusionInfo.descriptionFa}
                  </p>

                  {/* 5-Metric Comparison Strip */}
                  <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-5 gap-1.5 font-mono-num">
                    {(
                      [
                        {
                          label: 'HP',
                          potKey: 'hp' as PrimaryStrength,
                          cur: currentEff.hp,
                          next: previewEff.hp,
                          color: 'text-emerald-400',
                        },
                        {
                          label: 'ATK',
                          potKey: 'atk' as PrimaryStrength,
                          cur: currentEff.atk,
                          next: previewEff.atk,
                          color: 'text-orange-400',
                        },
                        {
                          label: 'DEF',
                          potKey: 'def' as PrimaryStrength,
                          cur: currentEff.def,
                          next: previewEff.def,
                          color: 'text-cyan-300',
                        },
                        {
                          label: 'MP',
                          potKey: 'mp' as PrimaryStrength,
                          cur: currentEff.mp,
                          next: previewEff.mp,
                          color: 'text-sky-300',
                        },
                        {
                          label: tr(lang, 'ضربه', 'SPD'),
                          potKey: 'spd' as PrimaryStrength,
                          cur: `${currentEff.attackIntervalSec}s`,
                          next: `${previewEff.attackIntervalSec}s`,
                          color: 'text-amber-300',
                        },
                      ] as const
                    ).map((row) => {
                      const isPotential = hasHeroKeyStrength(previewMutant, row.potKey);
                      return (
                        <div
                          key={row.label}
                          className={`px-2 py-1.5 rounded-lg border text-center ${
                            isPotential
                              ? 'bg-emerald-950/25 border-emerald-400/40'
                              : 'bg-[#0A0F18] border-white/5'
                          }`}
                        >
                          <div className="text-[10px] text-slate-400 font-sans flex items-center justify-center gap-1">
                            <span>{row.label}</span>
                            {isPotential && (
                              <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                            )}
                          </div>
                          <div
                            dir="ltr"
                            className={`flex items-center justify-center gap-1 text-[11px] font-extrabold mt-0.5 tabular-nums ${row.color}`}
                          >
                            <span>{row.cur}</span>
                            <ArrowRight size={9} className="shrink-0 opacity-80" aria-hidden="true" />
                            <span>{row.next}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Direct Unique Skill Row */}
                  <div className="px-3 py-2 rounded-xl bg-[#0A0F18] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SkillEmblem
                        skillId={previewMutant.uniqueSkill.id}
                        element={previewMutant.uniqueSkill.element}
                        kind={previewMutant.uniqueSkill.kind}
                        rarity={previewMutant.rarity}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                          <Flame size={12} className="shrink-0" aria-hidden="true" />
                          <span className="truncate">{previewMutant.uniqueSkill.nameFa}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          {previewMutant.uniqueSkill.descriptionFa}
                        </p>
                      </div>
                    </div>
                    <div
                      dir="ltr"
                      className="text-[11px] font-mono-num font-bold text-sky-300 shrink-0"
                    >
                      {previewMutant.uniqueSkill.manaCost} MP · ×{previewMutant.uniqueSkill.powerMultiplier}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-4 text-center text-xs text-slate-400">
                  {tr(
                    lang,
                    'یکی از جفت‌های قابل ترکیب را در بالا انتخاب کنید.',
                    'Select a compatible fusion partner above.'
                  )}
                </div>
              )}
            </div>

            {/* Clean Action Footer */}
            <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs text-slate-300 font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>
                  {tr(lang, 'نشان', 'Shards')}{' '}
                  <strong className="text-cyan-300 font-sans">{partnerDisplayName}</strong>:{' '}
                  <strong className={ownedShardCount >= requiredShardCount ? 'text-emerald-300' : 'text-rose-300'}>
                    {ownedShardCount}/{requiredShardCount}
                  </strong>
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    coins >= fusionCost.coins ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  <Coins size={12} aria-hidden="true" />
                  <span>{fusionCost.coins.toLocaleString('en-US')}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    gems >= fusionCost.gems ? 'text-sky-300' : 'text-rose-300'
                  }`}
                >
                  <Gem size={12} aria-hidden="true" />
                  <span>{fusionCost.gems.toLocaleString('en-US')}</span>
                </span>
              </div>

              <button
                type="button"
                disabled={!canFuse}
                onClick={handleFuse}
                className="tactile-press min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
              >
                {isCompatible ? (
                  <Sparkles size={15} aria-hidden="true" />
                ) : (
                  <Lock size={15} aria-hidden="true" />
                )}
                <span>
                  {isSameSpecies
                    ? tr(lang, 'هیولای دوم را متفاوت انتخاب کنید', 'Pick a Different Partner')
                    : !isCompatible
                    ? tr(lang, 'ترکیب ناممکن', 'Incompatible Pair')
                    : alreadyFusedThisPartner
                    ? tr(lang, 'این ترکیب انجام شده است', 'Already Fused')
                    : ownedShardCount < requiredShardCount
                    ? tr(lang, `نیاز به ${requiredShardCount} نشان`, `Need ${requiredShardCount} Shards`)
                    : coins < fusionCost.coins
                    ? tr(lang, `سکه کافی نیست`, `Need Coins`)
                    : gems < fusionCost.gems
                    ? tr(lang, `الماس کافی نیست`, `Need Gems`)
                    : tr(lang, `ترکیب با ${partnerDisplayName}`, `Fuse with ${partnerDisplayName}`)}
                </span>
              </button>
            </div>
          </div>

          {/* Right Panel: Owned Heroes List (Replaces old Step-2 Partner Selector) */}
          <div className="lg:col-span-5 flex flex-col lg:min-h-0 lg:overflow-hidden bg-[#101622]/90 border border-white/10 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs sm:text-sm font-extrabold text-amber-300">
                {tr(lang, 'قهرمان‌های شما', 'Your Heroes')}
              </span>
              <span className="text-[11px] font-mono-num text-slate-400">
                {sortedRoster.length} {tr(lang, 'قهرمان', 'Heroes')}
              </span>
            </div>

            {/* Filter: All vs Ready Only */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0A0F18] rounded-xl border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setOnlyReadyBaseHeroes(false)}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  !onlyReadyBaseHeroes
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tr(lang, `همه قهرمان‌ها (${sortedRoster.length})`, `All (${sortedRoster.length})`)}
              </button>
              <button
                type="button"
                onClick={() => setOnlyReadyBaseHeroes(true)}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  onlyReadyBaseHeroes
                    ? 'bg-emerald-400 text-slate-950'
                    : fusionSummary.readyHeroCount > 0
                    ? 'text-emerald-300 hover:bg-emerald-500/10'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tr(lang, `آماده ترکیب (${fusionSummary.readyHeroCount})`, `Ready (${fusionSummary.readyHeroCount})`)}
              </button>
            </div>

            {/* Owned Heroes List */}
            <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto space-y-2 pb-4 lg:pl-1">
              {(() => {
                const visibleHeroes = onlyReadyBaseHeroes
                  ? sortedRoster.filter(
                      (h) => (fusionSummary.byHeroId.get(h.id)?.readyShardsPartners.length || 0) > 0
                    )
                  : sortedRoster;

                if (visibleHeroes.length === 0) {
                  return (
                    <div className="py-10 px-4 rounded-xl bg-[#0A0F18] border border-white/10 text-center space-y-2 text-xs text-slate-400">
                      <p>
                        {tr(
                          lang,
                          'هیچ قهرمانی با نشان کافی برای ترکیب فوری آماده نیست.',
                          'No hero has enough partner shards right now.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => setOnlyReadyBaseHeroes(false)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold cursor-pointer"
                      >
                        {tr(lang, 'نمایش همه قهرمان‌ها', 'Show All Heroes')}
                      </button>
                    </div>
                  );
                }

                return visibleHeroes.map((hero) => {
                  const rMeta = RARITY_META[hero.rarity];
                  const isActive = hero.id === selectedHero.id;
                  const hName = hero.mutationTraits.chimeraFormId
                    ? hero.nameFa
                    : getCharName(hero.templateKey, lang, hero.nameFa);
                  const heroReadyCount =
                    fusionSummary.byHeroId.get(hero.id)?.readyShardsPartners.length || 0;
                  const compatCount = getSupportedFusionsForHero(hero.templateKey).length;

                  return (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => handleSelectHero(hero)}
                      className={`w-full relative overflow-hidden text-start p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#1A2438] border-amber-400'
                          : heroReadyCount > 0
                          ? 'bg-[#0F1E24] border-emerald-400/45 hover:border-emerald-300'
                          : 'bg-[#0A0F18] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="absolute inset-x-0 top-0 h-[2px]"
                        style={{ backgroundColor: rMeta.hex }}
                      />
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-13 h-13 rounded-lg bg-[#070B12] p-1 overflow-hidden flex items-end justify-center shrink-0">
                          <FullBodySprite
                            src={hero.fullBodyUrl}
                            spriteCrop={hero.spriteCrop}
                            templateKey={hero.templateKey}
                            nameFa={hName}
                            element={hero.element}
                            mutationTraits={hero.mutationTraits}
                            facing="right"
                            zoomable={false}
                            className="w-11 h-11"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <ElementIcon element={hero.element} size={12} />
                            <span className="font-extrabold text-xs sm:text-sm text-white truncate">
                              {hName}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-400 flex items-center gap-1.5">
                            <span className={`font-bold ${rMeta.colorText}`}>
                              {getRarityName(hero.rarity, lang, rMeta.nameFa)}
                            </span>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span className="font-mono-num text-slate-300">
                              Lv {hero.upgradeCount}
                            </span>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span className="font-mono-num text-amber-300">
                              {computeHeroPower(hero).toLocaleString('en-US')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-end font-mono-num space-y-0.5">
                        {heroReadyCount > 0 ? (
                          <div className="text-[11px] font-extrabold text-emerald-300">
                            ★ {heroReadyCount} {tr(lang, 'آماده', 'Ready')}
                          </div>
                        ) : (
                          <div className="text-[10.5px] text-cyan-300/90 font-bold">
                            {compatCount} {tr(lang, 'سازگار', 'Compat')}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      ) : mode === 'ascend' ? (
        /* === TAB 2: 3-CARD DUPLICATE ASCENSION === */
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-3 overflow-y-auto lg:overflow-hidden pb-4 lg:pb-0">
          {/* Left: Duplicate Hero Groups */}
          <div className="lg:col-span-5 flex flex-col lg:min-h-0 lg:overflow-hidden bg-[#101622]/90 border border-white/10 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs shrink-0">
              <span className="font-extrabold text-white">
                {tr(lang, 'کارت‌های تکراری', 'Duplicate Groups')}
              </span>
              <div className="flex items-center gap-2">
                {readyAscendCount >= 2 && (
                  <button
                    type="button"
                    onClick={handleAscendAllReady}
                    className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    {tr(lang, `تکامل همه (${readyAscendCount})`, `Evolve All (${readyAscendCount})`)}
                  </button>
                )}
                <span className="text-emerald-300 font-mono-num font-bold">
                  {readyAscendCount} {tr(lang, 'آماده', 'Ready')}
                </span>
              </div>
            </div>

            <div className="lg:flex-1 lg:min-h-0 space-y-1.5 lg:overflow-y-auto lg:pl-1 pb-2">
              {ascendGroups.map((g) => {
                const rMeta = RARITY_META[g.mainHero.rarity];
                const nextMeta = g.nextRarity ? RARITY_META[g.nextRarity] : null;
                const isSelected = activeAscendGroup?.groupKey === g.groupKey;
                const hName = g.mainHero.mutationTraits.chimeraFormId
                  ? g.mainHero.nameFa
                  : getCharName(g.mainHero.templateKey, lang, g.mainHero.nameFa);

                return (
                  <button
                    key={g.groupKey}
                    type="button"
                    onClick={() => {
                      soundFx.playUiClick();
                      setSelectedAscendGroupKey(g.groupKey);
                    }}
                    className={`w-full text-start p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#172336] border-emerald-400'
                        : g.canAscend
                        ? 'bg-[#0F1F24] border-emerald-400/45 hover:border-emerald-300'
                        : 'bg-[#0A0F18] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FullBodySprite
                        src={g.mainHero.fullBodyUrl}
                        spriteCrop={g.mainHero.spriteCrop}
                        templateKey={g.mainHero.templateKey}
                        nameFa={hName}
                        element={g.mainHero.element}
                        mutationTraits={g.mainHero.mutationTraits}
                        facing="right"
                        className="w-12 h-12 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-white truncate">
                          {hName}
                        </div>
                        <div className="text-[11px] flex items-center gap-1 mt-0.5">
                          <span className={`font-bold ${rMeta.colorText}`}>
                            {getRarityName(g.mainHero.rarity, lang, rMeta.nameFa)}
                          </span>
                          {nextMeta && (
                            <>
                              {lang === 'en' ? (
                                <ArrowRight size={10} className="text-slate-500 shrink-0" aria-hidden="true" />
                              ) : (
                                <ArrowLeft size={10} className="text-slate-500 shrink-0" aria-hidden="true" />
                              )}
                              <span className={`font-bold ${nextMeta.colorText}`}>
                                {getRarityName(g.nextRarity!, lang, nextMeta.nameFa)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-end shrink-0 font-mono-num">
                      <div
                        className={`text-xs font-extrabold ${
                          g.canAscend
                            ? 'text-emerald-300'
                            : g.totalCount >= 2
                            ? 'text-cyan-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {g.nextRarity ? `${g.totalCount}/3` : 'MAX'}
                      </div>
                      {g.nextRarity && (
                        <div className="text-[10px] text-slate-400">
                          <span className={coins >= g.ascCost.coins ? 'text-amber-300' : 'text-rose-300'}>
                            {g.ascCost.coins.toLocaleString('en-US')}
                          </span>
                          {' · '}
                          <span className={gems >= g.ascCost.gems ? 'text-sky-300' : 'text-rose-300'}>
                            {g.ascCost.gems.toLocaleString('en-US')}♦
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: 3-Slot Ascension Chamber */}
          <div className="lg:col-span-7 lg:h-full lg:overflow-y-auto bg-[#101622]/90 border border-white/10 rounded-2xl p-3 sm:p-4 space-y-3">
            {activeAscendGroup ? (
              (() => {
                const { mainHero, sacrifices, nextRarity, canAscend, ascCost, totalCount } =
                  activeAscendGroup;
                const canAffordAscend = coins >= ascCost.coins && gems >= ascCost.gems;
                const canTriggerAscend = canAscend && canAffordAscend;
                const ascendedPreview = canAscend
                  ? ascendDuplicateHeroes(mainHero, sacrifices.slice(0, 2))
                  : null;
                const hName = mainHero.mutationTraits.chimeraFormId
                  ? mainHero.nameFa
                  : getCharName(mainHero.templateKey, lang, mainHero.nameFa);
                const slot1 = sacrifices[0] || null;
                const slot2 = sacrifices[1] || null;

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold text-white">
                          {tr(lang, `تکامل «${hName}»`, `Evolve "${hName}"`)}
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {nextRarity
                            ? tr(
                                lang,
                                `با ترکیب ۳ کارت یکسان از «${RARITY_META[mainHero.rarity].nameFa}» به «${RARITY_META[nextRarity].nameFa}» ارتقا می‌یابد.`,
                                `Merge 3 identical copies to evolve from ${getRarityName(mainHero.rarity, lang, RARITY_META[mainHero.rarity].nameFa)} to ${getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}.`
                              )
                            : tr(
                                lang,
                                'این کارت به بالاترین رده رسیده است.',
                                'Already at maximum Mythic tier.'
                              )}
                        </p>
                      </div>
                      <span className="text-xs font-mono-num font-bold text-cyan-300">
                        {totalCount} / 3 {tr(lang, 'کارت', 'Cards')}
                      </span>
                    </div>

                    {/* 3-Card Slots + Result */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 items-stretch">
                      <div className="rounded-xl bg-[#0A0F18] border border-amber-400/45 p-2.5 flex flex-col items-center text-center justify-between gap-1.5">
                        <span className="text-[10px] font-bold text-amber-300">
                          {tr(lang, 'کارت اصلی', 'Main')}
                        </span>
                        <FullBodySprite
                          src={mainHero.fullBodyUrl}
                          spriteCrop={mainHero.spriteCrop}
                          templateKey={mainHero.templateKey}
                          nameFa={hName}
                          element={mainHero.element}
                          mutationTraits={mainHero.mutationTraits}
                          facing="right"
                          className="w-16 h-16 sm:w-20 sm:h-20"
                        />
                        <div className="text-[11px] font-bold text-white truncate w-full">
                          Lv {mainHero.upgradeCount} · {getRarityName(mainHero.rarity, lang, RARITY_META[mainHero.rarity].nameFa)}
                        </div>
                      </div>

                      {[slot1, slot2].map((slot, idx) => (
                        <div
                          key={idx}
                          className={`rounded-xl p-2.5 flex flex-col items-center text-center justify-between gap-1.5 border ${
                            slot
                              ? 'bg-[#0A0F18] border-cyan-400/40'
                              : 'bg-[#080B12] border-dashed border-white/15 opacity-60'
                          }`}
                        >
                          <span className="text-[10px] font-bold text-cyan-300">
                            {tr(lang, `تکراری ${idx + 1}`, `Copy ${idx + 1}`)}
                          </span>
                          {slot ? (
                            <>
                              <FullBodySprite
                                src={slot.fullBodyUrl}
                                spriteCrop={slot.spriteCrop}
                                templateKey={slot.templateKey}
                                nameFa={hName}
                                element={slot.element}
                                mutationTraits={slot.mutationTraits}
                                facing="right"
                                className="w-16 h-16 sm:w-20 sm:h-20"
                              />
                              <div className="text-[11px] font-bold text-cyan-200">
                                Lv {slot.upgradeCount} · {tr(lang, 'آماده', 'Ready')}
                              </div>
                            </>
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs py-5">
                              <Lock size={18} className="mb-1" aria-hidden="true" />
                              <span>{tr(lang, 'خالی', 'Missing')}</span>
                            </div>
                          )}
                        </div>
                      ))}

                      <div
                        className={`rounded-xl p-2.5 flex flex-col items-center text-center justify-between gap-1.5 border ${
                          ascendedPreview && nextRarity
                            ? `${RARITY_META[nextRarity].borderClass} bg-gradient-to-b from-emerald-500/12 to-[#0A0F18]`
                            : 'bg-[#090C12] border-white/10'
                        }`}
                      >
                        <span className="text-[10px] font-extrabold text-emerald-300">
                          {tr(lang, 'نتیجه ارتقا', 'Result')}
                        </span>
                        <FullBodySprite
                          src={mainHero.fullBodyUrl}
                          spriteCrop={mainHero.spriteCrop}
                          templateKey={mainHero.templateKey}
                          nameFa={hName}
                          element={mainHero.element}
                          mutationTraits={mainHero.mutationTraits}
                          facing="right"
                          className="w-16 h-16 sm:w-20 sm:h-20"
                        />
                        <div className="text-[11px] font-extrabold">
                          {nextRarity ? (
                            <span className={RARITY_META[nextRarity].colorText}>
                              {getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}
                            </span>
                          ) : (
                            <span className="text-rose-300">MAX</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Stat Upgrade Breakdown */}
                    {nextRarity && (
                      <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-5 gap-1.5 font-mono-num">
                        {(() => {
                          const isMythicStep = nextRarity === 'mythic';
                          const isChimera = Boolean(mainHero.mutationTraits?.chimeraFormId);
                          const {
                            hpAtkMult,
                            defMult,
                            mpMult,
                            spdFactor,
                          } = getAscensionStepFactors(nextRarity, isChimera);
                          const spdMult = spdFactor;
                          const projectedKeys = {
                            ...mainHero,
                            secondaryStrength:
                              mainHero.secondaryStrength ||
                              (isMythicStep
                                ? getMythicSecondaryStrength(mainHero.primaryStrength, mainHero.role)
                                : undefined),
                          };
                          return (
                            [
                              {
                                label: 'HP',
                                potKey: 'hp' as PrimaryStrength,
                                cur: mainHero.baseStats.hp,
                                next: Math.round(mainHero.baseStats.hp * hpAtkMult),
                                color: 'text-emerald-400',
                              },
                              {
                                label: 'ATK',
                                potKey: 'atk' as PrimaryStrength,
                                cur: mainHero.baseStats.atk,
                                next: Math.round(mainHero.baseStats.atk * hpAtkMult),
                                color: 'text-orange-400',
                              },
                              {
                                label: 'DEF',
                                potKey: 'def' as PrimaryStrength,
                                cur: mainHero.baseStats.def,
                                next: Math.round(mainHero.baseStats.def * defMult),
                                color: 'text-cyan-300',
                              },
                              {
                                label: 'MP',
                                potKey: 'mp' as PrimaryStrength,
                                cur: mainHero.baseStats.mp,
                                next: Math.round(mainHero.baseStats.mp * mpMult),
                                color: 'text-sky-300',
                              },
                              {
                                label: tr(lang, 'ضربه', 'SPD'),
                                potKey: 'spd' as PrimaryStrength,
                                cur: `${mainHero.attackIntervalSec}s`,
                                next: `${Number(
                                  Math.max(0.85, mainHero.attackIntervalSec * spdMult).toFixed(2)
                                )}s`,
                                color: 'text-amber-300',
                              },
                            ] as const
                          ).map((row) => {
                            const isPotential = hasHeroKeyStrength(projectedKeys, row.potKey);
                            return (
                              <div
                                key={row.label}
                                className={`p-2 rounded-lg border text-center ${
                                  isPotential
                                    ? 'bg-emerald-950/25 border-emerald-400/40'
                                    : 'bg-[#0A0F18] border-white/5'
                                }`}
                              >
                                <div className="text-[10px] text-slate-400 font-sans flex items-center justify-center gap-1">
                                  <span>{row.label}</span>
                                  {isPotential && (
                                    <Star size={8} className="fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                                  )}
                                </div>
                                <div
                                  dir="ltr"
                                  className={`flex items-center justify-center gap-1 text-[11px] font-extrabold mt-0.5 tabular-nums ${row.color}`}
                                >
                                  <span>{row.cur}</span>
                                  <ArrowRight size={9} className="shrink-0 opacity-80" aria-hidden="true" />
                                  <span>{row.next}</span>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}

                    {/* Cost & Primary Action */}
                    {nextRarity && (
                      <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
                        <span className="text-slate-400 font-sans font-semibold">
                          {tr(lang, 'هزینه تکامل:', 'Cost:')}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center gap-1 font-bold ${coins >= ascCost.coins ? 'text-amber-300' : 'text-rose-300'}`}>
                            <Coins size={12} aria-hidden="true" />
                            <span>{ascCost.coins.toLocaleString('en-US')}</span>
                          </span>
                          <span className={`inline-flex items-center gap-1 font-bold ${gems >= ascCost.gems ? 'text-sky-300' : 'text-rose-300'}`}>
                            <Gem size={12} aria-hidden="true" />
                            <span>{ascCost.gems.toLocaleString('en-US')}</span>
                          </span>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!canTriggerAscend}
                      onClick={() => {
                        if (!canTriggerAscend || !nextRarity) return;
                        const twoSacrifices = sacrifices.slice(0, 2);
                        onAscendHeroes(
                          mainHero.id,
                          twoSacrifices.map((s) => s.id)
                        );
                        triggerFlashSuccess(
                          tr(
                            lang,
                            `۳ کارت «${hName}» به رده «${RARITY_META[nextRarity].nameFa}» تکامل یافتند!`,
                            `Merged 3 copies of "${hName}" into ${getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}!`
                          ),
                          3800
                        );
                      }}
                      className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles size={15} aria-hidden="true" />
                      <span>
                        {!nextRarity
                          ? tr(lang, 'حداکثر رده (اسطوره‌ای)', 'Maximum Tier Reached')
                          : !canAscend
                          ? tr(lang, `نیاز به ${Math.max(0, 3 - totalCount)} کارت تکراری دیگر`, `Need ${Math.max(0, 3 - totalCount)} more copies`)
                          : coins < ascCost.coins
                          ? tr(lang, 'سکه کافی نیست', 'Not Enough Coins')
                          : gems < ascCost.gems
                          ? tr(lang, 'الماس کافی نیست', 'Not Enough Gems')
                          : tr(lang, `تکامل به ${RARITY_META[nextRarity].nameFa}`, `Evolve to ${getRarityName(nextRarity, lang, RARITY_META[nextRarity].nameFa)}`)}
                      </span>
                    </button>
                  </>
                );
              })()
            ) : null}
          </div>
        </div>
      ) : null}

      {/* === UNIFIED CHIMERA CATALOG & RECIPES MODAL (111 FORMS) === */}
      {catalogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setCatalogOpen(false)}
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[90dvh] rounded-2xl bg-[#101622] border border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-[#0B101A] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-black text-white truncate">
                  {tr(
                    lang,
                    `دانشنامه و ترکیب‌های کیمرا (${EXACT_FUSIONS.length} فرم)`,
                    `Chimera Catalog & Recipes (${EXACT_FUSIONS.length})`
                  )}
                </h2>
                <p className="text-xs text-slate-400 font-mono-num mt-0.5">
                  <span className="text-emerald-300 font-bold">
                    {tr(lang, 'ساخته‌شده:', 'Unlocked:')} {catalogData.unlockedCount}/{EXACT_FUSIONS.length}
                  </span>
                  <span className="text-slate-600 mx-1.5" aria-hidden="true">·</span>
                  <span className="text-cyan-300 font-bold">
                    {tr(lang, 'آماده ساخت:', 'Ready:')} {catalogData.readyCount}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCatalogOpen(false)}
                aria-label={tr(lang, 'بستن', 'Close')}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={17} />
              </button>
            </div>

            {/* Clean Search + Filters */}
            <div className="shrink-0 px-3 sm:px-4 py-2.5 border-b border-white/10 bg-[#0D1320] flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[190px]">
                <Search
                  size={14}
                  className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={tr(
                    lang,
                    'جستجوی نام کیمرا یا قهرمان...',
                    'Search Chimera or hero name...'
                  )}
                  className="w-full ps-8 pe-3 py-1.5 rounded-xl bg-[#070B12] border border-white/15 focus:border-amber-400/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                />
              </div>

              <div className="flex items-center gap-1 bg-[#070B12] p-1 rounded-xl border border-white/10">
                {(
                  [
                    { id: 'all', label: tr(lang, 'همه', 'All') },
                    { id: 'ready', label: tr(lang, `آماده (${catalogData.readyCount})`, `Ready (${catalogData.readyCount})`) },
                    { id: 'unlocked', label: tr(lang, `باز شده (${catalogData.unlockedCount})`, `Unlocked (${catalogData.unlockedCount})`) },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCatalogStatusFilter(st.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      catalogStatusFilter === st.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setCatalogElemFilter('all')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                    catalogElemFilter === 'all'
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                      : 'bg-[#070B12] text-slate-300 border-white/10'
                  }`}
                >
                  {tr(lang, 'همه عناصر', 'All')}
                </button>
                {(['pyro', 'hydro', 'volt', 'terra', 'void'] as const).map((el) => {
                  const active = catalogElemFilter === el;
                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => setCatalogElemFilter(el)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                        active
                          ? 'bg-white text-slate-950 border-white'
                          : 'bg-[#070B12] text-slate-300 border-white/10'
                      }`}
                    >
                      <ElementIcon element={el} size={11} />
                      <span>{getElementName(el, lang, ELEMENT_META[el].nameFa)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catalog Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
              {filteredCatalog.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                  <p>{tr(lang, 'موردی با این فیلتر پیدا نشد.', 'No Chimeras matched your filter.')}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSearch('');
                      setCatalogElemFilter('all');
                      setCatalogStatusFilter('all');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold cursor-pointer"
                  >
                    {tr(lang, 'نمایش همه', 'Reset Filters')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filteredCatalog.map((item) => {
                    const rMeta = RARITY_META[item.fusedRarity];
                    const baseName = item.baseTpl
                      ? getCharName(item.baseTpl, lang)
                      : item.form.baseKey;
                    const donorName = item.donorTpl
                      ? getCharName(item.donorTpl, lang)
                      : item.form.donorKey;

                    return (
                      <div
                        key={item.form.id}
                        className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                          item.isCraftableNow
                            ? 'bg-[#0F2024] border-emerald-400/50'
                            : item.isUnlocked
                            ? 'bg-[#121D27] border-cyan-400/35'
                            : 'bg-[#0A0F18] border-white/10'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-16 h-16 rounded-lg bg-[#070B12] p-1 flex items-end justify-center shrink-0">
                            <FullBodySprite
                              src={item.form.fullBodyUrl}
                              spriteCrop={item.form.spriteCrop}
                              templateKey={item.form.baseKey}
                              chimeraFormId={item.form.id}
                              nameFa={item.form.nameFa}
                              element={item.primaryElement}
                              mutationTraits={item.previewTraits}
                              facing="right"
                              zoomable={true}
                              zoomOnClick={true}
                              zoomRarity={item.fusedRarity}
                              zoomSubtitleFa={item.fusedSkill.nameFa}
                              zoomStats={item.zoomPayload?.stats}
                              zoomSkill={item.zoomPayload?.skill}
                              className="w-14 h-14"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-1 text-[10.5px]">
                              <span className={`font-extrabold ${rMeta.colorText}`}>
                                #{item.index} · {getRarityName(item.fusedRarity, lang, rMeta.nameFa)}
                              </span>
                              {item.isUnlocked ? (
                                <span className="text-cyan-300 font-bold">
                                  {tr(lang, 'باز شده', 'Unlocked')}
                                </span>
                              ) : item.isCraftableNow ? (
                                <span className="text-emerald-300 font-bold">
                                  {tr(lang, 'آماده', 'Ready')}
                                </span>
                              ) : null}
                            </div>

                            <h3 className="text-xs sm:text-sm font-black text-white truncate">
                              {item.form.nameFa}
                            </h3>

                            <div className="text-[10.5px] text-slate-400 truncate">
                              {item.fusedSkill.nameFa} · PWR {item.previewPower.toLocaleString('en-US')}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                          <div className="min-w-0 truncate text-slate-300 font-semibold">
                            {baseName} + {donorName}
                          </div>

                          {item.isCraftableNow && item.selectableHero && item.partnerTpl ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedHeroId(item.selectableHero!.id);
                                setSelectedShardKey(item.partnerTpl!.key);
                                setCatalogOpen(false);
                                setMode('fusion');
                                executeFusion(item.selectableHero!, item.partnerTpl!);
                              }}
                              className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold cursor-pointer whitespace-nowrap"
                            >
                              {tr(lang, 'تبدیل فوری', 'Fuse Now')}
                            </button>
                          ) : item.selectableHero ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedHeroId(item.selectableHero!.id);
                                setSelectedShardKey(item.selectablePartnerKey);
                                setMode('fusion');
                                setCatalogOpen(false);
                              }}
                              className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 font-bold cursor-pointer whitespace-nowrap"
                            >
                              {tr(lang, 'انتخاب', 'Select')}
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono-num shrink-0">
                              {item.ownedShardQty}/{item.neededShardQty}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === CHIMERA FUSION TRANSFORMATION SHOWCASE === */}
      {fusionShowcase && (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          onClick={() => {
            if (fusionShowcase.stage === 'emerged') {
              clearShowcaseTimers();
              setFusionShowcase(null);
            }
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#141D2F] via-[#0B101B] to-[#080B12] border border-amber-400/45 p-5 sm:p-6 shadow-2xl overflow-hidden text-center space-y-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full blur-3xl opacity-35"
              style={{
                background: `radial-gradient(circle, ${RARITY_META[fusionShowcase.resultHero.rarity].hex}, transparent 70%)`,
              }}
            />

            <div className="relative z-10 text-xs font-black tracking-wide text-amber-300 flex items-center justify-center gap-1.5">
              <Sparkles size={15} aria-hidden="true" />
              <span>
                {fusionShowcase.stage === 'converging'
                  ? tr(lang, 'در حال ادغام و تبدیل کیمرا...', 'Fusing & Transforming Chimera...')
                  : tr(lang, 'تبدیل با موفقیت انجام شد!', 'Transformation Complete!')}
              </span>
            </div>

            <div className="relative z-10 h-52 sm:h-56 flex items-center justify-center">
              {fusionShowcase.stage === 'converging' ? (
                <div className="relative w-full h-full flex items-center justify-center gap-4">
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div
                      className="w-32 h-32 rounded-full border-2 border-dashed border-amber-400/70 animate-fuse-core flex items-center justify-center"
                      style={{
                        boxShadow: '0 0 36px rgba(251, 191, 36, 0.45)',
                      }}
                    >
                      <div className="w-20 h-20 rounded-full border border-cyan-400/70 bg-gradient-to-tr from-amber-400/25 via-cyan-400/25 to-fuchsia-400/25" />
                    </div>
                  </div>

                  <div className="animate-fuse-converge-left flex flex-col items-center gap-1">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-black/50 border border-amber-400/50 p-1.5 flex items-center justify-center">
                      <FullBodySprite
                        src={fusionShowcase.baseHero.fullBodyUrl}
                        spriteCrop={fusionShowcase.baseHero.spriteCrop}
                        templateKey={fusionShowcase.baseHero.templateKey}
                        chimeraFormId={fusionShowcase.baseHero.mutationTraits?.chimeraFormId}
                        nameFa={fusionShowcase.baseName}
                        element={fusionShowcase.baseHero.element}
                        mutationTraits={fusionShowcase.baseHero.mutationTraits}
                        facing="right"
                        zoomable={false}
                        className="w-16 h-16 sm:w-20 sm:h-20"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-200 truncate max-w-[110px]">
                      {fusionShowcase.baseName}
                    </span>
                  </div>

                  <div className="animate-fuse-converge-right flex flex-col items-center gap-1">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-black/50 border border-cyan-400/50 p-1.5 flex items-center justify-center">
                      <FullBodySprite
                        src={fusionShowcase.partnerTpl.fullBodyUrl}
                        spriteCrop={fusionShowcase.partnerTpl.spriteCrop}
                        templateKey={fusionShowcase.partnerTpl.key}
                        nameFa={fusionShowcase.partnerName}
                        element={fusionShowcase.partnerTpl.element}
                        facing="left"
                        zoomable={false}
                        className="w-16 h-16 sm:w-20 sm:h-20"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-cyan-200 truncate max-w-[110px]">
                      {fusionShowcase.partnerName}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-full flex flex-col items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute w-32 h-32 rounded-full border-4 border-amber-300/80 animate-fuse-shockwave"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute w-36 h-36 rounded-full bg-gradient-to-r from-amber-300/50 to-cyan-300/50 blur-xl animate-fuse-flash"
                  />

                  <div className="animate-fuse-emerge relative flex flex-col items-center gap-2">
                    <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-2xl bg-gradient-to-b from-amber-500/20 to-[#090D16] border-2 border-amber-400/70 p-2 flex items-center justify-center shadow-[0_0_32px_rgba(251,191,36,0.35)]">
                      <FullBodySprite
                        src={fusionShowcase.resultHero.fullBodyUrl}
                        spriteCrop={fusionShowcase.resultHero.spriteCrop}
                        templateKey={fusionShowcase.resultHero.templateKey}
                        chimeraFormId={fusionShowcase.resultHero.mutationTraits?.chimeraFormId}
                        nameFa={fusionShowcase.resultHero.nameFa}
                        element={fusionShowcase.resultHero.element}
                        mutationTraits={fusionShowcase.resultHero.mutationTraits}
                        facing="right"
                        zoomable={false}
                        className="w-28 h-28 sm:w-32 sm:h-32"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {fusionShowcase.stage === 'emerged' && (
              <div className="relative z-10 animate-fade-slide-up space-y-2.5">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-amber-200">
                    {fusionShowcase.resultHero.nameFa}
                  </h3>
                  <div className="text-xs font-bold flex items-center justify-center gap-2 mt-0.5">
                    <span className={RARITY_META[fusionShowcase.resultHero.rarity].colorText}>
                      {getRarityName(
                        fusionShowcase.resultHero.rarity,
                        lang,
                        RARITY_META[fusionShowcase.resultHero.rarity].nameFa
                      )}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono-num text-amber-300">
                      {tr(lang, 'قدرت', 'PWR')}{' '}
                      {computeHeroPower(fusionShowcase.resultHero).toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearShowcaseTimers();
                    setFusionShowcase(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-lg"
                >
                  {tr(lang, 'تأیید و ادامه', 'Continue')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
