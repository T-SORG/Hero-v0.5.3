import { useEffect, useRef, useState } from 'react';
import { PlusCircle, Save, Settings, Tag } from 'lucide-react';
import {
  CHARACTERS_24,
  MAX_CLAN_LEVEL,
  computeTemplatePower,
  getClanLevelUnlockLabel,
  getUnlockedClanSlots,
  sortByRarityAsc,
} from '../data/characters24';
import { GameLanguage, GameSaveState, StorePackage } from '../types/game';
import { getCharName, tr } from '../utils/i18n';
import { soundFx } from '../utils/soundFx';

interface AdminPanelProps {
  save: GameSaveState;
  lang: GameLanguage;
  onAdminGrant: (patch: {
    coins?: number;
    gems?: number;
    clanLevel?: number;
    allGenesDelta?: number;
  }) => void;
  onUpdateCharacterOverride: (
    charKey: string,
    override: {
      nameFa?: string;
      attackIntervalSec?: number;
      geneDropChance?: number;
      geneFusionCost?: number;
      atk?: number;
      hp?: number;
    }
  ) => void;
  onUpdateStorePackage: (pkg: StorePackage) => void;
  onBumpVersion: (kind: 'patch' | 'minor', summaryFa: string) => void;
}

export function AdminPanel({
  save,
  lang,
  onAdminGrant,
  onUpdateCharacterOverride,
  onUpdateStorePackage,
  onBumpVersion,
}: AdminPanelProps) {
  const [tab, setTab] = useState<'resources' | 'characters' | 'store' | 'version'>(
    'resources'
  );
  const [releaseNote, setReleaseNote] = useState(
    'به‌روزرسانی تعادل نبرد و تنظیمات فروشگاه'
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const notify = (msg: string) => {
    setSavedMsg(msg);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setSavedMsg(null), 2500);
  };

  return (
    <div className="h-full flex flex-col min-h-0 overflow-hidden gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 p-1 bg-[#0B101A]/85 backdrop-blur-md border border-white/15 rounded-xl flex-wrap">
          {[
            { id: 'resources', label: tr(lang, 'منابع و کلن', 'Resources & Clan') },
            { id: 'characters', label: tr(lang, `${CHARACTERS_24.length} شخصیت`, `${CHARACTERS_24.length} Heroes`) },
            { id: 'store', label: tr(lang, 'فروشگاه تومان', 'Store Packs') },
            { id: 'version', label: tr(lang, 'نسخه و تغییرات', 'Version & Log') },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="px-2.5 py-1 rounded-lg bg-[#0B101A]/80 border border-white/10 text-[11px] font-mono-num text-amber-300 font-bold flex items-center gap-1.5">
          <Settings size={13} aria-hidden="true" />
          <span>v{save.version}</span>
        </div>
      </div>

      {savedMsg && (
        <div className="shrink-0 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
          {savedMsg}
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">

      {tab === 'resources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl bg-[#131823] border border-white/10 space-y-4">
            <h2 className="font-bold text-white">
              {tr(lang, 'تزریق منابع تست و مدیریت', 'Grant Test Resources')}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onAdminGrant({ coins: 2000 });
                  notify(tr(lang, '+2,000 سکه اضافه شد.', '+2,000 Coins granted.'));
                }}
                className="px-4 py-2 rounded-lg bg-[#1A2233] hover:bg-[#243047] text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={14} aria-hidden="true" />
                <span>{tr(lang, '+2,000 سکه', '+2,000 Coins')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onAdminGrant({ gems: 200 });
                  notify(tr(lang, '+200 الماس اضافه شد.', '+200 Gems granted.'));
                }}
                className="px-4 py-2 rounded-lg bg-[#1A2233] hover:bg-[#243047] text-sky-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={14} aria-hidden="true" />
                <span>{tr(lang, '+200 الماس', '+200 Gems')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onAdminGrant({ allGenesDelta: 25 });
                  notify(
                    tr(
                      lang,
                      `+25 نشان به هر ${CHARACTERS_24.length} هیولا اضافه شد.`,
                      `+25 Shards added to all ${CHARACTERS_24.length} heroes.`
                    )
                  );
                }}
                className="px-4 py-2 rounded-lg bg-[#1A2233] hover:bg-[#243047] text-cyan-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={14} aria-hidden="true" />
                <span>
                  {tr(lang, `+25 نشان از همه ${CHARACTERS_24.length} هیولا`, `+25 Shards (All ${CHARACTERS_24.length})`)}
                </span>
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-[#131823] border border-white/10 space-y-3.5">
            <h2 className="font-bold text-white text-sm sm:text-base">
              {tr(
                lang,
                `تنظیم مستقیم سطح کلن (سطح 1 تا ${MAX_CLAN_LEVEL})`,
                `Set Clan Level Directly (Lv 1–${MAX_CLAN_LEVEL})`
              )}
            </h2>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {Array.from({ length: MAX_CLAN_LEVEL }, (_, i) => i + 1).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  title={getClanLevelUnlockLabel(lv, lang)}
                  onClick={() => {
                    soundFx.playUiClick();
                    onAdminGrant({ clanLevel: lv });
                    notify(
                      tr(
                        lang,
                        `سطح کلن روی ${lv} (${getUnlockedClanSlots(lv)}/6 جایگاه) تنظیم شد.`,
                        `Clan Level set to ${lv} (${getUnlockedClanSlots(lv)}/6 slots).`
                      )
                    );
                  }}
                  className={`py-2 rounded-lg font-mono-num text-sm font-bold border cursor-pointer ${
                    save.clan.level === lv
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-[#0E121B] text-slate-200 border-white/10 hover:border-amber-400'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-cyan-200/90 bg-[#0B101A] border border-white/10 rounded-lg px-2.5 py-1.5">
              {tr(lang, `سطح ${save.clan.level}: `, `Lv ${save.clan.level}: `)}
              {getClanLevelUnlockLabel(save.clan.level, lang)}
            </div>
          </div>
        </div>
      )}

      {tab === 'characters' && (
        <div className="space-y-3">
          <div className="text-xs text-slate-400">
            {tr(
              lang,
              'تغییرات هر شخصیت بلافاصله در میدان نبرد و آزمایشگاه اعمال می‌شود.',
              'Hero balance overrides apply immediately across Combat and Lab.'
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortByRarityAsc(CHARACTERS_24, (a, b) => computeTemplatePower(a) - computeTemplatePower(b)).map((tpl) => {
              const ov = save.characterOverrides[tpl.key] || {};
              return (
                <div
                  key={tpl.key}
                  className="p-3.5 rounded-xl bg-[#131823] border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-sm font-bold text-white">
                    <span>{ov.nameFa || getCharName(tpl, lang)}</span>
                    <span className="text-xs text-slate-400 font-normal">
                      {tpl.key}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-slate-400 block">
                        {tr(lang, 'جان (HP)', 'HP')}
                      </span>
                      <input
                        type="number"
                        value={ov.hp ?? tpl.baseStats.hp}
                        onChange={(e) =>
                          onUpdateCharacterOverride(tpl.key, {
                            ...ov,
                            hp: Math.max(100, Number(e.target.value) || 100),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-white font-mono-num"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400 block">
                        {tr(lang, 'حمله (ATK)', 'ATK')}
                      </span>
                      <input
                        type="number"
                        value={ov.atk ?? tpl.baseStats.atk}
                        onChange={(e) =>
                          onUpdateCharacterOverride(tpl.key, {
                            ...ov,
                            atk: Math.max(10, Number(e.target.value) || 10),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-white font-mono-num"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400 block">
                        {tr(lang, 'تایم (ثانیه)', 'Interval (s)')}
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        value={ov.attackIntervalSec ?? tpl.attackIntervalSec}
                        onChange={(e) =>
                          onUpdateCharacterOverride(tpl.key, {
                            ...ov,
                            attackIntervalSec: Math.max(
                              0.8,
                              Number(e.target.value) || 1.5
                            ),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-white font-mono-num"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400 block">
                        {tr(lang, 'شانس دراپ %', 'Drop %')}
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        value={ov.geneDropChance ?? tpl.geneDropChance}
                        onChange={(e) =>
                          onUpdateCharacterOverride(tpl.key, {
                            ...ov,
                            geneDropChance: Math.min(
                              100,
                              Math.max(0.1, Number(e.target.value) || 0.5)
                            ),
                          })
                        }
                        className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-white font-mono-num"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'store' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {save.storePackages.map((pkg) => (
            <div
              key={pkg.id}
              className="p-4 rounded-xl bg-[#131823] border border-white/10 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={pkg.titleFa}
                  onChange={(e) =>
                    onUpdateStorePackage({ ...pkg, titleFa: e.target.value })
                  }
                  className="bg-[#0E121B] border border-white/10 rounded px-2.5 py-1.5 text-sm font-bold text-white flex-1"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStorePackage({ ...pkg, enabled: !pkg.enabled })
                  }
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    pkg.enabled
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {pkg.enabled
                    ? tr(lang, 'فعال', 'Enabled')
                    : tr(lang, 'غیرفعال', 'Disabled')}
                </button>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    {tr(lang, 'قیمت (تومان)', 'Price (Toman)')}
                  </span>
                  <input
                    type="number"
                    value={pkg.priceToman}
                    onChange={(e) =>
                      onUpdateStorePackage({
                        ...pkg,
                        priceToman: Math.max(1000, Number(e.target.value) || 1000),
                      })
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-amber-300 font-mono-num"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    {tr(lang, 'سکه', 'Coins')}
                  </span>
                  <input
                    type="number"
                    value={pkg.coinsGrant}
                    onChange={(e) =>
                      onUpdateStorePackage({
                        ...pkg,
                        coinsGrant: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-white font-mono-num"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">
                    {tr(lang, 'نشان تصادفی', 'Random Shards')}
                  </span>
                  <input
                    type="number"
                    value={pkg.randomGenesCount}
                    onChange={(e) =>
                      onUpdateStorePackage({
                        ...pkg,
                        randomGenesCount: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#0E121B] border border-white/10 text-cyan-300 font-mono-num"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'version' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 rounded-xl bg-[#131823] border border-white/10 space-y-4">
            <div className="flex items-center gap-2 font-bold text-white">
              <Tag size={16} className="text-amber-300" aria-hidden="true" />
              <span>
                {tr(lang, 'نسخه فعلی بازی:', 'Current Version:')} {save.version}
              </span>
            </div>
            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-400">
                {tr(lang, 'توضیح تغییرات نسخه جدید', 'Release Notes')}
              </span>
              <input
                type="text"
                value={releaseNote}
                onChange={(e) => setReleaseNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0E121B] border border-white/10 text-white"
              />
            </label>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onBumpVersion('patch', releaseNote);
                  notify(
                    tr(
                      lang,
                      'نسخه جزئی (Patch) با موفقیت ثبت و ارتقاء یافت.',
                      'Patch version released.'
                    )
                  );
                }}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} aria-hidden="true" />
                <span>{tr(lang, 'انتشار نسخه جزئی (+0.0.1)', 'Release Patch (+0.0.1)')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiClick();
                  onBumpVersion('minor', releaseNote);
                  notify(
                    tr(
                      lang,
                      'نسخه مهم (Minor) با موفقیت ثبت و ارتقاء یافت.',
                      'Minor version released.'
                    )
                  );
                }}
                className="px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} aria-hidden="true" />
                <span>{tr(lang, 'انتشار نسخه مهم (+0.1.0)', 'Release Minor (+0.1.0)')}</span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#131823] border border-white/10 space-y-3">
            <h2 className="font-bold text-white text-sm">
              {tr(
                lang,
                'تاریخچه تغییرات نسخه‌ها (از 0.0.1)',
                'Version Changelog History (from 0.0.1)'
              )}
            </h2>
            <ul className="space-y-2 text-xs max-h-[260px] overflow-y-auto">
              {save.changelog.map((log, idx) => (
                <li
                  key={`${log.version}-${idx}`}
                  className="p-2.5 rounded-lg bg-[#0E121B] border border-white/5 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-amber-300 font-mono-num">
                      v{log.version}
                    </div>
                    <div className="text-slate-300 mt-0.5">{log.summaryFa}</div>
                  </div>
                  <span className="text-slate-400 shrink-0 font-semibold">
                    {log.timestamp === 'خودکار' || log.timestamp === 'تغییرات'
                      ? tr(lang, 'تغییرات', 'Changes')
                      : log.timestamp}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

