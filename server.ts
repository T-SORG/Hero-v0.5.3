import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { findHeroVoiceLine, type VoiceLanguage } from './src/data/heroVoiceLines.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ttsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const voiceAudioCache = new Map<string, Buffer>();
const voicePendingCache = new Map<string, Promise<Buffer>>();

async function synthesizeHeroVoiceWav(
  heroKey: string,
  lang: VoiceLanguage,
  lineId: string
): Promise<Buffer> {
  const cacheKey = `${heroKey}:${lang}:${lineId}`;
  const cached = voiceAudioCache.get(cacheKey);
  if (cached) return cached;

  const pending = voicePendingCache.get(cacheKey);
  if (pending) return pending;

  const found = findHeroVoiceLine(heroKey, lang, lineId);
  if (!found) {
    throw new Error('VOICE_LINE_NOT_FOUND');
  }

  if (!ttsAi) {
    throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
  }

  const task = (async () => {
    const style = lang === 'fa' ? found.profile.styleFa : found.profile.styleEn;
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: found.line.text,
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: found.profile.voiceName,
            },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('EMPTY_TTS_AUDIO');
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    voiceAudioCache.set(cacheKey, wavBuffer);
    return wavBuffer;
  })();

  voicePendingCache.set(cacheKey, task);
  try {
    return await task;
  } finally {
    voicePendingCache.delete(cacheKey);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/tts/hero-voice', async (req, res) => {
    const hero = typeof req.query.hero === 'string' ? req.query.hero : '';
    const langRaw = typeof req.query.lang === 'string' ? req.query.lang : '';
    const lineId = typeof req.query.lineId === 'string' ? req.query.lineId : '';
    const lang: VoiceLanguage | null =
      langRaw === 'fa' || langRaw === 'en' ? langRaw : null;

    if (!hero || !lang || !lineId) {
      res.status(400).json({ error: 'Missing hero, lang, or lineId query parameter.' });
      return;
    }

    const match = findHeroVoiceLine(hero, lang, lineId);
    if (!match) {
      res.status(404).json({ error: 'Requested hero voice line not found.' });
      return;
    }

    if (!ttsAi) {
      res.status(503).json({ error: 'TTS service is not configured.' });
      return;
    }

    try {
      const wavBuffer = await synthesizeHeroVoiceWav(hero, lang, lineId);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'TTS generation failed.';
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
