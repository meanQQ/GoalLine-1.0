import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Compass,
  GitCommitHorizontal,
  Sparkles,
  Table2,
  UserCheck,
  X,
} from 'lucide-react';
import type { DailyModeId } from '../types/game';
import {
  ARCHIVE_WINDOW_DAYS,
  DAILY_MODE_META,
  type DailyArchiveEntry,
  formatArchiveDateLabel,
  getArchiveDateKeys,
  loadDailyArchiveMap,
} from '../utils/dailyArchive';
import {
  RARE_CALL_DAILY_ROUNDS,
  loadRareCallArchiveMap,
  loadRareCallDailySession,
} from '../utils/dailyRareCall';
import { loadMysteryPlayerProgress } from '../utils/mysteryPlayerEngine';

interface DailyArchiveModalProps {
  isOpen: boolean;
  modeId: DailyModeId;
  todayDateKey: string;
  activeDateKey?: string;
  onSelectDate: (dateKey: string) => void;
  onClose: () => void;
}

type ArchiveFilter = 'all' | 'unplayed' | 'completed';

const MODE_ICONS: Record<DailyModeId, React.ComponentType<{ className?: string }>> = {
  rare_call: Sparkles,
  mystery_player: Table2,
  transfer_chain: GitCommitHorizontal,
  club_trail: Compass,
  career_trail: UserCheck,
};

export const DailyArchiveModal: React.FC<DailyArchiveModalProps> = ({
  isOpen,
  modeId,
  todayDateKey,
  activeDateKey,
  onSelectDate,
  onClose,
}) => {
  const [filter, setFilter] = useState<ArchiveFilter>('all');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const dateKeys = useMemo(
    () => getArchiveDateKeys(todayDateKey, ARCHIVE_WINDOW_DAYS),
    [todayDateKey],
  );

  const archiveMap = useMemo(() => {
    if (!isOpen) return {} as Record<string, DailyArchiveEntry>;
    if (modeId === 'rare_call') {
      return {
        ...loadDailyArchiveMap('rare_call'),
        ...loadRareCallArchiveMap(),
      };
    }
    return loadDailyArchiveMap(modeId);
  }, [isOpen, modeId]);

  const items = useMemo(() => {
    return dateKeys.map((dateKey) => {
      const entry = archiveMap[dateKey] ?? null;
      const inProgressMystery =
        !entry && modeId === 'mystery_player'
          ? loadMysteryPlayerProgress(dateKey)
          : null;
      const inProgressRareCall =
        !entry && modeId === 'rare_call'
          ? loadRareCallDailySession(dateKey)
          : null;
      const isCompleted = Boolean(entry);
      const isInProgressMystery = Boolean(
        inProgressMystery &&
          inProgressMystery.status === 'playing' &&
          inProgressMystery.guessIds.length > 0,
      );
      const isInProgressRareCall = Boolean(
        inProgressRareCall && inProgressRareCall.status === 'in_progress',
      );
      const isInProgress = isInProgressMystery || isInProgressRareCall;
      const inProgressCount = isInProgressMystery
        ? inProgressMystery!.guessIds.length
        : isInProgressRareCall
          ? inProgressRareCall!.records.length
          : 0;
      const inProgressTotal = modeId === 'rare_call' ? RARE_CALL_DAILY_ROUNDS : 8;
      return {
        dateKey,
        entry,
        inProgressCount,
        inProgressTotal,
        isCompleted,
        isInProgress,
      };
    });
  }, [archiveMap, dateKeys, modeId]);

  const completedCount = useMemo(
    () => items.filter((item) => item.isCompleted).length,
    [items],
  );
  const unplayedCount = items.length - completedCount;

  const visibleItems = useMemo(() => {
    if (filter === 'completed') return items.filter((item) => item.isCompleted);
    if (filter === 'unplayed') return items.filter((item) => !item.isCompleted);
    return items;
  }, [filter, items]);

  if (!isOpen) return null;

  const meta = DAILY_MODE_META[modeId];
  const ModeIcon = MODE_ICONS[modeId];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-archive-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-black/75 px-3 py-3 sm:px-4 sm:py-6 backdrop-blur-xs"
    >
      <div className="my-auto flex max-h-[calc(100dvh-1.5rem)] sm:max-h-[86dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[rgba(148,163,184,0.14)] px-4 py-3.5 sm:px-6 sm:py-5 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#A3E635]/35 bg-[#A3E635]/10 text-[#A3E635] shrink-0">
              <ModeIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="daily-archive-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
              >
                {meta.title} Archive
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#94A3B8] font-mono tabular-nums">
                Since Dec 16, 2026 (CET) · {completedCount} of {items.length}{' '}
                {items.length === 1 ? 'day' : 'days'} completed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close archive"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] text-[#94A3B8] hover:border-[#A3E635]/50 hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/60 px-4 py-3 sm:px-6 shrink-0">
          <div role="tablist" aria-label="Filter archive dates" className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Days', count: items.length },
                { id: 'unplayed', label: 'Unplayed', count: unplayedCount },
                { id: 'completed', label: 'Completed', count: completedCount },
              ] as const
            ).map((tab) => {
              const isSelected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[44px] ${
                    isSelected
                      ? 'bg-[#A3E635] text-[#0B0F17] font-bold'
                      : 'border border-[rgba(148,163,184,0.18)] bg-[#131A26] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isSelected ? 'text-[#0B0F17]/80' : 'text-[#64748B]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="text-xs text-[#94A3B8]">
            Completed days open saved results directly.
          </span>
        </div>

        {/* Dates Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          {visibleItems.length === 0 ? (
            <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17] p-8 text-center text-sm text-[#94A3B8]">
              {filter === 'completed'
                ? `No completed ${meta.title} days yet—pick any unplayed date to start.`
                : `All ${items.length} available ${meta.title} ${items.length === 1 ? 'day has' : 'days have'} been completed.`}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleItems.map((item) => {
                const { primary, tag } = formatArchiveDateLabel(item.dateKey, todayDateKey);
                const isCurrent = activeDateKey === item.dateKey;
                const entry = item.entry;
                const isLoss = entry?.status === 'lost';

                return (
                  <button
                    key={item.dateKey}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectDate(item.dateKey);
                    }}
                    className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer min-h-[118px] focus-visible:outline-2 focus-visible:outline-[#A3E635] ${
                      isCurrent
                        ? 'border-[#A3E635]/80 bg-[#182230]'
                        : entry
                          ? isLoss
                            ? 'border-amber-400/35 bg-[#0B0F17] hover:border-amber-300/65'
                            : 'border-emerald-400/35 bg-[#0B0F17] hover:border-emerald-300/65'
                          : 'border-[rgba(148,163,184,0.18)] bg-[#0B0F17] hover:border-[#A3E635]/55'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]">
                          <Calendar className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                          <span>{primary}</span>
                          {tag && (
                            <span className="text-[11px] font-medium text-[#A3E635]">
                              · {tag}
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {item.dateKey} CET
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[rgba(148,163,184,0.12)] flex items-center justify-between gap-2">
                      {entry ? (
                        <>
                          <div className="min-w-0">
                            <div
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                isLoss ? 'text-amber-300' : 'text-emerald-300'
                              }`}
                            >
                              {isLoss ? (
                                <X className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Check className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span>{isLoss ? 'Missed' : 'Completed'}</span>
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                              {entry.compactSummary}
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-[#A3E635] shrink-0 whitespace-nowrap">
                            Results
                          </span>
                        </>
                      ) : item.isInProgress ? (
                        <>
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              In Progress ({item.inProgressCount}/{item.inProgressTotal})
                            </span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors">
                            Unplayed
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635] shrink-0">
                            <span>Play</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
