import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Check,
  ChevronRight,
  GitCommitHorizontal,
  History,
  Play,
  Table2,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { MODES_CATALOG } from '../data/modesCatalog';
import type {
  DailyModeId,
  GameMode,
  HigherLowerVariant,
  MatchHistoryEntry,
  PlayerStats,
} from '../types/game';
import type { ColumnMatchState, DirectionArrow, MysteryPlayer } from '../types/mysteryPlayer';
import { formatHigherLowerStat, getHigherLowerMetricMeta } from '../utils/higherLowerEngine';
import {
  evaluateMysteryPlayerGuess,
  getDailyMysteryPlayer,
  getMysteryPlayerById,
} from '../utils/mysteryPlayerEngine';
import { MODE_LABELS } from '../utils/storage';
import type { AuthUser } from '../utils/auth';
import { FullTimeSummary } from './FullTimeSummary';
import { FounderVerifiedBadge } from './shared/FounderVerifiedBadge';

interface HistoryViewProps {
  history: MatchHistoryEntry[];
  stats: PlayerStats;
  currentUser?: AuthUser | null;
  embedded?: boolean;
  cetDateKey: string;
  countdownStr: string;
  onPlayMode: (mode: GameMode) => void;
  onLaunchMysteryPlayer: () => void;
  onLaunchTransferChain?: () => void;
  onOpenArchive?: (modeId: DailyModeId) => void;
  onLaunchHigherLower?: (variant?: HigherLowerVariant) => void;
  onOpenModes: () => void;
  onBackHome: () => void;
}

function formatHistoryDate(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Recent match';
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recent match';
  }
}

function getHistoryCellClasses(state: ColumnMatchState): string {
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

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  stats,
  currentUser = null,
  embedded = false,
  cetDateKey,
  countdownStr,
  onPlayMode,
  onLaunchMysteryPlayer,
  onLaunchTransferChain,
  onOpenArchive,
  onLaunchHigherLower,
  onOpenModes,
  onBackHome,
}) => {
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const Wrapper: React.ElementType = embedded ? 'div' : 'main';
  const listWrapperClass = embedded
    ? 'space-y-6'
    : 'mx-auto max-w-[900px] 2xl:max-w-[960px] px-4 pb-16 pt-5 sm:px-8 sm:pt-9 space-y-6';
  const detailNarrowClass = embedded
    ? 'space-y-6'
    : 'mx-auto max-w-[900px] 2xl:max-w-[960px] px-4 pb-16 pt-5 sm:px-8 sm:pt-9 space-y-6';
  const detailWideClass = embedded
    ? 'space-y-6'
    : 'mx-auto max-w-[1100px] 2xl:max-w-[1220px] px-4 pb-16 pt-5 sm:px-8 sm:pt-9 space-y-6';

  const selectedEntry = history.find((item) => item.id === selectedEntryId) ?? null;

  if (selectedEntry) {
    if (selectedEntry.mode === 'mystery_player') {
      const summary = selectedEntry.mysteryPlayerSummary;
      const target =
        (summary?.targetPlayerId ? getMysteryPlayerById(summary.targetPlayerId) : null) ??
        getDailyMysteryPlayer(selectedEntry.cetDateKey);
      const guesses = (summary?.guessIds ?? [])
        .map((id) => getMysteryPlayerById(id))
        .filter((p): p is MysteryPlayer => p !== null);
      const evaluations = guesses.map((g) => evaluateMysteryPlayerGuess(g, target));

      return (
        <Wrapper className={detailWideClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedEntryId(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Match History</span>
            </button>
            <span className="font-mono text-xs text-[#94A3B8]">
              {formatHistoryDate(selectedEntry.completedAt)}
            </span>
          </div>

          <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]">
                <Trophy className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                  Mystery Player · {summary?.targetPlayerName ?? target.name}
                </h1>
                <p className="text-xs sm:text-sm text-[#94A3B8] font-mono tabular-nums mt-0.5">
                  {summary?.won
                    ? `Solved in ${summary.attemptsUsed}/${summary.maxAttempts} attempts`
                    : `Missed (${summary?.attemptsUsed ?? 8}/${summary?.maxAttempts ?? 8})`}
                  {' · '}
                  {selectedEntry.rank}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right font-mono tabular-nums mr-2">
                <div className="text-lg font-bold text-[#A3E635]">
                  {selectedEntry.totalScore.toLocaleString('en-US')}
                  <span className="text-xs font-normal text-[#64748B]"> / 1,000 pts</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onLaunchMysteryPlayer}
                className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                Open Mystery Player
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] overflow-hidden">
            <div className="px-4 py-2 border-b border-[rgba(148,163,184,0.12)] text-[11px] font-mono text-[#64748B] sm:hidden">
              Swipe board horizontally to compare stats →
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/90 text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                    <th className="sticky left-0 z-10 bg-[#0B0F17] py-3 pl-4 pr-2.5">Player</th>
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
                  {evaluations.map((ev) => (
                    <tr key={ev.guess.id}>
                      <td className="sticky left-0 z-10 bg-[#131A26] py-2.5 pl-4 pr-2.5 font-display font-semibold text-[#F8FAFC] whitespace-nowrap shadow-[4px_0_12px_-6px_rgba(0,0,0,0.65)]">
                        {ev.guess.name}
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2.5 py-2 text-center font-medium ${getHistoryCellClasses(ev.team.state)}`}>
                          {ev.team.value}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2.5 py-2 text-center font-medium ${getHistoryCellClasses(ev.country.state)}`}>
                          {ev.country.value}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums ${getHistoryCellClasses(ev.age.state)}`}>
                          {ev.age.value} {formatArrow(ev.age.arrow)}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums ${getHistoryCellClasses(ev.shirtNumber.state)}`}>
                          {ev.shirtNumber.value > 0 ? ev.shirtNumber.value : '—'}{' '}
                          {formatArrow(ev.shirtNumber.arrow)}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums whitespace-nowrap ${getHistoryCellClasses(ev.marketValueMillions.state)}`}>
                          €{ev.marketValueMillions.value}M {formatArrow(ev.marketValueMillions.arrow)}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-bold ${getHistoryCellClasses(ev.position.state)}`}>
                          {ev.position.value}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums ${getHistoryCellClasses(ev.careerGoals.state)}`}>
                          {ev.careerGoals.value} {formatArrow(ev.careerGoals.arrow)}
                        </div>
                      </td>
                      <td className="px-1.5 py-2">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums ${getHistoryCellClasses(ev.trophies.state)}`}>
                          {ev.trophies.value} {formatArrow(ev.trophies.arrow)}
                        </div>
                      </td>
                      <td className="py-2 pl-1.5 pr-4">
                        <div className={`rounded-lg border px-2 py-2 text-center font-mono font-semibold tabular-nums ${getHistoryCellClasses(ev.ballonDorTop30.state)}`}>
                          {ev.ballonDorTop30.value} {formatArrow(ev.ballonDorTop30.arrow)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </Wrapper>
      );
    }

    if (selectedEntry.mode === 'higher_lower') {
      const hlSummary = selectedEntry.higherLowerSummary;
      const hlVariant: HigherLowerVariant = hlSummary?.variant ?? 'stats';
      const hlRounds = hlSummary?.rounds ?? [];
      const correctCount = hlSummary?.correctCount ?? selectedEntry.totalScore;
      const totalRounds = hlSummary?.totalRounds ?? selectedEntry.maxPossibleScore;
      const hlTitle =
        hlVariant === 'off_pitch'
          ? 'Higher or Lower: Off-Pitch'
          : hlVariant === 'transfers'
            ? 'Higher or Lower: Transfers'
            : 'Higher or Lower: Stats';

      return (
        <Wrapper className={detailNarrowClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedEntryId(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Match History</span>
            </button>
            <span className="font-mono text-xs text-[#94A3B8]">
              {formatHistoryDate(selectedEntry.completedAt)}
            </span>
          </div>

          <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]">
                <ArrowUpDown className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                  {hlTitle}
                </h1>
                <p className="text-xs sm:text-sm text-[#94A3B8] font-mono tabular-nums mt-0.5">
                  {correctCount}/{totalRounds} correct
                  {hlSummary ? ` · Best streak ${hlSummary.bestStreak}` : ''}
                  {' · '}
                  {selectedEntry.rank}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right font-mono tabular-nums mr-2">
                <div className="text-lg font-bold text-[#A3E635]">
                  {correctCount}
                  <span className="text-xs font-normal text-[#64748B]"> / {totalRounds}</span>
                </div>
              </div>
              {onLaunchHigherLower && (
                <button
                  type="button"
                  onClick={() => onLaunchHigherLower(hlVariant)}
                  className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
                >
                  Play Again
                </button>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Round-by-Round Breakdown
            </h2>
            <div className="divide-y divide-[rgba(148,163,184,0.12)]">
              {hlRounds.map((item) => {
                const meta = getHigherLowerMetricMeta(item.metric);
                return (
                  <div
                    key={item.roundNumber}
                    className="py-3 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                        <span className="font-mono font-bold text-[#CBD5E1] tabular-nums">
                          {String(item.roundNumber).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-[#A3E635]">{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">Picked {item.choice}</span>
                      </div>
                      <div className="text-sm font-medium text-[#F8FAFC]">
                        <span>{item.playerAName}</span>{' '}
                        <span className="font-mono font-bold text-[#CBD5E1] tabular-nums">
                          ({formatHigherLowerStat(item.statA, item.metric)})
                        </span>{' '}
                        <span className="text-[#64748B]">vs</span>{' '}
                        <span>{item.playerBName}</span>{' '}
                        <span className="font-mono font-bold text-[#A3E635] tabular-nums">
                          ({formatHigherLowerStat(item.statB, item.metric)})
                        </span>
                      </div>
                    </div>

                    {item.isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        <span>{item.isTie ? 'Tie (+1)' : 'Correct'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-400/35 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300">
                        <X className="h-3.5 w-3.5" />
                        <span>Miss</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </Wrapper>
      );
    }

    if (selectedEntry.mode === 'transfer_chain') {
      const tcSummary = selectedEntry.transferChainSummary;
      const tcRounds = tcSummary?.rounds ?? [];
      const correctCount = tcSummary?.correctCount ?? 0;
      const totalRounds = tcSummary?.totalRounds ?? 5;

      return (
        <Wrapper className={detailNarrowClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedEntryId(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Match History</span>
            </button>
            <span className="font-mono text-xs text-[#94A3B8]">
              {formatHistoryDate(selectedEntry.completedAt)}
            </span>
          </div>

          <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]">
                <GitCommitHorizontal className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                  Transfer Chain
                </h1>
                <p className="text-xs sm:text-sm text-[#94A3B8] font-mono tabular-nums mt-0.5">
                  {correctCount}/{totalRounds} solved
                  {tcSummary ? ` · ${tcSummary.hintsUsed} hints` : ''}
                  {' · '}
                  {selectedEntry.rank}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right font-mono tabular-nums mr-2">
                <div className="text-lg font-bold text-[#A3E635]">
                  {selectedEntry.totalScore.toLocaleString('en-US')}
                  <span className="text-xs font-normal text-[#64748B]">
                    {' '}
                    / {selectedEntry.maxPossibleScore.toLocaleString('en-US')} pts
                  </span>
                </div>
              </div>
              {onOpenArchive ? (
                <button
                  type="button"
                  onClick={() => onOpenArchive('transfer_chain')}
                  className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
                >
                  Open Archive
                </button>
              ) : onLaunchTransferChain ? (
                <button
                  type="button"
                  onClick={onLaunchTransferChain}
                  className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
                >
                  Open Transfer Chain
                </button>
              ) : null}
            </div>
          </section>

          <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Round-by-Round Breakdown
            </h2>
            <div className="divide-y divide-[rgba(148,163,184,0.12)]">
              {tcRounds.map((item) => (
                <div
                  key={item.roundNumber}
                  className="py-3 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span className="font-mono font-bold text-[#CBD5E1] tabular-nums">
                        {String(item.roundNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-display text-sm font-bold text-[#F8FAFC]">
                        {item.playerName}
                      </span>
                      {item.usedHint && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-amber-300">Hint used</span>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-[#94A3B8] truncate">
                      {item.clubs.join(' → ')}
                    </div>
                    {!item.isCorrect && (
                      <div className="text-xs text-red-300/90">
                        Picked: {item.guessedPlayerName}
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
        </Wrapper>
      );
    }

    const rawMode = selectedEntry.mode as string;
    const regularMode: GameMode =
      rawMode in MODE_LABELS ? (rawMode as GameMode) : 'rare_call';
    return (
      <FullTimeSummary
        mode={regularMode}
        records={selectedEntry.records}
        totalScore={selectedEntry.totalScore}
        maxPossibleScore={selectedEntry.maxPossibleScore}
        rank={selectedEntry.rank}
        isNewBest={false}
        isDailyMatch={selectedEntry.isDailyMatch}
        cetDateKey={cetDateKey}
        activeDateKey={selectedEntry.cetDateKey}
        countdownStr={countdownStr}
        stats={stats}
        onBackToHistory={() => setSelectedEntryId(null)}
        onOpenArchive={
          !selectedEntry.isDailyMatch &&
          (regularMode === 'club_trail' || regularMode === 'career_trail') &&
          onOpenArchive
            ? () => onOpenArchive(regularMode)
            : undefined
        }
        onPlayAgain={(replayMode) => onPlayMode(replayMode ?? regularMode)}
        onBackToHub={onBackHome}
      />
    );
  }

  return (
    <Wrapper className={listWrapperClass}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          {!embedded && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer mb-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Matchday Hub</span>
            </button>
          )}
          {embedded ? (
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Match History
            </h2>
          ) : (
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Match History
            </h1>
          )}
          <p className="text-sm text-[#94A3B8]">
            Your 10 most recent completed matches. Click any match to inspect its full breakdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!embedded && currentUser && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]">
              <User className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
              <span>{currentUser.username}</span>
              <FounderVerifiedBadge username={currentUser.username} size="sm" />
            </span>
          )}
          <span className="font-mono text-xs text-[#94A3B8] tabular-nums rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#131A26] px-3 py-1.5">
            {history.length} last
          </span>
        </div>
      </div>

      {history.length === 0 ? (
        <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-6 sm:p-10 text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635]">
            <History className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">No completed matches yet</h2>
            <p className="mx-auto max-w-md text-sm text-[#94A3B8]">
              Finish a match in any mode and your scorecard, answers, and score breakdown will appear right here.
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenModes}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
            >
              <Play className="h-4 w-4" />
              <span>Browse Game Modes</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] divide-y divide-[rgba(148,163,184,0.12)] overflow-hidden">
          {history.map((entry) => {
            const isMysteryPlayer = entry.mode === 'mystery_player';
            const isHigherLower = entry.mode === 'higher_lower';
            const isTransferChain = entry.mode === 'transfer_chain';
            const modeMeta =
              isMysteryPlayer || isHigherLower || isTransferChain
                ? null
                : MODES_CATALOG.find((m) => m.id === entry.mode);
            const Icon = isMysteryPlayer
              ? Table2
              : isTransferChain
                ? GitCommitHorizontal
                : isHigherLower
                  ? ArrowUpDown
                  : (modeMeta?.icon ?? History);
            const correctCount = entry.records.filter((r) => r.grade.isCorrect).length;
            const titleLabel =
              entry.mode === 'mystery_player'
                ? 'Mystery Player'
                : entry.mode === 'transfer_chain'
                  ? 'Transfer Chain'
                  : entry.mode === 'higher_lower'
                    ? entry.higherLowerSummary?.variant === 'off_pitch'
                      ? 'Higher or Lower: Off-Pitch'
                      : entry.higherLowerSummary?.variant === 'transfers'
                        ? 'Higher or Lower: Transfers'
                        : 'Higher or Lower: Stats'
                    : entry.isDailyMatch
                      ? 'Daily Quiz'
                      : (MODE_LABELS[entry.mode] ?? 'Classic Match');
            const summaryStat = isMysteryPlayer
              ? entry.mysteryPlayerSummary?.won
                ? `Solved ${entry.mysteryPlayerSummary.attemptsUsed}/${entry.mysteryPlayerSummary.maxAttempts} · ${entry.mysteryPlayerSummary.targetPlayerName}`
                : `Missed ${entry.mysteryPlayerSummary?.maxAttempts ?? 8}/${entry.mysteryPlayerSummary?.maxAttempts ?? 8} · ${entry.mysteryPlayerSummary?.targetPlayerName ?? 'Target'}`
              : isTransferChain
                ? `${entry.transferChainSummary?.correctCount ?? 0}/${entry.transferChainSummary?.totalRounds ?? 5} solved · ${entry.transferChainSummary?.hintsUsed ?? 0} hints`
                : isHigherLower
                  ? `${entry.higherLowerSummary?.correctCount ?? entry.totalScore}/${entry.higherLowerSummary?.totalRounds ?? entry.maxPossibleScore} correct · Streak ${entry.higherLowerSummary?.bestStreak ?? 0}`
                  : `${correctCount}/${entry.records.length} correct`;

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedEntryId(entry.id)}
                className="w-full text-left px-4 py-3.5 sm:px-6 sm:py-4.5 flex items-start sm:items-center justify-between gap-3 sm:gap-4 hover:bg-[#192232]/75 transition-colors cursor-pointer group min-h-[60px]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] text-[#A3E635] shrink-0 group-hover:border-[#A3E635]/50 transition-colors">
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                        {titleLabel}
                      </span>
                      <span className="text-xs font-medium text-[#CBD5E1] truncate">
                        · {entry.rank}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8]">
                      {(entry.playerUsername ?? currentUser?.username) && (
                        <>
                          <span className="inline-flex items-center gap-1 font-medium text-[#CBD5E1]">
                            <span>{entry.playerUsername ?? currentUser?.username}</span>
                            <FounderVerifiedBadge
                              username={entry.playerUsername ?? currentUser?.username}
                              size="sm"
                            />
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3 w-3 text-[#64748B]" />
                        <span>{formatHistoryDate(entry.completedAt)}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{summaryStat}</span>
                      {entry.mode === 'rare_call' &&
                        !entry.isDailyMatch &&
                        typeof entry.percentile === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#A3E635] tabular-nums">
                              Top {Math.max(1, 100 - entry.percentile)}%
                            </span>
                          </>
                        )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm sm:text-base font-bold text-[#A3E635]">
                      {entry.totalScore.toLocaleString('en-US')}
                      <span className="text-xs font-normal text-[#64748B]">
                        {' '}
                        / {entry.maxPossibleScore.toLocaleString('en-US')}
                        {isHigherLower ? '' : ' pts'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#64748B] group-hover:text-[#A3E635] group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            );
          })}
        </section>
      )}
    </Wrapper>
  );
};
