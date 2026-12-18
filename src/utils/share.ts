export const SITE_URL = 'https://playgoalline.vercel.app';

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
