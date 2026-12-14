import { resolveChimeraById } from './chimeraCatalog';

export type FacingDirection = 'left' | 'right';

/**
 * Audited natural horizontal orientation of all 24 base character sprites.
 * Used to enforce strict mirror-facing rules:
 * - Left-side player heroes ALWAYS face RIGHT.
 * - Right-side enemies ALWAYS face LEFT.
 */
export const NATURAL_FACING_24: Record<string, FacingDirection> = {
  // Naturally facing LEFT in source artwork
  volt_fenrir: 'left',
  ash_drake: 'left',
  basalt_golem: 'left',
  coral_hydra: 'left',
  obsidian_wraith: 'left',
  solar_lion: 'left',
  venom_scorpion: 'left',
  plague_lich: 'left',
  boss_chimera: 'left',
  tide_goblin: 'left',
  crystal_tortoise: 'left',
  emerald_treant: 'right',

  // Naturally facing RIGHT in source artwork
  frost_phoenix: 'right',
  iron_boar: 'left',
  pyro_imp: 'right',
  volt_lynx: 'right',
  clay_sentinel: 'left',
  shadow_bat: 'right',
  magma_hound: 'right',
  storm_valkyrie: 'right',
  abyss_kraken: 'right',
  crimson_cyclops: 'left',
  thunder_griffin: 'right',
  eclipse_panther: 'right',

  // 2 New Heroes (v0.3.8)
  volt_serpent: 'right',
  pyro_valkyr: 'right',

  // 10 Exclusive Realm Bosses (naturally facing RIGHT/LEFT)
  boss_titan_slag: 'right',
  boss_leviathan: 'right',
  boss_magmadon: 'right',
  boss_dread_reaper: 'right',
  boss_glacier_ymir: 'right',
  boss_shadow_seraph: 'right',
  boss_solar_wyrm: 'right',
  boss_astral_overlord: 'right',
  boss_celestial_kraken: 'right',
  boss_eternal_primarch: 'right',
  boss_obsidian_colossus: 'right',
  boss_eclipse_empress: 'right',
  boss_tempest_archon: 'right',
  boss_genesis_chimera: 'right',
  boss_chrono_warden: 'right',
  boss_vermilion_behemoth: 'left',
  boss_inferno_hydra: 'right',
  boss_void_leviathan: 'left',
  boss_star_sovereign: 'right',
  boss_omega_chimera: 'right',
};

/**
 * Audited natural horizontal orientation of all 80 exact paired Chimera fusion forms.
 */
export const NATURAL_FACING_CHIMERA: Record<string, FacingDirection> = {
  // CHIMERA_1 / SHEET_LEGENDARY
  fenrir_plus_drake: 'left',
  fenrir_plus_hydra: 'left',
  fenrir_plus_golem: 'right',
  chimera_plus_wraith: 'right',
  drake_plus_boar: 'right',

  // CHIMERA_2
  golem_plus_drake: 'right',
  golem_plus_hound: 'right',
  hydra_plus_drake: 'right',
  hydra_plus_kraken: 'right',

  // CHIMERA_3
  lion_plus_griffin: 'right',
  lion_plus_golem: 'right',
  valkyrie_plus_phoenix: 'right',
  wraith_plus_lich: 'left',

  // CHIMERA_4
  wraith_plus_scorpion: 'left',
  scorpion_plus_hound: 'left',
  cyclops_plus_fenrir: 'left',
  cyclops_plus_boar: 'left',

  // CHIMERA_5
  bat_plus_panther: 'right',
  lynx_plus_panther: 'right',
  treant_plus_imp: 'right',
  tortoise_plus_treant: 'left',

  // CHIMERA_6
  imp_plus_drake: 'right',
  sentinel_plus_boar: 'left',
  goblin_plus_kraken: 'right',
  chimera_plus_lion: 'right',

  // FUSION_7
  golem_plus_wraith: 'left',
  golem_plus_hydra: 'left',
  phoenix_plus_drake: 'left',

  // FUSION_8
  lich_plus_phoenix: 'right',
  lich_plus_drake: 'left',
  phoenix_plus_bat: 'right',
  fenrir_plus_wraith: 'left',

  // FUSION_9
  hound_plus_drake: 'right',
  tortoise_plus_hound: 'right',
  tortoise_plus_griffin: 'left',

  // FUSION_10
  kraken_plus_wraith: 'right',
  kraken_plus_griffin: 'left',
  griffin_plus_phoenix: 'right',
  griffin_plus_wraith: 'left',

  // FUSION_11
  lynx_plus_drake: 'right',
  lynx_plus_tortoise: 'left',
  bat_plus_cyclops: 'right',
  valkyrie_plus_drake: 'right',

  // FUSION_12
  boar_plus_griffin: 'right',
  goblin_plus_imp: 'left',
  sentinel_plus_phoenix: 'left',
  imp_plus_fenrir: 'left',

  // FUSION_13
  fenrir_plus_boar: 'right',
  fenrir_plus_hound: 'right',
  fenrir_plus_scorpion: 'right',
  fenrir_plus_griffin: 'left',

  // FUSION_14
  hydra_plus_wraith: 'right',
  hydra_plus_griffin: 'right',
  hydra_plus_hound: 'right',

  // FUSION_15
  drake_plus_wraith: 'right',
  drake_plus_griffin: 'left',
  drake_plus_scorpion: 'left',
  lion_plus_phoenix: 'left',

  // FUSION_16
  wraith_plus_phoenix: 'right',
  wraith_plus_lion: 'left',
  golem_plus_cyclops: 'left',
  golem_plus_treant: 'left',

  // FUSION_17
  boar_plus_phoenix: 'right',
  scorpion_plus_griffin: 'left',
  cyclops_plus_wraith: 'left',
  valkyrie_plus_wraith: 'left',

  // FUSION_18
  lich_plus_griffin: 'left',
  treant_plus_wraith: 'left',
  kraken_plus_hound: 'right',
  hound_plus_wraith: 'left',

  // EXACT_19
  golem_plus_sentinel: 'left',
  fenrir_plus_phoenix: 'left',
  drake_plus_lion: 'right',
  hydra_plus_phoenix: 'left',

  // EXACT_20
  golem_plus_boar: 'left',
  lion_plus_imp: 'left',
  phoenix_plus_tortoise: 'left',

  // EXACT_21
  lich_plus_golem: 'left',
  scorpion_plus_tortoise: 'left',
  cyclops_plus_drake: 'left',
  valkyrie_plus_griffin: 'left',

  // EXACT_22
  treant_plus_hydra: 'right',
  kraken_plus_phoenix: 'right',

  // EXACT_23
  lynx_plus_fenrir: 'left',
  panther_plus_drake: 'right',
  imp_plus_lich: 'left',
  sentinel_plus_wraith: 'right',

  // EXACT_24
  bat_plus_wraith: 'right',
  goblin_plus_hydra: 'left',
  chimera_plus_tortoise: 'left',

  // EXACT_22 addition
  hound_plus_cyclops: 'left',

  // EXACT_25
  chimera_plus_drake: 'right',
  chimera_plus_griffin: 'right',
  panther_plus_wraith: 'right',
  goblin_plus_golem: 'right',

  // EXACT_26..EXACT_29 (16 expansion fusions)
  sentinel_plus_valkyrie: 'left',
  lynx_plus_valkyrie: 'right',
  panther_plus_scorpion: 'right',
  bat_plus_goblin: 'right',
  sentinel_plus_treant: 'right',
  panther_plus_lich: 'left',
  bat_plus_kraken: 'right',
  lynx_plus_goblin: 'left',
  chimera_plus_treant: 'left',
  chimera_plus_imp: 'right',
  sentinel_plus_bat: 'right',
  valkyrie_plus_goblin: 'right',
  lynx_plus_chimera: 'right',
  panther_plus_imp: 'right',
  valkyrie_plus_treant: 'right',
  sentinel_plus_goblin: 'right',

  // VOLT SERPENT & PYRO VALKYR expansion (12 new chimeras, all facing right)
  serpent_plus_boar: 'right',
  serpent_plus_kraken: 'right',
  serpent_plus_scorpion: 'right',
  serpent_plus_panther: 'right',
  serpent_plus_lion: 'right',
  serpent_plus_valkyr: 'right',
  valkyr_plus_tortoise: 'right',
  valkyr_plus_lich: 'right',
  valkyr_plus_lynx: 'right',
  valkyr_plus_bat: 'right',
  valkyr_plus_cyclops: 'right',
  valkyr_plus_chimera: 'right',
};

export function getSpriteNaturalFacing(
  templateKey?: string,
  chimeraFormId?: string
): FacingDirection {
  const resolved = resolveChimeraById(chimeraFormId);
  if (resolved && NATURAL_FACING_CHIMERA[resolved.id]) {
    return NATURAL_FACING_CHIMERA[resolved.id];
  }
  if (templateKey && NATURAL_FACING_24[templateKey]) {
    return NATURAL_FACING_24[templateKey];
  }
  return 'left';
}
