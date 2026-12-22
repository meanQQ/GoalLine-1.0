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
import type { DailyModeId } from './types/game';
import {
  loadDailyArchiveEntry,
  saveDailyArchiveCompletion,
} from './utils/dailyArchive';
import {
  buildDailyQuizDeck,
  type DailyQuizResult,
  formatCetCountdown,
  getCurrentCetDateKey,
  getMsUntilNextCetMidnight,
  loadTodayDailyResult,
  saveTodayDailyResult,
} from './utils/dailyQuiz';
import { simulateMatchdayCrowd } from './utils/crowdSimulation';
import { gradeRoundInstant } from './utils/instantGrader';
import { type AudioMixerSettings, soundFX } from './utils/sound';
import {
  MODE_LABELS,
  appendRecentPrompts,
  clearActiveRoundState,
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
} from './utils/storage';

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
    resolvedScreen: AppScreen;
  } | null>(null);
  if (!initialPersistedRef.current) {
    const savedScreen = initialRoute.kind === 'default' ? loadPersistedActiveScreen() : null;
    const savedRound =
      savedScreen?.screen === 'PLAYING'
        ? loadActiveRoundState({
            todayCetDateKey: initialBootCetDateKey,
            isGuest: initialBootIsGuest,
            expectedMode: savedScreen.selectedMode,
          })
        : null;

    let resolvedScreen: AppScreen = 'HOME';
    if (initialRoute.kind === 'public_player') {
      resolvedScreen = 'PUBLIC_PLAYER';
    } else if (initialRoute.kind === 'profile_settings' || initialRoute.kind === 'profile_career') {
      resolvedScreen = 'PROFILE';
    } else if (savedScreen) {
      const candidate = savedScreen.screen;
      const guestBlocked =
        initialBootIsGuest &&
        (candidate === 'MYSTERY_PLAYER' || candidate === 'TRANSFER_CHAIN' || candidate === 'PROFILE');
      if (candidate === 'PLAYING') {
        resolvedScreen = savedRound ? 'PLAYING' : 'HOME';
      } else if (!guestBlocked) {
        resolvedScreen = candidate;
      }
    }

    initialPersistedRef.current = {
      screenState: savedScreen,
      roundState: savedRound,
      resolvedScreen,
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
  const [dailyResult, setDailyResult] = useState<DailyQuizResult | null>(() =>
    loadTodayDailyResult(),
  );
  const [countdownStr, setCountdownStr] = useState<string>(() =>
    formatCetCountdown(getMsUntilNextCetMidnight()),
  );
  const [isDailyMatch, setIsDailyMatch] = useState<boolean>(
    () => initialPersisted.resolvedScreen === 'PLAYING' && Boolean(initialPersisted.roundState?.isDailyMatch),
  );
  const [activeDailyDateKey, setActiveDailyDateKey] = useState<string>(() =>
    initialPersisted.resolvedScreen === 'PLAYING' && initialPersisted.roundState?.activeDailyDateKey
      ? initialPersisted.roundState.activeDailyDateKey
      : initialBootCetDateKey,
  );
  const [mysteryInitialDateKey, setMysteryInitialDateKey] = useState<string | undefined>(undefined);
  const [transferInitialDateKey, setTransferInitialDateKey] = useState<string | undefined>(
    undefined,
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
  const [questions, setQuestions] = useState<MatchQuestion[]>(() =>
    initialPersisted.resolvedScreen === 'PLAYING' && initialPersisted.roundState
      ? initialPersisted.roundState.questions
      : [],
  );
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    initialPersisted.resolvedScreen === 'PLAYING' && initialPersisted.roundState
      ? initialPersisted.roundState.currentIndex
      : 0,
  );
  const [records, setRecords] = useState<RoundRecord[]>(() =>
    initialPersisted.resolvedScreen === 'PLAYING' && initialPersisted.roundState
      ? initialPersisted.roundState.records
      : [],
  );
  const [currentGrade, setCurrentGrade] = useState<GradeResponse | null>(null);
  const [runningScore, setRunningScore] = useState<number>(() =>
    initialPersisted.resolvedScreen === 'PLAYING' && initialPersisted.roundState
      ? initialPersisted.roundState.runningScore
      : 0,
  );
  const [matchStreak, setMatchStreak] = useState<number>(() =>
    initialPersisted.resolvedScreen === 'PLAYING' && initialPersisted.roundState
      ? initialPersisted.roundState.matchStreak
      : 0,
  );
  const [isNewBest, setIsNewBest] = useState(false);
  const [showLeavePrompt, setShowLeavePrompt] = useState(false);
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState<NavDestination>('HOME');
  const [feedbackContext, setFeedbackContext] = useState<string>('Matchday Hub');
  const [siteInfoPage, setSiteInfoPage] = useState<SiteInfoPage>(
    () => initialPersisted.screenState?.siteInfoPage ?? 'about',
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
  const hasRestoredScreenRef = useRef<boolean>(Boolean(initialPersisted.screenState));

  // Persist only valid top-level screens/modes (exclude modals, loading/auth states, transitions, and URL-routed public profiles).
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
        });
        clearActiveRoundState();
        return;
      }
      savePersistedActiveScreen({
        screen,
        selectedMode,
        higherLowerVariant,
        profileTab,
        siteInfoPage,
      });
    } else if (screen === 'FULL_TIME_TRANSITION' || screen === 'FULL_TIME') {
      savePersistedActiveScreen({
        screen: 'HOME',
        selectedMode,
        higherLowerVariant,
        profileTab,
        siteInfoPage,
      });
      clearActiveRoundState();
    }
  }, [
    authHydrated,
    screen,
    selectedMode,
    higherLowerVariant,
    profileTab,
    siteInfoPage,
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
          setDailyResult(loadTodayDailyResult(now));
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

  const refreshScopedState = useCallback((guestMode: boolean, preserveMode = false) => {
    const nextStats = loadPlayerStats();
    setStats(nextStats);
    setHistory(loadMatchHistory());
    setRecentModes(loadRecentPlayedModes());
    setDailyResult(loadTodayDailyResult());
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
  }, []);

  const syncScopedStateWithSession = useCallback(
    (nextSession: AuthSession, preserveMode = false) => {
      const guestMode = nextSession.mode !== 'user';
      refreshScopedState(guestMode, preserveMode);
      if (nextSession.mode === 'user' && nextSession.user) {
        const userId = nextSession.user.id;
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

    const expectedLength = modeToPlay === 'true_false' ? 10 : 5;
    const cachedAiDeck =
      modeToPlay === 'rare_call' ? undefined : prefetchedCacheRef.current.get(modeToPlay);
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
    if (modeToPlay !== 'rare_call') {
      prefetchAiMatch(modeToPlay);
    }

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

  const handleStartDailyQuiz = () => {
    if (dailyResult) {
      navigateCleanlyTo('HOME');
      setTimeout(() => {
        document.getElementById('daily-quiz-card')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    setIsDailyMatch(true);
    setActiveDailyDateKey(cetDateKey);

    const todayDeck = buildDailyQuizDeck(cetDateKey);
    setQuestions(todayDeck);
    setCurrentIndex(0);
    setRecords([]);
    setCurrentGrade(null);
    setRunningScore(0);
    setMatchStreak(0);
    setIsNewBest(false);
    setShowLeavePrompt(false);
    setScreen('PLAYING');
    triggerKickOffSequence(selectedMode, true, 'Daily Quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewDailyResult = () => {
    if (dailyResult?.records && dailyResult.records.length > 0) {
      clearBroadcastTimers();
      soundFX.stopStadiumAmbience();
      setKickOffBanner(null);
      setShowLeavePrompt(false);
      setIsDailyMatch(true);
      setActiveDailyDateKey(dailyResult.dateKey);
      setQuestions(dailyResult.records.map((r) => r.question));
      setRecords(dailyResult.records);
      setCurrentIndex(dailyResult.records.length - 1);
      setCurrentGrade(null);
      setRunningScore(dailyResult.score);
      setMatchStreak(0);
      setIsNewBest(false);
      setScreen('FULL_TIME');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    handleStartDailyQuiz();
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
    if (isGuest) {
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

      const grade = gradeRoundInstant(activeQuestion, {
        ...submission,
        maxPointsOverride:
          activeQuestion.type === 'true_false' && selectedMode === 'true_false' ? 100 : 200,
      });
      setCurrentGrade(grade);
      setRunningScore((prev) => prev + grade.pointsEarned);

      if (activeQuestion.type !== 'rare_call') {
        if (grade.isCorrect || grade.isPartial) {
          soundFX.playCorrect();
        } else {
          soundFX.playWrong();
        }
      }

      if (grade.isCorrect || grade.isPartial) {
        setMatchStreak((prev) => prev + 1);
      } else {
        setMatchStreak(0);
      }

      setRecords((prev) => [
        ...prev,
        {
          roundIndex: currentIndex,
          question: activeQuestion,
          userAnswerLabel: answerLabel,
          grade,
        },
      ]);
    },
    [questions, currentIndex, currentGrade, selectedMode],
  );

  const finalizeMatch = (finalRecords: RoundRecord[], finalScore: number) => {
    const roundCorrect = finalRecords.filter((r) => r.grade.isCorrect).length;
    const isWinningMatch =
      finalRecords.length > 0 && roundCorrect >= Math.ceil(finalRecords.length * 0.6);
    const totalMax = finalRecords.reduce((acc, r) => acc + r.grade.maxPoints, 0) || 1000;
    const rank = computeRankTitle(finalScore, totalMax);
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
      const savedDaily = saveTodayDailyResult({
        score: finalScore,
        maxScore: totalMax,
        correctCount: roundCorrect,
        totalRounds: finalRecords.length,
        roundStates,
        rank,
        records: finalRecords,
      });
      setDailyResult(savedDaily);
    } else if (playedMode === 'club_trail' || playedMode === 'career_trail') {
      saveDailyArchiveCompletion({
        modeId: playedMode,
        dateKey: activeDailyDateKey,
        completedAt: new Date().toISOString(),
        status: roundCorrect > 0 ? 'won' : 'lost',
        score: finalScore,
        maxScore: totalMax,
        rank,
        compactSummary: `${roundCorrect}/${finalRecords.length} solved · ${finalScore} pts`,
        records: finalRecords,
      });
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
      bestScore: Math.max(stats.bestScore, finalScore),
      totalPoints: stats.totalPoints + finalScore,
      totalRounds: stats.totalRounds + finalRecords.length,
      correctRounds: stats.correctRounds + roundCorrect,
      lastPlayedMode: isDailyMatch ? stats.lastPlayedMode : playedMode,
      modeBests: isDailyMatch
        ? stats.modeBests
        : {
            ...stats.modeBests,
            [playedMode]: {
              bestScore: Math.max(prevModeBest.bestScore, finalScore),
              bestAccuracy: Math.max(prevModeBest.bestAccuracy, matchAccuracy),
              bestStreak: Math.max(prevModeBest.bestStreak, bestMatchRoundStreak),
              matchesPlayed: prevModeBest.matchesPlayed + 1,
            },
          },
    };

    clearBroadcastTimers();
    setKickOffBanner(null);
    setIsNewBest(finalScore > stats.bestScore && finalScore > 0);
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

    const matchPercentile =
      playedMode === 'rare_call' || isDailyMatch
        ? simulateMatchdayCrowd(
            finalRecords.map((r) => r.question),
            playedMode,
            cetDateKey,
            isDailyMatch,
            finalScore,
            totalMax,
          ).percentile
        : undefined;

    const historyEntry: MatchHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completedAt: new Date().toISOString(),
      playerUsername: authSession.user?.username,
      mode: playedMode,
      isDailyMatch,
      cetDateKey:
        !isDailyMatch && (playedMode === 'club_trail' || playedMode === 'career_trail')
          ? activeDailyDateKey
          : cetDateKey,
      totalScore: finalScore,
      maxPossibleScore: totalMax,
      rank,
      records: finalRecords,
      percentile: matchPercentile,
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
      soundFX.playTap();
      setCurrentIndex((prev) => prev + 1);
      setCurrentGrade(null);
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
    clearActiveRoundState();
    clearPersistedActiveScreen();
    refreshScopedState(true);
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

  const maxPossibleScore = records.reduce((acc, r) => acc + r.grade.maxPoints, 0) || 1000;
  const fullTimeRank = computeRankTitle(runningScore, maxPossibleScore);
  const resolvedFullTimeMode = resolveMatchModeFromRecords(records, selectedMode, isDailyMatch);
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
                : selectedMode === 'club_trail' || selectedMode === 'career_trail'
                  ? `${activeDailyDateKey === cetDateKey ? 'Daily' : 'Archive'} · ${activeDailyDateKey} CET`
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
          totalScore={runningScore}
          maxPossibleScore={maxPossibleScore}
        />
      )}

      {screen === 'FULL_TIME' && (
        <Suspense fallback={<ScreenFallback />}>
          <FullTimeSummary
            key={`${resolvedFullTimeMode}-${isDailyMatch ? 'daily' : activeDailyDateKey}`}
            mode={resolvedFullTimeMode}
            records={records}
            totalScore={runningScore}
            maxPossibleScore={maxPossibleScore}
            rank={fullTimeRank}
            isNewBest={isNewBest}
            isDailyMatch={isDailyMatch}
            cetDateKey={cetDateKey}
            activeDateKey={isDailyMatch ? cetDateKey : activeDailyDateKey}
            countdownStr={countdownStr}
            stats={stats}
            onPlayAgain={(replayMode) => handleStartMatch(replayMode ?? resolvedFullTimeMode)}
            onOpenArchive={
              !isDailyMatch &&
              (resolvedFullTimeMode === 'club_trail' || resolvedFullTimeMode === 'career_trail')
                ? () => setArchiveModalMode(resolvedFullTimeMode)
                : undefined
            }
            onSelectTodayChallenge={
              !isDailyMatch &&
              (resolvedFullTimeMode === 'club_trail' || resolvedFullTimeMode === 'career_trail')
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
                Leaving now ends this live match and clears your current score.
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
