import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Flame,
  History,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import duelTeaserImg from '../assets/images/duel_1v1_stadium_teaser_1797535541352.jpg';
import {
  FEATURED_MODES,
  MODES_CATALOG,
  PLAYABLE_MODE_META,
  RANK_LADDER,
  RECOMMENDED_STARTER_MODE_IDS,
  formatPlayedTimeAgo,
} from '../data/modesCatalog';
import type {
  DailyModeId,
  GameMode,
  MatchHistoryEntry,
  PlayableModeSlug,
  PlayerStats,
  RecentPlayedMode,
} from '../types/game';
import { loadDailyArchiveEntry } from '../utils/dailyArchive';
import type { DailyQuizResult } from '../utils/dailyQuiz';
import { MODE_LABELS, computeRecentModesFromSources } from '../utils/storage';
import { AdSlot } from './AdSlot';
import { GoalLineBrand } from './GoalLineLogo';

interface MatchdayHubProps {
  selectedMode: GameMode;
  isGuest: boolean;
  onSelectMode: (mode: GameMode) => void;
  onStartMatch: (mode?: GameMode) => void;
  onStartDailyQuiz: () => void;
  onViewDailyResult: () => void;
  onLaunchMysteryPlayer: () => void;
  onLaunchTransferChain: () => void;
  onLaunchHigherLower: () => void;
  onOpenModesDirectory: () => void;
  onOpenCareer: () => void;
  onOpenHistory: () => void;
  onRequireAuth: (reason?: string) => void;
  dailyResult: DailyQuizResult | null;
  cetDateKey: string;
  countdownStr: string;
  stats: PlayerStats;
  history: MatchHistoryEntry[];
  recentModes: RecentPlayedMode[];
  isLoading: boolean;
  errorMessage: string | null;
}

const HISTORY_MODE_TITLES: Record<MatchHistoryEntry['mode'], string> = {
  ...MODE_LABELS,
  mystery_player: 'Mystery Player',
  higher_lower: 'Higher or Lower',
  transfer_chain: 'Transfer Chain',
};

export const MatchdayHub: React.FC<MatchdayHubProps> = ({
  selectedMode,
  isGuest,
  onSelectMode,
  onStartMatch,
  onStartDailyQuiz,
  onViewDailyResult,
  onLaunchMysteryPlayer,
  onLaunchTransferChain,
  onLaunchHigherLower,
  onOpenModesDirectory,
  onOpenCareer,
  onOpenHistory,
  onRequireAuth,
  dailyResult,
  cetDateKey,
  countdownStr,
  stats,
  history,
  recentModes,
  isLoading,
  errorMessage,
}) => {
  const [duelImgFailed, setDuelImgFailed] = useState(false);
  const [duelToastVisible, setDuelToastVisible] = useState(false);
  const duelToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (duelToastTimerRef.current) {
        clearTimeout(duelToastTimerRef.current);
      }
    };
  }, []);

  const handleDuelTeaserClick = () => {
    setDuelToastVisible(true);
    if (duelToastTimerRef.current) {
      clearTimeout(duelToastTimerRef.current);
    }
    duelToastTimerRef.current = setTimeout(() => {
      setDuelToastVisible(false);
      duelToastTimerRef.current = null;
    }, 2400);
  };

  const accuracy =
    stats.totalRounds > 0 ? Math.round((stats.correctRounds / stats.totalRounds) * 100) : 0;

  const activeModeObj = MODES_CATALOG.find((m) => m.id === selectedMode) ?? MODES_CATALOG[0];

  useEffect(() => {
    if (isLoading) return;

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
      onStartMatch(selectedMode);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoading, onStartMatch, selectedMode]);

  const selectedDailyLocked =
    isGuest && (selectedMode === 'club_trail' || selectedMode === 'career_trail');
  const selectedDailyDone =
    !isGuest &&
    (selectedMode === 'club_trail' || selectedMode === 'career_trail') &&
    Boolean(loadDailyArchiveEntry(selectedMode, cetDateKey));

  const latestMatch = history[0] ?? null;
  const recentFive = history.slice(0, 5);
  const shelfState = useMemo(
    () => computeRecentModesFromSources({ recentModes, history, maxItems: 5 }),
    [recentModes, history],
  );
  const recentModesToShow = shelfState.modes;
  const showModesDebug = import.meta.env.VITE_DEBUG_MODES === 'true';

  useEffect(() => {
    console.debug('[GoalLine:ModesShelf]', {
      rawCount: shelfState.rawCount,
      normalizedCount: shelfState.normalizedCount,
      branch: shelfState.branch,
      isGuest,
      modes: shelfState.modes.map((m) => m.modeId),
      ...(shelfState.error ? { error: shelfState.error } : {}),
    });
  }, [shelfState, isGuest]);

  const launchPlayableMode = (modeId: PlayableModeSlug) => {
    const meta = PLAYABLE_MODE_META[modeId];
    if (isGuest && meta.requiresAccount) {
      onRequireAuth(`Sign up or log in to unlock ${meta.title} and all daily challenges.`);
      return;
    }
    switch (modeId) {
      case 'daily_quiz':
        if (dailyResult) {
          onViewDailyResult();
        } else {
          onStartDailyQuiz();
        }
        return;
      case 'mystery_player':
        onLaunchMysteryPlayer();
        return;
      case 'transfer_chain':
        onLaunchTransferChain();
        return;
      case 'higher_lower':
        onLaunchHigherLower();
        return;
      default:
        onStartMatch(modeId);
    }
  };

  const tickerItems = [
    `DAILY QUIZ (${cetDateKey} CET): ${
      dailyResult
        ? `DONE · NEXT IN ${countdownStr} CET`
        : '5 STAGES · FACT CHECK TO MYSTERY DOSSIER'
    }`,
    'DAILY MODES + 45-DAY ARCHIVE: MYSTERY PLAYER · TRANSFER CHAIN · CLUB TRAIL · CAREER TRAIL',
    'UNLIMITED MODES: RARE CALL · CHRONOLOGY · TRUE OR FALSE · HIGHER OR LOWER',
    'ALL MODES: 1,000 PTS MAX PER MATCH',
    'RARE CALL: 30S CLOCK · 80M+ WORLDIE ZONE',
    'RANK LADDER: SUNDAY LEAGUE TO TOUCHLINE LEGEND (780+ PTS)',
  ];

  return (
    <main className="w-full mx-auto max-w-[1060px] 2xl:max-w-[1220px] overflow-x-clip px-3.5 pb-16 pt-2.5 sm:px-8 sm:pb-20 sm:pt-8 space-y-3.5 sm:space-y-8">
      {/* Live Broadcast Ticker */}
      <div
        aria-label="Matchday ticker"
        className="w-full max-w-full overflow-hidden rounded-lg border border-emerald-400/18 bg-[#131A26]/90 py-1.5 sm:py-2 shadow-[0_4px_20px_-10px_rgba(16,185,129,0.2)]"
      >
        <div className="flex w-max animate-ticker items-center gap-8 whitespace-nowrap font-mono text-xs text-[#94A3B8]">
          {[...tickerItems, ...tickerItems].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A3E635]" aria-hidden="true" />
              <span className={idx % tickerItems.length === 0 ? 'text-[#F8FAFC] font-medium' : ''}>
                {item}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Focused Hero / Active Match + Daily Quiz Row */}
      <motion.section
        id="matchday"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.18)] bg-gradient-to-br from-[#131A26] via-[#131A26] to-[#0E1C1D] p-3.5 sm:p-6 lg:p-10 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.7)]"
      >
        {/* Floodlight ambient cones */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-[#A3E635]/[0.04] blur-3xl animate-floodlight"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-12 h-80 w-80 rounded-full bg-slate-300/[0.04] blur-3xl animate-floodlight"
        />

        {/* Tactical pitch linework SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 400"
          className="pointer-events-none absolute -right-12 -top-8 h-[360px] w-[500px] text-[#94A3B8]/[0.07]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="60" y="30" width="500" height="340" />
          <line x1="310" y1="30" x2="310" y2="370" />
          <circle cx="310" cy="200" r="64" />
          <circle cx="310" cy="200" r="3" fill="currentColor" />
          <rect x="440" y="105" width="120" height="190" />
          <rect x="515" y="150" width="45" height="100" />
          <path d="M 440 155 A 55 55 0 0 0 440 245" />
        </svg>

        <div className="relative z-10 grid gap-3.5 sm:gap-6 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-6 lg:items-stretch">
          {/* Compact Hero Header & Description */}
          <div className="order-1 lg:col-span-7 lg:col-start-1 lg:row-start-1 min-w-0 space-y-1.5 md:space-y-4">
            <div className="hidden md:block">
              <GoalLineBrand size="lg" />
            </div>

            <div className="hidden md:flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#94A3B8]">
              <span>Daily Quiz</span>
              <span aria-hidden="true">·</span>
              <span>Football IQ Challenges</span>
            </div>

            <h1 className="font-display text-[22px] leading-[1.15] font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-5xl lg:leading-[1.08] text-balance">
              Test your football IQ across every matchday mode.
            </h1>

            <p className="max-w-xl text-[13px] leading-snug text-[#94A3B8] md:text-base md:leading-relaxed">
              Play today’s Daily Quiz or launch your active match—order key moments, find rare
              answers, and solve club and player clues for up to 1,000 points.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
              >
                {errorMessage}
              </div>
            )}
          </div>

          {/* Matchday Prime Broadcast Card (Daily Quiz · 00:00 CET) — Ordered immediately after compact hero on mobile */}
          <div
            id="daily-quiz-card"
            className="order-2 lg:order-none lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2 flex flex-col min-w-0"
          >
            <div
              className={`relative overflow-hidden flex flex-1 flex-col justify-between rounded-xl border p-4 sm:p-6 space-y-3 sm:space-y-5 transition-colors duration-300 ${
                dailyResult
                  ? 'border-emerald-400/35 bg-[#0B0F17]/92 shadow-[0_18px_45px_-20px_rgba(16,185,129,0.28)]'
                  : 'border-[#A3E635]/40 bg-[#0B0F17]/92 shadow-[0_18px_45px_-16px_rgba(163,230,53,0.3)]'
              }`}
            >
              {/* Crisp Broadcast Top Accent Frame */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#A3E635] via-emerald-400 to-[#A3E635]/35"
              />

              <div className="space-y-3 sm:space-y-4 pt-0.5 sm:pt-1">
                {/* Matchday Prime Edition / Status Header */}
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="font-display tracking-wide uppercase text-[#A3E635]">
                      Matchday Prime
                    </span>
                    <span aria-hidden="true" className="text-[#64748B]">
                      ·
                    </span>
                    <span className={dailyResult ? 'text-emerald-400' : 'text-[#F8FAFC]'}>
                      {dailyResult ? 'Completed' : 'Daily Edition'}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#94A3B8] tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[#A3E635]/80" />
                    <span>{cetDateKey} CET</span>
                  </span>
                </div>

                {/* 5-Segment Daily Broadcast Progress Bar */}
                <div className="grid grid-cols-5 gap-1.5" aria-label="Daily Quiz 5-round status">
                  {Array.from({ length: 5 }).map((_, idx) => {
                    const state = dailyResult?.roundStates?.[idx];
                    let segClass = 'bg-[#192232] border border-[rgba(148,163,184,0.16)]';
                    if (dailyResult) {
                      if (state === 'correct') {
                        segClass = 'bg-emerald-400 shadow-[0_0_10px_-2px_rgba(52,211,153,0.7)]';
                      } else if (state === 'partial') {
                        segClass = 'bg-amber-400';
                      } else if (state === 'miss') {
                        segClass = 'bg-red-500/80';
                      } else {
                        segClass =
                          idx < dailyResult.correctCount
                            ? 'bg-emerald-400 shadow-[0_0_10px_-2px_rgba(52,211,153,0.7)]'
                            : 'bg-red-500/75';
                      }
                    } else if (idx === 0) {
                      segClass = 'bg-[#A3E635]/45 border border-[#A3E635]/60';
                    }
                    return (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-full transition-all duration-300 ${segClass}`}
                      />
                    );
                  })}
                </div>

                <div className="border-t border-[rgba(148,163,184,0.12)] pt-3">
                  {!dailyResult ? (
                    <div className="space-y-2.5 sm:space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]">
                          Today’s Daily Quiz
                        </h2>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#94A3B8] tabular-nums">
                          <Timer className="h-3 w-3 text-[#A3E635]" />
                          <span>Resets {countdownStr}</span>
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm leading-snug sm:leading-relaxed text-[#94A3B8]">
                        Five progressive stages — Fact Check, Football IQ, Stat Duel, Chronology,
                        and Mystery Dossier (1,000 pts max). Resets daily at 00:00 CET.
                      </p>
                      <button
                        type="button"
                        onClick={onStartDailyQuiz}
                        className="mt-0.5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer min-h-[46px]"
                      >
                        <span>Play Daily Quiz</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs text-[#94A3B8]">Today’s Daily Score</div>
                        <div className="mt-1 flex items-baseline justify-between gap-3">
                          <div className="font-mono text-2xl font-bold text-[#A3E635] tabular-nums">
                            {dailyResult.score}
                            <span className="text-sm font-normal text-[#64748B]">
                              /{dailyResult.maxScore} pts
                            </span>
                          </div>
                          <span className="text-sm font-semibold text-[#F8FAFC]">
                            {dailyResult.rank}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#94A3B8] font-mono tabular-nums">
                          {dailyResult.correctCount}/{dailyResult.totalRounds} rounds won ·{' '}
                          {Math.round((dailyResult.correctCount / dailyResult.totalRounds) * 100)}%
                          accuracy
                        </div>
                      </div>

                      <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#131A26] px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#CBD5E1]">
                          <Timer className="h-4 w-4 text-[#A3E635]" />
                          <span>Next Reset (00:00 CET)</span>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
                          Next in {countdownStr} CET
                        </span>
                      </div>

                      {dailyResult.records && dailyResult.records.length > 0 && (
                        <button
                          type="button"
                          onClick={onViewDailyResult}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#192232] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/60 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
                        >
                          <span>View Breakdown &amp; Curve</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Career Snapshot + Link to Career Tab */}
              <div className="pt-3 border-t border-[rgba(148,163,184,0.12)] space-y-2.5">
                <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
                  <div>
                    <div className="text-[11px] text-[#94A3B8]">Streak</div>
                    <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                      <Flame className="h-3.5 w-3.5 text-amber-400" />
                      <span>{stats.currentStreak}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#94A3B8]">Best Score</div>
                    <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-base font-bold text-[#F8FAFC] tabular-nums">
                      <Trophy className="h-3.5 w-3.5 text-amber-400" />
                      <span>{stats.bestScore}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#94A3B8]">Accuracy</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-emerald-300 tabular-nums">
                      {accuracy}%
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onOpenCareer}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>Personal Bests &amp; Rank Ladder</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Active-Mode CTA & Browse All Modes — below Daily Quiz on mobile (<1024px), bottom-left on desktop (lg+) */}
          <div className="order-3 lg:order-none lg:col-span-7 lg:col-start-1 lg:row-start-2 flex flex-col justify-end min-w-0">
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-4">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => onStartMatch(selectedMode)}
                className="inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#A3E635]/45 bg-[#192232] lg:border-transparent lg:bg-[#A3E635] px-5 sm:px-6 py-3.5 text-sm font-bold text-[#F8FAFC] lg:text-[#0B0F17] hover:border-[#A3E635] lg:hover:bg-[#84CC16] lg:hover:shadow-[0_0_24px_-4px_rgba(163,230,53,0.45)] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 hover:-translate-y-0.5 cursor-pointer min-h-[48px] whitespace-nowrap"
              >
                <span>
                  {isLoading
                    ? 'Preparing Matchday...'
                    : selectedDailyLocked
                      ? `Unlock ${activeModeObj.title}`
                      : selectedDailyDone
                        ? `View ${activeModeObj.title} Result`
                        : `Start ${activeModeObj.title}`}
                </span>
                {selectedDailyLocked ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenModesDirectory}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#192232] px-5 py-3.5 text-sm font-medium text-[#E2E8F0] hover:border-[#A3E635]/45 hover:text-white transition-all duration-200 min-h-[48px] whitespace-nowrap cursor-pointer"
              >
                <span>Browse All Modes</span>
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Prominent 1v1 vs Friend Broadcast Teaser Card */}
      <section aria-labelledby="duel-teaser-heading">
        <button
          type="button"
          onClick={handleDuelTeaserClick}
          className="group relative w-full overflow-hidden rounded-xl border border-[#A3E635]/35 bg-[#0B0F17] text-left transition-all duration-200 hover:border-[#A3E635]/65 cursor-pointer min-h-[200px] sm:min-h-[270px] flex flex-col justify-between p-4 sm:p-9 shadow-[0_20px_50px_-22px_rgba(16,185,129,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
        >
          {/* Stadium Duel Artwork + Fallback */}
          {!duelImgFailed ? (
            <img
              src={duelTeaserImg}
              alt="Head-to-head football duel under stadium floodlights"
              referrerPolicy="no-referrer"
              onError={() => setDuelImgFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0B0F17] via-[#131A26] to-[#0E241C]"
            />
          )}

          {/* Measured Broadcast Contrast Scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0F17]/95 via-[#0B0F17]/75 to-[#0B0F17]/35"
          />

          {/* Top Bar: Mode Type + Bold Coming Soon Overlay Badge */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#CBD5E1]">
              <Swords className="h-4 w-4 text-[#A3E635]" />
              <span>Head-to-Head Online Mode</span>
            </div>

            <span className="inline-flex items-center rounded-md border border-[#A3E635]/75 bg-[#0B0F17]/90 px-3 py-1.5 font-mono text-xs font-extrabold uppercase tracking-widest text-[#A3E635] shadow-[0_6px_20px_-6px_rgba(163,230,53,0.45)]">
              COMING SOON
            </span>
          </div>

          {/* Main Broadcast Title + 1-Line Teaser */}
          <div className="relative z-10 mt-6 sm:mt-8 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <h2
                id="duel-teaser-heading"
                className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] text-balance"
              >
                1v1 vs Friend
              </h2>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
                Challenge friends in real-time football trivia duels.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {duelToastVisible ? (
                <span
                  role="status"
                  className="inline-flex items-center rounded-lg border border-[#A3E635]/50 bg-[#0B0F17]/92 px-3.5 py-2 font-mono text-xs font-semibold text-[#A3E635]"
                >
                  Coming Soon — In Development
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-lg border border-[rgba(148,163,184,0.28)] bg-[#0B0F17]/80 px-4 py-2 text-xs font-semibold text-[#E2E8F0] group-hover:border-[#A3E635]/60 group-hover:text-[#A3E635] transition-colors">
                  <span>Head-to-Head Lobby</span>
                  <Lock className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </div>
        </button>
      </section>

      {/* Compact Featured Modes Row */}
      <section aria-labelledby="featured-modes-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="featured-modes-heading"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]"
            >
              Featured Modes
            </h2>
            <p className="mt-0.5 text-sm text-[#94A3B8]">
              Pick a spotlight challenge or open the full directory.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenModesDirectory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#131A26] px-4 py-2 text-xs sm:text-sm font-semibold text-[#E2E8F0] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
          >
            <span>Browse All Modes ({MODES_CATALOG.length + 5})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_MODES.map((mode, idx) => {
            const Icon = mode.icon;
            const isSelected = selectedMode === mode.id;
            const isDaily = mode.schedule === 'daily';
            const isLockedForGuest = isGuest && isDaily;
            const dailyEntry =
              !isGuest && isDaily && (mode.id === 'club_trail' || mode.id === 'career_trail')
                ? loadDailyArchiveEntry(mode.id as DailyModeId, cetDateKey)
                : null;
            const handleSelectCard = () => {
              if (isLockedForGuest) {
                onRequireAuth(
                  `Sign up or log in to unlock ${mode.title} and all daily challenges.`,
                );
                return;
              }
              onSelectMode(mode.id);
            };
            return (
              <motion.div
                key={mode.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected && !isLockedForGuest}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                onClick={handleSelectCard}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCard();
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer min-h-[168px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
                  isLockedForGuest
                    ? 'border-[rgba(148,163,184,0.16)] bg-[#131A26]/75 hover:border-amber-400/45'
                    : isSelected
                      ? 'border-[#A3E635]/80 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                      : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${
                          isSelected && !isLockedForGuest
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                        {isDaily ? 'Daily' : 'Unlimited'}
                      </span>
                    </div>
                    {isLockedForGuest ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                        <Lock className="h-3 w-3" />
                        <span>Account</span>
                      </span>
                    ) : (
                      isSelected && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A3E635]">
                          <Check className="h-3 w-3" />
                          <span>Selected</span>
                        </span>
                      )
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                      {mode.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                      {mode.subtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[rgba(148,163,184,0.1)] space-y-2.5">
                  <div className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                    {isLockedForGuest
                      ? 'Locked for guests · Free account unlocks'
                      : dailyEntry
                        ? `Done today · ${dailyEntry.compactSummary}`
                        : isDaily
                          ? `Daily · Next in ${countdownStr} CET`
                          : `Unlimited · ${mode.mechanicTag}`}
                  </div>

                  {isSelected && !isLockedForGuest && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartMatch(mode.id);
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[38px] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <span>{dailyEntry ? 'View Result' : 'Kick Off'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Smart Modes Shelf: Recommended Modes (0 played) OR Recent Modes (1–5 unique played) */}
      <section aria-labelledby="smart-modes-shelf-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              {recentModesToShow.length === 0 ? (
                <Sparkles className="h-4 w-4 text-[#A3E635]" />
              ) : (
                <History className="h-4 w-4 text-[#A3E635]" />
              )}
              <h2
                id="smart-modes-shelf-heading"
                className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]"
              >
                {recentModesToShow.length === 0 ? 'Recommended Modes' : 'Recent Modes'}
              </h2>
            </div>
            <p className="mt-0.5 text-sm text-[#94A3B8]">
              {recentModesToShow.length === 0
                ? 'Curated starter challenges to kick off your GoalLine matchday.'
                : 'Your most recently played modes, ready for another kick off.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {showModesDebug && (
              <span className="rounded border border-[rgba(148,163,184,0.2)] bg-[#0B0F17]/80 px-2 py-0.5 font-mono text-[10px] text-[#94A3B8] tabular-nums">
                raw:{shelfState.rawCount} · unique:{shelfState.normalizedCount} · branch:
                {shelfState.branch}
              </span>
            )}
            {recentModesToShow.length > 0 && (
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {recentModesToShow.length}{' '}
                {recentModesToShow.length === 1 ? 'mode played' : 'modes played'}
              </span>
            )}
          </div>
        </div>

        {recentModesToShow.length === 0 ? (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {RECOMMENDED_STARTER_MODE_IDS.map((modeId) => {
              const meta = PLAYABLE_MODE_META[modeId];
              const Icon = meta.icon;
              const isLockedForGuest = isGuest && meta.requiresAccount;

              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => launchPlayableMode(modeId)}
                  className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer min-h-[144px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
                    isLockedForGuest
                      ? 'border-[rgba(148,163,184,0.16)] bg-[#131A26]/75 hover:border-amber-400/45'
                      : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/55 hover:bg-[#192232]/85'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#A3E635]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                          {meta.badge}
                        </span>
                      </div>
                      {isLockedForGuest ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                          <Lock className="h-3 w-3" />
                          <span>Account</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#A3E635]">Starter</span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                        {meta.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                        {meta.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[rgba(148,163,184,0.1)] flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className={isLockedForGuest ? 'text-amber-300' : 'text-[#A3E635]'}>
                      {isLockedForGuest ? 'Unlock Mode' : 'Kick Off'}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 ${
                        isLockedForGuest ? 'text-amber-300' : 'text-[#A3E635]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className={`grid gap-3.5 ${
              recentModesToShow.length === 1
                ? 'grid-cols-1 max-w-md'
                : recentModesToShow.length === 2
                  ? 'sm:grid-cols-2'
                  : recentModesToShow.length === 3
                    ? 'sm:grid-cols-3'
                    : recentModesToShow.length === 4
                      ? 'sm:grid-cols-2 lg:grid-cols-4'
                      : 'sm:grid-cols-2 lg:grid-cols-5'
            }`}
          >
            {recentModesToShow.map((recent) => {
              const meta = PLAYABLE_MODE_META[recent.modeId];
              const Icon = meta.icon;
              const isLockedForGuest = isGuest && meta.requiresAccount;

              return (
                <button
                  key={recent.modeId}
                  type="button"
                  onClick={() => launchPlayableMode(recent.modeId)}
                  className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer min-h-[138px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
                    isLockedForGuest
                      ? 'border-[rgba(148,163,184,0.16)] bg-[#131A26]/75 hover:border-amber-400/45'
                      : 'border-[rgba(148,163,184,0.18)] bg-[#131A26] hover:border-[#A3E635]/60 hover:bg-[#192232]/85'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A3E635]/30 bg-[#0B0F17] text-[#A3E635]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                        {formatPlayedTimeAgo(recent.lastPlayedAt)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-semibold text-[#F8FAFC] truncate">
                        {meta.title}
                      </h3>
                      <div className="mt-1 font-mono text-[11px] text-[#94A3B8] tabular-nums">
                        {typeof recent.lastScore === 'number' &&
                        typeof recent.maxScore === 'number' &&
                        recent.maxScore > 0
                          ? `Last: ${recent.lastScore.toLocaleString('en-US')}/${recent.maxScore.toLocaleString('en-US')} pts`
                          : meta.badge}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[rgba(148,163,184,0.1)] flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className={isLockedForGuest ? 'text-amber-300' : 'text-[#A3E635]'}>
                      {isLockedForGuest ? 'Unlock Mode' : 'Kick Off'}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 ${
                        isLockedForGuest ? 'text-amber-300' : 'text-[#A3E635]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Form / Last Result + Scoring & Ranks Quick Reference */}
      <section
        aria-label="Recent form and scoring guide"
        className="grid gap-5 lg:grid-cols-12"
      >
        {/* Recent Form & Last Result */}
        <div className="lg:col-span-5 min-w-0 flex flex-col justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[rgba(148,163,184,0.12)] pb-3">
              <div className="inline-flex items-center gap-2">
                <History className="h-4 w-4 text-[#A3E635]" />
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Recent Form
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-300 tabular-nums">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                <span>Streak {stats.currentStreak}</span>
              </span>
            </div>

            {latestMatch ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/80 p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8] tabular-nums">
                    <span>
                      Last Result ·{' '}
                      {latestMatch.isDailyMatch
                        ? 'Daily Quiz'
                        : HISTORY_MODE_TITLES[latestMatch.mode]}
                    </span>
                    <span>{latestMatch.cetDateKey}</span>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display text-base font-semibold text-[#F8FAFC]">
                      {latestMatch.rank}
                    </span>
                    <span className="font-mono text-base font-bold text-[#A3E635] tabular-nums">
                      {latestMatch.totalScore.toLocaleString('en-US')} /{' '}
                      {latestMatch.maxPossibleScore.toLocaleString('en-US')} pts
                    </span>
                  </div>
                </div>

                {recentFive.length > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#94A3B8]">Last {recentFive.length} matches</span>
                    <div className="flex items-center gap-1.5" aria-label="Last five match outcomes">
                      {recentFive.map((entry) => {
                        const pct =
                          entry.maxPossibleScore > 0
                            ? entry.totalScore / entry.maxPossibleScore
                            : 0;
                        const isWin = pct >= 0.6;
                        const label = isWin ? 'W' : 'L';
                        return (
                          <span
                            key={entry.id}
                            title={`${
                              entry.isDailyMatch ? 'Daily Quiz' : HISTORY_MODE_TITLES[entry.mode]
                            }: ${entry.totalScore}/${entry.maxPossibleScore} pts`}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded border font-mono text-[11px] font-bold ${
                              isWin
                                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                                : 'border-[rgba(148,163,184,0.22)] bg-[#0B0F17] text-[#94A3B8]'
                            }`}
                          >
                            {label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[#94A3B8]">
                No matches logged yet. Kick off today&apos;s Daily Quiz or any featured mode to start
                building your form guide.
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-[rgba(148,163,184,0.12)] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
            >
              <span>View Match History</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {stats.matchesPlayed} played
            </span>
          </div>
        </div>

        {/* Scoring & Ranks Quick Reference */}
        <div className="lg:col-span-7 min-w-0 flex flex-col justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-4">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(148,163,184,0.12)] pb-3">
              <div className="inline-flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#A3E635]" />
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Scoring &amp; Ranks
                </h2>
              </div>
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                1,000 pts standard match
              </span>
            </div>

            <div className="divide-y divide-[rgba(148,163,184,0.1)]">
              {RANK_LADDER.map((tier) => (
                <div
                  key={tier.rank}
                  className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono font-semibold text-[#A3E635] tabular-nums min-w-[84px] sm:min-w-[100px]">
                      {tier.threshold}
                    </span>
                    <span className="font-display font-semibold text-[#F8FAFC]">
                      {tier.rank}
                    </span>
                  </div>
                  <span className="text-[#94A3B8]">{tier.note}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#94A3B8]">
              Daily Quiz awards 200 pts per stage; Club &amp; Career Trail scale 200→50 pts by clue.
            </p>
            <button
              type="button"
              onClick={onOpenCareer}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-[#A3E635] transition-colors cursor-pointer shrink-0 min-h-[44px]"
            >
              <span>Career Records</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <AdSlot placement="matchday_hub" format="banner" />
    </main>
  );
};
