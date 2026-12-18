import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  History,
  MapPin,
  Settings,
  Shield,
  Trophy,
  User,
  UserX,
  Zap,
} from 'lucide-react';
import { PLAYABLE_MODE_META, formatPlayedTimeAgo } from '../data/modesCatalog';
import type { RecentPlayedMode } from '../types/game';
import {
  type PublicPlayerProfile,
  fetchPublicPlayerProfile,
} from '../utils/auth';
import { mergeRecentPlayedModes } from '../utils/storage';
import { ClubCrest } from './shared/ClubCrest';
import { FounderVerifiedBadge } from './shared/FounderVerifiedBadge';

export interface PublicPlayerLookup {
  username?: string;
  id?: string;
}

interface PublicPlayerProfileViewProps {
  lookup: PublicPlayerLookup;
  initialPlayer?: PublicPlayerProfile | null;
  currentUserId?: string | null;
  ownRecentModes?: RecentPlayedMode[];
  onEditProfile: () => void;
  onBack: () => void;
}

function getXpRankLabel(totalXp: number): string {
  if (totalXp >= 10000) return 'Touchline Legend';
  if (totalXp >= 5000) return 'First-Team Pundit';
  if (totalXp >= 2000) return 'Tactical Analyst';
  if (totalXp >= 500) return 'Academy Prospect';
  return 'Sunday League';
}

function doesInitialMatchLookup(
  initialPlayer: PublicPlayerProfile | null | undefined,
  lookup: PublicPlayerLookup,
): boolean {
  if (!initialPlayer) return false;
  if (lookup.id && initialPlayer.id === lookup.id) return true;
  if (
    lookup.username &&
    initialPlayer.username.toLowerCase() === lookup.username.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export const PublicPlayerProfileView: React.FC<PublicPlayerProfileViewProps> = ({
  lookup,
  initialPlayer,
  currentUserId,
  ownRecentModes,
  onEditProfile,
  onBack,
}) => {
  const initialMatch = doesInitialMatchLookup(initialPlayer, lookup)
    ? (initialPlayer ?? null)
    : null;

  const [player, setPlayer] = useState<PublicPlayerProfile | null>(initialMatch);
  const [loading, setLoading] = useState<boolean>(!initialMatch);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [player?.avatarUrl]);

  useEffect(() => {
    let active = true;
    const seeded = doesInitialMatchLookup(initialPlayer, lookup)
      ? (initialPlayer ?? null)
      : null;

    setPlayer(seeded);
    setErrorMessage(null);
    setLoading(!seeded);

    if (!lookup.username?.trim() && !lookup.id?.trim()) {
      setLoading(false);
      return;
    }

    void fetchPublicPlayerProfile(lookup).then((res) => {
      if (!active) return;
      if (!res.ok) {
        if (!seeded) {
          setErrorMessage(res.error);
        }
        setLoading(false);
        return;
      }
      setPlayer(res.player);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [lookup.username, lookup.id, initialPlayer]);

  const isOwnProfile = Boolean(currentUserId && player && currentUserId === player.id);
  const requestedHandle = lookup.username?.trim() || lookup.id?.trim() || 'this player';
  const showAvatarImage = Boolean(player?.avatarUrl && !avatarFailed);
  const xpRank = player ? getXpRankLabel(player.totalXp) : 'Sunday League';
  const displayedRecentModes = (
    isOwnProfile
      ? mergeRecentPlayedModes(ownRecentModes ?? [], player?.recentModes ?? [])
      : (player?.recentModes ?? [])
  ).slice(0, 5);

  return (
    <main className="mx-auto w-full max-w-[1060px] 2xl:max-w-[1220px] overflow-x-clip px-4 pb-16 pt-4 sm:px-8 sm:pt-8 space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#131A26] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span>Back</span>
        </button>

        {isOwnProfile && (
          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 shrink-0" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && !player && (
        <section
          aria-label="Loading player profile"
          className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#131A26] p-5 sm:p-8 space-y-6 animate-pulse"
        >
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-[#192232] shrink-0" />
            <div className="space-y-2.5 flex-1 min-w-0">
              <div className="h-7 w-48 max-w-full rounded-md bg-[#192232]" />
              <div className="h-4 w-36 rounded-md bg-[#192232]" />
            </div>
          </div>
          <div className="h-16 w-full rounded-lg bg-[#0B0F17]/70" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-20 rounded-lg bg-[#0B0F17]/70" />
            <div className="h-20 rounded-lg bg-[#0B0F17]/70" />
            <div className="h-20 rounded-lg bg-[#0B0F17]/70" />
          </div>
        </section>
      )}

      {/* Not Found / Error State */}
      {!loading && !player && (
        <section
          aria-label="Player not found"
          className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-5 py-12 sm:px-8 text-center space-y-5 shadow-[0_20px_48px_-24px_rgba(0,0,0,0.75)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#A3E635]/60 via-slate-500/40 to-transparent"
          />
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] text-[#94A3B8]">
            <UserX className="h-6 w-6 text-[#A3E635]" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Player not found
            </h1>
            <p className="text-sm leading-relaxed text-[#94A3B8]">
              {errorMessage
                ? errorMessage
                : `We could not find a GoalLine player profile for "${requestedHandle}".`}
            </p>
          </div>
          <div className="pt-1 flex items-center justify-center">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          </div>
        </section>
      )}

      {/* Loaded Public Player Profile */}
      {player && (
        <section
          aria-label={`Public profile for ${player.username}`}
          className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.2)] bg-gradient-to-br from-[#131A26] via-[#131A26] to-[#0E1C1D] p-5 sm:p-8 shadow-[0_20px_48px_-24px_rgba(0,0,0,0.75)] space-y-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#A3E635] via-emerald-400 to-[#A3E635]/35"
          />

          {/* Subtle Pitch Corner Linework */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 180"
            className="pointer-events-none absolute -right-6 -bottom-6 h-44 w-56 text-[#94A3B8]/[0.06]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <rect x="20" y="20" width="200" height="140" />
            <circle cx="120" cy="90" r="36" />
            <line x1="120" y1="20" x2="120" y2="160" />
          </svg>

          {/* Player Header */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              {showAvatarImage && player.avatarUrl ? (
                <img
                  src={player.avatarUrl}
                  alt={`${player.username} avatar`}
                  onError={() => setAvatarFailed(true)}
                  className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl border border-[#A3E635]/40 bg-[#0B0F17] object-cover shadow-sm"
                />
              ) : player.favoriteClub ? (
                <div className="inline-flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.24)] bg-[#0B0F17]">
                  <ClubCrest
                    logoKey={player.favoriteClubKey}
                    clubName={player.favoriteClub}
                    size="lg"
                  />
                </div>
              ) : (
                <div className="inline-flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-xl border border-[#A3E635]/35 bg-[#0B0F17] text-[#A3E635]">
                  <User className="h-7 w-7" />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] truncate max-w-full">
                    {player.username}
                  </h1>
                  <FounderVerifiedBadge username={player.username} size="md" />
                  {isOwnProfile && (
                    <span className="inline-flex items-center rounded-md border border-[#A3E635]/35 bg-[#A3E635]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A3E635]">
                      You
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8]">
                  <span className="font-semibold text-[#A3E635]">{xpRank}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#E2E8F0]">
                    {player.totalXp.toLocaleString('en-US')} XP
                  </span>
                  {player.countryRegion && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                        <MapPin className="h-3 w-3 text-[#A3E635] shrink-0" />
                        <span>{player.countryRegion}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bio */}
          <div className="relative z-10">
            {player.bio ? (
              <div className="rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/75 px-4 py-3.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] mb-1">
                  Player Bio
                </div>
                <p className="text-sm leading-relaxed text-[#E2E8F0]">{player.bio}</p>
              </div>
            ) : (
              <div className="rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/50 px-4 py-3 text-xs text-[#64748B]">
                {isOwnProfile
                  ? 'No bio added yet. Click Edit Profile to share your football tagline.'
                  : 'This player has not added a bio yet.'}
              </div>
            )}
          </div>

          {/* Football Identity & Public Stats */}
          <div
            className={`relative z-10 grid grid-cols-1 gap-4 border-t border-[rgba(148,163,184,0.14)] pt-5 ${
              player.countryRegion ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
            }`}
          >
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 p-4 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                <Shield className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                <span>Favorite Club</span>
              </div>
              <div className="mt-2 flex items-center gap-2 min-w-0">
                {player.favoriteClub ? (
                  <>
                    <ClubCrest
                      logoKey={player.favoriteClubKey}
                      clubName={player.favoriteClub}
                      size="sm"
                    />
                    <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                      {player.favoriteClub}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#64748B]">Not set</span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 p-4 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                <Trophy className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                <span>Favorite Footballer</span>
              </div>
              <div className="mt-2 truncate text-sm font-semibold text-[#F8FAFC]">
                {player.favoritePlayer ? (
                  player.favoritePlayer
                ) : (
                  <span className="text-xs font-normal text-[#64748B]">Not set</span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 p-4 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                <Award className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                <span>Rank &amp; Career XP</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 min-w-0">
                <span className="truncate text-sm font-semibold text-[#F8FAFC]">{xpRank}</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#A3E635] tabular-nums shrink-0">
                  <Zap className="h-3 w-3" />
                  {player.totalXp.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            {player.countryRegion && (
              <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/70 p-4 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                  <span>Country / Region</span>
                </div>
                <div className="mt-2 truncate text-sm font-semibold text-[#F8FAFC]">
                  {player.countryRegion}
                </div>
              </div>
            )}
          </div>

          {displayedRecentModes.length > 0 && (
            <div className="relative z-10 border-t border-[rgba(148,163,184,0.14)] pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#94A3B8]">
                  <History className="h-3.5 w-3.5 text-[#A3E635]" />
                  <span>Recent Modes</span>
                </div>
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                  {displayedRecentModes.length}{' '}
                  {displayedRecentModes.length === 1 ? 'mode' : 'modes'}
                </span>
              </div>

              <div
                className={`grid grid-cols-1 gap-3 ${
                  displayedRecentModes.length === 1
                    ? 'sm:max-w-xs'
                    : displayedRecentModes.length === 2
                      ? 'sm:grid-cols-2'
                      : displayedRecentModes.length === 3
                        ? 'sm:grid-cols-3'
                        : 'sm:grid-cols-2 lg:grid-cols-5'
                }`}
              >
                {displayedRecentModes.map((recent) => {
                  const meta = PLAYABLE_MODE_META[recent.modeId];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={recent.modeId}
                      className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/75 p-3.5 space-y-1.5 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#A3E635]/30 bg-[#131A26] text-[#A3E635] shrink-0">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                          {formatPlayedTimeAgo(recent.lastPlayedAt)}
                        </span>
                      </div>
                      <div className="truncate text-sm font-semibold text-[#F8FAFC]">
                        {meta.title}
                      </div>
                      <div className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                        {typeof recent.lastScore === 'number' &&
                        typeof recent.maxScore === 'number' &&
                        recent.maxScore > 0
                          ? `${recent.lastScore.toLocaleString('en-US')}/${recent.maxScore.toLocaleString('en-US')} pts`
                          : meta.badge}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
};
