import React from 'react';
import { Check, LogOut, User, Volume2, VolumeX } from 'lucide-react';
import type { AuthSession } from '../utils/auth';
import type { DailyQuizResult } from '../utils/dailyQuiz';
import { GoalLineBrand } from './GoalLineLogo';

export type NavDestination =
  | 'HOME'
  | 'MODES'
  | 'HISTORY'
  | 'CAREER'
  | 'FEEDBACK';

interface TopBarProps {
  activeTab: NavDestination | null;
  isPlaying: boolean;
  hideDailyStatus?: boolean;
  soundEnabled: boolean;
  dailyResult: DailyQuizResult | null;
  countdownStr: string;
  authSession: AuthSession;
  onOpenAuthModal: (tab?: 'signup' | 'login') => void;
  onLogOut: () => void;
  onToggleSound: () => void;
  onLeaveMatch: () => void;
  onDailyPillClick: () => void;
  onNavigateTab: (tab: NavDestination) => void;
  onLogoClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  isPlaying,
  hideDailyStatus = false,
  soundEnabled,
  dailyResult,
  countdownStr,
  authSession,
  onOpenAuthModal,
  onLogOut,
  onToggleSound,
  onLeaveMatch,
  onDailyPillClick,
  onNavigateTab,
  onLogoClick,
}) => {
  const navItems: Array<{ id: NavDestination; label: string }> = [
    { id: 'HOME', label: 'Matchday' },
    { id: 'MODES', label: 'Modes' },
    { id: 'HISTORY', label: 'History' },
    { id: 'CAREER', label: 'Career' },
    { id: 'FEEDBACK', label: 'Feedback' },
  ];

  const isSignedIn = authSession.mode === 'user' && Boolean(authSession.user);

  return (
    <header className="sticky top-0 z-30 border-b border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1060px] 2xl:max-w-[1220px] items-center justify-between gap-2 sm:gap-5 px-3.5 py-1.5 sm:px-8 sm:py-3">
        <button
          type="button"
          onClick={onLogoClick}
          aria-label="Return to GoalLine Matchday Hub"
          className="group inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] rounded-lg"
        >
          <GoalLineBrand size="md" />
        </button>

        {/* Centered Daily Quiz CET Status Pill (hidden in Rare Call to keep focus pure) */}
        {!hideDailyStatus && (
          <div className="hidden xl:flex items-center justify-center min-w-0">
            <button
              type="button"
              onClick={onDailyPillClick}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] ${
                dailyResult
                  ? 'border-emerald-400/25 bg-[#131A26] text-[#E2E8F0] hover:border-emerald-400/45 shadow-[0_0_16px_-6px_rgba(16,185,129,0.25)]'
                  : 'border-[#A3E635]/45 bg-[#A3E635]/12 text-[#F8FAFC] hover:bg-[#A3E635]/20 shadow-[0_0_18px_-6px_rgba(163,230,53,0.35)]'
              }`}
            >
              {dailyResult ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Daily Quiz · Completed</span>
                  <span aria-hidden="true" className="text-[#64748B]">·</span>
                  <span className="font-mono text-[#A3E635] tabular-nums">
                    Next in {countdownStr} CET
                  </span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-[#A3E635] shrink-0" aria-hidden="true" />
                  <span>Daily Quiz · Available</span>
                </>
              )}
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0 min-w-0">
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

          {isPlaying ? (
            <button
              type="button"
              onClick={onLeaveMatch}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-[#CBD5E1] bg-[#131A26] border border-[rgba(148,163,184,0.22)] rounded-lg hover:bg-[#192232] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              Leave Match
            </button>
          ) : isSignedIn && authSession.user ? (
            <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
              <span
                title={authSession.user.email}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#F8FAFC] max-w-[92px] sm:max-w-[140px] min-h-[44px]"
              >
                <User className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
                <span className="truncate">{authSession.user.username}</span>
              </span>
              <button
                type="button"
                onClick={onLogOut}
                aria-label="Log out"
                title="Log out"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-2.5 py-2 text-xs font-medium text-[#94A3B8] hover:border-red-400/45 hover:text-red-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] min-w-[44px]"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Log Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuthModal('login')}
              className="inline-flex items-center rounded-lg bg-[#A3E635] px-3 sm:px-3.5 py-2 text-xs font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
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
  );
};
