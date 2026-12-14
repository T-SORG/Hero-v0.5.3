import { useEffect, useId, useState } from 'react';
import { CHARACTER_MAP } from '../data/characters24';
import { resolveChimeraById } from '../data/chimeraCatalog';
import {
  FUSED_SKILLS_BY_ID,
  FusionBlendMode,
  FusionEmblemMotif,
  FusionEmblemSpec,
  FusionSeamStyle,
} from '../data/fusedSkillsCatalog';
import { ElementType, RarityType, Skill } from '../types/game';
import sheetCommonUrl from '../assets/images/skill_sheet_common_1796980430309.jpg';
import sheetRareAUrl from '../assets/images/skill_sheet_rare_a_1796980430331.jpg';
import sheetRareEpicBUrl from '../assets/images/skill_sheet_rare_epic_b_1796980430622.jpg';
import sheetEpicLegCUrl from '../assets/images/skill_sheet_epic_leg_c_1796980433212.jpg';
import sheetLegMythicDUrl from '../assets/images/skill_sheet_leg_mythic_d_1796980436156.jpg';
import sheetInnateUrl from '../assets/images/skill_sheet_innate_motifs_1796980435189.jpg';
import sheetHeroesAUrl from '../assets/images/skill_sheet_heroes_a_1796997285824.jpg';
import sheetHeroesBUrl from '../assets/images/skill_sheet_heroes_b_1796997285419.jpg';
import sheetHeroesCUrl from '../assets/images/skill_sheet_heroes_c_1796997286140.jpg';
import sheetHeroesDUrl from '../assets/images/skill_sheet_heroes_d_1796997287332.jpg';
import sheetBossesAUrl from '../assets/images/skill_sheet_bosses_a_1796997287557.jpg';
import sheetBossesBUrl from '../assets/images/skill_sheet_bosses_b_1796997287626.jpg';
import sheetBossesCUrl from '../assets/images/skill_sheet_bosses_c_1797107007343.jpg';
import sheetBossesDUrl from '../assets/images/skill_sheet_bosses_d_1797115978505.jpg';
import sheetShopExtraAUrl from '../assets/images/skill_shop_extra_a_1797117226846.jpg';
import sheetShopExtraBUrl from '../assets/images/skill_shop_extra_b_1797117227352.jpg';

interface SkillEmblemProps {
  skillId?: string;
  element: ElementType;
  kind?: Skill['kind'];
  rarity?: RarityType;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

type SheetKey =
  | 'common'
  | 'rare_a'
  | 'rare_epic_b'
  | 'epic_leg_c'
  | 'leg_mythic_d'
  | 'innate'
  | 'heroes_a'
  | 'heroes_b'
  | 'heroes_c'
  | 'heroes_d'
  | 'bosses_a'
  | 'bosses_b'
  | 'bosses_c'
  | 'bosses_d'
  | 'shop_extra_a'
  | 'shop_extra_b';

interface SheetMeta {
  url: string;
  cols: readonly (readonly [number, number])[];
  rows: readonly (readonly [number, number])[];
  insetFrac: number;
}

const SKILL_SHEETS: Record<SheetKey, SheetMeta> = {
  common: {
    url: sheetCommonUrl,
    cols: [
      [0.015, 0.3244],
      [0.3457, 0.6535],
      [0.6748, 0.9834],
    ],
    rows: [
      [0.0248, 0.4858],
      [0.5118, 0.9717],
    ],
    insetFrac: 0.022,
  },
  rare_a: {
    url: sheetRareAUrl,
    cols: [
      [0.0071, 0.3259],
      [0.3402, 0.659],
      [0.6733, 0.9921],
    ],
    rows: [
      [0.0153, 0.4764],
      [0.5106, 0.9752],
    ],
    insetFrac: 0.032,
  },
  rare_epic_b: {
    url: sheetRareEpicBUrl,
    cols: [
      [0.0237, 0.3204],
      [0.3513, 0.6479],
      [0.6788, 0.9755],
    ],
    rows: [
      [0.0389, 0.4764],
      [0.5224, 0.9646],
    ],
    insetFrac: 0.022,
  },
  epic_leg_c: {
    url: sheetEpicLegCUrl,
    cols: [
      [0.0388, 0.3141],
      [0.3584, 0.6408],
      [0.6859, 0.9597],
    ],
    rows: [
      [0.0613, 0.4693],
      [0.5307, 0.9458],
    ],
    insetFrac: 0.026,
  },
  leg_mythic_d: {
    url: sheetLegMythicDUrl,
    cols: [
      [0.0, 0.3259],
      [0.337, 0.6622],
      [0.6733, 0.9992],
    ],
    rows: [
      [0.0, 0.4906],
      [0.5083, 0.9941],
    ],
    insetFrac: 0.02,
  },
  innate: {
    url: sheetInnateUrl,
    cols: [
      [0.0142, 0.3141],
      [0.3497, 0.6495],
      [0.6843, 0.985],
    ],
    rows: [
      [0.0248, 0.4729],
      [0.5259, 0.9741],
    ],
    insetFrac: 0.032,
  },
  heroes_a: {
    url: sheetHeroesAUrl,
    cols: [
      [0.0661, 0.3001],
      [0.383, 0.617],
      [0.6999, 0.9339],
    ],
    rows: [
      [0.0482, 0.4622],
      [0.5378, 0.9544],
    ],
    insetFrac: 0.016,
  },
  heroes_b: {
    url: sheetHeroesBUrl,
    cols: [
      [0.0516, 0.2798],
      [0.3961, 0.6141],
      [0.7333, 0.9477],
    ],
    rows: [
      [0.0482, 0.4531],
      [0.5521, 0.9492],
    ],
    insetFrac: 0.016,
  },
  heroes_c: {
    url: sheetHeroesCUrl,
    cols: [
      [0.0625, 0.2987],
      [0.3815, 0.6185],
      [0.7013, 0.9375],
    ],
    rows: [
      [0.0508, 0.4688],
      [0.5313, 0.9479],
    ],
    insetFrac: 0.016,
  },
  heroes_d: {
    url: sheetHeroesDUrl,
    cols: [
      [0.0596, 0.2892],
      [0.3946, 0.6141],
      [0.71, 0.9397],
    ],
    rows: [
      [0.0482, 0.4583],
      [0.5404, 0.9518],
    ],
    insetFrac: 0.016,
  },
  bosses_a: {
    url: sheetBossesAUrl,
    cols: [
      [0.0501, 0.2871],
      [0.3815, 0.6185],
      [0.7129, 0.9499],
    ],
    rows: [
      [0.0456, 0.4622],
      [0.5299, 0.9544],
    ],
    insetFrac: 0.016,
  },
  bosses_b: {
    url: sheetBossesBUrl,
    cols: [
      [0.0516, 0.3038],
      [0.3735, 0.6265],
      [0.6962, 0.9484],
    ],
    rows: [
      [0.0273, 0.4792],
      [0.5313, 0.9727],
    ],
    insetFrac: 0.016,
  },
  bosses_c: {
    url: sheetBossesCUrl,
    cols: [
      [0.028, 0.486],
      [0.514, 0.972],
    ],
    rows: [
      [0.028, 0.486],
      [0.514, 0.972],
    ],
    insetFrac: 0.016,
  },
  bosses_d: {
    url: sheetBossesDUrl,
    cols: [
      [0.056, 0.306],
      [0.375, 0.6243],
      [0.694, 0.9433],
    ],
    rows: [
      [0.0326, 0.4792],
      [0.5182, 0.9661],
    ],
    insetFrac: 0.014,
  },
  shop_extra_a: {
    url: sheetShopExtraAUrl,
    cols: [
      [0.0363, 0.2536],
      [0.3866, 0.6039],
      [0.7456, 0.9629],
    ],
    rows: [
      [0.0664, 0.4609],
      [0.5365, 0.9271],
    ],
    insetFrac: 0.045,
  },
  shop_extra_b: {
    url: sheetShopExtraBUrl,
    cols: [
      [0.0498, 0.4736],
      [0.5254, 0.9482],
    ],
    rows: [
      [0.0508, 0.4736],
      [0.5254, 0.9512],
    ],
    insetFrac: 0.04,
  },
};

interface TileRef {
  sheet: SheetKey;
  col: 0 | 1 | 2;
  row: 0 | 1;
}

const SHOP_SKILL_TILES: Record<string, TileRef> = {
  // === COMMON (8) ===
  shop_sk_ember_spark: { sheet: 'common', col: 0, row: 0 },
  shop_sk_iron_guard: { sheet: 'common', col: 1, row: 0 },
  shop_sk_arc_jolt: { sheet: 'common', col: 2, row: 0 },
  shop_sk_dew_mending: { sheet: 'common', col: 0, row: 1 },
  shop_sk_dusk_hex: { sheet: 'common', col: 1, row: 1 },
  shop_sk_war_drum: { sheet: 'common', col: 2, row: 1 },
  shop_sk_frost_shard: { sheet: 'shop_extra_a', col: 0, row: 0 },
  shop_sk_thorn_shell: { sheet: 'shop_extra_a', col: 1, row: 0 },

  // === RARE (9) ===
  shop_sk_cinder_sweep: { sheet: 'rare_a', col: 0, row: 0 },
  shop_sk_glacier_ward: { sheet: 'rare_a', col: 1, row: 0 },
  shop_sk_viper_strike: { sheet: 'rare_a', col: 2, row: 0 },
  shop_sk_storm_surge: { sheet: 'rare_a', col: 0, row: 1 },
  shop_sk_stone_bastion: { sheet: 'rare_a', col: 1, row: 1 },
  shop_sk_oasis_bloom: { sheet: 'rare_a', col: 2, row: 1 },
  shop_sk_blood_frenzy: { sheet: 'rare_epic_b', col: 0, row: 0 },
  shop_sk_static_totem: { sheet: 'shop_extra_a', col: 2, row: 0 },
  shop_sk_shadow_mirage: { sheet: 'shop_extra_a', col: 0, row: 1 },

  // === EPIC (9) ===
  shop_sk_magma_eruption: { sheet: 'rare_epic_b', col: 1, row: 0 },
  shop_sk_thunder_lance: { sheet: 'rare_epic_b', col: 2, row: 0 },
  shop_sk_tidal_sanctuary: { sheet: 'rare_epic_b', col: 0, row: 1 },
  shop_sk_eclipse_veil: { sheet: 'rare_epic_b', col: 1, row: 1 },
  shop_sk_diamond_phalanx: { sheet: 'rare_epic_b', col: 2, row: 1 },
  shop_sk_phoenix_valor: { sheet: 'epic_leg_c', col: 0, row: 0 },
  shop_sk_frost_cataclysm: { sheet: 'epic_leg_c', col: 1, row: 0 },
  shop_sk_frostfire_cyclone: { sheet: 'shop_extra_a', col: 1, row: 1 },
  shop_sk_aurora_blessing: { sheet: 'shop_extra_a', col: 2, row: 1 },

  // === LEGENDARY (8) ===
  shop_sk_solar_flare_nova: { sheet: 'epic_leg_c', col: 2, row: 0 },
  shop_sk_skybreaker_arc: { sheet: 'epic_leg_c', col: 0, row: 1 },
  shop_sk_abyssal_devour: { sheet: 'epic_leg_c', col: 1, row: 1 },
  shop_sk_emerald_genesis: { sheet: 'epic_leg_c', col: 2, row: 1 },
  shop_sk_leviathan_maelstrom: { sheet: 'leg_mythic_d', col: 0, row: 0 },
  shop_sk_titan_earthshatter: { sheet: 'leg_mythic_d', col: 1, row: 0 },
  shop_sk_void_singularity: { sheet: 'shop_extra_b', col: 0, row: 0 },
  shop_sk_valkyrie_aegis_horn: { sheet: 'shop_extra_b', col: 1, row: 0 },

  // === MYTHIC (6) ===
  shop_sk_astral_judgment: { sheet: 'leg_mythic_d', col: 2, row: 0 },
  shop_sk_eternal_phoenix_rebirth: { sheet: 'leg_mythic_d', col: 0, row: 1 },
  shop_sk_hyperion_storm_crown: { sheet: 'leg_mythic_d', col: 1, row: 1 },
  shop_sk_primordial_aegis: { sheet: 'leg_mythic_d', col: 2, row: 1 },
  shop_sk_abyssal_celestial_surge: { sheet: 'shop_extra_b', col: 0, row: 1 },
  shop_sk_crimson_executioner: { sheet: 'shop_extra_b', col: 1, row: 1 },
};

// Strictly 1-to-1 unique bespoke artwork for every single hero (26) & realm boss (10)
const INNATE_SKILL_TILES: Record<string, TileRef> = {
  // Heroes A (6)
  sk_volt_fenrir: { sheet: 'heroes_a', col: 0, row: 0 },
  sk_ash_drake: { sheet: 'heroes_a', col: 1, row: 0 },
  sk_basalt_golem: { sheet: 'heroes_a', col: 2, row: 0 },
  sk_coral_hydra: { sheet: 'heroes_a', col: 0, row: 1 },
  sk_obsidian_wraith: { sheet: 'heroes_a', col: 1, row: 1 },
  sk_solar_lion: { sheet: 'heroes_a', col: 2, row: 1 },

  // Heroes B (6)
  sk_frost_phoenix: { sheet: 'heroes_b', col: 0, row: 0 },
  sk_iron_boar: { sheet: 'heroes_b', col: 1, row: 0 },
  sk_venom_scorpion: { sheet: 'heroes_b', col: 2, row: 0 },
  sk_plague_lich: { sheet: 'heroes_b', col: 0, row: 1 },
  sk_pyro_imp: { sheet: 'heroes_b', col: 1, row: 1 },
  sk_volt_lynx: { sheet: 'heroes_b', col: 2, row: 1 },

  // Heroes C (6)
  sk_clay_sentinel: { sheet: 'heroes_c', col: 0, row: 0 },
  sk_tide_goblin: { sheet: 'heroes_c', col: 1, row: 0 },
  sk_shadow_bat: { sheet: 'heroes_c', col: 2, row: 0 },
  sk_magma_hound: { sheet: 'heroes_c', col: 0, row: 1 },
  sk_storm_valkyrie: { sheet: 'heroes_c', col: 1, row: 1 },
  sk_crystal_tortoise: { sheet: 'heroes_c', col: 2, row: 1 },

  // Heroes D (6)
  sk_abyss_kraken: { sheet: 'heroes_d', col: 0, row: 0 },
  sk_eclipse_panther: { sheet: 'heroes_d', col: 1, row: 0 },
  sk_crimson_cyclops: { sheet: 'heroes_d', col: 2, row: 0 },
  sk_thunder_griffin: { sheet: 'heroes_d', col: 0, row: 1 },
  sk_emerald_treant: { sheet: 'heroes_d', col: 1, row: 1 },
  sk_volt_serpent: { sheet: 'heroes_d', col: 2, row: 1 },

  // Bosses A (6 — includes Pyro Valkyr + 5 bosses)
  sk_pyro_valkyr: { sheet: 'bosses_a', col: 0, row: 0 },
  sk_boss_chimera: { sheet: 'bosses_a', col: 1, row: 0 },
  sk_boss_titan_slag: { sheet: 'bosses_a', col: 2, row: 0 },
  sk_boss_leviathan: { sheet: 'bosses_a', col: 0, row: 1 },
  sk_boss_magmadon: { sheet: 'bosses_a', col: 1, row: 1 },
  sk_boss_dread_reaper: { sheet: 'bosses_a', col: 2, row: 1 },

  // Bosses B (6 — remaining 5 realm bosses)
  sk_boss_glacier_ymir: { sheet: 'bosses_b', col: 0, row: 0 },
  sk_boss_shadow_seraph: { sheet: 'bosses_b', col: 1, row: 0 },
  sk_boss_solar_wyrm: { sheet: 'bosses_b', col: 2, row: 0 },
  sk_boss_astral_overlord: { sheet: 'bosses_b', col: 0, row: 1 },
  sk_boss_celestial_kraken: { sheet: 'bosses_b', col: 1, row: 1 },
  sk_boss_eternal_primarch: { sheet: 'bosses_b', col: 2, row: 1 },

  // Bosses C (4 — realm bosses 11-14)
  sk_boss_obsidian_colossus: { sheet: 'bosses_c', col: 0, row: 0 },
  sk_boss_eclipse_empress: { sheet: 'bosses_c', col: 1, row: 0 },
  sk_boss_tempest_archon: { sheet: 'bosses_c', col: 0, row: 1 },
  sk_boss_genesis_chimera: { sheet: 'bosses_c', col: 1, row: 1 },

  // Bosses D (6 — realm bosses 15-20)
  sk_boss_chrono_warden: { sheet: 'bosses_d', col: 0, row: 0 },
  sk_boss_vermilion_behemoth: { sheet: 'bosses_d', col: 1, row: 0 },
  sk_boss_inferno_hydra: { sheet: 'bosses_d', col: 2, row: 0 },
  sk_boss_void_leviathan: { sheet: 'bosses_d', col: 0, row: 1 },
  sk_boss_star_sovereign: { sheet: 'bosses_d', col: 1, row: 1 },
  sk_boss_omega_chimera: { sheet: 'bosses_d', col: 2, row: 1 },
};

function resolveSkillTile(skillId: string, kind: Skill['kind'], element: ElementType): TileRef {
  if (SHOP_SKILL_TILES[skillId]) {
    return SHOP_SKILL_TILES[skillId];
  }
  if (INNATE_SKILL_TILES[skillId]) {
    return INNATE_SKILL_TILES[skillId];
  }

  // Try stripping custom prefixes in case of character key lookups
  const normalized = skillId.replace(/^sk_/, '');
  const asSk = `sk_${normalized}`;
  if (INNATE_SKILL_TILES[asSk]) {
    return INNATE_SKILL_TILES[asSk];
  }

  // Fallback by skill role / element
  if (kind === 'heal') return { sheet: 'common', col: 0, row: 1 };
  if (kind === 'shield') return { sheet: 'common', col: 1, row: 0 };
  if (kind === 'buff') return { sheet: 'common', col: 2, row: 1 };
  if (element === 'hydro') return { sheet: 'innate', col: 0, row: 1 };
  if (element === 'terra') return { sheet: 'innate', col: 1, row: 1 };
  if (element === 'void') return { sheet: 'innate', col: 2, row: 1 };
  if (element === 'volt') return { sheet: 'common', col: 2, row: 0 };
  return { sheet: 'innate', col: 0, row: 0 };
}

const CROPPED_TILE_CACHE = new Map<string, string>();
const RAW_TILE_CANVASES = new Map<string, HTMLCanvasElement>();
const SHEET_DECODE_PROMISES = new Map<SheetKey, Promise<void>>();
const FUSION_RENDER_PROMISES = new Map<string, Promise<string | undefined>>();

function tileCacheKey(sheet: SheetKey, col: number, row: number) {
  return `${sheet}:${col}:${row}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function ensureSheetCropped(sheet: SheetKey): Promise<void> {
  const existing = SHEET_DECODE_PROMISES.get(sheet);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve();
      return;
    }

    const meta = SKILL_SHEETS[sheet];
    const img = new Image();
    img.decoding = 'async';

    img.onload = () => {
      try {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        if (!iw || !ih) {
          resolve();
          return;
        }

        const targetSize = 224;
        for (let r = 0; r < meta.rows.length; r++) {
          const [ry0, ry1] = meta.rows[r];
          for (let c = 0; c < meta.cols.length; c++) {
            const [cx0, cx1] = meta.cols[c];
            const rawX = cx0 * iw;
            const rawY = ry0 * ih;
            const rawW = (cx1 - cx0) * iw;
            const rawH = (ry1 - ry0) * ih;

            const insetX = rawW * meta.insetFrac;
            const insetY = rawH * meta.insetFrac;
            const innerW = Math.max(8, rawW - insetX * 2);
            const innerH = Math.max(8, rawH - insetY * 2);
            const side = Math.min(innerW, innerH);
            const sx = rawX + insetX + (innerW - side) * 0.5;
            const sy = rawY + insetY + (innerH - side) * 0.5;

            const canvas = document.createElement('canvas');
            canvas.width = targetSize;
            canvas.height = targetSize;
            const ctx = canvas.getContext('2d');
            if (!ctx) continue;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

            const key = tileCacheKey(sheet, c, r);
            RAW_TILE_CANVASES.set(key, canvas);
            CROPPED_TILE_CACHE.set(key, canvas.toDataURL('image/jpeg', 0.92));
          }
        }
      } catch {
        // Fallback SVG remains active if canvas slicing fails
      }
      resolve();
    };

    img.onerror = () => resolve();
    img.src = meta.url;
  });

  SHEET_DECODE_PROMISES.set(sheet, promise);
  return promise;
}

const ELEMENT_PALETTE: Record<
  ElementType,
  { bg1: string; bg2: string; primary: string; secondary: string; glow: string }
> = {
  pyro: {
    bg1: '#3B110B',
    bg2: '#160708',
    primary: '#FB923C',
    secondary: '#FDE047',
    glow: '#EF4444',
  },
  volt: {
    bg1: '#312308',
    bg2: '#120F07',
    primary: '#FBBF24',
    secondary: '#67E8F9',
    glow: '#F59E0B',
  },
  terra: {
    bg1: '#0E291F',
    bg2: '#07120E',
    primary: '#34D399',
    secondary: '#D97706',
    glow: '#10B981',
  },
  hydro: {
    bg1: '#0A253A',
    bg2: '#06111D',
    primary: '#38BDF8',
    secondary: '#E0F2FE',
    glow: '#06B6D4',
  },
  void: {
    bg1: '#24123D',
    bg2: '#0E071B',
    primary: '#C084FC',
    secondary: '#F472B6',
    glow: '#9333EA',
  },
};

function drawFusionMotif(
  ctx: CanvasRenderingContext2D,
  motif: FusionEmblemMotif,
  size: number,
  accent: string,
  glow: string,
  seed: number
) {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const s = size * 0.25;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;

  const darkStroke = '#070B14';
  const hiStroke = '#FFFBEB';

  const strokeAndFill = (fillStyle: string | CanvasGradient, lw = 4.2) => {
    ctx.strokeStyle = darkStroke;
    ctx.lineWidth = lw + 3.2;
    ctx.stroke();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = hiStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };

  switch (motif) {
    case 'slimy_spears': {
      // Crossed barbed abyssal spears coated in glowing dripping emerald slime
      for (const ang of [-0.42, 0.42]) {
        ctx.save();
        ctx.rotate(ang);
        // Shaft
        ctx.strokeStyle = darkStroke;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(0, s * 1.15);
        ctx.lineTo(0, -s * 0.5);
        ctx.stroke();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        // Barbed Spearhead
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.32);
        ctx.lineTo(s * 0.34, -s * 0.48);
        ctx.lineTo(s * 0.14, -s * 0.56);
        ctx.lineTo(0, -s * 0.36);
        ctx.lineTo(-s * 0.14, -s * 0.56);
        ctx.lineTo(-s * 0.34, -s * 0.48);
        ctx.closePath();
        strokeAndFill('#0F172A', 2.4);
        // Dripping slimy ooze overlay + droplets
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.28);
        ctx.quadraticCurveTo(s * 0.28, -s * 0.8, s * 0.2, -s * 0.4);
        ctx.quadraticCurveTo(s * 0.24, -s * 0.05, s * 0.14, s * 0.18);
        ctx.arc(s * 0.1, s * 0.18, s * 0.06, 0, Math.PI, false);
        ctx.quadraticCurveTo(-s * 0.05, -s * 0.25, -s * 0.16, s * 0.02);
        ctx.arc(-s * 0.2, s * 0.02, s * 0.055, 0, Math.PI, false);
        ctx.quadraticCurveTo(-s * 0.26, -s * 0.58, 0, -s * 1.28);
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.strokeStyle = '#A7F3D0';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Droplet
        ctx.beginPath();
        ctx.arc(s * 0.12, s * 0.42, s * 0.07, 0, Math.PI * 2);
        ctx.fillStyle = '#6EE7B7';
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'trident_wave': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.25);
      ctx.lineTo(s * 0.18, -s * 0.72);
      ctx.lineTo(s * 0.08, -s * 0.72);
      ctx.lineTo(s * 0.08, s * 1.15);
      ctx.lineTo(-s * 0.08, s * 1.15);
      ctx.lineTo(-s * 0.08, -s * 0.72);
      ctx.lineTo(-s * 0.18, -s * 0.72);
      ctx.closePath();
      strokeAndFill(accent, 2.5);
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.1, -s * 0.28);
        ctx.quadraticCurveTo(dir * s * 0.56, -s * 0.4, dir * s * 0.46, -s * 1.02);
        ctx.lineTo(dir * s * 0.3, -s * 0.62);
        ctx.quadraticCurveTo(dir * s * 0.24, -s * 0.44, dir * s * 0.08, -s * 0.42);
        ctx.closePath();
        strokeAndFill(accent, 2);
      }
      break;
    }
    case 'dual_spears': {
      for (const ang of [-0.55, 0.55]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.26);
        ctx.lineTo(s * 0.22, -s * 0.52);
        ctx.lineTo(s * 0.07, -s * 0.52);
        ctx.lineTo(s * 0.06, s * 1.15);
        ctx.lineTo(-s * 0.06, s * 1.15);
        ctx.lineTo(-s * 0.07, -s * 0.52);
        ctx.lineTo(-s * 0.22, -s * 0.52);
        ctx.closePath();
        strokeAndFill(accent, 2.4);
        ctx.restore();
      }
      break;
    }
    case 'halberd_bolt': {
      ctx.rotate(((seed % 3) - 1) * 0.12);
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 1.12);
      ctx.lineTo(s * 0.32, -s * 0.18);
      ctx.lineTo(-s * 0.06, -s * 0.18);
      ctx.lineTo(s * 0.44, s * 1.12);
      ctx.lineTo(-s * 0.32, s * 0.08);
      ctx.lineTo(s * 0.05, s * 0.08);
      ctx.closePath();
      strokeAndFill(accent, 2.6);
      break;
    }
    case 'ember_wing_blade':
    case 'frost_wing_crystal': {
      const isFrost = motif === 'frost_wing_crystal';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, s * 0.18);
        ctx.quadraticCurveTo(dir * s * 0.72, -s * 0.15, dir * s * 1.15, -s * 0.86);
        ctx.quadraticCurveTo(dir * s * 0.92, s * 0.12, dir * s * 0.44, s * 0.52);
        ctx.closePath();
        strokeAndFill(isFrost ? '#BAE6FD' : '#FB923C', 2.2);
      }
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.22);
      ctx.lineTo(s * 0.2, -s * 0.22);
      ctx.lineTo(s * 0.09, s * 0.95);
      ctx.lineTo(0, s * 1.18);
      ctx.lineTo(-s * 0.09, s * 0.95);
      ctx.lineTo(-s * 0.2, -s * 0.22);
      ctx.closePath();
      strokeAndFill(accent, 2.4);
      break;
    }
    case 'phoenix_aegis':
    case 'bastion_shield': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.05);
      ctx.lineTo(s * 0.88, -s * 0.65);
      ctx.quadraticCurveTo(s * 0.84, s * 0.42, 0, s * 1.15);
      ctx.quadraticCurveTo(-s * 0.84, s * 0.42, -s * 0.88, -s * 0.65);
      ctx.closePath();
      strokeAndFill(motif === 'phoenix_aegis' ? glow : '#1E293B', 2.6);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.62);
      ctx.lineTo(s * 0.42, 0);
      ctx.lineTo(0, s * 0.68);
      ctx.lineTo(-s * 0.42, 0);
      ctx.closePath();
      strokeAndFill(accent, 2);
      break;
    }
    case 'crystal_shell': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        const r = i % 2 === 0 ? s * 1.12 : s * 0.88;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      strokeAndFill(accent, 2.6);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.72);
      ctx.lineTo(s * 0.46, 0);
      ctx.lineTo(0, s * 0.72);
      ctx.lineTo(-s * 0.46, 0);
      ctx.closePath();
      ctx.fillStyle = '#ECFEFFCC';
      ctx.fill();
      break;
    }
    case 'scorpion_stinger': {
      ctx.beginPath();
      ctx.arc(0, s * 0.08, s * 0.74, Math.PI * 0.85, Math.PI * 2.25, false);
      ctx.lineTo(s * 0.14, -s * 1.18);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.78, -s * 0.25, -s * 0.46);
      ctx.arc(0, s * 0.08, s * 0.4, Math.PI * 1.8, Math.PI * 0.85, true);
      ctx.closePath();
      strokeAndFill(accent, 2.6);
      break;
    }
    case 'dragon_fang_claw': {
      for (const offset of [-0.58, 0, 0.58]) {
        ctx.beginPath();
        ctx.moveTo(offset * s - s * 0.14, -s * 0.95);
        ctx.quadraticCurveTo(offset * s + s * 0.28, -s * 0.1, offset * s - s * 0.18, s * 1.0);
        ctx.quadraticCurveTo(offset * s + s * 0.02, -s * 0.05, offset * s - s * 0.14, -s * 0.95);
        ctx.closePath();
        strokeAndFill(accent, 2.2);
      }
      break;
    }
    case 'lich_skull_crown': {
      ctx.beginPath();
      ctx.arc(0, -s * 0.12, s * 0.68, Math.PI, 0, false);
      ctx.lineTo(s * 0.48, s * 0.56);
      ctx.lineTo(s * 0.22, s * 0.95);
      ctx.lineTo(-s * 0.22, s * 0.95);
      ctx.lineTo(-s * 0.48, s * 0.56);
      ctx.closePath();
      strokeAndFill('#E2E8F0', 2.4);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-s * 0.26, s * 0.05, s * 0.14, 0, Math.PI * 2);
      ctx.arc(s * 0.26, s * 0.05, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'solar_crown':
    case 'imperial_crest': {
      const spikes = motif === 'imperial_crest' ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.92, s * 0.56);
      ctx.lineTo(-s * 0.98, -s * 0.48);
      for (let i = 0; i < spikes; i++) {
        const xPeak = -s * 0.65 + (i * (s * 1.3)) / Math.max(1, spikes - 1);
        const yPeak = i === Math.floor(spikes / 2) ? -s * 1.1 : -s * 0.72;
        ctx.lineTo(xPeak, yPeak);
        if (i < spikes - 1) {
          ctx.lineTo(xPeak + s * 0.28, -s * 0.18);
        }
      }
      ctx.lineTo(s * 0.98, -s * 0.48);
      ctx.lineTo(s * 0.92, s * 0.56);
      ctx.closePath();
      strokeAndFill(accent, 2.5);
      ctx.beginPath();
      ctx.arc(0, s * 0.16, s * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      break;
    }
    case 'eclipse_crescent': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.96, 0.35, Math.PI * 2 - 0.35, false);
      ctx.arc(s * 0.36, 0, s * 0.74, Math.PI * 2 - 0.55, 0.55, true);
      ctx.closePath();
      strokeAndFill(accent, 2.6);
      ctx.beginPath();
      ctx.arc(s * 0.22, 0, s * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
      break;
    }
    case 'bat_wings_fang': {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.2);
        ctx.lineTo(dir * s * 1.14, -s * 0.82);
        ctx.quadraticCurveTo(dir * s * 0.82, -s * 0.1, dir * s * 1.0, s * 0.36);
        ctx.quadraticCurveTo(dir * s * 0.52, s * 0.18, dir * s * 0.32, s * 0.56);
        ctx.lineTo(0, s * 0.24);
        ctx.closePath();
        strokeAndFill(accent, 2.3);
      }
      break;
    }
    case 'cyclops_eye_beam': {
      ctx.beginPath();
      ctx.moveTo(-s * 1.08, 0);
      ctx.quadraticCurveTo(0, -s * 0.85, s * 1.08, 0);
      ctx.quadraticCurveTo(0, s * 0.85, -s * 1.08, 0);
      ctx.closePath();
      strokeAndFill('#FEF2F2', 2.4);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.1, s * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#090D16';
      ctx.fill();
      break;
    }
    case 'thunder_hammer':
    case 'runic_axe': {
      ctx.rotate(motif === 'runic_axe' ? 0.35 : -0.35);
      // Handle
      ctx.beginPath();
      ctx.rect(-s * 0.1, -s * 0.45, s * 0.2, s * 1.56);
      strokeAndFill('#94A3B8', 2);
      if (motif === 'thunder_hammer') {
        ctx.beginPath();
        ctx.roundRect(-s * 0.78, -s * 1.02, s * 1.56, s * 0.72, 10);
        strokeAndFill(accent, 2.5);
      } else {
        ctx.beginPath();
        ctx.moveTo(-s * 0.08, -s * 0.85);
        ctx.quadraticCurveTo(s * 0.96, -s * 1.12, s * 0.88, -s * 0.12);
        ctx.quadraticCurveTo(s * 0.36, -s * 0.25, -s * 0.08, -s * 0.38);
        ctx.closePath();
        strokeAndFill(accent, 2.5);
      }
      break;
    }
    case 'kraken_tentacles': {
      for (const a of [-0.7, 0, 0.7]) {
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-s * 0.16, s * 0.92);
        ctx.quadraticCurveTo(s * 0.35, s * 0.1, -s * 0.22, -s * 0.65);
        ctx.quadraticCurveTo(-s * 0.45, -s * 1.05, 0, -s * 1.12);
        ctx.quadraticCurveTo(-s * 0.08, -s * 0.7, s * 0.18, s * 0.92);
        ctx.closePath();
        strokeAndFill(accent, 2.1);
        ctx.restore();
      }
      break;
    }
    case 'treant_vine_orb': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      strokeAndFill(accent, 2.5);
      for (const ang of [0, 2.1, 4.2]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.78, s * 0.22, s * 0.42, 0.4, 0, Math.PI * 2);
        strokeAndFill('#86EFAC', 1.8);
        ctx.restore();
      }
      break;
    }
    case 'vortex_anchor': {
      ctx.beginPath();
      ctx.arc(0, -s * 0.75, s * 0.24, 0, Math.PI * 2);
      ctx.moveTo(0, -s * 0.5);
      ctx.lineTo(0, s * 0.95);
      ctx.moveTo(-s * 0.48, -s * 0.22);
      ctx.lineTo(s * 0.48, -s * 0.22);
      ctx.moveTo(-s * 0.85, s * 0.35);
      ctx.quadraticCurveTo(0, s * 1.25, s * 0.85, s * 0.35);
      ctx.strokeStyle = darkStroke;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.stroke();
      break;
    }
    case 'twin_daggers': {
      for (const ang of [-0.62, 0.62]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.18);
        ctx.quadraticCurveTo(s * 0.28, -s * 0.3, s * 0.08, s * 0.5);
        ctx.lineTo(s * 0.26, s * 0.58);
        ctx.lineTo(-s * 0.26, s * 0.58);
        ctx.lineTo(-s * 0.08, s * 0.5);
        ctx.quadraticCurveTo(-s * 0.22, -s * 0.3, 0, -s * 1.18);
        ctx.closePath();
        strokeAndFill(accent, 2.2);
        ctx.restore();
      }
      break;
    }
    case 'meteor_maw':
    default: {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.88, 0, Math.PI * 2);
      strokeAndFill(glow, 2.5);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? s * 1.15 : s * 0.42;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      strokeAndFill(accent, 2);
      break;
    }
  }

  ctx.restore();
}

function applyDonorBlendMask(
  dCtx: CanvasRenderingContext2D,
  mode: FusionBlendMode,
  size: number,
  angle: number
) {
  dCtx.globalCompositeOperation = 'destination-in';
  const cx = size * 0.5;
  const cy = size * 0.5;
  if (mode === 'radial') {
    const g = dCtx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,0.05)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.65)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    dCtx.fillStyle = g;
    dCtx.fillRect(0, 0, size, size);
    return;
  }
  if (mode === 'split_v') {
    const g = dCtx.createLinearGradient(0, 0, size, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.12)');
    g.addColorStop(0.58, 'rgba(0,0,0,0.94)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    dCtx.fillStyle = g;
    dCtx.fillRect(0, 0, size, size);
    return;
  }
  if (mode === 'ring') {
    const g = dCtx.createRadialGradient(cx, cy, size * 0.22, cx, cy, size * 0.48);
    g.addColorStop(0, 'rgba(0,0,0,0.92)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.4)');
    g.addColorStop(1, 'rgba(0,0,0,0.95)');
    dCtx.fillStyle = g;
    dCtx.fillRect(0, 0, size, size);
    return;
  }
  if (mode === 'chevron') {
    dCtx.fillStyle = 'rgba(0,0,0,0.92)';
    dCtx.beginPath();
    dCtx.moveTo(0, size * 0.5);
    dCtx.lineTo(size * 0.5, 0);
    dCtx.lineTo(size, 0);
    dCtx.lineTo(size, size);
    dCtx.lineTo(size * 0.5, size);
    dCtx.closePath();
    dCtx.fill();
    return;
  }
  const dx = Math.cos(angle) * size * 0.72;
  const dy = Math.sin(angle) * size * 0.72;
  const maskGrad = dCtx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  maskGrad.addColorStop(0, 'rgba(0,0,0,0)');
  maskGrad.addColorStop(0.42, 'rgba(0,0,0,0.08)');
  maskGrad.addColorStop(0.56, 'rgba(0,0,0,0.92)');
  maskGrad.addColorStop(1, 'rgba(0,0,0,1)');
  dCtx.fillStyle = maskGrad;
  dCtx.fillRect(0, 0, size, size);
}

function drawFusionSeamAndFrame(
  ctx: CanvasRenderingContext2D,
  seam: FusionSeamStyle,
  size: number,
  angle: number,
  accentColor: string,
  glowColor: string,
  seed: number
) {
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.rotate(angle + Math.PI * 0.5);

  const beamGrad = ctx.createLinearGradient(-14, 0, 14, 0);
  beamGrad.addColorStop(0, `${glowColor}00`);
  beamGrad.addColorStop(0.44, `${accentColor}99`);
  beamGrad.addColorStop(0.5, '#ffffffdd');
  beamGrad.addColorStop(0.56, `${glowColor}99`);
  beamGrad.addColorStop(1, `${glowColor}00`);
  ctx.fillStyle = beamGrad;
  ctx.fillRect(-14, -size, 28, size * 2);

  // Outer energy ring + seam ticks
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = `${accentColor}aa`;
  ctx.lineWidth = seam === 'crystal' || seam === 'frost' ? 2.4 : 2;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  // Unique corner pips based on seed so every fusion icon has unmistakable framing
  const cornerIdx = seed % 4;
  const corners: Array<[number, number]> = [
    [18, 18],
    [size - 18, 18],
    [size - 18, size - 18],
    [18, size - 18],
  ];
  for (let i = 0; i < corners.length; i++) {
    if (i !== cornerIdx && i !== (cornerIdx + 2) % 4) continue;
    const [kx, ky] = corners[i];
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(kx, ky, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function ensureFusionEmblemRendered(exactId: string): Promise<string | undefined> {
  const cacheKey = `fus:${exactId}`;
  const cached = CROPPED_TILE_CACHE.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = FUSION_RENDER_PROMISES.get(cacheKey);
  if (pending) return pending;

  const promise = (async () => {
    try {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        return undefined;
      }

      const exact = resolveChimeraById(exactId);
      if (!exact) return undefined;

      const baseRef = INNATE_SKILL_TILES[`sk_${exact.baseKey}`] || {
        sheet: 'innate' as const,
        col: 0 as const,
        row: 0 as const,
      };
      const donorRef = INNATE_SKILL_TILES[`sk_${exact.donorKey}`] || {
        sheet: 'innate' as const,
        col: 1 as const,
        row: 0 as const,
      };

      await Promise.all([
        ensureSheetCropped(baseRef.sheet),
        ensureSheetCropped(donorRef.sheet),
      ]);

      const baseCanvas = RAW_TILE_CANVASES.get(
        tileCacheKey(baseRef.sheet, baseRef.col, baseRef.row)
      );
      const donorCanvas = RAW_TILE_CANVASES.get(
        tileCacheKey(donorRef.sheet, donorRef.col, donorRef.row)
      );
      if (!baseCanvas && !donorCanvas) return undefined;

      const size = 224;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const ctx = out.getContext('2d');
      if (!ctx) return undefined;

      const primaryEl: ElementType =
        CHARACTER_MAP[exact.baseKey]?.element || 'pyro';
      const donorEl: ElementType =
        CHARACTER_MAP[exact.donorKey]?.element || 'void';
      const palA = ELEMENT_PALETTE[primaryEl];
      const palB = ELEMENT_PALETTE[donorEl];

      const customSkill = FUSED_SKILLS_BY_ID[exact.id];
      const spec: FusionEmblemSpec = customSkill?.emblem || {
        motif: 'imperial_crest',
        blendMode: 'diagonal',
        seamStyle: 'lightning',
        accentColor: palB.primary,
        glowColor: palA.glow,
      };

      const h = hashSeed(exact.id);
      const flipSide = (h & 1) === 1;
      const angleDeg = 22 + (h % 36);
      const angle = ((flipSide ? -angleDeg : angleDeg) * Math.PI) / 180;

      // 1. Base skill artwork
      if (baseCanvas) {
        ctx.drawImage(baseCanvas, 0, 0, size, size);
      }

      // 2. Donor skill artwork blended with mutant-specific geometry
      if (donorCanvas) {
        const donorLayer = document.createElement('canvas');
        donorLayer.width = size;
        donorLayer.height = size;
        const dCtx = donorLayer.getContext('2d');
        if (dCtx) {
          dCtx.drawImage(donorCanvas, 0, 0, size, size);
          applyDonorBlendMask(dCtx, spec.blendMode, size, angle);
          ctx.drawImage(donorLayer, 0, 0);
        }
      }

      // 3. Dark focal vignette so custom bespoke motif pops crisply
      const vignette = ctx.createRadialGradient(
        size * 0.5,
        size * 0.5,
        size * 0.08,
        size * 0.5,
        size * 0.5,
        size * 0.44
      );
      vignette.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
      vignette.addColorStop(0.75, 'rgba(6, 10, 18, 0.34)');
      vignette.addColorStop(1, 'rgba(6, 10, 18, 0.08)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, size, size);

      // 4. Custom elemental seam + frame filigree
      drawFusionSeamAndFrame(
        ctx,
        spec.seamStyle,
        size,
        angle,
        spec.accentColor,
        spec.glowColor,
        h
      );

      // 5. Crisp custom Chimera focal motif artwork
      drawFusionMotif(
        ctx,
        spec.motif,
        size,
        spec.accentColor,
        spec.glowColor,
        h
      );

      const dataUrl = out.toDataURL('image/jpeg', 0.92);
      CROPPED_TILE_CACHE.set(cacheKey, dataUrl);
      return dataUrl;
    } catch {
      return undefined;
    } finally {
      FUSION_RENDER_PROMISES.delete(cacheKey);
    }
  })();

  FUSION_RENDER_PROMISES.set(cacheKey, promise);
  return promise;
}

const RARITY_RING: Record<RarityType, string> = {
  common: '#94A3B8',
  rare: '#38BDF8',
  epic: '#C084FC',
  legendary: '#FBBF24',
  mythic: '#FB7185',
};

const SIZE_MAP: Record<NonNullable<SkillEmblemProps['size']>, string> = {
  xs: 'w-5 h-5 rounded-md',
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-11 h-11 rounded-xl',
  lg: 'w-14 h-14 rounded-2xl',
};

function renderFallbackGlyph(kind: Skill['kind'], p: string, s: string) {
  if (kind === 'heal') {
    return (
      <g>
        <circle cx="32" cy="32" r="15" fill={p} opacity="0.25" stroke={p} strokeWidth="2" />
        <path d="M32 20 V44 M20 32 H44" stroke={s} strokeWidth="4.4" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'shield') {
    return (
      <g>
        <path
          d="M18 17 L32 12 L46 17 L44 36 C43 44 37 50 32 53 C27 50 21 44 20 36 Z"
          fill={p}
          opacity="0.85"
          stroke={s}
          strokeWidth="2.4"
        />
        <circle cx="32" cy="31" r="4.5" fill={s} />
      </g>
    );
  }
  if (kind === 'buff') {
    return (
      <g>
        <polygon
          points="32,12 37,26 52,27 40,36 44,50 32,42 20,50 24,36 12,27 27,26"
          fill={p}
          stroke={s}
          strokeWidth="1.8"
        />
      </g>
    );
  }
  return (
    <g>
      <path d="M18 46 L46 18" stroke={s} strokeWidth="4" strokeLinecap="round" />
      <polygon points="48,16 35,19 45,29" fill={p} />
      <path d="M22 32 L32 42" stroke={p} strokeWidth="3.4" strokeLinecap="round" />
    </g>
  );
}

export function SkillEmblem({
  skillId = 'default',
  element,
  kind = 'attack',
  rarity = 'rare',
  size = 'md',
  className = '',
}: SkillEmblemProps) {
  const reactId = useId();
  const pal = ELEMENT_PALETTE[element];
  const ring = RARITY_RING[rarity];
  const gradId = `skg-${reactId.replace(/:/g, '')}`;

  const isFusionSkill = skillId.startsWith('sk_fus_');
  const fusionId = isFusionSkill ? skillId.slice(7) : '';

  const tileRef = resolveSkillTile(skillId, kind, element);
  const key = isFusionSkill
    ? `fus:${fusionId}`
    : tileCacheKey(tileRef.sheet, tileRef.col, tileRef.row);

  const [iconSrc, setIconSrc] = useState<string | undefined>(() =>
    CROPPED_TILE_CACHE.get(key)
  );

  useEffect(() => {
    const cached = CROPPED_TILE_CACHE.get(key);
    if (cached) {
      setIconSrc(cached);
      return;
    }
    let active = true;
    if (isFusionSkill && fusionId) {
      ensureFusionEmblemRendered(fusionId).then((url) => {
        if (!active) return;
        if (url) {
          setIconSrc(url);
        } else {
          // Safe fallback if fusion ID isn't in catalog
          ensureSheetCropped(tileRef.sheet).then(() => {
            if (!active) return;
            const sliced = CROPPED_TILE_CACHE.get(
              tileCacheKey(tileRef.sheet, tileRef.col, tileRef.row)
            );
            if (sliced) setIconSrc(sliced);
          });
        }
      });
    } else {
      ensureSheetCropped(tileRef.sheet).then(() => {
        if (!active) return;
        const sliced = CROPPED_TILE_CACHE.get(key);
        if (sliced) setIconSrc(sliced);
      });
    }
    return () => {
      active = false;
    };
  }, [key, isFusionSkill, fusionId, tileRef.sheet, tileRef.col, tileRef.row]);

  const borderWidth = size === 'xs' ? 1 : size === 'lg' ? 2 : 1.5;

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center shadow-inner select-none ${SIZE_MAP[size]} ${className}`}
      style={{
        borderStyle: 'solid',
        borderWidth,
        borderColor: ring,
        background: `radial-gradient(circle at 35% 30%, ${pal.bg1} 0%, ${pal.bg2} 100%)`,
        boxShadow: `inset 0 0 12px ${pal.glow}44, 0 2px 8px rgba(0,0,0,0.45)`,
      }}
    >
      {iconSrc ? (
        <>
          <img
            src={iconSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.03]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 45%, transparent 56%, ${pal.bg2}99 100%)`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), inset 0 0 6px ${ring}40`,
            }}
          />
        </>
      ) : (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id={gradId} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor={pal.glow} stopOpacity="0.35" />
              <stop offset="100%" stopColor={pal.bg2} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="64" height="64" fill={`url(#${gradId})`} />
          {renderFallbackGlyph(kind, pal.primary, pal.secondary)}
        </svg>
      )}
    </div>
  );
}
