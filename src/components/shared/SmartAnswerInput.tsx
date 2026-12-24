import React, { useEffect } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { PendingTypoSuggestion } from '../../hooks/useTypoSuggestion';

export interface SmartAnswerInputProps<T> {
  inputId: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  pendingSuggestion: PendingTypoSuggestion<T> | null;
  onConfirmSuggestion: () => void;
  submitLabel: string;
  confirmLabel: string;
  disabled?: boolean;
  /** 'inline' places submit + optional timer inside a single glassmorphic bar (e.g. Rare Call). 'card' renders a full-width input with action row below (e.g. Club Trail / Career Trail). */
  variant?: 'inline' | 'card';
  /** Optional status/feedback banner rendered above the input when no typo suggestion is active. */
  statusBanner?: React.ReactNode;
  /** Optional element rendered beside the input in 'inline' variant (e.g. shot-clock readout). */
  inlineRightSlot?: React.ReactNode;
  /** Optional progress bar rendered at the bottom edge of the 'inline' input container. */
  inlineBottomSlot?: React.ReactNode;
  /** Optional secondary buttons rendered beside the primary submit button in 'card' variant. */
  secondaryActions?: React.ReactNode;
  /** Toggles shake / error border state on rejected input in 'inline' variant. */
  hasError?: boolean;
  shakeKey?: number;
  /** Optional floating autocomplete dropdown rendered outside the overflow-hidden input container. */
  dropdown?: React.ReactNode;
  inputRole?: React.AriaRole;
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaActiveDescendant?: string;
  onInputKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onInputFocus?: () => void;
  onInputBlur?: () => void;
}

/**
 * GoalLine's default shared text-entry primitive for all current and future text-input modes.
 * Renders the broadcast #0B0F17 / #A3E635 input field and the floating "Did you mean?"
 * ("typed" -> "Suggested") confirmation badge with second-Enter/click confirmation.
 */
export function SmartAnswerInput<T>({
  inputId,
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
  inputRef,
  pendingSuggestion,
  onConfirmSuggestion,
  submitLabel,
  confirmLabel,
  disabled = false,
  variant = 'card',
  statusBanner,
  inlineRightSlot,
  inlineBottomSlot,
  secondaryActions,
  hasError = false,
  shakeKey = 0,
  dropdown,
  inputRole,
  ariaExpanded,
  ariaControls,
  ariaActiveDescendant,
  onInputKeyDown,
  onInputFocus,
  onInputBlur,
}: SmartAnswerInputProps<T>) {
  useEffect(() => {
    if (disabled) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [disabled, inputId, inputRef]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || !value.trim()) return;
    onSubmit();
  };

  const suggestionBadge = pendingSuggestion ? (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#A3E635]/60 bg-[#0B0F17]/95 px-4 py-2.5 text-xs sm:text-sm backdrop-blur-md shadow-[0_12px_36px_-10px_rgba(163,230,53,0.35)]"
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="text-[#94A3B8]">Did you mean</span>
        <span className="font-mono text-[#CBD5E1] line-through decoration-[#94A3B8]/60">
          “{pendingSuggestion.typed}”
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
        <span className="font-display font-bold text-[#A3E635]">
          “{pendingSuggestion.suggestedText}”
        </span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onConfirmSuggestion}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#A3E635]/45 bg-[#A3E635]/12 px-3 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#A3E635]/20 disabled:opacity-50 transition-colors cursor-pointer min-h-[44px] shrink-0"
      >
        <span>Confirm “{pendingSuggestion.suggestedText}”</span>
      </button>
    </div>
  ) : null;

  if (variant === 'inline') {
    return (
      <form onSubmit={handleFormSubmit} className="space-y-2.5">
        {suggestionBadge}
        {!pendingSuggestion && statusBanner}

        <div className="relative z-40">
          <div
            key={shakeKey}
            className={`overflow-hidden rounded-2xl border bg-[#0B0F17]/86 backdrop-blur-md shadow-[0_18px_50px_-10px_rgba(0,0,0,0.88)] transition-colors ${
              hasError
                ? 'animate-shake border-red-500/80'
                : pendingSuggestion
                ? 'border-[#A3E635]/80'
                : 'border-[rgba(148,163,184,0.28)] focus-within:border-[#A3E635]'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5">
              <div className="flex flex-1 items-center gap-2 min-w-0">
                <Search className="ml-2.5 h-4 w-4 text-[#64748B] shrink-0" />
                <label htmlFor={inputId} className="sr-only">
                  {label}
                </label>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="text"
                  role={inputRole}
                  aria-autocomplete={inputRole === 'combobox' ? 'list' : undefined}
                  aria-expanded={ariaExpanded}
                  aria-controls={ariaControls}
                  aria-activedescendant={ariaActiveDescendant}
                  enterKeyHint="send"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={disabled}
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  onKeyDown={onInputKeyDown}
                  onFocus={onInputFocus}
                  onBlur={onInputBlur}
                  placeholder={placeholder}
                  className="w-full min-w-0 bg-transparent px-2 py-3 text-base text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none min-h-[44px]"
                />
                {inlineRightSlot}
              </div>

              <button
                type="submit"
                disabled={disabled || !value.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-6 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] hover:shadow-[0_0_24px_-4px_rgba(163,230,53,0.55)] disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer min-h-[48px] shrink-0 whitespace-nowrap"
              >
                <span>{pendingSuggestion ? confirmLabel : submitLabel}</span>
              </button>
            </div>

            {inlineBottomSlot}
          </div>

          {dropdown}
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-3.5">
      {!pendingSuggestion && statusBanner}
      {suggestionBadge}

      <div>
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          enterKeyHint="send"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border bg-[#0B0F17] px-4 py-3.5 text-base text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors min-h-[48px] ${
            pendingSuggestion
              ? 'border-[#A3E635]/80'
              : 'border-[rgba(148,163,184,0.22)] focus:border-[#A3E635]'
          }`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center rounded-lg bg-[#A3E635] px-6 py-3.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[48px] whitespace-nowrap shrink-0"
        >
          {pendingSuggestion ? confirmLabel : submitLabel}
        </button>

        {secondaryActions}
      </div>
    </form>
  );
}
