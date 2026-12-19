import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Flag, Loader2, Send, X } from 'lucide-react';
import {
  type DataReportMode,
  submitDataReport,
} from '../services/playersData';

const MODE_DISPLAY_LABELS: Record<DataReportMode, string> = {
  mystery_player: 'Mystery Player',
  club_trail: 'Club Trail',
  career_trail: 'Career Trail',
  higher_lower: 'Higher or Lower',
};

interface ReportWrongDataButtonProps {
  onClick: () => void;
  label?: string;
  iconOnly?: boolean;
  className?: string;
}

export const ReportWrongDataButton: React.FC<ReportWrongDataButtonProps> = ({
  onClick,
  label = 'Report issue',
  iconOnly = false,
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    title="Report wrong data"
    aria-label="Report wrong data"
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17]/70 text-xs font-medium text-[#94A3B8] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
      iconOnly ? 'h-8 w-8' : 'min-h-[36px] px-2.5 py-1.5'
    } ${className}`}
  >
    <Flag className="h-3.5 w-3.5 shrink-0" />
    {!iconOnly && <span className="whitespace-nowrap">{label}</span>}
  </button>
);

interface DataReportModalProps {
  isOpen: boolean;
  playerId?: string | null;
  playerName: string;
  mode: DataReportMode;
  onSuccess: (message: string) => void;
  onClose: () => void;
}

export const DataReportModal: React.FC<DataReportModalProps> = ({
  isOpen,
  playerId,
  playerName,
  mode,
  onSuccess,
  onClose,
}) => {
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setComment('');
    setErrorMessage(null);
    setSubmitting(false);
    const timer = setTimeout(() => textareaRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, [isOpen, playerId, playerName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const trimmed = comment.trim();
  const canSubmit = !submitting && trimmed.length >= 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setErrorMessage(null);

    const res = await submitDataReport({
      playerId,
      playerName,
      mode,
      comment: trimmed,
    });

    setSubmitting(false);

    if (res.ok) {
      setComment('');
      onSuccess(`Report submitted for ${playerName}. Thanks for helping keep GoalLine accurate!`);
      onClose();
    } else {
      setErrorMessage(res.error ?? 'Could not submit report. Please try again.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-report-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-5 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2
              id="data-report-modal-title"
              className="font-display text-lg font-bold text-[#F8FAFC]"
            >
              Report wrong data
            </h2>
            <p className="text-xs text-[#94A3B8] truncate">
              <span className="font-semibold text-[#CBD5E1]">{playerName}</span> ·{' '}
              <span className="font-mono text-[#A3E635]">{MODE_DISPLAY_LABELS[mode]}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close report modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-45 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="data-report-comment"
              className="sr-only"
            >
              What is wrong with this record?
            </label>
            <textarea
              ref={textareaRef}
              id="data-report-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Outdated club, wrong stat, missing player..."
              className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none resize-none"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
              <span>Saved to data review queue</span>
              <span className="tabular-nums">{comment.length}/500</span>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs text-red-200"
            >
              <AlertCircle className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] disabled:opacity-45 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Submit</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DataReportToastProps {
  message: string | null;
  onDismiss: () => void;
}

export const DataReportToast: React.FC<DataReportToastProps> = ({
  message,
  onDismiss,
}) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 3200);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#131A26] px-4 py-2.5 text-xs sm:text-sm font-medium text-emerald-200 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.85)]"
    >
      <Check className="h-4 w-4 text-[#A3E635] shrink-0" />
      <span>{message}</span>
    </div>
  );
};
