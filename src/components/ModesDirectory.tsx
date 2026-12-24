import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Timer,
} from 'lucide-react';
import { CATEGORY_ICONS } from '../data/modesCatalog';
import {
  MODE_PACKS,
  TOTAL_PACK_MODES,
  type ModePackDefinition,
  type PackId,
  type PackModeEntry,
  type PackModeKey,
} from '../data/modesPacks';
import type { DailyModeId, GameMode, HigherLowerVariant, PlayerStats } from '../types/game';
import { loadDailyArchiveEntry } from '../utils/dailyArchive';
import {
  RARE_CALL_DAILY_ROUNDS,
  RARE_CALL_MAX_SCORE,
  loadRareCallArchiveEntry,
  loadRareCallDailySession,
} from '../utils/dailyRareCall';
import {
  MAX_MYSTERY_PLAYER_ATTEMPTS,
  loadMysteryPlayerProgress,
} from '../utils/mysteryPlayerEngine';
import { AdSlot } from './AdSlot';
import { ModeAvatarIcon } from './ModeAvatarIcon';

interface ModesDirectoryProps {
  selectedMode: GameMode;
  activePackId?: PackId | null;
  onChangeActivePack?: (packId: PackId | null) => void;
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

const CATALOG_MODE_IDS = new Set<string>([
  'rare_call',
  'chronology',
  'club_trail',
  'career_trail',
  'true_false',
]);

function isGameModeKey(key: PackModeKey): key is GameMode {
  return CATALOG_MODE_IDS.has(key);
}

function getHigherLowerVariant(key: PackModeKey): HigherLowerVariant | null {
  if (key === 'higher_lower_stats') return 'stats';
  if (key === 'higher_lower_off_pitch') return 'off_pitch';
  if (key === 'higher_lower_transfers') return 'transfers';
  if (key === 'higher_lower_mix') return 'mix';
  return null;
}

export const ModesDirectory: React.FC<ModesDirectoryProps> = ({
  selectedMode,
  activePackId: controlledPackId,
  onChangeActivePack,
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
  const [internalPackId, setInternalPackId] = useState<PackId | null>(null);
  const [focusedModeKey, setFocusedModeKey] = useState<PackModeKey | null>(null);
  const [failedImages, setFailedImages] = useState<Partial<Record<PackId, boolean>>>({});

  const activePackId = controlledPackId !== undefined ? controlledPackId : internalPackId;
  const activePack = useMemo(
    () => (activePackId ? MODE_PACKS.find((pack) => pack.id === activePackId) ?? null : null),
    [activePackId],
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activePackId]);

  const navigatePack = (packId: PackId | null) => {
    setFocusedModeKey(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (onChangeActivePack) {
      onChangeActivePack(packId);
    } else {
      setInternalPackId(packId);
    }
  };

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

  const rareCallTodaySession = useMemo(
    () => loadRareCallDailySession(cetDateKey),
    [cetDateKey],
  );
  const rareCallTodayArchive = useMemo(
    () => loadRareCallArchiveEntry(cetDateKey),
    [cetDateKey],
  );

  const getDailyArchiveForMode = (key: PackModeKey) => {
    if (key === 'rare_call') return rareCallTodayArchive;
    if (isGuest) return null;
    if (key === 'mystery_player') return mysteryTodayArchive;
    if (key === 'transfer_chain') return transferTodayArchive;
    if (key === 'club_trail') return clubTrailTodayArchive;
    if (key === 'career_trail') return careerTrailTodayArchive;
    return null;
  };

  const isModeLockedForGuest = (mode: PackModeEntry): boolean =>
    isGuest && mode.schedule === 'daily' && mode.key !== 'rare_call';

  const isModeCompletedToday = (key: PackModeKey): boolean => {
    if (key === 'rare_call') {
      return Boolean(rareCallTodayArchive) || rareCallTodaySession?.status === 'completed';
    }
    if (isGuest) return false;
    if (key === 'mystery_player') {
      return (
        Boolean(mysteryTodayArchive) ||
        mysteryProgress?.status === 'won' ||
        mysteryProgress?.status === 'lost'
      );
    }
    return Boolean(getDailyArchiveForMode(key));
  };

  const getPackStatus = (pack: ModePackDefinition) => {
    const dailyModes = pack.modes.filter((m) => m.schedule === 'daily');
    const allLockedForGuest =
      isGuest && pack.modes.length > 0 && pack.modes.every((m) => isModeLockedForGuest(m));

    if (allLockedForGuest) {
      return {
        label: 'Locked',
        tone: 'locked' as const,
      };
    }

    if (dailyModes.length > 0) {
      const doneCount = dailyModes.filter((m) => isModeCompletedToday(m.key)).length;
      if (doneCount === dailyModes.length) {
        return {
          label: 'Done Today',
          tone: 'done' as const,
        };
      }
      if (doneCount > 0) {
        return {
          label: `${doneCount}/${dailyModes.length} Done`,
          tone: 'progress' as const,
        };
      }
      return {
        label: 'Daily',
        tone: 'daily' as const,
      };
    }

    return {
      label: 'Unlimited',
      tone: 'unlimited' as const,
    };
  };

  const handleSelectModeCard = (mode: PackModeEntry) => {
    if (isModeLockedForGuest(mode)) {
      onRequireAuth(`Sign up or log in to unlock ${mode.title} and all daily challenges.`);
      return;
    }
    setFocusedModeKey(mode.key);
    if (isGameModeKey(mode.key)) {
      onSelectOnly(mode.key);
    }
  };

  const handleLaunchMode = (mode: PackModeEntry) => {
    if (isModeLockedForGuest(mode)) {
      onRequireAuth(`Sign up or log in to unlock ${mode.title} and all daily challenges.`);
      return;
    }
    if (mode.key === 'mystery_player') {
      onLaunchMysteryPlayer(cetDateKey);
      return;
    }
    if (mode.key === 'transfer_chain') {
      onLaunchTransferChain(cetDateKey);
      return;
    }
    const hlVariant = getHigherLowerVariant(mode.key);
    if (hlVariant) {
      onLaunchHigherLower(hlVariant);
      return;
    }
    if (isGameModeKey(mode.key)) {
      onSelectAndLaunch(mode.key);
    }
  };

  const getModeMetaLine = (mode: PackModeEntry, isDailyLocked: boolean, isDoneToday: boolean) => {
    if (isDailyLocked) {
      return { text: 'Free account required', tone: 'locked' as const };
    }
    const archiveEntry = getDailyArchiveForMode(mode.key);
    if (archiveEntry) {
      return { text: `Done · ${archiveEntry.compactSummary}`, tone: 'done' as const };
    }
    if (mode.key === 'rare_call' && rareCallTodaySession?.status === 'in_progress') {
      return {
        text: `In progress · ${rareCallTodaySession.records.length}/${RARE_CALL_DAILY_ROUNDS}`,
        tone: 'active' as const,
      };
    }
    if (mode.key === 'mystery_player' && !isGuest && mysteryProgress) {
      if (mysteryProgress.status === 'won') {
        return {
          text: `Solved ${mysteryProgress.guessIds.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS}`,
          tone: 'done' as const,
        };
      }
      if (mysteryProgress.status === 'lost') {
        return {
          text: `Missed ${MAX_MYSTERY_PLAYER_ATTEMPTS}/${MAX_MYSTERY_PLAYER_ATTEMPTS}`,
          tone: 'muted' as const,
        };
      }
      if (mysteryProgress.guessIds.length > 0) {
        return {
          text: `${mysteryProgress.guessIds.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS} guesses used`,
          tone: 'active' as const,
        };
      }
    }
    if (isGameModeKey(mode.key)) {
      const bestRecord = stats.modeBests?.[mode.key];
      if (bestRecord && bestRecord.matchesPlayed > 0) {
        const bestCap = mode.key === 'rare_call' ? RARE_CALL_MAX_SCORE.toLocaleString('en-US') : '1,000';
        return {
          text: `Best ${bestRecord.bestScore.toLocaleString('en-US')} / ${bestCap}`,
          tone: 'best' as const,
        };
      }
    }
    if (isDoneToday) {
      return { text: 'Completed today', tone: 'done' as const };
    }
    return { text: mode.metaLabel, tone: 'muted' as const };
  };

  const renderStatusBadge = (pack: ModePackDefinition) => {
    const status = getPackStatus(pack);
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium backdrop-blur-sm ${
          status.tone === 'locked'
            ? 'border-[rgba(251,191,36,0.4)] bg-[#0B0F17]/80 text-amber-200'
            : status.tone === 'done'
              ? 'border-[rgba(52,211,153,0.4)] bg-[#0B0F17]/80 text-emerald-300'
              : status.tone === 'progress'
                ? 'border-[rgba(163,230,53,0.45)] bg-[#0B0F17]/80 text-[#D9F99D]'
                : status.tone === 'daily'
                  ? 'border-[rgba(148,163,184,0.3)] bg-[#0B0F17]/80 text-[#F1F5F9]'
                  : 'border-[rgba(148,163,184,0.28)] bg-[#0B0F17]/75 text-[#E2E8F0]'
        }`}
      >
        {status.tone === 'locked' ? (
          <Lock className="h-3 w-3 shrink-0" />
        ) : status.tone === 'done' ? (
          <Check className="h-3 w-3 shrink-0" />
        ) : status.tone === 'daily' ? (
          <Timer className="h-3 w-3 shrink-0 text-[#CBD5E1]" />
        ) : null}
        <span>{status.label}</span>
      </span>
    );
  };

  const renderPackBanner = (pack: ModePackDefinition, zoomOnHover: boolean) => {
    const hasImgError = Boolean(failedImages[pack.id]);
    const FallbackIcon = CATEGORY_ICONS[pack.category];

    return (
      <div className="relative aspect-[16/7] sm:aspect-[21/9] w-full overflow-hidden bg-[#0B0F17]">
        {hasImgError ? (
          <div
            className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${pack.fallbackGradient}`}
          >
            <FallbackIcon className="h-10 w-10 text-[#94A3B8]/35" />
          </div>
        ) : (
          <img
            src={pack.headerImage}
            alt={pack.headerAlt}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) => ({
                ...prev,
                [pack.id]: true,
              }))
            }
            className={`h-full w-full object-cover ${
              zoomOnHover ? 'transition-transform duration-300 ease-out group-hover:scale-[1.02]' : ''
            }`}
          />
        )}

        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111824] via-[#0B0F17]/25 to-transparent"
          aria-hidden="true"
        />

        <div className="absolute left-4 top-4">{renderStatusBadge(pack)}</div>
      </div>
    );
  };

  const renderModeCard = (mode: PackModeEntry) => {
    const isDailyLocked = isModeLockedForGuest(mode);
    const isDoneToday = isModeCompletedToday(mode.key);
    const isRareCallResume =
      mode.key === 'rare_call' && !isDoneToday && rareCallTodaySession?.status === 'in_progress';
    const isSelected =
      !isDailyLocked &&
      (focusedModeKey === mode.key ||
        (focusedModeKey === null && isGameModeKey(mode.key) && selectedMode === mode.key));
    const meta = getModeMetaLine(mode, isDailyLocked, isDoneToday);

    return (
      <div
        key={mode.key}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        onClick={() => handleSelectModeCard(mode)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectModeCard(mode);
          }
        }}
        className={`group flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
          isDailyLocked
            ? 'border-[rgba(148,163,184,0.16)] bg-[#111824]/80 hover:border-[rgba(251,191,36,0.35)]'
            : isSelected
              ? 'border-[rgba(163,230,53,0.5)] bg-[#141E2B]'
              : 'border-[rgba(148,163,184,0.18)] bg-[#111824] hover:border-[rgba(148,163,184,0.36)] hover:bg-[#131C28]'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
          <ModeAvatarIcon
            modeKey={mode.key}
            isLocked={isDailyLocked}
            isActive={isSelected}
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] leading-tight truncate">
                {mode.title}
              </h2>
              {isDailyLocked ? (
                <Lock className="h-3.5 w-3.5 shrink-0 text-amber-300/80" aria-label="Locked" />
              ) : isSelected ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A3E635] shrink-0">
                  <Check className="h-3 w-3" />
                  <span>Active</span>
                </span>
              ) : null}
            </div>

            <p className="text-sm leading-snug text-[#94A3B8]">{mode.oneLineRule}</p>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums">
              <span
                className={
                  meta.tone === 'locked'
                    ? 'text-amber-200/85'
                    : meta.tone === 'done'
                      ? 'text-emerald-300'
                      : meta.tone === 'best'
                        ? 'text-[#A3E635]'
                        : meta.tone === 'active'
                          ? 'text-lime-200'
                          : 'text-[#64748B]'
                }
              >
                {meta.text}
              </span>
              {mode.schedule === 'daily' && !isDailyLocked && (
                <>
                  <span className="text-[#334155]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#64748B]">
                    <Timer className="h-3 w-3" />
                    <span>{countdownStr}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-[62px] sm:pl-0">
          {isDailyLocked ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRequireAuth(
                  `Sign up or log in to unlock ${mode.title} and all daily challenges.`,
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(251,191,36,0.32)] bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-[rgba(251,191,36,0.55)] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Sign Up</span>
            </button>
          ) : (
            <>
              {mode.hasArchive && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenArchive(mode.key as DailyModeId);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[rgba(148,163,184,0.45)] hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <Archive className="h-3.5 w-3.5" />
                  <span>Archive</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleLaunchMode(mode);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
              >
                <span>{isDoneToday ? 'View Result' : isRareCallResume ? 'Resume' : 'Kick Off'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  /* Dedicated Pack Page View */
  if (activePack) {
    const hasImgError = Boolean(failedImages[activePack.id]);

    return (
      <div key={activePack.id} className="w-full animate-pack-enter">
        {/* Full-Width Slim Hero Strip (distinct from the tall index pack card) */}
        <section
          aria-label={`${activePack.title} header`}
          className="relative w-full overflow-hidden border-b border-[rgba(148,163,184,0.16)] bg-[#090D14]"
        >
          {!hasImgError ? (
            <img
              src={activePack.headerImage}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedImages((prev) => ({
                  ...prev,
                  [activePack.id]: true,
                }))
              }
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 blur-md scale-110 select-none"
            />
          ) : (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${activePack.fallbackGradient} opacity-80`}
            />
          )}

          {/* Subtle dark atmospheric gradient veil for crisp legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080C13]/95 via-[#0B0F17]/82 to-[#080C13]/90"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-transparent to-[#080C13]/70"
          />

          <div className="relative z-10 mx-auto max-w-[780px] px-4 py-4 sm:px-6 sm:py-6 space-y-2.5">
            {/* Breadcrumb navigation */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => navigatePack(null)}
                className="inline-flex items-center gap-1.5 text-[#CBD5E1] hover:text-[#A3E635] transition-colors cursor-pointer min-h-[36px]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Packs</span>
              </button>
              <span className="text-[#475569]" aria-hidden="true">/</span>
              <span className="text-[#94A3B8] truncate">{activePack.title}</span>
            </nav>

            {/* Compact Hero Title, Description & Meta */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] leading-tight">
                    {activePack.title}
                  </h1>
                  {renderStatusBadge(activePack)}
                </div>
                <p className="text-xs sm:text-sm leading-snug text-[#CBD5E1]/90 max-w-[60ch]">
                  {activePack.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-mono tabular-nums text-[#94A3B8]">
              <span className="text-[#F8FAFC] font-medium">
                {activePack.modes.length} {activePack.modes.length === 1 ? 'mode' : 'modes'}
              </span>
              <span className="text-[#475569]" aria-hidden="true">·</span>
              <span>{activePack.schedule === 'daily' ? 'Resets daily CET' : 'Play anytime'}</span>
              {activePack.schedule === 'daily' && (!isGuest || activePack.id === 'recall') && (
                <>
                  <span className="text-[#475569]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                    <Timer className="h-3 w-3 text-[#A3E635]" />
                    <span>{countdownStr}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Mode Cards Immediately in Focus */}
        <main className="mx-auto max-w-[780px] px-4 pb-16 pt-5 sm:px-6 sm:pb-20 sm:pt-7 space-y-6">
          <section aria-label={`${activePack.title} modes`} className="space-y-3.5">
            {activePack.modes.map(renderModeCard)}
          </section>

          <AdSlot placement="modes_directory" format="banner" />
        </main>
      </div>
    );
  }

  /* Packs Index View (Single-Column Vertical Stack) */
  return (
    <main className="mx-auto max-w-[780px] px-4 pb-16 pt-5 sm:px-6 sm:pb-20 sm:pt-9 space-y-6 sm:space-y-7">
      <header className="space-y-1.5">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[44px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Matchday Hub</span>
        </button>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Game Modes
          </h1>
          <span className="font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
            {MODE_PACKS.length} packs · {TOTAL_PACK_MODES} modes
          </span>
        </div>

        <p className="text-sm text-[#94A3B8] max-w-[60ch]">
          Choose a pack to view its modes and kick off a round.
        </p>
      </header>

      <section aria-label="Game mode packs" className="flex flex-col gap-5 sm:gap-6">
        {MODE_PACKS.map((pack) => (
          <article
            key={pack.id}
            role="button"
            tabIndex={0}
            onClick={() => navigatePack(pack.id)}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigatePack(pack.id);
              }
            }}
            className="group overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.18)] bg-[#111824] hover:border-[rgba(148,163,184,0.36)] transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A3E635]"
          >
            {renderPackBanner(pack, true)}

            <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-4 space-y-4">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC] leading-snug">
                  {pack.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#94A3B8] max-w-[62ch]">
                  {pack.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[rgba(148,163,184,0.12)]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums text-[#94A3B8]">
                  <span className="text-[#F8FAFC] font-medium">
                    {pack.modes.length} {pack.modes.length === 1 ? 'mode' : 'modes'}
                  </span>
                  <span className="text-[#334155]" aria-hidden="true">·</span>
                  <span>{pack.schedule === 'daily' ? 'Resets daily CET' : 'Play anytime'}</span>
                  {pack.schedule === 'daily' && (!isGuest || pack.id === 'recall') && (
                    <>
                      <span className="text-[#334155]" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                        <Timer className="h-3 w-3 text-[#94A3B8]" />
                        <span>{countdownStr}</span>
                      </span>
                    </>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] px-4 py-2 text-xs font-semibold text-[#F1F5F9] group-hover:border-[#A3E635]/60 group-hover:text-[#A3E635] transition-colors duration-150 min-h-[44px] whitespace-nowrap shrink-0">
                  <span>Open Pack</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </article>
        ))}
      </section>

      <AdSlot placement="modes_directory" format="banner" />
    </main>
  );
};
