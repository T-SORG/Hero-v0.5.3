import {
  Clock,
  Crown,
  MessageSquare,
  Shield,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import { MAX_CLAN_LEVEL } from '../data/characters24';
import { ClanState, GameLanguage } from '../types/game';
import { tr } from '../utils/i18n';

interface OnlineGuildSoonProps {
  clan: ClanState;
  lang: GameLanguage;
  onGoBarracks: () => void;
  onGoBattle: () => void;
}

export function OnlineGuildSoon({
  clan,
  lang,
  onGoBarracks,
  onGoBattle,
}: OnlineGuildSoonProps) {
  const upcomingModules = [
    {
      icon: Users,
      accent: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10',
      title: tr(lang, 'تشکیل کلن و اتحاد آنلاین', 'Create & Join Online Clans'),
      desc: tr(
        lang,
        'ساخت کلن اختصاصی با نشان و تگ ویژه، دعوت دوستان و مدیریت رتبه اعضای اتحاد.',
        'Found custom clans with unique emblems, recruit allies, and assign officer ranks.'
      ),
    },
    {
      icon: MessageSquare,
      accent: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
      title: tr(lang, 'چت زنده کلن و تبادل استراتژی', 'Live Clan Chat & Strategy'),
      desc: tr(
        lang,
        'اتاق گفتگوی زنده اعضای کلن، به اشتراک‌گذاری ترکیب کیمرا و درخواست کارت.',
        'Real-time guild chat room, Chimera deck sharing, and card donation requests.'
      ),
    },
    {
      icon: Swords,
      accent: 'text-amber-300 border-amber-400/30 bg-amber-500/10',
      title: tr(lang, 'جنگ کلن‌ها و دوئل PvP آنلاین', 'Clan Wars & Live PvP Duels'),
      desc: tr(
        lang,
        'رقابت هفتگی کلن‌ها، باس‌های گروهی کیمرا و جدول رده‌بندی برترین فرماندهان.',
        'Weekly clan tournaments, co-op Chimera raid bosses, and seasonal leaderboards.'
      ),
    },
  ];

  return (
    <div className="h-full min-h-0 overflow-y-auto flex flex-col py-1">
      {/* Main Coming Soon Panel */}
      <div className="my-auto rounded-2xl bg-gradient-to-br from-[#101827]/92 via-[#131C2E]/92 to-[#111522]/92 backdrop-blur-md border border-cyan-400/35 p-4 sm:p-5 shadow-2xl space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0 shadow-lg shadow-cyan-500/10">
              <Crown size={22} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-white">
                  {tr(lang, 'کلن آنلاین و چت گروهی', 'Online Clans & Guild Chat')}
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/45 text-amber-300 text-[10px] font-extrabold flex items-center gap-1">
                  <Clock size={11} aria-hidden="true" />
                  <span>{tr(lang, 'به زودی', 'Coming Soon')}</span>
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                {tr(
                  lang,
                  'بخش آنلاین برای تشکیل گروه، کلن‌وار و گفتگوی زنده بازیکنان در دست ساخت است و در آپدیت بعدی فعال می‌شود. تا آن زمان می‌توانید کلن ۱۲ سطحه و تیم ۶ نفره آفلاین خود را تقویت کنید!',
                  'Multiplayer clan formation, guild wars, and live clan chat are coming soon in an upcoming update. Meanwhile, keep strengthening your 12-level clan & 6-hero offline squad!'
                )}
              </p>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-[#0A0E17]/90 border border-emerald-400/30 shrink-0 text-center">
            <div className="text-[10px] text-slate-400">
              {tr(lang, 'سطح کلن فعلی شما', 'Your Offline Clan')}
            </div>
            <div className="text-sm font-extrabold text-emerald-300 font-mono-num flex items-center justify-center gap-1.5 mt-0.5">
              <Shield size={14} aria-hidden="true" />
              <span>{tr(lang, `سطح ${clan.level} از ${MAX_CLAN_LEVEL}`, `Lv ${clan.level} / ${MAX_CLAN_LEVEL}`)}</span>
            </div>
          </div>
        </div>

        {/* Upcoming Online Modules */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {upcomingModules.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <div
                key={idx}
                className="rounded-xl bg-[#0B0F18]/90 border border-white/10 p-3 space-y-1.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center ${mod.accent}`}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                      {tr(lang, 'به زودی', 'Soon')}
                    </span>
                  </div>
                  <h2 className="font-extrabold text-xs sm:text-sm text-white">
                    {mod.title}
                  </h2>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Disabled Chat Room Preview Shell (Honest Coming Soon State) */}
        <div className="rounded-xl bg-[#090D16] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Sparkles size={15} className="text-amber-300 shrink-0" aria-hidden="true" />
            <span>
              {tr(
                lang,
                'سطح کلن و قهرمانان فعلی شما پس از راه‌اندازی بخش کلن آنلاین حفظ خواهد شد.',
                'Your current Clan Level and Chimera roster will carry forward when Online Clans launch.'
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoBarracks}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#162033] hover:bg-[#1F2D47] border border-emerald-400/35 text-emerald-300 font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              {tr(lang, 'پادگان و آرایش', 'Barracks Deck')}
            </button>
            <button
              type="button"
              onClick={onGoBattle}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap"
            >
              {tr(lang, 'ورود به نبرد', 'Go Battle')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
