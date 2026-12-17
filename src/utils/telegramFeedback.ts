import type { FeedbackTargetMode } from './storage';

export type FeedbackType = 'bug' | 'suggestion' | 'question';

export interface SendTelegramPayload {
  type: FeedbackType;
  message: string;
  targetMode?: FeedbackTargetMode;
  context?: string;
}

export type SendTelegramResult =
  | { ok: true; sentAt: string }
  | { ok: false; error: string; retryAfterSeconds?: number };

export const FEEDBACK_MAX_CHARS = 800;
export const FEEDBACK_MIN_CHARS = 5;
export const FEEDBACK_COOLDOWN_SEC = 20;

const COOLDOWN_UNTIL_KEY = 'goalline_feedback_cooldown_until_v1';

export function getRemainingFeedbackCooldownSec(): number {
  try {
    const raw = localStorage.getItem(COOLDOWN_UNTIL_KEY);
    if (!raw) return 0;
    const until = Number(raw);
    if (!Number.isFinite(until) || until <= Date.now()) {
      localStorage.removeItem(COOLDOWN_UNTIL_KEY);
      return 0;
    }
    return Math.ceil((until - Date.now()) / 1000);
  } catch {
    return 0;
  }
}

export function setFeedbackCooldownSeconds(seconds = FEEDBACK_COOLDOWN_SEC): void {
  try {
    const until = Date.now() + Math.max(1, seconds) * 1000;
    localStorage.setItem(COOLDOWN_UNTIL_KEY, String(until));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Sends a formatted Bug report, Feature/UX Suggestion, or Question submission
 * through the GoalLine server proxy (/api/feedback) to Telegram Bot API.
 *
 * Server setup (Settings > Secrets or .env):
 *   TELEGRAM_BOT_TOKEN=<your bot token from @BotFather>
 *   TELEGRAM_CHAT_ID=<your target Telegram chat or group ID>
 *
 * Credentials remain strictly server-side and are never bundled into client code.
 */
export async function sendToTelegram(
  payload: SendTelegramPayload,
): Promise<SendTelegramResult> {
  const trimmed = payload.message.trim();
  if (trimmed.length < FEEDBACK_MIN_CHARS) {
    return {
      ok: false,
      error: `Please enter at least ${FEEDBACK_MIN_CHARS} characters before sending.`,
    };
  }
  if (trimmed.length > FEEDBACK_MAX_CHARS) {
    return {
      ok: false,
      error: `Please keep your message under ${FEEDBACK_MAX_CHARS} characters.`,
    };
  }

  const remaining = getRemainingFeedbackCooldownSec();
  if (remaining > 0) {
    return {
      ok: false,
      error: `Please wait ${remaining}s before sending another submission.`,
      retryAfterSeconds: remaining,
    };
  }

  try {
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: payload.type,
        message: trimmed,
        targetMode: payload.targetMode ?? 'general',
        context: payload.context ?? '',
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      sentAt?: string;
      error?: string;
      retryAfterSeconds?: number;
    } | null;

    if (!response.ok || !data?.ok) {
      if (response.status === 429 && typeof data?.retryAfterSeconds === 'number') {
        setFeedbackCooldownSeconds(data.retryAfterSeconds);
      }
      return {
        ok: false,
        error:
          data?.error ||
          'Unable to send right now. Please check your connection and try again.',
        retryAfterSeconds: data?.retryAfterSeconds,
      };
    }

    setFeedbackCooldownSeconds(FEEDBACK_COOLDOWN_SEC);
    return {
      ok: true,
      sentAt: data.sentAt || new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      error: 'Network error while sending to Telegram. Check your connection and try again.',
    };
  }
}
