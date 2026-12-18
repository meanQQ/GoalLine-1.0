import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Search,
  Settings,
  Shield,
  Trophy,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { CLUB_LOGOS, getClubLogoMeta } from '../data/clubLogos';
import { getClubEntityDictionary, getPlayerEntityDictionary } from '../data/footballDirectory';
import { PLAYABLE_MODE_META, formatPlayedTimeAgo } from '../data/modesCatalog';
import type {
  DailyModeId,
  GameMode,
  HigherLowerVariant,
  MatchHistoryEntry,
  PlayableModeSlug,
  PlayerStats,
  RecentPlayedMode,
} from '../types/game';
import {
  type AuthSession,
  getUsernameCooldownStatus,
  updateUserEmail,
  updateUserPassword,
  updateUserProfileDetails,
  updateUserUsername,
} from '../utils/auth';
import { computeRankTitle } from '../utils/storage';
import { CareerView } from './CareerView';
import { HistoryView } from './HistoryView';
import { ClubCrest } from './shared/ClubCrest';
import { FounderVerifiedBadge } from './shared/FounderVerifiedBadge';

export type ProfileSubTab = 'career' | 'history' | 'settings';

interface ProfileViewProps {
  authSession: AuthSession;
  initialTab?: ProfileSubTab;
  selectedMode: GameMode;
  stats: PlayerStats;
  history: MatchHistoryEntry[];
  recentModes?: RecentPlayedMode[];
  cetDateKey: string;
  countdownStr: string;
  onSessionUpdated: (nextSession: AuthSession) => void;
  onOpenAuthModal: (tab?: 'signup' | 'login') => void;
  onLogOut: () => void;
  onSelectAndLaunch: (mode: GameMode) => void;
  onLaunchDailyQuiz?: () => void;
  onLaunchMysteryPlayer: () => void;
  onLaunchTransferChain?: () => void;
  onOpenArchive?: (modeId: DailyModeId) => void;
  onLaunchHigherLower?: (variant?: HigherLowerVariant) => void;
  onOpenModes: () => void;
  onBackHome: () => void;
}

interface ClubDirectoryOption {
  key: string;
  name: string;
}

const PRIORITY_CLUBS = [
  'Barcelona',
  'Real Madrid',
  'Paris Saint-Germain',
  'Manchester City',
  'Manchester United',
  'Liverpool',
  'Chelsea',
  'Arsenal',
  'Bayern Munich',
  'Juventus',
  'AC Milan',
  'Inter Milan',
  'Atletico Madrid',
  'Borussia Dortmund',
  'Tottenham Hotspur',
  'Napoli',
  'AS Roma',
  'Bayer Leverkusen',
  'Ajax',
  'Benfica',
  'Porto',
  'Sporting CP',
  'Inter Miami',
  'Boca Juniors',
  'River Plate',
];

const COUNTRY_SUGGESTIONS = [
  'England',
  'Spain',
  'France',
  'Germany',
  'Italy',
  'Portugal',
  'Netherlands',
  'Brazil',
  'Argentina',
  'United States',
  'Canada',
  'Belgium',
  'Croatia',
  'Scotland',
  'Ireland',
  'Poland',
  'Turkey',
  'Sweden',
  'Norway',
  'Japan',
  'South Korea',
  'Australia',
];

function formatMemberDate(iso: string | undefined): string {
  if (!iso) return 'New Member';
  try {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return 'New Member';
    return parsed.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'New Member';
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  authSession,
  initialTab = 'career',
  selectedMode,
  stats,
  history,
  recentModes = [],
  cetDateKey,
  countdownStr,
  onSessionUpdated,
  onOpenAuthModal,
  onLogOut,
  onSelectAndLaunch,
  onLaunchDailyQuiz,
  onLaunchMysteryPlayer,
  onLaunchTransferChain,
  onOpenArchive,
  onLaunchHigherLower,
  onOpenModes,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileSubTab>(initialTab);
  const isSignedIn = authSession.mode === 'user' && Boolean(authSession.user);
  const user = authSession.user;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Settings form state synced with current user
  const [usernameInput, setUsernameInput] = useState(user?.username ?? '');
  const [usernameFeedback, setUsernameFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [favoriteClub, setFavoriteClub] = useState(user?.favoriteClub ?? '');
  const [favoriteClubKey, setFavoriteClubKey] = useState(user?.favoriteClubKey ?? '');
  const [clubQuery, setClubQuery] = useState(user?.favoriteClub ?? '');
  const [clubDropdownOpen, setClubDropdownOpen] = useState(false);

  const [favoritePlayer, setFavoritePlayer] = useState(user?.favoritePlayer ?? '');
  const [playerQuery, setPlayerQuery] = useState(user?.favoritePlayer ?? '');
  const [playerDropdownOpen, setPlayerDropdownOpen] = useState(false);

  const [bioInput, setBioInput] = useState(user?.bio ?? '');
  const [countryInput, setCountryInput] = useState(user?.country ?? '');
  const [savingUsername, setSavingUsername] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsToast, setDetailsToast] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Account Security (Email & Password) state
  const [newEmailInput, setNewEmailInput] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showSecurityPasswords, setShowSecurityPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const clubInputRef = useRef<HTMLInputElement>(null);
  const playerInputRef = useRef<HTMLInputElement>(null);
  const clubContainerRef = useRef<HTMLDivElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setUsernameInput(user?.username ?? '');
    setFavoriteClub(user?.favoriteClub ?? '');
    setFavoriteClubKey(user?.favoriteClubKey ?? '');
    setClubQuery(user?.favoriteClub ?? '');
    setFavoritePlayer(user?.favoritePlayer ?? '');
    setPlayerQuery(user?.favoritePlayer ?? '');
    setBioInput(user?.bio ?? '');
    setCountryInput(user?.country ?? '');
  }, [
    user?.id,
    user?.username,
    user?.favoriteClub,
    user?.favoriteClubKey,
    user?.favoritePlayer,
    user?.bio,
    user?.country,
  ]);

  useEffect(() => {
    setUsernameFeedback(null);
    setDetailsError(null);
    setNewEmailInput('');
    setEmailFeedback(null);
    setCurrentPasswordInput('');
    setShowCurrentPassword(false);
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setPasswordFeedback(null);
    setShowSecurityPasswords(false);
  }, [user?.id]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (clubContainerRef.current && !clubContainerRef.current.contains(e.target as Node)) {
        setClubDropdownOpen(false);
      }
      if (playerContainerRef.current && !playerContainerRef.current.contains(e.target as Node)) {
        setPlayerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const clubCatalog = useMemo<ClubDirectoryOption[]>(() => {
    const map = new Map<string, ClubDirectoryOption>();
    for (const meta of Object.values(CLUB_LOGOS)) {
      const norm = meta.displayName.trim().toLowerCase();
      if (norm && !map.has(norm)) {
        map.set(norm, { key: meta.key, name: meta.displayName.trim() });
      }
    }
    for (const club of getClubEntityDictionary()) {
      const norm = club.name.trim().toLowerCase();
      if (norm && !map.has(norm)) {
        const matched = getClubLogoMeta(norm.replace(/\s+/g, '-'), club.name.trim());
        map.set(norm, { key: matched.key, name: club.name.trim() });
      }
    }
    const priorityRank = new Map(PRIORITY_CLUBS.map((name, idx) => [name.toLowerCase(), idx]));
    return Array.from(map.values()).sort((a, b) => {
      const rankA = priorityRank.get(a.name.toLowerCase());
      const rankB = priorityRank.get(b.name.toLowerCase());
      if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
      if (rankA !== undefined) return -1;
      if (rankB !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });
  }, []);

  const playerCatalog = useMemo<string[]>(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const p of getPlayerEntityDictionary()) {
      const clean = p.name.trim();
      const norm = clean.toLowerCase();
      if (!clean || seen.has(norm)) continue;
      seen.add(norm);
      list.push(clean);
    }
    return list.sort((a, b) => a.localeCompare(b));
  }, []);

  const filteredClubs = useMemo(() => {
    const q = clubQuery.trim().toLowerCase();
    if (!q) return clubCatalog.slice(0, 18);
    return clubCatalog
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 18);
  }, [clubCatalog, clubQuery]);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return playerCatalog.slice(0, 20);
    return playerCatalog
      .filter((name) => name.toLowerCase().includes(q))
      .slice(0, 20);
  }, [playerCatalog, playerQuery]);

  const exactClubMatch = useMemo(() => {
    const q = clubQuery.trim().toLowerCase();
    if (!q) return true;
    return clubCatalog.some((c) => c.name.toLowerCase() === q);
  }, [clubCatalog, clubQuery]);

  const exactPlayerMatch = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return true;
    return playerCatalog.some((name) => name.toLowerCase() === q);
  }, [playerCatalog, playerQuery]);

  const careerRank =
    stats.matchesPlayed > 0 ? computeRankTitle(stats.bestScore, 1000) : 'Sunday League';
  const accuracy =
    stats.totalRounds > 0 ? Math.round((stats.correctRounds / stats.totalRounds) * 100) : 0;

  const cooldown = getUsernameCooldownStatus(user);

  const handleSelectClub = (option: ClubDirectoryOption) => {
    setFavoriteClub(option.name);
    setFavoriteClubKey(option.key);
    setClubQuery(option.name);
    setClubDropdownOpen(false);
    clubInputRef.current?.blur();
  };

  const handleSelectCustomClub = (rawName: string) => {
    const cleaned = rawName.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!cleaned) return;
    const meta = getClubLogoMeta(cleaned.toLowerCase().replace(/\s+/g, '-'), cleaned);
    setFavoriteClub(cleaned);
    setFavoriteClubKey(meta.key);
    setClubQuery(cleaned);
    setClubDropdownOpen(false);
    clubInputRef.current?.blur();
  };

  const handleSelectPlayer = (playerName: string) => {
    const cleaned = playerName.replace(/\s+/g, ' ').trim().slice(0, 60);
    setFavoritePlayer(cleaned);
    setPlayerQuery(cleaned);
    setPlayerDropdownOpen(false);
    playerInputRef.current?.blur();
  };

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || savingUsername) return;
    setUsernameFeedback(null);
    setSavingUsername(true);

    try {
      const res = await updateUserUsername({
        userId: user.id,
        nextUsername: usernameInput,
      });
      if (!res.ok) {
        setUsernameFeedback({ type: 'error', message: res.error });
        return;
      }
      onSessionUpdated(res.session);
      setUsernameFeedback({
        type: 'success',
        message: 'Username updated. Next change available in 30 days.',
      });
    } finally {
      setSavingUsername(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || savingDetails) return;
    setDetailsError(null);
    setSavingDetails(true);

    try {
      const resolvedClub = clubQuery.trim()
        ? clubQuery.trim() === favoriteClub
          ? favoriteClub
          : clubQuery.trim()
        : '';
      const resolvedClubMeta = resolvedClub
        ? getClubLogoMeta(
            resolvedClub.toLowerCase().replace(/\s+/g, '-'),
            resolvedClub,
          )
        : null;

      const resolvedPlayer = playerQuery.trim();

      const res = await updateUserProfileDetails({
        userId: user.id,
        currentUsername: user.username,
        favoriteClub: resolvedClub,
        favoriteClubKey: resolvedClubMeta ? resolvedClubMeta.key : '',
        favoritePlayer: resolvedPlayer,
        bio: bioInput,
        country: countryInput,
      });
      if (!res.ok) {
        setDetailsError(res.error);
        return;
      }
      onSessionUpdated(res.session);
      setDetailsToast('Profile synced to cloud.');
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        setDetailsToast(null);
        toastTimerRef.current = null;
      }, 3400);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleChangeEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || savingEmail) return;
    setEmailFeedback(null);

    const trimmedEmail = newEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    setSavingEmail(true);
    try {
      const res = await updateUserEmail({
        userId: user.id,
        nextEmail: trimmedEmail,
      });
      if (!res.ok) {
        setEmailFeedback({ type: 'error', message: res.error });
        return;
      }
      setNewEmailInput('');
      setEmailFeedback({
        type: 'success',
        message: 'Check both your current and new inbox to confirm the change.',
      });
    } finally {
      setSavingEmail(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || savingPassword) return;
    setPasswordFeedback(null);

    if (!currentPasswordInput) {
      setPasswordFeedback({
        type: 'error',
        message: 'Please enter your current password.',
      });
      return;
    }
    if (newPasswordInput.length < 6) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password must be at least 6 characters.',
      });
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordFeedback({
        type: 'error',
        message: 'Passwords do not match. Please re-enter them.',
      });
      return;
    }
    if (newPasswordInput === currentPasswordInput) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password must be different from your current password.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await updateUserPassword({
        userId: user.id,
        currentPassword: currentPasswordInput,
        newPassword: newPasswordInput,
      });
      if (!res.ok) {
        setPasswordFeedback({ type: 'error', message: res.error });
        return;
      }
      setCurrentPasswordInput('');
      setShowCurrentPassword(false);
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setShowSecurityPasswords(false);
      setPasswordFeedback({
        type: 'success',
        message: 'Password updated successfully.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const effectiveTotalXp = user ? Math.max(user.totalXp ?? 0, stats.totalPoints) : stats.totalPoints;

  const headerClubName = user?.favoriteClub?.trim() || '';
  const headerClubKey =
    user?.favoriteClubKey?.trim() ||
    headerClubName.toLowerCase().replace(/\s+/g, '-');

  return (
    <main className="mx-auto w-full max-w-[1060px] 2xl:max-w-[1220px] overflow-x-clip px-4 pb-16 pt-4 sm:px-8 sm:pt-8 space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Matchday Hub</span>
        </button>

        {isSignedIn && (
          <button
            type="button"
            onClick={onLogOut}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:border-red-400/45 hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Log Out</span>
          </button>
        )}
      </div>

      {/* Broadcast Player Card Header */}
      <section
        aria-label="Player broadcast profile"
        className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.2)] bg-gradient-to-br from-[#131A26] via-[#131A26] to-[#0E1C1D] p-4 sm:p-7 shadow-[0_20px_48px_-24px_rgba(0,0,0,0.75)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#A3E635] via-emerald-400 to-[#A3E635]/35"
        />

        {/* Subtle Pitch Corner Linework */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 180"
          className="pointer-events-none absolute -right-6 -bottom-6 h-40 w-52 text-[#94A3B8]/[0.06]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="20" y="20" width="200" height="140" />
          <circle cx="120" cy="90" r="36" />
          <line x1="120" y1="20" x2="120" y2="160" />
        </svg>

        {isSignedIn && user ? (
          <div className="relative z-10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                {headerClubName ? (
                  <ClubCrest logoKey={headerClubKey} clubName={headerClubName} size="lg" />
                ) : (
                  <div className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#A3E635]/35 bg-[#0B0F17] text-[#A3E635]">
                    <User className="h-6 w-6" />
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] truncate max-w-full">
                      {user.username}
                    </h1>
                    <FounderVerifiedBadge username={user.username} size="md" />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#94A3B8]">
                    <span className="font-semibold text-[#A3E635]">{careerRank}</span>
                    <span aria-hidden="true">·</span>
                    <span>Member since {formatMemberDate(user.createdAt)}</span>
                    {user.country && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{user.country}</span>
                      </>
                    )}
                  </div>

                  {user.bio ? (
                    <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed max-w-2xl pt-0.5">
                      {user.bio}
                    </p>
                  ) : (
                    <p className="text-xs text-[#64748B] pt-0.5">
                      Add your tagline, favorite club, and favorite footballer in Settings.
                    </p>
                  )}
                </div>
              </div>

              {activeTab !== 'settings' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#A3E635]/55 hover:text-[#A3E635] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>

            {/* Broadcast Stat & Favorites Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[rgba(148,163,184,0.14)] pt-4">
              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Current Rank
                </div>
                <div className="mt-1 font-display text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
                  {careerRank}
                </div>
              </div>

              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Total XP
                </div>
                <div className="mt-1 font-mono text-sm sm:text-base font-bold text-[#A3E635] tabular-nums">
                  {effectiveTotalXp.toLocaleString('en-US')} XP
                </div>
              </div>

              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Favorite Club
                </div>
                <div className="mt-1 flex items-center gap-2 min-w-0">
                  {headerClubName ? (
                    <>
                      <ClubCrest logoKey={headerClubKey} clubName={headerClubName} size="sm" />
                      <span className="text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate">
                        {headerClubName}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs sm:text-sm text-[#64748B]">Not selected</span>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Favorite Footballer
                </div>
                <div className="mt-1 text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate">
                  {user.favoritePlayer ? (
                    user.favoritePlayer
                  ) : (
                    <span className="font-normal text-[#64748B]">Not selected</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-[#0B0F17] text-amber-300">
                  <User className="h-6 w-6" />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
                      Guest Session
                    </h1>
                    <span className="text-xs font-medium text-amber-300">
                      · Session only
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed max-w-2xl">
                    Create a free GoalLine account to save your profile, favorite club, favorite
                    footballer, career ranks, and match history across visits.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('signup')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create Free Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('login')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/55 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Log In</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[rgba(148,163,184,0.14)] pt-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Session Rank
                </div>
                <div className="mt-1 font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                  {careerRank}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Session Points
                </div>
                <div className="mt-1 font-mono text-sm sm:text-base font-bold text-[#A3E635] tabular-nums">
                  {stats.totalPoints.toLocaleString('en-US')} pts
                </div>
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Best Score
                </div>
                <div className="mt-1 font-mono text-sm sm:text-base font-bold text-[#F8FAFC] tabular-nums">
                  {stats.bestScore}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                  Accuracy
                </div>
                <div className="mt-1 font-mono text-sm sm:text-base font-bold text-emerald-300 tabular-nums">
                  {accuracy}%
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Horizontal Scrollable Profile Sub-Tabs (zero overflow at 360px-430px) */}
      <div className="w-full overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Profile sections"
          className="inline-flex min-w-full sm:min-w-0 items-center gap-1.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-1"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'career'}
            onClick={() => setActiveTab('career')}
            className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[44px] transition-colors cursor-pointer ${
              activeTab === 'career'
                ? 'bg-[#A3E635] text-[#0B0F17]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0" />
            <span>Career</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[44px] transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#A3E635] text-[#0B0F17]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <History className="h-4 w-4 shrink-0" />
            <span>Match History</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[44px] transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#A3E635] text-[#0B0F17]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Sub-Tab Panel Content */}
      {activeTab === 'career' && (
        <div className="space-y-6">
          {recentModes.length > 0 && (
            <section
              aria-label="Recently played modes"
              className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <History className="h-4 w-4 text-[#A3E635]" />
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                    Recent Modes
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                  {Math.min(recentModes.length, 5)}{' '}
                  {Math.min(recentModes.length, 5) === 1 ? 'mode played' : 'modes played'}
                </span>
              </div>

              <div
                className={`grid gap-3 ${
                  recentModes.slice(0, 5).length === 1
                    ? 'grid-cols-1 max-w-sm'
                    : recentModes.slice(0, 5).length === 2
                      ? 'sm:grid-cols-2'
                      : recentModes.slice(0, 5).length === 3
                        ? 'sm:grid-cols-3'
                        : 'sm:grid-cols-2 lg:grid-cols-5'
                }`}
              >
                {recentModes.slice(0, 5).map((recent) => {
                  const meta = PLAYABLE_MODE_META[recent.modeId];
                  const Icon = meta.icon;
                  const handleLaunchRecent = (modeId: PlayableModeSlug) => {
                    switch (modeId) {
                      case 'daily_quiz':
                        if (onLaunchDailyQuiz) {
                          onLaunchDailyQuiz();
                        } else {
                          onBackHome();
                        }
                        return;
                      case 'mystery_player':
                        onLaunchMysteryPlayer();
                        return;
                      case 'transfer_chain':
                        if (onLaunchTransferChain) {
                          onLaunchTransferChain();
                        } else {
                          onOpenModes();
                        }
                        return;
                      case 'higher_lower':
                        if (onLaunchHigherLower) {
                          onLaunchHigherLower();
                        } else {
                          onOpenModes();
                        }
                        return;
                      default:
                        onSelectAndLaunch(modeId);
                    }
                  };
                  return (
                    <button
                      key={recent.modeId}
                      type="button"
                      onClick={() => handleLaunchRecent(recent.modeId)}
                      className="group flex flex-col justify-between rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/80 p-3.5 text-left hover:border-[#A3E635]/55 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#A3E635]/30 bg-[#131A26] text-[#A3E635]">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                            {formatPlayedTimeAgo(recent.lastPlayedAt)}
                          </span>
                        </div>
                        <div className="font-display text-sm font-semibold text-[#F8FAFC] truncate">
                          {meta.title}
                        </div>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-[rgba(148,163,184,0.1)] flex items-center justify-between gap-2 text-[11px] font-semibold text-[#A3E635]">
                        <span>Kick Off</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <CareerView
            embedded
            selectedMode={selectedMode}
            isGuest={!isSignedIn}
            currentUser={user}
            stats={stats}
            onSelectAndLaunch={onSelectAndLaunch}
            onBackHome={onBackHome}
          />
        </div>
      )}

      {activeTab === 'history' && (
        <HistoryView
          embedded
          history={history}
          stats={stats}
          currentUser={user}
          cetDateKey={cetDateKey}
          countdownStr={countdownStr}
          onPlayMode={onSelectAndLaunch}
          onLaunchMysteryPlayer={onLaunchMysteryPlayer}
          onLaunchTransferChain={onLaunchTransferChain}
          onOpenArchive={onOpenArchive}
          onLaunchHigherLower={onLaunchHigherLower}
          onOpenModes={onOpenModes}
          onBackHome={onBackHome}
        />
      )}

      {activeTab === 'settings' && (
        <section aria-label="Profile settings and personal details" className="space-y-6">
          {!isSignedIn || !user ? (
            <div className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-6 sm:p-10 text-center space-y-4">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-300">
                <Lock className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                  Sign in to customize your Profile
                </h2>
                <p className="mx-auto max-w-md text-sm text-[#94A3B8]">
                  Guest sessions reset when you leave. Create a free account to sync your username,
                  favorite club, favorite footballer, bio, and XP across devices.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('signup')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create Free Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('login')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] px-5 py-2.5 text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/55 transition-colors cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Log In</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left Column: Account Info + Change Username (30-Day Cooldown) */}
              <div className="lg:col-span-5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#A3E635]" />
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Account Details
                    </h2>
                  </div>

                  <dl className="divide-y divide-[rgba(148,163,184,0.12)] text-xs sm:text-sm">
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <dt className="text-[#94A3B8]">Login Email</dt>
                      <dd className="font-mono text-[#F8FAFC] truncate max-w-[200px]">
                        {user.email}
                      </dd>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <dt className="text-[#94A3B8]">Member Since</dt>
                      <dd className="font-mono text-[#CBD5E1] tabular-nums">
                        {formatMemberDate(user.createdAt)}
                      </dd>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <dt className="text-[#94A3B8]">Storage</dt>
                      <dd className="text-[#CBD5E1]">Cloud synced profile</dd>
                    </div>
                  </dl>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onLogOut}
                      className="w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-4 py-2 text-xs sm:text-sm font-medium text-[#CBD5E1] hover:border-red-400/45 hover:text-red-300 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Log Out of Account</span>
                    </button>
                  </div>
                </div>

                {/* Change Username (30-Day Cooldown) */}
                <form
                  onSubmit={handleUsernameSubmit}
                  className="space-y-3.5 border-t border-[rgba(148,163,184,0.14)] pt-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="profile-username-input"
                      className="font-display text-base font-bold text-[#F8FAFC]"
                    >
                      Change Username
                    </label>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#94A3B8]">
                      <Clock className="h-3 w-3 text-[#A3E635]" />
                      <span>30-day cooldown</span>
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="relative flex items-center">
                      <input
                        id="profile-username-input"
                        type="text"
                        required
                        minLength={2}
                        maxLength={24}
                        disabled={!cooldown.canChange}
                        value={usernameInput}
                        onChange={(e) => {
                          setUsernameInput(e.target.value);
                          setUsernameFeedback(null);
                        }}
                        placeholder="2–24 characters"
                        className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 pr-10 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px]"
                      />
                      <div className="absolute right-3 flex items-center">
                        <FounderVerifiedBadge username={user.username} size="sm" />
                      </div>
                    </div>

                    {!cooldown.canChange ? (
                      <p className="text-xs leading-relaxed text-amber-300">
                        You can change your username again in {cooldown.daysRemaining}{' '}
                        {cooldown.daysRemaining === 1 ? 'day' : 'days'}
                        {cooldown.nextChangeDate
                          ? ` (${formatMemberDate(cooldown.nextChangeDate)})`
                          : ''}
                        .
                      </p>
                    ) : (
                      <p className="text-xs text-[#94A3B8]">
                        Once updated, your username is locked for 30 days.
                      </p>
                    )}
                  </div>

                  {usernameFeedback && (
                    <div
                      role={usernameFeedback.type === 'error' ? 'alert' : 'status'}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        usernameFeedback.type === 'error'
                          ? 'border-red-500/35 bg-red-500/10 text-red-200'
                          : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                      }`}
                    >
                      {usernameFeedback.message}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!cooldown.canChange || savingUsername}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/50 bg-[#0B0F17] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635] hover:text-[#0B0F17] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-[#0B0F17] disabled:hover:text-[#A3E635] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>
                      {!cooldown.canChange
                        ? `Locked (${cooldown.daysRemaining}d left)`
                        : savingUsername
                          ? 'Updating Username...'
                          : 'Update Username'}
                    </span>
                  </button>
                </form>
              </div>

              {/* Right Column: Favorite Club, Favorite Player & Personal Details */}
              <form
                onSubmit={handleSaveDetails}
                className="lg:col-span-7 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                    Football Identity &amp; Personal Details
                  </h2>
                  <p className="text-xs sm:text-sm text-[#94A3B8]">
                    Showcase your club allegiance, favorite footballer, and matchday bio on your
                    profile card.
                  </p>
                </div>

                {/* Favorite Club Searchable Selector */}
                <div ref={clubContainerRef} className="relative space-y-1.5">
                  <label
                    htmlFor="profile-club-search"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Favorite Club
                  </label>
                  <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#64748B]" />
                    <input
                      ref={clubInputRef}
                      id="profile-club-search"
                      type="text"
                      value={clubQuery}
                      onFocus={() => setClubDropdownOpen(true)}
                      onChange={(e) => {
                        setClubQuery(e.target.value);
                        setClubDropdownOpen(true);
                      }}
                      placeholder="Search clubs (e.g. Barcelona, Arsenal, Real Madrid) or type any club"
                      className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-10 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                    />
                    {clubQuery && (
                      <button
                        type="button"
                        aria-label="Clear favorite club"
                        onClick={() => {
                          setClubQuery('');
                          setFavoriteClub('');
                          setFavoriteClubKey('');
                          setClubDropdownOpen(false);
                        }}
                        className="absolute right-1 inline-flex h-10 w-10 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {clubDropdownOpen && (
                    <div
                      role="listbox"
                      aria-label="Football clubs"
                      className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)] space-y-0.5"
                    >
                      {filteredClubs.map((club) => {
                        const isPicked =
                          club.name.toLowerCase() === favoriteClub.toLowerCase();
                        return (
                          <button
                            key={club.name}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectClub(club);
                            }}
                            className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer min-h-[44px] ${
                              isPicked
                                ? 'bg-[#A3E635]/15 text-[#A3E635] font-semibold'
                                : 'text-[#E2E8F0] hover:bg-[#192232]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <ClubCrest
                                logoKey={club.key}
                                clubName={club.name}
                                size="sm"
                              />
                              <span className="truncate">{club.name}</span>
                            </span>
                            {isPicked && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        );
                      })}

                      {clubQuery.trim() && !exactClubMatch && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectCustomClub(clubQuery);
                          }}
                          className="w-full flex items-center justify-between gap-2 rounded-lg border-t border-[rgba(148,163,184,0.12)] px-3 py-2.5 text-left text-xs sm:text-sm text-[#A3E635] hover:bg-[#192232] transition-colors cursor-pointer min-h-[44px]"
                        >
                          <span className="truncate">
                            Use custom club: &ldquo;{clubQuery.trim()}&rdquo;
                          </span>
                          <Check className="h-4 w-4 shrink-0" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Favorite Footballer Searchable Selector */}
                <div ref={playerContainerRef} className="relative space-y-1.5">
                  <label
                    htmlFor="profile-player-search"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Favorite Footballer
                  </label>
                  <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#64748B]" />
                    <input
                      ref={playerInputRef}
                      id="profile-player-search"
                      type="text"
                      value={playerQuery}
                      onFocus={() => setPlayerDropdownOpen(true)}
                      onChange={(e) => {
                        setPlayerQuery(e.target.value);
                        setPlayerDropdownOpen(true);
                      }}
                      placeholder="Search players (e.g. Lionel Messi, Jude Bellingham) or type any name"
                      className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-10 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                    />
                    {playerQuery && (
                      <button
                        type="button"
                        aria-label="Clear favorite footballer"
                        onClick={() => {
                          setPlayerQuery('');
                          setFavoritePlayer('');
                          setPlayerDropdownOpen(false);
                        }}
                        className="absolute right-1 inline-flex h-10 w-10 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {playerDropdownOpen && (
                    <div
                      role="listbox"
                      aria-label="Football players"
                      className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.24)] bg-[#0B0F17] p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)] space-y-0.5"
                    >
                      {filteredPlayers.map((playerName) => {
                        const isPicked =
                          playerName.toLowerCase() === favoritePlayer.toLowerCase();
                        return (
                          <button
                            key={playerName}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectPlayer(playerName);
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer min-h-[44px] ${
                              isPicked
                                ? 'bg-[#A3E635]/15 text-[#A3E635] font-semibold'
                                : 'text-[#E2E8F0] hover:bg-[#192232]'
                            }`}
                          >
                            <span className="truncate">{playerName}</span>
                            {isPicked && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        );
                      })}

                      {playerQuery.trim() && !exactPlayerMatch && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectPlayer(playerQuery);
                          }}
                          className="w-full flex items-center justify-between gap-2 rounded-lg border-t border-[rgba(148,163,184,0.12)] px-3 py-2.5 text-left text-xs sm:text-sm text-[#A3E635] hover:bg-[#192232] transition-colors cursor-pointer min-h-[44px]"
                        >
                          <span className="truncate">
                            Use custom player: &ldquo;{playerQuery.trim()}&rdquo;
                          </span>
                          <Check className="h-4 w-4 shrink-0" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Bio / Tagline */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="profile-bio-input"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Display Bio / Tagline
                    </label>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {bioInput.length}/160
                    </span>
                  </div>
                  <textarea
                    id="profile-bio-input"
                    rows={2}
                    maxLength={160}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder="e.g. Champions League historian. Never misses a Transfer Chain."
                    className="w-full resize-none rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none"
                  />
                </div>

                {/* Preferred Country / Region */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-country-input"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Preferred Country / Region (optional)
                  </label>
                  <input
                    id="profile-country-input"
                    type="text"
                    list="profile-country-options"
                    maxLength={56}
                    value={countryInput}
                    onChange={(e) => setCountryInput(e.target.value)}
                    placeholder="e.g. England, Spain, Brazil"
                    className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
                  />
                  <datalist id="profile-country-options">
                    {COUNTRY_SUGGESTIONS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                {detailsError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-red-200 break-words whitespace-pre-line font-mono"
                  >
                    {detailsError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={savingDetails}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    <span>{savingDetails ? 'Saving Changes...' : 'Save Changes'}</span>
                  </button>

                  {detailsToast && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300"
                    >
                      <Check className="h-4 w-4" />
                      <span>{detailsToast}</span>
                    </span>
                  )}
                </div>
              </form>

              {/* Full-Width Account Security Card: Change Email & Change Password */}
              <div className="lg:col-span-12 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-6 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#A3E635]" />
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      Account Security
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-[#94A3B8]">
                    Update your login email or set a new password for your GoalLine account.
                  </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2 border-t border-[rgba(148,163,184,0.14)] pt-5">
                  {/* Change Email Form */}
                  <form onSubmit={handleChangeEmailSubmit} className="space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#A3E635] shrink-0" />
                      <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                        Change Email
                      </h3>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-new-email-input"
                        className="block text-xs font-medium text-[#CBD5E1]"
                      >
                        New Email Address
                      </label>
                      <input
                        id="profile-new-email-input"
                        type="email"
                        required
                        autoComplete="email"
                        disabled={savingEmail}
                        value={newEmailInput}
                        onChange={(e) => {
                          setNewEmailInput(e.target.value);
                          if (emailFeedback) setEmailFeedback(null);
                        }}
                        placeholder="new-email@example.com"
                        className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none disabled:opacity-60 min-h-[44px]"
                      />
                      <p className="text-[11px] text-[#94A3B8]">
                        Current email:{' '}
                        <span className="font-mono text-[#CBD5E1]">{user.email}</span>
                      </p>
                    </div>

                    {emailFeedback && (
                      <div
                        role={emailFeedback.type === 'error' ? 'alert' : 'status'}
                        className={`rounded-lg border px-3 py-2 text-xs ${
                          emailFeedback.type === 'error'
                            ? 'border-red-500/35 bg-red-500/10 text-red-200'
                            : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                        }`}
                      >
                        {emailFeedback.message}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={savingEmail}
                      className="w-full sm:w-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#A3E635]/50 bg-[#0B0F17] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635] hover:text-[#0B0F17] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Mail className="h-4 w-4 shrink-0" />
                      <span>{savingEmail ? 'Sending Confirmation...' : 'Update Email'}</span>
                    </button>
                  </form>

                  {/* Change Password Form */}
                  <form
                    onSubmit={handleChangePasswordSubmit}
                    className="space-y-3.5 md:border-l md:border-[rgba(148,163,184,0.14)] md:pl-6"
                  >
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-[#A3E635] shrink-0" />
                      <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                        Change Password
                      </h3>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-current-password-input"
                        className="block text-xs font-medium text-[#CBD5E1]"
                      >
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          id="profile-current-password-input"
                          type={showCurrentPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          disabled={savingPassword}
                          value={currentPasswordInput}
                          onChange={(e) => {
                            setCurrentPasswordInput(e.target.value);
                            if (passwordFeedback) setPasswordFeedback(null);
                          }}
                          placeholder="Enter current password"
                          className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-3.5 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none disabled:opacity-60 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword((prev) => !prev)}
                          aria-label={
                            showCurrentPassword ? 'Hide current password' : 'Show current password'
                          }
                          className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-new-password-input"
                        className="block text-xs font-medium text-[#CBD5E1]"
                      >
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          id="profile-new-password-input"
                          type={showSecurityPasswords ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          disabled={savingPassword}
                          value={newPasswordInput}
                          onChange={(e) => {
                            setNewPasswordInput(e.target.value);
                            if (passwordFeedback) setPasswordFeedback(null);
                          }}
                          placeholder="At least 6 characters"
                          className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] py-2.5 pl-3.5 pr-11 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none disabled:opacity-60 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSecurityPasswords((prev) => !prev)}
                          aria-label={showSecurityPasswords ? 'Hide password' : 'Show password'}
                          className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-[#64748B] hover:text-[#F8FAFC] cursor-pointer"
                        >
                          {showSecurityPasswords ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="profile-confirm-password-input"
                        className="block text-xs font-medium text-[#CBD5E1]"
                      >
                        Confirm New Password
                      </label>
                      <input
                        id="profile-confirm-password-input"
                        type={showSecurityPasswords ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        disabled={savingPassword}
                        value={confirmPasswordInput}
                        onChange={(e) => {
                          setConfirmPasswordInput(e.target.value);
                          if (passwordFeedback) setPasswordFeedback(null);
                        }}
                        placeholder="Re-enter new password"
                        className="w-full rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none disabled:opacity-60 min-h-[44px]"
                      />
                    </div>

                    {passwordFeedback && (
                      <div
                        role={passwordFeedback.type === 'error' ? 'alert' : 'status'}
                        className={`rounded-lg border px-3 py-2 text-xs ${
                          passwordFeedback.type === 'error'
                            ? 'border-red-500/35 bg-red-500/10 text-red-200'
                            : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                        }`}
                      >
                        {passwordFeedback.message}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="w-full sm:w-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>{savingPassword ? 'Updating Password...' : 'Update Password'}</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
};
