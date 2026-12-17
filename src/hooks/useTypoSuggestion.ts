import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeName } from '../utils/instantGrader';
import { soundFX } from '../utils/sound';

export type TypoEvaluationResult<T> =
  | { kind: 'exact'; canonical: string; payload: T }
  | { kind: 'suggestion'; suggestedText: string; payload: T; distance?: number }
  | { kind: 'none' };

export interface PendingTypoSuggestion<T> {
  typed: string;
  suggestedText: string;
  payload: T;
}

export interface TimeoutDraftResolution<T> {
  resolved: boolean;
  canonical?: string;
  payload?: T;
  autoCorrectedFrom?: string;
}

export interface UseTypoSuggestionOptions<T> {
  /** Resets input and pending suggestion automatically when the active round changes. */
  roundKey: string;
  /** Disables submission while grading, locked, or round ended. */
  disabled?: boolean;
  /** Evaluates normalized user text against the mode's candidate pool (round answers or full entity dictionary). */
  evaluate: (input: string) => TypoEvaluationResult<T>;
  /** Called immediately on an exact/alias match or after second-submit confirmation of a typo suggestion. */
  onConfirm: (
    canonical: string,
    payload: T,
    meta: { confirmedSuggestion: boolean },
  ) => void;
  /** Called when submitted text neither matches an entity nor qualifies as a close typo. */
  onUnmatched?: (typed: string) => void;
  /** Optional callback triggered whenever the user edits the input value. */
  onInputChange?: (nextValue: string) => void;
}

/**
 * Default text-input typo suggestion & confirmation hook for GoalLine.
 * Handles exact pass-through, 1–2 edit typo pausing with second-submit confirmation,
 * automatic cleanup on edit or round switch, and buzzer/timeout near-match rescue.
 */
export function useTypoSuggestion<T>({
  roundKey,
  disabled = false,
  evaluate,
  onConfirm,
  onUnmatched,
  onInputChange,
}: UseTypoSuggestionOptions<T>) {
  const [value, setValueState] = useState('');
  const [pendingSuggestion, setPendingSuggestion] =
    useState<PendingTypoSuggestion<T> | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef('');

  useEffect(() => {
    valueRef.current = '';
    setValueState('');
    setPendingSuggestion(null);
  }, [roundKey]);

  const setValue = useCallback(
    (nextValue: string) => {
      valueRef.current = nextValue;
      setValueState(nextValue);
      setPendingSuggestion(null);
      onInputChange?.(nextValue);
    },
    [onInputChange],
  );

  const clearPendingSuggestion = useCallback(() => {
    setPendingSuggestion(null);
  }, []);

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const confirmSuggestion = useCallback(() => {
    if (disabled || !pendingSuggestion) return;
    const confirmed = pendingSuggestion;
    setPendingSuggestion(null);
    onConfirm(confirmed.suggestedText, confirmed.payload, {
      confirmedSuggestion: true,
    });
  }, [disabled, pendingSuggestion, onConfirm]);

  const submit = useCallback(
    (overrideText?: string) => {
      if (disabled) return;
      const cleaned = (overrideText ?? valueRef.current).trim();
      if (!cleaned) return;

      // Second Enter / submit on unchanged typo text confirms the suggested entity
      if (
        pendingSuggestion &&
        normalizeName(pendingSuggestion.typed) === normalizeName(cleaned)
      ) {
        const confirmed = pendingSuggestion;
        setPendingSuggestion(null);
        onConfirm(confirmed.suggestedText, confirmed.payload, {
          confirmedSuggestion: true,
        });
        return;
      }

      const evaluation = evaluate(cleaned);
      if (evaluation.kind === 'exact') {
        setPendingSuggestion(null);
        onConfirm(evaluation.canonical, evaluation.payload, {
          confirmedSuggestion: false,
        });
        return;
      }

      if (evaluation.kind === 'suggestion') {
        soundFX.playTap();
        setPendingSuggestion({
          typed: cleaned,
          suggestedText: evaluation.suggestedText,
          payload: evaluation.payload,
        });
        focusInput();
        return;
      }

      setPendingSuggestion(null);
      onUnmatched?.(cleaned);
    },
    [disabled, pendingSuggestion, evaluate, onConfirm, onUnmatched, focusInput],
  );

  const resolveOnTimeout = useCallback(
    (overrideText?: string): TimeoutDraftResolution<T> => {
      const draft = (overrideText ?? inputRef.current?.value ?? valueRef.current).trim();
      if (!draft) return { resolved: false };

      const evaluation = evaluate(draft);
      if (evaluation.kind === 'exact') {
        setPendingSuggestion(null);
        return {
          resolved: true,
          canonical: evaluation.canonical,
          payload: evaluation.payload,
        };
      }
      if (evaluation.kind === 'suggestion') {
        setPendingSuggestion(null);
        return {
          resolved: true,
          canonical: evaluation.suggestedText,
          payload: evaluation.payload,
          autoCorrectedFrom: draft,
        };
      }
      return { resolved: false };
    },
    [evaluate],
  );

  return {
    value,
    setValue,
    valueRef,
    inputRef,
    pendingSuggestion,
    clearPendingSuggestion,
    confirmSuggestion,
    submit,
    resolveOnTimeout,
    focusInput,
  };
}
