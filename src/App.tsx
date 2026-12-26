import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  FullTimeTransitionCard,
  KickOffBanner,
} from './components/MatchBroadcastOverlay';
import { MatchdayHub } from './components/MatchdayHub';
import { SiteFooter } from './components/SiteFooter';
import { StadiumBackdropFrame } from './components/StadiumBackdropFrame';
import { type NavDestination, TopBar } from './components/TopBar';
import type { SiteSearchItem } from './data/siteSearchRegistry';
import {
  buildCuratedMatch,
  buildDailyCareerTrailMatch,
  buildDailyClubTrailMatch,
  buildDailyRareCallMatch,
} from './data/curatedPool';
import { AuthModal } from './components/AuthModal';
import { ChooseUsernameModal } from './components/ChooseUsernameModal';
import { DailyArchiveModal } from './components/DailyArchiveModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { isSupabaseConfigured } from './lib/supabase';
import { hydratePlayersFromSupabase } from './services/playersData';
import {
  type AuthSession,
  type PublicPlayerProfile,
  fetchProfileRecentModes,
  getInitialAuthSession,
  getPersistedSupabaseUserId,
  hydrateSupabaseSession,
  logOutSession,
  subscribeToAuthChanges,
  syncProfileRecentModes,
  syncProfileTotalXp,
} from './utils/auth';

const ModesDirectory = lazy(() =>
  import('./components/ModesDirectory').then((m) => ({ default: m.ModesDirectory })),
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView })),
);
const FeedbackView = lazy(() =>
  import('./components/FeedbackView').then((m) => ({ default: m.FeedbackView })),
);
const MatchArena = lazy(() =>
  import('./components/MatchArena').then((m) => ({ default: m.MatchArena })),
);
const FullTimeSummary = lazy(() =>
  import('./components/FullTimeSummary').then((m) => ({ default: m.FullTimeSummary })),
);
const MysteryPlayerView = lazy(() =>
  import('./components/MysteryPlayerView').then((m) => ({ default: m.MysteryPlayerView })),
);
const TransferChainView = lazy(() =>
  import('./components/TransferChainView').then((m) => ({ default: m.TransferChainView })),
);
const HigherLowerView = lazy(() =>
  import('./components/HigherLowerView').then((m) => ({ default: m.HigherLowerView })),
);
const SiteInfoView = lazy(() =>
  import('./components/SiteInfoView').then((m) => ({ default: m.SiteInfoView })),
);
const PublicPlayerProfileView = lazy(() =>
  import('./components/PublicPlayerProfileView').then((m) => ({
    default: m.PublicPlayerProfileView,
  })),
);
import type { ProfileSubTab } from './components/ProfileView';
import type { PublicPlayerLookup } from './components/PublicPlayerProfileView';
import type { SiteInfoPage } from './components/SiteInfoView';
import type {
  GameMode,
  GradeResponse,
  HigherLowerVariant,
  MatchDeckResponse,
  MatchHistoryEntry,
  MatchQuestion,
  PlayerStats,
  RecentPlayedMode,
  RoundRecord,
} from './types/game';
import type {
  DailyModeId,
  RareCallQuestion,
} from './types/game';
import {
  loadDailyArchiveEntry,
  saveDailyArchiveCompletion,
} from './utils/dailyArchive';
import {
  RARE_CALL_MAX_SCORE,
  RARE_CALL_POINTS_PER_ROUND,
  loadRareCallArchiveEntry,
  loadRareCallDailySession,
  saveRareCallDailySession,
} from './utils/dailyRareCall';
import {
  buildDailyQuizDeck,
  type DailyQuizResult,
  type DailyQuizSessionState,
  fetchDailyQuizSessionFromSupabase,
  formatCetCountdown,
  getCurrentCetDateKey,
  getMsUntilNextCetMidnight,
  loadDailyQuizSession,
  loadTodayDailyResult,
  saveDailyQuizSession,
  saveTodayDailyResult,
  syncDailyQuizSessionToSupabase,
} from './utils/dailyQuiz';
import { gradeRoundInstant } from './utils/instantGrader';
import { type AudioMixerSettings, soundFX } from './utils/sound';
import {
  MODE_LABELS,
  appendRecentPrompts,
  clearActiveRoundState,
  clearAllActiveRoundStates,
  clearPersistedActiveScreen,
  computeRankTitle,
  isPersistableAppScreen,
  loadActiveRoundState,
  loadAudioMixerSettings,
  loadMatchHistory,
  loadPersistedActiveScreen,
  loadPlayerStats,
  loadRecentPlayedModes,
  loadRecentPrompts,
  markQuestionIdsSeen,
  mergeRecentPlayedModes,
  normalizePlayableModeSlug,
  saveActiveRoundState,
  saveAudioMixerSettings,
  saveMatchToHistory,
  savePersistedActiveScreen,
  savePlayerStats,
  saveRecentPlayedModes,
  type ModePackSlug,
} from './utils/storage';
import {
  buildSeedRunIdentity,
  isSeedRunModeAllowed,
  upsertSeedRun,
} from './utils/seedRuns';

type AppScreen =
  | 'HOME'
  | 'MODES'
  | 'MYSTERY_PLAYER'
  | 'TRANSFER_CHAIN'
  | 'HIGHER_LOWER'
  | 'PROFILE'
  | 'PUBLIC_PLAYER'
  | 'FEEDBACK'
  | 'SITE_INFO'
  | 'PLAYING'
  | 'FULL_TIME_TRANSITION'
  | 'FULL_TIME';

type ParsedAppRoute =
  | { kind: 'public_player'; lookup: PublicPlayerLookup }
  | { kind: 'profile_settings' }
  | { kind: 'profile_career' }
  | { kind: 'default' };

function parseAppRoutePath(pathname: string): ParsedAppRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const playerMatch = /^\/player\/([^/]+)$/i.exec(cleanPath);
  if (playerMatch) {
    try {
      const username = decodeURIComponent(playerMatch[1]).trim();
      if (username) {
        return { kind: 'public_player', lookup: { username } };
      }
    } catch {
      return { kind: 'public_player', lookup: { username: playerMatch[1] } };
    }
  }

  const userByIdMatch = /^\/u\/([^/]+)$/i.exec(cleanPath);
  if (userByIdMatch) {
    try {
      const id = decodeURIComponent(userByIdMatch[1]).trim();
      if (id) {
        return { kind: 'public_player', lookup: { id } };
      }
    } catch {
      return { kind: 'public_player', lookup: { id: userByIdMatch[1] } };
    }
  }

  if (/^\/profile\/settings$/i.test(cleanPath)) {
    return { kind: 'profile_settings' };
  }
  if (/^\/profile$/i.test(cleanPath)) {
    return { kind: 'profile_career' };
  }
  return { kind: 'default' };
}

function getCurrentAppRoute(): ParsedAppRoute {
  if (typeof window === 'undefined') return { kind: 'default' };
  return parseAppRoutePath(window.location.pathname);
}

function pushAppRouteUrl(targetPath: string): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname === targetPath) return;
  window.history.pushState({}, '', targetPath);
}

const ScreenFallback: React.FC = () => (
  <div className="flex min-h-[320px] items-center justify-center px-5">
    <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-[#94A3B8]">
      <span className="h-2 w-2 rounded-full bg-[#A3E635] animate-pulse" />
      <span>Loading View...</span>
    </div>
  </div>
);

function getQuestionKey(q: MatchQuestion): string {
  if (q.type === 'true_false') return q.statement;
  if (q.type === 'club_trail' || q.type === 'career_trail') return q.answer;
  return q.prompt;
}

function resolveMatchModeFromRecords(
  roundRecords: RoundRecord[],
  fallbackMode: GameMode,
  isDaily: boolean,
): GameMode {
  if (isDaily || roundRecords.length === 0) return fallbackMode;
  const distinctTypes = Array.from(new Set(roundRecords.map((r) => r.question.type)));
  if (distinctTypes.length === 1 && distinctTypes[0] in MODE_LABELS) {
    return distinctTypes[0] as GameMode;
  }
  return fallbackMode;
}

export default function App() {
  const initialRoute = getCurrentAppRoute();
  const initialBootSessionRef = useRef<AuthSession | null>(null);
  if (!initialBootSessionRef.current) {
    initialBootSessionRef.current = getInitialAuthSession();
  }
  const initialPendingAuthRef = useRef<boolean | null>(null);
  if (initialPendingAuthRef.current === null) {
    initialPendingAuthRef.current =
      initialBootSessionRef.current.mode !== 'guest' && Boolean(getPersistedSupabaseUserId());
  }
  const hasPendingSupabaseSession = initialPendingAuthRef.current;
  const initialBootIsGuest =
    initialBootSessionRef.current.mode !== 'user' && !hasPendingSupabaseSession;
  const initialBootCetDateKeyRef = useRef<string | null>(null);
  if (!initialBootCetDateKeyRef.current) {
    initialBootCetDateKeyRef.current = getCurrentCetDateKey();
  }
  const initialBootCetDateKey = initialBootCetDateKeyRef.current;

  const initialPersistedRef = useRef<{
    screenState: ReturnType<typeof loadPersistedActiveScreen>;
    roundState: ReturnType<typeof loadActiveRoundState>;
    dailySession: DailyQuizSessionState | null;
    dailyUserId: string | null;
    resolvedScreen: AppScreen;
    restoredIsDaily: boolean;
    restoredQuestions: MatchQuestion[];
    restoredIndex: number;
    restoredRecords: RoundRecord[];
    restoredScore: number;
    restoredStreak: number;
    restoredDailyDateKey: string;
  } | null>(null);
  if (!initialPersistedRef.current) {
    const bootDailyUserId = hasPendingSupabaseSession
      ? getPersistedSupabaseUserId()
      : initialBootSessionRef.current.mode === 'user'
        ? (initialBootSessionRef.current.user?.id ?? null)
        : null;
    const savedDailySession = loadDailyQuizSession(initialBootCetDateKey, bootDailyUserId);
    const urlModeParam =
      typeof window !== 'undefined'
        ? normalizePlayableModeSlug(new URLSearchParams(window.location.search).get('mode'))
        : null;
    const isDailyUrlMode = urlModeParam === 'daily_quiz';
    const isRareCallUrlMode = urlModeParam === 'rare_call';

    const savedScreen = initialRoute.kind === 'default' ? loadPersistedActiveScreen() : null;
    const bootRareCallDateKey = savedScreen?.rareCallDateKey ?? initialBootCetDateKey;
    const savedRareCallSession =
      (savedScreen?.screen === 'HOME' && savedScreen.isRareCallResult) ||
      (savedScreen?.screen === 'PLAYING' && savedScreen.selectedMode === 'rare_call') ||
      isRareCallUrlMode
        ? loadRareCallDailySession(bootRareCallDateKey, bootDailyUserId)
        : null;
    const savedRound =
      savedScreen?.screen === 'PLAYING'
        ? loadActiveRoundState({
            todayCetDateKey: initialBootCetDateKey,
            isGuest: initialBootIsGuest,
            expectedMode: savedScreen.selectedMode,
          })
        : null;

    let resolvedScreen: AppScreen = 'HOME';
    let restoredIsDaily = false;
    let restoredQuestions: MatchQuestion[] = [];
    let restoredIndex = 0;
    let restoredRecords: RoundRecord[] = [];
    let restoredScore = 0;
    let restoredStreak = 0;
    let restoredDailyDateKey = initialBootCetDateKey;

    if (initialRoute.kind === 'public_player') {
      resolvedScreen = 'PUBLIC_PLAYER';
    } else if (initialRoute.kind === 'profile_settings' || initialRoute.kind === 'profile_career') {
      resolvedScreen = 'PROFILE';
    } else if (
      savedDailySession?.status === 'completed' &&
      ((savedScreen?.screen === 'HOME' && savedScreen.isDailyResult) ||
        (savedScreen?.screen === 'PLAYING' && savedRound?.isDailyMatch) ||
        isDailyUrlMode)
    ) {
      const completed = savedDailySession.completedResult;
      const completedRecords =
        completed?.records && completed.records.length > 0
          ? completed.records
          : savedDailySession.records;
      resolvedScreen = 'FULL_TIME';
      restoredIsDaily = true;
      restoredQuestions =
        completedRecords.length > 0
          ? completedRecords.map((r) => r.question)
          : savedDailySession.deck;
      restoredRecords = completedRecords;
      restoredIndex = Math.max(0, restoredQuestions.length - 1);
      restoredScore = completed?.score ?? savedDailySession.runningScore;
      restoredDailyDateKey = completed?.dateKey ?? savedDailySession.dateKey;
    } else if (
      savedDailySession?.status === 'in_progress' &&
      ((savedScreen?.screen === 'PLAYING' && savedRound?.isDailyMatch) || isDailyUrlMode)
    ) {
      resolvedScreen = 'PLAYING';
      restoredIsDaily = true;
      restoredQuestions = savedDailySession.deck;
      restoredIndex = savedDailySession.currentIndex;
      restoredRecords = savedDailySession.records;
      restoredScore = savedDailySession.runningScore;
      restoredStreak = savedDailySession.matchStreak;
      restoredDailyDateKey = savedDailySession.dateKey;
    } else if (
      savedRareCallSession?.status === 'completed' &&
      ((savedScreen?.screen === 'HOME' && savedScreen.isRareCallResult) ||
        (savedScreen?.screen === 'PLAYING' && savedScreen.selectedMode === 'rare_call') ||
        isRareCallUrlMode)
    ) {
      const completed = savedRareCallSession.completedEntry;
      const completedRecords =
        completed?.records && completed.records.length > 0
          ? completed.records
          : savedRareCallSession.records;
      resolvedScreen = 'FULL_TIME';
      restoredIsDaily = false;
      restoredQuestions =
        completedRecords.length > 0
          ? completedRecords.map((r) => r.question)
          : savedRareCallSession.deck;
      restoredRecords = completedRecords;
      restoredIndex = Math.max(0, restoredQuestions.length - 1);
      restoredScore = completed?.score ?? savedRareCallSession.runningScore;
      restoredDailyDateKey = completed?.dateKey ?? savedRareCallSession.dateKey;
    } else if (
      savedRareCallSession?.status === 'in_progress' &&
      ((savedScreen?.screen === 'PLAYING' && savedScreen.selectedMode === 'rare_call') ||
        isRareCallUrlMode)
    ) {
      resolvedScreen = 'PLAYING';
      restoredIsDaily = false;
      restoredQuestions = savedRareCallSession.deck;
      restoredIndex = savedRareCallSession.currentIndex;
      restoredRecords = savedRareCallSession.records;
      restoredScore = savedRareCallSession.runningScore;
      restoredStreak = savedRareCallSession.matchStreak;
      restoredDailyDateKey = savedRareCallSession.dateKey;
    } else if (savedScreen) {
      const candidate = savedScreen.screen;
      const guestBlocked =
        initialBootIsGuest &&
        (candidate === 'MYSTERY_PLAYER' || candidate === 'TRANSFER_CHAIN' || candidate === 'PROFILE');
      if (candidate === 'PLAYING') {
        if (savedRound && !savedRound.isDailyMatch) {
          resolvedScreen = 'PLAYING';
          restoredQuestions = savedRound.questions;
          restoredIndex = savedRound.currentIndex;
          restoredRecords = savedRound.records;
          restoredScore = savedRound.runningScore;
          restoredStreak = savedRound.matchStreak;
          restoredDailyDateKey = savedRound.activeDailyDateKey;
        } else {
          resolvedScreen = 'HOME';
        }
      } else if (!guestBlocked) {
        resolvedScreen = candidate;
      }
    }

    initialPersistedRef.current = {
      screenState: savedScreen,
      roundState: savedRound,
      dailySession: savedDailySession,
      dailyUserId: bootDailyUserId,
      resolvedScreen,
      restoredIsDaily,
      restoredQuestions,
      restoredIndex,
      restoredRecords,
      restoredScore,
      restoredStreak,
      restoredDailyDateKey,
    };
  }
  const initialPersisted = initialPersistedRef.current;

  const [authSession, setAuthSession] = useState<AuthSession>(() => initialBootSessionRef.current!);
  const [authHydrated, setAuthHydrated] = useState<boolean>(
    () => !isSupabaseConfigured || !hasPendingSupabaseSession,
  );
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(
    () =>
      initialRoute.kind !== 'public_player' &&
      !isSupabaseConfigured &&
      initialBootSessionRef.current!.mode === 'none',
  );
  const [authModalTab, setAuthModalTab] = useState<'signup' | 'login'>('signup');
  const [authLockNotice, setAuthLockNotice] = useState<string | null>(null);
  const [recoveryUpdateMode, setRecoveryUpdateMode] = useState(false);
  const [publicPlayerLookup, setPublicPlayerLookup] = useState<PublicPlayerLookup>(() =>
    initialRoute.kind === 'public_player' ? initialRoute.lookup : {},
  );
  const [publicPlayerSeed, setPublicPlayerSeed] = useState<PublicPlayerProfile | null>(null);
  const isGuest = authSession.mode !== 'user';
  const needsUsernameSetup =
    authSession.mode === 'user' && Boolean(authSession.user?.needsUsernameSetup);

  const [stats, setStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [history, setHistory] = useState<MatchHistoryEntry[]>(() => loadMatchHistory());
  const [recentModes, setRecentModes] = useState<RecentPlayedMode[]>(() => loadRecentPlayedModes());
  const [selectedMode, setSelectedMode] = useState<GameMode>(() => {
    if (typeof window !== 'undefined') {
      const modeParam = new URLSearchParams(window.location.search).get('mode');
      const normalized = normalizePlayableModeSlug(modeParam);
      if (
        normalized === 'chronology' ||
        normalized === 'rare_call' ||
        normalized === 'true_false' ||
        normalized === 'club_trail' ||
        normalized === 'career_trail'
      ) {
        if (
          initialBootIsGuest &&
          (normalized === 'club_trail' || normalized === 'career_trail')
        ) {
          return 'rare_call';
        }
        return normalized;
      }
    }
    const restoredMode = initialPersisted.roundState?.mode ?? initialPersisted.screenState?.selectedMode;
    if (restoredMode) {
      if (initialBootIsGuest && (restoredMode === 'club_trail' || restoredMode === 'career_trail')) {
        return 'rare_call';
      }
      return restoredMode;
    }
    const initial = loadPlayerStats().lastPlayedMode;
    if (
      initialBootIsGuest &&
      (initial === 'club_trail' || initial === 'career_trail')
    ) {
      return 'rare_call';
    }
    return initial;
  });
  const [higherLowerVariant, setHigherLowerVariant] = useState<HigherLowerVariant>(
    () => initialPersisted.screenState?.higherLowerVariant ?? 'stats',
  );
  const [audioMixer, setAudioMixer] = useState<AudioMixerSettings>(() => {
    const loaded = loadAudioMixerSettings();
    soundFX.setSettings(loaded);
    return loaded;
  });

  // CET Daily Quiz availability & countdown state
  const [cetDateKey, setCetDateKey] = useState<string>(() => initialBootCetDateKey);
  const [dailySession, setDailySession] = useState<DailyQuizSessionState | null>(
    () => initialPersisted.dailySession,
  );
  const [dailyResult, setDailyResult] = useState<DailyQuizResult | null>(() =>
    initialPersisted.dailySession?.status === 'completed'
      ? (initialPersisted.dailySession.completedResult ??
        loadTodayDailyResult(new Date(), initialPersisted.dailyUserId))
      : loadTodayDailyResult(new Date(), initialPersisted.dailyUserId),
  );
  const [countdownStr, setCountdownStr] = useState<string>(() =>
    formatCetCountdown(getMsUntilNextCetMidnight()),
  );
  const [isDailyMatch, setIsDailyMatch] = useState<boolean>(
    () => initialPersisted.restoredIsDaily,
  );
  const [activeDailyDateKey, setActiveDailyDateKey] = useState<string>(
    () => initialPersisted.restoredDailyDateKey,
  );
  const [mysteryInitialDateKey, setMysteryInitialDateKey] = useState<string | undefined>(
    () => initialPersisted.screenState?.mysteryDateKey,
  );
  const [transferInitialDateKey, setTransferInitialDateKey] = useState<string | undefined>(
    () => initialPersisted.screenState?.transferDateKey,
  );
  const [rareCallDateKey, setRareCallDateKey] = useState<string>(
    () => initialPersisted.screenState?.rareCallDateKey ?? initialBootCetDateKey,
  );
  const [archiveModalMode, setArchiveModalMode] = useState<DailyModeId | null>(null);

  const [screen, setScreen] = useState<AppScreen>(() => initialPersisted.resolvedScreen);
  const [profileTab, setProfileTab] = useState<ProfileSubTab>(() =>
    initialRoute.kind === 'profile_settings'
      ? 'settings'
      : initialRoute.kind === 'profile_career'
        ? 'career'
        : (initialPersisted.screenState?.profileTab ?? 'career'),
  );
  const [questions, setQuestions] = useState<MatchQuestion[]>(
    () => initialPersisted.restoredQuestions,
  );
  const [currentIndex, setCurrentIndex] = useState<number>(
    () => initialPersisted.restoredIndex,
  );
  const [records, setRecords] = useState<RoundRecord[]>(
    () => initialPersisted.restoredRecords,
  );
  const [currentGrade, setCurrentGrade] = useState<GradeResponse | null>(null);
  const [runningScore, setRunningScore] = useState<number>(
    () => initialPersisted.restoredScore,
  );
  const [matchStreak, setMatchStreak] = useState<number>(
    () => initialPersisted.restoredStreak,
  );
  const [isNewBest, setIsNewBest] = useState(false);
  const [showLeavePrompt, setShowLeavePrompt] = useState(false);
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState<NavDestination>('HOME');
  const [feedbackContext, setFeedbackContext] = useState<string>('Matchday Hub');
  const [siteInfoPage, setSiteInfoPage] = useState<SiteInfoPage>(
    () => initialPersisted.screenState?.siteInfoPage ?? 'about',
  );
  const [activePackId, setActivePackId] = useState<ModePackSlug | null>(
    () => initialPersisted.screenState?.activePackId ?? null,
  );
  const [kickOffBanner, setKickOffBanner] = useState<{
    key: number;
    modeLabel: string;
    isDaily: boolean;
  } | null>(null);

  const prefetchedCacheRef = useRef<Map<GameMode, MatchQuestion[]>>(new Map());
  const prefetchInFlightRef = useRef<Set<GameMode>>(new Set());
  const aiRateLimitedUntilRef = useRef<number>(0);
  const kickoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fullTimeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnScreenRef = useRef<AppScreen>('HOME');
  const screenRef = useRef<AppScreen>(screen);
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  const selectedModeRef = useRef<GameMode>(selectedMode);
  useEffect(() => {
    selectedModeRef.current = selectedMode;
  }, [selectedMode]);
  const isDailyMatchRef = useRef<boolean>(isDailyMatch);
  useEffect(() => {
    isDailyMatchRef.current = isDailyMatch;
  }, [isDailyMatch]);
  const recordsRef = useRef<RoundRecord[]>(records);
  useEffect(() => {
    recordsRef.current = records;
  }, [records]);
  const cetDateKeyRef = useRef<string>(cetDateKey);
  useEffect(() => {
    cetDateKeyRef.current = cetDateKey;
  }, [cetDateKey]);
  const authUserIdRef = useRef<string | null>(
    authSession.mode === 'user' ? (authSession.user?.id ?? null) : null,
  );
  useEffect(() => {
    authUserIdRef.current = authSession.mode === 'user' ? (authSession.user?.id ?? null) : null;
  }, [authSession]);
  const hasRestoredScreenRef = useRef<boolean>(Boolean(initialPersisted.screenState));

  // Persist only valid top-level screens/modes (exclude modals, loading/auth states, transitions, and URL-routed public profiles).
  // Daily Quiz finished result screen sets isDailyResult so F5 restores the locked summary without persisting non-daily FULL_TIME screens.
  useEffect(() => {
    if (!authHydrated) return;
    if (screen === 'PUBLIC_PLAYER') return;
    if (isPersistableAppScreen(screen)) {
      if (screen === 'PLAYING' && questions.length === 0) {
        savePersistedActiveScreen({
          screen: 'HOME',
          selectedMode,
          higherLowerVariant,
          profileTab,
          siteInfoPage,
          mysteryDateKey: mysteryInitialDateKey,
          transferDateKey: transferInitialDateKey,
          rareCallDateKey,
        });
        clearActiveRoundState();
        return;
      }
      savePersistedActiveScreen({
        screen,
        selectedMode,
        ...(screen === 'MODES' && activePackId ? { activePackId } : {}),
        higherLowerVariant,
        profileTab,
        siteInfoPage,
        mysteryDateKey: mysteryInitialDateKey,
        transferDateKey: transferInitialDateKey,
        rareCallDateKey:
          screen === 'PLAYING' && selectedMode === 'rare_call' && !isDailyMatch
            ? activeDailyDateKey
            : rareCallDateKey,
      });
    } else if (screen === 'FULL_TIME_TRANSITION' || screen === 'FULL_TIME') {
      const fullTimeMode = resolveMatchModeFromRecords(records, selectedMode, isDailyMatch);
      savePersistedActiveScreen({
        screen: 'HOME',
        selectedMode: !isDailyMatch && fullTimeMode === 'rare_call' ? 'rare_call' : selectedMode,
        higherLowerVariant,
        profileTab,
        siteInfoPage,
        mysteryDateKey: mysteryInitialDateKey,
        transferDateKey: transferInitialDateKey,
        rareCallDateKey:
          !isDailyMatch && fullTimeMode === 'rare_call' ? activeDailyDateKey : rareCallDateKey,
        isDailyResult: isDailyMatch,
        isRareCallResult: !isDailyMatch && fullTimeMode === 'rare_call',
      });
      clearActiveRoundState();
    }
  }, [
    authHydrated,
    screen,
    selectedMode,
    activePackId,
    higherLowerVariant,
    profileTab,
    siteInfoPage,
    mysteryInitialDateKey,
    transferInitialDateKey,
    rareCallDateKey,
    activeDailyDateKey,
    isDailyMatch,
    records,
    questions.length,
  ]);

  // Persist non-sensitive in-round snapshot so F5 mid-match resumes cleanly with safe fallback.
  useEffect(() => {
    if (!authHydrated) return;
    if (screen === 'PLAYING' && questions.length > 0) {
      saveActiveRoundState({
        mode: selectedMode,
        isDailyMatch,
        activeDailyDateKey,
        questions,
        currentIndex,
        records,
        runningScore,
        matchStreak,
      });
    } else if (screen !== 'PLAYING') {
      clearActiveRoundState();
    }
  }, [
    authHydrated,
    screen,
    selectedMode,
    isDailyMatch,
    activeDailyDateKey,
    questions,
    currentIndex,
    records,
    runningScore,
    matchStreak,
  ]);

  const clearBroadcastTimers = useCallback(() => {
    if (kickoffTimerRef.current) {
      clearTimeout(kickoffTimerRef.current);
      kickoffTimerRef.current = null;
    }
    if (fullTimeTimerRef.current) {
      clearTimeout(fullTimeTimerRef.current);
      fullTimeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearBroadcastTimers();
  }, [clearBroadcastTimers]);

  useEffect(() => {
    void hydratePlayersFromSupabase();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = getCurrentAppRoute();
      if (parsed.kind === 'public_player') {
        clearBroadcastTimers();
        soundFX.stopStadiumAmbience();
        setKickOffBanner(null);
        setShowLeavePrompt(false);
        setPublicPlayerLookup(parsed.lookup);
        setPublicPlayerSeed(null);
        setScreen('PUBLIC_PLAYER');
      } else if (parsed.kind === 'profile_settings') {
        clearBroadcastTimers();
        soundFX.stopStadiumAmbience();
        setKickOffBanner(null);
        setShowLeavePrompt(false);
        setProfileTab('settings');
        setScreen('PROFILE');
      } else if (parsed.kind === 'profile_career') {
        clearBroadcastTimers();
        soundFX.stopStadiumAmbience();
        setKickOffBanner(null);
        setShowLeavePrompt(false);
        setProfileTab('career');
        setScreen('PROFILE');
      } else {
        setScreen((prev) => (prev === 'PUBLIC_PLAYER' || prev === 'PROFILE' ? 'HOME' : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [clearBroadcastTimers]);

  useEffect(() => {
    soundFX.setSettings(audioMixer);
    saveAudioMixerSettings(audioMixer);
  }, [audioMixer]);

  // Live 1s ticker for CET midnight rollover + countdown
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const latestDateKey = getCurrentCetDateKey(now);
      setCetDateKey((prev) => {
        if (prev !== latestDateKey) {
          const activeUid = authUserIdRef.current;
          const nextSession = loadDailyQuizSession(latestDateKey, activeUid);
          setDailySession(nextSession);
          setDailyResult(
            nextSession?.status === 'completed'
              ? (nextSession.completedResult ?? loadTodayDailyResult(now, activeUid))
              : loadTodayDailyResult(now, activeUid),
          );
          return latestDateKey;
        }
        return prev;
      });
      setCountdownStr(formatCetCountdown(getMsUntilNextCetMidnight(now)));
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const prefetchAiMatch = useCallback((mode: GameMode) => {
    if (
      mode === 'rare_call' ||
      mode === 'club_trail' ||
      mode === 'career_trail' ||
      Date.now() < aiRateLimitedUntilRef.current ||
      prefetchedCacheRef.current.has(mode) ||
      prefetchInFlightRef.current.has(mode)
    ) {
      return;
    }
    prefetchInFlightRef.current.add(mode);
    const recentPrompts = loadRecentPrompts();

    fetch('/api/match/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, recentPrompts }),
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as MatchDeckResponse;
        if (typeof data.rateLimitedUntil === 'number' && data.rateLimitedUntil > Date.now()) {
          aiRateLimitedUntilRef.current = data.rateLimitedUntil;
        }
        const expectedLength = mode === 'true_false' ? 10 : 5;
        if (
          data.source === 'ai' &&
          Array.isArray(data.questions) &&
          data.questions.length === expectedLength
        ) {
          prefetchedCacheRef.current.set(mode, data.questions);
        }
      })
      .catch(() => {
        // Silent background fail
      })
      .finally(() => {
        prefetchInFlightRef.current.delete(mode);
      });
  }, []);

  const handleChangeAudioMixer = (next: AudioMixerSettings) => {
    setAudioMixer(next);
  };

  const triggerKickOffSequence = (
    modeToPlay: GameMode,
    isDaily: boolean,
    overrideLabel?: string,
  ) => {
    clearBroadcastTimers();
    soundFX.playKickoffWhistle();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? 250 : 820;

    setKickOffBanner({
      key: Date.now(),
      modeLabel: overrideLabel ?? MODE_LABELS[modeToPlay],
      isDaily,
    });

    kickoffTimerRef.current = setTimeout(() => {
      setKickOffBanner(null);
      kickoffTimerRef.current = null;
    }, durationMs);
  };

  const refreshScopedState = useCallback(
    (guestMode: boolean, preserveMode = false, explicitUserId?: string | null) => {
      const nextStats = loadPlayerStats();
      setStats(nextStats);
      setHistory(loadMatchHistory());
      setRecentModes(loadRecentPlayedModes());
      const activeDateKey = cetDateKeyRef.current;
      const nextDailySession = loadDailyQuizSession(activeDateKey, explicitUserId);
      setDailySession(nextDailySession);
      setDailyResult(
        nextDailySession?.status === 'completed'
          ? (nextDailySession.completedResult ?? loadTodayDailyResult(new Date(), explicitUserId))
          : loadTodayDailyResult(new Date(), explicitUserId),
      );
      const inActiveMatchFlow =
        screenRef.current === 'PLAYING' ||
        screenRef.current === 'FULL_TIME_TRANSITION' ||
        screenRef.current === 'FULL_TIME';
      if (preserveMode || inActiveMatchFlow) {
        if (guestMode) {
          setSelectedMode((prev) =>
            prev === 'club_trail' || prev === 'career_trail' ? 'rare_call' : prev,
          );
        }
        return;
      }
      const nextMode =
        guestMode &&
        (nextStats.lastPlayedMode === 'club_trail' || nextStats.lastPlayedMode === 'career_trail')
          ? 'rare_call'
          : nextStats.lastPlayedMode;
      setSelectedMode(nextMode);
    },
    [],
  );

  const syncScopedStateWithSession = useCallback(
    (nextSession: AuthSession, preserveMode = false) => {
      const guestMode = nextSession.mode !== 'user';
      const scopedUserId = nextSession.mode === 'user' ? (nextSession.user?.id ?? null) : null;
      refreshScopedState(guestMode, preserveMode, scopedUserId);
      if (nextSession.mode === 'user' && nextSession.user) {
        const userId = nextSession.user.id;
        const activeDateKey = cetDateKeyRef.current;
        const scopedStats = loadPlayerStats();
        if (nextSession.user.totalXp > scopedStats.totalPoints) {
          const merged: PlayerStats = {
            ...scopedStats,
            totalPoints: nextSession.user.totalXp,
          };
          savePlayerStats(merged);
          setStats(merged);
        } else if (scopedStats.totalPoints > nextSession.user.totalXp) {
          void syncProfileTotalXp(userId, scopedStats.totalPoints);
        }

        const localRecent = loadRecentPlayedModes();
        void fetchProfileRecentModes(userId).then((remoteRecent) => {
          if (remoteRecent.length === 0 && localRecent.length === 0) return;
          const mergedRecent = mergeRecentPlayedModes(localRecent, remoteRecent);
          saveRecentPlayedModes(mergedRecent);
          setRecentModes(mergedRecent);
          if (mergedRecent.length > remoteRecent.length) {
            void syncProfileRecentModes(userId, mergedRecent);
          }
        });

        // Strict remote Daily Quiz lock check so clearing localStorage cannot bypass today's attempt.
        void fetchDailyQuizSessionFromSupabase(userId, activeDateKey).then((remoteDaily) => {
          if (!remoteDaily) return;
          setDailySession((prev) => {
            if (prev?.status === 'completed' && remoteDaily.status !== 'completed') {
              return prev;
            }
            if (
              prev &&
              prev.dateKey === remoteDaily.dateKey &&
              prev.records.length > remoteDaily.records.length &&
              remoteDaily.status !== 'completed'
            ) {
              return prev;
            }
            return remoteDaily;
          });
          if (remoteDaily.status === 'completed' && remoteDaily.completedResult) {
            setDailyResult(remoteDaily.completedResult);
            if (screenRef.current === 'PLAYING' && isDailyMatchRef.current) {
              const completed = remoteDaily.completedResult;
              const completedRecords =
                completed.records && completed.records.length > 0
                  ? completed.records
                  : remoteDaily.records;
              setIsDailyMatch(true);
              setActiveDailyDateKey(completed.dateKey);
              setQuestions(
                completedRecords.length > 0
                  ? completedRecords.map((r) => r.question)
                  : remoteDaily.deck,
              );
              setRecords(completedRecords);
              setCurrentIndex(Math.max(0, remoteDaily.deck.length - 1));
              setCurrentGrade(null);
              setRunningScore(completed.score);
              setMatchStreak(0);
              setScreen('FULL_TIME');
            }
          } else if (
            screenRef.current === 'PLAYING' &&
            isDailyMatchRef.current &&
            remoteDaily.records.length > recordsRef.current.length
          ) {
            setQuestions(remoteDaily.deck);
            setRecords(remoteDaily.records);
            setCurrentIndex(remoteDaily.currentIndex);
            setCurrentGrade(null);
            setRunningScore(remoteDaily.runningScore);
          }
        });
      }
    },
    [refreshScopedState],
  );

  const recoveryLockRef = useRef(false);

  const enforceGuestScreenRestrictions = useCallback((session: AuthSession) => {
    if (session.mode === 'user') return;
    const current = screenRef.current;
    const isAuthGatedScreen =
      current === 'MYSTERY_PLAYER' || current === 'TRANSFER_CHAIN' || current === 'PROFILE';
    const isAuthGatedMatch =
      current === 'PLAYING' &&
      (selectedModeRef.current === 'club_trail' || selectedModeRef.current === 'career_trail');
    if (isAuthGatedScreen || isAuthGatedMatch) {
      if (isAuthGatedMatch) {
        clearActiveRoundState();
        setQuestions([]);
        setRecords([]);
        setCurrentGrade(null);
      }
      setScreen('HOME');
    }
  }, []);

  useEffect(() => {
    let active = true;

    void hydrateSupabaseSession().then((session) => {
      if (!active) return;
      setAuthSession(session);
      const shouldPreserveMode = hasRestoredScreenRef.current || screenRef.current !== 'HOME';
      syncScopedStateWithSession(session, shouldPreserveMode);
      enforceGuestScreenRestrictions(session);
      setAuthHydrated(true);
      if (
        session.mode === 'none' &&
        !recoveryLockRef.current &&
        getCurrentAppRoute().kind !== 'public_player'
      ) {
        setAuthModalOpen(true);
      }
    });

    const unsubscribe = subscribeToAuthChanges(({ event, session }) => {
      if (!active) return;
      setAuthSession(session);
      const isPassiveAuthEvent =
        event === 'INITIAL_SESSION' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED' ||
        event === 'SIGNED_IN';
      const shouldPreserveMode =
        isPassiveAuthEvent || hasRestoredScreenRef.current || screenRef.current !== 'HOME';
      syncScopedStateWithSession(session, shouldPreserveMode);
      enforceGuestScreenRestrictions(session);
      setAuthHydrated(true);

      if (event === 'PASSWORD_RECOVERY') {
        recoveryLockRef.current = true;
        setRecoveryUpdateMode(true);
        setAuthModalOpen(true);
        return;
      }

      if (session.mode === 'user' && !recoveryLockRef.current) {
        setAuthLockNotice(null);
        setAuthModalOpen(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncScopedStateWithSession, enforceGuestScreenRestrictions]);

  const openAuthModal = useCallback(
    (tab: 'signup' | 'login' = 'signup', notice: string | null = null) => {
      recoveryLockRef.current = false;
      setRecoveryUpdateMode(false);
      setAuthModalTab(tab);
      setAuthLockNotice(notice);
      setAuthModalOpen(true);
    },
    [],
  );

  const handleAuthenticated = useCallback(
    (nextSession: AuthSession) => {
      recoveryLockRef.current = false;
      setAuthSession(nextSession);
      setAuthLockNotice(null);
      setRecoveryUpdateMode(false);
      setAuthModalOpen(false);
      syncScopedStateWithSession(nextSession);
    },
    [syncScopedStateWithSession],
  );

  const handleStartMatch = (modeOverride?: GameMode, dateKeyOverride?: string) => {
    const modeToPlay = modeOverride ?? selectedMode;
    if (isGuest && (modeToPlay === 'club_trail' || modeToPlay === 'career_trail')) {
      openAuthModal(
        'signup',
        'Create a free account or log in to unlock Club Trail, Career Trail, Mystery Player, and Transfer Chain.',
      );
      return;
    }
    pushAppRouteUrl('/');
    setSelectedMode(modeToPlay);
    setIsDailyMatch(false);
    setStats((prev) => {
      if (prev.lastPlayedMode === modeToPlay) return prev;
      const updated = { ...prev, lastPlayedMode: modeToPlay };
      savePlayerStats(updated);
      return updated;
    });

    if (modeToPlay === 'club_trail' || modeToPlay === 'career_trail') {
      const targetDateKey = dateKeyOverride ?? cetDateKey;
      setActiveDailyDateKey(targetDateKey);

      const savedArchive = loadDailyArchiveEntry(modeToPlay, targetDateKey);
      if (savedArchive && Array.isArray(savedArchive.records) && savedArchive.records.length > 0) {
        clearBroadcastTimers();
        soundFX.stopStadiumAmbience();
        setKickOffBanner(null);
        setShowLeavePrompt(false);
        setQuestions(savedArchive.records.map((r) => r.question));
        setRecords(savedArchive.records);
        setCurrentIndex(savedArchive.records.length - 1);
        setCurrentGrade(null);
        setRunningScore(savedArchive.score);
        setMatchStreak(0);
        setIsNewBest(false);
        setScreen('FULL_TIME');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const dailyQuestions =
        modeToPlay === 'club_trail'
          ? buildDailyClubTrailMatch(targetDateKey)
          : buildDailyCareerTrailMatch(targetDateKey);

      setQuestions(dailyQuestions);
      setCurrentIndex(0);
      setRecords([]);
      setCurrentGrade(null);
      setRunningScore(0);
      setMatchStreak(0);
      setIsNewBest(false);
      setShowLeavePrompt(false);
      setScreen('PLAYING');
      triggerKickOffSequence(modeToPlay, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (modeToPlay === 'rare_call') {
      const targetDateKey = dateKeyOverride ?? cetDateKey;
      setActiveDailyDateKey(targetDateKey);
      setRareCallDateKey(targetDateKey);

      const savedSession = loadRareCallDailySession(targetDateKey, currentDailyUserId);
      const savedArchive =
        savedSession?.status === 'completed'
          ? (savedSession.completedEntry ?? loadRareCallArchiveEntry(targetDateKey, currentDailyUserId))
          : loadRareCallArchiveEntry(targetDateKey, currentDailyUserId);

      if (savedSession?.status === 'completed' || savedArchive) {
        const completedRecords =
          savedArchive?.records && savedArchive.records.length > 0
            ? savedArchive.records
            : (savedSession?.records ?? []);
        clearBroadcastTimers();
        soundFX.stopStadiumAmbience();
        setKickOffBanner(null);
        setShowLeavePrompt(false);
        setQuestions(
          completedRecords.length > 0
            ? completedRecords.map((r) => r.question)
            : (savedSession?.deck ?? []),
        );
        setRecords(completedRecords);
        setCurrentIndex(Math.max(0, completedRecords.length - 1));
        setCurrentGrade(null);
        setRunningScore(savedArchive?.score ?? savedSession?.runningScore ?? 0);
        setMatchStreak(0);
        setIsNewBest(false);
        setScreen('FULL_TIME');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (savedSession?.status === 'in_progress') {
        clearBroadcastTimers();
        soundFX.stopStadiumAmbience();
        setKickOffBanner(null);
        setShowLeavePrompt(false);
        setQuestions(savedSession.deck);
        setCurrentIndex(savedSession.currentIndex);
        setRecords(savedSession.records);
        setCurrentGrade(null);
        setRunningScore(savedSession.runningScore);
        setMatchStreak(savedSession.matchStreak);
        setIsNewBest(false);
        setScreen('PLAYING');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const dailyRareDeck = buildDailyRareCallMatch(targetDateKey);
      saveRareCallDailySession(
        {
          dateKey: targetDateKey,
          status: 'in_progress',
          deck: dailyRareDeck,
          currentIndex: 0,
          records: [],
          runningScore: 0,
          matchStreak: 0,
        },
        currentDailyUserId,
      );

      setQuestions(dailyRareDeck);
      setCurrentIndex(0);
      setRecords([]);
      setCurrentGrade(null);
      setRunningScore(0);
      setMatchStreak(0);
      setIsNewBest(false);
      setShowLeavePrompt(false);
      setScreen('PLAYING');
      triggerKickOffSequence('rare_call', true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const expectedLength = modeToPlay === 'true_false' ? 10 : 5;
    const cachedAiDeck = prefetchedCacheRef.current.get(modeToPlay);
    let nextQuestions: MatchQuestion[];

    if (cachedAiDeck && cachedAiDeck.length === expectedLength) {
      nextQuestions = cachedAiDeck;
      prefetchedCacheRef.current.delete(modeToPlay);
      markQuestionIdsSeen(
        modeToPlay,
        nextQuestions.map((q) => q.id),
      );
    } else {
      const recentPrompts = loadRecentPrompts();
      nextQuestions = buildCuratedMatch(modeToPlay, recentPrompts);
    }

    appendRecentPrompts(nextQuestions.map(getQuestionKey));
    prefetchAiMatch(modeToPlay);

    setQuestions(nextQuestions);
    setCurrentIndex(0);
    setRecords([]);
    setCurrentGrade(null);
    setRunningScore(0);
    setMatchStreak(0);
    setIsNewBest(false);
    setShowLeavePrompt(false);
    setScreen('PLAYING');
    triggerKickOffSequence(modeToPlay, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentDailyUserId =
    authSession.mode === 'user' ? (authSession.user?.id ?? null) : null;

  const handleViewDailyResult = () => {
    const latestSession = loadDailyQuizSession(cetDateKey, currentDailyUserId);
    const completed = latestSession?.completedResult ?? dailyResult;
    if (completed) {
      const completedRecords =
        completed.records && completed.records.length > 0
          ? completed.records
          : latestSession?.records ?? [];
      clearBroadcastTimers();
      soundFX.stopStadiumAmbience();
      setKickOffBanner(null);
      setShowLeavePrompt(false);
      setIsDailyMatch(true);
      setActiveDailyDateKey(completed.dateKey);
      setQuestions(
        completedRecords.length > 0
          ? completedRecords.map((r) => r.question)
          : (latestSession?.deck ?? []),
      );
      setRecords(completedRecords);
      setCurrentIndex(Math.max(0, completedRecords.length - 1));
      setCurrentGrade(null);
      setRunningScore(completed.score);
      setMatchStreak(0);
      setIsNewBest(false);
      setScreen('FULL_TIME');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigateCleanlyTo('HOME');
    setTimeout(() => {
      document.getElementById('daily-quiz-card')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleStartDailyQuiz = () => {
    const latestSession = loadDailyQuizSession(cetDateKey, currentDailyUserId);
    if (latestSession?.status === 'completed' || dailyResult) {
      if (latestSession?.completedResult) {
        setDailySession(latestSession);
        setDailyResult(latestSession.completedResult);
      }
      handleViewDailyResult();
      return;
    }

    pushAppRouteUrl('/');
    setIsDailyMatch(true);
    setActiveDailyDateKey(cetDateKey);
    setCurrentGrade(null);
    setIsNewBest(false);
    setShowLeavePrompt(false);

    if (latestSession?.status === 'in_progress') {
      // Strict resume-only: always restore the saved deck, step, answers, and score.
      setDailySession(latestSession);
      setQuestions(latestSession.deck);
      setCurrentIndex(latestSession.currentIndex);
      setRecords(latestSession.records);
      setRunningScore(latestSession.runningScore);
      setMatchStreak(latestSession.matchStreak);
      setScreen('PLAYING');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const todayDeck = buildDailyQuizDeck(cetDateKey);
    const lockedSession = saveDailyQuizSession(
      {
        dateKey: cetDateKey,
        status: 'in_progress',
        deck: todayDeck,
        currentIndex: 0,
        records: [],
        runningScore: 0,
        matchStreak: 0,
      },
      currentDailyUserId,
    );
    void syncDailyQuizSessionToSupabase(lockedSession);
    setDailySession(lockedSession);
    setQuestions(lockedSession.deck);
    setCurrentIndex(0);
    setRecords([]);
    setRunningScore(0);
    setMatchStreak(0);
    setScreen('PLAYING');
    triggerKickOffSequence(selectedMode, true, 'Daily Quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchMysteryPlayer = (dateKey?: string) => {
    if (isGuest) {
      openAuthModal(
        'signup',
        'Create a free account or log in to unlock Mystery Player and all daily challenges.',
      );
      return;
    }
    soundFX.playTap();
    clearBroadcastTimers();
    pushAppRouteUrl('/');
    setMysteryInitialDateKey(dateKey);
    setScreen('MYSTERY_PLAYER');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchTransferChain = (dateKey?: string) => {
    if (isGuest) {
      openAuthModal(
        'signup',
        'Create a free account or log in to unlock Transfer Chain and all daily challenges.',
      );
      return;
    }
    soundFX.playTap();
    clearBroadcastTimers();
    pushAppRouteUrl('/');
    setTransferInitialDateKey(dateKey);
    setScreen('TRANSFER_CHAIN');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArchive = (dailyMode: DailyModeId) => {
    if (isGuest && dailyMode !== 'rare_call') {
      openAuthModal(
        'signup',
        'Create a free account or log in to unlock daily mode archives and progress tracking.',
      );
      return;
    }
    soundFX.playTap();
    setArchiveModalMode(dailyMode);
  };

  const handleSubmitRound = useCallback(
    (submission: Record<string, unknown>, answerLabel: string) => {
      const activeQuestion = questions[currentIndex];
      if (!activeQuestion || currentGrade) return;

      const isStandaloneRareCall =
        !isDailyMatch && activeQuestion.type === 'rare_call' && selectedMode === 'rare_call';
      const grade = gradeRoundInstant(activeQuestion, {
        ...submission,
        maxPointsOverride:
          activeQuestion.type === 'true_false' && selectedMode === 'true_false'
            ? 100
            : isStandaloneRareCall
              ? RARE_CALL_POINTS_PER_ROUND
              : 200,
      });
      const rawNextScore = runningScore + grade.pointsEarned;
      const nextScore = isStandaloneRareCall
        ? Math.min(RARE_CALL_MAX_SCORE, Math.max(0, rawNextScore))
        : rawNextScore;
      const nextStreak = grade.isCorrect || grade.isPartial ? matchStreak + 1 : 0;
      const nextRecord: RoundRecord = {
        roundIndex: currentIndex,
        question: activeQuestion,
        userAnswerLabel: answerLabel,
        grade,
      };
      const nextRecords = [...records, nextRecord];

      setCurrentGrade(grade);
      setRunningScore(nextScore);
      setMatchStreak(nextStreak);
      setRecords(nextRecords);

      if (activeQuestion.type !== 'rare_call') {
        if (grade.isCorrect || grade.isPartial) {
          soundFX.playCorrect();
        } else {
          soundFX.playWrong();
        }
      }

      if (isDailyMatch) {
        const isLastRound = nextRecords.length >= questions.length;
        const completedResult: DailyQuizResult | undefined = isLastRound
          ? {
              dateKey: activeDailyDateKey,
              score: nextScore,
              maxScore: nextRecords.reduce((acc, r) => acc + r.grade.maxPoints, 0) || 1000,
              correctCount: nextRecords.filter((r) => r.grade.isCorrect).length,
              totalRounds: nextRecords.length,
              roundStates: nextRecords.map((r) =>
                r.grade.isCorrect ? 'correct' : r.grade.isPartial ? 'partial' : 'miss',
              ),
              rank: computeRankTitle(
                nextScore,
                nextRecords.reduce((acc, r) => acc + r.grade.maxPoints, 0) || 1000,
              ),
              completedAt: new Date().toISOString(),
              records: nextRecords,
            }
          : undefined;
        const saved = saveDailyQuizSession(
          {
            dateKey: activeDailyDateKey,
            status: isLastRound ? 'completed' : 'in_progress',
            deck: questions,
            currentIndex: Math.min(currentIndex + 1, Math.max(0, questions.length - 1)),
            records: nextRecords,
            runningScore: nextScore,
            matchStreak: nextStreak,
            ...(completedResult ? { completedResult } : {}),
          },
          currentDailyUserId,
        );
        setDailySession(saved);
        if (completedResult) {
          setDailyResult(completedResult);
        }
        void syncDailyQuizSessionToSupabase(saved);
      } else if (
        selectedMode === 'rare_call' &&
        questions.length > 0 &&
        questions.every((q): q is RareCallQuestion => q.type === 'rare_call')
      ) {
        const isLastRound = nextRecords.length >= questions.length;
        const totalMax = RARE_CALL_MAX_SCORE;
        const roundCorrect = nextRecords.filter((r) => r.grade.isCorrect).length;
        const completedEntry = isLastRound
          ? {
              modeId: 'rare_call' as const,
              dateKey: activeDailyDateKey,
              completedAt: new Date().toISOString(),
              status: (roundCorrect > 0 ? 'won' : 'lost') as 'won' | 'lost',
              score: Math.min(RARE_CALL_MAX_SCORE, Math.max(0, nextScore)),
              maxScore: totalMax,
              rank: computeRankTitle(Math.min(RARE_CALL_MAX_SCORE, Math.max(0, nextScore)), totalMax),
              compactSummary: `${roundCorrect}/${nextRecords.length} hit · ${Math.min(RARE_CALL_MAX_SCORE, Math.max(0, nextScore)).toLocaleString('en-US')} pts`,
              records: nextRecords,
            }
          : undefined;
        saveRareCallDailySession(
          {
            dateKey: activeDailyDateKey,
            status: isLastRound ? 'completed' : 'in_progress',
            deck: questions,
            currentIndex: Math.min(currentIndex + 1, Math.max(0, questions.length - 1)),
            records: nextRecords,
            runningScore: nextScore,
            matchStreak: nextStreak,
            ...(completedEntry ? { completedEntry } : {}),
          },
          currentDailyUserId,
        );
        if (completedEntry && authSession.mode === 'user') {
          saveDailyArchiveCompletion(completedEntry);
        }
      }
    },
    [
      questions,
      currentIndex,
      currentGrade,
      selectedMode,
      runningScore,
      matchStreak,
      records,
      isDailyMatch,
      activeDailyDateKey,
      currentDailyUserId,
    ],
  );

  const finalizeMatch = (finalRecords: RoundRecord[], finalScore: number) => {
    const roundCorrect = finalRecords.filter((r) => r.grade.isCorrect).length;
    const isWinningMatch =
      finalRecords.length > 0 && roundCorrect >= Math.ceil(finalRecords.length * 0.6);
    const playedModeForMax = resolveMatchModeFromRecords(finalRecords, selectedMode, isDailyMatch);
    const isStandaloneRareCallFinal = !isDailyMatch && playedModeForMax === 'rare_call';
    const totalMax = isStandaloneRareCallFinal
      ? RARE_CALL_MAX_SCORE
      : finalRecords.reduce((acc, r) => acc + r.grade.maxPoints, 0) || 1000;
    const clampedFinalScore = isStandaloneRareCallFinal
      ? Math.min(
          RARE_CALL_MAX_SCORE,
          Math.max(
            0,
            finalRecords.reduce(
              (acc, r) => acc + Math.min(100, Math.max(0, Math.round(r.grade.pointsEarned))),
              0,
            ),
          ),
        )
      : finalScore;
    const rank = computeRankTitle(clampedFinalScore, totalMax);
    const matchAccuracy =
      finalRecords.length > 0 ? Math.round((roundCorrect / finalRecords.length) * 100) : 0;

    // Best consecutive round streak achieved within this match
    let currentRun = 0;
    let bestMatchRoundStreak = 0;
    for (const rec of finalRecords) {
      if (rec.grade.isCorrect || rec.grade.isPartial) {
        currentRun += 1;
        bestMatchRoundStreak = Math.max(bestMatchRoundStreak, currentRun);
      } else {
        currentRun = 0;
      }
    }

    const playedMode = resolveMatchModeFromRecords(finalRecords, selectedMode, isDailyMatch);
    if (!isDailyMatch && playedMode !== selectedMode) {
      setSelectedMode(playedMode);
    }

    if (isDailyMatch) {
      const roundStates = finalRecords.map((r) =>
        r.grade.isCorrect ? 'correct' : r.grade.isPartial ? 'partial' : 'miss',
      );
      const savedDaily = saveTodayDailyResult(
        {
          score: finalScore,
          maxScore: totalMax,
          correctCount: roundCorrect,
          totalRounds: finalRecords.length,
          roundStates,
          rank,
          records: finalRecords,
        },
        currentDailyUserId,
      );
      setDailyResult(savedDaily);
      setDailySession(loadDailyQuizSession(savedDaily.dateKey, currentDailyUserId));
    } else if (playedMode === 'rare_call') {
      const completedEntry = {
        modeId: 'rare_call' as const,
        dateKey: activeDailyDateKey,
        completedAt: new Date().toISOString(),
        status: (roundCorrect > 0 ? 'won' : 'lost') as 'won' | 'lost',
        score: clampedFinalScore,
        maxScore: RARE_CALL_MAX_SCORE,
        rank,
        compactSummary: `${roundCorrect}/${finalRecords.length} hit · ${clampedFinalScore.toLocaleString('en-US')} pts`,
        records: finalRecords,
      };
      const rareDeck = finalRecords
        .map((r) => r.question)
        .filter((q): q is RareCallQuestion => q.type === 'rare_call');
      if (rareDeck.length > 0) {
        saveRareCallDailySession(
          {
            dateKey: activeDailyDateKey,
            status: 'completed',
            deck: rareDeck,
            currentIndex: Math.max(0, rareDeck.length - 1),
            records: finalRecords,
            runningScore: clampedFinalScore,
            matchStreak: 0,
            completedEntry,
          },
          currentDailyUserId,
        );
      }
      if (authSession.mode === 'user') {
        saveDailyArchiveCompletion(completedEntry);
      }
    } else if (playedMode === 'club_trail' || playedMode === 'career_trail') {
      saveDailyArchiveCompletion({
        modeId: playedMode,
        dateKey: activeDailyDateKey,
        completedAt: new Date().toISOString(),
        status: roundCorrect > 0 ? 'won' : 'lost',
        score: clampedFinalScore,
        maxScore: totalMax,
        rank,
        compactSummary: `${roundCorrect}/${finalRecords.length} solved · ${clampedFinalScore} pts`,
        records: finalRecords,
      });
    }

    if (isDailyMatch || playedMode === 'rare_call') {
      const seedIdentity = buildSeedRunIdentity({
        mode: playedMode,
        isDailyMatch,
        dateKey: activeDailyDateKey || cetDateKey,
        records: finalRecords,
      });
      if (isSeedRunModeAllowed(seedIdentity.mode)) {
        void upsertSeedRun({
          mode: seedIdentity.mode,
          seedKey: seedIdentity.seedKey,
          score: clampedFinalScore,
          maxScore: totalMax,
          correctCount: roundCorrect,
          totalRounds: finalRecords.length,
        });
      }
    }

    const prevModeBest = stats.modeBests[playedMode] ?? {
      bestScore: 0,
      bestAccuracy: 0,
      bestStreak: 0,
      matchesPlayed: 0,
    };

    const updatedStats: PlayerStats = {
      matchesPlayed: stats.matchesPlayed + 1,
      currentStreak: isWinningMatch ? stats.currentStreak + 1 : 0,
      bestStreak: isWinningMatch
        ? Math.max(stats.bestStreak, stats.currentStreak + 1)
        : stats.bestStreak,
      bestScore: Math.max(stats.bestScore, clampedFinalScore),
      totalPoints: stats.totalPoints + clampedFinalScore,
      totalRounds: stats.totalRounds + finalRecords.length,
      correctRounds: stats.correctRounds + roundCorrect,
      lastPlayedMode: isDailyMatch ? stats.lastPlayedMode : playedMode,
      modeBests: isDailyMatch
        ? stats.modeBests
        : {
            ...stats.modeBests,
            [playedMode]: {
              bestScore: Math.max(prevModeBest.bestScore, clampedFinalScore),
              bestAccuracy: Math.max(prevModeBest.bestAccuracy, matchAccuracy),
              bestStreak: Math.max(prevModeBest.bestStreak, bestMatchRoundStreak),
              matchesPlayed: prevModeBest.matchesPlayed + 1,
            },
          },
    };

    clearBroadcastTimers();
    setKickOffBanner(null);
    setIsNewBest(clampedFinalScore > stats.bestScore && clampedFinalScore > 0);
    setStats(updatedStats);
    savePlayerStats(updatedStats);
    if (authSession.mode === 'user' && authSession.user) {
      void syncProfileTotalXp(authSession.user.id, updatedStats.totalPoints);
      setAuthSession((prev) =>
        prev.mode === 'user' && prev.user
          ? {
              ...prev,
              user: {
                ...prev.user,
                totalXp: Math.max(prev.user.totalXp, updatedStats.totalPoints),
              },
            }
          : prev,
      );
    }

    const historyEntry: MatchHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completedAt: new Date().toISOString(),
      playerUsername: authSession.user?.username,
      mode: playedMode,
      isDailyMatch,
      cetDateKey:
        !isDailyMatch &&
        (playedMode === 'club_trail' ||
          playedMode === 'career_trail' ||
          playedMode === 'rare_call')
          ? activeDailyDateKey
          : cetDateKey,
      totalScore: clampedFinalScore,
      maxPossibleScore: totalMax,
      rank,
      records: finalRecords,
    };
    setHistory(saveMatchToHistory(historyEntry));
    const nextRecent = loadRecentPlayedModes();
    setRecentModes(nextRecent);
    if (authSession.mode === 'user' && authSession.user) {
      void syncProfileRecentModes(authSession.user.id, nextRecent);
    }

    soundFX.playFullTimeWhistle();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const transitionMs = prefersReduced ? 150 : 1200;

    setScreen('FULL_TIME_TRANSITION');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    fullTimeTimerRef.current = setTimeout(() => {
      fullTimeTimerRef.current = null;
      setScreen('FULL_TIME');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, transitionMs);
  };

  const handleNextRound = () => {
    if (!currentGrade) return;
    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1;
      soundFX.playTap();
      setCurrentIndex(nextIdx);
      setCurrentGrade(null);
      if (isDailyMatch) {
        const saved = saveDailyQuizSession(
          {
            dateKey: activeDailyDateKey,
            status: 'in_progress',
            deck: questions,
            currentIndex: nextIdx,
            records,
            runningScore,
            matchStreak,
          },
          currentDailyUserId,
        );
        setDailySession(saved);
        void syncDailyQuizSessionToSupabase(saved);
      } else if (
        selectedMode === 'rare_call' &&
        questions.length > 0 &&
        questions.every((q): q is RareCallQuestion => q.type === 'rare_call')
      ) {
        saveRareCallDailySession(
          {
            dateKey: activeDailyDateKey,
            status: 'in_progress',
            deck: questions,
            currentIndex: nextIdx,
            records,
            runningScore,
            matchStreak,
          },
          currentDailyUserId,
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finalizeMatch(records, runningScore);
    }
  };

  const navigateCleanlyTo = (target: NavDestination, nextProfileTab?: ProfileSubTab) => {
    if (target === 'FEEDBACK' && screen !== 'FEEDBACK') {
      const labelByScreen: Record<AppScreen, string> = {
        HOME: 'Matchday Hub',
        MODES: 'Modes Directory',
        MYSTERY_PLAYER: 'Mystery Player',
        TRANSFER_CHAIN: 'Transfer Chain',
        HIGHER_LOWER: 'Higher or Lower',
        PROFILE: 'Player Profile',
        PUBLIC_PLAYER: 'Public Player Profile',
        FEEDBACK: 'Feedback',
        SITE_INFO:
          siteInfoPage === 'privacy'
            ? 'Privacy Policy'
            : siteInfoPage === 'contact'
              ? 'Contact'
              : 'About GoalLine',
        PLAYING: 'Live Match',
        FULL_TIME_TRANSITION: 'Full Time',
        FULL_TIME: 'Full Time Summary',
      };
      setFeedbackContext(labelByScreen[screen] ?? 'Matchday Hub');
    }
    if (target === 'PROFILE' && nextProfileTab) {
      setProfileTab(nextProfileTab);
    }
    if (target === 'MODES') {
      setActivePackId(null);
    }
    if (target === 'PROFILE') {
      const resolvedTab = nextProfileTab ?? profileTab;
      pushAppRouteUrl(resolvedTab === 'settings' ? '/profile/settings' : '/profile');
    } else {
      pushAppRouteUrl('/');
    }
    clearBroadcastTimers();
    soundFX.stopStadiumAmbience();
    clearActiveRoundState();
    setKickOffBanner(null);
    setShowLeavePrompt(false);
    setQuestions([]);
    setRecords([]);
    setCurrentGrade(null);
    setScreen(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPublicPlayer = useCallback(
    (lookup: PublicPlayerLookup, seed?: PublicPlayerProfile | null) => {
      soundFX.playTap();
      clearBroadcastTimers();
      soundFX.stopStadiumAmbience();
      setKickOffBanner(null);
      setShowLeavePrompt(false);
      setQuestions([]);
      setRecords([]);
      setCurrentGrade(null);
      if (
        screen !== 'PUBLIC_PLAYER' &&
        screen !== 'PLAYING' &&
        screen !== 'FULL_TIME_TRANSITION'
      ) {
        returnScreenRef.current = screen;
      }
      setPublicPlayerLookup(lookup);
      setPublicPlayerSeed(seed ?? null);
      setScreen('PUBLIC_PLAYER');
      if (lookup.username?.trim()) {
        pushAppRouteUrl(`/player/${encodeURIComponent(lookup.username.trim())}`);
      } else if (lookup.id?.trim()) {
        pushAppRouteUrl(`/u/${encodeURIComponent(lookup.id.trim())}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearBroadcastTimers, screen],
  );

  const handleOpenInfoPage = (page: SiteInfoPage) => {
    soundFX.playTap();
    clearBroadcastTimers();
    soundFX.stopStadiumAmbience();
    pushAppRouteUrl('/');
    setKickOffBanner(null);
    setShowLeavePrompt(false);
    setQuestions([]);
    setRecords([]);
    setCurrentGrade(null);
    setSiteInfoPage(page);
    setScreen('SITE_INFO');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHub = () => {
    navigateCleanlyTo('HOME');
  };

  const handleLogOut = async () => {
    const nextSession = await logOutSession();
    setAuthSession(nextSession);
    setArchiveModalMode(null);
    clearAllActiveRoundStates();
    clearPersistedActiveScreen();
    refreshScopedState(true, false, null);
    navigateCleanlyTo('HOME');
    openAuthModal('login', null);
  };

  const handleNavigateTab = (target: NavDestination, nextProfileTab?: ProfileSubTab) => {
    if (screen === 'PLAYING') {
      if (target === 'PROFILE' && nextProfileTab) {
        setProfileTab(nextProfileTab);
      }
      setPendingLeaveTarget(target);
      setShowLeavePrompt(true);
      return;
    }
    soundFX.playTap();
    navigateCleanlyTo(target, nextProfileTab);
  };

  const handleRequestReturnToHub = () => {
    handleNavigateTab('HOME');
  };

  const handleHistoryUpdated = useCallback(
    (nextHistory: MatchHistoryEntry[]) => {
      setHistory(nextHistory);
      const nextRecent = loadRecentPlayedModes();
      setRecentModes(nextRecent);
      if (authSession.mode === 'user' && authSession.user) {
        void syncProfileRecentModes(authSession.user.id, nextRecent);
      }
    },
    [authSession],
  );

  const handleLaunchHigherLower = (variant: HigherLowerVariant = 'stats') => {
    soundFX.playTap();
    clearBroadcastTimers();
    pushAppRouteUrl('/');
    setHigherLowerVariant(variant);
    setScreen('HIGHER_LOWER');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSearchSelect = (item: SiteSearchItem) => {
    const { action } = item;
    switch (action.type) {
      case 'navigate_tab':
        handleNavigateTab(action.tab, action.profileTab);
        return;
      case 'open_info':
        handleOpenInfoPage(action.page);
        return;
      case 'start_daily_quiz':
        if (dailyResult) {
          handleViewDailyResult();
        } else {
          handleStartDailyQuiz();
        }
        return;
      case 'start_mode':
        handleStartMatch(action.mode);
        return;
      case 'launch_mystery_player':
        handleLaunchMysteryPlayer();
        return;
      case 'launch_transfer_chain':
        handleLaunchTransferChain();
        return;
      case 'launch_higher_lower':
        handleLaunchHigherLower(action.variant);
        return;
      case 'view_player_profile':
        handleOpenPublicPlayer(
          { username: action.player.username, id: action.player.id },
          action.player,
        );
        return;
    }
  };

  const resolvedFullTimeMode = resolveMatchModeFromRecords(records, selectedMode, isDailyMatch);
  const isStandaloneRareCallSummary = !isDailyMatch && resolvedFullTimeMode === 'rare_call';
  const maxPossibleScore = isStandaloneRareCallSummary
    ? RARE_CALL_MAX_SCORE
    : records.reduce((acc, r) => acc + r.grade.maxPoints, 0) || 1000;
  const fullTimeScore = isStandaloneRareCallSummary
    ? Math.min(RARE_CALL_MAX_SCORE, Math.max(0, runningScore))
    : runningScore;
  const fullTimeRank = computeRankTitle(fullTimeScore, maxPossibleScore);
  const activeTab: NavDestination | null =
    screen === 'MYSTERY_PLAYER' ||
    screen === 'TRANSFER_CHAIN' ||
    screen === 'HIGHER_LOWER'
      ? 'MODES'
      : screen === 'HOME' ||
          screen === 'MODES' ||
          screen === 'PROFILE' ||
          screen === 'FEEDBACK'
        ? screen
        : null;

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-clip bg-[#0B0F17] text-[#F1F5F9]">
      <StadiumBackdropFrame
        isPlaying={screen === 'PLAYING'}
        dailyAvailable={!dailyResult}
        cetDateKey={cetDateKey}
        hideSideRails={screen === 'PLAYING' && questions[currentIndex]?.type === 'rare_call'}
      />
      <div className="relative z-10 flex min-h-screen min-w-0 flex-col">
        <div className="flex-1 min-w-0">
          <TopBar
            activeTab={activeTab}
            isPlaying={screen === 'PLAYING'}
            audioMixer={audioMixer}
            dailyCompleted={Boolean(dailyResult)}
            authSession={authSession}
            onOpenAuthModal={(tab) => openAuthModal(tab ?? 'login', null)}
            onOpenProfile={() => handleNavigateTab('PROFILE', 'career')}
            onChangeAudioMixer={handleChangeAudioMixer}
            onLeaveMatch={handleRequestReturnToHub}
            onSelectSearchItem={handleQuickSearchSelect}
            onNavigateTab={handleNavigateTab}
            onLogoClick={handleRequestReturnToHub}
          />
      <ErrorBoundary key={screen} onResetView={handleBackToHub}>
      {screen === 'HOME' && (
        <MatchdayHub
          selectedMode={selectedMode}
          isGuest={isGuest}
          onSelectMode={(mode) => {
            soundFX.playTap();
            setSelectedMode(mode);
          }}
          onStartMatch={(mode) => handleStartMatch(mode)}
          onStartDailyQuiz={handleStartDailyQuiz}
          onViewDailyResult={handleViewDailyResult}
          onLaunchMysteryPlayer={() => handleLaunchMysteryPlayer()}
          onLaunchTransferChain={() => handleLaunchTransferChain()}
          onLaunchHigherLower={() => handleLaunchHigherLower()}
          onOpenModesDirectory={() => handleNavigateTab('MODES')}
          onOpenCareer={() => handleNavigateTab('PROFILE', 'career')}
          onOpenHistory={() => handleNavigateTab('PROFILE', 'history')}
          onRequireAuth={(reason) => openAuthModal('signup', reason ?? null)}
          dailyResult={dailyResult}
          dailyInProgress={!dailyResult && dailySession?.status === 'in_progress'}
          dailyProgressLabel={
            dailySession?.status === 'in_progress'
              ? `Round ${Math.min(dailySession.currentIndex + 1, dailySession.deck.length)}/${dailySession.deck.length}`
              : undefined
          }
          dailyCompletedCount={
            dailySession?.status === 'in_progress' ? dailySession.records.length : 0
          }
          cetDateKey={cetDateKey}
          countdownStr={countdownStr}
          stats={stats}
          history={history}
          recentModes={recentModes}
          isLoading={false}
          errorMessage={null}
        />
      )}

      {screen === 'MODES' && (
        <Suspense fallback={<ScreenFallback />}>
          <ModesDirectory
            selectedMode={selectedMode}
            activePackId={activePackId}
            onChangeActivePack={(packId) => {
              soundFX.playTap();
              setActivePackId(packId);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            isGuest={isGuest}
            stats={stats}
            cetDateKey={cetDateKey}
            countdownStr={countdownStr}
            onSelectOnly={(mode) => {
              soundFX.playTap();
              setSelectedMode(mode);
            }}
            onSelectAndLaunch={(mode) => handleStartMatch(mode)}
            onLaunchMysteryPlayer={handleLaunchMysteryPlayer}
            onLaunchTransferChain={handleLaunchTransferChain}
            onOpenArchive={handleOpenArchive}
            onLaunchHigherLower={handleLaunchHigherLower}
            onRequireAuth={(reason) => openAuthModal('signup', reason ?? null)}
            onBackHome={() => handleNavigateTab('HOME')}
          />
        </Suspense>
      )}

      {screen === 'MYSTERY_PLAYER' && (
        <Suspense fallback={<ScreenFallback />}>
          <MysteryPlayerView
            key={authSession.mode === 'user' ? (authSession.user?.id ?? 'user') : 'boot'}
            cetDateKey={cetDateKey}
            initialDateKey={mysteryInitialDateKey}
            countdownStr={countdownStr}
            onHistoryUpdated={handleHistoryUpdated}
            onActiveDateChange={setMysteryInitialDateKey}
            onBackToModes={() => handleNavigateTab('MODES')}
          />
        </Suspense>
      )}

      {screen === 'TRANSFER_CHAIN' && (
        <Suspense fallback={<ScreenFallback />}>
          <TransferChainView
            key={authSession.mode === 'user' ? (authSession.user?.id ?? 'user') : 'boot'}
            cetDateKey={cetDateKey}
            initialDateKey={transferInitialDateKey}
            countdownStr={countdownStr}
            onHistoryUpdated={handleHistoryUpdated}
            onActiveDateChange={setTransferInitialDateKey}
            onBackToModes={() => handleNavigateTab('MODES')}
            onBackToHub={() => handleNavigateTab('HOME')}
          />
        </Suspense>
      )}

      {screen === 'HIGHER_LOWER' && (
        <Suspense fallback={<ScreenFallback />}>
          <HigherLowerView
            cetDateKey={cetDateKey}
            variant={higherLowerVariant}
            onHistoryUpdated={handleHistoryUpdated}
            onBackToModes={() => handleNavigateTab('MODES')}
            onBackToHub={() => handleNavigateTab('HOME')}
          />
        </Suspense>
      )}

      {screen === 'PROFILE' && (
        <Suspense fallback={<ScreenFallback />}>
          <ProfileView
            authSession={authSession}
            initialTab={profileTab}
            selectedMode={selectedMode}
            stats={stats}
            history={history}
            recentModes={recentModes}
            cetDateKey={cetDateKey}
            countdownStr={countdownStr}
            onSessionUpdated={(nextSession) => setAuthSession(nextSession)}
            onOpenAuthModal={(tab) => openAuthModal(tab ?? 'signup', null)}
            onLogOut={handleLogOut}
            onSelectAndLaunch={(mode) => handleStartMatch(mode)}
            onLaunchDailyQuiz={() => {
              if (dailyResult) {
                handleViewDailyResult();
              } else {
                handleStartDailyQuiz();
              }
            }}
            onLaunchMysteryPlayer={() => handleLaunchMysteryPlayer()}
            onLaunchTransferChain={() => handleLaunchTransferChain()}
            onOpenArchive={handleOpenArchive}
            onLaunchHigherLower={handleLaunchHigherLower}
            onOpenModes={() => handleNavigateTab('MODES')}
            onBackHome={() => handleNavigateTab('HOME')}
          />
        </Suspense>
      )}

      {screen === 'PUBLIC_PLAYER' && (
        <Suspense fallback={<ScreenFallback />}>
          <PublicPlayerProfileView
            lookup={publicPlayerLookup}
            initialPlayer={publicPlayerSeed}
            currentUserId={authSession.mode === 'user' ? authSession.user?.id : null}
            ownRecentModes={recentModes}
            onEditProfile={() => {
              soundFX.playTap();
              navigateCleanlyTo('PROFILE', 'settings');
            }}
            onBack={() => {
              soundFX.playTap();
              const returnTarget = returnScreenRef.current;
              if (
                returnTarget === 'MODES' ||
                returnTarget === 'PROFILE' ||
                returnTarget === 'FEEDBACK'
              ) {
                navigateCleanlyTo(returnTarget);
              } else {
                navigateCleanlyTo('HOME');
              }
            }}
          />
        </Suspense>
      )}

      {screen === 'FEEDBACK' && (
        <Suspense fallback={<ScreenFallback />}>
          <FeedbackView
            selectedMode={selectedMode}
            previousContext={feedbackContext}
            onBackHome={() => handleNavigateTab('HOME')}
          />
        </Suspense>
      )}

      {screen === 'SITE_INFO' && (
        <Suspense fallback={<ScreenFallback />}>
          <SiteInfoView
            page={siteInfoPage}
            onChangePage={(nextPage) => {
              soundFX.playTap();
              setSiteInfoPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenFeedback={() => handleNavigateTab('FEEDBACK')}
            onBackHome={() => handleNavigateTab('HOME')}
          />
        </Suspense>
      )}

      {screen === 'PLAYING' && (
        <Suspense fallback={<ScreenFallback />}>
          <MatchArena
            mode={selectedMode}
            questions={questions}
            currentIndex={currentIndex}
            records={records}
            currentGrade={currentGrade}
            runningScore={runningScore}
            matchStreak={matchStreak}
            isDailyMatch={isDailyMatch}
            cetDateKey={cetDateKey}
            notice={
              isDailyMatch
                ? `Daily Quiz · ${cetDateKey} CET`
                : selectedMode === 'club_trail' ||
                    selectedMode === 'career_trail' ||
                    selectedMode === 'rare_call'
                  ? `${activeDailyDateKey === cetDateKey ? 'Daily' : 'Archive'} · ${activeDailyDateKey} CET`
                  : undefined
            }
            onOpenArchive={
              selectedMode === 'rare_call' && !isDailyMatch
                ? () => handleOpenArchive('rare_call')
                : undefined
            }
            onSubmitRound={handleSubmitRound}
            onNextRound={handleNextRound}
          />
        </Suspense>
      )}

      {kickOffBanner && screen === 'PLAYING' && (
        <KickOffBanner
          key={kickOffBanner.key}
          modeLabel={kickOffBanner.modeLabel}
          isDailyMatch={kickOffBanner.isDaily}
        />
      )}

      {screen === 'FULL_TIME_TRANSITION' && (
        <FullTimeTransitionCard
          modeLabel={isDailyMatch ? 'Daily Quiz' : MODE_LABELS[resolvedFullTimeMode]}
          isDailyMatch={isDailyMatch}
          totalScore={fullTimeScore}
          maxPossibleScore={maxPossibleScore}
        />
      )}

      {screen === 'FULL_TIME' && (
        <Suspense fallback={<ScreenFallback />}>
          <FullTimeSummary
            key={`${resolvedFullTimeMode}-${isDailyMatch ? 'daily' : activeDailyDateKey}`}
            mode={resolvedFullTimeMode}
            records={records}
            totalScore={fullTimeScore}
            maxPossibleScore={maxPossibleScore}
            rank={fullTimeRank}
            isNewBest={isNewBest}
            isDailyMatch={isDailyMatch}
            shouldUpsertSeedRun={isDailyMatch || resolvedFullTimeMode === 'rare_call'}
            cetDateKey={cetDateKey}
            activeDateKey={activeDailyDateKey || cetDateKey}
            countdownStr={countdownStr}
            stats={stats}
            onPlayAgain={(replayMode) => {
              const targetMode = replayMode ?? resolvedFullTimeMode;
              if (!isDailyMatch && targetMode === 'rare_call') {
                handleOpenArchive('rare_call');
                return;
              }
              handleStartMatch(targetMode);
            }}
            onOpenArchive={
              !isDailyMatch &&
              (resolvedFullTimeMode === 'club_trail' ||
                resolvedFullTimeMode === 'career_trail' ||
                resolvedFullTimeMode === 'rare_call')
                ? () => handleOpenArchive(resolvedFullTimeMode)
                : undefined
            }
            onSelectTodayChallenge={
              !isDailyMatch &&
              (resolvedFullTimeMode === 'club_trail' ||
                resolvedFullTimeMode === 'career_trail' ||
                resolvedFullTimeMode === 'rare_call')
                ? () => handleStartMatch(resolvedFullTimeMode, cetDateKey)
                : undefined
            }
            onBackToHub={handleBackToHub}
          />
        </Suspense>
      )}
      </ErrorBoundary>

      {showLeavePrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-match-title"
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-black/75 px-3 py-4 sm:px-5 backdrop-blur-xs"
        >
          <div className="my-auto w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#131A26] p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5">
              <h2
                id="leave-match-title"
                className="font-display text-xl font-bold text-[#F8FAFC]"
              >
                Leave live match?
              </h2>
              <p className="text-sm leading-relaxed text-[#94A3B8]">
                {isDailyMatch
                  ? 'Your Daily Quiz progress is saved automatically. Return anytime today to resume from your current question.'
                  : selectedMode === 'rare_call'
                    ? 'Your Rare Call progress is saved automatically for this date. Return anytime to resume from your current prompt.'
                    : 'Leaving now ends this live match and clears your current score.'}
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLeavePrompt(false)}
                className="rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#192232] px-4 py-2.5 text-sm font-medium text-[#F8FAFC] hover:border-[rgba(148,163,184,0.4)] transition-colors cursor-pointer min-h-[44px]"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => navigateCleanlyTo(pendingLeaveTarget)}
                className="rounded-lg bg-[#A3E635] px-4 py-2.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[44px]"
              >
                {pendingLeaveTarget === 'MODES'
                  ? 'Go to Modes'
                  : pendingLeaveTarget === 'PROFILE'
                    ? 'Go to Profile'
                    : pendingLeaveTarget === 'FEEDBACK'
                      ? 'Go to Feedback'
                      : 'Leave Match'}
              </button>
            </div>
          </div>
        </div>
      )}
      <DailyArchiveModal
        isOpen={archiveModalMode !== null}
        modeId={archiveModalMode ?? 'club_trail'}
        todayDateKey={cetDateKey}
        activeDateKey={
          archiveModalMode &&
          archiveModalMode === selectedMode &&
          (screen === 'PLAYING' || screen === 'FULL_TIME')
            ? activeDailyDateKey
            : undefined
        }
        onSelectDate={(pickedDateKey) => {
          const target = archiveModalMode;
          setArchiveModalMode(null);
          if (!target) return;
          if (target === 'mystery_player') {
            setMysteryInitialDateKey(pickedDateKey);
            clearBroadcastTimers();
            setScreen('MYSTERY_PLAYER');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (target === 'transfer_chain') {
            setTransferInitialDateKey(pickedDateKey);
            clearBroadcastTimers();
            setScreen('TRANSFER_CHAIN');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            handleStartMatch(target, pickedDateKey);
          }
        }}
        onClose={() => setArchiveModalMode(null)}
      />
      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        lockNotice={authLockNotice}
        allowClose={authSession.mode !== 'none'}
        recoveryUpdateMode={recoveryUpdateMode}
        onAuthenticated={handleAuthenticated}
        onRecoveryComplete={() => {
          recoveryLockRef.current = false;
          setRecoveryUpdateMode(false);
        }}
        onClose={() => {
          recoveryLockRef.current = false;
          setAuthModalOpen(false);
          setAuthLockNotice(null);
          setRecoveryUpdateMode(false);
        }}
      />
      <ChooseUsernameModal
        isOpen={needsUsernameSetup}
        user={authSession.user}
        onCompleted={handleAuthenticated}
        onLogOut={handleLogOut}
      />
        </div>
        {screen !== 'PLAYING' && screen !== 'FULL_TIME_TRANSITION' && (
          <SiteFooter
            onOpenFeedback={() => handleNavigateTab('FEEDBACK')}
            onOpenInfoPage={handleOpenInfoPage}
          />
        )}
      </div>
    </div>
  );
}
