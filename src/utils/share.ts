import type { GameMode, RankTitle, RoundRecord } from '../types/game';

export const SITE_URL = 'https://playgoalline.vercel.app';

export const MODE_SHARE_EMOJIS: Record<string, string> = {
  rare_call: '💎',
  chronology: '⏳',
  club_trail: '🛡️',
  career_trail: '🧭',
  true_false: '⚖️',
  daily_quiz: '📅',
  mystery_player: '🕵️',
  transfer_chain: '🔁',
  higher_lower: '↕️',
};

const DAILY_EPOCH_UTC_MS = Date.UTC(2026, 0, 1);

export function getDailyChallengeNumber(dateKey?: string): number | null {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return null;
  const utcMs = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((utcMs - DAILY_EPOCH_UTC_MS) / (24 * 60 * 60 * 1000));
  return Math.max(1, diffDays + 1);
}

export function formatCompactShareCard(params: {
  modeName: string;
  modeEmoji: string;
  dailyDateKey?: string | null;
  scoreLabel: string;
  rankOrPercentile?: string | null;
  emojiRow: string;
}): string {
  const dailyNum = params.dailyDateKey ? getDailyChallengeNumber(params.dailyDateKey) : null;
  const headerSuffix = dailyNum ? ` #${dailyNum}` : '';
  const line1 = `GoalLine · ${params.modeName}${headerSuffix} ${params.modeEmoji}`.trim();
  const line2 = params.rankOrPercentile?.trim()
    ? `${params.scoreLabel} · ${params.rankOrPercentile.trim()}`
    : params.scoreLabel;
  const line4 = params.emojiRow.trim() || '⬛';

  return [line1, line2, '', line4, '', SITE_URL].join('\n');
}

export function mapRoundRecordToShareEmoji(
  mode: GameMode | 'daily_quiz',
  record: RoundRecord,
): string {
  const { grade, question } = record;
  const roundType = question.type;

  // Rare Call: 💎 ultra-rare/high pts, ⚽ solid pick, 🟨 safe/low pts, ⬛ miss/0 pts
  if (mode === 'rare_call' || roundType === 'rare_call') {
    if (!grade.isCorrect || grade.pointsEarned <= 0 || grade.rarityTier === 'Timeout') {
      return '⬛';
    }
    if (
      grade.rarityTier === 'GOAT' ||
      grade.rarityTier === 'Worldie' ||
      grade.pointsEarned >= 160 ||
      (grade.distanceMeters ?? 0) >= 80
    ) {
      return '💎';
    }
    if (
      grade.rarityTier === 'Rare' ||
      grade.pointsEarned >= 110 ||
      (grade.distanceMeters ?? 0) >= 55
    ) {
      return '⚽';
    }
    return '🟨';
  }

  // Club Trail / Career Trail: ⚽ nailed early, 🟩 solved later, 🟨 late/hint used, 🟥 missed
  if (
    mode === 'club_trail' ||
    mode === 'career_trail' ||
    roundType === 'club_trail' ||
    roundType === 'career_trail'
  ) {
    if (!grade.isCorrect || grade.pointsEarned <= 0) {
      return '🟥';
    }
    if (grade.pointsEarned >= 200) {
      return '⚽';
    }
    if (grade.pointsEarned >= 150) {
      return '🟩';
    }
    return '🟨';
  }

  // Chronology: 🟩 exact order, 🟨 partial, 🟥 wrong
  if (mode === 'chronology' || roundType === 'chronology') {
    if (grade.isCorrect) return '🟩';
    if (grade.isPartial || grade.pointsEarned > 0) return '🟨';
    return '🟥';
  }

  // True or False / Football IQ / Stat Comparison / fallback
  if (grade.isCorrect) return '⚽';
  if (grade.isPartial || grade.pointsEarned > 0) return '🟨';
  return '🟥';
}

export function formatTransferChainShareText(params: {
  dateKey: string;
  results: ReadonlyArray<{ isCorrect: boolean; usedHint: boolean }>;
  totalScore: number;
  maxScore: number;
  rank: RankTitle;
}): string {
  const emojiRow = params.results
    .map((r) => {
      if (!r.isCorrect) return '🟥';
      return r.usedHint ? '🟨' : '⚽';
    })
    .join('');

  return formatCompactShareCard({
    modeName: 'Transfer Chain',
    modeEmoji: MODE_SHARE_EMOJIS.transfer_chain,
    dailyDateKey: params.dateKey,
    scoreLabel: `${params.totalScore.toLocaleString('en-US')}/${params.maxScore.toLocaleString('en-US')} pts`,
    rankOrPercentile: params.rank,
    emojiRow,
  });
}

export function formatHigherLowerShareText(params: {
  variantTitle?: string;
  results: ReadonlyArray<{ isCorrect: boolean; isTie?: boolean }>;
  scoreCount: number;
  totalRounds: number;
  rank: RankTitle;
}): string {
  const emojiRow = params.results
    .map((r) => {
      if (r.isTie) return '🟨';
      return r.isCorrect ? '⚽' : '🟥';
    })
    .join('');

  const modeName = params.variantTitle?.trim()
    ? `Higher or Lower (${params.variantTitle.trim()})`
    : 'Higher or Lower';

  return formatCompactShareCard({
    modeName,
    modeEmoji: MODE_SHARE_EMOJIS.higher_lower,
    scoreLabel: `${params.scoreCount}/${params.totalRounds}`,
    rankOrPercentile: params.rank,
    emojiRow,
  });
}

export interface ShareCopyDebugMeta {
  modeSlug: string;
  score?: number;
  maxScore?: number;
  result?: string;
  timestamp: string;
  authState: 'user' | 'guest' | 'none';
  historySource: 'supabase+local' | 'local_storage' | 'guest_memory' | 'live_match' | 'unknown';
  shareUrl: string;
}

export interface ClipboardCopyResult {
  ok: boolean;
  method: 'clipboard_api' | 'exec_command' | 'none';
  errorReason?: string;
  payload: string;
  debugMeta?: ShareCopyDebugMeta;
}

export function normalizeShareModeSlug(modeSlug: string, isDailyMatch?: boolean): string {
  if (isDailyMatch) return 'daily_quiz';
  const clean = modeSlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || 'rare_call';
}

export function buildCanonicalModeUrl(
  modeSlug: string,
  options?: { isDailyMatch?: boolean; playerUsername?: string },
): string {
  const cleanUsername = options?.playerUsername?.trim();
  if (cleanUsername) {
    return `${SITE_URL}/player/${encodeURIComponent(cleanUsername)}`;
  }
  const slug = normalizeShareModeSlug(modeSlug, options?.isDailyMatch);
  return `${SITE_URL}/?mode=${encodeURIComponent(slug)}`;
}

export function sanitizeCanonicalShareUrl(
  candidateUrl: string | undefined,
  fallbackModeSlug: string,
  options?: { isDailyMatch?: boolean; playerUsername?: string },
): string {
  const trimmed = (candidateUrl ?? '').trim();
  if (trimmed === SITE_URL || trimmed.startsWith(`${SITE_URL}/`)) {
    return trimmed;
  }
  return buildCanonicalModeUrl(fallbackModeSlug, options);
}

function classifyClipboardError(err: unknown): string {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return 'Insecure context: clipboard access requires HTTPS.';
  }
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
      return 'Permission denied: browser or preview frame blocked clipboard access.';
    }
    return `${err.name}: ${err.message || 'Clipboard write failed.'}`;
  }
  if (err instanceof Error) {
    const lower = err.message.toLowerCase();
    if (lower.includes('permission') || lower.includes('denied') || lower.includes('notallowed')) {
      return 'Permission denied: browser or preview frame blocked clipboard access.';
    }
    return err.message;
  }
  return 'Clipboard write rejected by browser.';
}

export async function copyShareTextWithDiagnostics(
  text: string,
  debugMeta?: ShareCopyDebugMeta,
): Promise<ClipboardCopyResult> {
  if (!text || text.trim().length === 0) {
    const errorReason = 'Empty payload: nothing available to copy.';
    console.warn('[GoalLine:CopyResults] Aborted copy', {
      ok: false,
      method: 'none',
      errorReason,
      debugMeta,
    });
    return {
      ok: false,
      method: 'none',
      errorReason,
      payload: '',
      debugMeta,
    };
  }

  let primaryError: string | undefined;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      console.info('[GoalLine:CopyResults] Copied via Clipboard API', {
        ok: true,
        method: 'clipboard_api',
        length: text.length,
        debugMeta,
      });
      return {
        ok: true,
        method: 'clipboard_api',
        payload: text,
        debugMeta,
      };
    } catch (err) {
      primaryError = classifyClipboardError(err);
    }
  } else {
    primaryError =
      typeof window !== 'undefined' && window.isSecureContext === false
        ? 'Insecure context: navigator.clipboard requires HTTPS.'
        : 'Clipboard API unavailable in this browser.';
  }

  if (typeof document !== 'undefined' && document.body) {
    let textarea: HTMLTextAreaElement | null = null;
    try {
      textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '0';
      textarea.style.left = '0';
      textarea.style.width = '2em';
      textarea.style.height = '2em';
      textarea.style.padding = '0';
      textarea.style.border = 'none';
      textarea.style.outline = 'none';
      textarea.style.boxShadow = 'none';
      textarea.style.background = 'transparent';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const execOk = document.execCommand('copy');
      if (execOk) {
        console.info('[GoalLine:CopyResults] Copied via execCommand fallback', {
          ok: true,
          method: 'exec_command',
          primaryError,
          length: text.length,
          debugMeta,
        });
        return {
          ok: true,
          method: 'exec_command',
          payload: text,
          debugMeta,
        };
      }
      primaryError = primaryError ?? 'Fallback execCommand("copy") returned false.';
    } catch (fallbackErr) {
      primaryError =
        primaryError ?? `Fallback copy failed: ${classifyClipboardError(fallbackErr)}`;
    } finally {
      if (textarea && textarea.parentNode) {
        textarea.parentNode.removeChild(textarea);
      }
    }
  }

  const finalError =
    primaryError || 'Unable to access clipboard automatically. Select and copy the result below.';

  console.warn('[GoalLine:CopyResults] Clipboard copy failed', {
    ok: false,
    method: 'none',
    errorReason: finalError,
    debugMeta,
  });

  return {
    ok: false,
    method: 'none',
    errorReason: finalError,
    payload: text,
    debugMeta,
  };
}
