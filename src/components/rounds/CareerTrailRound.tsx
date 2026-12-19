import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Eye, Flag, X } from 'lucide-react';
import { getPlayerEntityDictionary } from '../../data/footballDirectory';
import {
  type TypoEvaluationResult,
  useTypoSuggestion,
} from '../../hooks/useTypoSuggestion';
import type { CareerTrailQuestion, GradeResponse } from '../../types/game';
import {
  evaluateCareerTrailInput,
  evaluateEntityDictionaryInput,
  normalizeName,
} from '../../utils/instantGrader';
import { soundFX } from '../../utils/sound';
import {
  DataReportModal,
  DataReportToast,
  ReportWrongDataButton,
} from '../DataReportModal';
import { SmartAnswerInput } from '../shared/SmartAnswerInput';

interface CareerTrailRoundProps {
  question: CareerTrailQuestion;
  grade: GradeResponse | null;
  isSubmitting: boolean;
  onSubmit: (
    submission: { answerText: string; cluesRevealed: number; gaveUp?: boolean },
    answerLabel: string,
  ) => void;
}

const POINTS_BY_CLUE = [200, 150, 100, 50];

export const CareerTrailRound: React.FC<CareerTrailRoundProps> = ({
  question,
  grade,
  isSubmitting,
  onSubmit,
}) => {
  const [cluesRevealed, setCluesRevealed] = useState(1);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
  const [wrongFeedback, setWrongFeedback] = useState<string | null>(null);
  const [dataReportOpen, setDataReportOpen] = useState(false);
  const [reportToast, setReportToast] = useState<string | null>(null);

  const playerDictionary = useMemo(
    () => getPlayerEntityDictionary(question),
    [question],
  );

  useEffect(() => {
    setCluesRevealed(1);
    setWrongGuesses([]);
    setWrongFeedback(null);
  }, [question.id]);

  const availablePoints = POINTS_BY_CLUE[Math.min(3, cluesRevealed - 1)];

  const submitFinalGuess = useCallback(
    (answerText: string, displayName?: string) => {
      setWrongFeedback(null);
      onSubmit(
        { answerText, cluesRevealed },
        `${displayName ?? answerText} (${cluesRevealed}/4 clues)`,
      );
    },
    [onSubmit, cluesRevealed],
  );

  const evaluateGuess = useCallback(
    (rawInput: string): TypoEvaluationResult<{ isRoundTarget: boolean }> => {
      const evaluation = evaluateEntityDictionaryInput(
        question,
        playerDictionary,
        rawInput,
      );
      if (evaluation.kind === 'exact') {
        return {
          kind: 'exact',
          canonical: evaluation.canonical,
          payload: { isRoundTarget: evaluation.matchedFromRoundTarget },
        };
      }
      if (evaluation.kind === 'suggestion') {
        return {
          kind: 'suggestion',
          suggestedText: evaluation.suggestedAnswer,
          payload: { isRoundTarget: false },
          distance: evaluation.distance,
        };
      }
      return { kind: 'none' };
    },
    [question, playerDictionary],
  );

  const handleWrongGuess = useCallback(
    (guessLabel: string) => {
      if (cluesRevealed < 4) {
        soundFX.playWrong();
        const nextClue = Math.min(4, cluesRevealed + 1);
        setWrongGuesses((prev) =>
          prev.some((g) => normalizeName(g) === normalizeName(guessLabel))
            ? prev
            : [...prev, guessLabel],
        );
        setWrongFeedback(
          `Not ${guessLabel} — Clue 0${nextClue} revealed (${POINTS_BY_CLUE[nextClue - 1]} pts available).`,
        );
        setCluesRevealed(nextClue);
        typoInput.setValue('');
        if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
          typoInput.focusInput();
        }
        return;
      }
      submitFinalGuess(guessLabel, guessLabel);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cluesRevealed, submitFinalGuess],
  );

  const handleConfirmedCandidate = useCallback(
    (canonical: string, payload: { isRoundTarget: boolean }) => {
      if (
        payload.isRoundTarget ||
        evaluateCareerTrailInput(question, canonical).kind === 'exact'
      ) {
        submitFinalGuess(question.answer, question.answer);
        return;
      }
      handleWrongGuess(canonical);
    },
    [question, submitFinalGuess, handleWrongGuess],
  );

  const typoInput = useTypoSuggestion<{ isRoundTarget: boolean }>({
    roundKey: question.id,
    disabled: Boolean(grade || isSubmitting),
    evaluate: evaluateGuess,
    onConfirm: handleConfirmedCandidate,
    onUnmatched: (typed) => handleWrongGuess(typed),
  });

  const handleRevealNext = () => {
    if (grade || isSubmitting || cluesRevealed >= 4) return;
    soundFX.playTap();
    typoInput.clearPendingSuggestion();
    setWrongFeedback(null);
    setCluesRevealed((prev) => Math.min(4, prev + 1));
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
      typoInput.focusInput();
    }
  };

  const handleGiveUp = () => {
    if (grade || isSubmitting) return;
    typoInput.clearPendingSuggestion();
    setWrongFeedback(null);
    onSubmit(
      { answerText: '', cluesRevealed, gaveUp: true },
      'Passed',
    );
  };

  const visibleClues = grade ? question.clues : question.clues.slice(0, cluesRevealed);
  const isSolved = Boolean(grade?.isCorrect);
  const isFailed = Boolean(grade && !grade.isCorrect);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-[#94A3B8]">
          <span>
            Career Trail · Mystery Player · {question.topic}
          </span>
          <span className="font-mono tabular-nums text-[#A3E635]">
            {grade ? `+${grade.pointsEarned} pts` : `${availablePoints} pts available`}
          </span>
        </div>

        <h2 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] sm:text-2xl leading-snug text-balance">
          Name this mystery player from the clues.
        </h2>
      </div>

      {/* Connected Career Trail Route Path: 01 -> 02 -> 03 -> 04 -> ? */}
      <div
        aria-label="Clue route progress"
        className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/90 px-3.5 py-3.5 sm:px-6 sm:py-4"
      >
        <div className="flex items-center justify-between gap-1">
          {[1, 2, 3, 4].map((stepNum, idx) => {
            const isUnlocked = Boolean(grade) || stepNum <= cluesRevealed;
            const isCascaded = Boolean(grade) && stepNum > cluesRevealed;
            const cascadeDelayMs = isCascaded ? (stepNum - cluesRevealed) * 90 : 0;

            const linkLit =
              (stepNum < cluesRevealed && !grade) ||
              (Boolean(grade) && stepNum <= 4);
            const linkCascadeDelayMs =
              Boolean(grade) && stepNum >= cluesRevealed
                ? (stepNum - cluesRevealed) * 90
                : 0;

            return (
              <React.Fragment key={stepNum}>
                <div
                  style={cascadeDelayMs ? { animationDelay: `${cascadeDelayMs}ms` } : undefined}
                  className={`relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold tabular-nums transition-colors ${
                    isUnlocked
                      ? isFailed && isCascaded
                        ? 'animate-node-pop border-red-400/60 bg-red-500/15 text-red-300'
                        : 'animate-node-pop border-[#A3E635] bg-[#A3E635] text-[#0B0F17] shadow-[0_0_16px_-3px_rgba(163,230,53,0.65)]'
                      : 'border-[rgba(148,163,184,0.22)] bg-[#131A26] text-[#64748B]'
                  }`}
                >
                  0{stepNum}
                </div>

                <div className="relative h-0.5 flex-1 bg-[#192232] overflow-hidden rounded-full">
                  {linkLit && (
                    <div
                      key={`link-${idx}-${cluesRevealed}-${grade ? 'graded' : 'play'}`}
                      style={
                        linkCascadeDelayMs
                          ? { animationDelay: `${linkCascadeDelayMs}ms` }
                          : undefined
                      }
                      className={`h-full w-full animate-link-draw ${
                        isFailed && stepNum >= cluesRevealed
                          ? 'bg-red-400/55'
                          : 'bg-[#A3E635]'
                      }`}
                    />
                  )}
                </div>
              </React.Fragment>
            );
          })}

          <div
            style={
              grade
                ? { animationDelay: `${Math.max(1, 5 - cluesRevealed) * 90}ms` }
                : undefined
            }
            className={`relative flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-extrabold transition-colors ${
              isSolved
                ? 'animate-node-pop border-emerald-400 bg-emerald-400 text-[#0B0F17] shadow-[0_0_20px_-2px_rgba(52,211,153,0.75)]'
                : isFailed
                ? 'animate-node-pop border-red-400 bg-red-500/20 text-red-300'
                : 'border-dashed border-[#A3E635]/55 bg-[#131A26] text-[#A3E635]'
            }`}
          >
            {isSolved ? (
              <Check className="h-4 w-4 stroke-[2.75]" />
            ) : isFailed ? (
              <X className="h-4 w-4" />
            ) : (
              '?'
            )}
          </div>
        </div>
      </div>

      {/* Connected Clue Stack */}
      <div className="space-y-2.5">
        {visibleClues.map((clue, idx) => (
          <div
            key={idx}
            className="animate-clue-in flex items-start gap-3 sm:gap-3.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#192232]/70 p-3.5 sm:p-4"
          >
            <span className="font-mono text-xs font-bold text-[#A3E635] tabular-nums pt-0.5 shrink-0">
              0{idx + 1}
            </span>
            <p className="text-sm sm:text-base leading-relaxed text-[#E2E8F0]">{clue}</p>
          </div>
        ))}

        {!grade && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[rgba(148,163,184,0.2)] bg-[#0B0F17]/40 px-4 py-3 text-xs text-[#94A3B8]">
            {cluesRevealed < 4 ? (
              <>
                <span>
                  Wrong guess reveals Clue 0{cluesRevealed + 1} ({4 - cluesRevealed}{' '}
                  {4 - cluesRevealed === 1 ? 'clue' : 'clues'} left)
                </span>
                <span className="font-mono tabular-nums">
                  Next clue: {POINTS_BY_CLUE[cluesRevealed]} pts
                </span>
              </>
            ) : (
              <>
                <span>Final clue — last chance to name the player</span>
                <span className="font-mono tabular-nums text-amber-300">
                  50 pts · Miss ends at 0 pts
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {!grade ? (
        <SmartAnswerInput
          variant="card"
          inputId="career-trail-input"
          label="Name the mystery player"
          placeholder="Enter player name..."
          value={typoInput.value}
          onChange={typoInput.setValue}
          onSubmit={() => typoInput.submit()}
          inputRef={typoInput.inputRef}
          pendingSuggestion={typoInput.pendingSuggestion}
          onConfirmSuggestion={typoInput.confirmSuggestion}
          disabled={isSubmitting}
          submitLabel={isSubmitting ? 'Checking Dossier...' : 'Submit Guess'}
          confirmLabel="Confirm Guess"
          statusBanner={
            wrongFeedback ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-xs sm:text-sm text-red-200"
              >
                <span>{wrongFeedback}</span>
                {wrongGuesses.length > 0 && (
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    Tried: {wrongGuesses.join(', ')}
                  </span>
                )}
              </div>
            ) : undefined
          }
          secondaryActions={
            cluesRevealed < 4 ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleRevealNext}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#192232] px-4 py-3.5 text-sm font-medium text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-white transition-colors cursor-pointer min-h-[48px] whitespace-nowrap shrink-0"
              >
                <Eye className="h-4 w-4" />
                <span>Reveal Clue {cluesRevealed + 1}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGiveUp}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#192232] px-4 py-3.5 text-sm font-medium text-[#94A3B8] hover:text-red-300 transition-colors cursor-pointer min-h-[48px] whitespace-nowrap shrink-0"
              >
                <Flag className="h-4 w-4" />
                <span>Reveal Answer</span>
              </button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {grade.isCorrect ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">
                    Cracked it: {question.answer}
                  </span>
                </>
              ) : (
                <>
                  <X className="h-4 w-4 text-red-400" />
                  <span className="text-red-400">
                    Mystery Player: {question.answer}
                  </span>
                </>
              )}
            </div>
            <span className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
              +{grade.pointsEarned} pts
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-sm leading-relaxed text-[#CBD5E1] flex-1 min-w-[200px]">
              {grade.feedback}
            </p>
            <ReportWrongDataButton onClick={() => setDataReportOpen(true)} />
          </div>
        </div>
      )}

      <DataReportModal
        isOpen={dataReportOpen}
        playerId={question.id}
        playerName={question.answer}
        mode="career_trail"
        onSuccess={(msg) => setReportToast(msg)}
        onClose={() => setDataReportOpen(false)}
      />

      <DataReportToast
        message={reportToast}
        onDismiss={() => setReportToast(null)}
      />
    </div>
  );
};
