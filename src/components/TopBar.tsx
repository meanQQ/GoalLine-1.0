import React, { useEffect, useState } from 'react';
import { Search, User, Volume2, VolumeX } from 'lucide-react';
import type { SiteSearchItem } from '../data/siteSearchRegistry';
import type { AuthSession } from '../utils/auth';
import { GoalLineBrand } from './GoalLineLogo';
import { QuickSearchModal } from './QuickSearchModal';
import { FounderVerifiedBadge, getVerifiedRoleLabel } from './shared/FounderVerifiedBadge';

export type NavDestination =
  | 'HOME'
  | 'MODES'
  | 'PROFILE'
  | 'FEEDBACK';

interface TopBarProps {
  activeTab: NavDestination | null;
  isPlaying: boolean;
  soundEnabled: boolean;
  dailyCompleted: boolean;
  authSession: AuthSession;
  onOpenAuthModal: (tab?: 'signup' | 'login') => void;
  onOpenProfile: () => void;
  onToggleSound: () => void;
  onLeaveMatch: () => void;
  onSelectSearchItem: (item: SiteSearchItem) => void;
  onNavigateTab: (tab: NavDestination) => void;
  onLogoClick: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  isPlaying,
  soundEnabled,
  dailyCompleted,
  authSession,
  onOpenAuthModal,
  onOpenProfile,
  onToggleSound,
  onLeaveMatch,
  onSelectSearchItem,
  onNavigateTab,
  onLogoClick,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);

  const navItems: Array<{ id: NavDestination; label: string }> = [
    { id: 'HOME', label: 'Matchday' },
    { id: 'MODES', label: 'Modes' },
    { id: 'FEEDBACK', label: 'Feedback' },
  ];

  const isSignedIn = authSession.mode === 'user' && Boolean(authSession.user);
  const isGuest = !isSignedIn;

  useEffect(() => {
    if (isPlaying) {
      setSearchOpen(false);
    }
  }, [isPlaying]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (isPlaying) return;

      const isCmdOrCtrlK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const isSlashKey = e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey;

      if (!isCmdOrCtrlK && !isSlashKey) return;

      if (isSlashKey && isEditableElement(e.target)) {
        return;
      }

      if (!searchOpen && document.querySelector('[role="dialog"]')) {
        return;
      }

      e.preventDefault();
      if (isCmdOrCtrlK) {
        setSearchOpen((prev) => !prev);
      } else {
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isPlaying, searchOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1060px] 2xl:max-w-[1220px] items-center justify-between gap-2 sm:gap-4 px-3.5 py-1.5 sm:px-8 sm:py-3">
          <button
            type="button"
            onClick={onLogoClick}
            aria-label="Return to GoalLine Matchday Hub"
            className="group inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] rounded-lg"
          >
            <GoalLineBrand size="md" />
          </button>

          {/* Desktop Quick Search Control */}
          {!isPlaying && (
            <div className="hidden lg:flex flex-1 max-w-[260px] xl:max-w-[310px] min-w-0 justify-center">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search modes and sections"
                aria-keyshortcuts="Control+K /"
                className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-3 py-2 text-xs text-[#94A3B8] hover:border-[#A3E635]/55 hover:bg-[#192232]/85 hover:text-[#F8FAFC] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Search className="h-3.5 w-3.5 text-[#A3E635] shrink-0" aria-hidden="true" />
                  <span className="truncate">Search modes &amp; sections...</span>
                </span>
                <kbd className="hidden xl:inline-flex items-center rounded border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-1.5 py-0.5 font-mono text-[10px] text-[#64748B] shrink-0">
                  /
                </kbd>
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <nav
              aria-label="Primary navigation"
              className="hidden sm:flex items-center gap-3 lg:gap-4 text-xs lg:text-sm font-medium"
            >
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center min-h-[44px] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                      isActive
                        ? 'text-[#A3E635] font-semibold underline underline-offset-4 decoration-2'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Compact Mobile / Tablet Quick Search Trigger */}
            {!isPlaying && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search modes and sections"
                className="lg:hidden inline-flex items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] text-[#CBD5E1] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors shrink-0 cursor-pointer min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
              >
                <Search className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
              </button>
            )}

            {isPlaying ? (
              <button
                type="button"
                onClick={onLeaveMatch}
                className="px-3.5 py-2 text-xs sm:text-sm font-medium text-[#CBD5E1] bg-[#131A26] border border-[rgba(148,163,184,0.22)] rounded-lg hover:bg-[#192232] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                Leave Match
              </button>
            ) : isSignedIn && authSession.user ? (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={`Open profile for ${authSession.user.username}`}
                title={(() => {
                  const roleLabel = getVerifiedRoleLabel(authSession.user.username);
                  return roleLabel
                    ? `${authSession.user.username} · ${roleLabel}`
                    : `${authSession.user.username} · Open Profile`;
                })()}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#F8FAFC] max-w-[108px] min-[400px]:max-w-[145px] sm:max-w-[190px] min-h-[44px] transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'PROFILE'
                    ? 'border-[#A3E635]/70 bg-[#192232]'
                    : 'border-[rgba(148,163,184,0.2)] bg-[#131A26] hover:border-[#A3E635]/55 hover:bg-[#192232]'
                }`}
              >
                <User className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                <span className="truncate">{authSession.user.username}</span>
                <FounderVerifiedBadge username={authSession.user.username} size="sm" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="inline-flex items-center rounded-lg bg-[#A3E635] px-2.5 sm:px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                Log In / Sign Up
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={soundEnabled}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
                soundEnabled
                  ? 'border-[rgba(163,230,53,0.35)] bg-[#131A26] text-[#F8FAFC] hover:border-[#A3E635]/65 hover:bg-[#192232]'
                  : 'border-[rgba(148,163,184,0.2)] bg-[#131A26] text-[#94A3B8] hover:border-[rgba(148,163,184,0.38)] hover:text-[#E2E8F0]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#A3E635] shrink-0" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#64748B] shrink-0" />
              )}
              <span className="hidden lg:inline">
                {soundEnabled ? 'Sound On' : 'Sound Off'}
              </span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Strip */}
        {!isPlaying && (
          <div className="sm:hidden border-t border-[rgba(148,163,184,0.1)] px-3 py-1 flex items-center gap-1 text-xs overflow-x-auto">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab(item.id)}
                  className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-md px-3 py-2 font-medium transition-colors cursor-pointer min-h-[44px] ${
                    isActive
                      ? 'bg-[#A3E635]/15 text-[#A3E635] font-semibold'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <QuickSearchModal
        isOpen={searchOpen}
        dailyCompleted={dailyCompleted}
        isGuest={isGuest}
        onSelectItem={onSelectSearchItem}
        onClose={() => setSearchOpen(false)}
      />
    </>
  );
};
