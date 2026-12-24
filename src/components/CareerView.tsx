import React from 'react';
import { ArrowLeft, ArrowRight, Flame, Lock, Trophy, User } from 'lucide-react';
import { MODES_CATALOG, RANK_LADDER } from '../data/modesCatalog';
import type { GameMode, PlayerStats } from '../types/game';
import type { AuthUser } from '../utils/auth';
import { FounderVerifiedBadge } from './shared/FounderVerifiedBadge';

interface CareerViewProps {
  selectedMode: GameMode;
  isGuest: boolean;
  currentUser?: AuthUser | null;
  stats: PlayerStats;
  embedded?: boolean;
  onSelectAndLaunch: (mode: GameMode) => void;
  onBackHome: () => void;
}

export const CareerView: React.FC<CareerViewProps> = ({
  selectedMode,
  isGuest,
  currentUser = null,
  stats,
  embedded = false,
  onSelectAndLaunch,
  onBackHome,
}) => {
  const accuracy =
    stats.totalRounds > 0 ? Math.round((stats.correctRounds / stats.totalRounds) * 100) : 0;

  const Wrapper: React.ElementType = embedded ? 'div' : 'main';
  const wrapperClass = embedded
    ? 'space-y-6'
    : 'mx-auto max-w-[1060px] 2xl:max-w-[1220px] px-4 pb-16 pt-5 sm:px-8 sm:pt-9 space-y-6';

  return (
    <Wrapper className={wrapperClass}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {!embedded ? (
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer mb-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Matchday Hub</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Career &amp; Personal Bests
            </h1>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-sm text-[#94A3B8]">
              {currentUser ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-2.5 py-1 text-xs font-semibold text-[#F8FAFC]">
                  <User className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                  <span>{currentUser.username}</span>
                  <FounderVerifiedBadge username={currentUser.username} size="sm" />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#131A26] px-2.5 py-1 text-xs font-medium text-[#94A3B8]">
                  <User className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                  <span>Guest Session</span>
                </span>
              )}
              <span>
                Track your top scores across every mode and see how high you climb on the matchday ladder.
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-0.5">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Career &amp; Personal Bests
            </h2>
            <p className="text-sm text-[#94A3B8]">
              Mode records, win streaks, and the matchday rank ladder.
            </p>
          </div>
        )}

        {/* Career Highlights Strip */}
        <div className="flex w-full sm:w-auto flex-wrap items-center justify-between sm:justify-start gap-3 sm:gap-5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] px-4 py-3 sm:px-5 sm:py-3.5">
          <div>
            <div className="text-[11px] text-[#94A3B8]">Streak</div>
            <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-base font-bold text-amber-300 tabular-nums">
              <Flame className="h-4 w-4 text-amber-400" />
              <span>{stats.currentStreak}</span>
            </div>
          </div>
          <div className="h-7 w-px bg-[rgba(148,163,184,0.14)]" aria-hidden="true" />
          <div>
            <div className="text-[11px] text-[#94A3B8]">Top Score</div>
            <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-base font-bold text-[#F8FAFC] tabular-nums">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span>{stats.bestScore}</span>
            </div>
          </div>
          <div className="h-7 w-px bg-[rgba(148,163,184,0.14)]" aria-hidden="true" />
          <div>
            <div className="text-[11px] text-[#94A3B8]">Accuracy</div>
            <div className="mt-0.5 font-mono text-base font-bold text-emerald-300 tabular-nums">
              {accuracy}%
            </div>
          </div>
        </div>
      </div>

      {/* Personal Bests Table + Full-Time Rank Ladder */}
      <section className="grid gap-6 lg:gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-7 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                Personal Bests
              </h2>
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                1,000 pts standard · 1,400 pts Rare Call
              </span>
            </div>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Your best score, accuracy, and round streak saved for each mode.
            </p>

            <div className="mt-4 sm:hidden text-[11px] font-mono text-[#64748B]">
              Swipe table horizontally to view all columns →
            </div>
            <div className="mt-2 sm:mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(148,163,184,0.14)] text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                    <th className="py-2.5 pr-3 font-medium">Mode</th>
                    <th className="py-2.5 px-2 font-medium text-right">Played</th>
                    <th className="py-2.5 px-2 font-medium text-right">Accuracy</th>
                    <th className="py-2.5 px-2 font-medium text-right">Streak</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Top Score</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Play</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(148,163,184,0.1)] text-sm">
                  {MODES_CATALOG.map((mode) => {
                    const Icon = mode.icon;
                    const record = stats.modeBests?.[mode.id];
                    const hasPlayed = Boolean(record && record.matchesPlayed > 0);
                    const isActive = selectedMode === mode.id;

                    return (
                      <tr
                        key={mode.id}
                        className={`transition-colors ${
                          isActive ? 'bg-[#192232]/75' : 'hover:bg-[#192232]/40'
                        }`}
                      >
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-md border shrink-0 ${
                                isActive
                                  ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                                  : 'border-[rgba(148,163,184,0.14)] bg-[#0B0F17] text-[#94A3B8]'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="font-medium text-[#F8FAFC] whitespace-nowrap">
                              {mode.title}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-2 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                          {hasPlayed ? record.matchesPlayed : '—'}
                        </td>
                        <td className="py-3.5 px-2 text-right font-mono text-xs text-emerald-300 tabular-nums">
                          {hasPlayed ? `${record.bestAccuracy}%` : '—'}
                        </td>
                        <td className="py-3.5 px-2 text-right font-mono text-xs text-amber-300 tabular-nums">
                          {hasPlayed ? record.bestStreak : '—'}
                        </td>
                        <td className="py-3.5 pl-3 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap">
                          {hasPlayed ? (
                            <span className="text-[#A3E635]">
                              {record.bestScore.toLocaleString('en-US')}
                              <span className="text-xs font-normal text-[#64748B]">
                                {' '}
                                / {mode.id === 'rare_call' ? '1,400' : '1,000'}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#64748B]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectAndLaunch(mode.id)}
                            aria-label={
                              isGuest && mode.schedule === 'daily'
                                ? `Unlock ${mode.title}`
                                : `Play ${mode.title}`
                            }
                            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] text-[#CBD5E1] hover:border-[#A3E635] hover:text-[#A3E635] transition-colors cursor-pointer"
                          >
                            {isGuest && mode.schedule === 'daily' ? (
                              <Lock className="h-3.5 w-3.5 text-amber-300" />
                            ) : (
                              <ArrowRight className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[rgba(148,163,184,0.1)] text-xs text-[#64748B]">
            Click the arrow on any row to launch that mode immediately.
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-7 flex flex-col justify-between min-w-0">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
              Full-Time Rank Ladder
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Final whistle rank based on your 1,000-point match score.
            </p>

            <div className="mt-5 divide-y divide-[rgba(148,163,184,0.12)]">
              {RANK_LADDER.map((item) => (
                <div key={item.rank} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[#F8FAFC]">{item.rank}</div>
                    <div className="text-xs text-[#94A3B8]">{item.note}</div>
                  </div>
                  <span className="font-mono text-xs text-[#CBD5E1] tabular-nums shrink-0">
                    {item.threshold}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[rgba(148,163,184,0.12)] flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#94A3B8]">
              Matches:{' '}
              <span className="font-mono text-[#E2E8F0] tabular-nums">{stats.matchesPlayed}</span>
              {' · '}Total:{' '}
              <span className="font-mono text-[#E2E8F0] tabular-nums">
                {stats.totalPoints} pts
              </span>
              {' · '}Best Streak:{' '}
              <span className="font-mono text-[#E2E8F0] tabular-nums">{stats.bestStreak}</span>
            </div>
          </div>
        </div>
      </section>
    </Wrapper>
  );
};
