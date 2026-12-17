import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Flame, Timer, Trophy, X } from 'lucide-react';
import {
  type TypoEvaluationResult,
  useTypoSuggestion,
} from '../../hooks/useTypoSuggestion';
import type {
  GradeResponse,
  RareCallAnswerOption,
  RareCallQuestion,
  RoundRecord,
} from '../../types/game';
import {
  evaluateRareCallInput,
  getRarityTierFromDistance,
} from '../../utils/instantGrader';
import { RARITY_TIER_STYLES } from '../../utils/rarityTiers';
import { soundFX } from '../../utils/sound';
import {
  ReportIssueModal,
  ReportIssueTriggerButton,
  type ReportableModeName,
} from '../ReportIssueModal';
import { SmartAnswerInput } from '../shared/SmartAnswerInput';
import { DataDisclaimerNote } from '../shared/DataDisclaimerNote';
import {
  STRIKE_IMPACT_DELAY_MS,
  STRIKE_SEQUENCE_MS,
  StadiumFlightVisualizer,
} from './StadiumFlightVisualizer';

interface RareCallRoundProps {
  question: RareCallQuestion;
  grade: GradeResponse | null;
  roundNumber: number;
  totalRounds: number;
  modeLabel: string;
  isDailyMatch?: boolean;
  records: RoundRecord[];
  runningScore: number;
  matchStreak: number;
  notice?: string;
  isLastRound: boolean;
  onSubmit: (
    submission: {
      matchedOption: RareCallAnswerOption | null;
      timedOut: boolean;
      rescuedOnTimeout?: boolean;
      autoCorrectedFrom?: string;
    },
    answerLabel: string,
  ) => void;
  onNextRound: () => void;
}

const SHOT_CLOCK_SECONDS = 30;

export const RareCallRound: React.FC<RareCallRoundProps> = ({
  question,
  grade,
  roundNumber,
  totalRounds,
  modeLabel,
  isDailyMatch = false,
  records,
  runningScore,
  matchStreak,
  notice,
  isLastRound,
  onSubmit,
  onNextRound,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState(SHOT_CLOCK_SECONDS * 1000);
  const [rejectedMessage, setRejectedMessage] = useState<string | null>(null);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  // Flight animation lock state after valid pick
  const [lockedOption, setLockedOption] = useState<RareCallAnswerOption | null>(null);
  const [isFlying, setIsFlying] = useState(false);
  const [rescuedMeta, setRescuedMeta] = useState<{
    rescuedOnTimeout: boolean;
    autoCorrectedFrom?: string;
  } | null>(null);

  const deadlineRef = useRef<number>(Date.now() + SHOT_CLOCK_SECONDS * 1000);
  const hasEndedRef = useRef(false);

  // Subtle Web Audio stadium crowd ambience while in the Rare Call stadium arena
  useEffect(() => {
    soundFX.startStadiumAmbience();
    return () => {
      soundFX.stopStadiumAmbience();
    };
  }, []);

  useEffect(() => {
    setRejectedMessage(null);
    setLockedOption(null);
    setIsFlying(false);
    setRescuedMeta(null);
    setTimeLeftMs(SHOT_CLOCK_SECONDS * 1000);
    hasEndedRef.current = false;
  }, [question.id]);

  const ensureAmbienceActive = () => {
    soundFX.startStadiumAmbience();
  };

  const confirmRareCallOption = useCallback(
    (
      option: RareCallAnswerOption,
      timeoutRescue?: { rescuedOnTimeout: boolean; autoCorrectedFrom?: string },
    ) => {
      hasEndedRef.current = true;
      setRejectedMessage(null);
      setRescuedMeta(timeoutRescue ?? null);
      setLockedOption(option);
      setIsFlying(true);
      soundFX.playKickAndFlight(
        option.distanceMeters,
        STRIKE_SEQUENCE_MS,
        STRIKE_IMPACT_DELAY_MS,
      );
    },
    [],
  );

  const evaluateCandidate = useCallback(
    (rawInput: string): TypoEvaluationResult<RareCallAnswerOption> => {
      const evaluation = evaluateRareCallInput(question, rawInput);
      if (evaluation.kind === 'exact') {
        return {
          kind: 'exact',
          canonical: evaluation.option.name,
          payload: evaluation.option,
        };
      }
      if (evaluation.kind === 'suggestion') {
        return {
          kind: 'suggestion',
          suggestedText: evaluation.option.name,
          payload: evaluation.option,
          distance: evaluation.distance,
        };
      }
      return { kind: 'none' };
    },
    [question],
  );

  const handleConfirmOption = useCallback(
    (_canonical: string, option: RareCallAnswerOption) => {
      if (grade || lockedOption || hasEndedRef.current) return;
      ensureAmbienceActive();
      confirmRareCallOption(option);
    },
    [grade, lockedOption, confirmRareCallOption],
  );

  const typoInput = useTypoSuggestion<RareCallAnswerOption>({
    roundKey: question.id,
    disabled: Boolean(grade || lockedOption || hasEndedRef.current),
    evaluate: evaluateCandidate,
    onConfirm: handleConfirmOption,
    onInputChange: () => {
      if (rejectedMessage) setRejectedMessage(null);
    },
    onUnmatched: () => {
      if (grade || lockedOption || hasEndedRef.current) return;
      ensureAmbienceActive();
      soundFX.playWrong();
      setShakeTrigger((prev) => prev + 1);
      setRejectedMessage('Off target! Try again');
      typoInput.setValue('');
      if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
        typoInput.focusInput();
      }
    },
  });

  const resolveOnTimeoutRef = useRef(typoInput.resolveOnTimeout);
  resolveOnTimeoutRef.current = typoInput.resolveOnTimeout;

  // 30.0s Shot Clock Countdown (reads and rescues live typed draft on expiry)
  useEffect(() => {
    if (grade || lockedOption) return;

    deadlineRef.current = Date.now() + SHOT_CLOCK_SECONDS * 1000;
    hasEndedRef.current = false;

    const interval = setInterval(() => {
      if (hasEndedRef.current) return;
      const remaining = Math.max(0, deadlineRef.current - Date.now());
      setTimeLeftMs(remaining);
      if (remaining <= 0) {
        hasEndedRef.current = true;
        clearInterval(interval);

        const rescued = resolveOnTimeoutRef.current();
        if (rescued.resolved && rescued.payload) {
          confirmRareCallOption(rescued.payload, {
            rescuedOnTimeout: true,
            autoCorrectedFrom: rescued.autoCorrectedFrom,
          });
          return;
        }

        soundFX.playWrong();
        onSubmit({ matchedOption: null, timedOut: true }, 'Time Expired');
      }
    }, 80);

    return () => clearInterval(interval);
  }, [question, grade, lockedOption, onSubmit, confirmRareCallOption]);

  const handleFlightComplete = useCallback(() => {
    if (!lockedOption || grade) return;
    setIsFlying(false);
    const label = rescuedMeta?.autoCorrectedFrom
      ? `${lockedOption.name} (Auto-corrected on timeout)`
      : rescuedMeta?.rescuedOnTimeout
      ? `${lockedOption.name} (On timeout)`
      : lockedOption.name;
    onSubmit(
      {
        matchedOption: lockedOption,
        timedOut: false,
        rescuedOnTimeout: rescuedMeta?.rescuedOnTimeout,
        autoCorrectedFrom: rescuedMeta?.autoCorrectedFrom,
      },
      label,
    );
  }, [lockedOption, grade, rescuedMeta, onSubmit]);

  // Enter key advances cleanly from post-shot result card when not typing or focusing another interactive element
  useEffect(() => {
    if (!grade) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || e.isComposing) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        activeEl?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      e.preventDefault();
      onNextRound();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [grade, onNextRound]);

  const secondsDisplay = (timeLeftMs / 1000).toFixed(1);
  const timerPercent = (timeLeftMs / (SHOT_CLOCK_SECONDS * 1000)) * 100;
  const timerColor =
    timeLeftMs <= 5000
      ? 'text-red-400'
      : timeLeftMs <= 10000
      ? 'text-amber-400'
      : 'text-[#A3E635]';
  const barColor =
    timeLeftMs <= 5000
      ? 'bg-red-500'
      : timeLeftMs <= 10000
      ? 'bg-amber-400'
      : 'bg-[#A3E635]';

  const activeOption = lockedOption ?? grade?.matchedAnswer ?? null;
  const targetMeters = activeOption ? activeOption.distanceMeters : null;
  const activeTier = activeOption
    ? getRarityTierFromDistance(activeOption.distanceMeters)
    : grade?.rarityTier ?? null;

  return (
    <div
      onPointerDown={ensureAmbienceActive}
      className="relative flex flex-col justify-between w-full min-h-[calc(100dvh-64px)] overflow-hidden"
    >
      {/* Full-Screen Stadium Arena & Ball-Flight Canvas */}
      <StadiumFlightVisualizer
        targetMeters={targetMeters}
        tier={activeTier}
        isFlying={isFlying}
        answerName={activeOption?.name ?? null}
        onFlightComplete={handleFlightComplete}
      />

      {/* Top Scoreboard Question Plaque + Compact Match HUD */}
      <div className="relative z-20 mx-auto w-full max-w-4xl px-3.5 pt-3.5 sm:px-6 sm:pt-5 space-y-3">
        {/* Compact Match Progress Strip */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#94A3B8]">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-[#F8FAFC] tabular-nums">
                0{roundNumber} / 0{totalRounds}
              </span>
              <span aria-hidden="true">·</span>
              <span>{modeLabel}</span>
              {notice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#CBD5E1]">{notice}</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 font-mono text-sm text-[#CBD5E1] tabular-nums">
                <Flame className="h-4 w-4 text-[#A3E635]" />
                <span>{matchStreak}</span>
              </div>
              <div className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
                {runningScore} pts
              </div>
              <ReportIssueTriggerButton
                compact
                reportOnly
                onClick={() => setReportOpen(true)}
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5" aria-label="Match progress">
            {Array.from({ length: totalRounds }).map((_, idx) => {
              const pastRecord = records[idx];
              const isCurrent = idx === roundNumber - 1;
              let barClass = 'bg-white/10';
              if (pastRecord) {
                barClass = pastRecord.grade.isCorrect
                  ? 'bg-emerald-500'
                  : pastRecord.grade.isPartial
                  ? 'bg-amber-400'
                  : 'bg-red-500/80';
              } else if (isCurrent) {
                barClass = grade
                  ? grade.isCorrect
                    ? 'bg-emerald-500'
                    : 'bg-red-500/80'
                  : 'bg-[#A3E635]';
              }
              return <div key={idx} className={`h-1 rounded-full transition-colors ${barClass}`} />;
            })}
          </div>
        </div>

        {/* Top Broadcast Scoreboard Banner */}
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.24)] bg-[#0B0F17]/82 backdrop-blur-md shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)]">
          <div className="px-4 py-3.5 sm:px-7 sm:py-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
                <span className="font-semibold text-[#A3E635]">Rare Call</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#CBD5E1]">{question.topic}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#94A3B8]">
                  Up to 1,000 pts per match
                </span>
              </div>
            </div>

            <h2 className="font-display text-xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl leading-snug text-balance">
              {question.prompt}
            </h2>
          </div>
        </div>
      </div>

      {/* Bottom-Docked Foreground Overlay (Strike Input / In-Flight / Post-Landing Result) */}
      <div className="relative z-20 mx-auto w-full max-w-3xl px-3.5 pb-5 sm:px-6 sm:pb-8">
        {!grade && !lockedOption && (
          <SmartAnswerInput
            variant="inline"
            inputId="rare-call-input"
            label="Type a player, club, or country"
            placeholder="Type a player, club, or country..."
            value={typoInput.value}
            onChange={(nextVal) => {
              ensureAmbienceActive();
              typoInput.setValue(nextVal);
            }}
            onSubmit={() => {
              ensureAmbienceActive();
              typoInput.submit();
            }}
            inputRef={typoInput.inputRef}
            pendingSuggestion={typoInput.pendingSuggestion}
            onConfirmSuggestion={() => {
              ensureAmbienceActive();
              typoInput.confirmSuggestion();
            }}
            submitLabel="Strike Shot"
            confirmLabel="Confirm Shot"
            hasError={Boolean(rejectedMessage)}
            shakeKey={shakeTrigger}
            statusBanner={
              rejectedMessage ? (
                <div
                  role="status"
                  className="mx-auto flex w-fit items-center gap-2 rounded-full border border-red-500/40 bg-[#0B0F17]/90 px-4 py-1.5 text-xs sm:text-sm font-medium text-red-400 backdrop-blur-md shadow-lg"
                >
                  <X className="h-3.5 w-3.5 shrink-0" />
                  <span>{rejectedMessage}</span>
                </div>
              ) : undefined
            }
            inlineRightSlot={
              <div
                aria-label="Shot clock countdown"
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 shrink-0 transition-colors ${
                  timeLeftMs <= 5000
                    ? 'border-red-500/45 bg-red-500/12'
                    : timeLeftMs <= 10000
                    ? 'border-amber-400/40 bg-amber-400/10'
                    : 'border-[rgba(148,163,184,0.22)] bg-[#131A26]/90'
                }`}
              >
                <Timer className={`h-4 w-4 ${timerColor}`} />
                <span className={`font-mono text-sm sm:text-base font-bold tabular-nums ${timerColor}`}>
                  {secondsDisplay}s
                </span>
              </div>
            }
            inlineBottomSlot={
              <div className="h-1 w-full bg-[#131A26]">
                <div
                  className={`h-full transition-[width] duration-75 ${barColor}`}
                  style={{ width: `${timerPercent}%` }}
                />
              </div>
            }
          />
        )}

        {/* Mid-Flight Broadcast Status Strip */}
        {lockedOption && !grade && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#A3E635]/40 bg-[#0B0F17]/84 px-5 py-4 backdrop-blur-md shadow-2xl flex items-center justify-between gap-4">
            <div className="text-sm font-medium text-[#F8FAFC]">
              {rescuedMeta?.autoCorrectedFrom ? (
                <>
                  Timeout auto-correct:{' '}
                  <span className="text-[#94A3B8] line-through">{rescuedMeta.autoCorrectedFrom}</span>{' '}
                  → <span className="font-bold text-[#A3E635]">{lockedOption.name}</span> — tracking ball flight...
                </>
              ) : rescuedMeta?.rescuedOnTimeout ? (
                <>
                  Saved at the buzzer:{' '}
                  <span className="font-bold text-[#A3E635]">{lockedOption.name}</span> — tracking ball flight...
                </>
              ) : (
                <>
                  Valid pick: <span className="font-bold text-[#A3E635]">{lockedOption.name}</span> — tracking ball flight...
                </>
              )}
            </div>
            <span className="font-mono text-xs font-semibold text-[#A3E635] tabular-nums shrink-0">
              IN FLIGHT
            </span>
          </div>
        )}

        {/* Minimalist Post-Landing Result Insert */}
        {grade && (
          <div className="rounded-2xl border border-[rgba(148,163,184,0.24)] bg-[#0B0F17]/88 px-4 py-3.5 sm:px-5 sm:py-4 backdrop-blur-md shadow-[0_24px_60px_-15px_rgba(0,0,0,0.92)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {grade.isCorrect ? (
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  {grade.rarityTier === 'GOAT' || grade.rarityTier === 'Worldie' ? (
                    <Trophy className="h-4 w-4 text-[#A3E635]" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </span>
              ) : (
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                  <X className="h-4 w-4" />
                </span>
              )}

              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <span className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] truncate">
                  {grade.isCorrect ? grade.canonicalAnswer : 'Time Expired'}
                </span>

                <span className="font-mono text-base sm:text-lg font-extrabold text-[#FFFFFF] tabular-nums">
                  {grade.isCorrect ? `${grade.distanceMeters}m` : '0m'}
                </span>

                {grade.isCorrect && grade.rarityTier && grade.rarityTier !== 'Timeout' && (
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider ${RARITY_TIER_STYLES[grade.rarityTier].badgeClass}`}
                  >
                    {grade.rarityTier}
                  </span>
                )}

                {grade.isCorrect && grade.autoCorrectedFrom && (
                  <span className="inline-flex items-center rounded-md border border-[#A3E635]/35 bg-[#A3E635]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#A3E635]">
                    Auto-corrected on timeout
                  </span>
                )}

                {grade.isCorrect && grade.rescuedOnTimeout && !grade.autoCorrectedFrom && (
                  <span className="inline-flex items-center rounded-md border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    Buzzer save
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0">
              <div className="font-mono text-lg sm:text-xl font-bold text-[#A3E635] tabular-nums">
                +{grade.pointsEarned} pts
              </div>

              <button
                type="button"
                onClick={onNextRound}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] hover:shadow-[0_0_24px_-4px_rgba(163,230,53,0.5)] transition-all duration-200 cursor-pointer min-h-[44px]"
              >
                <span>{isLastRound ? 'View Full-Time Summary' : 'Next Round'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        <DataDisclaimerNote className="text-center text-[#94A3B8]/80 drop-shadow-sm" />
      </div>
      <ReportIssueModal
        isOpen={reportOpen}
        reportOnly
        modeName={(isDailyMatch ? 'Daily Quiz' : 'Rare Call') as ReportableModeName}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
};
