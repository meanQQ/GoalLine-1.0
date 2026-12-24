import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Flame,
  Home,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import {
  getActivePlayersPool,
  resolvePlayerWithLiveAge,
  subscribePlayersPoolUpdated,
} from '../services/playersData';
import type { HigherLowerVariant, MatchHistoryEntry } from '../types/game';
import {
  type HigherLowerChoice,
  type HigherLowerRound,
  type HigherLowerRoundResult,
  TOTAL_HIGHER_LOWER_ROUNDS,
  evaluateHigherLowerPick,
  formatHigherLowerStat,
  generateHigherLowerMatch,
  getHigherLowerMetricMeta,
  getHigherLowerVariantMeta,
  getPlayerStatForMetric,
} from '../utils/higherLowerEngine';
import { soundFX } from '../utils/sound';
import {
  clearHigherLowerRoundState,
  computeRankTitle,
  loadHigherLowerRoundState,
  saveHigherLowerRoundState,
  saveMatchToHistory,
} from '../utils/storage';
import { getActiveUserId, isGuestOrUnauthenticated } from '../utils/auth';
import {
  type ShareCopyDebugMeta,
  buildCanonicalModeUrl,
  copyShareTextWithDiagnostics,
  formatHigherLowerShareText,
} from '../utils/share';
import { AdSlot } from './AdSlot';
import { CopyFallbackModal } from './CopyFallbackModal';
import {
  DataReportModal,
  DataReportToast,
  ReportWrongDataButton,
} from './DataReportModal';
import { ReportIssueModal, ReportIssueTriggerButton } from './ReportIssueModal';
import { DataDisclaimerNote } from './shared/DataDisclaimerNote';

interface HigherLowerViewProps {
  cetDateKey: string;
  variant?: HigherLowerVariant;
  onHistoryUpdated?: (nextHistory: MatchHistoryEntry[]) => void;
  onBackToModes: () => void;
  onBackToHub: () => void;
}

function resolveInitialHigherLowerState(variant: HigherLowerVariant): {
  rounds: HigherLowerRound[];
  currentIndex: number;
  results: HigherLowerRoundResult[];
  currentStreak: number;
  bestStreak: number;
} {
  const pool = getActivePlayersPool();
  const byId = new Map(pool.map((p) => [p.id, p]));
  const saved = loadHigherLowerRoundState({
    variant,
    hasPlayerId: (id) => byId.has(id),
  });
  if (saved) {
    const reconstructedRounds: HigherLowerRound[] = saved.roundSpecs.map((spec) => {
      const playerA = resolvePlayerWithLiveAge(byId.get(spec.playerAId)!);
      const playerB = resolvePlayerWithLiveAge(byId.get(spec.playerBId)!);
      return {
        roundNumber: spec.roundNumber,
        variant,
        metric: spec.metric,
        playerA,
        playerB,
        statA: getPlayerStatForMetric(playerA, spec.metric),
        statB: getPlayerStatForMetric(playerB, spec.metric),
      };
    });
    const reconstructedResults: HigherLowerRoundResult[] = saved.results.map((r, idx) =>
      evaluateHigherLowerPick(reconstructedRounds[idx], r.choice),
    );
    return {
      rounds: reconstructedRounds,
      currentIndex: saved.currentIndex,
      results: reconstructedResults,
      currentStreak: saved.currentStreak,
      bestStreak: saved.bestStreak,
    };
  }
  return {
    rounds: generateHigherLowerMatch(variant),
    currentIndex: 0,
    results: [],
    currentStreak: 0,
    bestStreak: 0,
  };
}

export const HigherLowerView: React.FC<HigherLowerViewProps> = ({
  cetDateKey,
  variant = 'stats',
  onHistoryUpdated,
  onBackToModes,
  onBackToHub,
}) => {
  const initialHigherLowerState = useMemo(
    () => resolveInitialHigherLowerState(variant),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [activeVariant, setActiveVariant] = useState<HigherLowerVariant>(variant);
  const [rounds, setRounds] = useState<HigherLowerRound[]>(initialHigherLowerState.rounds);
  const [currentIndex, setCurrentIndex] = useState(initialHigherLowerState.currentIndex);
  const [results, setResults] = useState<HigherLowerRoundResult[]>(initialHigherLowerState.results);
  const [activeResult, setActiveResult] = useState<HigherLowerRoundResult | null>(null);
  const [currentStreak, setCurrentStreak] = useState(initialHigherLowerState.currentStreak);
  const [bestStreak, setBestStreak] = useState(initialHigherLowerState.bestStreak);
  const [isCompleted, setIsCompleted] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [dataReportTarget, setDataReportTarget] = useState<{
    playerId: string | null;
    playerName: string;
  } | null>(null);
  const [reportToast, setReportToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFallbackPayload, setCopyFallbackPayload] = useState<{
    open: boolean;
    text: string;
    errorReason: string | null;
    debugMeta?: ShareCopyDebugMeta;
  }>({ open: false, text: '', errorReason: null });

  const [poolVersion, setPoolVersion] = useState(0);
  useEffect(() => subscribePlayersPoolUpdated(() => setPoolVersion((v) => v + 1)), []);

  const poolCount = useMemo(() => getActivePlayersPool().length, [poolVersion]);
  const verifiedIgCount = useMemo(
    () =>
      getActivePlayersPool().filter(
        (p) => typeof p.instagramFollowersMillions === 'number' && p.instagramFollowersMillions > 0,
      ).length,
    [poolVersion],
  );

  const variantMeta = useMemo(() => getHigherLowerVariantMeta(activeVariant), [activeVariant]);
  const activeRound = rounds[currentIndex];
  const scoreCount = useMemo(() => results.filter((r) => r.isCorrect).length, [results]);

  useEffect(() => {
    if (isCompleted || rounds.length === 0) return;
    saveHigherLowerRoundState({
      variant: activeVariant,
      roundSpecs: rounds.map((r) => ({
        roundNumber: r.roundNumber,
        metric: r.metric,
        playerAId: r.playerA.id,
        playerBId: r.playerB.id,
      })),
      currentIndex,
      results: results.map((r) => ({
        roundNumber: r.roundNumber,
        metric: r.metric,
        playerAId: r.playerA.id,
        playerBId: r.playerB.id,
        choice: r.choice,
      })),
      currentStreak,
      bestStreak,
    });
  }, [activeVariant, bestStreak, currentIndex, currentStreak, isCompleted, results, rounds]);

  const startMatchForVariant = useCallback((nextVariant: HigherLowerVariant) => {
    clearHigherLowerRoundState();
    setActiveVariant(nextVariant);
    setRounds(generateHigherLowerMatch(nextVariant));
    setCurrentIndex(0);
    setResults([]);
    setActiveResult(null);
    setCurrentStreak(0);
    setBestStreak(0);
    setIsCompleted(false);
  }, []);

  useEffect(() => {
    if (variant !== activeVariant) {
      startMatchForVariant(variant);
    }
  }, [variant, activeVariant, startMatchForVariant]);

  const startFreshMatch = useCallback(() => {
    soundFX.playTap();
    startMatchForVariant(activeVariant);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeVariant, startMatchForVariant]);

  const handlePick = useCallback(
    (choice: HigherLowerChoice) => {
      if (!activeRound || activeResult || isCompleted) return;
      const evaluated = evaluateHigherLowerPick(activeRound, choice);
      setActiveResult(evaluated);
      setResults((prev) => [...prev, evaluated]);

      if (evaluated.isCorrect) {
        soundFX.playCorrect();
        setCurrentStreak((prev) => {
          const next = prev + 1;
          setBestStreak((best) => Math.max(best, next));
          return next;
        });
      } else {
        soundFX.playWrong();
        setCurrentStreak(0);
      }
    },
    [activeRound, activeResult, isCompleted],
  );

  const handleNext = useCallback(() => {
    if (!activeResult) return;
    if (currentIndex < rounds.length - 1) {
      soundFX.playTap();
      setCurrentIndex((prev) => prev + 1);
      setActiveResult(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    clearHigherLowerRoundState();

    const totalCorrect = results.filter((r) => r.isCorrect).length;
    const rank = computeRankTitle(totalCorrect, rounds.length);
    const nextHistory = saveMatchToHistory({
      id: `hist-hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completedAt: new Date().toISOString(),
      mode: 'higher_lower',
      isDailyMatch: false,
      cetDateKey,
      totalScore: totalCorrect,
      maxPossibleScore: rounds.length,
      rank,
      records: [],
      higherLowerSummary: {
        variant: activeVariant,
        correctCount: totalCorrect,
        totalRounds: rounds.length,
        bestStreak,
        rounds: results.map((r) => ({
          roundNumber: r.roundNumber,
          metric: r.metric,
          playerAName: r.playerA.name,
          playerBName: r.playerB.name,
          statA: r.statA,
          statB: r.statB,
          choice: r.choice,
          isCorrect: r.isCorrect,
          isTie: r.isTie,
        })),
      },
    });
    onHistoryUpdated?.(nextHistory);
    soundFX.playFullTimeWhistle();
    setIsCompleted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [
    activeResult,
    activeVariant,
    bestStreak,
    cetDateKey,
    currentIndex,
    onHistoryUpdated,
    results,
    rounds.length,
  ]);

  useEffect(() => {
    if (isCompleted || reportOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented || e.isComposing) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        activeEl?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      if (!activeResult) {
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handlePick('higher');
        } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'l') {
          e.preventDefault();
          handlePick('lower');
        }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        if (tag === 'BUTTON' && e.key === 'Enter') return;
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeResult, handleNext, handlePick, isCompleted, reportOpen]);

  const reportModeName =
    activeVariant === 'off_pitch'
      ? 'Higher or Lower: Off-Pitch'
      : activeVariant === 'transfers'
        ? 'Higher or Lower: Transfers'
        : activeVariant === 'mix'
          ? 'Higher or Lower: Mix'
          : 'Higher or Lower: Stats';

  const contextNote = isCompleted
    ? `Full Time · ${scoreCount}/${rounds.length}`
    : undefined;

  if (isCompleted) {
    const accuracy = rounds.length > 0 ? Math.round((scoreCount / rounds.length) * 100) : 0;
    const rank = computeRankTitle(scoreCount, rounds.length);

    const handleCopyResult = async () => {
      const shareUrl = buildCanonicalModeUrl('higher_lower');
      const authState = getActiveUserId()
        ? 'user'
        : isGuestOrUnauthenticated()
          ? 'guest'
          : 'none';
      const debugMeta: ShareCopyDebugMeta = {
        modeSlug: 'higher_lower',
        score: scoreCount,
        maxScore: rounds.length,
        result: `${rank} (${scoreCount}/${rounds.length})`,
        timestamp: new Date().toISOString(),
        authState,
        historySource: 'live_match',
        shareUrl,
      };
      const text = formatHigherLowerShareText({
        variantTitle: variantMeta.title,
        results,
        scoreCount,
        totalRounds: rounds.length,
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
      <main className="mx-auto max-w-[920px] px-4 pb-16 pt-5 sm:px-8 sm:pb-20 sm:pt-10 space-y-6">
        {/* Concise End-of-Match Summary Card (No Chart) */}
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
                <span>Full Time</span>
                <span aria-hidden="true">·</span>
                <span>{variantMeta.title}</span>
                <span aria-hidden="true">·</span>
                <span>{TOTAL_HIGHER_LOWER_ROUNDS} Rounds</span>
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {rank}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right font-mono tabular-nums">
                <div className="text-xs text-[#94A3B8]">Final Score</div>
                <div className="text-2xl sm:text-3xl font-bold text-[#A3E635]">
                  {scoreCount}
                  <span className="text-sm font-normal text-[#64748B]"> / {rounds.length}</span>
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
                Score
              </div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#A3E635] tabular-nums">
                {scoreCount} / {rounds.length}
              </div>
            </div>
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-3 sm:p-3.5">
              <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Best Streak
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-lg sm:text-xl font-bold text-[#F8FAFC] tabular-nums">
                <Flame className="h-4 w-4 text-amber-400" />
                <span>{bestStreak}</span>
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
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startFreshMatch}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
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

        {/* Round-by-Round Breakdown (No Chart) */}
        <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Round-by-Round Breakdown
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {activeVariant === 'off_pitch'
                  ? 'Every verified matchup across live Age and public Instagram Followers.'
                  : activeVariant === 'transfers'
                    ? 'Every verified transfer valuation (€M) matchup across 10 rounds.'
                    : 'Every stat matchup across Goals (G), Assists (A), and Total G+A.'}
              </p>
            </div>
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
              {results.length} Rounds
            </span>
          </div>

          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {results.map((item) => {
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
                      <span>{item.playerA.name}</span>{' '}
                      <span className="font-mono font-bold text-[#CBD5E1] tabular-nums">
                        ({formatHigherLowerStat(item.statA, item.metric)})
                      </span>{' '}
                      <span className="text-[#64748B]">vs</span>{' '}
                      <span>{item.playerB.name}</span>{' '}
                      <span className="font-mono font-bold text-[#A3E635] tabular-nums">
                        ({formatHigherLowerStat(item.statB, item.metric)})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                    <ReportWrongDataButton
                      iconOnly
                      onClick={() =>
                        setDataReportTarget({
                          playerId: item.playerB.id,
                          playerName: `${item.playerA.name} vs ${item.playerB.name}`,
                        })
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <DataDisclaimerNote className="text-center" />

        <AdSlot placement="post_match" format="banner" />

        <ReportIssueModal
          isOpen={reportOpen}
          defaultType="bug"
          modeName={reportModeName}
          contextNote={contextNote}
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
          isOpen={Boolean(dataReportTarget)}
          playerId={dataReportTarget?.playerId}
          playerName={dataReportTarget?.playerName ?? ''}
          mode="higher_lower"
          onSuccess={(msg) => setReportToast(msg)}
          onClose={() => setDataReportTarget(null)}
        />

        <DataReportToast
          message={reportToast}
          onDismiss={() => setReportToast(null)}
        />
      </main>
    );
  }

  if (!activeRound) {
    return (
      <main className="mx-auto max-w-[680px] px-5 pb-20 pt-10">
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-6 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-[#F8FAFC]">
            Match Not Ready
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Unable to load this Higher or Lower matchup. Start a fresh match or head back to Modes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startFreshMatch}
              className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
            >
              Start Fresh Match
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

  const metricMeta = getHigherLowerMetricMeta(activeRound.metric);
  const isLastRound = currentIndex === rounds.length - 1;
  const formattedStatA = formatHigherLowerStat(activeRound.statA, activeRound.metric);
  const formattedStatB = formatHigherLowerStat(activeRound.statB, activeRound.metric);
  const hideAgeInSubtitle = activeRound.metric === 'age';

  return (
    <main className="mx-auto max-w-[960px] px-4 pb-16 pt-4 sm:px-8 sm:pb-20 sm:pt-9 space-y-5 sm:space-y-6">
      {/* Top Mode Bar & Variant Switcher */}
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
            <span className="text-xs font-semibold text-[#A3E635]">{variantMeta.title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 font-mono text-sm text-[#CBD5E1] tabular-nums">
              <Flame className="h-4 w-4 text-[#A3E635]" />
              <span>{currentStreak}</span>
            </div>

            <div className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
              {scoreCount} / {rounds.length}
            </div>

            <ReportIssueTriggerButton
              compact
              reportOnly
              onClick={() => setReportOpen(true)}
            />
          </div>
        </div>

        {/* 10-Round Progress Segments */}
        <div className="grid grid-cols-10 gap-1 sm:gap-1.5" aria-label="Round progress">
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
                key={`${r.roundNumber}-${r.playerA.id}-${r.playerB.id}`}
                className={`h-1.5 rounded-full transition-colors ${barClass}`}
              />
            );
          })}
        </div>
      </div>

      {/* Main Duel Board */}
      <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-4 sm:p-8 space-y-5 sm:space-y-6">
        <div className="border-b border-[rgba(148,163,184,0.12)] pb-4">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-[#94A3B8]">
              Metric · {metricMeta.code}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              {metricMeta.label}
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              {activeRound.metric === 'instagram'
                ? `${metricMeta.detail} (${verifiedIgCount} verified profiles).`
                : `${metricMeta.detail} across ${poolCount} active players & free agents.`}
            </p>
          </div>
        </div>

        {/* Player A vs Player B Comparison Grid */}
        <div className="grid gap-3.5 sm:gap-4 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
          {/* Player A (Revealed Benchmark) */}
          <div className="flex flex-col justify-between rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] p-4 sm:p-6 space-y-4 sm:space-y-5 min-w-0">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Player A · Benchmark
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                {activeRound.playerA.name}
              </h2>
              <div className="text-xs sm:text-sm text-[#94A3B8]">
                {activeRound.playerA.team} · {activeRound.playerA.country} ·{' '}
                <span className="font-mono text-[#CBD5E1]">{activeRound.playerA.position}</span>
                {!hideAgeInSubtitle && (
                  <>
                    {' · '}
                    <span className="font-mono tabular-nums">{activeRound.playerA.age} yrs</span>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26] px-4 py-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                {metricMeta.label}
              </div>
              <div className="mt-1 font-mono text-3xl sm:text-5xl font-bold text-[#A3E635] tabular-nums">
                {formattedStatA}
              </div>
              {activeRound.metric === 'ga' && (
                <div className="mt-1.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                  {activeRound.playerA.careerGoals}G + {activeRound.playerA.careerAssists}A
                </div>
              )}
              {activeRound.metric === 'age' && (
                <div className="mt-1.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                  Born {activeRound.playerA.birthDate}
                </div>
              )}
            </div>
          </div>

          {/* VS Separator */}
          <div className="flex items-center justify-center">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] font-mono text-xs font-bold text-[#CBD5E1]">
              VS
            </div>
          </div>

          {/* Player B (Target) */}
          <div
            className={`flex flex-col justify-between rounded-xl border p-4 sm:p-6 space-y-4 sm:space-y-5 transition-colors min-w-0 ${
              !activeResult
                ? 'border-[#A3E635]/35 bg-[#0B0F17]'
                : activeResult.isCorrect
                  ? 'border-emerald-400/55 bg-emerald-500/[0.06]'
                  : 'border-red-400/55 bg-red-500/[0.06]'
            }`}
          >
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Player B ·{' '}
                {activeRound.metric === 'age'
                  ? `Is ${activeRound.playerB.name.split(' ').slice(-1)[0]}...`
                  : `Does ${activeRound.playerB.name.split(' ').slice(-1)[0]} have...`}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                {activeRound.playerB.name}
              </h2>
              <div className="text-xs sm:text-sm text-[#94A3B8]">
                {activeRound.playerB.team} · {activeRound.playerB.country} ·{' '}
                <span className="font-mono text-[#CBD5E1]">{activeRound.playerB.position}</span>
                {!hideAgeInSubtitle && (
                  <>
                    {' · '}
                    <span className="font-mono tabular-nums">{activeRound.playerB.age} yrs</span>
                  </>
                )}
              </div>
            </div>

            {!activeResult ? (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => handlePick('higher')}
                  className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-2.5 sm:px-4 py-3.5 text-emerald-200 hover:border-[#A3E635] hover:bg-[#A3E635] hover:text-[#0B0F17] transition-all cursor-pointer min-h-[76px]"
                >
                  <ArrowUp className="h-5 w-5" />
                  <span className="font-display text-base font-bold">Higher</span>
                  <span className="font-mono text-[11px] opacity-85 tabular-nums text-center">
                    &gt; {formattedStatA}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePick('lower')}
                  className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/12 px-2.5 sm:px-4 py-3.5 text-amber-200 hover:border-[#A3E635] hover:bg-[#A3E635] hover:text-[#0B0F17] transition-all cursor-pointer min-h-[76px]"
                >
                  <ArrowDown className="h-5 w-5" />
                  <span className="font-display text-base font-bold">Lower</span>
                  <span className="font-mono text-[11px] opacity-85 tabular-nums text-center">
                    &lt; {formattedStatA}
                  </span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] px-4 py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
                    {metricMeta.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      activeResult.isCorrect ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    {activeResult.isCorrect ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <X className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {activeResult.isTie
                        ? 'Tie · Point Awarded'
                        : activeResult.isCorrect
                          ? 'Point Awarded'
                          : 'Missed'}
                    </span>
                  </span>
                </div>

                <div
                  className={`mt-1 font-mono text-3xl sm:text-5xl font-bold tabular-nums ${
                    activeResult.isCorrect ? 'text-emerald-300' : 'text-red-300'
                  }`}
                >
                  {formattedStatB}
                </div>

                {activeRound.metric === 'ga' && (
                  <div className="mt-1.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                    {activeRound.playerB.careerGoals}G + {activeRound.playerB.careerAssists}A
                  </div>
                )}
                {activeRound.metric === 'age' && (
                  <div className="mt-1.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                    Born {activeRound.playerB.birthDate}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Post-Pick Feedback & Next Action */}
        {activeResult && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(148,163,184,0.14)] pt-5">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <div className="text-sm font-medium text-[#E2E8F0]">{activeResult.feedback}</div>
              <ReportWrongDataButton
                onClick={() =>
                  setDataReportTarget({
                    playerId: activeResult.playerB.id,
                    playerName: `${activeResult.playerA.name} vs ${activeResult.playerB.name}`,
                  })
                }
              />
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-6 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
            >
              <span>{isLastRound ? 'View Match Summary' : 'Next Round'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      <DataDisclaimerNote className="text-center" />

      <ReportIssueModal
        isOpen={reportOpen}
        reportOnly
        modeName={reportModeName}
        onClose={() => setReportOpen(false)}
      />

      <DataReportModal
        isOpen={Boolean(dataReportTarget)}
        playerId={dataReportTarget?.playerId}
        playerName={dataReportTarget?.playerName ?? ''}
        mode="higher_lower"
        onSuccess={(msg) => setReportToast(msg)}
        onClose={() => setDataReportTarget(null)}
      />

      <DataReportToast
        message={reportToast}
        onDismiss={() => setReportToast(null)}
      />
    </main>
  );
};
