import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Eye,
  GitCommitHorizontal,
  Home,
  Lightbulb,
  Search,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { getActivePlayersPool } from '../services/playersData';
import type { MatchHistoryEntry } from '../types/game';
import type { CareerPathStep, SharedPlayerRaw } from '../types/mysteryPlayer';
import {
  loadDailyArchiveEntry,
  saveDailyArchiveCompletion,
} from '../utils/dailyArchive';
import { soundFX } from '../utils/sound';
import {
  clearTransferChainRoundState,
  computeRankTitle,
  loadTransferChainRoundState,
  saveMatchToHistory,
  saveTransferChainRoundState,
} from '../utils/storage';
import {
  TRANSFER_CHAIN_HINT_MAX_POINTS,
  TRANSFER_CHAIN_HINT_PENALTY,
  TRANSFER_CHAIN_MAX_MATCH_SCORE,
  TRANSFER_CHAIN_MAX_ROUND_POINTS,
  TOTAL_TRANSFER_CHAIN_ROUNDS,
  type TransferChainRound,
  type TransferChainRoundResult,
  evaluateTransferChainGuess,
  generateDailyTransferChainMatch,
  getTransferChainEligiblePool,
  searchTransferChainPlayers,
} from '../utils/transferChainEngine';
import { getActiveUserId, isGuestOrUnauthenticated } from '../utils/auth';
import {
  type ShareCopyDebugMeta,
  buildCanonicalModeUrl,
  copyShareTextWithDiagnostics,
  formatTransferChainShareText,
} from '../utils/share';
import { AdSlot } from './AdSlot';
import { CopyFallbackModal } from './CopyFallbackModal';
import { DailyArchiveModal } from './DailyArchiveModal';
import { ReportIssueModal, ReportIssueTriggerButton } from './ReportIssueModal';
import { ClubCrest } from './shared/ClubCrest';
import { DataDisclaimerNote } from './shared/DataDisclaimerNote';

interface TransferChainViewProps {
  cetDateKey: string;
  initialDateKey?: string;
  countdownStr?: string;
  onHistoryUpdated?: (nextHistory: MatchHistoryEntry[]) => void;
  onActiveDateChange?: (dateKey: string) => void;
  onBackToModes: () => void;
  onBackToHub: () => void;
}

interface ChainGraphProps {
  steps: CareerPathStep[];
  showDetails: boolean;
}

export const TransferChainGraph: React.FC<ChainGraphProps> = ({ steps, showDetails }) => {
  return (
    <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17] p-3.5 sm:p-6">
      {/* Mobile Vertical Connected Chain (< 640px) */}
      <div className="flex flex-col gap-1.5 sm:hidden">
        {steps.map((step, idx) => {
          const isFirst = idx === 0;
          const isCurrent = idx === steps.length - 1;

          return (
            <React.Fragment key={`m-${step.logoKey}-${step.years}-${idx}`}>
              {!isFirst && (
                <div className="flex items-center justify-center gap-2 py-0.5">
                  <ArrowDown className="h-4 w-4 text-[#A3E635] shrink-0" />
                  {showDetails && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold leading-none whitespace-nowrap ${
                          step.isLoan || step.fee.toLowerCase() === 'loan'
                            ? 'border border-sky-400/40 bg-sky-500/15 text-sky-200'
                            : 'border border-[#A3E635]/40 bg-[#A3E635]/12 text-[#A3E635]'
                        }`}
                      >
                        {step.fee}
                      </span>
                      <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                        {step.years}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                  isCurrent
                    ? 'border-[#A3E635]/45 bg-[#131F1D]'
                    : 'border-[rgba(148,163,184,0.16)] bg-[#131A26]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <ClubCrest logoKey={step.logoKey} clubName={step.club} size="sm" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-[#F8FAFC] truncate">
                      {step.club}
                    </div>
                    {showDetails && isFirst && (
                      <div className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                        {step.years} · {step.fee}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isCurrent && (
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                      26/27
                    </span>
                  )}
                  {!isCurrent && step.isLoan && showDetails && (
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      Loan
                    </span>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Tablet & Desktop Horizontal Broadcast Chain (>= 640px) */}
      <div className="hidden sm:flex flex-wrap items-center gap-y-5 gap-x-2 md:gap-x-3">
        {steps.map((step, idx) => {
          const isFirst = idx === 0;
          const isCurrent = idx === steps.length - 1;

          return (
            <React.Fragment key={`${step.logoKey}-${step.years}-${idx}`}>
              {!isFirst && (
                <div className="flex flex-col items-center justify-center px-0.5 sm:px-1 min-w-[36px] shrink-0">
                  {showDetails ? (
                    <div className="flex flex-col items-center gap-1">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none whitespace-nowrap ${
                          step.isLoan || step.fee.toLowerCase() === 'loan'
                            ? 'border border-sky-400/40 bg-sky-500/15 text-sky-200'
                            : 'border border-[#A3E635]/40 bg-[#A3E635]/12 text-[#A3E635]'
                        }`}
                      >
                        {step.fee}
                      </span>
                      <div className="flex items-center gap-1 text-[#94A3B8]">
                        <span className="h-[1.5px] w-3 bg-[rgba(148,163,184,0.45)]" />
                        <ArrowRight className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                      </div>
                      <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {step.years}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center text-[#64748B]">
                      <span className="h-[1.5px] w-3 sm:w-4 bg-[rgba(148,163,184,0.35)]" />
                      <ArrowRight className="h-4 w-4 text-[#A3E635]/85 shrink-0" />
                    </div>
                  )}
                </div>
              )}

              <div
                className={`relative flex flex-col items-center text-center rounded-xl border px-3 py-3 min-w-[112px] lg:min-w-[122px] max-w-[146px] transition-colors ${
                  isCurrent
                    ? 'border-[#A3E635]/45 bg-[#131F1D]'
                    : 'border-[rgba(148,163,184,0.16)] bg-[#131A26]'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1.5 px-0.5">
                  <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {isCurrent && (
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#A3E635]">
                      26/27
                    </span>
                  )}
                  {!isCurrent && step.isLoan && showDetails && (
                    <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-sky-300">
                      Loan
                    </span>
                  )}
                </div>

                <ClubCrest logoKey={step.logoKey} clubName={step.club} size="md" />

                <div className="mt-2 font-display text-xs font-semibold leading-snug text-[#F8FAFC] line-clamp-2">
                  {step.club}
                </div>

                {showDetails && isFirst && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1 font-mono text-[10px] text-[#94A3B8] tabular-nums">
                    <span>{step.years}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#CBD5E1]">{step.fee}</span>
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

function resolveTransferChainStateForDate(dateKey: string): {
  rounds: TransferChainRound[];
  currentIndex: number;
  results: TransferChainRoundResult[];
  hintUsed: boolean;
  isCompleted: boolean;
} {
  const rounds = generateDailyTransferChainMatch(dateKey);
  const saved = loadDailyArchiveEntry('transfer_chain', dateKey);
  const savedRounds = saved?.transferChainSummary?.rounds;
  if (Array.isArray(savedRounds) && savedRounds.length > 0) {
    const activePool = getActivePlayersPool();
    const restoredResults: TransferChainRoundResult[] = savedRounds.map(
      (item, idx) => {
        const roundFallback = rounds[idx];
        const targetPlayer =
          activePool.find((p) => p.id === item.playerId) ??
          roundFallback?.player ??
          activePool[0];
        const guessedPlayer =
          activePool.find((p) => p.name === item.guessedPlayerName) ??
          targetPlayer;
        return {
          roundNumber: item.roundNumber,
          player: targetPlayer,
          careerPath: roundFallback?.careerPath ?? targetPlayer.careerPath ?? [],
          guessedPlayer,
          usedHint: item.usedHint,
          isCorrect: item.isCorrect,
          pointsEarned: item.pointsEarned,
          maxPoints: item.maxPoints,
        };
      },
    );
    clearTransferChainRoundState();
    return {
      rounds,
      currentIndex: 0,
      results: restoredResults,
      hintUsed: false,
      isCompleted: true,
    };
  }

  const snapshot = loadTransferChainRoundState({
    dateKey,
    expectedRoundPlayerIds: rounds.map((r) => r.player.id),
  });
  if (snapshot) {
    const activePool = getActivePlayersPool();
    const restoredResults: TransferChainRoundResult[] = snapshot.results.map((r, idx) => {
      const round = rounds[idx];
      const guessedPlayer =
        activePool.find((p) => p.id === r.guessedPlayerId) ?? round.player;
      return {
        roundNumber: round.roundNumber,
        player: round.player,
        careerPath: round.careerPath,
        guessedPlayer,
        usedHint: r.usedHint,
        isCorrect: r.isCorrect,
        pointsEarned: r.pointsEarned,
        maxPoints: r.maxPoints,
      };
    });
    return {
      rounds,
      currentIndex: snapshot.currentIndex,
      results: restoredResults,
      hintUsed: snapshot.hintUsed,
      isCompleted: false,
    };
  }

  return {
    rounds,
    currentIndex: 0,
    results: [],
    hintUsed: false,
    isCompleted: false,
  };
}

export const TransferChainView: React.FC<TransferChainViewProps> = ({
  cetDateKey,
  initialDateKey,
  countdownStr,
  onHistoryUpdated,
  onActiveDateChange,
  onBackToModes,
  onBackToHub,
}) => {
  const [activeDateKey, setActiveDateKey] = useState<string>(() => initialDateKey ?? cetDateKey);
  const initialState = useMemo(
    () => resolveTransferChainStateForDate(initialDateKey ?? cetDateKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [rounds, setRounds] = useState<TransferChainRound[]>(initialState.rounds);
  const [currentIndex, setCurrentIndex] = useState(initialState.currentIndex);
  const [results, setResults] = useState<TransferChainRoundResult[]>(initialState.results);
  const [activeResult, setActiveResult] = useState<TransferChainRoundResult | null>(null);
  const [hintUsed, setHintUsed] = useState(initialState.hintUsed);
  const [isCompleted, setIsCompleted] = useState(initialState.isCompleted);
  const [reportOpen, setReportOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFallbackPayload, setCopyFallbackPayload] = useState<{
    open: boolean;
    text: string;
    errorReason: string | null;
    debugMeta?: ShareCopyDebugMeta;
  }>({ open: false, text: '', errorReason: null });

  // Mystery Player-style search dropdown state
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevCetDateRef = useRef<string>(cetDateKey);
  const prevInitialDateRef = useRef<string | undefined>(initialDateKey);

  const loadDateChallenge = useCallback(
    (dateKey: string) => {
      const nextState = resolveTransferChainStateForDate(dateKey);
      setActiveDateKey(dateKey);
      onActiveDateChange?.(dateKey);
      setRounds(nextState.rounds);
      setCurrentIndex(nextState.currentIndex);
      setResults(nextState.results);
      setActiveResult(null);
      setHintUsed(nextState.hintUsed);
      setQuery('');
      setDropdownOpen(false);
      setHighlightedIndex(0);
      setIsCompleted(nextState.isCompleted);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (
        !nextState.isCompleted &&
        typeof window !== 'undefined' &&
        window.matchMedia?.('(pointer: fine)').matches
      ) {
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    },
    [onActiveDateChange],
  );

  // Re-sync only when initialDateKey prop changes or CET midnight rolls over while viewing today
  useEffect(() => {
    const prevInitial = prevInitialDateRef.current;
    const prevCet = prevCetDateRef.current;
    prevInitialDateRef.current = initialDateKey;
    prevCetDateRef.current = cetDateKey;

    let targetDate: string | null = null;
    if (initialDateKey !== prevInitial) {
      targetDate = initialDateKey ?? cetDateKey;
    } else if (cetDateKey !== prevCet && activeDateKey === prevCet) {
      targetDate = cetDateKey;
    }

    if (targetDate && targetDate !== activeDateKey) {
      loadDateChallenge(targetDate);
    }
  }, [cetDateKey, initialDateKey, activeDateKey, loadDateChallenge]);

  const eligibleCount = useMemo(() => getTransferChainEligiblePool().length, []);
  const activeRound = rounds[currentIndex];
  const runningScore = useMemo(
    () => results.reduce((sum, item) => sum + item.pointsEarned, 0),
    [results],
  );
  const correctCount = useMemo(() => results.filter((r) => r.isCorrect).length, [results]);
  const hintsUsedTotal = useMemo(() => results.filter((r) => r.usedHint).length, [results]);

  // Outside click closes search dropdown immediately
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    if (isCompleted || activeResult) return [];
    return searchTransferChainPlayers(query, undefined, 9);
  }, [query, isCompleted, activeResult]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, searchResults.length]);

  const handleSelectArchiveDate = useCallback(
    (dateKey: string) => {
      soundFX.playTap();
      setArchiveOpen(false);
      loadDateChallenge(dateKey);
    },
    [loadDateChallenge],
  );

  const persistTransferChainProgress = useCallback(
    (nextIndex: number, nextResults: TransferChainRoundResult[], nextHintUsed: boolean) => {
      if (rounds.length === 0) return;
      saveTransferChainRoundState({
        dateKey: activeDateKey,
        roundPlayerIds: rounds.map((r) => r.player.id),
        currentIndex: nextIndex,
        results: nextResults.map((r) => ({
          roundNumber: r.roundNumber,
          playerId: r.player.id,
          guessedPlayerId: r.guessedPlayer.id,
          usedHint: r.usedHint,
          isCorrect: r.isCorrect,
          pointsEarned: r.pointsEarned,
          maxPoints: r.maxPoints,
        })),
        hintUsed: nextHintUsed,
      });
    },
    [activeDateKey, rounds],
  );

  const handleRevealHint = () => {
    if (hintUsed || activeResult || isCompleted) return;
    soundFX.playTap();
    setHintUsed(true);
    persistTransferChainProgress(currentIndex, results, true);
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const submitPlayerGuess = useCallback(
    (player: SharedPlayerRaw) => {
      if (!activeRound || activeResult || isCompleted) return;
      const evaluated = evaluateTransferChainGuess(activeRound, player, hintUsed);
      const nextResults = [...results, evaluated];
      setActiveResult(evaluated);
      setResults(nextResults);
      persistTransferChainProgress(currentIndex, nextResults, hintUsed);
      setQuery('');
      setDropdownOpen(false);
      inputRef.current?.blur();

      if (evaluated.isCorrect) {
        soundFX.playCorrect();
      } else {
        soundFX.playWrong();
      }
    },
    [activeRound, activeResult, currentIndex, hintUsed, isCompleted, persistTransferChainProgress, results],
  );

  const handleNextRound = useCallback(() => {
    if (!activeResult) return;
    if (currentIndex < rounds.length - 1) {
      const nextIdx = currentIndex + 1;
      soundFX.playTap();
      setCurrentIndex(nextIdx);
      setActiveResult(null);
      setHintUsed(false);
      persistTransferChainProgress(nextIdx, results, false);
      setQuery('');
      setDropdownOpen(false);
      setHighlightedIndex(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches) {
        requestAnimationFrame(() => inputRef.current?.focus());
      }
      return;
    }

    const totalScore = results.reduce((sum, r) => sum + r.pointsEarned, 0);
    const totalCorrect = results.filter((r) => r.isCorrect).length;
    const totalHints = results.filter((r) => r.usedHint).length;
    const rank = computeRankTitle(totalScore, TRANSFER_CHAIN_MAX_MATCH_SCORE);
    const summaryPayload = {
      correctCount: totalCorrect,
      totalRounds: rounds.length,
      hintsUsed: totalHints,
      rounds: results.map((r) => ({
        roundNumber: r.roundNumber,
        playerId: r.player.id,
        playerName: r.player.name,
        guessedPlayerName: r.guessedPlayer.name,
        clubs: r.careerPath.map((step) => step.club),
        usedHint: r.usedHint,
        isCorrect: r.isCorrect,
        pointsEarned: r.pointsEarned,
        maxPoints: r.maxPoints,
      })),
    };

    saveDailyArchiveCompletion({
      modeId: 'transfer_chain',
      dateKey: activeDateKey,
      completedAt: new Date().toISOString(),
      status: 'completed',
      score: totalScore,
      maxScore: TRANSFER_CHAIN_MAX_MATCH_SCORE,
      rank,
      compactSummary: `${totalScore.toLocaleString('en-US')} pts · ${totalCorrect}/${rounds.length}`,
      transferChainSummary: summaryPayload,
    });

    clearTransferChainRoundState();

    const nextHistory = saveMatchToHistory({
      id: `hist-tc-${activeDateKey}-${Date.now()}`,
      completedAt: new Date().toISOString(),
      mode: 'transfer_chain',
      isDailyMatch: activeDateKey === cetDateKey,
      cetDateKey: activeDateKey,
      totalScore,
      maxPossibleScore: TRANSFER_CHAIN_MAX_MATCH_SCORE,
      rank,
      records: [],
      transferChainSummary: summaryPayload,
    });
    onHistoryUpdated?.(nextHistory);
    soundFX.playFullTimeWhistle();
    setIsCompleted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeDateKey, activeResult, cetDateKey, currentIndex, onHistoryUpdated, persistTransferChainProgress, results, rounds.length]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (activeResult || isCompleted) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (query.trim().length > 0) setDropdownOpen(true);
      setHighlightedIndex((prev) =>
        searchResults.length > 0 ? (prev + 1) % searchResults.length : 0,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (query.trim().length > 0) setDropdownOpen(true);
      setHighlightedIndex((prev) =>
        searchResults.length > 0
          ? (prev - 1 + searchResults.length) % searchResults.length
          : 0,
      );
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    } else if (e.key === 'Enter') {
      if (searchResults.length > 0 && (dropdownOpen || query.trim().length > 0)) {
        e.preventDefault();
        const chosen = searchResults[highlightedIndex] ?? searchResults[0];
        if (chosen) {
          submitPlayerGuess(chosen);
        }
      }
    }
  };

  if (isCompleted) {
    const accuracy =
      rounds.length > 0 ? Math.round((correctCount / rounds.length) * 100) : 0;
    const rank = computeRankTitle(runningScore, TRANSFER_CHAIN_MAX_MATCH_SCORE);

    const handleCopyResult = async () => {
      const shareUrl = buildCanonicalModeUrl('transfer_chain');
      const authState = getActiveUserId()
        ? 'user'
        : isGuestOrUnauthenticated()
          ? 'guest'
          : 'none';
      const debugMeta: ShareCopyDebugMeta = {
        modeSlug: 'transfer_chain',
        score: runningScore,
        maxScore: TRANSFER_CHAIN_MAX_MATCH_SCORE,
        result: `${rank} (${correctCount}/${rounds.length})`,
        timestamp: new Date().toISOString(),
        authState,
        historySource: 'live_match',
        shareUrl,
      };
      const text = formatTransferChainShareText({
        dateKey: activeDateKey,
        results,
        totalScore: runningScore,
        maxScore: TRANSFER_CHAIN_MAX_MATCH_SCORE,
        rank,
      });
      const res = await copyShareTextWithDiagnostics(text, debugMeta);
      if (res.ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2400);
      } else {
        setCopied(false);
        setCopyFallbackPayload({
          open: true,
          text: res.payload || text,
          errorReason: res.errorReason ?? 'Unable to write to clipboard automatically.',
          debugMeta,
        });
      }
    };

    return (
      <main className="mx-auto max-w-[960px] px-4 pb-16 pt-5 sm:px-8 sm:pb-20 sm:pt-10 space-y-6">
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
                <span>Full Time</span>
                <span aria-hidden="true">·</span>
                <span>Transfer Chain</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono text-[#CBD5E1] tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#A3E635]" />
                  <span>
                    {activeDateKey === cetDateKey
                      ? `Daily · ${activeDateKey} CET`
                      : `Archive · ${activeDateKey} CET`}
                  </span>
                </span>
                {activeDateKey === cetDateKey && countdownStr && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#A3E635] tabular-nums">
                      <Timer className="h-3.5 w-3.5" />
                      <span>Next in {countdownStr} CET</span>
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {rank}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right font-mono tabular-nums">
                <div className="text-xs text-[#94A3B8]">Final Score</div>
                <div className="text-2xl sm:text-3xl font-bold text-[#A3E635]">
                  {runningScore.toLocaleString('en-US')}
                  <span className="text-sm font-normal text-[#64748B]">
                    {' '}
                    / {TRANSFER_CHAIN_MAX_MATCH_SCORE.toLocaleString('en-US')} pts
                  </span>
                </div>
              </div>
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635] shrink-0">
                <Trophy className="h-6 w-6" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-3 sm:p-3.5">
              <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Correct Players
              </div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#A3E635] tabular-nums">
                {correctCount} / {rounds.length}
              </div>
            </div>
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-3 sm:p-3.5">
              <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Accuracy
              </div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#F8FAFC] tabular-nums">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-3 sm:p-3.5">
              <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Hints Used
              </div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#F8FAFC] tabular-nums">
                {hintsUsedTotal} / {rounds.length}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                <Archive className="h-4 w-4" />
                <span>Archive</span>
              </button>

              <button
                type="button"
                onClick={handleCopyResult}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-3 text-sm font-medium text-[#F8FAFC] hover:border-[#A3E635]/50 transition-colors cursor-pointer min-h-[44px]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#A3E635]" />
                    <span className="text-[#A3E635]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Result</span>
                  </>
                )}
              </button>

              {activeDateKey !== cetDateKey && (
                <button
                  type="button"
                  onClick={() => handleSelectArchiveDate(cetDateKey)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/45 bg-[#0B0F17] px-4 py-3 text-sm font-semibold text-[#A3E635] hover:bg-[#192232] transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>Today&apos;s Challenge</span>
                </button>
              )}

              <button
                type="button"
                onClick={onBackToModes}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-3 text-sm font-medium text-[#F8FAFC] hover:border-[#A3E635]/50 transition-colors cursor-pointer min-h-[44px]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Modes</span>
              </button>

              <button
                type="button"
                onClick={onBackToHub}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-3 text-sm font-medium text-[#CBD5E1] hover:border-[#A3E635]/50 hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[44px]"
              >
                <Home className="h-4 w-4" />
                <span>Back to Hub</span>
              </button>
            </div>

            <ReportIssueTriggerButton onClick={() => setReportOpen(true)} />
          </div>
        </section>

        <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Round-by-Round Breakdown
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Every senior career transfer chain across your 5 rounds.
              </p>
            </div>
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
              {results.length} Rounds
            </span>
          </div>

          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {results.map((item) => (
              <div
                key={item.roundNumber}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                    <span className="font-mono font-bold text-[#CBD5E1] tabular-nums">
                      {String(item.roundNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-display text-sm font-bold text-[#F8FAFC]">
                      {item.player.name}
                    </span>
                    {item.usedHint && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] text-amber-300">
                          Hint (-{TRANSFER_CHAIN_HINT_PENALTY})
                        </span>
                      </>
                    )}
                  </div>

                  <div className="text-xs text-[#94A3B8] truncate">
                    {item.careerPath.map((step) => step.club).join(' → ')}
                  </div>

                  {!item.isCorrect && (
                    <div className="text-xs text-red-300/90">
                      Your pick: {item.guessedPlayer.name}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      item.isCorrect ? 'text-[#A3E635]' : 'text-[#64748B]'
                    }`}
                  >
                    +{item.pointsEarned}
                  </span>
                  {item.isCorrect ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                      <Check className="h-3.5 w-3.5" />
                      <span>Solved</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-red-400/35 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300">
                      <X className="h-3.5 w-3.5" />
                      <span>Miss</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <DataDisclaimerNote className="text-center" />

        <AdSlot placement="post_match" format="banner" />

        <DailyArchiveModal
          isOpen={archiveOpen}
          modeId="transfer_chain"
          todayDateKey={cetDateKey}
          activeDateKey={activeDateKey}
          onSelectDate={handleSelectArchiveDate}
          onClose={() => setArchiveOpen(false)}
        />

        <ReportIssueModal
          isOpen={reportOpen}
          defaultType="bug"
          modeName="Transfer Chain"
          contextNote={`Full Time · ${activeDateKey} · ${runningScore}/${TRANSFER_CHAIN_MAX_MATCH_SCORE} pts`}
          onClose={() => setReportOpen(false)}
        />

        <CopyFallbackModal
          isOpen={copyFallbackPayload.open}
          text={copyFallbackPayload.text}
          errorReason={copyFallbackPayload.errorReason}
          debugMeta={copyFallbackPayload.debugMeta}
          onClose={() => setCopyFallbackPayload((prev) => ({ ...prev, open: false }))}
        />
      </main>
    );
  }

  if (!activeRound) {
    return (
      <main className="mx-auto max-w-[680px] px-5 pb-20 pt-10">
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-6 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-[#F8FAFC]">
            Challenge Not Ready
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Unable to load this Transfer Chain round. Reload today&apos;s challenge or return to Modes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => loadDateChallenge(cetDateKey)}
              className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
            >
              Load Today&apos;s Challenge
            </button>
            <button
              type="button"
              onClick={onBackToModes}
              className="rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/50 transition-colors cursor-pointer min-h-[44px]"
            >
              Back to Modes
            </button>
          </div>
        </section>
      </main>
    );
  }

  const isLastRound = currentIndex === rounds.length - 1;
  const roundMaxPoints = hintUsed
    ? TRANSFER_CHAIN_HINT_MAX_POINTS
    : TRANSFER_CHAIN_MAX_ROUND_POINTS;
  const showChainDetails = hintUsed || Boolean(activeResult);

  return (
    <main className="mx-auto max-w-[1040px] px-4 pb-16 pt-4 sm:px-8 sm:pb-20 sm:pt-9 space-y-5 sm:space-y-6">
      {/* Top Match Progress Bar (No New Match button or Mode Switcher during active rounds) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBackToModes}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Modes</span>
            </button>
            <span className="text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-sm font-bold text-[#F8FAFC] tabular-nums">
              {String(currentIndex + 1).padStart(2, '0')} /{' '}
              {String(rounds.length).padStart(2, '0')}
            </span>
            <span className="text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-semibold text-[#A3E635]">
              {activeDateKey === cetDateKey
                ? 'Transfer Chain · Daily'
                : `Transfer Chain · ${activeDateKey}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
              {runningScore.toLocaleString('en-US')}
              <span className="text-xs font-normal text-[#64748B]">
                {' '}
                / {TRANSFER_CHAIN_MAX_MATCH_SCORE.toLocaleString('en-US')} pts
              </span>
            </div>

            <ReportIssueTriggerButton
              compact
              reportOnly
              onClick={() => setReportOpen(true)}
            />
          </div>
        </div>

        {/* 5-Round Progress Segments */}
        <div className="grid grid-cols-5 gap-1.5" aria-label="Round progress">
          {rounds.map((r, idx) => {
            const past = results[idx];
            let barClass = 'bg-[#192232]';
            if (past) {
              barClass = past.isCorrect ? 'bg-emerald-400' : 'bg-red-500/80';
            } else if (idx === currentIndex) {
              barClass = 'bg-[#A3E635]';
            }
            return (
              <div
                key={`${r.roundNumber}-${r.player.id}`}
                className={`h-1.5 rounded-full transition-colors ${barClass}`}
              />
            );
          })}
        </div>
      </div>

      {/* Active Round Card */}
      <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-7 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-4">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#94A3B8]">
              <GitCommitHorizontal className="h-3.5 w-3.5 text-[#A3E635]" />
              <span>Senior Club Career · {activeRound.careerPath.length} Stops</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Name the Player Behind This Transfer Chain
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Chronological senior clubs from breakthrough to 2026/27 · {eligibleCount} multi-club
              players in rotation.
            </p>
          </div>

          <div className="rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] px-3.5 py-2 text-right shrink-0">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
              Round Potential
            </div>
            <div className="font-mono text-base font-bold text-[#A3E635] tabular-nums">
              {roundMaxPoints} / {TRANSFER_CHAIN_MAX_ROUND_POINTS} pts
            </div>
          </div>
        </div>

        {/* Career Chain Graph */}
        <TransferChainGraph
          steps={activeRound.careerPath}
          showDetails={showChainDetails}
        />

        {/* Hint Row + Mystery Player-Style Search */}
        {!activeResult ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {!hintUsed ? (
                <button
                  type="button"
                  onClick={handleRevealHint}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer min-h-[44px]"
                >
                  <Lightbulb className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>Hint: Reveal Years &amp; Fees</span>
                  <span className="font-mono text-[11px] text-amber-300/90 tabular-nums">
                    (-{TRANSFER_CHAIN_HINT_PENALTY} pts → max {TRANSFER_CHAIN_HINT_MAX_POINTS}/
                    {TRANSFER_CHAIN_MAX_ROUND_POINTS})
                  </span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#0B0F17] px-3.5 py-2.5 text-xs font-mono text-amber-200">
                  <Eye className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                  <span>
                    Years &amp; Fees Revealed · Max {TRANSFER_CHAIN_HINT_MAX_POINTS} /{' '}
                    {TRANSFER_CHAIN_MAX_ROUND_POINTS} pts
                  </span>
                </div>
              )}

              <span className="text-xs text-[#64748B]">
                1 guess per round · Pick from dropdown
              </span>
            </div>

            <div ref={searchBoxRef} className="relative scroll-mt-20">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <label htmlFor="transfer-chain-search" className="sr-only">
                  Search active footballer by name
                </label>
                <input
                  ref={inputRef}
                  id="transfer-chain-search"
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={query}
                  onFocus={() => {
                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                      searchBoxRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                    }
                  }}
                  onClick={() => {
                    if (!activeResult && !isCompleted && query.trim().length > 0) {
                      setDropdownOpen(true);
                    }
                  }}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuery(nextVal);
                    setDropdownOpen(nextVal.trim().length > 0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Type player name — e.g. De Bruyne, Haaland, Modric..."
                  className="w-full rounded-xl border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] py-3.5 pl-10 pr-11 text-base text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none transition-colors min-h-[48px]"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setQuery('');
                      setDropdownOpen(false);
                      inputRef.current?.focus();
                    }}
                    className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {dropdownOpen && query.trim().length > 0 && (
                <div
                  role="listbox"
                  aria-label="Matching active players"
                  className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-[38dvh] sm:max-h-72 overflow-y-auto overscroll-contain rounded-xl border border-[rgba(148,163,184,0.25)] bg-[#0B0F17] p-1.5 shadow-[0_22px_55px_-12px_rgba(0,0,0,0.92)]"
                >
                  {searchResults.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-[#94A3B8]">
                      No player matched “{query}”.
                    </div>
                  ) : (
                    searchResults.map((player, idx) => {
                      const active = idx === highlightedIndex;
                      return (
                        <button
                          key={player.id}
                          role="option"
                          aria-selected={active}
                          type="button"
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            submitPlayerGuess(player);
                          }}
                          onClick={(e) => {
                            if (e.detail === 0) {
                              submitPlayerGuess(player);
                            }
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer min-h-[44px] ${
                            active
                              ? 'bg-[#A3E635]/15 text-[#F8FAFC]'
                              : 'text-[#CBD5E1] hover:bg-[#192232]'
                          }`}
                        >
                          <span className="font-display text-sm font-semibold text-[#F8FAFC] truncate">
                            {player.name}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#A3E635] shrink-0">
                            {player.position}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Round Resolution Banner */
          <div
            className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
              activeResult.isCorrect
                ? 'border-emerald-400/50 bg-emerald-500/10'
                : 'border-red-400/45 bg-red-500/10'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {activeResult.isCorrect ? (
                    <Check className="h-5 w-5 text-emerald-400 shrink-0" />
                  ) : (
                    <X className="h-5 w-5 text-red-400 shrink-0" />
                  )}
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                    {activeResult.player.name}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[#CBD5E1]">
                  {activeResult.player.team} · {activeResult.player.country} ·{' '}
                  <span className="font-mono">{activeResult.player.position}</span>
                  {!activeResult.isCorrect && (
                    <span className="text-red-200">
                      {' '}
                      · Your guess: {activeResult.guessedPlayer.name}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4">
                <div className="text-left sm:text-right font-mono tabular-nums">
                  <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    Points Earned
                  </div>
                  <div
                    className={`text-xl font-bold ${
                      activeResult.isCorrect ? 'text-[#A3E635]' : 'text-red-300'
                    }`}
                  >
                    +{activeResult.pointsEarned}
                    <span className="text-xs font-normal text-[#94A3B8]">
                      {' '}
                      / {activeResult.maxPoints}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextRound}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <span>{isLastRound ? 'View Match Summary' : 'Next Round'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <DataDisclaimerNote className="text-center" />

      <ReportIssueModal
        isOpen={reportOpen}
        reportOnly
        modeName="Transfer Chain"
        onClose={() => setReportOpen(false)}
      />
    </main>
  );
};
