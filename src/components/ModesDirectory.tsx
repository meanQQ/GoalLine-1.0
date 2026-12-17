import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Search,
  Timer,
  X,
} from 'lucide-react';
import {
  CATEGORY_ICONS,
  MODE_CATEGORIES,
  MODES_CATALOG,
  type ModeCategory,
} from '../data/modesCatalog';
import { SHARED_PLAYERS_POOL } from '../data/players';
import type { DailyModeId, GameMode, HigherLowerVariant, PlayerStats } from '../types/game';
import { loadDailyArchiveEntry } from '../utils/dailyArchive';
import {
  MAX_MYSTERY_PLAYER_ATTEMPTS,
  loadMysteryPlayerProgress,
} from '../utils/mysteryPlayerEngine';
import { AdSlot } from './AdSlot';

interface ModesDirectoryProps {
  selectedMode: GameMode;
  isGuest: boolean;
  stats: PlayerStats;
  cetDateKey: string;
  countdownStr: string;
  onSelectAndLaunch: (mode: GameMode) => void;
  onSelectOnly: (mode: GameMode) => void;
  onLaunchMysteryPlayer: (dateKey?: string) => void;
  onLaunchTransferChain: (dateKey?: string) => void;
  onOpenArchive: (modeId: DailyModeId) => void;
  onLaunchHigherLower: (variant?: HigherLowerVariant) => void;
  onRequireAuth: (reason?: string) => void;
  onBackHome: () => void;
}

export const ModesDirectory: React.FC<ModesDirectoryProps> = ({
  selectedMode,
  isGuest,
  stats,
  cetDateKey,
  countdownStr,
  onSelectAndLaunch,
  onSelectOnly,
  onLaunchMysteryPlayer,
  onLaunchTransferChain,
  onOpenArchive,
  onLaunchHigherLower,
  onRequireAuth,
  onBackHome,
}) => {
  const [activeCategory, setActiveCategory] = useState<ModeCategory>('All');
  const [query, setQuery] = useState('');
  const [revealedMode, setRevealedMode] = useState<
    | GameMode
    | 'mystery_player'
    | 'transfer_chain'
    | 'higher_lower_stats'
    | 'higher_lower_off_pitch'
    | 'higher_lower_transfers'
    | null
  >(null);

  const filteredModes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODES_CATALOG.filter((mode) => {
      if (activeCategory !== 'All' && mode.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        mode.title.toLowerCase().includes(q) ||
        mode.subtitle.toLowerCase().includes(q) ||
        mode.category.toLowerCase().includes(q) ||
        mode.mechanicTag.toLowerCase().includes(q) ||
        mode.keywords.some((kw) => kw.includes(q))
      );
    });
  }, [activeCategory, query]);

  const showMysteryPlayerCard = useMemo(() => {
    if (activeCategory !== 'All' && activeCategory !== 'Mystery') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay =
      'mystery player table grid active free agents shirt number market value goals trophies ballon dor';
    return hay.includes(q);
  }, [activeCategory, query]);

  const showTransferChainCard = useMemo(() => {
    if (activeCategory !== 'All' && activeCategory !== 'Mystery') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay =
      'transfer chain clubs crests logos career path graph years fees hint 5 rounds players';
    return hay.includes(q);
  }, [activeCategory, query]);

  const showHigherLowerStatsCard = useMemo(() => {
    if (activeCategory !== 'All' && activeCategory !== 'Higher or Lower') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay =
      'higher or lower stats goals assists g+a duel 10 rounds compare career';
    return hay.includes(q);
  }, [activeCategory, query]);

  const showHigherLowerOffPitchCard = useMemo(() => {
    if (activeCategory !== 'All' && activeCategory !== 'Higher or Lower') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay =
      'higher or lower off-pitch off pitch age instagram followers ig duel 10 rounds social';
    return hay.includes(q);
  }, [activeCategory, query]);

  const showHigherLowerTransfersCard = useMemo(() => {
    if (activeCategory !== 'All' && activeCategory !== 'Higher or Lower') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay =
      'higher or lower transfers transfer fee market value euros eur millions duel 10 rounds';
    return hay.includes(q);
  }, [activeCategory, query]);

  const mysteryProgress = useMemo(
    () => (isGuest ? null : loadMysteryPlayerProgress(cetDateKey)),
    [cetDateKey, isGuest],
  );
  const mysteryTodayArchive = useMemo(
    () => (isGuest ? null : loadDailyArchiveEntry('mystery_player', cetDateKey)),
    [cetDateKey, isGuest],
  );
  const transferTodayArchive = useMemo(
    () => (isGuest ? null : loadDailyArchiveEntry('transfer_chain', cetDateKey)),
    [cetDateKey, isGuest],
  );
  const clubTrailTodayArchive = useMemo(
    () => (isGuest ? null : loadDailyArchiveEntry('club_trail', cetDateKey)),
    [cetDateKey, isGuest],
  );
  const careerTrailTodayArchive = useMemo(
    () => (isGuest ? null : loadDailyArchiveEntry('career_trail', cetDateKey)),
    [cetDateKey, isGuest],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<ModeCategory, number> = {
      All: MODES_CATALOG.length + 5,
      Recall: 0,
      'Logic & Timeline': 0,
      Mystery: 2,
      'Higher or Lower': 3,
    };
    for (const mode of MODES_CATALOG) {
      counts[mode.category] += 1;
    }
    return counts;
  }, []);

  const totalVisibleModes =
    filteredModes.length +
    (showMysteryPlayerCard ? 1 : 0) +
    (showTransferChainCard ? 1 : 0) +
    (showHigherLowerStatsCard ? 1 : 0) +
    (showHigherLowerOffPitchCard ? 1 : 0) +
    (showHigherLowerTransfersCard ? 1 : 0);

  const ActiveCategoryIcon = CATEGORY_ICONS[activeCategory];

  const handleSelectCard = (modeId: GameMode, isDailyLocked: boolean, title: string) => {
    if (isDailyLocked) {
      onRequireAuth(`Sign up or log in to unlock ${title} and all daily challenges.`);
      return;
    }
    setRevealedMode(modeId);
    onSelectOnly(modeId);
  };

  return (
    <main className="mx-auto max-w-[1060px] 2xl:max-w-[1220px] px-4 pb-16 pt-5 sm:px-8 sm:pb-20 sm:pt-9 space-y-5 sm:space-y-6">
      {/* Directory Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Matchday Hub</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Game Modes Directory
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Filter by style or search, then select a mode card to reveal Kick Off.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#131A26] px-3 py-1.5 font-mono text-xs text-[#94A3B8] tabular-nums">
          <ActiveCategoryIcon className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
          <span>
            {activeCategory} · {totalVisibleModes} of {MODES_CATALOG.length + 5} modes
          </span>
        </div>
      </div>

      {/* Category Filter Tabs + Search Input */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-3.5 sm:p-4">
        <div
          role="tablist"
          aria-label="Game mode categories"
          className="flex flex-wrap items-center gap-2"
        >
          {MODE_CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            const CategoryIcon = CATEGORY_ICONS[category];
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[44px] ${
                  isActive
                    ? 'bg-[#A3E635] text-[#0B0F17] font-bold'
                    : 'bg-[#0B0F17] text-[#94A3B8] border border-[rgba(148,163,184,0.16)] hover:text-[#F8FAFC] hover:border-[rgba(148,163,184,0.34)]'
                }`}
              >
                <CategoryIcon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive ? 'text-[#0B0F17]' : 'text-[#A3E635]'
                  }`}
                />
                <span>{category}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-[#0B0F17]/75' : 'text-[#64748B]'
                  }`}
                >
                  {categoryCounts[category]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <label htmlFor="modes-search-input" className="sr-only">
            Search game modes
          </label>
          <input
            id="modes-search-input"
            type="text"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modes or mechanics..."
            className="w-full rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] py-2 pl-9 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear mode search"
              className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Uniform Modes Grid */}
      {totalVisibleModes === 0 ? (
        <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-8 sm:p-10 text-center space-y-3">
          <p className="text-sm text-[#94A3B8]">
            No modes matched “{query}” in {activeCategory}.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('All');
              setQuery('');
            }}
            className="inline-flex items-center justify-center rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#192232] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/50 cursor-pointer min-h-[44px]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {showMysteryPlayerCard && (() => {
            const isRevealed = !isGuest && revealedMode === 'mystery_player';
            const MysteryIcon = CATEGORY_ICONS.Mystery;
            const isTodayDone =
              !isGuest &&
              (Boolean(mysteryTodayArchive) ||
                mysteryProgress?.status === 'won' ||
                mysteryProgress?.status === 'lost');
            const statusText = isGuest
              ? 'Free account required to play'
              : mysteryTodayArchive
                ? `Done · ${mysteryTodayArchive.compactSummary}`
                : mysteryProgress?.status === 'won'
                  ? `Solved ${mysteryProgress.guessIds.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS}`
                  : mysteryProgress?.status === 'lost'
                    ? `Missed ${MAX_MYSTERY_PLAYER_ATTEMPTS}/${MAX_MYSTERY_PLAYER_ATTEMPTS}`
                    : mysteryProgress && mysteryProgress.guessIds.length > 0
                      ? `${mysteryProgress.guessIds.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS} guesses used`
                      : 'Daily · 8 Attempts';

            return (
              <div
                key="mystery_player"
                role="button"
                tabIndex={0}
                aria-pressed={isRevealed}
                onClick={() => {
                  if (isGuest) {
                    onRequireAuth(
                      'Sign up or log in to unlock Mystery Player and all daily challenges.',
                    );
                    return;
                  }
                  setRevealedMode('mystery_player');
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isGuest) {
                      onRequireAuth(
                        'Sign up or log in to unlock Mystery Player and all daily challenges.',
                      );
                      return;
                    }
                    setRevealedMode('mystery_player');
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                  isGuest
                    ? 'border-[rgba(148,163,184,0.16)] bg-[#131A26]/75 hover:border-amber-400/45'
                    : isRevealed
                      ? 'border-[#A3E635]/85 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                      : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isRevealed
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <MysteryIcon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                        Mystery · Daily
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isGuest ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </span>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                            <Timer className="h-3 w-3 text-[#A3E635]" />
                            <span>{countdownStr}</span>
                          </span>
                          {isRevealed ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                              <Check className="h-3.5 w-3.5" />
                              <span>Selected</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-[#64748B] group-hover:text-[#CBD5E1] transition-colors">
                              Select
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Mystery Player
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      Identify one daily player or free agent in up to 8 guesses using club,
                      nation, shirt number, market value, and career stats.
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-2.5 min-h-[54px]">
                  <div
                    className={`text-xs font-mono tabular-nums min-w-0 truncate ${
                      isGuest
                        ? 'text-amber-300/90'
                        : isTodayDone
                          ? 'text-emerald-300'
                          : 'text-[#94A3B8]'
                    }`}
                  >
                    {statusText}
                  </div>

                  {isGuest ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequireAuth(
                          'Sign up or log in to unlock Mystery Player and all daily challenges.',
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-[#A3E635]/60 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Sign Up</span>
                    </button>
                  ) : (
                    (isRevealed || isTodayDone) && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenArchive('mystery_player');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archive</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLaunchMysteryPlayer(cetDateKey);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                        >
                          <span>{isTodayDone ? 'View Result' : 'Kick Off'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })()}
          {showTransferChainCard && (() => {
            const isRevealed = !isGuest && revealedMode === 'transfer_chain';
            const MysteryIcon = CATEGORY_ICONS.Mystery;
            const isTodayDone = !isGuest && Boolean(transferTodayArchive);
            return (
              <div
                key="transfer_chain"
                role="button"
                tabIndex={0}
                aria-pressed={isRevealed}
                onClick={() => {
                  if (isGuest) {
                    onRequireAuth(
                      'Sign up or log in to unlock Transfer Chain and all daily challenges.',
                    );
                    return;
                  }
                  setRevealedMode('transfer_chain');
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isGuest) {
                      onRequireAuth(
                        'Sign up or log in to unlock Transfer Chain and all daily challenges.',
                      );
                      return;
                    }
                    setRevealedMode('transfer_chain');
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                  isGuest
                    ? 'border-[rgba(148,163,184,0.16)] bg-[#131A26]/75 hover:border-amber-400/45'
                    : isRevealed
                      ? 'border-[#A3E635]/85 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                      : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isRevealed
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <MysteryIcon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                        Mystery · Daily
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isGuest ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </span>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                            <Timer className="h-3 w-3 text-[#A3E635]" />
                            <span>{countdownStr}</span>
                          </span>
                          {isRevealed ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                              <Check className="h-3.5 w-3.5" />
                              <span>Selected</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-[#64748B] group-hover:text-[#CBD5E1] transition-colors">
                              Select
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Transfer Chain
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      Trace 5 daily players&apos; chronological senior clubs and crests from debut
                      to 2026/27—use the years &amp; fees hint only if you need it.
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-2.5 min-h-[54px]">
                  <div
                    className={`text-xs font-mono tabular-nums min-w-0 truncate ${
                      isGuest
                        ? 'text-amber-300/90'
                        : isTodayDone
                          ? 'text-emerald-300'
                          : 'text-[#94A3B8]'
                    }`}
                  >
                    {isGuest
                      ? 'Free account required to play'
                      : transferTodayArchive
                        ? `Done · ${transferTodayArchive.compactSummary}`
                        : 'Daily · 5 Rounds · 1,000 pts'}
                  </div>

                  {isGuest ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequireAuth(
                          'Sign up or log in to unlock Transfer Chain and all daily challenges.',
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-[#A3E635]/60 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Sign Up</span>
                    </button>
                  ) : (
                    (isRevealed || isTodayDone) && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenArchive('transfer_chain');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archive</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLaunchTransferChain(cetDateKey);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                        >
                          <span>{isTodayDone ? 'View Result' : 'Kick Off'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })()}
          {showHigherLowerStatsCard && (() => {
            const isRevealed = revealedMode === 'higher_lower_stats';
            const HigherLowerIcon = CATEGORY_ICONS['Higher or Lower'];
            return (
              <div
                key="higher_lower_stats"
                role="button"
                tabIndex={0}
                aria-pressed={isRevealed}
                onClick={() => setRevealedMode('higher_lower_stats')}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setRevealedMode('higher_lower_stats');
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                  isRevealed
                    ? 'border-[#A3E635]/85 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                    : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isRevealed
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <HigherLowerIcon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                        Higher or Lower · Unlimited
                      </span>
                    </div>

                    {isRevealed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                        <Check className="h-3.5 w-3.5" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#64748B] group-hover:text-[#CBD5E1] transition-colors">
                        Select
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Higher or Lower: Stats
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      Compare two active players across 10 rounds of career Goals (G), Assists (A),
                      or Total G+A from our {SHARED_PLAYERS_POOL.length}-player pool.
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-2.5 min-h-[54px]">
                  <div className="text-xs font-mono text-[#94A3B8] tabular-nums">
                    Unlimited · 10 Rounds · G / A / G+A
                  </div>

                  {isRevealed && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchHigherLower('stats');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                    >
                      <span>Kick Off</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
          {showHigherLowerOffPitchCard && (() => {
            const isRevealed = revealedMode === 'higher_lower_off_pitch';
            const HigherLowerIcon = CATEGORY_ICONS['Higher or Lower'];
            return (
              <div
                key="higher_lower_off_pitch"
                role="button"
                tabIndex={0}
                aria-pressed={isRevealed}
                onClick={() => setRevealedMode('higher_lower_off_pitch')}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setRevealedMode('higher_lower_off_pitch');
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                  isRevealed
                    ? 'border-[#A3E635]/85 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                    : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isRevealed
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <HigherLowerIcon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                        Higher or Lower · Unlimited
                      </span>
                    </div>

                    {isRevealed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                        <Check className="h-3.5 w-3.5" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#64748B] group-hover:text-[#CBD5E1] transition-colors">
                        Select
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Higher or Lower: Off-Pitch
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      Compare two active players across 10 rounds using live Age and verified
                      public Instagram follower counts.
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-2.5 min-h-[54px]">
                  <div className="text-xs font-mono text-[#94A3B8] tabular-nums">
                    Unlimited · 10 Rounds · Age / IG
                  </div>

                  {isRevealed && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchHigherLower('off_pitch');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                    >
                      <span>Kick Off</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
          {showHigherLowerTransfersCard && (() => {
            const isRevealed = revealedMode === 'higher_lower_transfers';
            const HigherLowerIcon = CATEGORY_ICONS['Higher or Lower'];
            return (
              <div
                key="higher_lower_transfers"
                role="button"
                tabIndex={0}
                aria-pressed={isRevealed}
                onClick={() => setRevealedMode('higher_lower_transfers')}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setRevealedMode('higher_lower_transfers');
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                  isRevealed
                    ? 'border-[#A3E635]/85 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                    : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isRevealed
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <HigherLowerIcon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                        Higher or Lower · Unlimited
                      </span>
                    </div>

                    {isRevealed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                        <Check className="h-3.5 w-3.5" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#64748B] group-hover:text-[#CBD5E1] transition-colors">
                        Select
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Higher or Lower: Transfers
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      Compare two active players across 10 rounds on verified transfer market
                      valuation (€M) from our {SHARED_PLAYERS_POOL.length}-player pool.
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-2.5 min-h-[54px]">
                  <div className="text-xs font-mono text-[#94A3B8] tabular-nums">
                    Unlimited · 10 Rounds · Value (€M)
                  </div>

                  {isRevealed && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchHigherLower('transfers');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                    >
                      <span>Kick Off</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
          {filteredModes.map((mode) => {
            const CategoryIcon = CATEGORY_ICONS[mode.category];
            const isDaily = mode.schedule === 'daily';
            const isDailyLocked = isGuest && isDaily;
            const isRevealed = !isDailyLocked && revealedMode === mode.id;
            const isActive =
              !isDailyLocked &&
              (isRevealed || (revealedMode === null && selectedMode === mode.id));
            const bestRecord = stats.modeBests?.[mode.id];
            const hasPlayed = Boolean(bestRecord && bestRecord.matchesPlayed > 0);
            const dailyEntry =
              !isGuest && mode.id === 'club_trail'
                ? clubTrailTodayArchive
                : !isGuest && mode.id === 'career_trail'
                  ? careerTrailTodayArchive
                  : null;
            const isDailyDone = Boolean(dailyEntry);

            return (
              <div
                key={mode.id}
                role="button"
                tabIndex={0}
                aria-pressed={isRevealed}
                onClick={() => handleSelectCard(mode.id, isDailyLocked, mode.title)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCard(mode.id, isDailyLocked, mode.title);
                  }
                }}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                  isDailyLocked
                    ? 'border-[rgba(148,163,184,0.16)] bg-[#131A26]/75 hover:border-amber-400/45'
                    : isRevealed
                      ? 'border-[#A3E635]/85 bg-gradient-to-br from-[#192232] to-[#13201B] shadow-[0_10px_28px_-14px_rgba(163,230,53,0.35)]'
                      : isActive
                        ? 'border-[#A3E635]/55 bg-[#151E2C]'
                        : 'border-[rgba(148,163,184,0.16)] bg-[#131A26] hover:border-[#A3E635]/40 hover:bg-[#192232]/85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isActive
                            ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                            : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                        }`}
                      >
                        <CategoryIcon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                        {mode.category} · {isDaily ? 'Daily' : 'Unlimited'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isDailyLocked ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </span>
                      ) : (
                        <>
                          {isDaily && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                              <Timer className="h-3 w-3 text-[#A3E635]" />
                              <span>{countdownStr}</span>
                            </span>
                          )}
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                              <Check className="h-3.5 w-3.5" />
                              <span>Active</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-[#64748B] group-hover:text-[#CBD5E1] transition-colors">
                              Select
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      {mode.title}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                      {mode.subtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-2.5 min-h-[54px]">
                  <div
                    className={`text-xs font-mono tabular-nums min-w-0 truncate ${
                      isDailyLocked
                        ? 'text-amber-300/90'
                        : isDailyDone
                          ? 'text-emerald-300'
                          : 'text-[#94A3B8]'
                    }`}
                  >
                    {isDailyLocked ? (
                      <span>Free account required to play</span>
                    ) : dailyEntry ? (
                      <span>Done · {dailyEntry.compactSummary}</span>
                    ) : hasPlayed ? (
                      <span>
                        Best <span className="text-[#A3E635] font-semibold">{bestRecord.bestScore}</span>
                        <span className="text-[#64748B]"> / 1,000</span>
                      </span>
                    ) : (
                      <span>{mode.mechanicTag}</span>
                    )}
                  </div>

                  {isDailyLocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequireAuth(
                          `Sign up or log in to unlock ${mode.title} and all daily challenges.`,
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-[#A3E635]/60 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Sign Up</span>
                    </button>
                  ) : isDaily && (mode.id === 'club_trail' || mode.id === 'career_trail') ? (
                    (isRevealed || isDailyDone) && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenArchive(mode.id as DailyModeId);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archive</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAndLaunch(mode.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                        >
                          <span>{isDailyDone ? 'View Result' : 'Kick Off'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  ) : (
                    isRevealed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAndLaunch(mode.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap"
                      >
                        <span>Kick Off</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdSlot placement="modes_directory" format="banner" />
    </main>
  );
};
