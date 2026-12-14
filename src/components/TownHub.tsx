import { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Coins,
  Crown,
  Gem,
  Gift,
  Globe,
  HelpCircle,
  LogOut,
  Music,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MAX_CLAN_LEVEL,
  MAX_HERO_UPGRADE_LEVEL,
  TOWN_MAP_URL,
  getUnlockedClanSlots,
  getUnlockedSlotIndices,
} from '../data/characters24';
import { GameLanguage, GameSaveState } from '../types/game';
import { tr } from '../utils/i18n';
import { soundFx } from '../utils/soundFx';
import { AmbientBackdrop } from './AmbientBackdrop';
import { getMineDailyRunLimit } from './GoldMineArena';

export type GameView =
  | 'hub'
  | 'battle'
  | 'mine'
  | 'lab'
  | 'summon'
  | 'skills'
  | 'barracks'
  | 'heroes'
  | 'guild'
  | 'store'
  | 'admin';

interface TownHubProps {
  save: GameSaveState;
  lang: GameLanguage;
  availableRewards: number;
  readyFusionCount?: number;
  remainingMineRuns?: number;
  onSelectView: (view: GameView) => void;
  onOpenQuests: () => void;
  onOpenBossGuide: () => void;
  onOpenHeroGuide: () => void;
  onOpenGameGuide: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleLang: () => void;
  onReturnTitle: () => void;
}

export function TownHub({
  save,
  lang,
  availableRewards,
  readyFusionCount = 0,
  remainingMineRuns = 2,
  onSelectView,
  onOpenQuests,
  onOpenBossGuide,
  onOpenHeroGuide,
  onOpenGameGuide,
  onToggleSound,
  onToggleMusic,
  onToggleLang,
  onReturnTitle,
}: TownHubProps) {
  const [confirmMenuExit, setConfirmMenuExit] = useState(false);

  useEffect(() => {
    if (!confirmMenuExit) return;
    const tid = window.setTimeout(() => setConfirmMenuExit(false), 4000);
    return () => window.clearTimeout(tid);
  }, [confirmMenuExit]);

  const maxUnlockedSlots = getUnlockedClanSlots(save.clan.level);
  const unlockedSlots = getUnlockedSlotIndices(save.clan).length;
  const pendingSlotUnlocks = Math.max(0, maxUnlockedSlots - unlockedSlots);
  const totalGenes = Object.values(save.genes).reduce((a, b) => a + b, 0);
  const musicActive = save.musicEnabled !== false;
  const maxMineRuns = getMineDailyRunLimit(save.mineLevel || 1);

  const buildings: {
    id: GameView;
    title: string;
    subtitle: string;
    boxClass: string;
    labelPosClass: string;
    glowColor: string;
    elevated?: boolean;
    comingSoon?: boolean;
    readyBadge?: number;
  }[] = [
    {
      id: 'battle',
      title: tr(lang, 'دروازه نبرد', 'Battle Gate'),
      subtitle: tr(lang, 'مبارزه هم‌زمان 6v6', '6v6 Live Arena'),
      boxClass: 'left-[53%] sm:left-[58%] top-[11%] sm:top-[6%] w-[32%] sm:w-[22%] h-[25%] sm:h-[30%]',
      labelPosClass: 'bottom-[4%] sm:bottom-[6%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(253, 224, 71, 0.45)',
      elevated: true,
    },
    {
      id: 'lab',
      title: tr(lang, 'آزمایشگاه کیمرا', 'Chimera Lab'),
      subtitle:
        readyFusionCount > 0
          ? tr(lang, `★ ${readyFusionCount} ترکیب آماده!`, `★ ${readyFusionCount} Ready!`)
          : tr(lang, `${totalGenes} نشان آماده ترکیب`, `${totalGenes} Shards Ready`),
      boxClass: 'left-[14%] sm:left-[22%] top-[18%] sm:top-[20%] w-[28%] sm:w-[20%] h-[20%] sm:h-[22%]',
      labelPosClass: 'top-[38%] sm:top-[40%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(56, 232, 210, 0.42)',
      readyBadge: readyFusionCount > 0 ? readyFusionCount : undefined,
    },
    {
      id: 'heroes',
      title: tr(lang, 'تالار قهرمانان', 'Hero Hall'),
      subtitle: tr(
        lang,
        `${save.roster.length} قهرمان · سقف ${MAX_HERO_UPGRADE_LEVEL}`,
        `${save.roster.length} Heroes · Max Lv ${MAX_HERO_UPGRADE_LEVEL}`
      ),
      boxClass: 'left-[41%] top-[24%] w-[22%] sm:w-[15%] h-[16%]',
      labelPosClass: 'top-[36%] sm:top-[38%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(251, 191, 36, 0.36)',
    },
    {
      id: 'mine',
      title: tr(lang, 'معدن طلا', 'Gold Mine'),
      subtitle:
        remainingMineRuns > 0
          ? tr(lang, `${remainingMineRuns}/${maxMineRuns} ورودی روزانه`, `${remainingMineRuns}/${maxMineRuns} Daily Runs`)
          : tr(lang, 'استخراج طلا و الماس', 'Mine Gold & Gems'),
      boxClass: 'left-[76%] sm:left-[79%] top-[34%] w-[21%] sm:w-[17%] h-[21%]',
      labelPosClass: 'top-[40%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(245, 158, 11, 0.45)',
      readyBadge: remainingMineRuns > 0 ? remainingMineRuns : undefined,
    },
    {
      id: 'barracks',
      title: tr(lang, 'پادگان و چیدمان', 'Barracks'),
      subtitle:
        pendingSlotUnlocks > 0
          ? tr(lang, `${pendingSlotUnlocks} قفل جدید آماده باز کردن!`, `${pendingSlotUnlocks} Slot Unlock Ready!`)
          : tr(
              lang,
              `کلن سطح ${save.clan.level}/${MAX_CLAN_LEVEL} (${unlockedSlots}/6 جایگاه)`,
              `Clan Lv ${save.clan.level}/${MAX_CLAN_LEVEL} (${unlockedSlots}/6 Slots)`
            ),
      boxClass: 'left-[42%] sm:left-[43%] top-[41%] w-[42%] sm:w-[34%] h-[24%] sm:h-[26%]',
      labelPosClass: 'top-[42%] sm:top-[44%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(251, 191, 36, 0.38)',
      readyBadge: pendingSlotUnlocks > 0 ? pendingSlotUnlocks : undefined,
    },
    {
      id: 'store',
      title: tr(lang, 'فروشگاه و اسکیل ها', 'Market & Skills'),
      subtitle: tr(lang, 'جعبه شانس و اسکیل ها', 'Chests, Packs & Skills'),
      boxClass: 'left-[9%] sm:left-[14%] top-[60%] sm:top-[61%] w-[42%] sm:w-[36%] h-[25%] sm:h-[31%]',
      labelPosClass: 'top-[38%] sm:top-[42%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(251, 191, 36, 0.4)',
    },
    {
      id: 'guild',
      title: tr(lang, 'کلن و چت آنلاین', 'Online Clan & Chat'),
      subtitle: tr(lang, 'به زودی', 'Coming Soon'),
      boxClass: 'left-[59%] sm:left-[67%] top-[63%] sm:top-[65%] w-[36%] sm:w-[26%] h-[23%] sm:h-[27%]',
      labelPosClass: 'top-[36%] sm:top-[38%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(56, 189, 248, 0.48)',
      comingSoon: true,
    },
    {
      id: 'admin',
      title: tr(lang, 'برج مدیریت', 'Admin Tower'),
      subtitle: `v${save.version}`,
      boxClass: 'left-[4%] sm:left-[7%] top-[39%] w-[24%] sm:w-[15%] h-[19%] sm:h-[21%]',
      labelPosClass: 'top-[40%] sm:top-[42%] left-1/2 -translate-x-1/2',
      glowColor: 'rgba(148, 163, 184, 0.42)',
    },
  ];

  const handleBuildingClick = (id: GameView) => {
    soundFx.playSectionEnter(id);
    onSelectView(id);
  };

  return (
    <div className="h-full w-full bg-[#06090F] flex items-center justify-center p-0 sm:p-2 pb-[calc(var(--nav-h)+env(safe-area-inset-bottom,0px))] overflow-hidden">
      {/* === FULL GAME VIEWPORT CITADEL MAP === */}
      <div
        dir="ltr"
        className="relative w-full max-w-[1440px] h-full overflow-hidden sm:rounded-2xl border-y sm:border border-white/10 bg-[#0E131D] shadow-2xl"
      >
        <img
          src={TOWN_MAP_URL}
          alt={tr(lang, 'نقشه قلعه عصر کیمرا: تاج اسطوره‌ها', 'Chimera Era: Mythic Crown Castle Map')}
          loading="eager"
          decoding="sync"
          referrerPolicy="no-referrer"
          className="animate-bg-breeze absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />

        {/* Animated Wind Gusts & Floating Motes */}
        <AmbientBackdrop variant="castle" />

        {/* Subtle Top Vignette for Embedded Game HUD Readability */}
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#070A10]/75 via-[#070A10]/30 to-transparent pointer-events-none z-10" />

        {/* === IN-MAP TOP HUD OVERLAY === */}
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="absolute inset-x-1.5 sm:inset-x-4 top-[max(0.5rem,env(safe-area-inset-top,0px))] sm:top-3 z-30 flex items-center justify-between gap-1 sm:gap-2 pointer-events-none"
        >
          {/* Start Group: Coins, Gems, Clan Level directly inside the game sky */}
          <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto min-w-0">
            <button
              type="button"
              onClick={() => onSelectView('store')}
              className="tactile-press min-h-[32px] sm:min-h-[36px] px-1.5 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/85 hover:bg-[#131C2E]/90 backdrop-blur-md border border-amber-400/35 flex items-center gap-1 text-[11px] sm:text-xs shadow-lg cursor-pointer shrink-0"
            >
              <Coins size={13} className="text-amber-300 shrink-0" aria-hidden="true" />
              <span className="font-extrabold text-amber-200 font-mono-num">
                {save.coins.toLocaleString('en-US')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('store')}
              className="tactile-press min-h-[32px] sm:min-h-[36px] px-1.5 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/85 hover:bg-[#131C2E]/90 backdrop-blur-md border border-sky-400/35 flex items-center gap-1 text-[11px] sm:text-xs shadow-lg cursor-pointer shrink-0"
            >
              <Gem size={13} className="text-sky-300 shrink-0" aria-hidden="true" />
              <span className="font-extrabold text-sky-200 font-mono-num">
                {save.gems.toLocaleString('en-US')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('barracks')}
              className="tactile-press min-h-[32px] sm:min-h-[36px] px-1.5 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/85 hover:bg-[#131C2E]/90 backdrop-blur-md border border-emerald-400/35 flex items-center gap-1 text-[11px] sm:text-xs shadow-lg cursor-pointer shrink-0"
            >
              <Shield size={12} className="text-emerald-300 shrink-0" aria-hidden="true" />
              <span className="font-bold text-emerald-200 font-mono-num whitespace-nowrap">
                {tr(lang, `${save.clan.level}/${MAX_CLAN_LEVEL}`, `Lv ${save.clan.level}/${MAX_CLAN_LEVEL}`)}
                <span className="hidden sm:inline">
                  {tr(lang, ' کلن', '')}
                </span>
              </span>
            </button>
          </div>

          {/* End Group: Daily Quests Gift, Language Toggle, Music, Sound, Menu */}
          <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto shrink-0">

            <button
              type="button"
              onClick={() => {
                soundFx.playUiClick();
                onOpenQuests();
              }}
              className="tactile-press min-h-[32px] sm:min-h-[36px] px-1.5 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/90 hover:bg-[#192030]/95 border border-amber-400/45 text-amber-200 font-bold text-[11px] sm:text-xs flex items-center gap-1 shadow-lg cursor-pointer"
            >
              <Gift size={13} className="text-amber-300 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">
                {tr(lang, 'هدیه و مأموریت‌ها', 'Quests & Gift')}
              </span>
              {availableRewards > 0 && (
                <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 text-[9.5px] font-mono-num leading-none">
                  {availableRewards}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playUiClick();
                onToggleLang();
              }}
              className="tactile-press min-h-[32px] sm:min-h-[36px] px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#0A0F19]/85 hover:bg-[#131C2E]/90 backdrop-blur-md border border-white/15 text-slate-100 text-[11px] sm:text-xs font-bold flex items-center gap-1 shadow-lg cursor-pointer"
              aria-label={tr(lang, 'تغییر زبان به انگلیسی', 'Switch to Persian')}
            >
              <Globe size={12} className="text-cyan-300 shrink-0" aria-hidden="true" />
              <span>{lang === 'fa' ? 'EN' : 'فا'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              className={`min-h-[32px] sm:min-h-[36px] w-7 sm:w-9 rounded-xl bg-[#0A0F19]/85 hover:bg-[#131C2E]/90 backdrop-blur-md border flex items-center justify-center shadow-lg cursor-pointer ${
                musicActive
                  ? 'border-amber-400/35 text-amber-300'
                  : 'border-white/15 text-slate-500'
              }`}
              aria-label={tr(lang, 'موزیک پس‌زمینه', 'Background Music')}
              title={tr(lang, 'موزیک بازی', 'Game Music')}
            >
              <Music size={13} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className="min-h-[32px] sm:min-h-[36px] w-7 sm:w-9 rounded-xl bg-[#0A0F19]/85 hover:bg-[#131C2E]/90 backdrop-blur-md border border-white/15 text-slate-200 flex items-center justify-center shadow-lg cursor-pointer"
              aria-label={tr(lang, 'صدا', 'Sound')}
            >
              {save.soundEnabled ? (
                <Volume2 size={13} aria-hidden="true" />
              ) : (
                <VolumeX size={13} aria-hidden="true" />
              )}
            </button>

            {confirmMenuExit ? (
              <div className="flex items-center gap-1 rounded-xl bg-[#0A0F19]/95 backdrop-blur-md border border-rose-400/50 p-0.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    setConfirmMenuExit(false);
                    onReturnTitle();
                  }}
                  className="min-h-[28px] sm:min-h-[32px] px-2 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[10.5px] sm:text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  {tr(lang, 'خروج به منو؟', 'Exit?')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playUiClick();
                    setConfirmMenuExit(false);
                  }}
                  className="min-h-[28px] sm:min-h-[32px] px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[10.5px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {tr(lang, 'لغو', 'No')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  setConfirmMenuExit(true);
                }}
                aria-label={tr(lang, 'بازگشت به منوی اصلی', 'Return to Main Menu')}
                className="min-h-[32px] sm:min-h-[36px] px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#0A0F19]/85 hover:bg-rose-950/80 backdrop-blur-md border border-white/15 text-slate-200 text-[11px] sm:text-xs font-bold flex items-center gap-1 shadow-lg cursor-pointer"
              >
                <LogOut size={12} aria-hidden="true" />
                <span className="hidden md:inline">{tr(lang, 'منو', 'Menu')}</span>
              </button>
            )}
          </div>
        </div>

        {/* === INTERACTIVE BUILDINGS DIRECTLY ON MAP === */}
        <div className="absolute inset-0 z-20">
          {buildings.map((b) => (
            <button
              key={b.id}
              type="button"
              dir={lang === 'en' ? 'ltr' : 'rtl'}
              onClick={() => handleBuildingClick(b.id)}
              aria-label={`${b.title} - ${b.subtitle}`}
              className={`group absolute ${b.boxClass} focus:outline-none cursor-pointer`}
            >
              <div
                className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 pointer-events-none mix-blend-screen"
                style={{
                  background: `radial-gradient(ellipse at center, ${b.glowColor} 0%, transparent 70%)`,
                }}
              />

              <div
                className={`absolute ${b.labelPosClass} w-max max-w-[94px] min-[400px]:max-w-[120px] sm:max-w-none whitespace-normal sm:whitespace-nowrap text-center transition-all duration-200 group-hover:scale-110 group-focus-visible:scale-110 pointer-events-none select-none bg-[#070B14]/55 sm:bg-transparent backdrop-blur-[2px] sm:backdrop-blur-none px-1.5 py-0.5 sm:p-0 rounded-lg sm:rounded-none`}
              >
                <div
                  className={`font-extrabold tracking-tight leading-tight transition-colors duration-200 flex flex-wrap sm:flex-nowrap items-center justify-center gap-0.5 sm:gap-1 ${
                    b.comingSoon
                      ? 'text-[10.5px] min-[400px]:text-xs sm:text-sm lg:text-base text-cyan-300 group-hover:text-cyan-200'
                      : b.elevated
                      ? 'text-[11.5px] min-[400px]:text-[13px] sm:text-base lg:text-lg text-amber-200 group-hover:text-yellow-100'
                      : 'text-[10.5px] min-[400px]:text-xs sm:text-sm lg:text-base text-slate-100 group-hover:text-amber-200'
                  }`}
                  style={{
                    textShadow:
                      '0 2px 6px rgba(0,0,0,0.98), 0 0 14px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)',
                  }}
                >
                  {b.comingSoon && (
                    <Crown size={13} className="hidden sm:inline shrink-0" aria-hidden="true" />
                  )}
                  <span>{b.title}</span>
                  {b.readyBadge !== undefined && (
                    <span className="px-1 py-0.5 rounded bg-emerald-400 text-slate-950 font-mono-num text-[9px] sm:text-[10px] font-black shadow animate-pulse">
                      ★{b.readyBadge}
                    </span>
                  )}
                </div>
                <div
                  className={`${
                    b.comingSoon || b.readyBadge !== undefined ? 'block' : 'hidden md:block'
                  } text-[9px] sm:text-[10px] lg:text-[11px] font-extrabold transition-colors duration-200 ${
                    b.comingSoon
                      ? 'text-amber-300'
                      : b.readyBadge !== undefined
                      ? 'text-emerald-300'
                      : 'text-amber-100/85 group-hover:text-white'
                  }`}
                  style={{
                    textShadow:
                      '0 1px 5px rgba(0,0,0,0.98), 0 0 10px rgba(0,0,0,0.95)',
                  }}
                >
                  {b.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* === BOTTOM-LEFT GUIDEBOOKS === */}
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="absolute bottom-2 inset-x-2 sm:inset-x-auto sm:bottom-3 sm:left-3 z-30 flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              onOpenBossGuide();
            }}
            className="tactile-press min-h-[30px] sm:min-h-[36px] px-2 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/92 hover:bg-[#192030]/95 backdrop-blur-md border border-rose-400/45 text-rose-200 font-bold text-[10.5px] sm:text-xs flex items-center gap-1 sm:gap-1.5 shadow-xl cursor-pointer"
            aria-label={tr(lang, 'کتاب راهنمای باس‌ها', 'Boss Guidebook')}
          >
            <BookOpen size={12} className="text-rose-300 shrink-0" aria-hidden="true" />
            <span>{tr(lang, 'کتاب باس‌ها', 'Boss Guide')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              onOpenHeroGuide();
            }}
            className="tactile-press min-h-[30px] sm:min-h-[36px] px-2 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/92 hover:bg-[#192030]/95 backdrop-blur-md border border-cyan-400/45 text-cyan-200 font-bold text-[10.5px] sm:text-xs flex items-center gap-1 sm:gap-1.5 shadow-xl cursor-pointer"
            aria-label={tr(lang, 'کتاب راهنمای هیروها', 'Hero Stats Guidebook')}
          >
            <BookMarked size={12} className="text-cyan-300 shrink-0" aria-hidden="true" />
            <span>{tr(lang, 'کتاب هیروها', 'Hero Guide')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              onOpenGameGuide();
            }}
            className="tactile-press min-h-[30px] sm:min-h-[36px] px-2 sm:px-3 py-1 rounded-xl bg-[#0A0F19]/92 hover:bg-[#192030]/95 backdrop-blur-md border border-amber-400/45 text-amber-200 font-bold text-[10.5px] sm:text-xs flex items-center gap-1 sm:gap-1.5 shadow-xl cursor-pointer"
            aria-label={tr(lang, 'راهنمای بازی', 'Game Guide')}
          >
            <HelpCircle size={12} className="text-amber-300 shrink-0" aria-hidden="true" />
            <span>{tr(lang, 'راهنمای بازی', 'Guide')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
