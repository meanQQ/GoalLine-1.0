import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { FeedbackTargetMode } from './storage';

export type FeedbackType = 'bug' | 'suggestion' | 'question';

export interface SendTelegramPayload {
  type: FeedbackType;
  message: string;
  targetMode?: FeedbackTargetMode;
  context?: string;
}

export type SendTelegramResult =
  | { ok: true; sentAt: string; channel?: 'telegram' | 'supabase' }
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
 * Logs real HTTP status/error details to console for diagnostics.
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

    const rawText = await response.text();
    let data: {
      ok?: boolean;
      sentAt?: string;
      error?: string;
      retryAfterSeconds?: number;
    } | null = null;
    try {
      if (rawText) {
        data = JSON.parse(rawText) as {
          ok?: boolean;
          sentAt?: string;
          error?: string;
          retryAfterSeconds?: number;
        };
      }
    } catch {
      data = null;
    }

    if (!response.ok || !data?.ok) {
      console.warn('[GoalLine:Feedback] /api/feedback failed:', {
        status: response.status,
        statusText: response.statusText,
        error: data?.error ?? rawText.slice(0, 180),
      });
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
      channel: 'telegram',
    };
  } catch (err) {
    console.warn('[GoalLine:Feedback] /api/feedback network error:', err);
    return {
      ok: false,
      error: 'Network error while sending feedback. Check your connection and try again.',
    };
  }
}

async function resolveVerifiedSupabaseUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const uid = session?.user?.id;
    return typeof uid === 'string' && uid.trim().length > 0 ? uid.trim() : null;
  } catch {
    return null;
  }
}

async function insertSuggestionToSupabase(
  payload: SendTelegramPayload,
  trimmed: string,
): Promise<SendTelegramResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Unable to send right now. Please check your connection and try again.',
    };
  }

  const userId = await resolveVerifiedSupabaseUserId();
  const targetMode = payload.targetMode ?? 'general';
  const contextNote = (payload.context ?? '').trim();

  // 1) Try dedicated public.question_suggestions table if present.
  const dedicatedRes = await supabase.from('question_suggestions').insert({
    prompt: trimmed.slice(0, FEEDBACK_MAX_CHARS),
    target_mode: targetMode,
    context: contextNote || null,
    user_id: userId,
  });

  if (!dedicatedRes.error) {
    return {
      ok: true,
      sentAt: new Date().toISOString(),
      channel: 'supabase',
    };
  }

  console.warn('[GoalLine:SuggestQuestion] question_suggestions insert failed:', {
    code: dedicatedRes.error.code,
    message: dedicatedRes.error.message,
    details: dedicatedRes.error.details,
    hint: dedicatedRes.error.hint,
  });

  // 2) Fallback to existing RLS-hardened public.data_reports table:
  //    player_name: 1..100 chars, comment: 3..500 chars, user_id: null or auth.uid()
  const labelSuffix = contextNote ? ` · ${contextNote}` : ` · ${targetMode}`;
  const playerName = `Question Suggestion${labelSuffix}`.slice(0, 100);
  const clampedComment = trimmed.slice(0, 500);

  const primaryReportRes = await supabase.from('data_reports').insert({
    player_id: null,
    player_name: playerName,
    mode: targetMode,
    comment: clampedComment,
    user_id: userId,
  });

  if (!primaryReportRes.error) {
    return {
      ok: true,
      sentAt: new Date().toISOString(),
      channel: 'supabase',
    };
  }

  console.warn('[GoalLine:SuggestQuestion] data_reports insert failed:', {
    code: primaryReportRes.error.code,
    message: primaryReportRes.error.message,
    details: primaryReportRes.error.details,
    hint: primaryReportRes.error.hint,
  });

  // 3) If mode violates a CHECK constraint (23514), retry once with a known allowed mode string.
  if (primaryReportRes.error.code === '23514') {
    const retryRes = await supabase.from('data_reports').insert({
      player_id: null,
      player_name: playerName,
      mode: 'higher_lower',
      comment: clampedComment,
      user_id: userId,
    });
    if (!retryRes.error) {
      return {
        ok: true,
        sentAt: new Date().toISOString(),
        channel: 'supabase',
      };
    }
    console.error('[GoalLine:SuggestQuestion] data_reports retry failed:', {
      code: retryRes.error.code,
      message: retryRes.error.message,
      details: retryRes.error.details,
      hint: retryRes.error.hint,
    });
    return {
      ok: false,
      error: retryRes.error.message || 'Unable to send right now. Please try again.',
    };
  }

  return {
    ok: false,
    error:
      primaryReportRes.error.message ||
      'Unable to send right now. Please check your connection and try again.',
  };
}

/**
 * Submits a Question Suggestion from post-match modals.
 * Tries the /api/feedback server route first; if unavailable (e.g. static Vercel deploy
 * without server proxy or missing Telegram secrets), persists directly to Supabase
 * (public.question_suggestions or RLS-validated public.data_reports) safely for both
 * authenticated users and guests.
 */
export async function submitQuestionSuggestion(
  payload: Omit<SendTelegramPayload, 'type'>,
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

  const fullPayload: SendTelegramPayload = { ...payload, type: 'question' };
  const apiResult = await sendToTelegram(fullPayload);
  if (apiResult.ok) {
    return apiResult;
  }

  // Respect explicit rate limits from server proxy.
  if (typeof apiResult.retryAfterSeconds === 'number' && apiResult.retryAfterSeconds > 0) {
    return apiResult;
  }

  const supabaseResult = await insertSuggestionToSupabase(fullPayload, trimmed);
  if (supabaseResult.ok) {
    setFeedbackCooldownSeconds(FEEDBACK_COOLDOWN_SEC);
  }
  return supabaseResult;
}
