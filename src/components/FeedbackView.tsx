import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bug,
  Check,
  ChevronDown,
  Clock,
  HelpCircle,
  Lightbulb,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import type { GameMode } from '../types/game';
import { triggerContactEmail } from '../utils/contactEmail';
import type { FeedbackTargetMode } from '../utils/storage';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  type FeedbackType,
  getRemainingFeedbackCooldownSec,
  sendToTelegram,
} from '../utils/telegramFeedback';

interface FeedbackViewProps {
  selectedMode?: GameMode;
  previousContext: string;
  onBackHome: () => void;
}

interface TypeConfig {
  id: FeedbackType;
  label: string;
  heading: string;
  description: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TYPE_CONFIGS: TypeConfig[] = [
  {
    id: 'bug',
    label: 'Bug',
    heading: 'Report a Bug',
    description: 'Flag broken timers, scoring glitches, audio hiccups, or layout issues.',
    placeholder:
      'What happened, what mode/round were you playing, and what did you expect instead?',
    icon: Bug,
  },
  {
    id: 'suggestion',
    label: 'Suggestion',
    heading: 'Feature / UX Idea',
    description: 'Pitch new mini-games, UI refinements, or broadcast touches for GoalLine.',
    placeholder:
      'Describe your feature or UX idea and how it would improve matchday play...',
    icon: Lightbulb,
  },
  {
    id: 'question',
    label: 'Question',
    heading: 'Submit a Question',
    description:
      'Send a football trivia prompt, rare pick, or Club/Career Trail puzzle for future decks.',
    placeholder:
      'Write the question or prompt, plus the correct answer (and rare picks or clues if applicable)...',
    icon: HelpCircle,
  },
];

const FEEDBACK_CATEGORY_OPTIONS: Array<{ value: FeedbackTargetMode; label: string }> = [
  { value: 'daily_quiz', label: 'Daily Quiz' },
  { value: 'rare_call', label: 'Rare Call' },
  { value: 'chronology', label: 'Chronology' },
  { value: 'true_false', label: 'True or False' },
  { value: 'club_trail', label: 'Club Trail' },
  { value: 'career_trail', label: 'Career Trail' },
  { value: 'mystery_player', label: 'Mystery Player' },
  { value: 'transfer_chain', label: 'Transfer Chain' },
  { value: 'higher_lower', label: 'Higher or Lower' },
  { value: 'profile_account', label: 'Profile / Account' },
  { value: 'ui_mobile', label: 'UI / Mobile' },
  { value: 'general', label: 'General / Other' },
];

function resolveInitialFeedbackCategory(
  selectedMode: GameMode | undefined,
  previousContext: string,
): FeedbackTargetMode {
  const normalizedCtx = previousContext.trim().toLowerCase();
  if (normalizedCtx === 'mystery player') return 'mystery_player';
  if (normalizedCtx === 'transfer chain') return 'transfer_chain';
  if (normalizedCtx === 'higher or lower') return 'higher_lower';
  if (normalizedCtx === 'player profile') return 'profile_account';

  if (
    selectedMode &&
    FEEDBACK_CATEGORY_OPTIONS.some((opt) => opt.value === selectedMode)
  ) {
    return selectedMode;
  }

  return 'general';
}

export const FeedbackView: React.FC<FeedbackViewProps> = ({
  selectedMode,
  previousContext,
  onBackHome,
}) => {
  const [activeType, setActiveType] = useState<FeedbackType>('bug');
  const [selectedCategory, setSelectedCategory] = useState<FeedbackTargetMode>(() =>
    resolveInitialFeedbackCategory(selectedMode, previousContext),
  );
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [cooldownSec, setCooldownSec] = useState<number>(() =>
    getRemainingFeedbackCooldownSec(),
  );
  const [emailCopied, setEmailCopied] = useState(false);
  const emailToastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (emailToastTimerRef.current) clearTimeout(emailToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec(getRemainingFeedbackCooldownSec());
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  const activeConfig =
    TYPE_CONFIGS.find((cfg) => cfg.id === activeType) ?? TYPE_CONFIGS[0];

  const selectedCategoryLabel =
    FEEDBACK_CATEGORY_OPTIONS.find((opt) => opt.value === selectedCategory)?.label ??
    'General / Other';

  const trimmedLength = message.trim().length;
  const canSubmit =
    status !== 'sending' &&
    cooldownSec <= 0 &&
    trimmedLength >= FEEDBACK_MIN_CHARS &&
    trimmedLength <= FEEDBACK_MAX_CHARS;

  const handleSelectType = (nextType: FeedbackType) => {
    setActiveType(nextType);
    if (status === 'sent' || status === 'error') {
      setStatus('idle');
      setStatusMessage('');
    }
  };

  const handleDirectEmail = async () => {
    const draftBody = [
      `Submission Type: ${activeConfig.label}`,
      `Category / Mode: ${selectedCategoryLabel}`,
      '',
      message.trim() || '(Describe your feedback here)',
    ].join('\n');

    const { copied } = await triggerContactEmail(
      `GoalLine — ${activeConfig.heading} [${selectedCategoryLabel}]`,
      draftBody,
    );
    if (emailToastTimerRef.current) clearTimeout(emailToastTimerRef.current);
    setEmailCopied(copied);
    if (copied) {
      emailToastTimerRef.current = setTimeout(() => {
        setEmailCopied(false);
        emailToastTimerRef.current = null;
      }, 2600);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;

    if (trimmedLength < FEEDBACK_MIN_CHARS) {
      setStatus('error');
      setStatusMessage(
        `Please write at least ${FEEDBACK_MIN_CHARS} characters before submitting.`,
      );
      return;
    }

    if (cooldownSec > 0) {
      setStatus('error');
      setStatusMessage(`Please wait ${cooldownSec}s before sending another submission.`);
      return;
    }

    setStatus('sending');
    setStatusMessage('Sending...');

    const result = await sendToTelegram({
      type: activeType,
      message,
      targetMode: selectedCategory,
      context: `Category: ${selectedCategoryLabel} · Page: ${previousContext}`,
    });

    if (result.ok) {
      setStatus('sent');
      setStatusMessage('Feedback sent! Thank you.');
      setMessage('');
      setCooldownSec(getRemainingFeedbackCooldownSec());
    } else {
      setStatus('error');
      setStatusMessage(result.error);
      setCooldownSec(getRemainingFeedbackCooldownSec());
    }
  };

  return (
    <main className="mx-auto max-w-[780px] px-4 pb-16 pt-5 sm:px-8 sm:pt-9 space-y-6">
      <div className="space-y-1">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer mb-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Matchday Hub</span>
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
          Feedback &amp; Submissions
        </h1>
        <p className="text-sm text-[#94A3B8]">
          Send bug reports, feature ideas, or new trivia questions straight to the GoalLine touchline desk.
        </p>
      </div>

      <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-7 space-y-6">
        {/* Segmented Type Selector */}
        <div
          role="tablist"
          aria-label="Submission type"
          className="grid grid-cols-3 gap-1.5 sm:gap-2 rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-1.5"
        >
          {TYPE_CONFIGS.map((cfg) => {
            const Icon = cfg.icon;
            const isSelected = activeType === cfg.id;
            return (
              <button
                key={cfg.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectType(cfg.id)}
                className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-2 sm:px-3 py-2.5 text-[11px] sm:text-sm font-semibold transition-all cursor-pointer min-h-[44px] ${
                  isSelected
                    ? 'bg-[#A3E635] text-[#0B0F17] shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#131A26]/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Type Heading + Category / Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3.5 border-b border-[rgba(148,163,184,0.12)] pb-4">
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              {activeConfig.heading}
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">{activeConfig.description}</p>
          </div>

          <div className="w-full sm:w-56 shrink-0 space-y-1">
            <label
              htmlFor="feedback-category-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]"
            >
              Category / Mode
            </label>
            <div className="relative">
              <select
                id="feedback-category-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as FeedbackTargetMode)}
                className="w-full appearance-none rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-3.5 pr-9 text-base sm:text-xs font-medium text-[#F8FAFC] hover:border-[rgba(148,163,184,0.4)] focus:border-[#A3E635] focus:outline-none min-h-[44px] cursor-pointer transition-colors"
              >
                {FEEDBACK_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0B0F17] text-[#F8FAFC]">
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Submission Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="feedback-message-input"
                className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]"
              >
                {activeType === 'bug'
                  ? 'Bug Details'
                  : activeType === 'suggestion'
                    ? 'Your Idea'
                    : 'Question & Answer Details'}
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  message.length >= FEEDBACK_MAX_CHARS
                    ? 'text-amber-400'
                    : 'text-[#64748B]'
                }`}
              >
                {message.length} / {FEEDBACK_MAX_CHARS}
              </span>
            </div>

            <textarea
              id="feedback-message-input"
              rows={5}
              maxLength={FEEDBACK_MAX_CHARS}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (status === 'sent' || status === 'error') {
                  setStatus('idle');
                  setStatusMessage('');
                }
              }}
              placeholder={activeConfig.placeholder}
              className="w-full rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] px-3.5 py-3 sm:px-4 text-base sm:text-sm leading-relaxed text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none resize-y min-h-[136px]"
            />
          </div>

          {/* Feedback Status Banner */}
          {status === 'sent' && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300"
            >
              <Check className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {status === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-[#64748B]">
              {cooldownSec > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-mono text-amber-300 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Cooldown active · {cooldownSec}s</span>
                </span>
              ) : (
                <span>Minimum {FEEDBACK_MIN_CHARS} characters</span>
              )}
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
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
                  <span>Send Feedback</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(148,163,184,0.12)] pt-4">
          <p className="text-xs text-[#94A3B8]">
            Prefer your own inbox? Open a pre-filled draft or copy our address in one click.
          </p>

          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2.5">
            {emailCopied && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#A3E635]/40 bg-[#0B0F17] px-2.5 py-1 text-xs font-medium text-[#A3E635] whitespace-nowrap shrink-0"
              >
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>Email copied!</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleDirectEmail}
              className="w-full sm:w-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>Email directly</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
