import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { GameMode } from './src/types/game.js';
import {
  generateMatchQuestions,
  lookupPlayerProfileWithGemini,
} from './server/geminiEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_MODES: GameMode[] = [
  'chronology',
  'rare_call',
  'true_false',
  'club_trail',
  'career_trail',
];
const VALID_FEEDBACK_TYPES = ['bug', 'suggestion', 'question'] as const;
type FeedbackType = (typeof VALID_FEEDBACK_TYPES)[number];

const FEEDBACK_COOLDOWN_MS = 20_000;
const feedbackCooldownByIp = new Map<string, number>();

const AI_RATE_WINDOW_MS = 60_000;
const MATCH_GEN_MAX_PER_WINDOW = 12;
const PLAYER_LOOKUP_MAX_PER_WINDOW = 20;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(key: string, maxRequests: number, windowMs: number): number | null {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (rateBuckets.get(key) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= maxRequests) {
    rateBuckets.set(key, recent);
    const oldest = recent[0] ?? now;
    return Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
  }
  recent.push(now);
  rateBuckets.set(key, recent);

  if (rateBuckets.size > 1000) {
    for (const [bucketKey, timestamps] of rateBuckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        rateBuckets.delete(bucketKey);
      } else {
        rateBuckets.set(bucketKey, active);
      }
    }
  }
  return null;
}

const FEEDBACK_TYPE_TITLES: Record<FeedbackType, string> = {
  bug: 'Bug Report',
  suggestion: 'Feature / UX Suggestion',
  question: 'Question Submission',
};

type FeedbackTargetMode =
  | GameMode
  | 'daily_quiz'
  | 'mystery_player'
  | 'higher_lower'
  | 'transfer_chain'
  | 'profile_account'
  | 'ui_mobile'
  | 'general';

const MODE_DISPLAY_NAMES: Record<FeedbackTargetMode, string> = {
  general: 'General / Other',
  daily_quiz: 'Daily Quiz',
  chronology: 'Chronology',
  rare_call: 'Rare Call',
  true_false: 'True or False',
  club_trail: 'Club Trail',
  career_trail: 'Career Trail',
  mystery_player: 'Mystery Player',
  higher_lower: 'Higher or Lower',
  transfer_chain: 'Transfer Chain',
  profile_account: 'Profile / Account',
  ui_mobile: 'UI / Mobile',
};

const VALID_FEEDBACK_MODES = new Set<string>(Object.keys(MODE_DISPLAY_NAMES));

function sanitizeSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'goalline' });
  });

  app.post('/api/match/generate', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      const retryAfter = isRateLimited(
        `match:${clientIp}`,
        MATCH_GEN_MAX_PER_WINDOW,
        AI_RATE_WINDOW_MS,
      );
      if (retryAfter !== null) {
        res.setHeader('Retry-After', String(retryAfter));
        return res.status(429).json({
          error: `Too many match requests. Please wait ${retryAfter}s and try again.`,
          retryAfterSeconds: retryAfter,
        });
      }

      const requestedMode = req.body?.mode as GameMode;
      const mode: GameMode = VALID_MODES.includes(requestedMode) ? requestedMode : 'rare_call';
      const recentPrompts = Array.isArray(req.body?.recentPrompts)
        ? req.body.recentPrompts
            .filter((p: unknown): p is string => typeof p === 'string')
            .map((p: string) => sanitizeSingleLine(p, 160))
            .filter(Boolean)
            .slice(-15)
        : [];

      const result = await generateMatchQuestions(mode, recentPrompts);
      res.json({
        matchId: `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode,
        source: result.source,
        questions: result.questions,
        rateLimitedUntil: result.rateLimitedUntil,
      });
    } catch (error) {
      console.error('Error generating match:', error instanceof Error ? error.message : 'Unknown error');
      res.status(500).json({ error: 'Unable to prepare matchday questions right now.' });
    }
  });

  app.post('/api/player/lookup', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      const retryAfter = isRateLimited(
        `player:${clientIp}`,
        PLAYER_LOOKUP_MAX_PER_WINDOW,
        AI_RATE_WINDOW_MS,
      );
      if (retryAfter !== null) {
        res.setHeader('Retry-After', String(retryAfter));
        return res.status(429).json({
          ok: false,
          fallback: true,
          error: `Rate limit reached. Please wait ${retryAfter}s.`,
        });
      }

      const playerName = sanitizeSingleLine(req.body?.playerName, 80);
      const rawYear = Number(req.body?.year);
      const year = Number.isInteger(rawYear) && rawYear >= 2024 && rawYear <= 2030 ? rawYear : 2026;

      if (!playerName) {
        return res.status(400).json({ ok: false, fallback: true, error: 'Missing playerName' });
      }

      const result = await lookupPlayerProfileWithGemini(playerName, year);
      if (!result.data) {
        return res.json({ ok: false, fallback: true, data: null });
      }
      return res.json({ ok: true, fallback: false, data: result.data, source: 'server_gemini' });
    } catch {
      return res.json({ ok: false, fallback: true, data: null });
    }
  });

  app.post('/api/feedback', async (req, res) => {
    try {
      const rawType = req.body?.type;
      if (
        typeof rawType !== 'string' ||
        !VALID_FEEDBACK_TYPES.includes(rawType as FeedbackType)
      ) {
        return res.status(400).json({ error: 'Please select Bug, Suggestion, or Question.' });
      }
      const feedbackType = rawType as FeedbackType;

      const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (rawMessage.length < 5) {
        return res
          .status(400)
          .json({ error: 'Please enter at least 5 characters before sending.' });
      }
      if (rawMessage.length > 800) {
        return res
          .status(400)
          .json({ error: 'Message exceeds the 800-character limit.' });
      }

      const rawMode = req.body?.targetMode;
      const targetMode: FeedbackTargetMode =
        typeof rawMode === 'string' && VALID_FEEDBACK_MODES.has(rawMode)
          ? (rawMode as FeedbackTargetMode)
          : 'general';

      const contextNote = sanitizeSingleLine(req.body?.context, 80);

      // Server-side anti-spam cooldown per client IP
      const clientIp = req.ip || 'unknown';
      const now = Date.now();
      const lastSent = feedbackCooldownByIp.get(clientIp) ?? 0;
      const elapsed = now - lastSent;
      if (elapsed < FEEDBACK_COOLDOWN_MS) {
        const retryAfterSeconds = Math.ceil((FEEDBACK_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          error: `Please wait ${retryAfterSeconds}s before sending another report.`,
          retryAfterSeconds,
        });
      }

      // Clean up expired cooldown entries periodically
      if (feedbackCooldownByIp.size > 500) {
        for (const [ip, ts] of feedbackCooldownByIp.entries()) {
          if (now - ts >= FEEDBACK_COOLDOWN_MS) {
            feedbackCooldownByIp.delete(ip);
          }
        }
      }

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

      if (!botToken || !chatId) {
        return res.status(503).json({
          error:
            'Feedback delivery is not configured yet. Please use Email directly or try again later.',
        });
      }

      const sentIso = new Date(now).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
      const lines = [
        `[GoalLine · ${FEEDBACK_TYPE_TITLES[feedbackType]}]`,
        `Type: ${feedbackType.toUpperCase()}`,
        `Category / Mode: ${MODE_DISPLAY_NAMES[targetMode]}`,
        contextNote ? `Context: ${contextNote}` : null,
        `Sent: ${sentIso}`,
        '',
        rawMessage,
      ].filter((line): line is string => line !== null);

      const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join('\n'),
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8000),
      });

      const tgData = (await tgResponse.json().catch(() => null)) as {
        ok?: boolean;
        description?: string;
      } | null;

      if (!tgResponse.ok || !tgData?.ok) {
        console.error('Telegram API rejected feedback request:', tgResponse.status);
        return res.status(502).json({
          error: 'Could not deliver your feedback right now. Please try again shortly.',
        });
      }

      feedbackCooldownByIp.set(clientIp, now);
      return res.json({ ok: true, sentAt: sentIso });
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'TimeoutError';
      console.error('Feedback endpoint error:', isTimeout ? 'Request timed out' : 'Network error');
      return res.status(502).json({
        error: isTimeout
          ? 'Feedback request timed out. Please try again.'
          : 'Network error while sending feedback. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    const altDistPath = path.resolve(__dirname, '../dist');
    const staticDir = fs.existsSync(distPath) ? distPath : altDistPath;

    app.use(express.static(staticDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GoalLine server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
