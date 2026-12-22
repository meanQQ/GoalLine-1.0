import type {
  GameMode,
  HigherLowerVariant,
  MatchHistoryEntry,
  MatchQuestion,
  ModeBestRecord,
  PlayableModeSlug,
  PlayerStats,
  RankTitle,
  RecentPlayedMode,
  RoundRecord,
} from '../types/game';
import {
  getGuestMemoryValue,
  getUserStoragePrefix,
  isGuestOrUnauthenticated,
  setGuestMemoryValue,
} from './auth';
import {
  MODE_SHARE_EMOJIS,
  formatCompactShareCard,
  mapRoundRecordToShareEmoji,
} from './share';

import {
  type AudioMixerSettings,
  DEFAULT_AUDIO_MIXER_SETTINGS,
  sanitizeAudioMixerSettings,
} from './sound';

const STATS_SUFFIX = 'player_stats_v1';
const RECENT_PROMPTS_SUFFIX = 'recent_prompts_v1';
const SOUND_KEY = 'goalline_sound_enabled_v1';
const AUDIO_MIXER_KEY = 'goalline_audio_mixer_v1';
const HISTORY_SUFFIX = 'match_history_v1';
const RECENT_MODES_SUFFIX = 'recent_modes_v1';
const GUEST_STATS_MEM_KEY = 'guest_stats';
const GUEST_PROMPTS_MEM_KEY = 'guest_prompts';
const GUEST_HISTORY_MEM_KEY = 'guest_history';
const GUEST_RECENT_MODES_MEM_KEY = 'guest_recent_modes';
const MAX_HISTORY_ENTRIES = 10;
const MAX_STORED_RECENT_MODES = 9;

const EMPTY_MODE_BEST: ModeBestRecord = {
  bestScore: 0,
  bestAccuracy: 0,
  bestStreak: 0,
  matchesPlayed: 0,
};

export const DEFAULT_MODE_BESTS: Record<GameMode, ModeBestRecord> = {
  chronology: { ...EMPTY_MODE_BEST },
  rare_call: { ...EMPTY_MODE_BEST },
  true_false: { ...EMPTY_MODE_BEST },
  club_trail: { ...EMPTY_MODE_BEST },
  career_trail: { ...EMPTY_MODE_BEST },
};

export const DEFAULT_STATS: PlayerStats = {
  matchesPlayed: 0,
  currentStreak: 0,
  bestStreak: 0,
  bestScore: 0,
  totalPoints: 0,
  totalRounds: 0,
  correctRounds: 0,
  lastPlayedMode: 'rare_call',
  modeBests: DEFAULT_MODE_BESTS,
};

const VALID_GAME_MODES = new Set<GameMode>([
  'chronology',
  'rare_call',
  'true_false',
  'club_trail',
  'career_trail',
]);

function normalizePlayerStats(parsed: Partial<PlayerStats> | null | undefined): PlayerStats {
  if (!parsed) return DEFAULT_STATS;
  const parsedModeBests = parsed.modeBests;
  const safeLastPlayed: GameMode =
    parsed.lastPlayedMode && VALID_GAME_MODES.has(parsed.lastPlayedMode)
      ? parsed.lastPlayedMode
      : 'rare_call';
  return {
    ...DEFAULT_STATS,
    ...parsed,
    lastPlayedMode: safeLastPlayed,
    modeBests: {
      chronology: { ...EMPTY_MODE_BEST, ...(parsedModeBests?.chronology ?? {}) },
      rare_call: { ...EMPTY_MODE_BEST, ...(parsedModeBests?.rare_call ?? {}) },
      true_false: { ...EMPTY_MODE_BEST, ...(parsedModeBests?.true_false ?? {}) },
      club_trail: { ...EMPTY_MODE_BEST, ...(parsedModeBests?.club_trail ?? {}) },
      career_trail: { ...EMPTY_MODE_BEST, ...(parsedModeBests?.career_trail ?? {}) },
    },
  };
}

export function loadPlayerStats(): PlayerStats {
  if (isGuestOrUnauthenticated()) {
    const mem = getGuestMemoryValue<PlayerStats>(GUEST_STATS_MEM_KEY);
    return mem ? normalizePlayerStats(mem) : normalizePlayerStats(null);
  }
  try {
    const raw = localStorage.getItem(`${getUserStoragePrefix()}${STATS_SUFFIX}`);
    if (!raw) return DEFAULT_STATS;
    return normalizePlayerStats(JSON.parse(raw) as Partial<PlayerStats>);
  } catch {
    return DEFAULT_STATS;
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  if (isGuestOrUnauthenticated()) {
    setGuestMemoryValue(GUEST_STATS_MEM_KEY, stats);
    return;
  }
  try {
    localStorage.setItem(`${getUserStoragePrefix()}${STATS_SUFFIX}`, JSON.stringify(stats));
  } catch {
    // ignore storage quota failures
  }
}

export function resetPlayerStats(): PlayerStats {
  const fresh: PlayerStats = {
    ...DEFAULT_STATS,
    modeBests: {
      chronology: { ...EMPTY_MODE_BEST },
      rare_call: { ...EMPTY_MODE_BEST },
      true_false: { ...EMPTY_MODE_BEST },
      club_trail: { ...EMPTY_MODE_BEST },
      career_trail: { ...EMPTY_MODE_BEST },
    },
  };
  savePlayerStats(fresh);
  return fresh;
}

/**
 * Returns a uniformly distributed integer in [0, maxExclusive) using
 * `crypto.getRandomValues()` with rejection sampling (zero modulo bias).
 */
export function getCryptoRandomInt(maxExclusive: number): number {
  if (!Number.isFinite(maxExclusive) || maxExclusive <= 1) return 0;
  const upper = Math.floor(maxExclusive);
  const cryptoApi = globalThis.crypto;

  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    const maxUint32PlusOne = 0x100000000;
    const limit = Math.floor(maxUint32PlusOne / upper) * upper;
    let value = 0;
    do {
      cryptoApi.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % upper;
  }

  return Math.floor(Math.random() * upper);
}

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = getCryptoRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SEEN_IDS_SUFFIX_PREFIX = 'seen_ids_v1_';
const GUEST_SEEN_IDS_PREFIX = 'goalline_guest_seen_ids_v1_';

function normalizeSeenModeKey(modeKey: string): string {
  return modeKey.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
}

export function loadSeenQuestionIds(
  modeKey: string,
  options?: { persistLocalForGuest?: boolean },
): string[] {
  const cleanKey = normalizeSeenModeKey(modeKey);
  const persistLocalForGuest = Boolean(options?.persistLocalForGuest);

  if (isGuestOrUnauthenticated()) {
    if (persistLocalForGuest) {
      try {
        if (typeof localStorage !== 'undefined') {
          const rawLocal = localStorage.getItem(`${GUEST_SEEN_IDS_PREFIX}${cleanKey}`);
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed)) {
              return parsed.filter((x): x is string => typeof x === 'string');
            }
          }
        }
      } catch {
        // fall through to sessionStorage / memory
      }
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(`${GUEST_SEEN_IDS_PREFIX}${cleanKey}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.filter((x): x is string => typeof x === 'string');
          }
        }
      }
    } catch {
      // fall back to in-memory store
    }
    return getGuestMemoryValue<string[]>(`guest_seen_${cleanKey}`) ?? [];
  }

  try {
    const raw = localStorage.getItem(
      `${getUserStoragePrefix()}${SEEN_IDS_SUFFIX_PREFIX}${cleanKey}`,
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveSeenQuestionIds(
  modeKey: string,
  ids: readonly string[],
  options?: { persistLocalForGuest?: boolean },
): void {
  const cleanKey = normalizeSeenModeKey(modeKey);
  const persistLocalForGuest = Boolean(options?.persistLocalForGuest);
  const deduped = Array.from(new Set(ids.filter((id) => typeof id === 'string' && id.length > 0)));
  if (isGuestOrUnauthenticated()) {
    setGuestMemoryValue(`guest_seen_${cleanKey}`, deduped);
    if (persistLocalForGuest) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(`${GUEST_SEEN_IDS_PREFIX}${cleanKey}`, JSON.stringify(deduped));
        }
      } catch {
        // ignore storage quota errors
      }
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`${GUEST_SEEN_IDS_PREFIX}${cleanKey}`, JSON.stringify(deduped));
      }
    } catch {
      // ignore storage quota errors
    }
    return;
  }

  try {
    localStorage.setItem(
      `${getUserStoragePrefix()}${SEEN_IDS_SUFFIX_PREFIX}${cleanKey}`,
      JSON.stringify(deduped),
    );
  } catch {
    // ignore storage quota errors
  }
}

export function markQuestionIdsSeen(
  modeKey: string,
  ids: readonly string[],
  poolSizeCap?: number,
): void {
  const existing = loadSeenQuestionIds(modeKey);
  const merged = Array.from(new Set([...existing, ...ids]));
  const next =
    typeof poolSizeCap === 'number' && poolSizeCap > 0 && merged.length >= poolSizeCap
      ? Array.from(new Set(ids))
      : merged;
  saveSeenQuestionIds(modeKey, next);
}

/**
 * Selects `count` distinct items uniformly via crypto-backed Fisher-Yates shuffle
 * while avoiding previously seen IDs until the unseen pool (or rolling recent window)
 * is exhausted, then cleanly resets without back-to-back repeats.
 */
export function pickUnseenWithCycle<T>(params: {
  items: readonly T[];
  count: number;
  modeKey: string;
  getId: (item: T) => string;
  /** Keep a rolling recent-IDs queue capped at this ratio of pool size (e.g. 0.4 = 40%). */
  recentWindowRatio?: number;
  /** Persist the recent-IDs queue in localStorage even for guest sessions. */
  persistLocalForGuest?: boolean;
}): T[] {
  const {
    items,
    count,
    modeKey,
    getId,
    recentWindowRatio,
    persistLocalForGuest = false,
  } = params;
  if (items.length === 0 || count <= 0) return [];

  const targetCount = Math.min(count, items.length);
  const validIdSet = new Set(items.map(getId));
  const rawSeen = loadSeenQuestionIds(modeKey, { persistLocalForGuest }).filter((id) =>
    validIdSet.has(id),
  );

  // If a rolling recent-IDs window ratio is configured (e.g. ~30-50% of bank),
  // keep the most recent window in FIFO order so questions never repeat back-to-back
  // while rotating cleanly through the entire combined pool.
  const hasRollingWindow =
    typeof recentWindowRatio === 'number' && recentWindowRatio > 0 && recentWindowRatio < 1;
  const maxRecentQueue = hasRollingWindow
    ? Math.max(targetCount * 2, Math.min(items.length - targetCount, Math.round(items.length * recentWindowRatio)))
    : Infinity;

  const trimmedSeen =
    hasRollingWindow && maxRecentQueue > 0 && rawSeen.length > maxRecentQueue
      ? rawSeen.slice(-maxRecentQueue)
      : rawSeen;

  const seenSet = new Set(trimmedSeen);
  const unseen: T[] = [];
  const seen: T[] = [];
  for (const item of items) {
    if (seenSet.has(getId(item))) {
      seen.push(item);
    } else {
      unseen.push(item);
    }
  }

  if (unseen.length >= targetCount) {
    const picked = fisherYatesShuffle(unseen).slice(0, targetCount);
    const mergedQueue = Array.from(new Set([...trimmedSeen, ...picked.map(getId)]));
    const nextQueue =
      hasRollingWindow && maxRecentQueue > 0 && mergedQueue.length > maxRecentQueue
        ? mergedQueue.slice(-maxRecentQueue)
        : mergedQueue;
    saveSeenQuestionIds(modeKey, nextQueue, { persistLocalForGuest });
    return picked;
  }

  // Pool exhausted (or fewer unseen than required): consume remaining unseen,
  // avoid the immediately previous match's IDs when possible, shuffle, and reset cleanly.
  const pickedUnseen = fisherYatesShuffle(unseen);
  const needed = targetCount - pickedUnseen.length;
  const immediatePrevSet = new Set(rawSeen.slice(-targetCount));
  const olderSeen = seen.filter((item) => !immediatePrevSet.has(getId(item)));
  const fallbackPool = olderSeen.length >= needed ? olderSeen : seen;
  const overflow = fisherYatesShuffle(fallbackPool).slice(0, needed);
  const picked = fisherYatesShuffle([...pickedUnseen, ...overflow]);
  saveSeenQuestionIds(modeKey, picked.map(getId), { persistLocalForGuest });
  return picked;
}

export function loadRecentPrompts(): string[] {
  if (isGuestOrUnauthenticated()) {
    return getGuestMemoryValue<string[]>(GUEST_PROMPTS_MEM_KEY) ?? [];
  }
  try {
    const raw = localStorage.getItem(`${getUserStoragePrefix()}${RECENT_PROMPTS_SUFFIX}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-25) : [];
  } catch {
    return [];
  }
}

export function appendRecentPrompts(prompts: string[]): void {
  if (isGuestOrUnauthenticated()) {
    const current = loadRecentPrompts();
    const merged = Array.from(new Set([...current, ...prompts])).slice(-25);
    setGuestMemoryValue(GUEST_PROMPTS_MEM_KEY, merged);
    return;
  }
  try {
    const current = loadRecentPrompts();
    const merged = Array.from(new Set([...current, ...prompts])).slice(-25);
    localStorage.setItem(`${getUserStoragePrefix()}${RECENT_PROMPTS_SUFFIX}`, JSON.stringify(merged));
  } catch {
    // ignore
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function loadAudioMixerSettings(): AudioMixerSettings {
  try {
    const rawMixer = localStorage.getItem(AUDIO_MIXER_KEY);
    if (rawMixer) {
      const parsed = JSON.parse(rawMixer) as Partial<AudioMixerSettings>;
      return sanitizeAudioMixerSettings(parsed);
    }
    const legacyEnabled = loadSoundEnabled();
    return {
      ...DEFAULT_AUDIO_MIXER_SETTINGS,
      masterMuted: !legacyEnabled,
    };
  } catch {
    return { ...DEFAULT_AUDIO_MIXER_SETTINGS };
  }
}

export function saveAudioMixerSettings(settings: AudioMixerSettings): void {
  const clean = sanitizeAudioMixerSettings(settings);
  try {
    localStorage.setItem(AUDIO_MIXER_KEY, JSON.stringify(clean));
    localStorage.setItem(SOUND_KEY, String(!clean.masterMuted && clean.masterVolume > 0));
  } catch {
    // ignore
  }
}

export function computeRankTitle(totalScore: number, maxPossibleScore: number): RankTitle {
  const ratio = maxPossibleScore > 0 ? totalScore / maxPossibleScore : 0;
  if (ratio >= 0.78) return 'Touchline Legend';
  if (ratio >= 0.6) return 'First-Team Pundit';
  if (ratio >= 0.42) return 'Tactical Analyst';
  if (ratio >= 0.24) return 'Academy Prospect';
  return 'Sunday League';
}

export const MODE_LABELS: Record<GameMode, string> = {
  chronology: 'Chronology',
  rare_call: 'Rare Call',
  true_false: 'True or False',
  club_trail: 'Club Trail',
  career_trail: 'Career Trail',
};

export interface ShareResultOptions {
  isDailyMatch?: boolean;
  dateKey?: string;
  percentile?: number;
  shareUrl?: string;
}

export function formatShareableResult(
  mode: GameMode,
  records: RoundRecord[],
  totalScore: number,
  maxScore: number,
  rank: RankTitle,
  options?: ShareResultOptions,
): string {
  const isDaily = Boolean(options?.isDailyMatch);
  const effectiveMode: GameMode | 'daily_quiz' = isDaily ? 'daily_quiz' : mode;
  const isDailyChallengeMode =
    isDaily || mode === 'club_trail' || mode === 'career_trail';
  const modeTitle = isDaily ? 'Daily Quiz' : MODE_LABELS[mode];
  const modeEmoji = MODE_SHARE_EMOJIS[effectiveMode] ?? '⚽';

  const emojiRow = records
    .map((r) => mapRoundRecordToShareEmoji(effectiveMode, r))
    .join('');

  const formattedScore = totalScore.toLocaleString('en-US');
  const formattedMax = maxScore.toLocaleString('en-US');

  const rankOrPercentile =
    (mode === 'rare_call' || isDaily) &&
    typeof options?.percentile === 'number' &&
    options.percentile > 0
      ? `${rank} (Top ${Math.max(1, 100 - Math.round(options.percentile))}%)`
      : rank;

  return formatCompactShareCard({
    modeName: modeTitle,
    modeEmoji,
    dailyDateKey: isDailyChallengeMode ? options?.dateKey : null,
    scoreLabel: `${formattedScore}/${formattedMax} pts`,
    rankOrPercentile,
    emojiRow,
  });
}

const SUGGESTIONS_KEY = 'goalline_question_suggestions_v1';
const MODE_REPORTS_KEY = 'goalline_mode_reports_v1';
const RATINGS_KEY = 'goalline_match_ratings_v1';

export type FeedbackTargetMode =
  | GameMode
  | 'daily_quiz'
  | 'mystery_player'
  | 'higher_lower'
  | 'transfer_chain'
  | 'profile_account'
  | 'ui_mobile'
  | 'general';

export interface QuestionSuggestion {
  text: string;
  mode: FeedbackTargetMode;
  createdAt: string;
}

export interface ModeReportEntry {
  id: string;
  type: 'question' | 'bug';
  modeName: string;
  targetMode: FeedbackTargetMode;
  text: string;
  context?: string;
  createdAt: string;
}

export interface MatchRatingEntry {
  rating: number;
  mode: GameMode;
  dateKey: string;
  createdAt: string;
}

export function saveQuestionSuggestion(text: string, mode: FeedbackTargetMode): void {
  try {
    const raw = localStorage.getItem(SUGGESTIONS_KEY);
    const list: QuestionSuggestion[] = raw ? JSON.parse(raw) : [];
    const next = [
      ...(Array.isArray(list) ? list : []),
      { text: text.trim(), mode, createdAt: new Date().toISOString() },
    ].slice(-30);
    localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
}

export function saveModeReportSubmission(
  entry: Omit<ModeReportEntry, 'id' | 'createdAt'>,
): ModeReportEntry {
  const full: ModeReportEntry = {
    ...entry,
    text: entry.text.trim(),
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  try {
    const raw = localStorage.getItem(MODE_REPORTS_KEY);
    const list: ModeReportEntry[] = raw ? JSON.parse(raw) : [];
    const next = [...(Array.isArray(list) ? list : []), full].slice(-50);
    localStorage.setItem(MODE_REPORTS_KEY, JSON.stringify(next));
    if (entry.type === 'question') {
      saveQuestionSuggestion(entry.text, entry.targetMode);
    }
  } catch {
    // ignore storage quota failures
  }
  return full;
}

export function saveMatchRating(rating: number, mode: GameMode, dateKey: string): void {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    const list: MatchRatingEntry[] = raw ? JSON.parse(raw) : [];
    const next = [
      ...(Array.isArray(list) ? list : []),
      { rating, mode, dateKey, createdAt: new Date().toISOString() },
    ].slice(-50);
    localStorage.setItem(RATINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
}

const MODE_SLUG_ALIASES: Record<string, PlayableModeSlug> = {
  chronology: 'chronology',
  rare_call: 'rare_call',
  true_false: 'true_false',
  club_trail: 'club_trail',
  career_trail: 'career_trail',
  daily_quiz: 'daily_quiz',
  daily: 'daily_quiz',
  mystery_player: 'mystery_player',
  transfer_chain: 'transfer_chain',
  higher_lower: 'higher_lower',
};

export function normalizePlayableModeSlug(rawSlug: unknown): PlayableModeSlug | null {
  if (typeof rawSlug !== 'string') return null;
  const normalized = rawSlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return MODE_SLUG_ALIASES[normalized] ?? null;
}

export function sanitizeRecentPlayedModes(input: unknown): RecentPlayedMode[] {
  if (!Array.isArray(input)) return [];
  const byMode = new Map<PlayableModeSlug, RecentPlayedMode>();

  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<RecentPlayedMode>;
    const modeId = normalizePlayableModeSlug(raw.modeId);
    if (!modeId) continue;

    const parsedTs =
      typeof raw.lastPlayedAt === 'string' && Number.isFinite(Date.parse(raw.lastPlayedAt))
        ? raw.lastPlayedAt
        : null;
    if (!parsedTs) continue;

    const existing = byMode.get(modeId);
    if (!existing || Date.parse(parsedTs) > Date.parse(existing.lastPlayedAt)) {
      byMode.set(modeId, {
        modeId,
        lastPlayedAt: parsedTs,
        ...(typeof raw.lastScore === 'number' && Number.isFinite(raw.lastScore)
          ? { lastScore: raw.lastScore }
          : {}),
        ...(typeof raw.maxScore === 'number' && Number.isFinite(raw.maxScore)
          ? { maxScore: raw.maxScore }
          : {}),
      });
    }
  }

  return Array.from(byMode.values())
    .sort((a, b) => Date.parse(b.lastPlayedAt) - Date.parse(a.lastPlayedAt))
    .slice(0, MAX_STORED_RECENT_MODES);
}

export function saveRecentPlayedModes(modes: readonly RecentPlayedMode[]): RecentPlayedMode[] {
  const clean = sanitizeRecentPlayedModes(modes);
  if (isGuestOrUnauthenticated()) {
    setGuestMemoryValue(GUEST_RECENT_MODES_MEM_KEY, clean);
    return clean;
  }
  try {
    localStorage.setItem(`${getUserStoragePrefix()}${RECENT_MODES_SUFFIX}`, JSON.stringify(clean));
  } catch {
    // ignore storage quota failures
  }
  return clean;
}

function mapHistoryToRecentModes(history: readonly MatchHistoryEntry[]): RecentPlayedMode[] {
  const mapped: RecentPlayedMode[] = [];
  for (const entry of history) {
    if (!entry || typeof entry !== 'object') continue;
    const slug = normalizePlayableModeSlug(entry.isDailyMatch ? 'daily_quiz' : entry.mode);
    if (!slug) continue;
    const ts =
      typeof entry.completedAt === 'string' && Number.isFinite(Date.parse(entry.completedAt))
        ? entry.completedAt
        : new Date().toISOString();
    mapped.push({
      modeId: slug,
      lastPlayedAt: ts,
      ...(typeof entry.totalScore === 'number' && Number.isFinite(entry.totalScore)
        ? { lastScore: entry.totalScore }
        : {}),
      ...(typeof entry.maxPossibleScore === 'number' && Number.isFinite(entry.maxPossibleScore)
        ? { maxScore: entry.maxPossibleScore }
        : {}),
    });
  }
  return sanitizeRecentPlayedModes(mapped);
}

export function loadRecentPlayedModes(): RecentPlayedMode[] {
  try {
    const history = loadMatchHistory();
    const historyDerived = mapHistoryToRecentModes(history);

    if (isGuestOrUnauthenticated()) {
      const mem = getGuestMemoryValue<RecentPlayedMode[]>(GUEST_RECENT_MODES_MEM_KEY);
      const merged = sanitizeRecentPlayedModes([...(Array.isArray(mem) ? mem : []), ...historyDerived]);
      if (merged.length > 0 && (!Array.isArray(mem) || merged.length !== mem.length)) {
        setGuestMemoryValue(GUEST_RECENT_MODES_MEM_KEY, merged);
      }
      return merged;
    }

    const raw = localStorage.getItem(`${getUserStoragePrefix()}${RECENT_MODES_SUFFIX}`);
    const parsedStored = raw !== null ? sanitizeRecentPlayedModes(JSON.parse(raw)) : [];
    const merged = sanitizeRecentPlayedModes([...parsedStored, ...historyDerived]);
    if (merged.length > 0 && (raw === null || merged.length !== parsedStored.length)) {
      localStorage.setItem(`${getUserStoragePrefix()}${RECENT_MODES_SUFFIX}`, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return [];
  }
}

export interface RecentModesShelfResolution {
  modes: RecentPlayedMode[];
  rawCount: number;
  normalizedCount: number;
  branch: 'recommended' | 'recent';
  error?: string;
}

export function computeRecentModesFromSources(params: {
  recentModes?: readonly RecentPlayedMode[] | null;
  history?: readonly MatchHistoryEntry[] | null;
  maxItems?: number;
}): RecentModesShelfResolution {
  const maxItems = Math.max(1, Math.min(9, params.maxItems ?? 5));
  try {
    const safeRecent = Array.isArray(params.recentModes) ? params.recentModes : [];
    const safeHistory = Array.isArray(params.history) ? params.history : [];
    const rawCount = safeRecent.length + safeHistory.length;
    const fromHistory = mapHistoryToRecentModes(safeHistory);
    const merged = sanitizeRecentPlayedModes([...safeRecent, ...fromHistory]);
    const capped = merged.slice(0, maxItems);
    return {
      modes: capped,
      rawCount,
      normalizedCount: capped.length,
      branch: capped.length > 0 ? 'recent' : 'recommended',
    };
  } catch (err) {
    return {
      modes: [],
      rawCount: 0,
      normalizedCount: 0,
      branch: 'recommended',
      error: err instanceof Error ? err.message : 'Unable to compute recent modes',
    };
  }
}

export function recordPlayedMode(input: {
  modeId: PlayableModeSlug;
  playedAt?: string;
  score?: number;
  maxScore?: number;
}): RecentPlayedMode[] {
  const normalizedId = normalizePlayableModeSlug(input.modeId);
  if (!normalizedId) {
    return loadRecentPlayedModes();
  }
  const timestamp =
    input.playedAt && Number.isFinite(Date.parse(input.playedAt))
      ? input.playedAt
      : new Date().toISOString();

  const current = loadRecentPlayedModes().filter((item) => item.modeId !== normalizedId);
  const nextEntry: RecentPlayedMode = {
    modeId: normalizedId,
    lastPlayedAt: timestamp,
    ...(typeof input.score === 'number' && Number.isFinite(input.score)
      ? { lastScore: input.score }
      : {}),
    ...(typeof input.maxScore === 'number' && Number.isFinite(input.maxScore)
      ? { maxScore: input.maxScore }
      : {}),
  };

  return saveRecentPlayedModes([nextEntry, ...current]);
}

export function mergeRecentPlayedModes(
  primary: readonly RecentPlayedMode[],
  secondary: readonly RecentPlayedMode[],
): RecentPlayedMode[] {
  return sanitizeRecentPlayedModes([...primary, ...secondary]);
}

export function loadMatchHistory(): MatchHistoryEntry[] {
  if (isGuestOrUnauthenticated()) {
    return (getGuestMemoryValue<MatchHistoryEntry[]>(GUEST_HISTORY_MEM_KEY) ?? []).slice(
      0,
      MAX_HISTORY_ENTRIES,
    );
  }
  try {
    const raw = localStorage.getItem(`${getUserStoragePrefix()}${HISTORY_SUFFIX}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ENTRIES) as MatchHistoryEntry[];
  } catch {
    return [];
  }
}

export function saveMatchToHistory(entry: MatchHistoryEntry): MatchHistoryEntry[] {
  const current = loadMatchHistory();
  const filtered = current.filter((item) => item.id !== entry.id);
  const next = [entry, ...filtered].slice(0, MAX_HISTORY_ENTRIES);

  const playableSlug: PlayableModeSlug = entry.isDailyMatch ? 'daily_quiz' : entry.mode;
  recordPlayedMode({
    modeId: playableSlug,
    playedAt: entry.completedAt,
    score: entry.totalScore,
    maxScore: entry.maxPossibleScore,
  });

  if (isGuestOrUnauthenticated()) {
    setGuestMemoryValue(GUEST_HISTORY_MEM_KEY, next);
    return next;
  }
  try {
    localStorage.setItem(`${getUserStoragePrefix()}${HISTORY_SUFFIX}`, JSON.stringify(next));
    return next;
  } catch {
    return next;
  }
}

export const ACTIVE_SCREEN_STORAGE_KEY = 'goalline_active_screen_v1';
export const ACTIVE_ROUND_STORAGE_KEY = 'goalline_active_round_v1';
const ACTIVE_SCREEN_TTL_MS = 24 * 60 * 60 * 1000;
const ACTIVE_ROUND_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;

export type PersistableAppScreen =
  | 'HOME'
  | 'MODES'
  | 'MYSTERY_PLAYER'
  | 'TRANSFER_CHAIN'
  | 'HIGHER_LOWER'
  | 'PROFILE'
  | 'FEEDBACK'
  | 'SITE_INFO'
  | 'PLAYING';

const VALID_PERSISTABLE_SCREENS = new Set<PersistableAppScreen>([
  'HOME',
  'MODES',
  'MYSTERY_PLAYER',
  'TRANSFER_CHAIN',
  'HIGHER_LOWER',
  'PROFILE',
  'FEEDBACK',
  'SITE_INFO',
  'PLAYING',
]);

const VALID_HIGHER_LOWER_VARIANTS = new Set<HigherLowerVariant>([
  'stats',
  'off_pitch',
  'transfers',
]);

const VALID_PROFILE_TABS = new Set<'career' | 'history' | 'settings'>([
  'career',
  'history',
  'settings',
]);

const VALID_SITE_INFO_PAGES = new Set<'about' | 'privacy' | 'contact'>([
  'about',
  'privacy',
  'contact',
]);

export interface PersistedActiveScreenState {
  version: 1;
  screen: PersistableAppScreen;
  selectedMode?: GameMode;
  higherLowerVariant?: HigherLowerVariant;
  profileTab?: 'career' | 'history' | 'settings';
  siteInfoPage?: 'about' | 'privacy' | 'contact';
  savedAt: number;
}

export function isPersistableAppScreen(value: unknown): value is PersistableAppScreen {
  return typeof value === 'string' && VALID_PERSISTABLE_SCREENS.has(value as PersistableAppScreen);
}

export function loadPersistedActiveScreen(
  now: number = Date.now(),
): PersistedActiveScreenState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ACTIVE_SCREEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedActiveScreenState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !isPersistableAppScreen(parsed.screen) ||
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt)
    ) {
      localStorage.removeItem(ACTIVE_SCREEN_STORAGE_KEY);
      return null;
    }

    const age = now - parsed.savedAt;
    if (age < -MAX_FUTURE_SKEW_MS || age > ACTIVE_SCREEN_TTL_MS) {
      localStorage.removeItem(ACTIVE_SCREEN_STORAGE_KEY);
      return null;
    }

    return {
      version: 1,
      screen: parsed.screen,
      ...(parsed.selectedMode && VALID_GAME_MODES.has(parsed.selectedMode)
        ? { selectedMode: parsed.selectedMode }
        : {}),
      ...(parsed.higherLowerVariant && VALID_HIGHER_LOWER_VARIANTS.has(parsed.higherLowerVariant)
        ? { higherLowerVariant: parsed.higherLowerVariant }
        : {}),
      ...(parsed.profileTab && VALID_PROFILE_TABS.has(parsed.profileTab)
        ? { profileTab: parsed.profileTab }
        : {}),
      ...(parsed.siteInfoPage && VALID_SITE_INFO_PAGES.has(parsed.siteInfoPage)
        ? { siteInfoPage: parsed.siteInfoPage }
        : {}),
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function savePersistedActiveScreen(
  state: Omit<PersistedActiveScreenState, 'version' | 'savedAt'>,
): void {
  if (!isPersistableAppScreen(state.screen)) return;
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: PersistedActiveScreenState = {
      version: 1,
      screen: state.screen,
      ...(state.selectedMode && VALID_GAME_MODES.has(state.selectedMode)
        ? { selectedMode: state.selectedMode }
        : {}),
      ...(state.higherLowerVariant && VALID_HIGHER_LOWER_VARIANTS.has(state.higherLowerVariant)
        ? { higherLowerVariant: state.higherLowerVariant }
        : {}),
      ...(state.profileTab && VALID_PROFILE_TABS.has(state.profileTab)
        ? { profileTab: state.profileTab }
        : {}),
      ...(state.siteInfoPage && VALID_SITE_INFO_PAGES.has(state.siteInfoPage)
        ? { siteInfoPage: state.siteInfoPage }
        : {}),
      savedAt: Date.now(),
    };
    localStorage.setItem(ACTIVE_SCREEN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function clearPersistedActiveScreen(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ACTIVE_SCREEN_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export interface PersistedActiveRoundState {
  version: 1;
  mode: GameMode;
  isDailyMatch: boolean;
  activeDailyDateKey: string;
  questions: MatchQuestion[];
  currentIndex: number;
  records: RoundRecord[];
  runningScore: number;
  matchStreak: number;
  savedAt: number;
}

export function clearActiveRoundState(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ACTIVE_ROUND_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function saveActiveRoundState(
  state: Omit<PersistedActiveRoundState, 'version' | 'savedAt'>,
): void {
  if (!VALID_GAME_MODES.has(state.mode) || !Array.isArray(state.questions) || state.questions.length === 0) {
    return;
  }
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: PersistedActiveRoundState = {
      version: 1,
      mode: state.mode,
      isDailyMatch: Boolean(state.isDailyMatch),
      activeDailyDateKey: state.activeDailyDateKey,
      questions: state.questions,
      currentIndex: state.currentIndex,
      records: Array.isArray(state.records) ? state.records : [],
      runningScore: Number.isFinite(state.runningScore) ? state.runningScore : 0,
      matchStreak: Number.isFinite(state.matchStreak) ? state.matchStreak : 0,
      savedAt: Date.now(),
    };
    localStorage.setItem(ACTIVE_ROUND_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function loadActiveRoundState(params: {
  todayCetDateKey: string;
  isGuest: boolean;
  expectedMode?: GameMode;
  now?: number;
}): PersistedActiveRoundState | null {
  const { todayCetDateKey, isGuest, expectedMode, now = Date.now() } = params;
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ACTIVE_ROUND_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedActiveRoundState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !parsed.mode ||
      !VALID_GAME_MODES.has(parsed.mode) ||
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      !Array.isArray(parsed.questions) ||
      parsed.questions.length === 0 ||
      !Array.isArray(parsed.records) ||
      typeof parsed.currentIndex !== 'number' ||
      !Number.isInteger(parsed.currentIndex)
    ) {
      clearActiveRoundState();
      return null;
    }

    const age = now - parsed.savedAt;
    if (age < -MAX_FUTURE_SKEW_MS || age > ACTIVE_ROUND_TTL_MS) {
      clearActiveRoundState();
      return null;
    }

    if (expectedMode && parsed.mode !== expectedMode) {
      clearActiveRoundState();
      return null;
    }

    if (isGuest && (parsed.mode === 'club_trail' || parsed.mode === 'career_trail')) {
      clearActiveRoundState();
      return null;
    }

    if (parsed.isDailyMatch && parsed.activeDailyDateKey !== todayCetDateKey) {
      clearActiveRoundState();
      return null;
    }

    const allQuestionsValid = parsed.questions.every(
      (q) =>
        Boolean(
          q &&
            typeof q === 'object' &&
            typeof q.id === 'string' &&
            q.id.length > 0 &&
            typeof q.type === 'string' &&
            VALID_GAME_MODES.has(q.type as GameMode),
        ),
    );
    if (!allQuestionsValid) {
      clearActiveRoundState();
      return null;
    }

    if (parsed.records.length >= parsed.questions.length) {
      clearActiveRoundState();
      return null;
    }

    // Advance past a round that was already submitted right before refresh to avoid double-scoring.
    const safeIndex = Math.max(
      0,
      Math.min(
        Math.max(parsed.currentIndex, parsed.records.length),
        parsed.questions.length - 1,
      ),
    );

    return {
      version: 1,
      mode: parsed.mode,
      isDailyMatch: Boolean(parsed.isDailyMatch),
      activeDailyDateKey:
        typeof parsed.activeDailyDateKey === 'string' && parsed.activeDailyDateKey.length > 0
          ? parsed.activeDailyDateKey
          : todayCetDateKey,
      questions: parsed.questions,
      currentIndex: safeIndex,
      records: parsed.records,
      runningScore:
        typeof parsed.runningScore === 'number' && Number.isFinite(parsed.runningScore)
          ? parsed.runningScore
          : 0,
      matchStreak:
        typeof parsed.matchStreak === 'number' && Number.isFinite(parsed.matchStreak)
          ? parsed.matchStreak
          : 0,
      savedAt: parsed.savedAt,
    };
  } catch {
    clearActiveRoundState();
    return null;
  }
}

