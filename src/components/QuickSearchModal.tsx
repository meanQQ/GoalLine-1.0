import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Loader2, Lock, Search, X } from 'lucide-react';
import {
  buildPlayerSearchItems,
  buildSiteSearchItems,
  filterAndGroupSiteSearchItems,
  type SiteSearchBadge,
  type SiteSearchItem,
  type SiteSearchProvider,
} from '../data/siteSearchRegistry';
import { type PublicPlayerProfile, searchPublicProfiles } from '../utils/auth';
import { FounderVerifiedBadge } from './shared/FounderVerifiedBadge';

interface QuickSearchModalProps {
  isOpen: boolean;
  dailyCompleted: boolean;
  isGuest: boolean;
  extraProviders?: SiteSearchProvider[];
  onSelectItem: (item: SiteSearchItem) => void;
  onClose: () => void;
}

const BADGE_CLASSES: Record<SiteSearchBadge, string> = {
  Daily: 'border-[#A3E635]/35 bg-[#A3E635]/10 text-[#A3E635]',
  Unlimited: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
  Section: 'border-[rgba(148,163,184,0.22)] bg-[#0B0F17] text-[#CBD5E1]',
  Player: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  Club: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
};

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  isOpen,
  dailyCompleted,
  isGuest,
  extraProviders,
  onSelectItem,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [matchedPlayers, setMatchedPlayers] = useState<PublicPlayerProfile[]>([]);
  const [searchingPlayers, setSearchingPlayers] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const allItems = useMemo(
    () => buildSiteSearchItems({ dailyCompleted, isGuest }, extraProviders),
    [dailyCompleted, isGuest, extraProviders],
  );

  const playerItems = useMemo(
    () => buildPlayerSearchItems(matchedPlayers),
    [matchedPlayers],
  );

  const groupedResults = useMemo(
    () => filterAndGroupSiteSearchItems(allItems, query, playerItems),
    [allItems, query, playerItems],
  );

  const flatResults = useMemo(
    () => groupedResults.flatMap((group) => group.items),
    [groupedResults],
  );

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setMatchedPlayers([]);
    setSearchingPlayers(false);
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setMatchedPlayers([]);
      setSearchingPlayers(false);
      return;
    }

    let cancelled = false;
    setSearchingPlayers(true);

    const timer = setTimeout(() => {
      void searchPublicProfiles(trimmed)
        .then((players) => {
          if (!cancelled) {
            setMatchedPlayers(players);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setMatchedPlayers([]);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearchingPlayers(false);
          }
        });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen || flatResults.length === 0) return;
    const clampedIndex = Math.max(0, Math.min(activeIndex, flatResults.length - 1));
    const el = optionRefs.current[clampedIndex];
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, flatResults.length, isOpen]);

  if (!isOpen) return null;

  const safeActiveIndex =
    flatResults.length > 0 ? Math.max(0, Math.min(activeIndex, flatResults.length - 1)) : -1;

  const handleActivate = (item: SiteSearchItem) => {
    onClose();
    onSelectItem(item);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }

    if (flatResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(flatResults.length - 1);
    } else if (e.key === 'Enter' && safeActiveIndex >= 0) {
      e.preventDefault();
      handleActivate(flatResults[safeActiveIndex]);
    }
  };

  let runningFlatIdx = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick search modes, sections, and players"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-3 pt-4 pb-4 sm:px-5 sm:pt-20 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-6rem)] flex flex-col overflow-hidden rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2 border-b border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/75 px-3 py-2 sm:px-4">
          <Search className="h-4 w-4 text-[#A3E635] shrink-0" aria-hidden="true" />
          <label htmlFor="goalline-quick-search-input" className="sr-only">
            Search modes, sections, and players
          </label>
          <input
            ref={inputRef}
            id="goalline-quick-search-input"
            type="text"
            inputMode="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modes, sections, or players..."
            className="min-h-[44px] w-full min-w-0 bg-transparent text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#192232] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-2.5 text-xs font-mono text-[#94A3B8] hover:border-[rgba(148,163,184,0.38)] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
          >
            <span className="hidden sm:inline">Esc</span>
            <X className="h-4 w-4 sm:hidden" />
          </button>
        </div>

        {/* Grouped Results */}
        <div
          role="listbox"
          aria-label="Search results"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 py-2.5 sm:px-3 sm:py-3 space-y-4"
        >
          {flatResults.length === 0 && !searchingPlayers ? (
            <div className="py-10 px-4 text-center space-y-3">
              <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] text-[#64748B]">
                <Search className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#E2E8F0]">
                  No matching modes, sections, or players found
                </p>
                <p className="text-xs text-[#64748B]">
                  Try searching for Daily Quiz, Rare Call, History, Settings, or a player username.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#192232] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#A3E635]/55 transition-colors cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            groupedResults.map((group) => (
              <div key={group.group} className="space-y-1.5">
                <div className="flex items-center justify-between px-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                    {group.label}
                  </span>
                  <span className="text-[11px] font-mono text-[#475569] tabular-nums">
                    {group.items.length}
                  </span>
                </div>

                <div className="space-y-1">
                  {group.items.map((item) => {
                    runningFlatIdx += 1;
                    const itemIndex = runningFlatIdx;
                    const isActive = itemIndex === safeActiveIndex;
                    const ItemIcon = item.icon;

                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          optionRefs.current[itemIndex] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(itemIndex)}
                        onClick={() => handleActivate(item)}
                        className={`w-full min-h-[48px] flex items-center justify-between gap-2.5 sm:gap-3 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'border-[#A3E635]/50 bg-[#192232]'
                            : 'border-transparent bg-transparent hover:bg-[#192232]/65'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <span
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border shrink-0 transition-colors ${
                              isActive
                                ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-[#A3E635]'
                                : 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#94A3B8]'
                            }`}
                          >
                            <ItemIcon className="h-4 w-4" />
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                                {item.title}
                              </span>
                              {item.verifiedUsername && (
                                <FounderVerifiedBadge username={item.verifiedUsername} size="sm" />
                              )}
                              {item.requiresAccount && (
                                <Lock
                                  className="h-3 w-3 text-amber-300 shrink-0"
                                  aria-label="Account required"
                                />
                              )}
                            </div>
                            <p className="truncate text-xs text-[#94A3B8]">{item.description}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.statusNote && (
                            <span className="hidden sm:inline-flex items-center rounded-md border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] px-2 py-0.5 font-mono text-[10px] font-medium text-[#94A3B8]">
                              {item.statusNote}
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                              BADGE_CLASSES[item.badge]
                            }`}
                          >
                            {item.badge}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}

          {searchingPlayers && query.trim().length >= 1 && (
            <div className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-[#94A3B8]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A3E635]" />
              <span>Searching players...</span>
            </div>
          )}
        </div>

        {/* Footer Keyboard Legend */}
        <div className="hidden sm:flex items-center justify-between border-t border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/65 px-4 py-2 text-[11px] font-mono text-[#64748B]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="h-3 w-3" /> Open
            </span>
            <span>Esc Close</span>
          </div>
          <span>Modes, Sections &amp; Players</span>
        </div>
      </div>
    </div>
  );
};
