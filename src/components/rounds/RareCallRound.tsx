import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Archive, ArrowRight, Check, Flame, Loader2, Timer, Trophy, X } from 'lucide-react';
import {
  type RareCallAutocompleteOption,
  searchRareCallEntities,
} from '../../data/footballDirectory';
import { getBarcelonaAllowlistCandidates } from '../../data/rareCallRuleEngine';
import {
  type TypoEvaluationResult,
  useTypoSuggestion,
} from '../../hooks/useTypoSuggestion';
import {
  hydratePlayersFromSupabase,
  subscribePlayersPoolUpdated,
} from '../../services/playersData';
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
  onOpenArchive?: () => void;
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
  onOpenArchive,
  onSubmit,
  onNextRound,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState(SHOT_CLOCK_SECONDS * 1000);
  const [rejectedMessage, setRejectedMessage] = useState<string | null>(null);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [playersVersion, setPlayersVersion] = useState(0);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Flight animation lock state scoped to question.id so it never leaks onto the next round
  const [lockedState, setLockedState] = useState<{
    questionId: string;
    option: RareCallAnswerOption;
  } | null>(null);
  const [flyingQuestionId, setFlyingQuestionId] = useState<string | null>(null);
  const [rescuedMeta, setRescuedMeta] = useState<{
    rescuedOnTimeout: boolean;
    autoCorrectedFrom?: string;
  } | null>(null);

  const lockedOption = lockedState?.questionId === question.id ? lockedState.option : null;
  const isFlying = flyingQuestionId === question.id;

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
    setLockedState(null);
    setFlyingQuestionId(null);
    setRescuedMeta(null);
    setReportOpen(false);
    setDropdownOpen(false);
    setHighlightedIndex(-1);
    setTimeLeftMs(SHOT_CLOCK_SECONDS * 1000);
    hasEndedRef.current = false;
  }, [question.id]);

  // Keep autocomplete fresh with live Supabase public.players rows
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribePlayersPoolUpdated(() => {
      if (active) setPlayersVersion((v) => v + 1);
    });
    setIsLoadingPlayers(true);
    void hydratePlayersFromSupabase()
      .then(() => {
        if (active) setPlayersVersion((v) => v + 1);
      })
      .finally(() => {
        if (active) setIsLoadingPlayers(false);
      });
    return () => {
      active = false;
      unsubscribe();
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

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
      setLockedState({ questionId: question.id, option });
      setFlyingQuestionId(question.id);
      soundFX.playKickAndFlight(
        option.distanceMeters,
        STRIKE_SEQUENCE_MS,
        STRIKE_IMPACT_DELAY_MS,
      );
    },
    [question.id],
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
    disabled: Boolean(grade || lockedOption),
    evaluate: evaluateCandidate,
    onConfirm: handleConfirmOption,
    onInputChange: (nextValue) => {
      if (rejectedMessage) setRejectedMessage(null);
      setHighlightedIndex(-1);
      setDropdownOpen(nextValue.trim().length >= 2);
    },
    onUnmatched: () => {
      if (grade || lockedOption || hasEndedRef.current) return;
      ensureAmbienceActive();
      soundFX.playWrong();
      setShakeTrigger((prev) => prev + 1);
      setRejectedMessage('Off target! Try again');
      setDropdownOpen(false);
      setHighlightedIndex(-1);
      typoInput.setValue('');
      if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
        typoInput.focusInput();
      }
    },
  });

  const allowlistCandidates = useMemo(
    () => getBarcelonaAllowlistCandidates(question),
    [question],
  );

  const autocompleteResults = useMemo<RareCallAutocompleteOption[]>(() => {
    const trimmed = typoInput.value.trim();
    if (trimmed.length < 2) return [];
    return searchRareCallEntities(trimmed, {
      limit: 8,
      allowlistCandidates,
    });
  }, [typoInput.value, playersVersion, allowlistCandidates]);

  const showDropdown =
    dropdownOpen &&
    !grade &&
    !lockedOption &&
    !typoInput.pendingSuggestion &&
    typoInput.value.trim().length >= 2;

  const handleSelectAutocomplete = useCallback(
    (option: RareCallAutocompleteOption) => {
      if (grade || lockedOption || hasEndedRef.current) return;
      ensureAmbienceActive();
      typoInput.setValue(option.name);
      setDropdownOpen(false);
      setHighlightedIndex(-1);
      typoInput.submit(option.name);
    },
    [grade, lockedOption, typoInput],
  );

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        if (dropdownOpen) {
          e.preventDefault();
          setDropdownOpen(false);
          setHighlightedIndex(-1);
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        if (autocompleteResults.length === 0) return;
        e.preventDefault();
        setDropdownOpen(true);
        setHighlightedIndex((prev) =>
          prev < autocompleteResults.length - 1 ? prev + 1 : 0,
        );
        return;
      }
      if (e.key === 'ArrowUp') {
        if (autocompleteResults.length === 0) return;
        e.preventDefault();
        setDropdownOpen(true);
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : autocompleteResults.length - 1,
        );
        return;
      }
      if (
        e.key === 'Enter' &&
        showDropdown &&
        highlightedIndex >= 0 &&
        autocompleteResults[highlightedIndex]
      ) {
        e.preventDefault();
        handleSelectAutocomplete(autocompleteResults[highlightedIndex]);
      }
    },
    [
      dropdownOpen,
      autocompleteResults,
      showDropdown,
      highlightedIndex,
      handleSelectAutocomplete,
    ],
  );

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
  }, [question.id, grade, lockedOption, onSubmit, confirmRareCallOption]);

  const handleFlightComplete = useCallback(() => {
    if (!lockedOption || grade) return;
    setFlyingQuestionId(null);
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
      className="relative w-full min-h-[calc(100dvh-64px)] bg-[#060A11]"
    >
      {/* Subtle Passive Arena Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80"
        style={{
          background:
            'radial-gradient(ellipse 80% 70% at 50% 0%, rgba(30, 41, 59, 0.42) 0%, rgba(163, 230, 53, 0.05) 45%, transparent 78%)',
        }}
      />

      <div className="relative z-10 flex flex-col gap-3 sm:gap-4 w-full pt-3 pb-28 sm:pt-4 sm:pb-32">
        {/* 1 & 2. Progress Bar + Question Card (centered cleanly above wide camera stage) */}
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 flex flex-col gap-2.5 sm:gap-3">
          {/* Progress Bar & Stats Header */}
          <div className="space-y-2 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                <span className="font-mono text-xs sm:text-sm font-bold text-[#F8FAFC] tabular-nums shrink-0">
                  {String(roundNumber).padStart(2, '0')} / {String(totalRounds).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{modeLabel}</span>
                {notice && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#CBD5E1] truncate">{notice}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                <div className="flex items-center gap-1 font-mono text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
                  <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#A3E635]" />
                  <span>{matchStreak}</span>
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-[#A3E635] tabular-nums">
                  {runningScore} pts
                </div>
                {!isDailyMatch && onOpenArchive && (
                  <button
                    type="button"
                    onClick={onOpenArchive}
                    aria-label="Open Rare Call archive"
                    className="inline-flex items-center gap-1 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17]/80 px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[rgba(148,163,184,0.45)] hover:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Archive className="h-3 w-3 shrink-0" />
                    <span className="hidden sm:inline">Archive</span>
                  </button>
                )}
                <ReportIssueTriggerButton
                  compact
                  reportOnly
                  onClick={() => setReportOpen(true)}
                />
              </div>
            </div>

            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${Math.max(1, totalRounds)}, minmax(0, 1fr))` }}
              aria-label="Match progress"
            >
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

          {/* Question Card */}
          <div className="w-full rounded-2xl border border-[rgba(148,163,184,0.22)] bg-[#0B0F17]/90 backdrop-blur-md shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]">
            <div className="px-3.5 py-3 sm:px-6 sm:py-4 space-y-1.5 sm:space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-medium text-[#94A3B8]">
                <span className="font-semibold text-[#A3E635]">Rare Call</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#CBD5E1]">{question.topic}</span>
                <span aria-hidden="true" className="hidden min-[400px]:inline">·</span>
                <span className="font-mono tabular-nums text-[#94A3B8] hidden min-[400px]:inline">
                  {totalRounds} rounds · up to {(totalRounds * 100).toLocaleString('en-US')} pts (100/round)
                </span>
              </div>

              <h2 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] sm:text-2xl lg:text-[26px] leading-snug text-balance">
                {question.prompt}
              </h2>
            </div>
          </div>
        </div>

        {/* 3. Wide Cinematic Broadcast Camera Pitch Viewport */}
        <StadiumFlightVisualizer
          roundKey={question.id}
          targetMeters={targetMeters}
          tier={activeTier}
          isFlying={isFlying}
          answerName={activeOption?.name ?? null}
          onFlightComplete={handleFlightComplete}
        />

        {/* 4. Answer Input / In-Flight Status / Post-Landing Distance Badge & Result Card (always below pitch) */}
        <div className="relative z-30 w-full max-w-4xl mx-auto px-3 sm:px-4 lg:px-6">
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
              setDropdownOpen(false);
              setHighlightedIndex(-1);
              typoInput.submit();
            }}
            inputRef={typoInput.inputRef}
            inputRole="combobox"
            ariaExpanded={showDropdown}
            ariaControls="rare-call-autocomplete-listbox"
            ariaActiveDescendant={
              showDropdown && highlightedIndex >= 0 && autocompleteResults[highlightedIndex]
                ? `rare-call-option-${highlightedIndex}`
                : undefined
            }
            onInputKeyDown={handleInputKeyDown}
            onInputFocus={() => {
              if (blurTimerRef.current) {
                clearTimeout(blurTimerRef.current);
                blurTimerRef.current = null;
              }
              if (typoInput.value.trim().length >= 2) {
                setDropdownOpen(true);
              }
            }}
            onInputBlur={() => {
              blurTimerRef.current = setTimeout(() => {
                setDropdownOpen(false);
                setHighlightedIndex(-1);
              }, 120);
            }}
            pendingSuggestion={typoInput.pendingSuggestion}
            onConfirmSuggestion={() => {
              ensureAmbienceActive();
              setDropdownOpen(false);
              typoInput.confirmSuggestion();
            }}
            submitLabel="Strike Shot"
            confirmLabel="Confirm Shot"
            hasError={Boolean(rejectedMessage)}
            shakeKey={shakeTrigger}
            dropdown={
              showDropdown ? (
                <div
                  id="rare-call-autocomplete-listbox"
                  role="listbox"
                  aria-label="Matching players, clubs, and countries"
                  className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[38dvh] sm:max-h-72 overflow-y-auto overscroll-contain rounded-xl border border-[rgba(148,163,184,0.28)] bg-[#0B0F17] p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95)]"
                >
                  {isLoadingPlayers && autocompleteResults.length === 0 ? (
                    <div className="flex items-center gap-2 px-3 py-3 text-xs text-[#94A3B8]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A3E635]" />
                      <span>Searching players...</span>
                    </div>
                  ) : autocompleteResults.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-[#94A3B8]">
                      No player, club, or country matched “{typoInput.value.trim()}”.
                    </div>
                  ) : (
                    autocompleteResults.map((option, idx) => {
                      const active = idx === highlightedIndex;
                      const kindLabel =
                        option.kind === 'club'
                          ? 'Club'
                          : option.kind === 'country'
                            ? 'Country'
                            : 'Player';
                      return (
                        <button
                          key={option.id}
                          id={`rare-call-option-${idx}`}
                          role="option"
                          aria-selected={active}
                          type="button"
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectAutocomplete(option);
                          }}
                          onClick={(e) => {
                            if (e.detail === 0) {
                              handleSelectAutocomplete(option);
                            }
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer min-h-[44px] ${
                            active
                              ? 'bg-[#A3E635]/15 text-[#F8FAFC]'
                              : 'text-[#CBD5E1] hover:bg-[#192232]'
                          }`}
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-display text-sm font-semibold text-[#F8FAFC]">
                              {option.name}
                            </span>
                            {option.meta && option.kind === 'player' && (
                              <span className="ml-2 text-xs text-[#94A3B8]">
                                {option.meta}
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#A3E635] shrink-0">
                            {kindLabel}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              ) : undefined
            }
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
          <div className="mx-auto w-full rounded-2xl border border-[#A3E635]/40 bg-[#0B0F17]/92 px-4 py-3 sm:px-5 sm:py-3.5 backdrop-blur-md shadow-xl flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-medium text-[#F8FAFC] min-w-0">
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
            <span className="font-mono text-[11px] font-semibold text-[#A3E635] tabular-nums shrink-0">
              IN FLIGHT
            </span>
          </div>
        )}

        {/* Post-Landing Distance Badge & Result Card */}
        {grade && (
          <div className="rounded-2xl border border-[rgba(148,163,184,0.26)] bg-[#0B0F17]/94 px-4 py-3.5 sm:px-5 sm:py-4 backdrop-blur-md shadow-[0_20px_50px_-18px_rgba(0,0,0,0.92)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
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

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0">
                <span className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] break-words">
                  {grade.isCorrect ? grade.canonicalAnswer : 'Time Expired'}
                </span>

                <span className="inline-flex items-baseline gap-0.5 rounded-lg border border-white/12 bg-[#131A26] px-2.5 py-0.5 font-mono text-base sm:text-lg font-extrabold text-[#FFFFFF] tabular-nums">
                  <span>{grade.isCorrect ? grade.distanceMeters : 0}</span>
                  <span className="text-xs sm:text-sm font-bold text-[#A3E635]">m</span>
                </span>

                {grade.isCorrect && grade.rarityTier && grade.rarityTier !== 'Timeout' && (
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${RARITY_TIER_STYLES[grade.rarityTier].badgeClass}`}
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

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 pt-2.5 border-t border-[rgba(148,163,184,0.12)] sm:pt-0 sm:border-t-0">
              <div className="font-mono text-lg sm:text-xl font-bold text-[#A3E635] tabular-nums">
                +{grade.pointsEarned} pts
              </div>

              <button
                type="button"
                onClick={onNextRound}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-5 py-2.5 sm:py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] hover:shadow-[0_0_24px_-4px_rgba(163,230,53,0.5)] transition-all duration-200 cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <span>{isLastRound ? 'View Full-Time Summary' : 'Next Round'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        <DataDisclaimerNote className="mt-3 text-center text-[#94A3B8]/80 drop-shadow-sm" />
        </div>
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
