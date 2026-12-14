import {
  CHARACTER_MAP,
  ELEMENT_META,
  RARITY_ORDER,
  RARITY_RANK,
  REALM_BOSS_KEYS,
  getAscensionStepFactors,
  getChimeraTierProfile,
  getFusionCurrencyCost,
} from '../data/characters24';
import {
  ExactFusionDef,
  getExactFusion,
  getPartnerKeyForFusion,
  getSupportedFusionsForHero,
} from '../data/chimeraCatalog';
import { FUSED_SKILLS_BY_ID } from '../data/fusedSkillsCatalog';
import {
  CharacterTemplate,
  HeroUnit,
  MutationTraits,
  PrimaryStrength,
  RarityType,
  Skill,
} from '../types/game';

export interface FusionPreviewResult {
  compatible: boolean;
  fusionDef: ExactFusionDef | null;
  mutatedHero: HeroUnit | null;
}

export function createFusedUniqueSkill(exact: ExactFusionDef): Skill {
  const custom = FUSED_SKILLS_BY_ID[exact.id];
  if (custom) {
    return {
      id: `sk_fus_${exact.id}`,
      nameFa: custom.nameFa,
      descriptionFa: custom.descriptionFa,
      element: custom.element,
      kind: custom.kind,
      powerMultiplier: custom.powerMultiplier,
      cooldownSec: custom.cooldownSec,
      manaCost: custom.manaCost,
      targetType: custom.targetType,
      statusEffect: custom.statusEffect,
      lifestealFraction: custom.lifestealFraction,
      bonusShieldMult: custom.bonusShieldMult,
      secondaryHitMult: custom.secondaryHitMult,
      cleanseStatuses: custom.cleanseStatuses,
    };
  }

  const primary = CHARACTER_MAP[exact.baseKey];
  const secondary = CHARACTER_MAP[exact.donorKey];
  const baseSkill = primary.uniqueSkill;

  return {
    id: `sk_fus_${exact.id}`,
    nameFa: `${exact.nameFa}`,
    descriptionFa: `${baseSkill.descriptionFa} تقویت‌شده با قدرت ${secondary.nameFa} (${ELEMENT_META[secondary.element].nameFa}).`,
    element: primary.element,
    kind: baseSkill.kind,
    powerMultiplier: Number((baseSkill.powerMultiplier + 0.28).toFixed(2)),
    cooldownSec: Number(Math.max(3.8, baseSkill.cooldownSec - 0.3).toFixed(1)),
    manaCost: baseSkill.manaCost,
    targetType: baseSkill.targetType,
    statusEffect: baseSkill.statusEffect || secondary.uniqueSkill.statusEffect,
    lifestealFraction: baseSkill.lifestealFraction ?? secondary.uniqueSkill.lifestealFraction,
    bonusShieldMult: baseSkill.bonusShieldMult ?? secondary.uniqueSkill.bonusShieldMult,
    secondaryHitMult: baseSkill.secondaryHitMult ?? secondary.uniqueSkill.secondaryHitMult,
    cleanseStatuses: baseSkill.cleanseStatuses || secondary.uniqueSkill.cleanseStatuses,
  };
}

export function resolveFusionStrengths(
  tplA: CharacterTemplate,
  tplB: CharacterTemplate,
  _currentHero: HeroUnit,
  resultRarity: RarityType,
  forceTripleKey = false
): {
  primaryStrength: PrimaryStrength;
  secondaryStrength?: PrimaryStrength;
  tertiaryStrength?: PrimaryStrength;
} {
  const basePrimary = tplA.primaryStrength;

  const complementaryByPrimary: Record<PrimaryStrength, PrimaryStrength[]> = {
    atk: ['hp', 'spd', 'mp'],
    hp: ['atk', 'mp', 'spd'],
    def: ['hp', 'atk', 'mp'],
    spd: ['atk', 'hp', 'mp'],
    mp: ['hp', 'atk', 'spd'],
    crit: ['atk', 'spd', 'hp'],
  };

  const candidates: Array<PrimaryStrength | undefined> = [
    tplA.secondaryStrength,
    tplB.primaryStrength,
    tplB.secondaryStrength,
    ...complementaryByPrimary[basePrimary],
  ];

  const distinctExtras: PrimaryStrength[] = [];
  for (const c of candidates) {
    if (c && c !== basePrimary && !distinctExtras.includes(c)) {
      distinctExtras.push(c);
    }
  }

  const wantsTripleKey = resultRarity === 'mythic' && forceTripleKey;
  const wantsDualKey =
    wantsTripleKey ||
    resultRarity === 'mythic' ||
    resultRarity === 'legendary';

  if (wantsTripleKey) {
    return {
      primaryStrength: basePrimary,
      secondaryStrength: distinctExtras[0],
      tertiaryStrength: distinctExtras[1],
    };
  }

  if (wantsDualKey) {
    let chosenSecondary = distinctExtras[0];
    const rA = RARITY_RANK[tplA.rarity];
    const rB = RARITY_RANK[tplB.rarity];
    if (
      rA === 3 &&
      rB === 3 &&
      basePrimary !== 'hp' &&
      basePrimary !== 'atk' &&
      chosenSecondary !== 'hp' &&
      chosenSecondary !== 'atk'
    ) {
      chosenSecondary = 'atk';
    }
    return {
      primaryStrength: basePrimary,
      secondaryStrength: chosenSecondary,
    };
  }

  const canonicalSecondary =
    tplA.secondaryStrength && tplA.secondaryStrength !== basePrimary
      ? tplA.secondaryStrength
      : undefined;

  return {
    primaryStrength: basePrimary,
    secondaryStrength: canonicalSecondary,
  };
}

export function computeCanonicalChimeraStats(
  tplA: CharacterTemplate,
  tplB: CharacterTemplate,
  chimeraAscSteps = 0,
  baseRarityOverride?: RarityType
): {
  baseStats: HeroUnit['baseStats'];
  attackIntervalSec: number;
  naturalFusedRarity: RarityType;
} {
  const rA = RARITY_RANK[tplA.rarity];
  const rB = RARITY_RANK[tplB.rarity];
  const hiRank = Math.max(rA, rB);
  const loRank = Math.min(rA, rB);
  const naturalRank = hiRank >= 3 && loRank >= 3 ? Math.min(4, hiRank + 1) : hiRank;
  const naturalFusedRarity = RARITY_ORDER[naturalRank] || 'common';
  const p = getChimeraTierProfile(hiRank, loRank);

  let hp = Math.round(
    Math.max(tplA.baseStats.hp, tplB.baseStats.hp) * p.fuseHpAtk +
      Math.min(tplA.baseStats.hp, tplB.baseStats.hp) * 0.12
  );
  let atk = Math.round(
    Math.max(tplA.baseStats.atk, tplB.baseStats.atk) * p.fuseHpAtk +
      Math.min(tplA.baseStats.atk, tplB.baseStats.atk) * 0.12
  );
  let def = Math.round(
    Math.max(tplA.baseStats.def, tplB.baseStats.def) * (p.fuseHpAtk - 0.01) +
      Math.min(tplA.baseStats.def, tplB.baseStats.def) * 0.1
  );
  let mp = Math.round(
    Math.max(tplA.baseStats.mp, tplB.baseStats.mp) * p.fuseHpAtk +
      Math.min(tplA.baseStats.mp, tplB.baseStats.mp) * 0.1
  );
  let crit = Math.min(50, Math.max(tplA.baseStats.crit, tplB.baseStats.crit) + 3);

  const avgInt = (tplA.attackIntervalSec + tplB.attackIntervalSec) / 2;
  const minInt = Math.min(tplA.attackIntervalSec, tplB.attackIntervalSec);
  let attackIntervalSec = Number(
    Math.max(1.15, (avgInt * 0.65 + minInt * 0.35) * p.fuseSpdMult).toFixed(2)
  );

  const startRank = baseRarityOverride ? RARITY_RANK[baseRarityOverride] : naturalRank;
  const effectiveSteps = Math.max(0, Math.min(4 - startRank, chimeraAscSteps));
  for (let i = 0; i < effectiveSteps; i++) {
    const stepRarity = RARITY_ORDER[startRank + i + 1] || 'mythic';
    const f = getAscensionStepFactors(stepRarity, true);
    hp = Math.round(hp * f.hpAtkMult);
    atk = Math.round(atk * f.hpAtkMult);
    def = Math.round(def * f.defMult);
    mp = Math.round(mp * f.mpMult);
    crit = Math.min(55, crit + f.critGain);
    attackIntervalSec = Number(
      Math.max(0.85, attackIntervalSec * f.spdFactor).toFixed(2)
    );
  }

  return {
    baseStats: { hp, atk, def, mp, crit },
    attackIntervalSec,
    naturalFusedRarity,
  };
}

export function previewGeneMutation(
  hero: HeroUnit,
  geneTemplate: CharacterTemplate
): FusionPreviewResult {
  const exact = getExactFusion(hero.templateKey, geneTemplate.key);
  if (!exact) {
    return {
      compatible: false,
      fusionDef: null,
      mutatedHero: null,
    };
  }

  const tplA = CHARACTER_MAP[exact.baseKey];
  const tplB = CHARACTER_MAP[exact.donorKey];

  const nextInfused = hero.mutationTraits.infusedGeneKeys.includes(geneTemplate.key)
    ? hero.mutationTraits.infusedGeneKeys
    : [...hero.mutationTraits.infusedGeneKeys, geneTemplate.key];

  const fusedSkill = createFusedUniqueSkill(exact);

  const nextTraits: MutationTraits = {
    wings: tplB.grantTrait.wings || tplA.grantTrait.wings || hero.mutationTraits.wings,
    material:
      tplB.grantTrait.material ||
      tplA.grantTrait.material ||
      hero.mutationTraits.material,
    horns: tplB.grantTrait.horns || tplA.grantTrait.horns || hero.mutationTraits.horns,
    auraElement: tplB.element,
    infusedGeneKeys: nextInfused,
    chimeraFormId: exact.id,
    fusedSummaryFa: `تلفیق متقارن ${tplA.nameFa} و ${tplB.nameFa}`,
  };

  const rA = RARITY_RANK[tplA.rarity];
  const rB = RARITY_RANK[tplB.rarity];
  const hiRank = Math.max(rA, rB);
  const loRank = Math.min(rA, rB);
  const naturalFusedRank =
    hiRank >= 3 && loRank >= 3 ? Math.min(4, hiRank + 1) : hiRank;
  const ascSteps = Math.max(
    0,
    Math.min(4 - naturalFusedRank, hero.ascensionCount || 0)
  );
  const nextRank = Math.min(4, naturalFusedRank + ascSteps);
  const nextRarity = RARITY_ORDER[nextRank] || hero.rarity;

  const { baseStats: nextStats, attackIntervalSec: nextInterval } =
    computeCanonicalChimeraStats(tplA, tplB, ascSteps);

  const secondaryEl = tplB.element !== tplA.element ? tplB.element : undefined;

  // Only true Natural Mythic + Natural Mythic fusions unlock triple key strengths
  const isMythicPlusMythic =
    tplA.rarity === 'mythic' && tplB.rarity === 'mythic';

  const { primaryStrength, secondaryStrength, tertiaryStrength } =
    resolveFusionStrengths(
      tplA,
      tplB,
      hero,
      nextRarity,
      isMythicPlusMythic
    );

  return {
    compatible: true,
    fusionDef: exact,
    mutatedHero: {
      ...hero,
      rarity: nextRarity,
      ascensionCount: ascSteps,
      primaryStrength,
      secondaryStrength,
      tertiaryStrength,
      nameFa: exact.nameFa,
      titleFa: `جهش‌یافته (${ELEMENT_META[tplA.element].nameFa}${
        secondaryEl ? ' + ' + ELEMENT_META[secondaryEl].nameFa : ''
      })`,
      element: tplA.element,
      secondaryElement: secondaryEl,
      fullBodyUrl: exact.fullBodyUrl,
      spriteCrop: exact.spriteCrop,
      attackIntervalSec: nextInterval,
      baseStats: nextStats,
      uniqueSkill: fusedSkill,
      mutationTraits: nextTraits,
    },
  };
}

export function infuseGeneIntoHero(
  hero: HeroUnit,
  geneTemplate: CharacterTemplate
): HeroUnit | null {
  return previewGeneMutation(hero, geneTemplate).mutatedHero;
}

export interface HeroFusionReadiness {
  readyShardsPartners: string[];
  craftableNowPartners: string[];
  readyFormIds: string[];
  craftableFormIds: string[];
}

export function getHeroFusionReadiness(
  hero: HeroUnit,
  genes: Record<string, number>,
  coins: number,
  gems: number
): HeroFusionReadiness {
  const readyShardsPartners: string[] = [];
  const craftableNowPartners: string[] = [];
  const readyFormIds: string[] = [];
  const craftableFormIds: string[] = [];

  if (REALM_BOSS_KEYS.has(hero.templateKey)) {
    return {
      readyShardsPartners,
      craftableNowPartners,
      readyFormIds,
      craftableFormIds,
    };
  }

  const baseTpl = CHARACTER_MAP[hero.templateKey];
  const forms = getSupportedFusionsForHero(hero.templateKey);
  for (const form of forms) {
    const partnerKey = getPartnerKeyForFusion(form, hero.templateKey);
    if (!partnerKey || partnerKey === hero.templateKey) continue;
    if (hero.mutationTraits.infusedGeneKeys.includes(partnerKey)) continue;

    const partnerTpl = CHARACTER_MAP[partnerKey];
    if (!partnerTpl) continue;
    if ((genes[partnerKey] || 0) < partnerTpl.geneFusionCost) continue;

    readyShardsPartners.push(partnerKey);
    readyFormIds.push(form.id);

    const rankA = baseTpl ? RARITY_RANK[baseTpl.rarity] : 0;
    const rankB = RARITY_RANK[partnerTpl.rarity];
    const hiRank = Math.max(rankA, rankB);
    const loRank = Math.min(rankA, rankB);
    const naturalFusedRank =
      hiRank >= 3 && loRank >= 3 ? Math.min(4, hiRank + 1) : hiRank;
    const ascSteps = Math.max(
      0,
      Math.min(4 - naturalFusedRank, hero.ascensionCount || 0)
    );
    const nextRank = Math.min(4, naturalFusedRank + ascSteps);
    const resultRarity = RARITY_ORDER[nextRank] || hero.rarity;

    const cost = getFusionCurrencyCost(hero, partnerTpl, resultRarity);
    if (coins >= cost.coins && gems >= cost.gems) {
      craftableNowPartners.push(partnerKey);
      craftableFormIds.push(form.id);
    }
  }

  return {
    readyShardsPartners,
    craftableNowPartners,
    readyFormIds,
    craftableFormIds,
  };
}

export interface RosterFusionSummary {
  byHeroId: Map<string, HeroFusionReadiness>;
  uniqueReadyFormCount: number;
  uniqueCraftableFormCount: number;
  readyHeroCount: number;
}

export function summarizeRosterFusions(
  roster: HeroUnit[],
  genes: Record<string, number>,
  coins: number,
  gems: number
): RosterFusionSummary {
  const byHeroId = new Map<string, HeroFusionReadiness>();
  const uniqueReadyFormIds = new Set<string>();
  const uniqueCraftableFormIds = new Set<string>();
  let readyHeroCount = 0;

  for (const hero of roster) {
    const info = getHeroFusionReadiness(hero, genes, coins, gems);
    byHeroId.set(hero.id, info);
    if (info.readyShardsPartners.length > 0) {
      readyHeroCount += 1;
    }
    for (const id of info.readyFormIds) uniqueReadyFormIds.add(id);
    for (const id of info.craftableFormIds) uniqueCraftableFormIds.add(id);
  }

  return {
    byHeroId,
    uniqueReadyFormCount: uniqueReadyFormIds.size,
    uniqueCraftableFormCount: uniqueCraftableFormIds.size,
    readyHeroCount,
  };
}
