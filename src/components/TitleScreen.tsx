import { useState } from 'react';
import {
  Globe,
  HelpCircle,
  Info,
  LogOut,
  Music,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { TITLE_SPLASH_URL } from '../data/characters24';
import { GameLanguage, VersionLogEntry } from '../types/game';
import { tr } from '../utils/i18n';
import { soundFx } from '../utils/soundFx';

interface TitleScreenProps {
  version: string;
  changelog: VersionLogEntry[];
  soundEnabled: boolean;
  musicEnabled: boolean;
  lang: GameLanguage;
  onStartGame: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleLang: () => void;
  onResetSave: () => void;
  onOpenGameGuide?: () => void;
}

export function TitleScreen({
  version,
  changelog,
  soundEnabled,
  musicEnabled,
  lang,
  onStartGame,
  onToggleSound,
  onToggleMusic,
  onToggleLang,
  onResetSave,
  onOpenGameGuide,
}: TitleScreenProps) {
  const [modal, setModal] = useState<'none' | 'settings' | 'about' | 'exited'>(
    'none'
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const gameSizeMb = import.meta.env.VITE_GAME_SIZE_MB || '94.2';

  if (modal === 'exited') {
    return (
      <div className="relative h-full w-full min-h-0 flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
        <img
          src={TITLE_SPLASH_URL}
          alt={tr(lang, 'عصر کیمرا: تاج اسطوره‌ها', 'Chimera Era: Mythic Crown')}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
        <div className="relative z-10 text-center space-y-4 sm:space-y-5 max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#111622]/90 border border-white/10 rounded-2xl p-5 sm:p-8 shadow-2xl">
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            {tr(lang, 'از بازی خارج شدید', 'Exited Game')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              lang,
              'تمام پیشرفت، قهرمانان جهش‌یافته و منابع شما به‌صورت خودکار ذخیره شده است.',
              'All your heroes, fusion progress, and resources have been saved offline automatically.'
            )}
          </p>
          <button
            type="button"
            onClick={() => setModal('none')}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
          >
            {tr(lang, 'بازگشت به صفحه ورود', 'Return to Title Screen')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full min-h-0 flex flex-col items-center justify-center p-3 sm:p-6 pt-[max(3.25rem,env(safe-area-inset-top,0px))] pb-[max(2.25rem,env(safe-area-inset-bottom,0px))] sm:pb-10 short-h:pt-10 short-h:pb-8 overflow-hidden">
      {/* Crisp Full-Bleed RPG Key Art Background (no sway tearing or extra mist overlays) */}
      <img
        src={TITLE_SPLASH_URL}
        alt={tr(lang, 'عصر کیمرا: تاج اسطوره‌ها', 'Chimera Era: Mythic Crown')}
        loading="eager"
        decoding="sync"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(7,10,16,0.45)_0%,rgba(7,10,16,0.16)_65%,rgba(7,10,16,0.35)_100%)] pointer-events-none"
      />

      {/* Top Corner Quick Language Switch */}
      <button
        type="button"
        onClick={onToggleLang}
        className="absolute top-[max(0.75rem,env(safe-area-inset-top,0px))] left-3 sm:top-4 sm:left-4 z-20 min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#0B101A]/85 hover:bg-[#141D2F] border border-white/15 text-xs font-bold text-slate-100 flex items-center gap-1.5 backdrop-blur cursor-pointer"
      >
        <Globe size={14} className="text-cyan-300" aria-hidden="true" />
        <span>{lang === 'fa' ? 'English' : 'فارسی'}</span>
      </button>

      {/* Centered Game Title & Vertical Menu Stack */}
      <div className="relative z-10 w-full max-w-sm max-h-full overflow-y-auto py-1 sm:py-2 flex flex-col items-center text-center space-y-3 sm:space-y-5 short-h:space-y-2">
        <div className="space-y-1.5 sm:space-y-2 short-h:space-y-1">
          <div className="text-[11px] sm:text-xs font-bold tracking-wide text-amber-300 [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
            {tr(
              lang,
              'تکامل کارت‌ها · ترکیب افسانه‌ای کیمراها',
              '3-Card Evolution · Mythic Chimera Fusion'
            )}
          </div>
          <h1
            className="text-2xl min-[380px]:text-3xl sm:text-4xl short-h:text-2xl font-black text-white tracking-tight leading-tight"
            style={{
              textShadow:
                '0 4px 18px rgba(0,0,0,0.98), 0 0 36px rgba(251,191,36,0.3)',
            }}
          >
            {tr(lang, 'عصر کیمرا: تاج اسطوره‌ها', 'Chimera Era: Mythic Crown')}
          </h1>
          <p className="text-xs sm:text-sm short-h:hidden text-slate-200 max-w-xs mx-auto leading-relaxed [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
            {tr(
              lang,
              'قهرمانان را از معمولی تا اسطوره‌ای تکامل دهید، کیمرا بسازید و کلن ۶ نفره را به پیروزی برسانید.',
              'Evolve duplicate heroes from Common to Mythic, fuse Chimera forms, and lead your 6-hero clan to victory.'
            )}
          </p>
        </div>

        {/* Centered Menu Buttons — Top to Bottom: شروع بازی -> تنظیمات -> درباره ما -> خروج */}
        <div className="w-full flex flex-col gap-2 sm:gap-2.5 short-h:gap-1.5 bg-[#0B101A]/75 backdrop-blur-md border border-white/15 rounded-2xl p-3 sm:p-4 short-h:p-2.5 shadow-2xl">
          <button
            type="button"
            onClick={() => {
              soundFx.playStartGame();
              onStartGame();
            }}
            className="w-full min-h-[44px] sm:min-h-[48px] short-h:min-h-[38px] py-2.5 sm:py-3 short-h:py-2 px-5 sm:px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_0_24px_rgba(251,191,36,0.35)] transition-all cursor-pointer"
          >
            <Play size={18} fill="currentColor" aria-hidden="true" />
            <span>{tr(lang, 'شروع بازی', 'Start Game')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              setModal('settings');
            }}
            className="w-full min-h-[42px] sm:min-h-[44px] short-h:min-h-[36px] py-2 sm:py-2.5 short-h:py-1.5 px-4 sm:px-5 rounded-xl bg-[#141C2B]/90 hover:bg-[#1D283D] border border-white/10 text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Settings size={16} aria-hidden="true" />
            <span>{tr(lang, 'تنظیمات', 'Settings')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              setModal('about');
            }}
            className="w-full min-h-[42px] sm:min-h-[44px] short-h:min-h-[36px] py-2 sm:py-2.5 short-h:py-1.5 px-4 sm:px-5 rounded-xl bg-[#141C2B]/90 hover:bg-[#1D283D] border border-white/10 text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Info size={16} aria-hidden="true" />
            <span>{tr(lang, 'درباره ما', 'About Us')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playUiClick();
              setModal('exited');
            }}
            className="w-full min-h-[42px] sm:min-h-[44px] short-h:min-h-[36px] py-2 sm:py-2.5 short-h:py-1.5 px-4 sm:px-5 rounded-xl bg-[#191218]/90 hover:bg-rose-950/70 border border-rose-500/25 text-rose-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>{tr(lang, 'خروج', 'Exit')}</span>
          </button>
        </div>

        {/* Mode Status Note (Offline active / Online Coming Soon) */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-[10.5px] sm:text-[11px] font-semibold text-slate-300 [text-shadow:0_2px_6px_rgba(0,0,0,0.95)]">
          <WifiOff size={13} className="text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{tr(lang, 'حالت آفلاین فعال', 'Offline Mode Active')}</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-cyan-300">
            {tr(lang, 'کلن آنلاین و چت: به زودی', 'Online Clan & Chat: Coming Soon')}
          </span>
        </div>
      </div>

      {/* Game Version & Size on Pre-Start Background */}
      <div
        dir={lang === 'en' ? 'ltr' : 'rtl'}
        className="pointer-events-none select-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] right-3 sm:bottom-4 sm:right-5 z-10 flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-200/90 tabular-nums [text-shadow:0_2px_8px_rgba(0,0,0,0.98)]"
      >
        <span>{tr(lang, `نسخه ${version}`, `v${version}`)}</span>
        <span className="text-slate-400/80" aria-hidden="true">·</span>
        <span>{tr(lang, `حجم بازی: ${gameSizeMb} مگابایت`, `Size: ${gameSizeMb} MB`)}</span>
      </div>

      {/* Settings Modal */}
      {modal === 'settings' && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl bg-[#131823] border border-white/15 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl">
            <div className="flex items-center justify-between shrink-0">
              <h2 className="text-base sm:text-lg font-bold text-white">
                {tr(lang, 'تنظیمات بازی', 'Game Settings')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  setConfirmReset(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label={tr(lang, 'بستن', 'Close')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5 sm:space-y-3 overflow-y-auto pr-0.5 flex-1 min-h-0">
              {/* Language Switch */}
              <div className="p-3 sm:p-4 rounded-xl bg-[#0D111A] border border-white/10 flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-white">
                    {tr(lang, 'زبان بازی', 'Game Language')}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-400">
                    {tr(lang, 'انتخاب بین فارسی و انگلیسی', 'Switch between Persian and English')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="px-3.5 py-2 rounded-lg bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Globe size={14} aria-hidden="true" />
                  <span>{lang === 'fa' ? 'فارسی → EN' : 'English → فا'}</span>
                </button>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#0D111A] border border-white/10 flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-white">
                    {tr(lang, 'صدای نبرد و افکت‌ها', 'Battle Audio & SFX')}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-400">
                    {tr(lang, 'پخش افکت آتش، ضربه شمشیر و افکت‌های اختصاصی', 'Elemental fire, sword slashes, healing, and section audio')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                    soundEnabled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 size={14} aria-hidden="true" />
                  ) : (
                    <VolumeX size={14} aria-hidden="true" />
                  )}
                  <span>
                    {soundEnabled
                      ? tr(lang, 'روشن', 'On')
                      : tr(lang, 'خاموش', 'Off')}
                  </span>
                </button>
              </div>

              <div className="p-3 sm:p-4 rounded-xl bg-[#0D111A] border border-white/10 flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-white">
                    {tr(lang, 'موزیک پس‌زمینه بازی', 'Game Background Music')}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-400">
                    {tr(lang, 'ملودی حماسی قلعه و نبرد متناسب با محیط بازی', 'Adaptive epic fantasy music for Castle, Lab & Battle')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                    musicEnabled
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  <Music size={14} aria-hidden="true" />
                  <span>
                    {musicEnabled
                      ? tr(lang, 'روشن', 'On')
                      : tr(lang, 'خاموش', 'Off')}
                  </span>
                </button>
              </div>

              {onOpenGameGuide && (
                <div className="p-3 sm:p-4 rounded-xl bg-[#0D111A] border border-white/10 flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2.5 sm:gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm text-white">
                      {tr(lang, 'راهنمای شروع بازی', 'Starter Game Guide')}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-400">
                      {tr(lang, 'مرور چیدمان کلن، سطح ۵، تکامل و آزمایشگاه کیمرا', 'Review formation, Lv 5 skills, evolution & Chimera lab')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiClick();
                      setModal('none');
                      onOpenGameGuide();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <HelpCircle size={14} aria-hidden="true" />
                    <span>{tr(lang, 'مشاهده راهنما', 'Open Guide')}</span>
                  </button>
                </div>
              )}

              <div className="p-3 sm:p-4 rounded-xl bg-[#0D111A] border border-white/10 flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-white">
                    {tr(lang, 'پاکسازی اطلاعات و شروع مجدد', 'Reset Local Save Data')}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-400">
                    {tr(lang, 'بازگردانی سکه، نشان‌ها و قهرمانان به حالت اولیه', 'Restore starter heroes, coins, and shards')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!confirmReset) {
                      setConfirmReset(true);
                      return;
                    }
                    onResetSave();
                    setConfirmReset(false);
                    setModal('none');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                    confirmReset
                      ? 'bg-rose-500 text-white'
                      : 'bg-[#1A202E] text-rose-300 border border-rose-500/30'
                  }`}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>
                    {confirmReset
                      ? tr(lang, 'تأیید ریست کامل', 'Confirm Reset')
                      : tr(lang, 'شروع مجدد', 'Reset')}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* About & Full Version Changelog Modal */}
      {modal === 'about' && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131823] border border-white/15 p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-2xl max-h-[88dvh] flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {tr(lang, 'درباره عصر کیمرا: تاج اسطوره‌ها', 'About Chimera Era: Mythic Crown')}
                </h2>
                <div className="text-xs text-amber-300 font-mono-num">
                  {tr(
                    lang,
                    `نسخه فعلی: v${version} · حجم بازی: ${gameSizeMb} مگابایت`,
                    `Current Version: v${version} · Size: ${gameSizeMb} MB`
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label={tr(lang, 'بستن', 'Close')}
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed shrink-0">
              {tr(
                lang,
                'یک بازی تاکتیکی آفلاین با ۴۵+ قهرمان و باس، سقف ارتقای سطح ۱۰۰، نقشه ۱۰۰ مرحله‌ای عمودی همراه با ۲۰ باس منحصربه‌فرد (هر ۵ مرحله ۱ باس)، هم‌افزایی عنصری، معدن طلا با استخراج مبارزه‌ای، بخش ۴۰ مهارت ویژه (اسکیل ها)، چیدمان کارتی کلش‌گونه، ترکیب متقارن کیمرا و جعبه‌های شانس.',
                'An offline tactical RPG featuring 45+ heroes & bosses, Lv 100 max upgrade cap, an upward-scrolling 100-stage campaign map with 20 unique Bosses (1 every 5 stages), element synergy bonuses, combat-extraction Gold Mine, 40-skill Skills shop, Clash-style formation, Chimera fusion, and Lucky Chests.'
              )}
            </p>

            <div className="text-xs font-bold text-white pt-2 border-t border-white/10 shrink-0">
              {tr(lang, 'تاریخچه به‌روزرسانی‌ها و تغییرات بازی', 'Update History & Changelog')}
            </div>
            <div className="space-y-2.5 overflow-y-auto pl-1 flex-1">
              {changelog.map((entry, idx) => (
                <div
                  key={`${entry.version}-${idx}`}
                  className="p-3 rounded-xl bg-[#0D111A] border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="font-bold text-amber-300">
                      {tr(lang, `نسخه ${entry.version}`, `Version ${entry.version}`)}
                    </span>
                    <span className="text-slate-400 font-semibold">
                      {entry.timestamp === 'خودکار' || entry.timestamp === 'تغییرات'
                        ? tr(lang, 'تغییرات', 'Changes')
                        : entry.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {entry.summaryFa}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
