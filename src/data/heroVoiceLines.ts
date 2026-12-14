export type VoiceLanguage = 'fa' | 'en';
export type HeroVoiceTrigger = 'greet' | 'deploy' | 'skill' | 'victory';

export interface HeroVoiceLine {
  id: string;
  text: string;
}

export interface HeroVoiceProfile {
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  styleFa: string;
  styleEn: string;
  lines: Record<VoiceLanguage, Record<HeroVoiceTrigger, HeroVoiceLine[]>>;
}

export const HERO_VOICE_LINES: Record<string, HeroVoiceProfile> = {
  clay_sentinel: {
    voiceName: 'Charon',
    styleFa:
      'Deep, resonant, loyal armored terracotta fortress sentinel speaking Persian firmly and heroically with measured weight.',
    styleEn:
      'Deep, resonant, loyal armored terracotta fortress sentinel speaking English firmly and heroically with measured weight.',
    lines: {
      fa: {
        greet: [
          {
            id: 'greet_0',
            text: 'سپر دژ آماده است؛ هیچ دشمنی از خط من نمی‌گذرد!',
          },
          {
            id: 'greet_1',
            text: 'خاک و سنگ این قلعه به فرمان توست، فرمانده!',
          },
          {
            id: 'greet_2',
            text: 'تا آخرین ذره سفال، از هم‌رزمانم محافظت می‌کنم!',
          },
        ],
        deploy: [
          {
            id: 'deploy_0',
            text: 'در صف نخست می‌ایستم؛ صفوف خود را محکم نگه دارید!',
          },
          {
            id: 'deploy_1',
            text: 'پشت سپر من بایستید؛ هیچ ضربه‌ای از دژ عبور نمی‌کند!',
          },
        ],
        skill: [
          {
            id: 'skill_0',
            text: 'دیوار سنگی! عقب برگردید!',
          },
          {
            id: 'skill_1',
            text: 'این سپر سفالین را بشکنید اگر می‌توانید!',
          },
        ],
        victory: [
          {
            id: 'victory_0',
            text: 'دژ ما استوار ماند؛ پیروزی از آن ماست!',
          },
        ],
      },
      en: {
        greet: [
          {
            id: 'greet_0',
            text: 'The fortress shield stands ready! None shall pass my line!',
          },
          {
            id: 'greet_1',
            text: 'Stone and clay obey your command, Commander!',
          },
          {
            id: 'greet_2',
            text: 'To the very last shard of clay, I guard my allies!',
          },
        ],
        deploy: [
          {
            id: 'deploy_0',
            text: 'I hold the front line! Stand firm beside me!',
          },
          {
            id: 'deploy_1',
            text: 'Behind my shield, no strike shall reach our ranks!',
          },
        ],
        skill: [
          {
            id: 'skill_0',
            text: 'Stone Wall! Fall back before the bastion!',
          },
          {
            id: 'skill_1',
            text: 'Strike my shield if you dare!',
          },
        ],
        victory: [
          {
            id: 'victory_0',
            text: 'Our bastion held unbroken! Victory is ours!',
          },
        ],
      },
    },
  },
};

export function hasHeroVoice(templateKey?: string | null): boolean {
  return Boolean(templateKey && HERO_VOICE_LINES[templateKey]);
}

export function findHeroVoiceLine(
  templateKey: string,
  lang: VoiceLanguage,
  lineId: string
): { profile: HeroVoiceProfile; line: HeroVoiceLine } | null {
  const profile = HERO_VOICE_LINES[templateKey];
  if (!profile) return null;
  const langLines = profile.lines[lang];
  if (!langLines) return null;
  for (const trigger of Object.keys(langLines) as HeroVoiceTrigger[]) {
    const found = langLines[trigger].find((item) => item.id === lineId);
    if (found) return { profile, line: found };
  }
  return null;
}
