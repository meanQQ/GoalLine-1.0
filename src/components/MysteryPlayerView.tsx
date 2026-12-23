import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Info,
  Search,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import type { MatchHistoryEntry } from '../types/game';
import type {
  ColumnMatchState,
  DirectionArrow,
  MysteryPlayer,
  MysteryPlayerGuessEvaluation,
} from '../types/mysteryPlayer';
import {
  loadDailyArchiveEntry,
  saveDailyArchiveCompletion,
} from '../utils/dailyArchive';
import { soundFX } from '../utils/sound';
import {
  computeRankTitle,
  loadMysteryRoundState,
  saveMatchToHistory,
  saveMysteryRoundState,
} from '../utils/storage';
import {
  MAX_MYSTERY_PLAYER_ATTEMPTS,
  buildMysteryPlayerShareText,
  evaluateMysteryPlayerGuess,
  getDailyMysteryPlayer,
  getMysteryPlayerById,
  getMysteryPlayerPool,
  hydrateActiveMysteryPlayers,
  loadMysteryPlayerProgress,
  saveMysteryPlayerProgress,
  searchMysteryPlayers,
} from '../utils/mysteryPlayerEngine';
import { AdSlot } from './AdSlot';
import { CopyFallbackModal } from './CopyFallbackModal';
import { DailyArchiveModal } from './DailyArchiveModal';
import {
  DataReportModal,
  DataReportToast,
  ReportWrongDataButton,
} from './DataReportModal';
import { ReportIssueModal, ReportIssueTriggerButton } from './ReportIssueModal';
import { DataDisclaimerNote } from './shared/DataDisclaimerNote';
import { getActiveUserId, isGuestOrUnauthenticated } from '../utils/auth';
import {
  type ShareCopyDebugMeta,
  buildCanonicalModeUrl,
  copyShareTextWithDiagnostics,
} from '../utils/share';

interface MysteryPlayerViewProps {
  cetDateKey: string;
  initialDateKey?: string;
  countdownStr: string;
  onHistoryUpdated?: (nextHistory: MatchHistoryEntry[]) => void;
  onActiveDateChange?: (dateKey: string) => void;
  onBackToModes: () => void;
}

interface ActiveTooltip {
  text: string;
  x: number;
  y: number;
  placement: 'above' | 'below';
}

function getCellSurfaceClasses(state: ColumnMatchState): string {
  if (state === 'exact') {
    return 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100';
  }
  if (state === 'close') {
    return 'border-amber-400/50 bg-amber-500/20 text-amber-100';
  }
  if (state === 'continent') {
    return 'border-sky-400/55 bg-sky-500/20 text-sky-100';
  }
  return 'border-[rgba(148,163,184,0.16)] bg-[#0F1521] text-[#CBD5E1]';
}

function formatArrow(arrow: DirectionArrow): string {
  if (arrow === 'up') return '▲';
  if (arrow === 'down') return '▼';
  return '';
}

function formatMarketValue(millions: number): string {
  if (millions <= 0) return '€0M';
  const rounded = Number.isInteger(millions) ? millions : millions.toFixed(1);
  return `€${rounded}M`;
}

function formatShirtNumber(num: number): string {
  return num > 0 ? String(num) : '—';
}

function loadSavedGuessesForDate(dateKey: string): string[] {
  const expectedTargetId = getDailyMysteryPlayer(dateKey).id;
  const roundSnapshot = loadMysteryRoundState({
    dateKey,
    targetPlayerId: expectedTargetId,
    isValidPlayerId: (id) => getMysteryPlayerById(id) !== null,
  });
  if (roundSnapshot && roundSnapshot.guessIds.length > 0) {
    return roundSnapshot.guessIds;
  }
  const progress = loadMysteryPlayerProgress(dateKey);
  const progressMatchesTarget =
    progress &&
    (!progress.targetPlayerId || progress.targetPlayerId === expectedTargetId) &&
    Array.isArray(progress.guessIds) &&
    progress.guessIds.length > 0;
  const archiveEntry = loadDailyArchiveEntry('mystery_player', dateKey);
  const archiveMatchesTarget =
    !archiveEntry?.mysteryProgress?.targetPlayerId ||
    archiveEntry.mysteryProgress.targetPlayerId === expectedTargetId;
  const rawIds = progressMatchesTarget
    ? progress!.guessIds
    : archiveMatchesTarget
      ? archiveEntry?.mysteryProgress?.guessIds
      : undefined;
  if (!Array.isArray(rawIds)) return [];
  return rawIds.filter((id): id is string => typeof id === 'string' && getMysteryPlayerById(id) !== null);
}

export const MysteryPlayerView: React.FC<MysteryPlayerViewProps> = ({
  cetDateKey,
  initialDateKey,
  countdownStr,
  onHistoryUpdated,
  onActiveDateChange,
  onBackToModes,
}) => {
  const [dataRevision, setDataRevision] = useState(0);
  const [activeDateKey, setActiveDateKey] = useState<string>(() => initialDateKey ?? cetDateKey);
  const [guessIds, setGuessIds] = useState<string[]>(() =>
    loadSavedGuessesForDate(initialDateKey ?? cetDateKey),
  );
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dataReportOpen, setDataReportOpen] = useState(false);
  const [reportToast, setReportToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFallbackPayload, setCopyFallbackPayload] = useState<{
    open: boolean;
    text: string;
    errorReason: string | null;
    debugMeta?: ShareCopyDebugMeta;
  }>({ open: false, text: '', errorReason: null });
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltip | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const hydratedIdsRef = useRef<Set<string>>(new Set());
  const prevCetDateRef = useRef<string>(cetDateKey);
  const prevInitialDateRef = useRef<string | undefined>(initialDateKey);

  // Sync only when initialDateKey prop changes or CET midnight rolls over while viewing today
  useEffect(() => {
    const prevInitial = prevInitialDateRef.current;
    const prevCet = prevCetDateRef.current;
    prevInitialDateRef.current = initialDateKey;
    prevCetDateRef.current = cetDateKey;

    let nextDate: string | null = null;
    if (initialDateKey !== prevInitial) {
      nextDate = initialDateKey ?? cetDateKey;
    } else if (cetDateKey !== prevCet && activeDateKey === prevCet) {
      nextDate = cetDateKey;
    }

    if (nextDate && nextDate !== activeDateKey) {
      setActiveDateKey(nextDate);
      onActiveDateChange?.(nextDate);
      setGuessIds(loadSavedGuessesForDate(nextDate));
      setQuery('');
      setDropdownOpen(false);
      setCopied(false);
      setActiveTooltip(null);
      hydratedIdsRef.current.clear();
    }
  }, [cetDateKey, initialDateKey, activeDateKey, onActiveDateChange]);

  const targetPlayer: MysteryPlayer = useMemo(() => {
    return getDailyMysteryPlayer(activeDateKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDateKey, dataRevision]);

  const poolCount = useMemo(() => getMysteryPlayerPool().length, []);

  const guessPlayers = useMemo(() => {
    void dataRevision;
    return guessIds
      .map((id) => getMysteryPlayerById(id))
      .filter((p): p is MysteryPlayer => p !== null);
  }, [guessIds, dataRevision]);

  const evaluations: MysteryPlayerGuessEvaluation[] = useMemo(
    () => guessPlayers.map((guess) => evaluateMysteryPlayerGuess(guess, targetPlayer)),
    [guessPlayers, targetPlayer],
  );

  const hasWon = useMemo(
    () => evaluations.some((ev) => ev.isWinningGuess),
    [evaluations],
  );
  const isLost = !hasWon && evaluations.length >= MAX_MYSTERY_PLAYER_ATTEMPTS;
  const isGameOver = hasWon || isLost;

  // Lazy per-player LLM hydration (only target + guessed players, cached 7 days)
  useEffect(() => {
    const idsToCheck = [targetPlayer.id, ...guessIds].filter(
      (id) => !hydratedIdsRef.current.has(id),
    );
    if (idsToCheck.length === 0) return;

    idsToCheck.forEach((id) => hydratedIdsRef.current.add(id));
    let cancelled = false;

    hydrateActiveMysteryPlayers(idsToCheck).then((updatedAny) => {
      if (!cancelled && updatedAny) {
        setDataRevision((prev) => prev + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [targetPlayer.id, guessIds]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const guessedIdSet = useMemo(() => new Set(guessIds), [guessIds]);

  const searchResults = useMemo(() => {
    if (isGameOver) return [];
    return searchMysteryPlayers(query, guessedIdSet, new Date(), 9);
  }, [query, guessedIdSet, isGameOver, dataRevision]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, searchResults.length]);

  const submitGuess = useCallback(
    (player: MysteryPlayer) => {
      if (isGameOver || guessedIdSet.has(player.id)) return;

      const nextGuessIds = [...guessIds, player.id];
      const wonNow = player.id === targetPlayer.id;
      const lostNow = !wonNow && nextGuessIds.length >= MAX_MYSTERY_PLAYER_ATTEMPTS;

      if (wonNow) {
        soundFX.playCorrect();
      } else if (lostNow) {
        soundFX.playWrong();
      } else {
        soundFX.playTap();
      }

      setGuessIds(nextGuessIds);
      setQuery('');
      setDropdownOpen(false);
      setActiveTooltip(null);
      inputRef.current?.blur();

      const nextStatus = wonNow ? 'won' : lostNow ? 'lost' : 'playing';
      saveMysteryRoundState({
        dateKey: activeDateKey,
        targetPlayerId: targetPlayer.id,
        guessIds: nextGuessIds,
        status: nextStatus,
      });
      saveMysteryPlayerProgress({
        dateKey: activeDateKey,
        targetPlayerId: targetPlayer.id,
        guessIds: nextGuessIds,
        status: nextStatus,
        completedAt: wonNow || lostNow ? new Date().toISOString() : undefined,
      });

      if (wonNow || lostNow) {
        const finalScore = wonNow
          ? Math.max(300, 1000 - (nextGuessIds.length - 1) * 100)
          : 0;
        const rank = wonNow ? computeRankTitle(finalScore, 1000) : 'Sunday League';
        saveDailyArchiveCompletion({
          modeId: 'mystery_player',
          dateKey: activeDateKey,
          completedAt: new Date().toISOString(),
          status: wonNow ? 'won' : 'lost',
          score: finalScore,
          maxScore: 1000,
          rank,
          compactSummary: wonNow
            ? `Solved ${nextGuessIds.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS} · ${targetPlayer.name}`
            : `Missed ${MAX_MYSTERY_PLAYER_ATTEMPTS}/${MAX_MYSTERY_PLAYER_ATTEMPTS} · ${targetPlayer.name}`,
          mysteryProgress: {
            targetPlayerId: targetPlayer.id,
            guessIds: nextGuessIds,
            won: wonNow,
          },
        });
        const nextHistory = saveMatchToHistory({
          id: `hist-mp-${activeDateKey}-${Date.now()}`,
          completedAt: new Date().toISOString(),
          mode: 'mystery_player',
          isDailyMatch: activeDateKey === cetDateKey,
          cetDateKey: activeDateKey,
          totalScore: finalScore,
          maxPossibleScore: 1000,
          rank,
          records: [],
          mysteryPlayerSummary: {
            targetPlayerId: targetPlayer.id,
            targetPlayerName: targetPlayer.name,
            guessIds: nextGuessIds,
            won: wonNow,
            attemptsUsed: nextGuessIds.length,
            maxAttempts: MAX_MYSTERY_PLAYER_ATTEMPTS,
          },
        });
        onHistoryUpdated?.(nextHistory);
      }
    },
    [
      activeDateKey,
      cetDateKey,
      guessIds,
      guessedIdSet,
      isGameOver,
      onHistoryUpdated,
      targetPlayer.id,
      targetPlayer.name,
    ],
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isGameOver) return;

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
          submitGuess(chosen);
        }
      }
    }
  };

  const handleCopyResult = async () => {
    const shareText = buildMysteryPlayerShareText(activeDateKey, evaluations, hasWon);
    const authState = getActiveUserId()
      ? 'user'
      : isGuestOrUnauthenticated()
        ? 'guest'
        : 'none';
    const debugMeta: ShareCopyDebugMeta = {
      modeSlug: 'mystery_player',
      score: hasWon ? evaluations.length : 0,
      maxScore: MAX_MYSTERY_PLAYER_ATTEMPTS,
      result: hasWon
        ? `Solved ${evaluations.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS}`
        : `Missed (${evaluations.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS})`,
      timestamp: new Date().toISOString(),
      authState,
      historySource: authState === 'user' ? 'local_storage' : 'guest_memory',
      shareUrl: buildCanonicalModeUrl('mystery_player'),
    };

    const res = await copyShareTextWithDiagnostics(shareText, debugMeta);
    if (res.ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
      setCopyFallbackPayload({
        open: true,
        text: res.payload || shareText,
        errorReason: res.errorReason ?? 'Unable to write to clipboard automatically.',
        debugMeta,
      });
    }
  };

  const handleSelectArchiveDate = (dateKey: string) => {
    soundFX.playTap();
    setArchiveOpen(false);
    const savedGuesses = loadSavedGuessesForDate(dateKey);
    setActiveDateKey(dateKey);
    setGuessIds(savedGuesses);
    setQuery('');
    setDropdownOpen(false);
    setCopied(false);
    setActiveTooltip(null);
    hydratedIdsRef.current.clear();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (
      savedGuesses.length < MAX_MYSTERY_PLAYER_ATTEMPTS &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches
    ) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const showCellTooltip = (e: React.SyntheticEvent<HTMLElement>, text: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(rect.left + rect.width / 2, 130), window.innerWidth - 130);
    const showBelow = rect.top < 72;
    const y = showBelow ? rect.bottom + 8 : rect.top - 8;
    setActiveTooltip({ text, x, y, placement: showBelow ? 'below' : 'above' });
  };

  const hideCellTooltip = () => setActiveTooltip(null);

  return (
    <main className="mx-auto max-w-[1200px] 2xl:max-w-[1320px] px-3.5 pb-16 pt-4 sm:px-8 sm:pb-20 sm:pt-8 space-y-5">
      {/* Header & Rule Strip */}
      <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <button
              type="button"
              onClick={onBackToModes}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Modes Directory</span>
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
                Mystery Player
              </h1>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#A3E635] tabular-nums">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {activeDateKey === cetDateKey
                    ? `Daily · ${activeDateKey} CET`
                    : `Archive · ${activeDateKey} CET`}
                </span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Active players &amp; free agents only ({poolCount} players, no retired players) ·
              Trophies count official senior club &amp; senior national team titles only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] px-3.5 py-2 text-right">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Attempts
              </div>
              <div className="font-mono text-base font-bold text-[#A3E635] tabular-nums">
                {evaluations.length} / {MAX_MYSTERY_PLAYER_ATTEMPTS}
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2">
              <Timer className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] leading-none">
                  Next Player
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-[#F8FAFC] tabular-nums leading-none">
                  {countdownStr} CET
                </div>
              </div>
            </div>

            {isGameOver && (
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/60 hover:text-[#A3E635] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Archive className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                <span>Archive</span>
              </button>
            )}

            <ReportIssueTriggerButton
              reportOnly={!isGameOver}
              onClick={() => setReportOpen(true)}
            />
          </div>
        </div>

        {/* Search Input (when game is still active) */}
        {!isGameOver && (
          <div ref={searchBoxRef} className="relative scroll-mt-20">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <label htmlFor="mystery-player-search" className="sr-only">
                Guess an active footballer or free agent
              </label>
              <input
                ref={inputRef}
                id="mystery-player-search"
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
                  if (!isGameOver && query.trim().length > 0) setDropdownOpen(true);
                }}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setQuery(nextVal);
                  setDropdownOpen(nextVal.trim().length > 0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder={`Guess active player (${evaluations.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS}) — e.g. Haaland, Yamal...`}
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
                    No active or free-agent player matched “{query}”.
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
                          submitGuess(player);
                        }}
                        onClick={(e) => {
                          if (e.detail === 0) {
                            submitGuess(player);
                          }
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer min-h-[44px] ${
                          active
                            ? 'bg-[#A3E635]/15 text-[#F8FAFC]'
                            : 'text-[#CBD5E1] hover:bg-[#192232]'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-display text-sm font-semibold text-[#F8FAFC]">
                            {player.name}
                          </span>
                          <span className="ml-2 text-xs text-[#94A3B8]">
                            {player.team} · {player.country}
                          </span>
                        </div>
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
        )}

        {/* Inline End State Banner (No separate full-page screen) */}
        {isGameOver && (
          <div
            className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
              hasWon
                ? 'border-emerald-400/50 bg-emerald-500/10'
                : 'border-amber-400/45 bg-amber-500/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Trophy
                  className={`h-5 w-5 shrink-0 ${
                    hasWon ? 'text-[#A3E635]' : 'text-amber-300'
                  }`}
                />
                <div>
                  <div className="font-display text-lg font-bold text-[#F8FAFC]">
                    {hasWon
                      ? `Solved in ${evaluations.length} / ${MAX_MYSTERY_PLAYER_ATTEMPTS} attempts · ${targetPlayer.name}`
                      : `Full Time (8/8) · Mystery Player: ${targetPlayer.name}`}
                  </div>
                  <div className="text-xs font-mono text-[#CBD5E1] mt-0.5">
                    {targetPlayer.team} ({targetPlayer.teamCountry}) · {targetPlayer.country} ·{' '}
                    {targetPlayer.age} yrs · Shirt {formatShirtNumber(targetPlayer.shirtNumber)} ·{' '}
                    {formatMarketValue(targetPlayer.marketValueMillions)} · {targetPlayer.position} ·{' '}
                    {targetPlayer.careerGoals} goals · {targetPlayer.trophies} trophies ·{' '}
                    {targetPlayer.ballonDorTop30} Bal. d&apos;Or Top-30
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied Grid' : 'Copy Result'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setArchiveOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#A3E635]/45 bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#192232] transition-colors cursor-pointer min-h-[44px]"
                >
                  <Archive className="h-3.5 w-3.5" />
                  <span>Archive</span>
                </button>

                {activeDateKey !== cetDateKey && (
                  <button
                    type="button"
                    onClick={() => handleSelectArchiveDate(cetDateKey)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.28)] bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/50 transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>Today&apos;s Player</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onBackToModes}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.28)] bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/50 transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>Modes</span>
                </button>

                <ReportWrongDataButton
                  onClick={() => setDataReportOpen(true)}
                  className="min-h-[44px] px-3"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main Mystery Player Comparison Table */}
      <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] overflow-hidden">
        <div className="md:hidden border-b border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/75 px-3.5 py-2 text-[11px] font-mono text-[#94A3B8]">
          Swipe sideways for all columns · Tap any cell for clue details
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/90 text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                <th className="sticky left-0 z-10 bg-[#0B0F17] border-r border-[rgba(148,163,184,0.14)] py-3 pl-3.5 sm:pl-4 pr-2.5">
                  Player
                </th>
                <th className="px-2 py-3">Team</th>
                <th className="px-2 py-3">Country</th>
                <th className="px-2 py-3 text-center">Age</th>
                <th className="px-2 py-3 text-center">Shirt</th>
                <th className="px-2 py-3 text-center">Market Value</th>
                <th className="px-2 py-3 text-center">Position</th>
                <th className="px-2 py-3 text-center">Career Goals</th>
                <th className="px-2 py-3 text-center">Trophies</th>
                <th className="py-3 pl-2 pr-4 text-center">Bal. d&apos;Or Top-30</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(148,163,184,0.1)] text-xs sm:text-sm">
              {evaluations.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-10 text-center text-sm text-[#94A3B8]">
                    Submit your first player above to reveal club, nation, age, shirt, market
                    value, position, goals, trophies, and Ballon d&apos;Or clues.
                  </td>
                </tr>
              ) : (
                evaluations.map((ev) => (
                  <tr
                    key={ev.guess.id}
                    className={
                      ev.isWinningGuess ? 'bg-emerald-500/[0.06]' : 'hover:bg-white/[0.02]'
                    }
                  >
                    <td className="sticky left-0 z-10 border-r border-[rgba(148,163,184,0.14)] bg-[#131A26] py-2.5 pl-3.5 sm:pl-4 pr-2.5 font-display font-semibold text-[#F8FAFC] whitespace-nowrap">
                      {ev.guess.name}
                    </td>

                    <td className="px-1.5 py-2">
                      <div
                        className={`flex items-center justify-center w-full rounded-lg border px-2.5 py-2 text-center font-medium leading-tight transition-colors min-h-[44px] ${getCellSurfaceClasses(
                          ev.team.state,
                        )}`}
                      >
                        <span className="block truncate max-w-[140px] mx-auto">
                          {ev.team.value}
                        </span>
                      </div>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.country.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.country.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.country.tooltip)}
                        className={`w-full rounded-lg border px-2.5 py-2 text-center font-medium leading-tight transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.country.state,
                        )}`}
                      >
                        <span className="block truncate max-w-[110px] mx-auto">
                          {ev.country.value}
                        </span>
                      </button>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.age.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.age.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.age.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.age.state,
                        )}`}
                      >
                        {ev.age.value}{' '}
                        {ev.age.arrow !== 'none' && (
                          <span className="text-[11px]">{formatArrow(ev.age.arrow)}</span>
                        )}
                      </button>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.shirtNumber.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.shirtNumber.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.shirtNumber.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.shirtNumber.state,
                        )}`}
                      >
                        {formatShirtNumber(ev.shirtNumber.value)}{' '}
                        {ev.shirtNumber.arrow !== 'none' && (
                          <span className="text-[11px]">{formatArrow(ev.shirtNumber.arrow)}</span>
                        )}
                      </button>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.marketValueMillions.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.marketValueMillions.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.marketValueMillions.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums transition-colors whitespace-nowrap min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.marketValueMillions.state,
                        )}`}
                      >
                        {formatMarketValue(ev.marketValueMillions.value)}{' '}
                        {ev.marketValueMillions.arrow !== 'none' && (
                          <span className="text-[11px]">
                            {formatArrow(ev.marketValueMillions.arrow)}
                          </span>
                        )}
                      </button>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.position.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.position.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.position.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-bold transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.position.state,
                        )}`}
                      >
                        {ev.position.value}
                      </button>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.careerGoals.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.careerGoals.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.careerGoals.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.careerGoals.state,
                        )}`}
                      >
                        {ev.careerGoals.value}{' '}
                        {ev.careerGoals.arrow !== 'none' && (
                          <span className="text-[11px]">{formatArrow(ev.careerGoals.arrow)}</span>
                        )}
                      </button>
                    </td>

                    <td className="px-1.5 py-2">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.trophies.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.trophies.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.trophies.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.trophies.state,
                        )}`}
                      >
                        {ev.trophies.value}{' '}
                        {ev.trophies.arrow !== 'none' && (
                          <span className="text-[11px]">{formatArrow(ev.trophies.arrow)}</span>
                        )}
                      </button>
                    </td>

                    <td className="py-2 pl-1.5 pr-4">
                      <button
                        type="button"
                        onMouseEnter={(e) => showCellTooltip(e, ev.ballonDorTop30.tooltip)}
                        onMouseLeave={hideCellTooltip}
                        onFocus={(e) => showCellTooltip(e, ev.ballonDorTop30.tooltip)}
                        onBlur={hideCellTooltip}
                        onClick={(e) => showCellTooltip(e, ev.ballonDorTop30.tooltip)}
                        className={`w-full rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums transition-colors min-h-[44px] cursor-pointer ${getCellSurfaceClasses(
                          ev.ballonDorTop30.state,
                        )}`}
                      >
                        {ev.ballonDorTop30.value}{' '}
                        {ev.ballonDorTop30.arrow !== 'none' && (
                          <span className="text-[11px]">
                            {formatArrow(ev.ballonDorTop30.arrow)}
                          </span>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Color & Rule Legend Directly Below the Table */}
      <section
        aria-label="Color and rule legend"
        className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-5 space-y-3 text-xs text-[#94A3B8]"
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
            <Info className="h-3.5 w-3.5 text-[#A3E635]" />
            <span>Color &amp; Proximity Legend</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-emerald-400/60 bg-emerald-500/25" />
            <span className="text-emerald-200 font-medium">Green = Exact club / match</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-amber-400/60 bg-amber-500/25" />
            <span className="text-amber-200 font-medium">Yellow = Same club country / Close</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-sky-400/60 bg-sky-500/25" />
            <span className="text-sky-200 font-medium">Blue = Same club continent</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono text-[#F8FAFC]">▲ / ▼</span>
            <span>Mystery player is higher / lower</span>
          </span>
        </div>

        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 text-[11px] leading-relaxed">
          <div>
            <span className="font-semibold text-[#CBD5E1]">Team:</span> Green = Exact club · Yellow
            = Same club country · Blue = Same club continent
          </div>
          <div>
            <span className="font-semibold text-[#CBD5E1]">Country:</span> Green = same nation ·
            Yellow = same continent (Europe ≠ Asia, NA ≠ SA)
          </div>
          <div>
            <span className="font-semibold text-[#CBD5E1]">Position:</span> Green = exact code ·
            Yellow = same group (DEF / MID / FWD)
          </div>
          <div>
            <span className="font-semibold text-[#CBD5E1]">Age &amp; Shirt:</span> Age Yellow ±2 yrs
            · Shirt Yellow ±5
          </div>
          <div>
            <span className="font-semibold text-[#CBD5E1]">Market Value &amp; Goals:</span> Value
            Yellow ±€15M · Goals Yellow ±25 (±5 if under 20)
          </div>
          <div>
            <span className="font-semibold text-[#CBD5E1]">Trophies &amp; Bal. d&apos;Or:</span>{' '}
            Trophies Yellow ±2 (senior team only) · Top-30 Yellow ±1
          </div>
        </div>

        <DataDisclaimerNote className="border-t border-[rgba(148,163,184,0.12)] pt-2.5" />
      </section>

      {/* Fixed Single-Line Unclipped Cell Tooltip */}
      {activeTooltip && (
        <div
          role="tooltip"
          style={{ left: activeTooltip.x, top: activeTooltip.y }}
          className={`pointer-events-none fixed z-50 -translate-x-1/2 whitespace-nowrap max-w-[92vw] truncate rounded-lg border border-[#A3E635]/45 bg-[#0B0F17]/95 px-3 py-1.5 text-xs font-medium text-[#F8FAFC] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.9)] ${
            activeTooltip.placement === 'above' ? '-translate-y-full' : ''
          }`}
        >
          {activeTooltip.text}
        </div>
      )}

      {isGameOver && <AdSlot placement="post_match" format="banner" />}

      <DailyArchiveModal
        isOpen={archiveOpen}
        modeId="mystery_player"
        todayDateKey={cetDateKey}
        activeDateKey={activeDateKey}
        onSelectDate={handleSelectArchiveDate}
        onClose={() => setArchiveOpen(false)}
      />

      <ReportIssueModal
        isOpen={reportOpen}
        reportOnly={!isGameOver}
        defaultType={isGameOver ? 'bug' : undefined}
        modeName="Mystery Player"
        contextNote={
          isGameOver
            ? `Full Time · ${activeDateKey} · ${hasWon ? `${evaluations.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS} guesses` : 'Missed'}`
            : undefined
        }
        onClose={() => setReportOpen(false)}
      />

      <CopyFallbackModal
        isOpen={copyFallbackPayload.open}
        text={copyFallbackPayload.text}
        errorReason={copyFallbackPayload.errorReason}
        debugMeta={copyFallbackPayload.debugMeta}
        onClose={() => setCopyFallbackPayload((prev) => ({ ...prev, open: false }))}
      />

      <DataReportModal
        isOpen={dataReportOpen}
        playerId={targetPlayer.id}
        playerName={targetPlayer.name}
        mode="mystery_player"
        onSuccess={(msg) => setReportToast(msg)}
        onClose={() => setDataReportOpen(false)}
      />

      <DataReportToast
        message={reportToast}
        onDismiss={() => setReportToast(null)}
      />
    </main>
  );
};
