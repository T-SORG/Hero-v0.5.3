import {
  HERO_VOICE_LINES,
  type HeroVoiceTrigger,
  type VoiceLanguage,
} from '../data/heroVoiceLines';
import { soundFx } from './soundFx';

const audioUrlCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<string | null>>();
const lastLineByTrigger = new Map<string, string>();

let serverTtsStatus: 'unknown' | 'available' | 'unavailable' = 'unknown';
let activeAudioEl: HTMLAudioElement | null = null;
let playGeneration = 0;
let lastSpokenAt = 0;

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  // Trigger initial voice list population in Chromium browsers
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    // ignore speechSynthesis init quirks
  }
}

function pickLine(
  templateKey: string,
  lang: VoiceLanguage,
  trigger: HeroVoiceTrigger
): { id: string; text: string } | null {
  const profile = HERO_VOICE_LINES[templateKey];
  if (!profile) return null;
  const list = profile.lines[lang]?.[trigger];
  if (!list || list.length === 0) return null;
  if (list.length === 1) return list[0];

  const key = `${templateKey}:${lang}:${trigger}`;
  const prevId = lastLineByTrigger.get(key);
  const candidates = prevId ? list.filter((item) => item.id !== prevId) : list;
  const pool = candidates.length > 0 ? candidates : list;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  lastLineByTrigger.set(key, picked.id);
  return picked;
}

async function fetchVoiceAudioUrl(
  templateKey: string,
  lang: VoiceLanguage,
  lineId: string
): Promise<string | null> {
  const cacheKey = `${templateKey}:${lang}:${lineId}`;
  const cached = audioUrlCache.get(cacheKey);
  if (cached) return cached;

  if (serverTtsStatus === 'unavailable') return null;

  const existing = inFlightFetches.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const url = `/api/tts/hero-voice?hero=${encodeURIComponent(
        templateKey
      )}&lang=${encodeURIComponent(lang)}&lineId=${encodeURIComponent(lineId)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        if (res.status === 404 || res.status === 501 || res.status === 503) {
          serverTtsStatus = 'unavailable';
        }
        return null;
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('audio')) {
        return null;
      }
      const blob = await res.blob();
      if (blob.size < 100) return null;
      serverTtsStatus = 'available';
      const objectUrl = URL.createObjectURL(blob);
      audioUrlCache.set(cacheKey, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
      inFlightFetches.delete(cacheKey);
    }
  })();

  inFlightFetches.set(cacheKey, promise);
  return promise;
}

function selectSpeechVoice(
  voices: SpeechSynthesisVoice[],
  lang: VoiceLanguage
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (lang === 'fa') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'fa-ir') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('fa')) ||
      null
    );
  }
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (enVoices.length === 0) return null;
  const preferred = enVoices.find((v) =>
    /david|mark|guy|daniel|male|google us english|natural/i.test(v.name)
  );
  return preferred || enVoices.find((v) => v.lang.toLowerCase() === 'en-us') || enVoices[0];
}

function speakViaWebSpeech(text: string, lang: VoiceLanguage): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'fa' ? 'fa-IR' : 'en-US';
    const voices = synth.getVoices();
    const matched = selectSpeechVoice(voices, lang);
    if (matched) {
      utterance.voice = matched;
      utterance.lang = matched.lang;
    }
    utterance.pitch = 0.82;
    utterance.rate = lang === 'fa' ? 0.96 : 0.95;
    utterance.volume = 0.95;
    synth.speak(utterance);
  } catch {
    // ignore speechSynthesis errors on unsupported environments
  }
}

export function stopHeroVoice(): void {
  playGeneration += 1;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function prewarmHeroVoice(
  templateKey: string,
  lang: VoiceLanguage
): void {
  if (typeof window === 'undefined' || !soundFx.enabled) return;
  if (serverTtsStatus === 'unavailable') return;
  const profile = HERO_VOICE_LINES[templateKey];
  if (!profile) return;
  const langLines = profile.lines[lang];
  if (!langLines) return;

  // Warm key lines gently so first tap/battle cast plays instantaneously
  const priorityIds = [
    langLines.greet?.[0]?.id,
    langLines.deploy?.[0]?.id,
    langLines.skill?.[0]?.id,
  ].filter((id): id is string => Boolean(id));

  void (async () => {
    for (const id of priorityIds) {
      const url = await fetchVoiceAudioUrl(templateKey, lang, id);
      if (!url) break;
    }
  })();
}

export interface SpeakHeroOptions {
  cooldownMs?: number;
  force?: boolean;
}

export async function speakHeroVoice(
  templateKey: string | undefined,
  lang: VoiceLanguage,
  trigger: HeroVoiceTrigger,
  options: SpeakHeroOptions = {}
): Promise<void> {
  if (typeof window === 'undefined' || !templateKey) return;
  if (!soundFx.enabled) return;

  const line = pickLine(templateKey, lang, trigger);
  if (!line) return;

  const now = Date.now();
  const cooldownMs = options.cooldownMs ?? (trigger === 'skill' ? 3200 : 1200);
  if (!options.force && now - lastSpokenAt < cooldownMs) {
    return;
  }
  lastSpokenAt = now;

  const gen = ++playGeneration;

  // Stop any previously speaking hero line cleanly before playing the new one
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  const audioUrl = await fetchVoiceAudioUrl(templateKey, lang, line.id);
  if (gen !== playGeneration || !soundFx.enabled) return;

  if (audioUrl) {
    try {
      const audio = new Audio(audioUrl);
      audio.volume = 0.94;
      activeAudioEl = audio;
      audio.onended = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
      };
      audio.onerror = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        if (gen === playGeneration && soundFx.enabled) {
          speakViaWebSpeech(line.text, lang);
        }
      };
      await audio.play();
      return;
    } catch {
      if (activeAudioEl) activeAudioEl = null;
      // Fall through to Web Speech API if browser blocks HTMLAudio playback
    }
  }

  if (gen !== playGeneration || !soundFx.enabled) return;
  speakViaWebSpeech(line.text, lang);
}
