import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, X } from 'lucide-react';
import type { ShareCopyDebugMeta } from '../utils/share';

interface CopyFallbackModalProps {
  isOpen: boolean;
  text: string;
  errorReason: string | null;
  debugMeta?: ShareCopyDebugMeta;
  onClose: () => void;
}

export const CopyFallbackModal: React.FC<CopyFallbackModalProps> = ({
  isOpen,
  text,
  errorReason,
  debugMeta,
  onClose,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [manualCopied, setManualCopied] = useState(false);
  const showDebug = import.meta.env.VITE_DEBUG_MODES === 'true';

  useEffect(() => {
    if (!isOpen) {
      setManualCopied(false);
      return;
    }
    const timer = setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.select();
        textareaRef.current.setSelectionRange(0, textareaRef.current.value.length);
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectAndRetryCopy = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    el.select();
    el.setSelectionRange(0, el.value.length);
    try {
      if (document.execCommand('copy')) {
        setManualCopied(true);
        setTimeout(() => setManualCopied(false), 2000);
      }
    } catch {
      // User can press Ctrl/Cmd+C directly since text is highlighted
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="copy-fallback-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] p-5 sm:p-6 space-y-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="copy-fallback-title"
              className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
            >
              Copy Match Result
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Select the text below and copy it manually (Ctrl/Cmd + C).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close copy dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorReason && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <AlertCircle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>{errorReason}</span>
          </div>
        )}

        <textarea
          ref={textareaRef}
          readOnly
          value={text}
          rows={6}
          onFocus={(e) => {
            e.currentTarget.select();
          }}
          className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] p-3.5 font-mono text-xs leading-relaxed text-[#F8FAFC] focus:border-[#A3E635] focus:outline-none resize-none"
        />

        {showDebug && debugMeta && (
          <div className="rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/75 px-3 py-2 font-mono text-[11px] text-[#94A3B8] break-all">
            mode={debugMeta.modeSlug} · score={debugMeta.score ?? '—'}/{debugMeta.maxScore ?? '—'} ·
            auth={debugMeta.authState} · src={debugMeta.historySource} · ts={debugMeta.timestamp}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleSelectAndRetryCopy}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-2 text-xs sm:text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer"
          >
            {manualCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{manualCopied ? 'Selected & Copied' : 'Select All & Copy'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#192232] px-4 py-2 text-xs sm:text-sm font-medium text-[#F8FAFC] hover:border-[rgba(148,163,184,0.4)] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
