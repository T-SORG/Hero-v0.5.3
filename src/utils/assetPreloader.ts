import {
  ARENA_BACKDROP_URL,
  ARENA_STAGE_BACKDROP_URLS,
  BATTLE_MAP_URL,
  BATTLE_VERTICAL_MAP_URL,
  CHEST_ART_URLS,
  GOLD_MINE_BACKDROP_URL,
  SPRITE_URLS,
  TITLE_SPLASH_URL,
  TOWN_MAP_URL,
} from '../data/characters24';

// Module-level retained Image objects prevent browser GPU/RAM image eviction
// when switching between Castle Hub, Campaign Map, Arena, Barracks, and Store.
const retainedImages = new Map<string, HTMLImageElement>();
let preloadStarted = false;

function preloadSingleImage(url: string): Promise<void> {
  if (!url || retainedImages.has(url)) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    retainedImages.set(url, img);

    const finalize = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve());
      } else {
        resolve();
      }
    };

    img.onload = finalize;
    img.onerror = () => resolve();
    img.src = url;
  });
}

export function preloadAllGameAssets(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;

  // Priority 1: Core full-screen backdrops (Title, Castle, Campaign Map, Arena, Gold Mine)
  const backdropUrls = [
    TITLE_SPLASH_URL,
    TOWN_MAP_URL,
    BATTLE_MAP_URL,
    BATTLE_VERTICAL_MAP_URL,
    ARENA_BACKDROP_URL,
    GOLD_MINE_BACKDROP_URL,
    CHEST_ART_URLS.bronze,
    CHEST_ART_URLS.gold,
    CHEST_ART_URLS.mythic,
  ];

  // Priority 2: Stage-block arenas + Character sprites & sprite sheets
  const deferredUrls = [
    ...ARENA_STAGE_BACKDROP_URLS,
    ...Object.values(SPRITE_URLS),
    '/src/assets/images/boss_chimera_windup_1797000085250.jpg',
    '/src/assets/images/clay_sentinel_windup_1796997010381.jpg',
    '/src/assets/images/coral_hydra_windup_1796998521564.jpg',
    '/src/assets/images/crystal_tortoise_windup_1797000765588.jpg',
    '/src/assets/images/magma_hound_windup_1797000748324.jpg',
    '/src/assets/images/shadow_bat_windup_1797000746292.jpg',
    '/src/assets/images/solar_lion_windup_1796999516388.jpg',
    '/src/assets/images/volt_lynx_windup_clean_1797113303982.jpg',
    '/src/assets/images/volt_serpent_windup_1796998522594.jpg',
    '/src/assets/images/hero_windup_pair_a_1796998524767.jpg',
    '/src/assets/images/hero_windup_pair_b_1796998524489.jpg',
    '/src/assets/images/hero_windup_pair_c_1796998525436.jpg',
    '/src/assets/images/hero_windup_sheet_2_1796997424727.jpg',
    '/src/assets/images/hero_windup_sheet_3_1796997425743.jpg',
    '/src/assets/images/hero_windup_sheet_4_1796997427789.jpg',
    '/src/assets/images/hero_windup_sheet_5_1796997428861.jpg',
    '/src/assets/images/hero_windup_sheet_6_1796997427853.jpg',
    '/src/assets/images/fusion_sheet_serpent_1_1797236456884.jpg',
    '/src/assets/images/fusion_sheet_serpent_valkyr_mix_1797236457481.jpg',
    '/src/assets/images/fusion_sheet_valkyr_2_1797236459735.jpg',
    '/src/assets/images/serpent_kraken_slimy_single_clean.jpg',
  ];

  Promise.all(backdropUrls.map(preloadSingleImage)).then(() => {
    // Stagger stage arenas & sprite sheets right after core backdrops are decoded
    deferredUrls.forEach((url, idx) => {
      window.setTimeout(() => {
        void preloadSingleImage(url);
      }, idx * 35);
    });
  });
}
