import { resolveChimeraById } from '../data/chimeraCatalog';
import { FacingDirection, getSpriteNaturalFacing } from '../data/spriteOrientation';
import { DamageStage, MutationTraits, SpriteCropRect } from '../types/game';

export interface SpriteSource {
  src: string;
  crop?: SpriteCropRect;
  cutoutKey?: string;
  flipHorizontal?: boolean;
}

const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();
const trimmedCanvasCache = new Map<string, Promise<HTMLCanvasElement | null>>();
const cutoutCache = new Map<string, string>();
const cutoutPromiseCache = new Map<string, Promise<string | null>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  if (imagePromiseCache.has(src)) {
    return imagePromiseCache.get(src)!;
  }
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
  imagePromiseCache.set(src, p);
  return p;
}

function makeBaseSourceKey(source: SpriteSource): string {
  const c = source.crop;
  const k = source.cutoutKey ? `:${source.cutoutKey}` : '';
  const f = source.flipHorizontal ? ':fh' : '';
  return c
    ? `v39${k}${f}:${source.src}#${c.x.toFixed(3)},${c.y.toFixed(3)},${c.w.toFixed(3)},${c.h.toFixed(3)}`
    : `v39${k}${f}:${source.src}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string) {
  let s = hashSeed(seedStr) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function detectBorderBackground(
  data: Uint8ClampedArray,
  w: number,
  h: number
): { bgR: number; bgG: number; bgB: number; bgLum: number; bgSat: number } {
  const samples: { r: number; g: number; b: number; lum: number }[] = [];

  const sample = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 200) return;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    samples.push({ r, g, b, lum: (r + g + b) / 3 });
  };

  // Sample safely past outer crop divider lines (8px..14px) AND corners
  const pads = [
    Math.min(8, Math.max(3, Math.floor(Math.min(w, h) * 0.025))),
    Math.min(14, Math.max(6, Math.floor(Math.min(w, h) * 0.045))),
  ];
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));

  for (const pad of pads) {
    for (let x = pad; x < w - pad; x += stepX) {
      sample(x, pad);
      sample(x, h - 1 - pad);
    }
    for (let y = pad; y < h - pad; y += stepY) {
      sample(pad, y);
      sample(w - 1 - pad, y);
    }
  }

  if (samples.length === 0) {
    return { bgR: 255, bgG: 255, bgB: 255, bgLum: 255, bgSat: 0 };
  }

  // Filter out occasional pure-black divider line outliers if majority is bright white OR dark-slate studio background
  const brightCount = samples.filter((s) => s.lum >= 200).length;
  const darkSlateCount = samples.filter((s) => s.lum >= 14 && s.lum <= 80).length;
  const filtered =
    brightCount >= samples.length * 0.42
      ? samples.filter((s) => s.lum >= 190)
      : darkSlateCount >= samples.length * 0.42
      ? samples.filter((s) => s.lum >= 14 && s.lum <= 90)
      : samples;

  const pool = filtered.length > 0 ? filtered : samples;
  const median = (vals: number[]) => {
    const sorted = [...vals].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] || 0;
  };

  const bgR = median(pool.map((p) => p.r));
  const bgG = median(pool.map((p) => p.g));
  const bgB = median(pool.map((p) => p.b));
  const bgLum = (bgR + bgG + bgB) / 3;
  const bgSat = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);

  return { bgR, bgG, bgB, bgLum, bgSat };
}

export function processSpriteAlphaCutout(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  source: SpriteSource
): void {
  const visited = new Uint8Array(w * h);

  // Detect actual studio background tone FIRST (never blinded by stripped rim lines)
  const { bgR, bgG, bgB, bgLum, bgSat } = detectBorderBackground(data, w, h);
  const isLightBg = bgLum >= 165;
  const bgCool = bgB - bgR;
  const bgGreenWarm = bgG - bgR;
  const isCoolSlateStudioTint = (r: number, g: number, b: number) => {
    if (bgCool >= 5 && bgGreenWarm >= 3) {
      return b >= g && g >= r + 1 && b - r >= Math.max(3, bgCool * 0.45);
    }
    if (bgCool >= 4) {
      return b >= g - 1 && b - r >= Math.max(2, bgCool * 0.4);
    }
    return true;
  };
  const isClaySentinel =
    source.cutoutKey === 'clay_sentinel' ||
    (source.src.includes('sheet_common_monsters') &&
      Boolean(source.crop && source.crop.x < 0.25 && source.crop.y > 0.45)) ||
    source.src.includes('clay_sentinel_windup');
  const isFrostPhoenix =
    source.cutoutKey === 'frost_phoenix' ||
    source.cutoutKey === 'frost_phoenix_windup' ||
    source.src.includes('frost_phoenix');
  const isSolarLion =
    source.cutoutKey === 'solar_lion' ||
    source.cutoutKey === 'solar_lion_windup' ||
    source.src.includes('solar_lion');
  const isTideGoblin =
    source.cutoutKey === 'tide_goblin' ||
    source.cutoutKey === 'tide_goblin_windup' ||
    (source.src.includes('hero_windup_sheet_4') &&
      Boolean(source.crop && source.crop.x < 0.25 && source.crop.y < 0.25));
  const isStormValkyrie =
    source.cutoutKey === 'storm_valkyrie' ||
    source.cutoutKey === 'storm_valkyrie_windup' ||
    (source.src.includes('hero_windup_sheet_5') &&
      Boolean(source.crop && source.crop.x > 0.35 && source.crop.y < 0.35));
  const isEmeraldTreantWindup =
    source.cutoutKey === 'emerald_treant_windup' ||
    (source.src.includes('hero_windup_sheet_6') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35));
  const isThunderGriffin =
    source.cutoutKey === 'thunder_griffin' ||
    source.cutoutKey === 'thunder_griffin_windup' ||
    (source.src.includes('hero_windup_sheet_6') &&
      Boolean(source.crop && source.crop.x > 0.35 && source.crop.y < 0.35));
  const isVoltLynx =
    source.cutoutKey === 'volt_lynx' ||
    source.cutoutKey === 'volt_lynx_windup' ||
    source.src.includes('volt_lynx_clean') ||
    source.src.includes('volt_lynx_windup') ||
    (source.src.includes('sheet_common_monsters') &&
      Boolean(source.crop && source.crop.x > 0.4 && source.crop.y < 0.25));
  const isShadowSeraph =
    source.cutoutKey === 'boss_shadow_seraph' ||
    (source.src.includes('bosses_realm_5_8') &&
      Boolean(source.crop && source.crop.x > 0.4 && source.crop.y < 0.25));
  const isLynxPlusGoblin =
    (source.cutoutKey === 'lynx_plus_goblin' ||
      source.src.includes('fusion_sheet_exact_pairs_9')) &&
    source.src.includes('fusion_sheet_exact_pairs_9') &&
    Boolean(source.crop && source.crop.x > 0.4 && source.crop.y > 0.4);
  const isPantherPlusLich =
    source.src.includes('fusion_sheet_exact_pairs_9') &&
    Boolean(source.crop && source.crop.x > 0.35 && source.crop.y < 0.35);
  const isBatPlusKraken =
    source.cutoutKey === 'bat_plus_kraken' ||
    (source.src.includes('fusion_sheet_exact_pairs_9') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isChimeraPlusTreant =
    source.cutoutKey === 'chimera_plus_treant' ||
    source.src.includes('chimera_treant_clean') ||
    (source.src.includes('fusion_sheet_exact_pairs_10') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35));
  const isSentinelPlusBat =
    source.src.includes('fusion_sheet_exact_pairs_10') &&
    Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35);
  const isValkyriePlusGoblin =
    source.src.includes('fusion_sheet_exact_pairs_10') &&
    Boolean(source.crop && source.crop.x > 0.35 && source.crop.y > 0.35);
  const isLynxPlusDrake =
    source.src.includes('fusion_sheet_vanguard_striker') &&
    Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35);
  const isLynxPlusTortoise =
    source.src.includes('fusion_sheet_vanguard_striker') &&
    Boolean(source.crop && source.crop.x > 0.35 && source.crop.y < 0.35);
  const isValkyriePlusDrake =
    source.cutoutKey === 'valkyrie_plus_drake' ||
    (source.src.includes('fusion_sheet_vanguard_striker') &&
      Boolean(source.crop && source.crop.x > 0.35 && source.crop.y > 0.35));

  const isTortoisePlusGriffin =
    source.cutoutKey === 'tortoise_plus_griffin' ||
    (source.src.includes('fusion_sheet_beasts_1') &&
      Boolean(source.crop && source.crop.x > 0.42 && source.crop.y > 0.48));
  const isLynxPlusFenrir =
    source.cutoutKey === 'lynx_plus_fenrir' ||
    (source.src.includes('fusion_sheet_exact_pairs_5') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35));
  const isLionPlusPhoenix =
    source.cutoutKey === 'lion_plus_phoenix' ||
    (source.src.includes('fusion_sheet_drake_variety') &&
      Boolean(source.crop && source.crop.x > 0.35 && source.crop.y > 0.35));
  const isBoarPlusGriffin =
    source.cutoutKey === 'boar_plus_griffin' ||
    (source.src.includes('fusion_sheet_final_hybrids') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35));
  const isEternalPrimarch =
    source.cutoutKey === 'boss_eternal_primarch' ||
    source.src.includes('boss_eternal_primarch');
  const isBossLeviathan =
    source.cutoutKey === 'boss_leviathan' ||
    (source.src.includes('bosses_realm_1_4') &&
      Boolean(source.crop && source.crop.x > 0.4 && source.crop.y < 0.35));
  const isBossGenesisChimera =
    source.cutoutKey === 'boss_genesis_chimera' ||
    source.src.includes('boss_genesis_chimera');
  const isBossTempestArchon =
    source.cutoutKey === 'boss_tempest_archon' ||
    source.src.includes('tempest_archon_clean') ||
    source.src.includes('boss_tempest_archon');
  const isBossMagmadon =
    source.cutoutKey === 'boss_magmadon' ||
    source.src.includes('magmadon_boss_large') ||
    source.src.includes('boss_magmadon');
  const isBossCelestialKraken =
    source.cutoutKey === 'boss_celestial_kraken' ||
    source.src.includes('boss_celestial_kraken');
  const isBossChronoWarden =
    source.cutoutKey === 'boss_chrono_warden' ||
    (source.src.includes('bosses_realm_15_16_pair') &&
      Boolean(source.crop && source.crop.x < 0.35));
  const isBossVermilionBehemoth =
    source.cutoutKey === 'boss_vermilion_behemoth' ||
    (source.src.includes('bosses_realm_15_16_pair') &&
      Boolean(source.crop && source.crop.x > 0.35));
  const isBossInfernoHydra =
    source.cutoutKey === 'boss_inferno_hydra' ||
    (source.src.includes('bosses_realm_17_18_pair') &&
      Boolean(source.crop && source.crop.x < 0.35));
  const isBossVoidLeviathan =
    source.cutoutKey === 'boss_void_leviathan' ||
    (source.src.includes('bosses_realm_17_18_pair') &&
      Boolean(source.crop && source.crop.x > 0.35));
  const isBossStarSovereign =
    source.cutoutKey === 'boss_star_sovereign' ||
    source.src.includes('boss_star_sovereign');
  const isBossOmegaChimera =
    source.cutoutKey === 'boss_omega_chimera' ||
    source.src.includes('boss_omega_chimera');
  const isChimeraPlusLion =
    source.cutoutKey === 'chimera_plus_lion' ||
    (source.src.includes('chimera_sheet_6') &&
      Boolean(source.crop && source.crop.x > 0.4 && source.crop.y > 0.4));
  const isPhoenixPlusDrake =
    source.cutoutKey === 'phoenix_plus_drake' ||
    (source.src.includes('fusion_sheet_wraith_golem') &&
      !source.src.includes('plus') &&
      Boolean(source.crop && source.crop.x > 0.4 && source.crop.y > 0.4));
  const isHydraPlusWraith =
    source.cutoutKey === 'hydra_plus_wraith' ||
    (source.src.includes('fusion_sheet_hydra_variety') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35));
  const isValkyriePlusPhoenix =
    source.cutoutKey === 'valkyrie_plus_phoenix' ||
    source.src.includes('valkyrie_phoenix_clean') ||
    (source.src.includes('chimera_sheet_3') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isFenrirPlusPhoenix =
    source.cutoutKey === 'fenrir_plus_phoenix' ||
    (source.src.includes('fusion_sheet_exact_pairs_1') &&
      Boolean(source.crop && source.crop.x > 0.35 && source.crop.y < 0.35));
  const isTreantPlusImp =
    source.cutoutKey === 'treant_plus_imp' ||
    (source.src.includes('chimera_sheet_5') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isGolemPlusCyclops =
    source.cutoutKey === 'golem_plus_cyclops' ||
    source.src.includes('golem_cyclops_clean') ||
    (source.src.includes('fusion_sheet_wraith_golem_plus') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isDrakePlusScorpion =
    source.cutoutKey === 'drake_plus_scorpion' ||
    (source.src.includes('fusion_sheet_drake_variety') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isPhoenixPlusBat =
    source.cutoutKey === 'phoenix_plus_bat' ||
    (source.src.includes('fusion_sheet_lich_phoenix') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isCyclopsPlusFenrir =
    source.cutoutKey === 'cyclops_plus_fenrir' ||
    (source.src.includes('chimera_sheet_4') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isWingTearUnit =
    source.cutoutKey === 'shadow_bat' ||
    source.cutoutKey === 'drake_plus_wraith' ||
    source.cutoutKey === 'lich_plus_drake' ||
    source.cutoutKey === 'imp_plus_drake' ||
    isHydraPlusWraith ||
    source.src.includes('sheet_beast_monsters') ||
    (source.src.includes('chimera_sheet_6') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y < 0.35));
  const isValkyrPlusTortoise =
    source.cutoutKey === 'valkyr_plus_tortoise' ||
    (source.src.includes('fusion_sheet_serpent_valkyr_mix') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.35));
  const isSerpentPlusKraken =
    source.cutoutKey === 'serpent_plus_kraken' ||
    source.src.includes('serpent_kraken_slimy_single_clean');
  const isCelestialTexture =
    isEternalPrimarch ||
    isBossCelestialKraken ||
    isBossGenesisChimera ||
    source.cutoutKey === 'boss_astral_overlord' ||
    source.cutoutKey === 'panther_plus_wraith' ||
    source.cutoutKey === 'lynx_plus_panther';
  const isBrightArmorOrWingSprite =
    isSolarLion ||
    isBossGenesisChimera ||
    isValkyrPlusTortoise ||
    (source.src.includes('fusion_sheet_drake_variety') &&
      Boolean(source.crop && source.crop.x > 0.35 && source.crop.y < 0.35)) ||
    (source.src.includes('fusion_sheet_kraken_griffin') &&
      Boolean(source.crop && source.crop.x < 0.35 && source.crop.y > 0.4));

  // Pre-mask disconnected edge bleeds from adjacent sheet tiles
  if (isTortoisePlusGriffin) {
    const maxXMask = Math.floor(w * 0.08);
    const minYMask = Math.floor(h * 0.56);
    for (let y = minYMask; y < h; y++) {
      for (let x = 0; x < maxXMask; x++) {
        visited[y * w + x] = 1;
      }
    }
  }
  if (isLynxPlusFenrir) {
    const maxXMask = Math.floor(w * 0.16);
    const minYMask = Math.floor(h * 0.91);
    for (let y = minYMask; y < h; y++) {
      for (let x = 0; x < maxXMask; x++) {
        visited[y * w + x] = 1;
      }
    }
  }

  // 0. Strip residual sheet divider/border lines along outer rim without eating dark studio backgrounds
  const stripRimDarkLine = (isRow: boolean, fixedCoord: number) => {
    const limit = isRow ? w : h;
    let darkLineCount = 0;
    let brightNeutralCount = 0;
    const darkLumLimit = isLightBg ? 115 : Math.max(8, bgLum - 12);
    const darkSatLimit = isLightBg ? 36 : 12;
    for (let i = 0; i < limit; i++) {
      const x = isRow ? i : fixedCoord;
      const y = isRow ? fixedCoord : i;
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum < darkLumLimit && sat <= darkSatLimit) darkLineCount++;
      else if (isLightBg && lum >= 220 && sat <= 20) brightNeutralCount++;
    }
    const darkFrac = darkLineCount / Math.max(1, limit);
    const rimMixFrac = (darkLineCount + brightNeutralCount) / Math.max(1, limit);
    if (darkFrac >= 0.52 || (isLightBg && darkFrac >= 0.22 && rimMixFrac >= 0.86)) {
      for (let i = 0; i < limit; i++) {
        const x = isRow ? i : fixedCoord;
        const y = isRow ? fixedCoord : i;
        visited[y * w + x] = 1;
      }
      return true;
    }
    return false;
  };

  const maxRim = isLightBg
    ? Math.min(10, Math.floor(Math.min(w, h) * 0.045))
    : Math.min(6, Math.floor(Math.min(w, h) * 0.025));
  for (let d = 0; d < maxRim; d++) {
    stripRimDarkLine(true, d);
    stripRimDarkLine(true, h - 1 - d);
    stripRimDarkLine(false, d);
    stripRimDarkLine(false, w - 1 - d);
  }

  const rgbDist = (idx: number, tr: number, tg: number, tb: number) => {
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const isSeedBg = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;

    if (isLightBg) {
      return (
        (minC >= 228 && sat <= 18 && rgbDist(idx, bgR, bgG, bgB) <= 34) ||
        (lum >= 238 && sat <= 20 && rgbDist(idx, bgR, bgG, bgB) <= 28)
      );
    }

    const d = rgbDist(idx, bgR, bgG, bgB);
    const maxDiff = Math.max(
      Math.abs(r - bgR),
      Math.abs(g - bgG),
      Math.abs(b - bgB)
    );
    return (
      d <= 16 &&
      maxDiff <= 14 &&
      lum >= Math.max(10, bgLum - 10) &&
      lum <= bgLum + 8 &&
      sat <= bgSat + 8 &&
      isCoolSlateStudioTint(r, g, b)
    );
  };

  const isGradientBg = (idx: number, fromIdx: number) => {
    if (isLightBg && isSeedBg(idx)) return true;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;

    if (isLightBg) {
      const fromLum = (data[fromIdx] + data[fromIdx + 1] + data[fromIdx + 2]) / 3;
      const localD = rgbDist(
        idx,
        data[fromIdx],
        data[fromIdx + 1],
        data[fromIdx + 2]
      );
      if (isFrostPhoenix) {
        // Walk white paper & soft outer cyan halo without entering crystal wing facets
        return (
          fromLum >= 224 &&
          localD <= 11 &&
          lum >= 226 &&
          minC >= 206 &&
          ((sat <= 16 && minC >= 218) || (b >= r - 2 && g >= r - 2 && sat <= 46 && lum >= 228))
        );
      }
      if (isTideGoblin) {
        return (
          fromLum >= 202 &&
          localD <= 20 &&
          lum >= 198 &&
          minC >= 168 &&
          ((sat <= 24 && minC >= 202) || (b >= r - 2 && g >= r - 2))
        );
      }
      if (isSolarLion || isBrightArmorOrWingSprite) {
        // Keep bright armor, crystal/gold wings, runes, and glowing blades intact while clearing white paper
        return (
          fromLum >= 226 &&
          localD <= 12 &&
          minC >= 226 &&
          lum >= 235 &&
          sat <= 15 &&
          rgbDist(idx, bgR, bgG, bgB) <= 32
        );
      }
      // Clean paper & gentle outer edge AA crawl without biting across glowing wings or swords
      return (
        fromLum >= 222 &&
        localD <= 14 &&
        ((minC >= 218 && lum >= 224 && sat <= 18 && rgbDist(idx, bgR, bgG, bgB) <= 44) ||
          (fromLum >= 235 &&
            minC >= 204 &&
            lum >= 232 &&
            sat <= 34 &&
            rgbDist(idx, bgR, bgG, bgB) <= 52))
      );
    }

    // Dark studio background (e.g. #161B23): walk cool slate studio cleanly without bridging dark armor/moss/fur outlines
    const dGlobal = rgbDist(idx, bgR, bgG, bgB);
    const dLocal = rgbDist(
      idx,
      data[fromIdx],
      data[fromIdx + 1],
      data[fromIdx + 2]
    );
    const darkFloor = Math.max(10, bgLum - 10);
    return (
      lum >= darkFloor &&
      lum <= bgLum + 8 &&
      dLocal <= 6.5 &&
      dGlobal <= 15 &&
      sat <= bgSat + 8 &&
      isCoolSlateStudioTint(r, g, b)
    );
  };

  // 1. Perimeter BFS Flood-Fill (safely steps past partial AA crop-rim edges without penetrating solid strokes)
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number): boolean => {
    if (x < 0 || x >= w || y < 0 || y >= h) return false;
    const pos = y * w + x;
    if (visited[pos]) return false;
    if (isSeedBg(pos * 4)) {
      visited[pos] = 1;
      queue[tail++] = pos;
      return true;
    }
    return false;
  };

  const isSolidForeground = (pos: number) => {
    const i = pos * 4;
    const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (isLightBg) return lum < 175;
    return lum > bgLum + 18 || lum < Math.max(6, bgLum - 18);
  };

  const scanDepth = maxRim + Math.min(10, Math.floor(Math.min(w, h) * 0.055));
  for (let x = 0; x < w; x++) {
    let miss = 0;
    for (let y = 0; y < scanDepth; y++) {
      const pos = y * w + x;
      if (visited[pos]) continue;
      if (trySeed(x, y)) break;
      miss++;
      if ((y >= 4 && isSolidForeground(pos)) || miss >= 4) break;
    }
    miss = 0;
    for (let y = h - 1; y >= Math.max(0, h - scanDepth); y--) {
      const pos = y * w + x;
      if (visited[pos]) continue;
      if (trySeed(x, y)) break;
      miss++;
      if ((h - 1 - y >= 4 && isSolidForeground(pos)) || miss >= 4) break;
    }
  }
  for (let y = 0; y < h; y++) {
    let miss = 0;
    for (let x = 0; x < scanDepth; x++) {
      const pos = y * w + x;
      if (visited[pos]) continue;
      if (trySeed(x, y)) break;
      miss++;
      if ((x >= 4 && isSolidForeground(pos)) || miss >= 4) break;
    }
    miss = 0;
    for (let x = w - 1; x >= Math.max(0, w - scanDepth); x--) {
      const pos = y * w + x;
      if (visited[pos]) continue;
      if (trySeed(x, y)) break;
      miss++;
      if ((w - 1 - x >= 4 && isSolidForeground(pos)) || miss >= 4) break;
    }
  }

  while (head < tail) {
    const pos = queue[head++];
    const px = pos % w;
    const py = (pos - px) / w;
    const fromIdx = pos * 4;

    const checkNeighbor = (nx: number, ny: number) => {
      const nPos = ny * w + nx;
      if (visited[nPos]) return;
      if (isGradientBg(nPos * 4, fromIdx)) {
        visited[nPos] = 1;
        queue[tail++] = nPos;
      }
    };

    if (px > 0) checkNeighbor(px - 1, py);
    if (px < w - 1) checkNeighbor(px + 1, py);
    if (py > 0) checkNeighbor(px, py - 1);
    if (py < h - 1) checkNeighbor(px, py + 1);
  }

  const isOuterPeelPixel = (p: number, py: number, forInteriorPocket = false) => {
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;

    if (isLightBg) {
      if (isClaySentinel) {
        return lum >= 210 && minC >= 178 && sat <= 58 && r >= b - 4;
      }
      if (isFrostPhoenix) {
        if (!forInteriorPocket) {
          return (
            lum >= 224 &&
            minC >= 204 &&
            ((b >= r - 2 && g >= r - 2 && sat <= 46) || sat <= 18)
          );
        }
        return (
          lum >= 218 &&
          minC >= 192 &&
          ((b >= r - 2 && g >= r - 2 && sat <= 50) || sat <= 20)
        );
      }
      if (isTideGoblin) {
        return (
          lum >= 214 &&
          minC >= 178 &&
          ((b >= r - 2 && g >= r - 2 && sat <= 58) || sat <= 20)
        );
      }
      if (isSolarLion || (!forInteriorPocket && isBrightArmorOrWingSprite)) {
        return lum >= 234 && minC >= 224 && sat <= 16;
      }
      if (!forInteriorPocket && py >= h * 0.86 && lum >= 204 && minC >= 194 && sat <= 14) {
        return true;
      }
      if (forInteriorPocket) {
        return (
          (minC >= 202 && lum >= 212 && sat <= 26) ||
          (minC >= 176 && lum >= 216 && sat <= 66 && rgbDist(i, bgR, bgG, bgB) <= 92)
        );
      }
      return (
        (minC >= 216 && lum >= 222 && sat <= 22) ||
        (minC >= 198 && lum >= 226 && sat <= 46 && rgbDist(i, bgR, bgG, bgB) <= 64)
      );
    }

    // Dark background: gently peel studio edge transition without cutting dark outlines, stone armor, or shadows
    const darkFloor = Math.max(10, bgLum - 10);
    return (
      lum >= darkFloor &&
      lum <= bgLum + 12 &&
      rgbDist(i, bgR, bgG, bgB) <= 18 &&
      sat <= bgSat + 10 &&
      isCoolSlateStudioTint(r, g, b)
    );
  };

  // 1b. Peel studio cast shadows / glow transition fringes around the cutout silhouette
  {
    let gHead = 0;
    let gTail = 0;
    const gQueue = new Int32Array(w * h);
    const haloDepth = new Uint8Array(w * h);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;
        if (
          visited[pos - 1] ||
          visited[pos + 1] ||
          visited[pos - w] ||
          visited[pos + w]
        ) {
          if (isOuterPeelPixel(pos, y, false)) {
            visited[pos] = 1;
            haloDepth[pos] = 1;
            gQueue[gTail++] = pos;
          }
        }
      }
    }

    const maxDepth = isClaySentinel
      ? 6
      : isTideGoblin
      ? 7
      : isSolarLion || isBrightArmorOrWingSprite
      ? 1
      : isFrostPhoenix
      ? 2
      : isLightBg
      ? 3
      : 2;
    while (gHead < gTail) {
      const cur = gQueue[gHead++];
      const d = haloDepth[cur];
      if (d >= maxDepth) continue;
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const curIdx = cur * 4;
      const tryPush = (nx: number, ny: number) => {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
        const np = ny * w + nx;
        if (visited[np]) return;
        if (!isOuterPeelPixel(np, ny, false)) return;
        const stepDiff = rgbDist(
          np * 4,
          data[curIdx],
          data[curIdx + 1],
          data[curIdx + 2]
        );
        if (stepDiff > (isClaySentinel ? 20 : isLightBg ? 18 : 13)) return;
        visited[np] = 1;
        haloDepth[np] = d + 1;
        gQueue[gTail++] = np;
      };
      tryPush(cx - 1, cy);
      tryPush(cx + 1, cy);
      tryPush(cx, cy - 1);
      tryPush(cx, cy + 1);
    }
  }

  // 1c. Exterior-only aura haze peel for white-paper sprites with thick glowing rims around weapons/wings/lightning
  if (
    isLightBg &&
    (isHydraPlusWraith ||
      isDrakePlusScorpion ||
      isPhoenixPlusBat ||
      isCyclopsPlusFenrir ||
      isSerpentPlusKraken)
  ) {
    const isExteriorGlowHaze = (pos: number, _x: number, y: number) => {
      const i = pos * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const lum = (r + g + b) / 3;

      if (isHydraPlusWraith) {
        if (y >= h * 0.56) {
          return lum >= 202 && b >= r - 2 && r >= g + 4 && sat <= 66;
        }
        return lum >= 210 && b >= r - 2 && r >= g + 6 && sat <= 64;
      }
      if (isDrakePlusScorpion) {
        return lum >= 204 && g >= r && g >= b && sat <= 68;
      }
      if (isPhoenixPlusBat) {
        return lum >= 190 && b >= r - 6 && r >= g && sat <= 82;
      }
      if (isCyclopsPlusFenrir) {
        return (
          (y >= h * 0.30 && lum >= 210 && b >= r + 4 && sat <= 66) ||
          (y <= h * 0.28 && lum >= 218 && r >= b + 4 && sat <= 66)
        );
      }
      if (isSerpentPlusKraken) {
        return lum >= 214 && b >= r + 8 && g >= r + 4 && sat <= 68;
      }
      return false;
    };

    const auraQueue = new Int32Array(w * h);
    let aHead = 0;
    let aTail = 0;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;
        if (
          visited[pos - 1] ||
          visited[pos + 1] ||
          visited[pos - w] ||
          visited[pos + w]
        ) {
          if (isExteriorGlowHaze(pos, x, y)) {
            visited[pos] = 1;
            auraQueue[aTail++] = pos;
          }
        }
      }
    }
    while (aHead < aTail) {
      const cur = auraQueue[aHead++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const tryAura = (nx: number, ny: number) => {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
        const np = ny * w + nx;
        if (visited[np]) return;
        if (isExteriorGlowHaze(np, nx, ny)) {
          visited[np] = 1;
          auraQueue[aTail++] = np;
        }
      };
      tryAura(cx - 1, cy);
      tryAura(cx + 1, cy);
      tryAura(cx, cy - 1);
      tryAura(cx, cy + 1);
    }
  }

  // Estimate current foreground bounding box so tiny facial eyes/fangs stay strictly protected
  let estMinX = w;
  let estMaxX = 0;
  let estMinY = h;
  let estMaxY = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (!visited[y * w + x]) {
        if (x < estMinX) estMinX = x;
        if (x > estMaxX) estMaxX = x;
        if (y < estMinY) estMinY = y;
        if (y > estMaxY) estMaxY = y;
      }
    }
  }
  const estSpanW = Math.max(1, estMaxX - estMinX);
  const estSpanH = Math.max(1, estMaxY - estMinY);

  // 2. Precision Interior Trapped Pocket Cleanup
  // Removes trapped studio loops (weapons, limbs, staffs, wings, halos, legs) using 2px outward boundary lookahead while protecting eyes, teeth & bright armor
  const pocketChecked = new Uint8Array(w * h);
  const pocketStack = new Int32Array(w * h);
  const removedPocketSeeds: number[] = [];

  const isPocketCandidate = (p: number) => {
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;

    if (isLightBg) {
      if (isClaySentinel) {
        return minC >= 198 && lum >= 214 && sat <= 46 && r >= b - 4;
      }
      if (isFrostPhoenix) {
        return (
          minC >= 206 &&
          lum >= 228 &&
          ((sat <= 30 && b >= r - 4) || sat <= 14)
        );
      }
      if (isTideGoblin) {
        // Include pale-cyan mist bridging interior water-swirl background pockets
        return (
          minC >= 214 &&
          lum >= 230 &&
          ((b >= r - 4 && g >= r - 4 && sat <= 38) || sat <= 14)
        );
      }
      if (isSolarLion || isValkyrPlusTortoise) {
        // Never mistake bright cream/white/crystal armor or shield highlights for trapped paper gaps
        return minC >= 245 && lum >= 249 && sat <= 6;
      }
      if (isSerpentPlusKraken) {
        return minC >= 210 && lum >= 224 && ((sat <= 26 && b >= r - 4) || sat <= 14);
      }
      if (isCyclopsPlusFenrir) {
        return minC >= 170 && lum >= 212 && sat <= 68;
      }
      if (isBossTempestArchon || isVoltLynx) {
        return minC >= 188 && lum >= 214 && sat <= 44;
      }
      if (isGolemPlusCyclops || isValkyriePlusPhoenix || isChimeraPlusTreant || isBossMagmadon) {
        return minC >= 204 && lum >= 222 && sat <= 34;
      }
      if (isEmeraldTreantWindup) {
        // Peel pale green/white studio loops trapped around branches & lightning aura
        return minC >= 196 && lum >= 216 && ((sat <= 48 && g >= r - 4) || sat <= 18);
      }
      if (isStormValkyrie || isThunderGriffin) {
        return minC >= 202 && lum >= 220 && ((sat <= 34 && b >= r - 6) || sat <= 16);
      }
      if (isEternalPrimarch || isBossGenesisChimera) {
        return minC >= 202 && lum >= 222 && sat <= 32;
      }
      if (isPhoenixPlusBat) {
        return minC >= 172 && lum >= 204 && sat <= 86 && b >= r - 4 && r >= g;
      }
      if (isDrakePlusScorpion) {
        return minC >= 180 && lum >= 208 && sat <= 66 && g >= b;
      }
      if (
        isChimeraPlusLion ||
        isPhoenixPlusDrake ||
        isBossLeviathan ||
        isFenrirPlusPhoenix ||
        isWingTearUnit ||
        isTreantPlusImp
      ) {
        return minC >= 190 && lum >= 214 && sat <= 42;
      }
      if (isBrightArmorOrWingSprite) {
        return minC >= 226 && lum >= 234 && sat <= 16;
      }
      return minC >= 206 && lum >= 222 && sat <= 24;
    }

    return (
      lum >= Math.max(10, bgLum - 8) &&
      lum <= bgLum + 9 &&
      rgbDist(i, bgR, bgG, bgB) <= 13 &&
      sat <= bgSat + 8 &&
      isCoolSlateStudioTint(r, g, b)
    );
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const startPos = y * w + x;
      if (visited[startPos] || pocketChecked[startPos]) continue;
      if (!isPocketCandidate(startPos)) continue;

      let sp = 0;
      const component: number[] = [];
      const borderNeighborSet = new Set<number>();
      pocketChecked[startPos] = 1;
      pocketStack[sp++] = startPos;

      let sumLum = 0;
      let sumSat = 0;
      let sumDistBg = 0;
      let maxLumInComp = 0;
      let sumX = 0;
      let sumY = 0;
      let internalGradSum = 0;
      let internalGradCnt = 0;

      while (sp > 0) {
        const cur = pocketStack[--sp];
        component.push(cur);
        const ci = cur * 4;
        const cLum = (data[ci] + data[ci + 1] + data[ci + 2]) / 3;
        const cSat =
          Math.max(data[ci], data[ci + 1], data[ci + 2]) -
          Math.min(data[ci], data[ci + 1], data[ci + 2]);
        sumLum += cLum;
        sumSat += cSat;
        sumDistBg += rgbDist(ci, bgR, bgG, bgB);
        if (cLum > maxLumInComp) maxLumInComp = cLum;

        const cx = cur % w;
        const cy = (cur - cx) / w;
        sumX += cx;
        sumY += cy;

        const pushP = (nx: number, ny: number) => {
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
          const np = ny * w + nx;
          if (visited[np]) return;
          if (isPocketCandidate(np)) {
            const ni = np * 4;
            const dLoc =
              Math.abs(data[ci] - data[ni]) +
              Math.abs(data[ci + 1] - data[ni + 1]) +
              Math.abs(data[ci + 2] - data[ni + 2]);
            internalGradSum += dLoc / 3;
            internalGradCnt++;
            if (!pocketChecked[np]) {
              pocketChecked[np] = 1;
              pocketStack[sp++] = np;
            }
          } else {
            borderNeighborSet.add(np);
          }
        };

        pushP(cx - 1, cy);
        pushP(cx + 1, cy);
        pushP(cx, cy - 1);
        pushP(cx, cy + 1);
      }

      const count = component.length;
      if (count < 4 || borderNeighborSet.size === 0) continue;

      const avgLum = sumLum / count;
      const avgSat = sumSat / count;
      const avgDistBg = sumDistBg / count;
      const avgInternalGrad =
        internalGradCnt > 0 ? internalGradSum / internalGradCnt : 0;

      const cxRatio = (sumX / count - estMinX) / estSpanW;
      const cyRatio = (sumY / count - estMinY) / estSpanH;
      const inFaceZone =
        cxRatio >= 0.26 && cxRatio <= 0.74 && cyRatio >= 0.07 && cyRatio <= 0.36;

      if (isLightBg) {
        const maxGradAllowed =
          isHydraPlusWraith ||
          isCyclopsPlusFenrir ||
          isDrakePlusScorpion ||
          isGolemPlusCyclops ||
          isPhoenixPlusBat
            ? 17.5
            : 11.5;
        if (avgInternalGrad > maxGradAllowed) continue;

        let contrastBorderCount = 0;
        let strongDarkOutlineCount = 0;
        let wallLumSum = 0;
        let directBorderLumSum = 0;

        borderNeighborSet.forEach((bp) => {
          const bx = bp % w;
          const by = (bp - bx) / w;
          const bi = bp * 4;
          const directLum = (data[bi] + data[bi + 1] + data[bi + 2]) / 3;
          directBorderLumSum += directLum;
          let minWallLum = directLum;
          let maxWallSat =
            Math.max(data[bi], data[bi + 1], data[bi + 2]) -
            Math.min(data[bi], data[bi + 1], data[bi + 2]);

          // Step 1-3px outward past anti-aliased / glowing edge pixels so soft rims don't hide dark ink or saturated aura borders
          const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ];
          for (const [dx, dy] of dirs) {
            const x1 = bx + dx;
            const y1 = by + dy;
            if (x1 < 0 || x1 >= w || y1 < 0 || y1 >= h) continue;
            const p1 = y1 * w + x1;
            if (visited[p1] || isPocketCandidate(p1)) continue;
            const i1 = p1 * 4;
            const l1 = (data[i1] + data[i1 + 1] + data[i1 + 2]) / 3;
            const s1 =
              Math.max(data[i1], data[i1 + 1], data[i1 + 2]) -
              Math.min(data[i1], data[i1 + 1], data[i1 + 2]);
            if (l1 < minWallLum) minWallLum = l1;
            if (s1 > maxWallSat) maxWallSat = s1;

            const x2 = x1 + dx;
            const y2 = y1 + dy;
            if (x2 < 0 || x2 >= w || y2 < 0 || y2 >= h) continue;
            const p2 = y2 * w + x2;
            if (visited[p2] || isPocketCandidate(p2)) continue;
            const i2 = p2 * 4;
            const l2 = (data[i2] + data[i2 + 1] + data[i2 + 2]) / 3;
            const s2 =
              Math.max(data[i2], data[i2 + 1], data[i2 + 2]) -
              Math.min(data[i2], data[i2 + 1], data[i2 + 2]);
            if (l2 < minWallLum) minWallLum = l2;
            if (s2 > maxWallSat) maxWallSat = s2;

            if (minWallLum >= 168 && avgLum - minWallLum < 36) {
              const x3 = x2 + dx;
              const y3 = y2 + dy;
              if (x3 >= 0 && x3 < w && y3 >= 0 && y3 < h) {
                const p3 = y3 * w + x3;
                if (!visited[p3] && !isPocketCandidate(p3)) {
                  const i3 = p3 * 4;
                  const l3 = (data[i3] + data[i3 + 1] + data[i3 + 2]) / 3;
                  const s3 =
                    Math.max(data[i3], data[i3 + 1], data[i3 + 2]) -
                    Math.min(data[i3], data[i3 + 1], data[i3 + 2]);
                  if (l3 < minWallLum) minWallLum = l3;
                  if (s3 > maxWallSat) maxWallSat = s3;
                }
              }
            }
          }

          wallLumSum += minWallLum;

          if (minWallLum < 168) {
            strongDarkOutlineCount++;
            contrastBorderCount++;
          } else if (
            avgLum - minWallLum >= 36 ||
            (maxWallSat >= 28 && maxWallSat - avgSat >= 20)
          ) {
            contrastBorderCount++;
          }
        });

        const contrastRatio = contrastBorderCount / borderNeighborSet.size;
        const darkOutlineRatio = strongDarkOutlineCount / borderNeighborSet.size;
        const avgWallLum = wallLumSum / borderNeighborSet.size;
        const wallLumDrop = avgLum - avgWallLum;
        const directLumDrop = avgLum - directBorderLumSum / borderNeighborSet.size;

        if (isFrostPhoenix) {
          const isPhoenixCleanPaperPocket =
            (!inFaceZone || count >= 28) &&
            count >= 4 &&
            avgLum >= 226 &&
            maxLumInComp >= 238 &&
            avgSat <= 22 &&
            avgDistBg <= 32 &&
            avgInternalGrad <= 9.0 &&
            (darkOutlineRatio >= 0.30 || contrastRatio >= 0.48) &&
            wallLumDrop >= 34;
          if (isPhoenixCleanPaperPocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isTideGoblin) {
          const inGoblinFace =
            cxRatio >= 0.41 && cxRatio <= 0.66 && cyRatio >= 0.22 && cyRatio <= 0.38;
          const isGoblinWaterGap =
            (!inGoblinFace || count >= 48) &&
            ((count >= 8 &&
              avgLum >= 216 &&
              maxLumInComp >= 232 &&
              avgSat <= 44 &&
              avgInternalGrad <= 12.0 &&
              (darkOutlineRatio >= 0.26 || contrastRatio >= 0.46) &&
              wallLumDrop >= 26) ||
              (count >= 4 &&
                avgLum >= 230 &&
                avgSat <= 18 &&
                (darkOutlineRatio >= 0.45 || contrastRatio >= 0.65) &&
                wallLumDrop >= 38));
          if (isGoblinWaterGap) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isEmeraldTreantWindup) {
          const isTreantAuraPocket =
            (!inFaceZone || count >= 42) &&
            count >= 6 &&
            avgLum >= 218 &&
            maxLumInComp >= 234 &&
            avgSat <= 44 &&
            avgInternalGrad <= 11.5 &&
            (darkOutlineRatio >= 0.28 || contrastRatio >= 0.48) &&
            wallLumDrop >= 28;
          if (isTreantAuraPocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isStormValkyrie || isThunderGriffin) {
          const isWingOrSpearPocket =
            (!inFaceZone || count >= 34) &&
            count >= 4 &&
            avgLum >= 224 &&
            maxLumInComp >= 236 &&
            avgSat <= 30 &&
            avgDistBg <= 36 &&
            avgInternalGrad <= 10.5 &&
            (darkOutlineRatio >= 0.30 || contrastRatio >= 0.50) &&
            wallLumDrop >= 30;
          if (isWingOrSpearPocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isVoltLynx) {
          const inLynxFaceOrCheek =
            (cxRatio >= 0.74 && cxRatio <= 0.94 && cyRatio >= 0.30 && cyRatio <= 0.57) ||
            (cxRatio >= 0.70 && cxRatio <= 0.94 && cyRatio >= 0.43 && cyRatio <= 0.57);
          const isLynxLightningGap =
            !inLynxFaceOrCheek &&
            count >= 4 &&
            avgLum >= 249 &&
            maxLumInComp >= 252 &&
            avgSat <= 16 &&
            avgDistBg <= 16 &&
            avgInternalGrad <= 5.0 &&
            (darkOutlineRatio >= 0.24 || contrastRatio >= 0.30) &&
            wallLumDrop >= 26;
          if (isLynxLightningGap) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isSolarLion || isValkyrPlusTortoise) {
          const isTruePurePaperBgPocket =
            !inFaceZone &&
            count >= 14 &&
            avgLum >= 250 &&
            maxLumInComp >= 253 &&
            avgSat <= 4.5 &&
            avgDistBg <= 6.5 &&
            avgInternalGrad <= 3.0 &&
            darkOutlineRatio >= (isValkyrPlusTortoise ? 0.68 : 0.42) &&
            contrastRatio >= 0.72 &&
            wallLumDrop >= (isValkyrPlusTortoise ? 105 : 52);
          if (isTruePurePaperBgPocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isSerpentPlusKraken) {
          const isSerpentTrappedPocket =
            (!inFaceZone || count >= 32) &&
            count >= 4 &&
            avgLum >= 228 &&
            maxLumInComp >= 242 &&
            avgSat <= 24 &&
            avgDistBg <= 32 &&
            avgInternalGrad <= 9.0 &&
            (darkOutlineRatio >= 0.36 || contrastRatio >= 0.58) &&
            wallLumDrop >= 40;
          if (isSerpentTrappedPocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isShadowSeraph) {
          const isSeraphWingSwordPocket =
            (cxRatio >= 0.64 || cyRatio >= 0.42) &&
            count >= 24 &&
            avgLum >= 246 &&
            maxLumInComp >= 251 &&
            avgSat <= 11.5 &&
            avgInternalGrad <= 3.5 &&
            directLumDrop >= 16 &&
            darkOutlineRatio >= 0.48 &&
            contrastRatio >= 0.90 &&
            wallLumDrop >= 100;
          if (isSeraphWingSwordPocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
            continue;
          }
        }

        // Sprite-specific trapped aura/bg gap cleanup (while protecting bright armor & blades)
        let forceRemoveSpecial = false;
        if (
          isBossLeviathan &&
          cxRatio >= 0.68 &&
          cyRatio <= 0.44 &&
          count >= 12 &&
          avgLum >= 232 &&
          avgSat <= 36 &&
          darkOutlineRatio >= 0.38 &&
          wallLumDrop >= 85
        ) {
          forceRemoveSpecial = true;
        } else if (
          isChimeraPlusLion &&
          ((cxRatio >= 0.35 &&
            cxRatio <= 0.72 &&
            cyRatio <= 0.26 &&
            count >= 28 &&
            avgLum >= 234 &&
            avgSat <= 34 &&
            darkOutlineRatio >= 0.34 &&
            wallLumDrop >= 60) ||
            ((cxRatio <= 0.44 || cxRatio >= 0.60) &&
              cyRatio >= 0.42 &&
              cyRatio <= 0.74 &&
              count >= 14 &&
              avgLum >= 226 &&
              maxLumInComp >= 236 &&
              avgSat <= 38 &&
              darkOutlineRatio >= 0.42 &&
              wallLumDrop >= 68))
        ) {
          forceRemoveSpecial = true;
        } else if (
          isPhoenixPlusDrake &&
          cxRatio >= 0.42 &&
          cxRatio <= 0.64 &&
          cyRatio >= 0.22 &&
          cyRatio <= 0.46 &&
          count >= 36 &&
          avgLum >= 235 &&
          maxLumInComp >= 248 &&
          avgSat <= 22 &&
          darkOutlineRatio >= 0.75 &&
          wallLumDrop >= 135
        ) {
          forceRemoveSpecial = true;
        } else if (
          isValkyriePlusPhoenix &&
          (!inFaceZone || count >= 30) &&
          count >= 4 &&
          avgLum >= 235 &&
          maxLumInComp >= 247 &&
          avgSat <= 18 &&
          avgDistBg <= 24 &&
          (darkOutlineRatio >= 0.34 || contrastRatio >= 0.54) &&
          wallLumDrop >= 40
        ) {
          forceRemoveSpecial = true;
        } else if (
          isFenrirPlusPhoenix &&
          ((cxRatio >= 0.42 &&
            cxRatio <= 0.72 &&
            cyRatio >= 0.16 &&
            cyRatio <= 0.34 &&
            count >= 35 &&
            avgLum >= 234 &&
            avgSat <= 38 &&
            avgInternalGrad <= 4.5) ||
            (cxRatio >= 0.18 &&
              cxRatio <= 0.48 &&
              cyRatio >= 0.65 &&
              cyRatio <= 0.88 &&
              count >= 35 &&
              avgLum >= 240 &&
              avgSat <= 20 &&
              darkOutlineRatio >= 0.78 &&
              wallLumDrop >= 130))
        ) {
          forceRemoveSpecial = true;
        } else if (
          isHydraPlusWraith &&
          count >= 6 &&
          avgLum >= 220 &&
          maxLumInComp >= 236 &&
          avgSat <= 32 &&
          (darkOutlineRatio >= 0.34 || contrastRatio >= 0.56) &&
          wallLumDrop >= 40
        ) {
          forceRemoveSpecial = true;
        } else if (
          isDrakePlusScorpion &&
          cxRatio >= 0.40 &&
          cxRatio <= 0.62 &&
          cyRatio >= 0.34 &&
          cyRatio <= 0.48 &&
          avgLum >= 210 &&
          darkOutlineRatio >= 0.55 &&
          wallLumDrop >= 65
        ) {
          forceRemoveSpecial = true;
        } else if (
          isCyclopsPlusFenrir &&
          ((!(cxRatio >= 0.85 && cyRatio >= 0.40 && cyRatio <= 0.58) &&
            (cxRatio <= 0.34 || cxRatio >= 0.70) &&
            cyRatio >= 0.36 &&
            cyRatio <= 0.72 &&
            count >= 24 &&
            avgLum >= 214 &&
            avgSat <= 66 &&
            darkOutlineRatio >= 0.45 &&
            wallLumDrop >= 60) ||
            (cyRatio <= 0.26 &&
              count >= 24 &&
              avgLum >= 224 &&
              maxLumInComp >= 242 &&
              avgSat <= 62))
        ) {
          forceRemoveSpecial = true;
        } else if (
          isGolemPlusCyclops &&
          (!inFaceZone || count >= 40) &&
          count >= 4 &&
          avgLum >= 230 &&
          maxLumInComp >= 245 &&
          avgSat <= 24 &&
          avgDistBg <= 26 &&
          (darkOutlineRatio >= 0.30 || contrastRatio >= 0.52) &&
          wallLumDrop >= 36
        ) {
          forceRemoveSpecial = true;
        } else if (
          isChimeraPlusTreant &&
          (!inFaceZone || count >= 40) &&
          count >= 4 &&
          avgLum >= 234 &&
          maxLumInComp >= 246 &&
          avgSat <= 20 &&
          avgDistBg <= 24 &&
          (darkOutlineRatio >= 0.35 || contrastRatio >= 0.55) &&
          wallLumDrop >= 40
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossMagmadon &&
          !inFaceZone &&
          count >= 4 &&
          avgLum >= 238 &&
          maxLumInComp >= 248 &&
          avgSat <= 15 &&
          avgDistBg <= 20 &&
          (darkOutlineRatio >= 0.38 || contrastRatio >= 0.58) &&
          wallLumDrop >= 42
        ) {
          forceRemoveSpecial = true;
        } else if (
          isPhoenixPlusBat &&
          cxRatio >= 0.36 &&
          cxRatio <= 0.64 &&
          cyRatio <= 0.205 &&
          count >= 20 &&
          avgLum >= 204 &&
          avgSat <= 86
        ) {
          forceRemoveSpecial = true;
        } else if (
          (isEternalPrimarch || isBossGenesisChimera) &&
          (!inFaceZone || count >= 42) &&
          count >= 6 &&
          avgLum >= 222 &&
          maxLumInComp >= 238 &&
          avgSat <= 28 &&
          avgDistBg <= 38 &&
          avgInternalGrad <= 9.5 &&
          (darkOutlineRatio >= 0.26 || contrastRatio >= 0.44 || (cyRatio <= 0.38 && count >= 30)) &&
          wallLumDrop >= 28
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossTempestArchon &&
          (!inFaceZone || count >= 35) &&
          count >= 4 &&
          ((cxRatio >= 0.46 &&
            cyRatio >= 0.48 &&
            avgLum >= 212 &&
            maxLumInComp >= 230 &&
            avgSat <= 38 &&
            wallLumDrop >= 24) ||
            (avgLum >= 226 &&
              maxLumInComp >= 240 &&
              avgSat <= 24 &&
              avgDistBg <= 32 &&
              (darkOutlineRatio >= 0.30 || contrastRatio >= 0.48) &&
              wallLumDrop >= 34))
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossChronoWarden &&
          !(cxRatio >= 0.34 && cxRatio <= 0.44 && cyRatio >= 0.21 && cyRatio <= 0.29 && count < 32) &&
          count >= 4 &&
          avgLum >= 228 &&
          maxLumInComp >= 240 &&
          avgSat <= 22 &&
          avgDistBg <= 32 &&
          (darkOutlineRatio >= 0.30 || contrastRatio >= 0.48) &&
          wallLumDrop >= 32
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossVermilionBehemoth &&
          !inFaceZone &&
          count >= 4 &&
          avgLum >= 234 &&
          maxLumInComp >= 244 &&
          avgSat <= 18 &&
          avgDistBg <= 26 &&
          (darkOutlineRatio >= 0.34 || contrastRatio >= 0.54) &&
          wallLumDrop >= 36
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossInfernoHydra &&
          count >= 4 &&
          avgLum >= 234 &&
          maxLumInComp >= 244 &&
          avgSat <= 16 &&
          avgDistBg <= 26 &&
          (darkOutlineRatio >= 0.34 || contrastRatio >= 0.54) &&
          wallLumDrop >= 36
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossVoidLeviathan &&
          !(cxRatio >= 0.26 && cxRatio <= 0.42 && cyRatio >= 0.20 && cyRatio <= 0.35 && count < 40) &&
          count >= 4 &&
          avgLum >= 228 &&
          maxLumInComp >= 240 &&
          avgSat <= 22 &&
          avgDistBg <= 32 &&
          (darkOutlineRatio >= 0.30 || contrastRatio >= 0.48) &&
          wallLumDrop >= 32
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossStarSovereign &&
          !(cxRatio >= 0.52 && cxRatio <= 0.65 && cyRatio >= 0.25 && cyRatio <= 0.39 && count < 40) &&
          count >= 4 &&
          avgLum >= 228 &&
          maxLumInComp >= 240 &&
          avgSat <= 22 &&
          avgDistBg <= 32 &&
          avgInternalGrad <= 8.5 &&
          (darkOutlineRatio >= 0.30 || contrastRatio >= 0.48) &&
          wallLumDrop >= 32
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBossOmegaChimera &&
          !(cxRatio >= 0.47 && cxRatio <= 0.62 && cyRatio >= 0.23 && cyRatio <= 0.49 && count < 30) &&
          count >= 4 &&
          avgLum >= 228 &&
          maxLumInComp >= 240 &&
          avgSat <= 22 &&
          avgDistBg <= 32 &&
          avgInternalGrad <= 8.5 &&
          (darkOutlineRatio >= 0.30 || contrastRatio >= 0.48 || (cyRatio <= 0.24 && wallLumDrop >= 20)) &&
          wallLumDrop >= (cyRatio <= 0.24 ? 20 : 32)
        ) {
          forceRemoveSpecial = true;
        } else if (
          isBoarPlusGriffin &&
          cyRatio <= 0.38 &&
          cxRatio >= 0.16 &&
          cxRatio <= 0.84 &&
          count >= 8 &&
          avgLum >= 232 &&
          maxLumInComp >= 244 &&
          avgSat <= 24 &&
          (darkOutlineRatio >= 0.34 || contrastRatio >= 0.54) &&
          wallLumDrop >= 46
        ) {
          forceRemoveSpecial = true;
        } else if (
          isTreantPlusImp &&
          (cxRatio <= 0.44 || cxRatio >= 0.56) &&
          cyRatio >= 0.14 &&
          cyRatio <= 0.42 &&
          count >= 12 &&
          avgLum >= 220 &&
          maxLumInComp >= 236 &&
          avgSat <= 38 &&
          darkOutlineRatio >= 0.55 &&
          wallLumDrop >= 95
        ) {
          forceRemoveSpecial = true;
        } else if (
          isWingTearUnit &&
          (!inFaceZone || count >= 45) &&
          count >= 4 &&
          avgLum >= 200 &&
          maxLumInComp >= 232 &&
          avgSat <= 34 &&
          darkOutlineRatio >= 0.65 &&
          wallLumDrop >= 110
        ) {
          forceRemoveSpecial = true;
        }

        if (forceRemoveSpecial) {
          for (const cp of component) {
            visited[cp] = 1;
            removedPocketSeeds.push(cp);
          }
          continue;
        }

        if (isPhoenixPlusBat) {
          continue;
        }

        if (isBossTempestArchon) {
          // Protect cyan runes and bright armor while clearing trapped white paper gaps
          const isArchonWhitePocket =
            count >= 12 &&
            avgLum >= 224 &&
            maxLumInComp >= 242 &&
            avgSat <= 20 &&
            avgDistBg <= 30 &&
            darkOutlineRatio >= 0.50 &&
            wallLumDrop >= 68;
          if (isArchonWhitePocket) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        if (isBrightArmorOrWingSprite) {
          // Strict neutral-paper-only pass so bright silver/ice/gold armor stays intact while clearing clear trapped paper loops
          const isPurePaperOnArmorUnit =
            (!inFaceZone || count >= Math.max(24, Math.round(w * h * 0.00018))) &&
            count >= 10 &&
            avgLum >= 240 &&
            maxLumInComp >= 249 &&
            avgSat <= 10.0 &&
            avgDistBg <= 16.0 &&
            avgInternalGrad <= 6.0 &&
            darkOutlineRatio >= 0.50 &&
            contrastRatio >= 0.72 &&
            wallLumDrop >= 66;
          if (isPurePaperOnArmorUnit) {
            for (const cp of component) {
              visited[cp] = 1;
              removedPocketSeeds.push(cp);
            }
          }
          continue;
        }

        const minPureFaceArea = Math.max(24, Math.round(w * h * 0.00011));
        const minLargeFaceArea = Math.max(24, Math.round(w * h * 0.00038));
        const isMicroPaperLoop =
          !inFaceZone &&
          count >= 4 &&
          count < 24 &&
          avgLum >= 226 &&
          maxLumInComp >= 240 &&
          avgSat <= 16 &&
          avgDistBg <= 26 &&
          (darkOutlineRatio >= 0.48 || contrastRatio >= 0.68) &&
          wallLumDrop >= 50 &&
          avgInternalGrad <= 12.0;

        const isCleanFaceGap =
          inFaceZone &&
          count >= minPureFaceArea &&
          avgLum >= 244 &&
          maxLumInComp >= 250 &&
          avgSat <= 9.0 &&
          avgDistBg <= 14 &&
          avgInternalGrad <= 6.0 &&
          darkOutlineRatio >= 0.42 &&
          wallLumDrop >= 54;

        const isMediumOrLargePaperPocket =
          (!inFaceZone ||
            (count >= minLargeFaceArea &&
              avgLum >= 242 &&
              maxLumInComp >= 250 &&
              avgSat <= 11.0 &&
              avgDistBg <= 16 &&
              avgInternalGrad <= 5.5 &&
              (darkOutlineRatio >= 0.38 || contrastRatio >= 0.68))) &&
          count >= 12 &&
          avgLum >= 228 &&
          maxLumInComp >= 242 &&
          avgSat <= (isCelestialTexture ? 11.5 : 18.0) &&
          avgDistBg <= (isCelestialTexture ? 18 : 28) &&
          avgInternalGrad <= 8.5 &&
          ((directLumDrop >= 18 &&
            darkOutlineRatio >= 0.34 &&
            contrastRatio >= 0.56 &&
            wallLumDrop >= 38) ||
            (contrastRatio >= 0.72 &&
              wallLumDrop >= 58 &&
              avgLum >= 238 &&
              avgSat <= 15.0) ||
            (darkOutlineRatio >= 0.24 &&
              contrastRatio >= 0.66 &&
              wallLumDrop >= 34 &&
              avgLum >= 244 &&
              avgSat <= 10.0));

        const isGlowEnclosedPaperPocket =
          (!inFaceZone || count >= minLargeFaceArea) &&
          count >= 10 &&
          avgLum >= 242 &&
          maxLumInComp >= 249 &&
          avgSat <= 14.0 &&
          avgDistBg <= 20 &&
          avgInternalGrad <= 4.5 &&
          wallLumDrop >= 56 &&
          contrastRatio >= 0.70;

        const isClayPocket =
          isClaySentinel &&
          count >= 4 &&
          avgLum >= 204 &&
          avgSat <= 48 &&
          darkOutlineRatio >= 0.36 &&
          wallLumDrop >= 34;

        if (
          isMicroPaperLoop ||
          isCleanFaceGap ||
          isMediumOrLargePaperPocket ||
          isGlowEnclosedPaperPocket ||
          isClayPocket
        ) {
          for (const cp of component) {
            visited[cp] = 1;
            removedPocketSeeds.push(cp);
          }
        }
      } else {
        // Dark-studio interior loops (e.g. between arm & staff or shield & torso):
        // flat uniform studio color strictly surrounded by brighter silhouette OR dark ink outline
        if (avgInternalGrad > 3.8 || avgDistBg > 11 || avgSat > bgSat + 8) continue;
        let loopBorderCount = 0;
        borderNeighborSet.forEach((bp) => {
          const bx = bp % w;
          const by = (bp - bx) / w;
          const bi = bp * 4;
          let maxWallLum = (data[bi] + data[bi + 1] + data[bi + 2]) / 3;
          let minWallLum = maxWallLum;
          const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ];
          for (const [dx, dy] of dirs) {
            const x1 = bx + dx;
            const y1 = by + dy;
            if (x1 < 0 || x1 >= w || y1 < 0 || y1 >= h) continue;
            const p1 = y1 * w + x1;
            if (visited[p1] || isPocketCandidate(p1)) continue;
            const i1 = p1 * 4;
            const l1 = (data[i1] + data[i1 + 1] + data[i1 + 2]) / 3;
            if (l1 > maxWallLum) maxWallLum = l1;
            if (l1 < minWallLum) minWallLum = l1;
          }
          if (maxWallLum - bgLum >= 14 || minWallLum <= 11) {
            loopBorderCount++;
          }
        });
        const loopBorderRatio = loopBorderCount / borderNeighborSet.size;
        if (
          !inFaceZone &&
          ((count >= 55 && loopBorderRatio >= 0.5) ||
            (count >= 22 &&
              avgInternalGrad <= 3.2 &&
              avgDistBg <= 9.5 &&
              loopBorderRatio >= 0.65))
        ) {
          for (const cp of component) {
            visited[cp] = 1;
            removedPocketSeeds.push(cp);
          }
        }
      }
    }
  }

  // 2a. Peel pale anti-aliased & pastel glare rim left inside newly removed interior pockets
  if (removedPocketSeeds.length > 0) {
    let pHead = 0;
    let pTail = 0;
    const pQueue = new Int32Array(w * h);
    const pDepth = new Uint8Array(w * h);
    const maxPocketPeel = isSolarLion || isValkyrPlusTortoise
      ? 1
      : isFrostPhoenix
      ? 2
      : isTideGoblin
      ? 6
      : isShadowSeraph
      ? 5
      : 3;

    for (const cp of removedPocketSeeds) {
      const cx = cp % w;
      const cy = (cp - cx) / w;
      const trySeedPeel = (nx: number, ny: number) => {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
        const np = ny * w + nx;
        if (visited[np] || pDepth[np]) return;
        if (isOuterPeelPixel(np, ny, true)) {
          visited[np] = 1;
          pDepth[np] = 1;
          pQueue[pTail++] = np;
        }
      };
      trySeedPeel(cx - 1, cy);
      trySeedPeel(cx + 1, cy);
      trySeedPeel(cx, cy - 1);
      trySeedPeel(cx, cy + 1);
    }

    while (pHead < pTail) {
      const cur = pQueue[pHead++];
      const d = pDepth[cur];
      if (d >= maxPocketPeel) continue;
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const curIdx = cur * 4;
      const tryNextPeel = (nx: number, ny: number) => {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
        const np = ny * w + nx;
        if (visited[np]) return;
        if (!isOuterPeelPixel(np, ny, true)) return;
        const stepDiff = rgbDist(
          np * 4,
          data[curIdx],
          data[curIdx + 1],
          data[curIdx + 2]
        );
        if (stepDiff > (isLightBg ? 22 : 13)) return;
        visited[np] = 1;
        pDepth[np] = d + 1;
        pQueue[pTail++] = np;
      };
      tryNextPeel(cx - 1, cy);
      tryNextPeel(cx + 1, cy);
      tryNextPeel(cx, cy - 1);
      tryNextPeel(cx, cy + 1);
    }
  }

  // 2b. Clean isolated 1..10px stray fragments & floating AA specks in removed background
  {
    const specks: number[] = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;
        let bgNeighbors = 0;
        if (visited[pos - 1]) bgNeighbors++;
        if (visited[pos + 1]) bgNeighbors++;
        if (visited[pos - w]) bgNeighbors++;
        if (visited[pos + w]) bgNeighbors++;
        if (bgNeighbors >= 3) {
          const i = pos * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          if (
            (isLightBg && lum >= 216 && sat <= 20) ||
            (!isLightBg && rgbDist(i, bgR, bgG, bgB) <= 32 && sat <= 26)
          ) {
            specks.push(pos);
          }
        }
      }
    }
    for (const spPos of specks) visited[spPos] = 1;

    if (isLightBg) {
      const islandChecked = new Uint8Array(w * h);
      const islandStack = new Int32Array(w * h);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const start = y * w + x;
          if (visited[start] || islandChecked[start]) continue;
          let sp = 0;
          const island: number[] = [];
          let touchesImageEdge = false;
          let sumLum = 0;
          let sumSat = 0;
          islandChecked[start] = 1;
          islandStack[sp++] = start;

          while (sp > 0) {
            const cur = islandStack[--sp];
            island.push(cur);
            if (island.length > 14) {
              while (sp > 0) {
                const rem = islandStack[--sp];
                const rx = rem % w;
                const ry = (rem - rx) / w;
                const markR = (nx: number, ny: number) => {
                  if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
                  const np = ny * w + nx;
                  if (!visited[np] && !islandChecked[np]) {
                    islandChecked[np] = 1;
                    islandStack[sp++] = np;
                  }
                };
                markR(rx - 1, ry);
                markR(rx + 1, ry);
                markR(rx, ry - 1);
                markR(rx, ry + 1);
              }
              break;
            }
            const ci = cur * 4;
            const r = data[ci];
            const g = data[ci + 1];
            const b = data[ci + 2];
            sumLum += (r + g + b) / 3;
            sumSat += Math.max(r, g, b) - Math.min(r, g, b);
            const cx = cur % w;
            const cy = (cur - cx) / w;
            if (cx <= 1 || cx >= w - 2 || cy <= 1 || cy >= h - 2) {
              touchesImageEdge = true;
            }
            const tryI = (nx: number, ny: number) => {
              if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
              const np = ny * w + nx;
              if (!visited[np] && !islandChecked[np]) {
                islandChecked[np] = 1;
                islandStack[sp++] = np;
              }
            };
            tryI(cx - 1, cy);
            tryI(cx + 1, cy);
            tryI(cx, cy - 1);
            tryI(cx, cy + 1);
          }

          if (island.length <= 10) {
            const avgLum = sumLum / island.length;
            const avgSat = sumSat / island.length;
            if (
              (touchesImageEdge && avgSat <= 34) ||
              (avgLum >= 182 && avgSat <= 28) ||
              (island.length <= 4 && avgSat <= 32)
            ) {
              for (const p of island) visited[p] = 1;
            }
          }
        }
      }
    }
  }

  if (isLynxPlusGoblin) {
    // Strip the rock banks, ground ledge, and flowing river beneath "وشق طوفان و موج" while keeping all paws, fins, and lightning intact
    const riverStartY = Math.floor(h * 0.818);
    const rockStartY = Math.floor(h * 0.57);
    const midRiverStartY = Math.floor(h * 0.742);

    for (let y = rockStartY; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;

        if (y >= riverStartY) {
          visited[pos] = 1;
          continue;
        }

        const i = pos * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC - minC;
        const lum = (r + g + b) / 3;
        const coolCyan = Math.max(b - r, g - r);

        // Center channel under the belly & between front/hind legs is purely rocks and stream
        if (y >= midRiverStartY && x >= w * 0.305 && x <= w * 0.725) {
          visited[pos] = 1;
          continue;
        }

        // Neutral gray-slate rock mounds on left (x < 40%) and right ledge (x > 57%) + river rock reflections
        const inRockZone =
          (y >= Math.floor(h * 0.675) && x <= Math.floor(w * 0.405)) ||
          (y >= rockStartY && x >= Math.floor(w * 0.565));

        if (inRockZone) {
          const isMutedGrayRock = sat <= 34 && lum <= 148 && b - r <= 24;
          const isWaterSplashBelowPaws =
            y >= Math.floor(h * 0.742) && (lum >= 145 || coolCyan <= 32);
          const isDarkRockShadow =
            y >= Math.floor(h * 0.705) &&
            lum <= 68 &&
            sat <= 26 &&
            (x <= Math.floor(w * 0.165) ||
              (x >= Math.floor(w * 0.285) && x <= Math.floor(w * 0.73)) ||
              x >= Math.floor(w * 0.885));
          if (isMutedGrayRock || isWaterSplashBelowPaws || isDarkRockShadow) {
            visited[pos] = 1;
          }
        }
      }
    }

    // Remove remaining dark outline rim pixels touching removed rocks/water below the torso (protecting front/hind paws)
    for (let pass = 0; pass < 3; pass++) {
      const toStrip: number[] = [];
      for (let y = Math.floor(h * 0.62); y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const adjRemoved =
            visited[pos - 1] || visited[pos + 1] || visited[pos - w] || visited[pos + w];
          if (!adjRemoved) continue;
          const i = pos * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (r + g + b) / 3;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const nearFrontPaw =
            x >= w * 0.15 && x <= w * 0.295 && y >= h * 0.68 && y <= h * 0.816 && b - r >= 10;
          const nearHindPaw =
            x >= w * 0.715 && x <= w * 0.905 && y >= h * 0.62 && y <= h * 0.748 && b - r >= 10;
          if (!nearFrontPaw && !nearHindPaw && sat <= 30 && lum <= 152) {
            toStrip.push(pos);
          }
        }
      }
      for (const tp of toStrip) visited[tp] = 1;
    }

    // Connected-component pruning: keep the main lynx body and prune detached rock/river islands in bottom half
    const compChecked = new Uint8Array(w * h);
    const compStack = new Int32Array(w * h);
    const components: { pixels: number[]; minY: number }[] = [];
    let largestIdx = -1;
    let largestCount = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const start = y * w + x;
        if (visited[start] || compChecked[start]) continue;
        let sp = 0;
        const pixels: number[] = [];
        let minCompY = h;
        compChecked[start] = 1;
        compStack[sp++] = start;
        while (sp > 0) {
          const cur = compStack[--sp];
          pixels.push(cur);
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cy < minCompY) minCompY = cy;
          const pushC = (nx: number, ny: number) => {
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
            const np = ny * w + nx;
            if (!visited[np] && !compChecked[np]) {
              compChecked[np] = 1;
              compStack[sp++] = np;
            }
          };
          pushC(cx - 1, cy);
          pushC(cx + 1, cy);
          pushC(cx, cy - 1);
          pushC(cx, cy + 1);
        }
        if (pixels.length > largestCount) {
          largestCount = pixels.length;
          largestIdx = components.length;
        }
        components.push({ pixels, minY: minCompY });
      }
    }

    components.forEach((comp, idx) => {
      if (idx === largestIdx) return;
      if (comp.minY >= h * 0.56 || comp.pixels.length < 180) {
        for (const p of comp.pixels) visited[p] = 1;
      }
    });
  }

  // Strip rock/ground slabs & pedestals beneath mutant fusions while preserving boots, paws, and lightning
  if (
    isPantherPlusLich ||
    isBatPlusKraken ||
    isSentinelPlusBat ||
    isValkyriePlusGoblin ||
    isLynxPlusDrake ||
    isLynxPlusTortoise ||
    isValkyriePlusDrake
  ) {
    const pruneBottomIslands = (minIslandYFrac: number) => {
      const compChecked = new Uint8Array(w * h);
      const compStack = new Int32Array(w * h);
      const components: { pixels: number[]; minY: number }[] = [];
      let largestIdx = -1;
      let largestCount = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const start = y * w + x;
          if (visited[start] || compChecked[start]) continue;
          let sp = 0;
          const pixels: number[] = [];
          let minCompY = h;
          compChecked[start] = 1;
          compStack[sp++] = start;
          while (sp > 0) {
            const cur = compStack[--sp];
            pixels.push(cur);
            const cx = cur % w;
            const cy = (cur - cx) / w;
            if (cy < minCompY) minCompY = cy;
            const pushC = (nx: number, ny: number) => {
              if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
              const np = ny * w + nx;
              if (!visited[np] && !compChecked[np]) {
                compChecked[np] = 1;
                compStack[sp++] = np;
              }
            };
            pushC(cx - 1, cy);
            pushC(cx + 1, cy);
            pushC(cx, cy - 1);
            pushC(cx, cy + 1);
          }
          if (pixels.length > largestCount) {
            largestCount = pixels.length;
            largestIdx = components.length;
          }
          components.push({ pixels, minY: minCompY });
        }
      }

      components.forEach((comp, idx) => {
        if (idx === largestIdx) return;
        if (comp.minY >= h * minIslandYFrac || comp.pixels.length < 150) {
          for (const p of comp.pixels) visited[p] = 1;
        }
      });
    };

    if (isPantherPlusLich) {
      for (let y = Math.floor(h * 0.72); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          const onLeftRock = x < w * 0.44 && y >= h * 0.72;
          const onBottomRock = y >= h * 0.815;
          const isPawOrGlow = (b - r >= 16 && lum <= 120) || (g - b >= 18);
          if ((onLeftRock || onBottomRock) && !isPawOrGlow && sat <= 24 && lum <= 125) {
            visited[pos] = 1;
          } else if (y >= h * 0.885 && !isPawOrGlow && sat <= 28) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.7);
    }

    if (isBatPlusKraken) {
      for (let y = Math.floor(h * 0.73); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          const isTealTentacle = b - r >= 24 || g - r >= 22;
          if (
            !isTealTentacle &&
            sat <= 36 &&
            lum <= 145 &&
            (y >= h * 0.835 || (y >= h * 0.74 && x < w * 0.22) || x > w * 0.44)
          ) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.70);
    }

    if (isSentinelPlusBat) {
      for (let y = Math.floor(h * 0.835); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          const outsideBoots = x < w * 0.31 || x > w * 0.69 || (x > w * 0.46 && x < w * 0.56);
          if (y >= h * 0.922 || (outsideBoots && sat <= 30 && lum <= 140)) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.8);
    }

    if (isValkyriePlusGoblin) {
      for (let y = Math.floor(h * 0.835); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          const isGoldAquaArmor = g - r >= 24 || (r > 130 && g > 110 && r - b >= 35);
          if (y >= h * 0.935 && !isGoldAquaArmor) {
            visited[pos] = 1;
          } else if (!isGoldAquaArmor && y >= h * 0.855 && (sat <= 26 || (lum >= 165 && sat <= 42))) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.78);
    }

    if (isLynxPlusDrake) {
      for (let y = Math.floor(h * 0.855); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          const isFlame = r >= 170 && r - b >= 75;
          if (!isFlame && sat <= 42 && lum <= 115) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.78);
    }

    if (isLynxPlusTortoise) {
      for (let y = Math.floor(h * 0.82); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const isDarkFur = r < 70 && g < 65 && b < 90;
          const isVioletFur = r > 70 && b > g + 10;
          const isCrystalSlab = (g - r >= 22 || b - r >= 18) && !isDarkFur && !isVioletFur;
          if (y >= h * 0.885 && isCrystalSlab) {
            visited[pos] = 1;
          } else if ((x < w * 0.19 || x > w * 0.81) && isCrystalSlab) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.78);
    }

    if (isValkyriePlusDrake) {
      for (let y = Math.floor(h * 0.882); y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pos = y * w + x;
          if (visited[pos]) continue;
          const i = pos * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          const isRedArmor = r - b >= 45 && r > g + 25;
          const isBlueLightning = b - r >= 22 && lum >= 115;
          if (!isRedArmor && !isBlueLightning && sat <= 36 && lum <= 150) {
            visited[pos] = 1;
          }
        }
      }
      pruneBottomIslands(0.82);
    }
  }

  for (let pos = 0; pos < w * h; pos++) {
    if (visited[pos]) {
      data[pos * 4 + 3] = 0;
    }
  }

  // 3. 2-Ring Color-Decontaminating Anti-Aliased Edge Feathering & White Un-Matting
  const ring1Faded = new Uint8Array(w * h);
  for (let ring = 0; ring < 2; ring++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;

        const adjCount =
          ring === 0
            ? (visited[pos - 1] ? 1 : 0) +
              (visited[pos + 1] ? 1 : 0) +
              (visited[pos - w] ? 1 : 0) +
              (visited[pos + w] ? 1 : 0)
            : (ring1Faded[pos - 1] ? 1 : 0) +
              (ring1Faded[pos + 1] ? 1 : 0) +
              (ring1Faded[pos - w] ? 1 : 0) +
              (ring1Faded[pos + w] ? 1 : 0);

        if (adjCount === 0) continue;

        const idx = pos * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        let refR = r;
        let refG = g;
        let refB = b;
        let bestScore = 999;
        const neighbors = [pos - 1, pos + 1, pos - w, pos + w];
        for (const nPos of neighbors) {
          if (visited[nPos]) continue;
          const ni = nPos * 4;
          const nLum = (data[ni] + data[ni + 1] + data[ni + 2]) / 3;
          const score = isLightBg ? nLum : -nLum;
          if (score < bestScore) {
            bestScore = score;
            refR = data[ni];
            refG = data[ni + 1];
            refB = data[ni + 2];
          }
        }

        if (isLightBg) {
          if (ring === 0) {
            if (isClaySentinel && lum >= 214 && sat <= 46) {
              data[idx + 3] = Math.round(data[idx + 3] * (adjCount >= 2 ? 0.22 : 0.4));
              data[idx] = Math.round(r * 0.48 + refR * 0.52);
              data[idx + 1] = Math.round(g * 0.48 + refG * 0.52);
              data[idx + 2] = Math.round(b * 0.48 + refB * 0.52);
              ring1Faded[pos] = 1;
            } else if (lum >= 216 && sat <= 24) {
              data[idx + 3] = Math.round(data[idx + 3] * (adjCount >= 2 ? 0.14 : 0.3));
              data[idx] = Math.round(r * 0.28 + refR * 0.72);
              data[idx + 1] = Math.round(g * 0.28 + refG * 0.72);
              data[idx + 2] = Math.round(b * 0.28 + refB * 0.72);
              ring1Faded[pos] = 1;
            } else if (
              !isSolarLion &&
              !isClaySentinel &&
              lum >= 202 &&
              sat <= 86 &&
              (!isFrostPhoenix || b >= r - 2)
            ) {
              // Pale pastel lightning/trident/staff outer paper-glare rim un-matting
              data[idx + 3] = Math.round(
                data[idx + 3] * (lum >= 220 ? 0.2 : 0.48)
              );
              data[idx] = Math.round(r * 0.26 + refR * 0.74);
              data[idx + 1] = Math.round(g * 0.26 + refG * 0.74);
              data[idx + 2] = Math.round(b * 0.26 + refB * 0.74);
              ring1Faded[pos] = 1;
            } else if (!isSolarLion && !isClaySentinel && lum >= 182 && sat <= 30) {
              data[idx + 3] = Math.round(data[idx + 3] * (adjCount >= 2 ? 0.48 : 0.72));
              data[idx] = Math.round(r * 0.48 + refR * 0.52);
              data[idx + 1] = Math.round(g * 0.48 + refG * 0.52);
              data[idx + 2] = Math.round(b * 0.48 + refB * 0.52);
              if (data[idx + 3] < 185) ring1Faded[pos] = 1;
            }
          } else if (
            !isSolarLion &&
            lum >= 208 &&
            sat <= (isFrostPhoenix ? 42 : 66)
          ) {
            // Ring 2 residual paper & glare AA softening
            data[idx + 3] = Math.round(data[idx + 3] * 0.52);
            data[idx] = Math.round(r * 0.42 + refR * 0.58);
            data[idx + 1] = Math.round(g * 0.42 + refG * 0.58);
            data[idx + 2] = Math.round(b * 0.42 + refB * 0.58);
          }
        } else if (ring === 0 && lum >= Math.max(15, bgLum - 7)) {
          const d = rgbDist(idx, bgR, bgG, bgB);
          if (d < 44) {
            const alphaScale = Math.min(1, Math.max(0.24, (d - 14) / 32));
            data[idx + 3] = Math.round(data[idx + 3] * alphaScale);
            data[idx] = Math.round(r * 0.45 + refR * 0.55);
            data[idx + 1] = Math.round(g * 0.45 + refG * 0.55);
            data[idx + 2] = Math.round(b * 0.45 + refB * 0.55);
          }
        }
      }
    }
  }
}

function sharpenUpscaledSpriteCanvas(canvas: HTMLCanvasElement): void {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 64 || h < 64) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src);
  const amount = 0.26;
  const threshold = 5;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const a = src[idx + 3];
      if (a < 210) continue;

      const idxL = idx - 4;
      const idxR = idx + 4;
      const idxU = idx - w * 4;
      const idxD = idx + w * 4;
      if (
        src[idxL + 3] < 200 ||
        src[idxR + 3] < 200 ||
        src[idxU + 3] < 200 ||
        src[idxD + 3] < 200
      ) {
        continue;
      }

      const lC = (src[idx] * 2 + src[idx + 1] * 4 + src[idx + 2]) / 7;
      const lN =
        ((src[idxL] + src[idxR] + src[idxU] + src[idxD]) * 2 +
          (src[idxL + 1] + src[idxR + 1] + src[idxU + 1] + src[idxD + 1]) * 4 +
          (src[idxL + 2] + src[idxR + 2] + src[idxU + 2] + src[idxD + 2])) /
        28;
      const diff = lC - lN;
      if (Math.abs(diff) < threshold) continue;
      const delta = Math.max(-22, Math.min(22, diff * amount));
      out[idx] = Math.max(0, Math.min(255, Math.round(src[idx] + delta)));
      out[idx + 1] = Math.max(0, Math.min(255, Math.round(src[idx + 1] + delta)));
      out[idx + 2] = Math.max(0, Math.min(255, Math.round(src[idx + 2] + delta)));
    }
  }

  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}

async function getTrimmedBaseCanvas(
  source: SpriteSource
): Promise<HTMLCanvasElement | null> {
  const baseKey = makeBaseSourceKey(source);
  if (trimmedCanvasCache.has(baseKey)) {
    return trimmedCanvasCache.get(baseKey)!;
  }

  const promise = (async () => {
    try {
      const img = await loadImage(source.src);
      const natW = img.naturalWidth || 1024;
      const natH = img.naturalHeight || 1024;

      const crop = source.crop || { x: 0, y: 0, w: 1, h: 1 };
      const sx = Math.round(crop.x * natW);
      const sy = Math.round(crop.y * natH);
      const sw = Math.max(32, Math.round(crop.w * natW));
      const sh = Math.max(32, Math.round(crop.h * natH));

      // Extract & run cutout on 1:1 NATIVE pixels first so crisp 1px ink edges don't get bilinearly halo-blurred
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const imgData = ctx.getImageData(0, 0, sw, sh);
      const data = imgData.data;

      processSpriteAlphaCutout(data, sw, sh, source);

      // Trim wispy upper smoke on Magmadon so its skull/horns fill full heroic boss scale
      const isBossMagmadonCrop =
        source.cutoutKey === 'boss_magmadon' ||
        source.src.includes('magmadon_boss_large');
      if (isBossMagmadonCrop) {
        const smokeLimitY = Math.round(sh * 0.29);
        for (let y = 0; y < smokeLimitY; y++) {
          for (let x = 0; x < sw; x++) {
            const idx = (y * sw + x) * 4;
            if (data[idx + 3] === 0) continue;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const lum = (r + g + b) / 3;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if ((lum >= 128 && sat <= 46) || (y < sh * 0.19 && r < 210 && sat <= 68)) {
              data[idx + 3] = 0;
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);

      // Auto-trim to tight foreground content bbox, then perform high-clarity upscale to 960px
      let minX = sw;
      let maxX = 0;
      let minY = sh;
      let maxY = 0;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (data[(y * sw + x) * 4 + 3] > 28) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX > minX && maxY > minY) {
        const rawTw = maxX - minX + 1;
        const rawTh = maxY - minY + 1;
        const rawLongest = Math.max(rawTw, rawTh);
        const pad = 16;
        const targetSide = 960;
        const innerTarget = targetSide - pad * 2;
        const fitScale = innerTarget / Math.max(1, rawLongest);
        const dstW = Math.max(32, Math.round(rawTw * fitScale));
        const dstH = Math.max(32, Math.round(rawTh * fitScale));

        const trimmed = document.createElement('canvas');
        trimmed.width = targetSide;
        trimmed.height = targetSide;
        const tCtx = trimmed.getContext('2d', { willReadFrequently: true });
        if (tCtx) {
          tCtx.imageSmoothingEnabled = true;
          tCtx.imageSmoothingQuality = 'high';
          if (source.flipHorizontal) {
            tCtx.save();
            tCtx.translate(targetSide, 0);
            tCtx.scale(-1, 1);
            tCtx.drawImage(
              canvas,
              minX,
              minY,
              rawTw,
              rawTh,
              (targetSide - dstW) * 0.5,
              targetSide - pad - dstH,
              dstW,
              dstH
            );
            tCtx.restore();
          } else {
            tCtx.drawImage(
              canvas,
              minX,
              minY,
              rawTw,
              rawTh,
              (targetSide - dstW) * 0.5,
              targetSide - pad - dstH,
              dstW,
              dstH
            );
          }
          if (fitScale > 1.08) {
            sharpenUpscaledSpriteCanvas(trimmed);
          }
          return trimmed;
        }
      }
      return canvas;
    } catch {
      return null;
    }
  })();

  trimmedCanvasCache.set(baseKey, promise);
  return promise;
}

function measureContentBox(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { minX: w * 0.2, maxX: w * 0.8, minY: h * 0.1, maxY: h * 0.95 };
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (d[(y * w + x) * 4 + 3] > 35) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    return { minX: w * 0.2, maxX: w * 0.8, minY: h * 0.15, maxY: h * 0.92 };
  }
  return { minX, maxX, minY, maxY };
}

function clampVal(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Applies a coherent, natural battle-worn pose & facial fatigue expression:
 * - Mild weight settle & upper-torso forward lean (keeps silhouette solid without rubber warping)
 * - Natural eyelid narrowing only over detected eye pixels (NO painted red/black cartoon lines)
 * - Dusty battle grime & exhausted lighting desaturation
 */
function applyWoundStageArt(
  baseCanvas: HTMLCanvasElement,
  stage: 1 | 2 | 3,
  seedStr: string,
  naturalFacing: FacingDirection
): HTMLCanvasElement {
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const box = measureContentBox(baseCanvas);
  const frontDir = naturalFacing === 'right' ? 1 : -1;

  // Rigid ground-anchored exhaustion lean (0% vertical compression / 0% character squishing!)
  const tiltRad = frontDir * (stage === 1 ? 0.022 : stage === 2 ? 0.044 : 0.068);
  const anchorX = (box.minX + box.maxX) * 0.5;
  const anchorY = box.maxY;

  const warpedCanvas = document.createElement('canvas');
  warpedCanvas.width = w;
  warpedCanvas.height = h;
  const wCtx = warpedCanvas.getContext('2d', { willReadFrequently: true });
  if (!wCtx) return baseCanvas;

  wCtx.save();
  wCtx.imageSmoothingEnabled = true;
  wCtx.imageSmoothingQuality = 'high';
  wCtx.translate(anchorX, anchorY);
  wCtx.rotate(tiltRad);
  wCtx.translate(-anchorX, -anchorY);
  wCtx.drawImage(baseCanvas, 0, 0);
  wCtx.restore();

  // 2. Subtle pixel-level eyelid droop & eye fatigue ONLY around actual detected eyes
  const wBox = measureContentBox(warpedCanvas);
  const wBw = Math.max(24, wBox.maxX - wBox.minX);
  const wBh = Math.max(24, wBox.maxY - wBox.minY);
  const faceImg = wCtx.getImageData(0, 0, w, h);
  const fData = faceImg.data;

  const faceMinX = Math.round(
    clampVal(wBox.minX + wBw * (frontDir < 0 ? 0.24 : 0.34), 4, w - 5)
  );
  const faceMaxX = Math.round(
    clampVal(wBox.minX + wBw * (frontDir < 0 ? 0.66 : 0.76), faceMinX + 8, w - 4)
  );
  const faceMinY = Math.round(clampVal(wBox.minY + wBh * 0.08, 4, h - 5));
  const faceMaxY = Math.round(clampVal(wBox.minY + wBh * 0.32, faceMinY + 8, h - 4));

  const eyeHits: Array<{ x: number; y: number }> = [];
  for (let y = faceMinY + 4; y < faceMaxY - 4; y += 2) {
    for (let x = faceMinX + 4; x < faceMaxX - 4; x += 2) {
      const idx = (y * w + x) * 4;
      if (fData[idx + 3] < 190) continue;
      const r = fData[idx];
      const g = fData[idx + 1];
      const b = fData[idx + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);

      let ringLum = 0;
      let ringCnt = 0;
      for (const oy of [-5, -3, 3, 5]) {
        const ny = clampVal(y + oy, 0, h - 1);
        const nIdx = (ny * w + x) * 4;
        if (fData[nIdx + 3] > 150) {
          ringLum += (fData[nIdx] + fData[nIdx + 1] + fData[nIdx + 2]) / 3;
          ringCnt++;
        }
      }
      if (ringCnt < 2) continue;
      const avgRing = ringLum / ringCnt;
      const glowContrast = lum - avgRing;

      if ((lum > 155 && glowContrast > 38) || (sat > 95 && lum > 120 && glowContrast > 26)) {
        eyeHits.push({ x, y });
      }
    }
  }

  if (eyeHits.length >= 2) {
    const dimFactor = stage === 1 ? 0.88 : stage === 2 ? 0.72 : 0.52;
    const lidCoverPx = stage === 1 ? 1 : stage === 2 ? 2 : 3;
    for (const ep of eyeHits) {
      for (let oy = -lidCoverPx; oy <= 0; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const tx = clampVal(ep.x + ox, 1, w - 2);
          const ty = clampVal(ep.y + oy, 1, h - 2);
          const srcY = clampVal(ty - 4, 1, h - 2);
          const tIdx = (ty * w + tx) * 4;
          const sIdx = (srcY * w + tx) * 4;
          if (fData[tIdx + 3] > 150 && fData[sIdx + 3] > 160) {
            const blend = oy === -lidCoverPx ? 0.65 : 0.35;
            fData[tIdx] = Math.round(fData[tIdx] * (1 - blend) + fData[sIdx] * blend);
            fData[tIdx + 1] = Math.round(fData[tIdx + 1] * (1 - blend) + fData[sIdx + 1] * blend);
            fData[tIdx + 2] = Math.round(fData[tIdx + 2] * (1 - blend) + fData[sIdx + 2] * blend);
          }
        }
      }
      const cIdx = (ep.y * w + ep.x) * 4;
      fData[cIdx] = Math.round(fData[cIdx] * dimFactor);
      fData[cIdx + 1] = Math.round(fData[cIdx + 1] * dimFactor);
      fData[cIdx + 2] = Math.round(fData[cIdx + 2] * dimFactor);
    }
    wCtx.putImageData(faceImg, 0, 0);
  }

  // 3. Battle fatigue shading & ground-up dust weathering
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return warpedCanvas;

  const rng = createRng(`${seedStr}-w${stage}`);
  ctx.save();
  if (stage === 1) {
    ctx.filter = 'contrast(1.02) brightness(0.95) saturate(0.90)';
  } else if (stage === 2) {
    ctx.filter = 'contrast(1.05) brightness(0.89) saturate(0.76)';
  } else {
    ctx.filter = 'contrast(1.09) brightness(0.82) saturate(0.60)';
  }
  ctx.drawImage(warpedCanvas, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';

  const dustGrad = ctx.createLinearGradient(0, wBox.minY, 0, wBox.maxY);
  if (stage === 1) {
    dustGrad.addColorStop(0, 'rgba(0,0,0,0)');
    dustGrad.addColorStop(0.72, 'rgba(26, 24, 24, 0.08)');
    dustGrad.addColorStop(1, 'rgba(18, 16, 18, 0.20)');
  } else if (stage === 2) {
    dustGrad.addColorStop(0, 'rgba(20, 24, 34, 0.06)');
    dustGrad.addColorStop(0.64, 'rgba(24, 20, 22, 0.18)');
    dustGrad.addColorStop(1, 'rgba(12, 12, 16, 0.36)');
  } else {
    dustGrad.addColorStop(0, 'rgba(24, 26, 36, 0.14)');
    dustGrad.addColorStop(0.56, 'rgba(20, 18, 22, 0.28)');
    dustGrad.addColorStop(1, 'rgba(10, 10, 14, 0.48)');
  }
  ctx.fillStyle = dustGrad;
  ctx.fillRect(0, 0, w, h);

  const scuffCount = stage === 1 ? 2 : stage === 2 ? 3 : 5;
  for (let i = 0; i < scuffCount; i++) {
    const px = wBox.minX + wBw * (0.22 + rng() * 0.56);
    const py = wBox.minY + wBh * (0.36 + rng() * 0.52);
    const pr = wBw * (0.06 + rng() * 0.07);
    const pg = ctx.createRadialGradient(px, py, 1, px, py, pr);
    pg.addColorStop(0, `rgba(18, 18, 22, ${stage === 3 ? 0.28 : 0.18})`);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return out;
}

export type DeathMaterialKind =
  | 'stone'
  | 'crystal'
  | 'wood'
  | 'flame'
  | 'spectral'
  | 'flesh';

const STONE_DEATH_KEYS = new Set([
  'clay_sentinel',
  'basalt_golem',
  'boss_titan_slag',
  'boss_obsidian_colossus',
  'boss_vermilion_behemoth',
]);

const CRYSTAL_DEATH_KEYS = new Set([
  'crystal_tortoise',
  'boss_glacier_ymir',
  'boss_tempest_archon',
  'boss_chrono_warden',
  'boss_void_leviathan',
]);

const WOOD_DEATH_KEYS = new Set(['emerald_treant']);

const FLAME_DEATH_KEYS = new Set([
  'pyro_imp',
  'magma_hound',
  'pyro_valkyr',
  'boss_magmadon',
  'boss_eclipse_empress',
  'boss_inferno_hydra',
]);

const SPECTRAL_DEATH_KEYS = new Set([
  'obsidian_wraith',
  'plague_lich',
  'boss_dread_reaper',
  'boss_shadow_seraph',
  'boss_astral_overlord',
  'boss_genesis_chimera',
  'boss_star_sovereign',
  'boss_omega_chimera',
]);

export function getDeathMaterialKind(
  templateKey?: string,
  traits?: MutationTraits
): DeathMaterialKind {
  const chimera = resolveChimeraById(traits?.chimeraFormId);
  const candidates = [templateKey, chimera?.baseKey, chimera?.donorKey].filter(
    (k): k is string => Boolean(k)
  );
  for (const key of candidates) {
    if (WOOD_DEATH_KEYS.has(key)) return 'wood';
  }
  for (const key of candidates) {
    if (STONE_DEATH_KEYS.has(key)) return 'stone';
  }
  for (const key of candidates) {
    if (CRYSTAL_DEATH_KEYS.has(key)) return 'crystal';
  }
  for (const key of candidates) {
    if (SPECTRAL_DEATH_KEYS.has(key)) return 'spectral';
  }
  for (const key of candidates) {
    if (FLAME_DEATH_KEYS.has(key)) return 'flame';
  }
  if (traits?.material === 'stone') return 'stone';
  if (traits?.material === 'crystal') return 'crystal';
  return 'flesh';
}

function drawGroundEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  stops: Array<[number, string]>
) {
  const g = ctx.createRadialGradient(cx, cy, Math.max(2, rx * 0.14), cx, cy, rx);
  for (const [offset, color] of stops) {
    g.addColorStop(offset, color);
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.translate(-cx, -cy);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRotatedFittedCorpse(
  ctx: CanvasRenderingContext2D,
  srcImg: HTMLCanvasElement,
  box: { minX: number; maxX: number; minY: number; maxY: number },
  w: number,
  h: number,
  angleRad: number,
  maxWidthFrac = 0.84,
  maxHeightFrac = 0.56,
  squashY = 0.88,
  groundCenterY = h * 0.84,
  offsetX = 0
): { cx: number; cy: number; drawW: number; drawH: number } {
  const bw = Math.max(24, box.maxX - box.minX);
  const bh = Math.max(24, box.maxY - box.minY);
  const absCos = Math.abs(Math.cos(angleRad));
  const absSin = Math.abs(Math.sin(angleRad));

  // Un-squashed rotated footprint so every wing, horn, beak & face stays 100% inside canvas margins
  const rotW = bw * absCos + bh * absSin;
  const rotH = bw * absSin + bh * absCos;
  const fitScale = Math.min(
    (w * maxWidthFrac) / Math.max(1, rotW),
    (h * maxHeightFrac) / Math.max(1, rotH * squashY),
    0.94
  );

  const drawW = bw * fitScale;
  const drawH = bh * fitScale;
  const placedH = rotH * fitScale * squashY;
  const cx = w * 0.5 + offsetX;
  const maxSafeCy = h * 0.92 - placedH * 0.5;
  const minSafeCy = placedH * 0.5 + h * 0.14;
  const cy = Math.max(minSafeCy, Math.min(maxSafeCy, groundCenterY - placedH * 0.18));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, squashY);
  ctx.rotate(angleRad);
  ctx.drawImage(
    srcImg,
    box.minX,
    box.minY,
    bw,
    bh,
    -drawW * 0.5,
    -drawH * 0.5,
    drawW,
    drawH
  );
  ctx.restore();

  return { cx, cy, drawW, drawH };
}

function extinguishDefeatedEyeGlow(
  canvas: HTMLCanvasElement,
  box: { minX: number; maxX: number; minY: number; maxY: number },
  frontDir: 1 | -1
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(canvas, 0, 0);

  const bw = Math.max(24, box.maxX - box.minX);
  const bh = Math.max(24, box.maxY - box.minY);
  const minX = Math.round(clampVal(box.minX + bw * (frontDir < 0 ? 0.16 : 0.24), 4, w - 5));
  const maxX = Math.round(clampVal(box.minX + bw * (frontDir < 0 ? 0.76 : 0.84), minX + 8, w - 4));
  const minY = Math.round(clampVal(box.minY + bh * 0.06, 4, h - 5));
  const maxY = Math.round(clampVal(box.minY + bh * 0.38, minY + 8, h - 4));

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let y = minY + 3; y < maxY - 3; y++) {
    for (let x = minX + 3; x < maxX - 3; x++) {
      const idx = (y * w + x) * 4;
      if (d[idx + 3] < 180) continue;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const uIdx = (Math.max(0, y - 5) * w + x) * 4;
      const dIdx = (Math.min(h - 1, y + 5) * w + x) * 4;
      const ringLum =
        d[uIdx + 3] > 140 && d[dIdx + 3] > 140
          ? ((d[uIdx] + d[uIdx + 1] + d[uIdx + 2]) / 3 +
              (d[dIdx] + d[dIdx + 1] + d[dIdx + 2]) / 3) *
            0.5
          : lum;
      if ((lum > 165 && lum - ringLum > 36) || (sat > 105 && lum > 130 && lum - ringLum > 26)) {
        d[idx] = Math.round(r * 0.34);
        d[idx + 1] = Math.round(g * 0.34);
        d[idx + 2] = Math.round(b * 0.34);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Generates material-appropriate defeated remains:
 * - stone: shattered boulder heap & impact crater (Clay Sentinel, Basalt Golem & stone hybrids)
 * - crystal: faceted ice/crystal shards & frost mist (Crystal Tortoise, Glacier Ymir, Chrono/Void units)
 * - wood: horizontally felled treant trunk with bark splinters & fallen leaves
 * - flame: fallen horizontal charred silhouette on volcanic ash & glowing cooling magma cracks
 * - spectral: collapsed spirit armor & dissolving shadow wisps
 * - flesh: intact horizontally collapsed body grounded on the battlefield floor with dimmed eyes & elemental aftermath
 */
function buildFallenCorpseArt(
  baseCanvas: HTMLCanvasElement,
  seedStr: string,
  naturalFacing: FacingDirection,
  material: DeathMaterialKind,
  templateKey?: string,
  chimeraId?: string
): HTMLCanvasElement {
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return baseCanvas;

  const rng = createRng(`${seedStr}-${material}-corpse-v6`);
  const box = measureContentBox(baseCanvas);
  const bw = Math.max(24, box.maxX - box.minX);
  const bh = Math.max(24, box.maxY - box.minY);
  const frontDir = naturalFacing === 'right' ? 1 : -1;
  const hint = `${templateKey || ''}|${chimeraId || ''}`;
  const isFrostUnit = /frost|coral|kraken|leviathan|glacier|abyss|phoenix|hydra|tide_goblin/i.test(
    hint
  );
  const isVoltUnit = /volt|thunder|tempest|valkyrie|griffin|lynx|fenrir|serpent/i.test(
    hint
  );
  const isToxicUnit = /venom|plague|lich|goblin|scorpion/i.test(hint);

  // === FLESH / ORGANIC BEASTS & WINGED CREATURES: true horizontal ground collapse ===
  if (material === 'flesh') {
    const floorY = h * 0.875;
    const fallAngle = -frontDir * 1.47;

    if (isFrostUnit) {
      drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.46, h * 0.125, [
        [0, 'rgba(10, 32, 54, 0.88)'],
        [0.5, 'rgba(34, 112, 158, 0.44)'],
        [0.84, 'rgba(125, 211, 252, 0.16)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
    } else if (isVoltUnit) {
      drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.46, h * 0.125, [
        [0, 'rgba(14, 16, 26, 0.88)'],
        [0.5, 'rgba(56, 78, 128, 0.42)'],
        [0.82, 'rgba(250, 204, 21, 0.14)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
    } else if (isToxicUnit) {
      drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.46, h * 0.125, [
        [0, 'rgba(10, 24, 16, 0.88)'],
        [0.52, 'rgba(22, 101, 52, 0.44)'],
        [0.86, 'rgba(74, 222, 128, 0.14)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
    } else {
      drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.46, h * 0.125, [
        [0, 'rgba(36, 7, 11, 0.84)'],
        [0.48, 'rgba(20, 9, 13, 0.58)'],
        [0.84, 'rgba(10, 12, 16, 0.2)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
    }

    const dimmedBase = extinguishDefeatedEyeGlow(baseCanvas, box, frontDir);
    const faded = document.createElement('canvas');
    faded.width = w;
    faded.height = h;
    const fCtx = faded.getContext('2d');
    if (fCtx) {
      fCtx.filter = isFrostUnit
        ? 'saturate(0.58) contrast(1.1) brightness(0.72)'
        : 'saturate(0.42) contrast(1.08) brightness(0.64)';
      fCtx.drawImage(dimmedBase, 0, 0);
    }
    const bodySrc = fCtx ? faded : dimmedBase;

    ctx.save();
    ctx.globalAlpha = 0.52;
    drawGroundEllipse(ctx, w * 0.5, h * 0.86, w * 0.41, h * 0.085, [
      [0, 'rgba(2, 4, 8, 0.94)'],
      [0.7, 'rgba(4, 6, 10, 0.48)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    ctx.restore();

    drawRotatedFittedCorpse(
      ctx,
      bodySrc,
      box,
      w,
      h,
      fallAngle,
      0.9,
      0.47,
      0.62,
      h * 0.87,
      0
    );

    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const shadeGrad = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.95);
    shadeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    shadeGrad.addColorStop(0.5, 'rgba(8, 10, 16, 0.18)');
    shadeGrad.addColorStop(1, isFrostUnit ? 'rgba(6, 18, 32, 0.52)' : 'rgba(6, 5, 8, 0.56)');
    ctx.fillStyle = shadeGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    if (isFrostUnit) {
      for (let i = 0; i < 12; i++) {
        const sx = w * (0.16 + rng() * 0.68);
        const sy = h * (0.76 + rng() * 0.15);
        const r = w * (0.012 + rng() * 0.018);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.72)' : 'rgba(56, 189, 248, 0.56)';
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.65, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (isVoltUnit) {
      for (let i = 0; i < 8; i++) {
        const sx = w * (0.18 + rng() * 0.64);
        const sy = h * (0.76 + rng() * 0.14);
        const len = w * (0.025 + rng() * 0.03);
        const ang = (rng() - 0.5) * 1.4;
        ctx.save();
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.68)' : 'rgba(250, 204, 21, 0.62)';
        ctx.lineWidth = Math.max(1.2, w * 0.004);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ang) * len * 0.5, sy + Math.sin(ang) * len * 0.35 - 4);
        ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len * 0.5);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.save();
      for (let i = 0; i < 10; i++) {
        const px = w * (0.16 + rng() * 0.68);
        const py = h * (0.79 + rng() * 0.12);
        const pr = w * (0.022 + rng() * 0.034);
        const puff = ctx.createRadialGradient(px, py, 1, px, py, pr);
        puff.addColorStop(
          0,
          isToxicUnit ? 'rgba(74, 222, 128, 0.24)' : 'rgba(130, 120, 114, 0.24)'
        );
        puff.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = puff;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    return out;
  }

  // === SPECTRAL / UNDEAD: intact horizontally collapsed dark frame + drifting soul mist ===
  if (material === 'spectral') {
    const floorY = h * 0.875;
    drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.44, h * 0.125, [
      [0, 'rgba(28, 10, 48, 0.88)'],
      [0.52, 'rgba(16, 12, 28, 0.52)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);

    const dimmedBase = extinguishDefeatedEyeGlow(baseCanvas, box, frontDir);
    const wispSrc = document.createElement('canvas');
    wispSrc.width = w;
    wispSrc.height = h;
    const wCtx = wispSrc.getContext('2d');
    if (wCtx) {
      wCtx.filter = 'saturate(0.32) contrast(1.16) brightness(0.56)';
      wCtx.drawImage(dimmedBase, 0, 0);
    }
    const srcImg = wCtx ? wispSrc : dimmedBase;

    ctx.save();
    ctx.globalAlpha = 0.68;
    drawRotatedFittedCorpse(
      ctx,
      srcImg,
      box,
      w,
      h,
      -frontDir * 1.44,
      0.88,
      0.46,
      0.6,
      h * 0.865,
      0
    );
    ctx.restore();

    for (let i = 0; i < 16; i++) {
      const px = w * (0.18 + rng() * 0.64);
      const py = h * (0.58 + rng() * 0.32);
      const pr = w * (0.022 + rng() * 0.042);
      const g = ctx.createRadialGradient(px, py, 1, px, py, pr);
      g.addColorStop(0, i % 3 === 0 ? 'rgba(167, 139, 250, 0.36)' : 'rgba(20, 18, 30, 0.44)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    return out;
  }

  // === FLAME / MAGMA: intact horizontally collapsed charred body onto smoldering ash bed ===
  if (material === 'flame') {
    const floorY = h * 0.875;
    drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.46, h * 0.125, [
      [0, 'rgba(18, 8, 6, 0.90)'],
      [0.48, 'rgba(95, 28, 10, 0.46)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);

    const dimmedBase = extinguishDefeatedEyeGlow(baseCanvas, box, frontDir);
    const charSrc = document.createElement('canvas');
    charSrc.width = w;
    charSrc.height = h;
    const cCtx = charSrc.getContext('2d');
    if (cCtx) {
      cCtx.filter = 'saturate(0.32) contrast(1.22) brightness(0.48)';
      cCtx.drawImage(dimmedBase, 0, 0);
    }
    const srcImg = cCtx ? charSrc : dimmedBase;

    drawRotatedFittedCorpse(
      ctx,
      srcImg,
      box,
      w,
      h,
      -frontDir * 1.46,
      0.89,
      0.47,
      0.61,
      h * 0.87,
      0
    );

    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const ashGrad = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.95);
    ashGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    ashGrad.addColorStop(1, 'rgba(12, 8, 6, 0.58)');
    ctx.fillStyle = ashGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    for (let i = 0; i < 18; i++) {
      const px = w * (0.18 + rng() * 0.64);
      const py = h * (0.74 + rng() * 0.17);
      const pr = w * (0.012 + rng() * 0.022);
      const g = ctx.createRadialGradient(px, py, 0.5, px, py, pr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(251, 146, 60, 0.8)' : 'rgba(28, 22, 20, 0.68)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    return out;
  }

  // === WOOD / PLANT: felled horizontal ancient treant trunk with bark splinters & fallen leaves ===
  if (material === 'wood') {
    const floorY = h * 0.875;
    drawGroundEllipse(ctx, w * 0.5, floorY, w * 0.45, h * 0.125, [
      [0, 'rgba(12, 20, 12, 0.88)'],
      [0.6, 'rgba(22, 32, 18, 0.46)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);

    const dimmedBase = extinguishDefeatedEyeGlow(baseCanvas, box, frontDir);
    const woodSrc = document.createElement('canvas');
    woodSrc.width = w;
    woodSrc.height = h;
    const wCtx = woodSrc.getContext('2d');
    if (wCtx) {
      wCtx.filter = 'saturate(0.5) contrast(1.14) brightness(0.64)';
      wCtx.drawImage(dimmedBase, 0, 0);
    }
    const srcImg = wCtx ? woodSrc : dimmedBase;

    drawRotatedFittedCorpse(
      ctx,
      srcImg,
      box,
      w,
      h,
      -frontDir * 1.49,
      0.9,
      0.47,
      0.62,
      h * 0.87,
      0
    );

    for (let i = 0; i < 6; i++) {
      const dx = w * (0.22 + rng() * 0.56);
      const dy = h * (0.77 + rng() * 0.14);
      const len = w * (0.045 + rng() * 0.035);
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate((rng() - 0.5) * 1.6);
      ctx.fillStyle = 'rgba(54, 38, 24, 0.92)';
      ctx.strokeStyle = 'rgba(14, 18, 12, 0.9)';
      ctx.lineWidth = Math.max(1, w * 0.003);
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(-len * 0.3, -len * 0.22);
      ctx.lineTo(len, 0);
      ctx.lineTo(-len * 0.2, len * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 16; i++) {
      const lx = w * (0.16 + rng() * 0.68);
      const ly = h * (0.76 + rng() * 0.15);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(22, 163, 74, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.017, w * 0.007, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return out;
  }

  // === STONE & CRYSTAL: shattered mineral rubble heap (Clay Sentinel, Basalt Golem, Crystal Tortoise, Glacier Ymir) ===
  const isCrystal = material === 'crystal';
  const srcCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
  const srcData = srcCtx ? srcCtx.getImageData(0, 0, w, h).data : null;

  // 1. Cracked impact crater & settling mineral bed on arena floor
  const craterCx = w * 0.5;
  const craterCy = h * 0.85;
  drawGroundEllipse(ctx, craterCx, craterCy, w * 0.44, h * 0.14, [
    [0, isCrystal ? 'rgba(8, 20, 34, 0.82)' : 'rgba(10, 11, 15, 0.86)'],
    [0.55, isCrystal ? 'rgba(18, 42, 68, 0.48)' : 'rgba(28, 25, 24, 0.56)'],
    [0.86, 'rgba(38, 36, 34, 0.22)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);

  // Radial floor cracks radiating from the crumble impact
  ctx.save();
  ctx.strokeStyle = isCrystal ? 'rgba(56, 189, 248, 0.45)' : 'rgba(12, 14, 18, 0.72)';
  ctx.lineWidth = Math.max(1.2, w * 0.004);
  for (let c = 0; c < 7; c++) {
    const ang = -Math.PI + (c / 6) * Math.PI + (rng() - 0.5) * 0.25;
    const len = w * (0.14 + rng() * 0.18);
    ctx.beginPath();
    ctx.moveTo(craterCx + Math.cos(ang) * w * 0.04, craterCy + Math.sin(ang) * h * 0.03);
    const midX = craterCx + Math.cos(ang + (rng() - 0.5) * 0.3) * len * 0.55;
    const midY = craterCy + Math.sin(ang) * len * 0.14;
    ctx.lineTo(midX, midY);
    ctx.lineTo(craterCx + Math.cos(ang) * len, craterCy + Math.sin(ang) * len * 0.2);
    ctx.stroke();
  }
  ctx.restore();

  const pickOpaqueSample = (): { sx: number; sy: number } => {
    if (srcData) {
      for (let tries = 0; tries < 24; tries++) {
        const rx = Math.round(box.minX + bw * (0.16 + rng() * 0.68));
        const ry = Math.round(box.minY + bh * (0.12 + rng() * 0.74));
        const idx = (Math.min(h - 1, Math.max(0, ry)) * w + Math.min(w - 1, Math.max(0, rx))) * 4;
        if (srcData[idx + 3] > 140) {
          return { sx: rx, sy: ry };
        }
      }
    }
    return {
      sx: Math.round(box.minX + bw * (0.35 + rng() * 0.3)),
      sy: Math.round(box.minY + bh * (0.3 + rng() * 0.4)),
    };
  };

  const stoneSrc = document.createElement('canvas');
  stoneSrc.width = w;
  stoneSrc.height = h;
  const sCtx = stoneSrc.getContext('2d');
  if (sCtx) {
    sCtx.filter = isCrystal
      ? 'saturate(0.75) contrast(1.22) brightness(0.84)'
      : 'saturate(0.36) contrast(1.18) brightness(0.74)';
    sCtx.drawImage(baseCanvas, 0, 0);
  }
  const chunkSource = sCtx ? stoneSrc : baseCanvas;

  interface RubblePiece {
    dx: number;
    dy: number;
    radius: number;
    rot: number;
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    verts: Array<[number, number]>;
    depthOrder: number;
  }

  const pieces: RubblePiece[] = [];
  const totalPieces = 34;
  for (let p = 0; p < totalPieces; p++) {
    const isCore = p < 14;
    const isMid = p >= 14 && p < 26;
    const spreadX = isCore ? 0.19 : isMid ? 0.28 : 0.36;
    const dx = w * 0.5 + (rng() - 0.5) * 2 * w * spreadX;
    const edgeFactor = Math.min(1, Math.abs(dx - w * 0.5) / (w * 0.38));
    const baseY = h * (0.76 + edgeFactor * 0.08 + rng() * 0.11);
    const radius = w * (isCore ? 0.055 + rng() * 0.042 : isMid ? 0.036 + rng() * 0.03 : 0.018 + rng() * 0.02);

    const { sx, sy } = pickOpaqueSample();
    const sw = Math.max(18, Math.round(bw * (isCore ? 0.24 : 0.17)));
    const sh = Math.max(18, Math.round(bh * (isCore ? 0.24 : 0.17)));

    const vertexCount = isCrystal ? 4 : 5 + Math.floor(rng() * 3);
    const verts: Array<[number, number]> = [];
    for (let v = 0; v < vertexCount; v++) {
      const a = (v / vertexCount) * Math.PI * 2 + (rng() - 0.5) * 0.32;
      const rJitter = radius * (0.62 + rng() * 0.48);
      verts.push([Math.cos(a) * rJitter * 1.12, Math.sin(a) * rJitter * 0.78]);
    }

    pieces.push({
      dx,
      dy: baseY,
      radius,
      rot: (rng() - 0.5) * 2.4,
      sx: Math.max(0, Math.min(w - sw, sx - Math.round(sw * 0.5))),
      sy: Math.max(0, Math.min(h - sh, sy - Math.round(sh * 0.5))),
      sw,
      sh,
      verts,
      depthOrder: baseY + (isCore ? -12 : isMid ? 0 : 10),
    });
  }

  pieces.sort((a, b) => a.depthOrder - b.depthOrder);

  for (const piece of pieces) {
    ctx.save();
    ctx.translate(piece.dx, piece.dy);
    ctx.rotate(piece.rot);

    ctx.fillStyle = 'rgba(8, 9, 13, 0.52)';
    ctx.beginPath();
    piece.verts.forEach(([vx, vy], idx) => {
      if (idx === 0) ctx.moveTo(vx + 2, vy + 4);
      else ctx.lineTo(vx + 2, vy + 4);
    });
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    piece.verts.forEach(([vx, vy], idx) => {
      if (idx === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = isCrystal ? 'rgba(56, 130, 175, 0.92)' : 'rgba(58, 56, 62, 0.96)';
    ctx.fillRect(-piece.radius * 1.3, -piece.radius * 1.3, piece.radius * 2.6, piece.radius * 2.6);
    ctx.drawImage(
      chunkSource,
      piece.sx,
      piece.sy,
      piece.sw,
      piece.sh,
      -piece.radius * 1.25,
      -piece.radius * 1.15,
      piece.radius * 2.5,
      piece.radius * 2.3
    );

    const bevel = ctx.createLinearGradient(0, -piece.radius, 0, piece.radius);
    bevel.addColorStop(0, isCrystal ? 'rgba(224, 242, 254, 0.38)' : 'rgba(226, 232, 240, 0.18)');
    bevel.addColorStop(0.55, 'rgba(15, 23, 42, 0.08)');
    bevel.addColorStop(1, 'rgba(4, 6, 10, 0.48)');
    ctx.fillStyle = bevel;
    ctx.fillRect(-piece.radius * 1.3, -piece.radius * 1.3, piece.radius * 2.6, piece.radius * 2.6);
    ctx.restore();

    ctx.strokeStyle = isCrystal ? 'rgba(186, 230, 253, 0.72)' : 'rgba(12, 13, 18, 0.92)';
    ctx.lineWidth = Math.max(1.2, piece.radius * 0.085);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    piece.verts.forEach(([vx, vy], idx) => {
      if (idx === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  ctx.save();
  for (let i = 0; i < 12; i++) {
    const px = w * (0.2 + rng() * 0.6);
    const py = h * (0.77 + rng() * 0.13);
    const pr = w * (0.025 + rng() * 0.04);
    const puff = ctx.createRadialGradient(px, py, 1, px, py, pr);
    puff.addColorStop(0, isCrystal ? 'rgba(186, 230, 253, 0.25)' : 'rgba(148, 163, 184, 0.22)');
    puff.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return out;
}

export type RigIdleKind = 'warrior' | 'heavy' | 'prowl' | 'hover' | 'channel';

export interface CharacterRigProfile {
  archetype:
    | 'dash_cleave'
    | 'heavy_slam'
    | 'royal_cleave'
    | 'shadow_blink'
    | 'wing_breath'
    | 'trident_cast'
    | 'wing_frost'
    | 'juggernaut_charge'
    | 'stinger_whip'
    | 'necromancer_cast'
    | 'boss_dominion'
    | 'imp_hop'
    | 'lightning_pounce'
    | 'shield_bash'
    | 'swamp_cast'
    | 'sonic_flap'
    | 'hound_bite'
    | 'valkyrie_lunge'
    | 'shell_ram'
    | 'tentacle_surge'
    | 'panther_rake'
    | 'cyclops_crush'
    | 'sky_talon_dive'
    | 'treant_root_slam';
  idleKind: RigIdleKind;
  ranged: boolean;
  transitionMs: number;
}

const CHARACTER_RIG_24: Record<string, CharacterRigProfile> = {
  volt_fenrir: { archetype: 'dash_cleave', idleKind: 'warrior', ranged: false, transitionMs: 115 },
  ash_drake: { archetype: 'wing_breath', idleKind: 'hover', ranged: true, transitionMs: 140 },
  basalt_golem: { archetype: 'heavy_slam', idleKind: 'heavy', ranged: false, transitionMs: 160 },
  coral_hydra: { archetype: 'trident_cast', idleKind: 'channel', ranged: true, transitionMs: 135 },
  obsidian_wraith: { archetype: 'shadow_blink', idleKind: 'prowl', ranged: false, transitionMs: 95 },
  solar_lion: { archetype: 'royal_cleave', idleKind: 'warrior', ranged: false, transitionMs: 130 },
  frost_phoenix: { archetype: 'wing_frost', idleKind: 'hover', ranged: true, transitionMs: 135 },
  iron_boar: { archetype: 'juggernaut_charge', idleKind: 'heavy', ranged: false, transitionMs: 145 },
  venom_scorpion: { archetype: 'stinger_whip', idleKind: 'prowl', ranged: false, transitionMs: 110 },
  plague_lich: { archetype: 'necromancer_cast', idleKind: 'channel', ranged: true, transitionMs: 140 },
  boss_chimera: { archetype: 'boss_dominion', idleKind: 'heavy', ranged: false, transitionMs: 145 },
  pyro_imp: { archetype: 'imp_hop', idleKind: 'warrior', ranged: false, transitionMs: 100 },
  volt_lynx: { archetype: 'lightning_pounce', idleKind: 'prowl', ranged: false, transitionMs: 95 },
  clay_sentinel: { archetype: 'shield_bash', idleKind: 'heavy', ranged: false, transitionMs: 145 },
  tide_goblin: { archetype: 'swamp_cast', idleKind: 'channel', ranged: true, transitionMs: 130 },
  shadow_bat: { archetype: 'sonic_flap', idleKind: 'hover', ranged: true, transitionMs: 115 },
  magma_hound: { archetype: 'hound_bite', idleKind: 'prowl', ranged: false, transitionMs: 110 },
  storm_valkyrie: { archetype: 'valkyrie_lunge', idleKind: 'hover', ranged: false, transitionMs: 115 },
  crystal_tortoise: { archetype: 'shell_ram', idleKind: 'heavy', ranged: false, transitionMs: 145 },
  abyss_kraken: { archetype: 'tentacle_surge', idleKind: 'channel', ranged: true, transitionMs: 135 },
  eclipse_panther: { archetype: 'panther_rake', idleKind: 'prowl', ranged: false, transitionMs: 100 },
  crimson_cyclops: { archetype: 'cyclops_crush', idleKind: 'heavy', ranged: false, transitionMs: 155 },
  thunder_griffin: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 115 },
  emerald_treant: { archetype: 'treant_root_slam', idleKind: 'channel', ranged: true, transitionMs: 145 },
  boss_titan_slag: { archetype: 'heavy_slam', idleKind: 'heavy', ranged: false, transitionMs: 165 },
  boss_leviathan: { archetype: 'trident_cast', idleKind: 'channel', ranged: true, transitionMs: 135 },
  boss_magmadon: { archetype: 'wing_breath', idleKind: 'hover', ranged: true, transitionMs: 150 },
  boss_dread_reaper: { archetype: 'necromancer_cast', idleKind: 'channel', ranged: true, transitionMs: 135 },
  boss_glacier_ymir: { archetype: 'cyclops_crush', idleKind: 'heavy', ranged: false, transitionMs: 155 },
  boss_shadow_seraph: { archetype: 'shadow_blink', idleKind: 'hover', ranged: false, transitionMs: 110 },
  boss_solar_wyrm: { archetype: 'royal_cleave', idleKind: 'hover', ranged: false, transitionMs: 130 },
  boss_astral_overlord: { archetype: 'boss_dominion', idleKind: 'hover', ranged: false, transitionMs: 140 },
  volt_serpent: { archetype: 'stinger_whip', idleKind: 'prowl', ranged: true, transitionMs: 105 },
  pyro_valkyr: { archetype: 'royal_cleave', idleKind: 'warrior', ranged: false, transitionMs: 120 },
  boss_celestial_kraken: { archetype: 'tentacle_surge', idleKind: 'hover', ranged: true, transitionMs: 135 },
  boss_eternal_primarch: { archetype: 'boss_dominion', idleKind: 'hover', ranged: false, transitionMs: 140 },
  boss_obsidian_colossus: { archetype: 'heavy_slam', idleKind: 'heavy', ranged: false, transitionMs: 165 },
  boss_eclipse_empress: { archetype: 'shadow_blink', idleKind: 'hover', ranged: true, transitionMs: 120 },
  boss_tempest_archon: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: true, transitionMs: 115 },
  boss_genesis_chimera: { archetype: 'boss_dominion', idleKind: 'hover', ranged: false, transitionMs: 145 },
  boss_chrono_warden: { archetype: 'trident_cast', idleKind: 'channel', ranged: true, transitionMs: 130 },
  boss_vermilion_behemoth: { archetype: 'heavy_slam', idleKind: 'heavy', ranged: false, transitionMs: 160 },
  boss_inferno_hydra: { archetype: 'wing_breath', idleKind: 'hover', ranged: true, transitionMs: 140 },
  boss_void_leviathan: { archetype: 'trident_cast', idleKind: 'hover', ranged: true, transitionMs: 140 },
  boss_star_sovereign: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 110 },
  boss_omega_chimera: { archetype: 'boss_dominion', idleKind: 'hover', ranged: false, transitionMs: 145 },
};

const CHIMERA_RIG_OVERRIDES: Record<string, CharacterRigProfile> = {
  fenrir_plus_drake: { archetype: 'wing_breath', idleKind: 'hover', ranged: false, transitionMs: 120 },
  fenrir_plus_phoenix: { archetype: 'wing_frost', idleKind: 'hover', ranged: false, transitionMs: 120 },
  fenrir_plus_griffin: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 115 },
  golem_plus_drake: { archetype: 'wing_breath', idleKind: 'hover', ranged: false, transitionMs: 145 },
  sentinel_plus_valkyrie: { archetype: 'valkyrie_lunge', idleKind: 'hover', ranged: false, transitionMs: 125 },
  sentinel_plus_bat: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 130 },
  lynx_plus_valkyrie: { archetype: 'valkyrie_lunge', idleKind: 'hover', ranged: false, transitionMs: 105 },
  bat_plus_goblin: { archetype: 'swamp_cast', idleKind: 'hover', ranged: true, transitionMs: 125 },
  bat_plus_kraken: { archetype: 'sonic_flap', idleKind: 'hover', ranged: true, transitionMs: 125 },
  panther_plus_drake: { archetype: 'wing_breath', idleKind: 'hover', ranged: false, transitionMs: 110 },
  cyclops_plus_drake: { archetype: 'wing_breath', idleKind: 'hover', ranged: false, transitionMs: 145 },
  boar_plus_phoenix: { archetype: 'wing_frost', idleKind: 'hover', ranged: false, transitionMs: 135 },
  boar_plus_griffin: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 135 },
  chimera_plus_treant: { archetype: 'treant_root_slam', idleKind: 'heavy', ranged: false, transitionMs: 145 },
  chimera_plus_drake: { archetype: 'wing_breath', idleKind: 'hover', ranged: false, transitionMs: 135 },
  chimera_plus_griffin: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 130 },
  valkyrie_plus_goblin: { archetype: 'trident_cast', idleKind: 'hover', ranged: true, transitionMs: 120 },
  serpent_plus_kraken: { archetype: 'trident_cast', idleKind: 'prowl', ranged: true, transitionMs: 115 },
  valkyr_plus_bat: { archetype: 'sky_talon_dive', idleKind: 'hover', ranged: false, transitionMs: 120 },
  valkyr_plus_chimera: { archetype: 'boss_dominion', idleKind: 'hover', ranged: false, transitionMs: 130 },
};

export function getCharacterRigProfile(
  templateKey?: string,
  chimeraFormId?: string
): CharacterRigProfile | null {
  if (chimeraFormId) {
    const resolved = resolveChimeraById(chimeraFormId);
    if (resolved) {
      if (CHIMERA_RIG_OVERRIDES[resolved.id]) {
        return CHIMERA_RIG_OVERRIDES[resolved.id];
      }
      return (
        CHARACTER_RIG_24[resolved.baseKey] ||
        (templateKey ? CHARACTER_RIG_24[templateKey] : null) ||
        null
      );
    }
  }
  return templateKey ? CHARACTER_RIG_24[templateKey] || null : null;
}

export interface CombatRigLayers {
  bodyUrl: string;
  windupUrl?: string;
  windupScale?: number;
  isDynamicBattleArt?: boolean;
}

interface WindupPoseSpec {
  src: string;
  crop?: SpriteCropRect;
  scaleBoost?: number;
  flipHorizontal?: boolean;
}

const Q_POSE_BORDERED = {
  tl: { x: 0.014, y: 0.014, w: 0.472, h: 0.472 },
  tr: { x: 0.514, y: 0.014, w: 0.472, h: 0.472 },
  bl: { x: 0.014, y: 0.514, w: 0.472, h: 0.472 },
  br: { x: 0.514, y: 0.514, w: 0.472, h: 0.472 },
};

const Q_POSE_OPEN = {
  tl: { x: 0.004, y: 0.004, w: 0.492, h: 0.492 },
  tr: { x: 0.504, y: 0.004, w: 0.492, h: 0.492 },
  bl: { x: 0.004, y: 0.504, w: 0.492, h: 0.492 },
  br: { x: 0.504, y: 0.504, w: 0.492, h: 0.492 },
};

const WINDUP_SHEET_2 = '/src/assets/images/hero_windup_sheet_2_1796997424727.jpg';
const WINDUP_SHEET_3 = '/src/assets/images/hero_windup_sheet_3_1796997425743.jpg';
const WINDUP_SHEET_4 = '/src/assets/images/hero_windup_sheet_4_1796997427789.jpg';
const WINDUP_SHEET_5 = '/src/assets/images/hero_windup_sheet_5_1796997428861.jpg';
const WINDUP_SHEET_6 = '/src/assets/images/hero_windup_sheet_6_1796997427853.jpg';
const WINDUP_PAIR_A = '/src/assets/images/hero_windup_pair_a_1796998524767.jpg';
const WINDUP_PAIR_B = '/src/assets/images/hero_windup_pair_b_1796998524489.jpg';
const WINDUP_PAIR_C = '/src/assets/images/hero_windup_pair_c_1796998525436.jpg';

const CHARACTER_WINDUP_POSES: Record<string, WindupPoseSpec> = {
  volt_fenrir: {
    src: WINDUP_PAIR_A,
    crop: { x: 0.002, y: 0.004, w: 0.488, h: 0.992 },
    scaleBoost: 1.09,
    flipHorizontal: true,
  },
  ash_drake: {
    src: WINDUP_PAIR_A,
    crop: { x: 0.498, y: 0.004, w: 0.5, h: 0.992 },
    scaleBoost: 1.1,
  },
  basalt_golem: {
    src: WINDUP_PAIR_B,
    crop: { x: 0.002, y: 0.004, w: 0.494, h: 0.992 },
    scaleBoost: 1.11,
  },
  coral_hydra: {
    src: '/src/assets/images/coral_hydra_windup_1796998521564.jpg',
    scaleBoost: 1.05,
  },
  obsidian_wraith: {
    src: WINDUP_SHEET_2,
    crop: Q_POSE_BORDERED.tl,
    scaleBoost: 1.04,
  },
  solar_lion: {
    src: '/src/assets/images/solar_lion_windup_1796999516388.jpg',
    scaleBoost: 1.05,
  },
  frost_phoenix: {
    src: WINDUP_PAIR_B,
    crop: { x: 0.504, y: 0.004, w: 0.494, h: 0.992 },
    scaleBoost: 1.07,
    flipHorizontal: true,
  },
  iron_boar: {
    src: WINDUP_PAIR_C,
    crop: { x: 0.002, y: 0.004, w: 0.49, h: 0.992 },
    scaleBoost: 1.05,
  },
  venom_scorpion: {
    src: WINDUP_PAIR_C,
    crop: { x: 0.5, y: 0.004, w: 0.498, h: 0.992 },
    scaleBoost: 1.04,
  },
  plague_lich: {
    src: WINDUP_SHEET_3,
    crop: Q_POSE_BORDERED.tr,
    scaleBoost: 1.04,
  },
  boss_chimera: {
    src: '/src/assets/images/boss_chimera_windup_1797000085250.jpg',
    scaleBoost: 1.06,
  },
  pyro_imp: {
    src: WINDUP_SHEET_3,
    crop: Q_POSE_BORDERED.bl,
    scaleBoost: 1.04,
  },
  volt_lynx: {
    src: '/src/assets/images/volt_lynx_windup_clean_1797113303982.jpg',
    scaleBoost: 1.09,
  },
  clay_sentinel: {
    src: '/src/assets/images/clay_sentinel_windup_1796997010381.jpg',
    scaleBoost: 1.09,
  },
  tide_goblin: {
    src: WINDUP_SHEET_4,
    crop: Q_POSE_BORDERED.tl,
    scaleBoost: 1.07,
    flipHorizontal: true,
  },
  shadow_bat: {
    src: '/src/assets/images/shadow_bat_windup_1797000746292.jpg',
    scaleBoost: 1.1,
  },
  magma_hound: {
    src: '/src/assets/images/magma_hound_windup_1797000748324.jpg',
    scaleBoost: 1.09,
  },
  eclipse_panther: {
    src: WINDUP_SHEET_4,
    crop: Q_POSE_BORDERED.br,
    scaleBoost: 1.05,
  },
  crystal_tortoise: {
    src: '/src/assets/images/crystal_tortoise_windup_1797000765588.jpg',
    scaleBoost: 1.07,
  },
  storm_valkyrie: {
    src: WINDUP_SHEET_5,
    crop: Q_POSE_OPEN.tr,
    scaleBoost: 1.08,
  },
  abyss_kraken: {
    src: WINDUP_SHEET_5,
    crop: Q_POSE_OPEN.bl,
    scaleBoost: 1.04,
  },
  crimson_cyclops: {
    src: WINDUP_SHEET_5,
    crop: Q_POSE_OPEN.br,
    scaleBoost: 1.08,
  },
  emerald_treant: {
    src: WINDUP_SHEET_6,
    crop: Q_POSE_OPEN.tl,
    scaleBoost: 1.08,
  },
  thunder_griffin: {
    src: WINDUP_SHEET_6,
    crop: Q_POSE_OPEN.tr,
    scaleBoost: 1.06,
  },
  volt_serpent: {
    src: '/src/assets/images/volt_serpent_windup_1796998522594.jpg',
    scaleBoost: 1.06,
  },
  pyro_valkyr: {
    src: WINDUP_SHEET_6,
    crop: Q_POSE_OPEN.br,
    scaleBoost: 1.08,
  },
};

const rigLayerCache = new Map<string, CombatRigLayers>();
const rigLayerPromiseCache = new Map<string, Promise<CombatRigLayers | null>>();

export async function renderCompositedSprite(
  baseSource: SpriteSource,
  templateKey?: string,
  traits?: MutationTraits,
  damageStage: DamageStage = 0
): Promise<string | null> {
  let source: SpriteSource = baseSource.cutoutKey
    ? baseSource
    : { ...baseSource, cutoutKey: templateKey };
  const resolvedChimera = resolveChimeraById(traits?.chimeraFormId);
  if (resolvedChimera) {
    source = {
      src: resolvedChimera.fullBodyUrl,
      crop: resolvedChimera.spriteCrop,
      cutoutKey: resolvedChimera.id,
    };
  }

  const naturalFacing = getSpriteNaturalFacing(templateKey, resolvedChimera?.id);
  const deathMat = getDeathMaterialKind(templateKey, traits);
  const key = `${makeBaseSourceKey(source)}|dmg:${damageStage}|dm:${damageStage === 4 ? `${deathMat}:${resolvedChimera?.id || templateKey || ''}` : '0'}|f:${naturalFacing}|v13`;
  if (cutoutCache.has(key)) {
    return cutoutCache.get(key)!;
  }
  if (cutoutPromiseCache.has(key)) {
    return cutoutPromiseCache.get(key)!;
  }

  const promise = (async () => {
    try {
      const trimmed = await getTrimmedBaseCanvas(source);
      if (!trimmed) return null;

      let finalCanvas = trimmed;
      const seedKey = `${templateKey || 'unit'}:${resolvedChimera?.id || ''}`;
      if (damageStage === 4) {
        finalCanvas = buildFallenCorpseArt(
          trimmed,
          seedKey,
          naturalFacing,
          deathMat,
          templateKey,
          resolvedChimera?.id
        );
      } else if (damageStage === 1 || damageStage === 2 || damageStage === 3) {
        finalCanvas = applyWoundStageArt(trimmed, damageStage, seedKey, naturalFacing);
      }

      const outUrl = finalCanvas.toDataURL('image/png');
      cutoutCache.set(key, outUrl);
      return outUrl;
    } catch {
      return null;
    } finally {
      cutoutPromiseCache.delete(key);
    }
  })();

  cutoutPromiseCache.set(key, promise);
  return promise;
}

function inferCombatAccentRgba(
  templateKey?: string,
  chimeraId?: string,
  traits?: MutationTraits
): { primary: string; bright: string; glow: string; trail: string } {
  const focusHint = `${chimeraId || ''}|${templateKey || ''}`;
  const fullHint = `${focusHint}|${(traits?.infusedGeneKeys || []).join(',')}`;

  if (/wraith|obsidian|shadow|eclipse|dread|omega|lich|void/i.test(focusHint)) {
    return {
      primary: 'rgba(168, 85, 247, 0.86)',
      bright: 'rgba(245, 208, 254, 0.96)',
      glow: 'rgba(147, 51, 234, 0.48)',
      trail: 'rgba(192, 132, 252, 0.65)',
    };
  }
  if (/inferno|vermilion|magma|magmadon|pyro|flame|blaze|drake|imp|hound|solar/i.test(focusHint)) {
    return {
      primary: 'rgba(249, 115, 22, 0.88)',
      bright: 'rgba(254, 240, 138, 0.96)',
      glow: 'rgba(234, 88, 12, 0.48)',
      trail: 'rgba(251, 146, 60, 0.65)',
    };
  }
  if (/volt|lightning|thunder|tempest|star|chrono|valkyr|serpent|lynx|fenrir|griffin/i.test(focusHint)) {
    return {
      primary: 'rgba(250, 204, 21, 0.86)',
      bright: 'rgba(186, 230, 253, 0.96)',
      glow: 'rgba(56, 189, 248, 0.45)',
      trail: 'rgba(253, 224, 71, 0.62)',
    };
  }
  if (/phoenix|frost|glacier|coral|kraken|leviathan|hydra|abyss|goblin|wave/i.test(fullHint)) {
    return {
      primary: 'rgba(56, 189, 248, 0.86)',
      bright: 'rgba(224, 242, 254, 0.96)',
      glow: 'rgba(14, 165, 233, 0.46)',
      trail: 'rgba(34, 211, 238, 0.62)',
    };
  }
  if (/golem|boar|sentinel|tortoise|treant|cyclops|titan|colossus|behemoth/i.test(fullHint)) {
    return {
      primary: 'rgba(52, 211, 153, 0.84)',
      bright: 'rgba(236, 253, 245, 0.95)',
      glow: 'rgba(16, 185, 129, 0.44)',
      trail: 'rgba(52, 211, 153, 0.6)',
    };
  }
  return {
    primary: 'rgba(192, 132, 252, 0.84)',
    bright: 'rgba(250, 232, 255, 0.96)',
    glow: 'rgba(168, 85, 247, 0.44)',
    trail: 'rgba(192, 132, 252, 0.6)',
  };
}

/**
 * Generates crisp, unmistakable attack-ready battle art for chimeras and bosses
 * (motion afterimage, archetype-specific stance, elemental power sigil, and clean front battle arc).
 */
function buildDynamicBattlePoseCanvas(
  baseCanvas: HTMLCanvasElement,
  naturalFacing: FacingDirection,
  seedKey: string,
  templateKey?: string,
  chimeraId?: string,
  traits?: MutationTraits
): HTMLCanvasElement {
  const bw = baseCanvas.width;
  const bh = baseCanvas.height;
  const padX = Math.max(48, Math.round(bw * 0.16));
  const padTop = Math.max(36, Math.round(bh * 0.1));
  const padBottom = Math.max(12, Math.round(bh * 0.04));
  const cw = bw + padX * 2;
  const ch = bh + padTop + padBottom;

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const ctx = out.getContext('2d');
  if (!ctx) return baseCanvas;

  const dir = naturalFacing === 'right' ? 1 : -1;
  const rng = createRng(`dyn-pose-v3:${seedKey}`);
  const palette = inferCombatAccentRgba(templateKey, chimeraId, traits);
  const rig = getCharacterRigProfile(templateKey, chimeraId);
  const isHoverOrWing =
    rig?.idleKind === 'hover' ||
    rig?.archetype === 'valkyrie_lunge' ||
    rig?.archetype === 'sky_talon_dive';
  const isCaster = Boolean(rig?.ranged) && !isHoverOrWing;

  const footY = padTop + bh;
  const centerX = cw * 0.5;
  const chestY = padTop + bh * 0.45;
  const stanceLiftY = isHoverOrWing ? -bh * 0.045 : isCaster ? -bh * 0.022 : 0;

  // 1. Dual-layered elemental power aura + kinetic surge streaks strictly BEHIND the unit
  ctx.save();
  const auraCx = centerX - dir * bw * 0.02;
  const auraGrad = ctx.createRadialGradient(
    auraCx,
    chestY + stanceLiftY,
    bw * 0.05,
    auraCx,
    chestY + stanceLiftY,
    bw * 0.56
  );
  auraGrad.addColorStop(0, palette.glow);
  auraGrad.addColorStop(0.5, palette.primary.replace(/[\d.]+\)$/, '0.24)'));
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(auraCx, chestY + stanceLiftY, bw * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Subtle arcane sigil ring behind casters & winged sovereigns
  if (isCaster || isHoverOrWing) {
    ctx.strokeStyle = palette.primary.replace(/[\d.]+\)$/, '0.45)');
    ctx.lineWidth = Math.max(2, bw * 0.005);
    ctx.beginPath();
    ctx.arc(auraCx, chestY + stanceLiftY, bw * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = palette.bright.replace(/[\d.]+\)$/, '0.4)');
    ctx.lineWidth = Math.max(1.5, bw * 0.003);
    ctx.setLineDash([bw * 0.045, bw * 0.03]);
    ctx.beginPath();
    ctx.arc(auraCx, chestY + stanceLiftY, bw * 0.41, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Trailing diagonal kinetic streaks behind unit (-dir)
  for (let i = 0; i < 6; i++) {
    const sy = padTop + bh * (0.2 + i * 0.11 + (rng() - 0.5) * 0.04);
    const sx = centerX - dir * bw * (0.12 + rng() * 0.14);
    const len = bw * (0.22 + rng() * 0.18);
    const streakGrad = ctx.createLinearGradient(sx, sy, sx - dir * len, sy - bh * 0.04);
    streakGrad.addColorStop(0, palette.bright.replace(/[\d.]+\)$/, '0.68)'));
    streakGrad.addColorStop(0.45, palette.primary.replace(/[\d.]+\)$/, '0.42)'));
    streakGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = streakGrad;
    ctx.lineWidth = Math.max(2, bw * (0.005 + rng() * 0.006));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - dir * len, sy - bh * 0.04);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Crisp elemental motion-afterimage silhouette trailing behind (-dir)
  const ghostCanvas = document.createElement('canvas');
  ghostCanvas.width = bw;
  ghostCanvas.height = bh;
  const gCtx = ghostCanvas.getContext('2d');
  if (gCtx) {
    gCtx.drawImage(baseCanvas, 0, 0);
    gCtx.globalCompositeOperation = 'source-in';
    gCtx.fillStyle = palette.trail;
    gCtx.fillRect(0, 0, bw, bh);

    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(centerX - dir * bw * 0.075, footY + (isHoverOrWing ? bh * 0.015 : 0));
    ctx.rotate(-dir * 0.045);
    ctx.scale(1.02, 0.99);
    ctx.drawImage(ghostCanvas, -bw * 0.5, -bh);
    ctx.restore();
  }

  // 3. Main sprite in coiled combat stance with clean elemental rim-highlight
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.shadowColor = palette.bright;
  ctx.shadowBlur = Math.max(8, bw * 0.016);
  ctx.shadowOffsetX = dir * 4;
  ctx.shadowOffsetY = -2;
  ctx.translate(centerX + dir * bw * 0.03, footY + stanceLiftY);
  if (isHoverOrWing) {
    ctx.rotate(dir * 0.045);
    ctx.scale(1.06, 1.04);
  } else if (isCaster) {
    ctx.rotate(-dir * 0.035);
    ctx.scale(1.055, 1.03);
  } else {
    // Grounded martial crouch-coil so melee/boss stance visibly compresses & widens before strike
    ctx.rotate(-dir * 0.032);
    ctx.scale(1.06, 0.965);
  }
  ctx.drawImage(baseCanvas, -bw * 0.5, -bh);
  ctx.restore();

  // 4. Crisp front-perimeter battle slash / spell-charge arc (strictly around outer +dir edge)
  ctx.save();
  if (rig?.ranged) {
    const orbX = centerX + dir * bw * 0.41;
    const orbY = padTop + bh * 0.37 + stanceLiftY;
    const orbR = bw * 0.14;
    const orbGrad = ctx.createRadialGradient(orbX, orbY, orbR * 0.08, orbX, orbY, orbR);
    orbGrad.addColorStop(0, palette.bright);
    orbGrad.addColorStop(0.45, palette.primary);
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();

    // Forward focus rays
    ctx.strokeStyle = palette.bright;
    ctx.lineWidth = Math.max(2, bw * 0.005);
    ctx.lineCap = 'round';
    for (let r = -2; r <= 2; r++) {
      const ang = (dir === 1 ? 0 : Math.PI) + r * 0.28;
      ctx.beginPath();
      ctx.moveTo(orbX + Math.cos(ang) * orbR * 0.25, orbY + Math.sin(ang) * orbR * 0.25);
      ctx.lineTo(orbX + Math.cos(ang) * orbR * 0.95, orbY + Math.sin(ang) * orbR * 0.95);
      ctx.stroke();
    }
  } else {
    // Sharp tapered crescent battle-slash arc hugging front weapon reach
    const arcCx = centerX + dir * bw * 0.14;
    const arcCy = padTop + bh * 0.47 + stanceLiftY;
    const outerR = bw * 0.41;
    const innerR = bw * 0.35;
    const startAng = dir === 1 ? -1.05 : Math.PI - 0.85;
    const endAng = dir === 1 ? 0.85 : Math.PI + 1.05;

    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = Math.max(10, bw * 0.02);
    ctx.fillStyle = palette.primary;
    ctx.beginPath();
    ctx.arc(arcCx, arcCy, outerR, startAng, endAng, false);
    ctx.arc(
      arcCx - dir * bw * 0.035,
      arcCy,
      innerR,
      endAng,
      startAng,
      true
    );
    ctx.closePath();
    ctx.fill();

    // Bright razor inner edge
    ctx.fillStyle = palette.bright;
    ctx.beginPath();
    ctx.arc(arcCx, arcCy, outerR * 0.99, startAng + 0.12, endAng - 0.12, false);
    ctx.arc(
      arcCx - dir * bw * 0.015,
      arcCy,
      outerR * 0.93,
      endAng - 0.12,
      startAng + 0.12,
      true
    );
    ctx.closePath();
    ctx.fill();
  }

  // Crisp outer elemental sparks along the front action edge
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const py = padTop + bh * (0.2 + t * 0.56) + (rng() - 0.5) * bh * 0.05 + stanceLiftY;
    const px = centerX + dir * bw * (0.4 + rng() * 0.11);
    const pr = Math.max(2.5, bw * (0.007 + rng() * 0.009));
    const g = ctx.createRadialGradient(px, py, 0.5, px, py, pr * 2.4);
    g.addColorStop(0, palette.bright);
    g.addColorStop(0.5, palette.primary);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return out;
}

export async function renderCombatSpriteLayers(
  baseSource: SpriteSource,
  templateKey?: string,
  traits?: MutationTraits,
  damageStage: DamageStage = 0
): Promise<CombatRigLayers | null> {
  let source: SpriteSource = baseSource.cutoutKey
    ? baseSource
    : { ...baseSource, cutoutKey: templateKey };
  const resolvedChimera = resolveChimeraById(traits?.chimeraFormId);
  if (resolvedChimera) {
    source = {
      src: resolvedChimera.fullBodyUrl,
      crop: resolvedChimera.spriteCrop,
      cutoutKey: resolvedChimera.id,
    };
  }

  const naturalFacing = getSpriteNaturalFacing(templateKey, resolvedChimera?.id);
  const windupPose =
    !resolvedChimera && templateKey && damageStage !== 4
      ? CHARACTER_WINDUP_POSES[templateKey]
      : undefined;
  const deathMat = getDeathMaterialKind(templateKey, traits);
  const rigKind = windupPose ? 'pose' : damageStage !== 4 ? 'dyn' : 'base';
  const key = `intact:${makeBaseSourceKey(source)}|dmg:${damageStage}|dm:${damageStage === 4 ? `${deathMat}:${resolvedChimera?.id || templateKey || ''}` : '0'}|f:${naturalFacing}|rig:${rigKind}|v14`;

  if (rigLayerCache.has(key)) {
    return rigLayerCache.get(key)!;
  }
  if (rigLayerPromiseCache.has(key)) {
    return rigLayerPromiseCache.get(key)!;
  }

  const promise = (async () => {
    try {
      const [bodyUrl, windupRendered, trimmedBase] = await Promise.all([
        renderCompositedSprite(source, templateKey, traits, damageStage),
        windupPose
          ? renderCompositedSprite(
              {
                src: windupPose.src,
                crop: windupPose.crop,
                cutoutKey: `${templateKey}_windup`,
                flipHorizontal: windupPose.flipHorizontal,
              },
              templateKey,
              traits,
              damageStage
            )
          : Promise.resolve(null),
        !windupPose && damageStage !== 4
          ? getTrimmedBaseCanvas(source)
          : Promise.resolve(null),
      ]);
      if (!bodyUrl) return null;

      let resolvedWindupUrl = windupRendered || undefined;
      let resolvedWindupScale = windupPose?.scaleBoost;
      let isDynamicBattleArt = false;

      if (!resolvedWindupUrl && damageStage !== 4) {
        const baseForPose = trimmedBase || (await getTrimmedBaseCanvas(source));
        if (baseForPose) {
          const seedKey = `${templateKey || 'unit'}:${resolvedChimera?.id || ''}`;
          const stagedCanvas =
            damageStage === 1 || damageStage === 2 || damageStage === 3
              ? applyWoundStageArt(baseForPose, damageStage, seedKey, naturalFacing)
              : baseForPose;
          const dynamicPoseCanvas = buildDynamicBattlePoseCanvas(
            stagedCanvas,
            naturalFacing,
            seedKey,
            templateKey,
            resolvedChimera?.id,
            traits
          );
          resolvedWindupUrl = dynamicPoseCanvas.toDataURL('image/png');
          resolvedWindupScale = 1.08;
          isDynamicBattleArt = true;
        }
      }

      const res: CombatRigLayers = {
        bodyUrl,
        windupUrl: resolvedWindupUrl,
        windupScale: resolvedWindupScale,
        isDynamicBattleArt,
      };
      rigLayerCache.set(key, res);
      return res;
    } catch {
      return null;
    } finally {
      rigLayerPromiseCache.delete(key);
    }
  })();

  rigLayerPromiseCache.set(key, promise);
  return promise;
}

/**
 * Quietly pre-renders rigged combat stages 0..4 when combat starts
 * so articulated animations & wound transitions happen with 0ms frame pop.
 */
export function prewarmCombatSpriteStages(
  entries: Array<{
    source: SpriteSource;
    templateKey?: string;
    traits?: MutationTraits;
  }>
): void {
  const queue: Array<() => Promise<unknown>> = [];
  for (const item of entries) {
    for (const stage of [0, 1, 2, 3, 4] as const) {
      queue.push(() =>
        renderCombatSpriteLayers(item.source, item.templateKey, item.traits, stage)
      );
    }
  }
  let idx = 0;
  const pump = () => {
    if (idx >= queue.length) return;
    const task = queue[idx++];
    task().finally(() => {
      if (typeof window !== 'undefined') {
        window.setTimeout(pump, 14);
      }
    });
  };
  if (typeof window !== 'undefined') {
    window.setTimeout(pump, 20);
  }
}
