import {
  CharacterTemplate,
  ElementType,
  GameLanguage,
  RarityType,
  RoleType,
} from '../types/game';

const CHAR_NAME_EN: Record<string, string> = {
  volt_fenrir: 'Volt Fenrir',
  ash_drake: 'Ash Drake',
  basalt_golem: 'Basalt Golem',
  coral_hydra: 'Coral Hydra',
  obsidian_wraith: 'Obsidian Wraith',
  solar_lion: 'Leon',
  frost_phoenix: 'Frost Phoenix',
  iron_boar: 'Iron Boar',
  venom_scorpion: 'Venom Scorpion',
  plague_lich: 'Plague Lich',
  boss_chimera: 'Crowned Chimera',
  pyro_imp: 'Pyro Imp',
  volt_lynx: 'Volt Lynx',
  clay_sentinel: 'Clay Sentinel',
  tide_goblin: 'Tide Goblin',
  shadow_bat: 'Shadow Bat',
  magma_hound: 'Magma Hound',
  storm_valkyrie: 'Storm Valkyrie',
  crystal_tortoise: 'Crystal Tortoise',
  abyss_kraken: 'Abyss Kraken',
  eclipse_panther: 'Eclipse Panther',
  crimson_cyclops: 'Crimson Cyclops',
  thunder_griffin: 'Thunder Griffin',
  emerald_treant: 'Emerald Treant',
  volt_serpent: 'Tempestra Viper',
  pyro_valkyr: 'Cinder Valkyr Paladin',
  boss_titan_slag: 'Iron Slag Titan',
  boss_leviathan: 'Tempest Sea Leviathan',
  boss_magmadon: 'Volcanic Magmadon',
  boss_dread_reaper: 'Dread Bone Reaper',
  boss_glacier_ymir: 'Glacial Ymir',
  boss_shadow_seraph: 'Shadow Seraph',
  boss_solar_wyrm: 'Aurelian Sun Emperor',
  boss_astral_overlord: 'Astral Four-Arm Overlord',
  boss_celestial_kraken: 'Coral Nebula Empress',
  boss_eternal_primarch: 'Eternal Crown Primarch',
  boss_obsidian_colossus: 'Runic Obsidian Colossus',
  boss_eclipse_empress: 'Ashen Eclipse Sovereign',
  boss_tempest_archon: 'Blizzard Tempest Archon',
  boss_genesis_chimera: 'Genesis Starblade Deity',
  boss_chrono_warden: 'Astrolabe Chrono Warden',
  boss_vermilion_behemoth: 'Emerald Venom Behemoth',
  boss_inferno_hydra: 'Tri-Head Inferno Hydra',
  boss_void_leviathan: 'Abyssal Anchor Admiral',
  boss_star_sovereign: 'Astral Star Sovereign',
  boss_omega_chimera: 'Omega Lord: Infinity Crown',
};

const STAGE_NAME_EN: Record<string, { name: string; region: string; desc: string }> = {
  'stage-1': { name: 'Gate Sentries', region: 'Ash Frontier', desc: 'Opening battle against Common monsters with rarity-based shard drop chances.' },
  'stage-2': { name: 'Spark Ambush', region: 'Ash Frontier', desc: 'Face swift Volt Lynx and sturdy Clay Sentinel.' },
  'stage-3': { name: 'Clay Bastion', region: 'Ash Frontier', desc: 'Solid frontline backed by Shadow Bat.' },
  'stage-4': { name: 'Ash Tempest', region: 'Ash Frontier', desc: 'Skirmish against Magma Hound before the first Boss.' },
  'stage-5': { name: 'Slag Titan Forge', region: 'Ash Frontier', desc: 'Boss 1: Iron Slag Titan wielding a molten volcanic sledgehammer!' },
  'stage-6': { name: 'Coral Waves', region: 'Coral Coast', desc: 'Hydro healing squad with Coral Hydra and Crystal Tortoise.' },
  'stage-7': { name: 'Coast Hunters', region: 'Coral Coast', desc: 'Fast raids led by Volt Fenrir and Eclipse Panther.' },
  'stage-8': { name: 'Misty Marsh', region: 'Coral Coast', desc: 'Abyssal Kraken battle amid the coastal reefs.' },
  'stage-9': { name: 'Reef Crossing', region: 'Coral Coast', desc: 'Armored beasts guarding the tidal gorge.' },
  'stage-10': { name: 'Leviathan Storm Vortex', region: 'Coral Coast', desc: 'Boss 2: Tempest Sea Leviathan crowned in coral with a lightning trident!' },
  'stage-11': { name: 'Forge of Steel', region: 'Basalt Volcano', desc: 'Heavy vanguard of Iron Boar and Basalt Golem.' },
  'stage-12': { name: 'Venom & Flame Pass', region: 'Basalt Volcano', desc: 'Burn and poison combo of Ash Drake and Venom Scorpion.' },
  'stage-13': { name: 'Magma Citadel', region: 'Basalt Volcano', desc: '4v4 clash with Emerald Treant and Ash Drake.' },
  'stage-14': { name: 'Eruption Gorge', region: 'Basalt Volcano', desc: 'Ambush beneath the volcanic rim.' },
  'stage-15': { name: 'Volcanic Magmadon Crown', region: 'Basalt Volcano', desc: 'Boss 3: Volcanic Magmadon with erupting magma vents!' },
  'stage-16': { name: 'Phantom Steppe', region: 'Dark Steppe', desc: 'Obsidian Wraith and shadow assassins ambush.' },
  'stage-17': { name: 'Valkyrie Storm', region: 'Dark Steppe', desc: 'Haste-boosted squad led by Storm Valkyrie.' },
  'stage-18': { name: 'Hall of Curses', region: 'Dark Steppe', desc: 'Plague Lich and Frost Phoenix control combo.' },
  'stage-19': { name: 'Thunder & Shadow Keep', region: 'Dark Steppe', desc: 'Aerial blitz by Thunder Griffin and shadow phantoms.' },
  'stage-20': { name: 'Dread Reaper Altar', region: 'Dark Steppe', desc: 'Boss 4: Dread Bone Reaper wielding the cursed soul-scythe!' },
  'stage-21': { name: 'Crystal Ice Stairs', region: 'Frost Strait', desc: 'Ascend the frozen peaks against a 6-unit crystal army.' },
  'stage-22': { name: 'Frost Phoenix Gale', region: 'Frost Strait', desc: 'Heavy AoE slow and blizzard strikes from Frost Phoenix.' },
  'stage-23': { name: 'Abyssal Glacier', region: 'Frost Strait', desc: 'Crystal shields, coral healing, and lightning storms.' },
  'stage-24': { name: 'Trident Frost Gate', region: 'Frost Strait', desc: 'Glacial wardens defending the fifth Boss.' },
  'stage-25': { name: 'Glacial Ymir Palace', region: 'Frost Strait', desc: 'Boss 5: Ancient Glacial Ymir clad in sapphire frost armor!' },
  'stage-26': { name: 'Eclipse Outpost', region: 'Shadow Temple', desc: 'Shadow ambush led by Eclipse Panther and Obsidian Wraith.' },
  'stage-27': { name: 'Obsidian Ravine', region: 'Shadow Temple', desc: 'High-speed clash inside the darkened canyon.' },
  'stage-28': { name: 'Curse Sanctuary', region: 'Shadow Temple', desc: 'Void and venom spells raining upon the squad.' },
  'stage-29': { name: 'Moonstone Wardens', region: 'Shadow Temple', desc: 'Final shadow elite before the sixth Boss.' },
  'stage-30': { name: 'Shadow Seraph Sanctum', region: 'Shadow Temple', desc: 'Boss 6: Four-Winged Shadow Seraph Archon of the Void!' },
  'stage-31': { name: 'Solar Skybridge', region: 'Sun Citadel', desc: 'Cross the golden bridge against Leon & Storm Valkyrie.' },
  'stage-32': { name: 'Golden Tempest Hall', region: 'Sun Citadel', desc: '6v6 clash of elemental legends.' },
  'stage-33': { name: 'Imperial Sun Guard', region: 'Sun Citadel', desc: 'Golden vanguard backed by Griffin and Phoenix.' },
  'stage-34': { name: 'Bastion of Light', region: 'Sun Citadel', desc: 'Solar legion protecting the seventh Boss.' },
  'stage-35': { name: 'Aurelian Sun Crown', region: 'Sun Citadel', desc: 'Boss 7: Aurelian Sun Emperor bearing the blazing solar spear!' },
  'stage-36': { name: 'Celestial 6v6 Gate', region: 'Astral Warlord Throne', desc: 'Enter the floating imperial citadel at the summit.' },
  'stage-37': { name: 'Knights of Eternity', region: 'Astral Warlord Throne', desc: 'Elite mythic heroes guarding the inner court.' },
  'stage-38': { name: 'Imperial Wardens', region: 'Astral Warlord Throne', desc: 'Elemental mastery uniting all five elements.' },
  'stage-39': { name: 'Threshold of the Throne', region: 'Astral Warlord Throne', desc: 'The Overlord royal vanguard makes its final stand.' },
  'stage-40': { name: 'Astral Overlord Throne', region: 'Astral Warlord Throne', desc: 'Boss 8 (Stage 40): Four-Armed Astral Overlord!' },
  'stage-41': { name: 'Tidal Rift Descent', region: 'Nebula Trench', desc: 'Step beyond the astral throne into the starry deep-sea rift.' },
  'stage-42': { name: 'Thunder Viper Reef', region: 'Nebula Trench', desc: 'Tempestra Viper leads electrifying abyssal raids.' },
  'stage-43': { name: 'Magma & Tide Clash', region: 'Nebula Trench', desc: 'Cinder Valkyr Paladin clashes beside deep-sea guardians.' },
  'stage-44': { name: 'Starry Coral Threshold', region: 'Nebula Trench', desc: 'Bioluminescent sentinels defending the Coral Nebula Empress.' },
  'stage-45': { name: 'Coral Empress Sanctum', region: 'Nebula Trench', desc: 'Boss 9 (Stage 45): Coral Nebula Empress with starry coral crown!' },
  'stage-46': { name: 'Halo Bastion Approach', region: 'Eternal Crown', desc: 'Ascend the final celestial bridge toward eternity.' },
  'stage-47': { name: 'Twin-Blade Vanguard', region: 'Eternal Crown', desc: 'Cinder Valkyr & Leon forge an unbroken frontline.' },
  'stage-48': { name: 'Starfall Convergence', region: 'Eternal Crown', desc: 'Storms of lightning, fire, and void erupt in unison.' },
  'stage-49': { name: 'Crownbearers Trials', region: 'Eternal Crown', desc: 'Even the Astral Overlord bows before the final guardian.' },
  'stage-50': { name: 'Eternal Primarch Throne', region: 'Eternal Crown', desc: 'Apex Final Boss 10 (Stage 50): Eternal Crown Primarch!' },
  'stage-51': { name: 'Crystal Ridge Gate', region: 'Crystal Rift', desc: 'Step beyond the Eternal Crown into four uncharted realms of Lv 50-100 legends.' },
  'stage-52': { name: 'Runic Ore Cavern', region: 'Crystal Rift', desc: 'Earth and storm titans block the crystal ascent.' },
  'stage-53': { name: 'Molten Hammer Pass', region: 'Crystal Rift', desc: 'Heavy obsidian colossi guard the volcanic bridge.' },
  'stage-54': { name: 'Obsidian Bulwark', region: 'Crystal Rift', desc: 'Final crystal stone legion before the Runic Obsidian Colossus.' },
  'stage-55': { name: 'Obsidian Colossus Sanctum', region: 'Crystal Rift', desc: 'Boss 11 (Stage 55): Runic Obsidian Colossus wielding a molten war-hammer!' },
  'stage-56': { name: 'Starfire Lava River', region: 'Starforge Caldera', desc: 'Enter the twelfth realm where burning starlight ash rains from above.' },
  'stage-57': { name: 'Ash Phoenix Bastion', region: 'Starforge Caldera', desc: 'Solar paladins and cinder drakes forge a fiery barricade.' },
  'stage-58': { name: 'Solar Eclipse Field', region: 'Starforge Caldera', desc: 'Beneath the darkened sun, Aurelian emperors command the frontline.' },
  'stage-59': { name: 'Blazing Crown Hall', region: 'Starforge Caldera', desc: 'Royal flame guardians standing before the Ashen Eclipse Sovereign.' },
  'stage-60': { name: 'Eclipse Sovereign Throne', region: 'Starforge Caldera', desc: 'Boss 12 (Stage 60): Ashen Eclipse Sovereign with blazing phoenix wing-blades!' },
  'stage-61': { name: 'Frozen Lightning Spire', region: 'Tempest Spire', desc: 'Ascend into the thirteenth realm of jagged storm clouds and sapphire ice.' },
  'stage-62': { name: 'Electric Blizzard Pass', region: 'Tempest Spire', desc: 'Tempest serpents and frost phoenixes strike in freezing unison.' },
  'stage-63': { name: 'Stormcloud Roost', region: 'Tempest Spire', desc: 'Glacial wardens unleash endless slow and shock combos.' },
  'stage-64': { name: 'Relentless Thunder Hall', region: 'Tempest Spire', desc: 'Elite storm knights guarding the 13th Boss.' },
  'stage-65': { name: 'Tempest Archon Summit', region: 'Tempest Spire', desc: 'Boss 13 (Stage 65): Blizzard Tempest Archon bearing the storm halberd!' },
  'stage-66': { name: 'Genesis Star Bridge', region: 'Genesis Throne', desc: 'Cross the celestial bridge into the fourteenth realm.' },
  'stage-67': { name: 'Immortal Star Citadel', region: 'Genesis Throne', desc: 'Mythic champions and fallen archons make their final stand.' },
  'stage-68': { name: 'Astral Convergence', region: 'Genesis Throne', desc: 'Astral overlords rally a full 6v6 mythic battalion.' },
  'stage-69': { name: 'Threshold of the Abyss', region: 'Genesis Throne', desc: 'Even the Eternal Primarch kneels before the Abyssal Anchor Admiral of Stage 70.' },
  'stage-70': { name: 'Anchor Admiral Throne', region: 'Genesis Throne', desc: 'Boss 14 (Stage 70): Abyssal Anchor Admiral bearing coral armor and a crystal deep-sea anchor!' },
  'stage-71': { name: 'Cosmic Clockwork Gate', region: 'Astral Clockvault', desc: 'Step into the 15th Realm: golden gears of time and astral lightning.' },
  'stage-72': { name: 'Golden Astrolabe Pass', region: 'Astral Clockvault', desc: 'Astrolabe sentinels and storm serpents guard the temporal gears.' },
  'stage-73': { name: 'Lightning & Fate Arena', region: 'Astral Clockvault', desc: 'Blizzard Tempest Archon joins time wardens to block your climb.' },
  'stage-74': { name: 'Threshold of the Clockvault', region: 'Astral Clockvault', desc: 'Elite guardians form a final barrier before Astrolabe Chrono Warden.' },
  'stage-75': { name: 'Chrono Warden Sanctum', region: 'Astral Clockvault', desc: 'Boss 15 (Stage 75): Astrolabe Chrono Warden wielding a cosmic astrolabe and lightning halberd!' },
  'stage-76': { name: 'Emerald Thornwood', region: 'Emerald Venomwood', desc: 'Enter the 16th Realm: ancient emerald forest shrouded in toxic mist.' },
  'stage-77': { name: 'Venomstone Marsh', region: 'Emerald Venomwood', desc: 'Heavy armored brutes strike alongside venom and frost mages.' },
  'stage-78': { name: 'Forest Colossus Bastion', region: 'Emerald Venomwood', desc: 'Runic Obsidian Colossus defends the emerald gorge with ancient beasts.' },
  'stage-79': { name: 'Courtyard of Elder Axes', region: 'Emerald Venomwood', desc: 'Stalwart grove wardens stand before the Emerald Venom Behemoth.' },
  'stage-80': { name: 'Emerald Behemoth Altar', region: 'Emerald Venomwood', desc: 'Boss 16 (Stage 80): Emerald Venom Behemoth with a colossal stone-venom greataxe!' },
  'stage-81': { name: 'Gallery of Molten Breath', region: 'Inferno Tri-Furnace', desc: 'Enter the 17th Realm: scorching magma caverns of elder fire dragons.' },
  'stage-82': { name: 'Tri-Ember Ravine', region: 'Inferno Tri-Furnace', desc: 'Devastating combo of dragon flames and blazing valkyrie blades.' },
  'stage-83': { name: 'Eclipse & Magma Field', region: 'Inferno Tri-Furnace', desc: 'Ashen Eclipse Sovereign commands her fiery legion inside the furnace depths.' },
  'stage-84': { name: 'Hellfire Gate', region: 'Inferno Tri-Furnace', desc: 'The final blazing vanguard before facing the Genesis Starblade Deity.' },
  'stage-85': { name: 'Genesis Starblade Throne', region: 'Inferno Tri-Furnace', desc: 'Boss 17 (Stage 85): Genesis Starblade Deity with four astral wings and twin creation blades!' },
  'stage-86': { name: 'Crystalline Void Shores', region: 'Frozen Void Sea', desc: 'Enter the 18th Realm: frozen cosmic ocean and deep-sea legions.' },
  'stage-87': { name: 'Starlight Vortex Strait', region: 'Frozen Void Sea', desc: 'Tidal and lightning assaults sweep the battlefield with heavy slows.' },
  'stage-88': { name: 'Coral Empress Trench', region: 'Frozen Void Sea', desc: 'Coral Nebula Empress unleashes tsunami waves before the Tri-Head Inferno Hydra.' },
  'stage-89': { name: 'Pitch-Black Ocean Depths', region: 'Frozen Void Sea', desc: 'The last ice-and-fire stronghold guarding the 18th Boss.' },
  'stage-90': { name: 'Inferno Hydra Throne', region: 'Frozen Void Sea', desc: 'Boss 18 (Stage 90): Tri-Head Inferno Hydra with magma wings and twin fire blades!' },
  'stage-91': { name: 'Radiant Starlight Bridge', region: 'Astral Sovereign Sphere', desc: 'Enter the 19th Realm where only the most elite mythic armies survive.' },
  'stage-92': { name: 'Hall of Twin Lightblades', region: 'Astral Sovereign Sphere', desc: 'Blinding attack speed powered by lightning and astral resonance.' },
  'stage-93': { name: 'Chrono & Star Vanguard', region: 'Astral Sovereign Sphere', desc: 'Astrolabe Chrono Warden returns beside elite sovereign champions!' },
  'stage-94': { name: 'Galaxy Crown Threshold', region: 'Astral Sovereign Sphere', desc: 'The final astral guard before challenging the Star Sovereign.' },
  'stage-95': { name: 'Star Sovereign Firmament', region: 'Astral Sovereign Sphere', desc: 'Boss 19 (Stage 95): Astral Star Sovereign with four celestial wings and twin thunder glaives!' },
  'stage-96': { name: 'Omega Sanctum Portal', region: 'Omega Infinity Sanctum', desc: 'Step into the 20th and final realm: the cosmic sanctum of the Omega Lord.' },
  'stage-97': { name: 'Hall of Primordial Pillars', region: 'Omega Infinity Sanctum', desc: 'Eternal champions and the Tri-Head Inferno Hydra hold the central hall.' },
  'stage-98': { name: 'Starblade Vanguard Gate', region: 'Omega Infinity Sanctum', desc: 'Genesis Starblade Deity rallies a full mythic legion on the road to Stage 100!' },
  'stage-99': { name: 'Threshold of Ultima Infinity', region: 'Omega Infinity Sanctum', desc: 'The final barrier below Stage 100 led by the Astral Star Sovereign.' },
  'stage-100': { name: 'Omega Lord Infinity Throne', region: 'Omega Infinity Sanctum', desc: 'Apex Final Boss 20 (Stage 100): Omega Lord: Infinity Crown with six cosmic wings!' },
};

const RARITY_EN: Record<RarityType, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
  mythic: 'Mythic',
};

const ELEMENT_EN: Record<ElementType, string> = {
  pyro: 'Pyro',
  volt: 'Volt',
  terra: 'Terra',
  hydro: 'Hydro',
  void: 'Void',
};

const ROLE_EN: Record<RoleType, string> = {
  vanguard: 'Vanguard',
  striker: 'Striker',
  tactician: 'Tactician',
  mystic: 'Mystic',
};

const CHEST_TEXT_EN: Record<string, { title: string; desc: string }> = {
  'chest-bronze': {
    title: 'Bronze Lucky Chest',
    desc: 'Drops 1 random character card from Common to Mythic (Coins).',
  },
  'chest-gold': {
    title: 'Golden Lucky Chest',
    desc: 'Drops 3 character cards (1 Rare+ guaranteed) with tough odds for Epic, Legendary & Mythic.',
  },
  'chest-mythic': {
    title: 'Mythic Lucky Chest',
    desc: 'Drops 5 elite character cards (1 Epic+ guaranteed) with boosted Legendary & Mythic rates.',
  },
};

export function tr(lang: GameLanguage, fa: string, en: string): string {
  return lang === 'en' ? en : fa;
}

export function getCharName(tplOrKey: CharacterTemplate | string, lang: GameLanguage, fallbackFa?: string): string {
  const key = typeof tplOrKey === 'string' ? tplOrKey : tplOrKey.key;
  const fa = typeof tplOrKey === 'string' ? (fallbackFa || key) : tplOrKey.nameFa;
  if (lang === 'en') {
    return CHAR_NAME_EN[key] || fa;
  }
  return fa;
}

export function getRarityName(rarity: RarityType, lang: GameLanguage, faLabel: string): string {
  return lang === 'en' ? RARITY_EN[rarity] : faLabel;
}

export function getElementName(el: ElementType, lang: GameLanguage, faLabel: string): string {
  return lang === 'en' ? ELEMENT_EN[el] : faLabel;
}

export function getRoleName(role: RoleType, lang: GameLanguage, faLabel: string): string {
  return lang === 'en' ? ROLE_EN[role] : faLabel;
}

export function getStageInfo(
  stage: { id: string; nameFa: string; regionFa: string; descriptionFa: string },
  lang: GameLanguage
): { name: string; region: string; desc: string } {
  if (lang === 'en' && STAGE_NAME_EN[stage.id]) {
    return STAGE_NAME_EN[stage.id];
  }
  return { name: stage.nameFa, region: stage.regionFa, desc: stage.descriptionFa };
}

export function getChestText(
  chest: { id: string; titleFa: string; descriptionFa: string },
  lang: GameLanguage
): { title: string; desc: string } {
  if (lang === 'en' && CHEST_TEXT_EN[chest.id]) {
    return CHEST_TEXT_EN[chest.id];
  }
  return { title: chest.titleFa, desc: chest.descriptionFa };
}

const STATUS_EN: Record<string, string> = {
  burn: 'Burn',
  shock: 'Shock',
  shield: 'Shield',
  haste: 'Haste',
  slow: 'Slow',
  weaken: 'Weak',
  regen: 'Regen',
};

export function getStatusLabel(
  statusType: string,
  lang: GameLanguage,
  faLabel: string
): string {
  return lang === 'en' ? STATUS_EN[statusType] || faLabel : faLabel;
}

