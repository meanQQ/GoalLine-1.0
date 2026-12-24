import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bug,
  Check,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { type FeedbackTargetMode, saveModeReportSubmission } from '../utils/storage';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  getRemainingFeedbackCooldownSec,
  sendToTelegram,
} from '../utils/telegramFeedback';

export type ReportableModeName =
  | 'Daily Quiz'
  | 'Rare Call'
  | 'True or False'
  | 'Chronology'
  | 'Club Trail'
  | 'Career Trail'
  | 'Mystery Player'
  | 'Transfer Chain'
  | 'Higher or Lower'
  | 'Higher or Lower: Stats'
  | 'Higher or Lower: Off-Pitch'
  | 'Higher or Lower: Transfers'
  | 'Higher or Lower: Mix';

export const REPORT_MODE_KEY_BY_NAME: Record<ReportableModeName, FeedbackTargetMode> = {
  'Daily Quiz': 'daily_quiz',
  'Rare Call': 'rare_call',
  'True or False': 'true_false',
  Chronology: 'chronology',
  'Club Trail': 'club_trail',
  'Career Trail': 'career_trail',
  'Mystery Player': 'mystery_player',
  'Transfer Chain': 'transfer_chain',
  'Higher or Lower': 'higher_lower',
  'Higher or Lower: Stats': 'higher_lower',
  'Higher or Lower: Off-Pitch': 'higher_lower',
  'Higher or Lower: Transfers': 'higher_lower',
  'Higher or Lower: Mix': 'higher_lower',
};

interface ReportIssueTriggerButtonProps {
  onClick: () => void;
  compact?: boolean;
  reportOnly?: boolean;
}

export const ReportIssueTriggerButton: React.FC<ReportIssueTriggerButtonProps> = ({
  onClick,
  compact = false,
  reportOnly = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] text-xs font-medium text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
      compact ? 'px-3 py-2 min-h-[44px]' : 'px-3.5 py-2.5 min-h-[44px]'
    }`}
  >
    <Flag className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
    <span>{reportOnly ? 'Report Error' : 'Submit Question / Report Error'}</span>
  </button>
);

interface ReportIssueModalProps {
  isOpen: boolean;
  modeName: ReportableModeName;
  contextNote?: string;
  reportOnly?: boolean;
  defaultType?: 'question' | 'bug';
  onClose: () => void;
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  isOpen,
  modeName,
  contextNote,
  reportOnly = false,
  defaultType,
  onClose,
}) => {
  const [submissionType, setSubmissionType] = useState<'question' | 'bug'>(() =>
    reportOnly ? 'bug' : (defaultType ?? 'question'),
  );
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [cooldownSec, setCooldownSec] = useState<number>(() =>
    getRemainingFeedbackCooldownSec(),
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const onCloseRef = useRef(onClose);
  const statusRef = useRef(status);
  const wasOpenRef = useRef(false);

  onCloseRef.current = onClose;
  statusRef.current = status;

  // Initialize modal state strictly on open transition so parent timer ticks never wipe status
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      setStatus('idle');
      setStatusMessage('');
      setSubmissionType(reportOnly ? 'bug' : (defaultType ?? 'question'));
      setCooldownSec(getRemainingFeedbackCooldownSec());
      if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
        requestAnimationFrame(() => textareaRef.current?.focus());
      }
    }
  }, [isOpen, reportOnly, defaultType]);

  // Enforce Report Error mode whenever reportOnly is enabled while open
  useEffect(() => {
    if (isOpen && reportOnly && submissionType !== 'bug') {
      setSubmissionType('bug');
    }
  }, [isOpen, reportOnly, submissionType]);

  // Escape key closes modal unless a Telegram request is currently in flight
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (statusRef.current === 'sending') return;
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Live cooldown countdown while modal is open
  useEffect(() => {
    if (!isOpen || cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec(getRemainingFeedbackCooldownSec());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, cooldownSec]);

  if (!isOpen) return null;

  const activeType: 'question' | 'bug' = reportOnly ? 'bug' : submissionType;
  const visibleContextNote = reportOnly ? undefined : contextNote;
  const trimmedLength = message.trim().length;
  const targetMode = REPORT_MODE_KEY_BY_NAME[modeName];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;

    if (trimmedLength < FEEDBACK_MIN_CHARS) {
      setStatus('error');
      setStatusMessage(
        `Please enter at least ${FEEDBACK_MIN_CHARS} characters before submitting.`,
      );
      return;
    }

    const activeCooldown = getRemainingFeedbackCooldownSec();
    if (activeCooldown > 0) {
      setCooldownSec(activeCooldown);
      setStatus('error');
      setStatusMessage(
        `Please wait ${activeCooldown}s before sending another submission.`,
      );
      return;
    }

    setStatus('sending');
    setStatusMessage('');

    const fullContext = visibleContextNote ? `${modeName} · ${visibleContextNote}` : modeName;

    const tg = await sendToTelegram({
      type: activeType,
      message,
      targetMode,
      context: fullContext,
    });

    if (tg.ok) {
      saveModeReportSubmission({
        type: activeType,
        modeName,
        targetMode,
        text: message,
        context: fullContext,
      });
      setMessage('');
      setStatus('sent');
      setStatusMessage(
        activeType === 'question'
          ? `Question suggestion sent to Telegram (${modeName}).`
          : `Error report sent to Telegram (${modeName}).`,
      );
      setCooldownSec(getRemainingFeedbackCooldownSec());
    } else {
      setStatus('error');
      setStatusMessage(tg.error);
      setCooldownSec(getRemainingFeedbackCooldownSec());
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && status !== 'sending') {
          onCloseRef.current();
        }
      }}
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-black/75 px-3 py-3 sm:px-4 sm:py-6 backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-4 sm:p-6 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.92)] space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[rgba(148,163,184,0.14)] pb-3.5">
          <div className="space-y-1 min-w-0">
            <h2
              id="report-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
            >
              {reportOnly ? 'Report Error' : 'Submit Question / Report Error'}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span>Mode tag:</span>
              <span className="font-mono font-semibold text-[#A3E635]">{modeName}</span>
              {visibleContextNote && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#CBD5E1] truncate max-w-[260px]">
                    {visibleContextNote}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={status === 'sending'}
            onClick={() => onCloseRef.current()}
            aria-label="Close modal"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[rgba(148,163,184,0.36)] disabled:opacity-45 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Submission Type Tabs (hidden during active gameplay — Report Error only) */}
        {!reportOnly && (
          <div
            role="tablist"
            aria-label="Submission kind"
            className="grid grid-cols-2 gap-1.5 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeType === 'question'}
              onClick={() => {
                setSubmissionType('question');
                if (status !== 'idle') {
                  setStatus('idle');
                  setStatusMessage('');
                }
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[44px] ${
                activeType === 'question'
                  ? 'bg-[#A3E635] text-[#0B0F17]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span>Submit Question</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeType === 'bug'}
              onClick={() => {
                setSubmissionType('bug');
                if (status !== 'idle') {
                  setStatus('idle');
                  setStatusMessage('');
                }
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[44px] ${
                activeType === 'bug'
                  ? 'bg-[#A3E635] text-[#0B0F17]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Bug className="h-4 w-4 shrink-0" />
              <span>Report Error</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mode-report-textarea"
                className="text-xs font-medium text-[#CBD5E1]"
              >
                {activeType === 'question'
                  ? `Suggest a question or player stat for ${modeName}`
                  : `Describe the stat, answer, or UI error in ${modeName}`}
              </label>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {message.length} / {FEEDBACK_MAX_CHARS}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="mode-report-textarea"
              rows={4}
              maxLength={FEEDBACK_MAX_CHARS}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (status !== 'idle') {
                  setStatus('idle');
                  setStatusMessage('');
                }
              }}
              placeholder={
                activeType === 'question'
                  ? 'Write the prompt, answer, or player stat idea...'
                  : 'Tell us what looked wrong (e.g., player stat, club, or answer wording)...'
              }
              className="w-full rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm leading-relaxed text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none resize-y min-h-[112px]"
            />
          </div>

          {status === 'sent' && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-emerald-300"
            >
              <Check className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {status === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-400/35 bg-red-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-red-200"
            >
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="text-xs text-[#64748B]">
              {cooldownSec > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-mono text-amber-300 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Cooldown · {cooldownSec}s</span>
                </span>
              ) : (
                <span>Sent directly to Telegram</span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={status === 'sending'}
                onClick={() => onCloseRef.current()}
                className="rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-[#F8FAFC] disabled:opacity-45 transition-colors cursor-pointer min-h-[44px]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={
                  status === 'sending' ||
                  cooldownSec > 0 ||
                  trimmedLength < FEEDBACK_MIN_CHARS
                }
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-2 text-xs sm:text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
              >
                {status === 'sending' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : cooldownSec > 0 ? (
                  <>
                    <Clock className="h-4 w-4" />
                    <span>Wait {cooldownSec}s</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Submit</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
