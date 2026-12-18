import type {
  GameMode,
  MatchHistoryEntry,
  ModeBestRecord,
  PlayerStats,
  RankTitle,
  RoundRecord,
} from '../types/game';
import {
  getGuestMemoryValue,
  getUserStoragePrefix,
  isGuestOrUnauthenticated,
  setGuestMemoryValue,
} from './auth';

const STATS_SUFFIX = 'player_stats_v1';
const RECENT_PROMPTS_SUFFIX = 'recent_prompts_v1';
const SOUND_KEY = 'goalline_sound_enabled_v1';
const HISTORY_SUFFIX = 'match_history_v1';
const GUEST_STATS_MEM_KEY = 'guest_stats';
const GUEST_PROMPTS_MEM_KEY = 'guest_prompts';
const GUEST_HISTORY_MEM_KEY = 'guest_history';
const MAX_HISTORY_ENTRIES = 10;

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

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SEEN_IDS_SUFFIX_PREFIX = 'seen_ids_v1_';
const GUEST_SEEN_IDS_PREFIX = 'goalline_guest_seen_ids_v1_';

function normalizeSeenModeKey(modeKey: string): string {
  return modeKey.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
}

export function loadSeenQuestionIds(modeKey: string): string[] {
  const cleanKey = normalizeSeenModeKey(modeKey);
  if (isGuestOrUnauthenticated()) {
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

export function saveSeenQuestionIds(modeKey: string, ids: readonly string[]): void {
  const cleanKey = normalizeSeenModeKey(modeKey);
  const deduped = Array.from(new Set(ids.filter((id) => typeof id === 'string' && id.length > 0)));
  if (isGuestOrUnauthenticated()) {
    setGuestMemoryValue(`guest_seen_${cleanKey}`, deduped);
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
 * Selects `count` distinct items from `items` without repeating previously seen IDs
 * until the unseen pool for `modeKey` is exhausted, then cleanly cycles using Fisher-Yates shuffle.
 */
export function pickUnseenWithCycle<T>(params: {
  items: readonly T[];
  count: number;
  modeKey: string;
  getId: (item: T) => string;
}): T[] {
  const { items, count, modeKey, getId } = params;
  if (items.length === 0 || count <= 0) return [];

  const targetCount = Math.min(count, items.length);
  const seenSet = new Set(loadSeenQuestionIds(modeKey));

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
    saveSeenQuestionIds(modeKey, [...seenSet, ...picked.map(getId)]);
    return picked;
  }

  // Pool exhausted (or fewer unseen than required): consume remaining unseen,
  // fill the rest from shuffled seen items, and start the next cycle cleanly.
  const pickedUnseen = fisherYatesShuffle(unseen);
  const needed = targetCount - pickedUnseen.length;
  const overflow = fisherYatesShuffle(seen).slice(0, needed);
  const picked = fisherYatesShuffle([...pickedUnseen, ...overflow]);
  saveSeenQuestionIds(modeKey, picked.map(getId));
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
  const correctCount = records.filter((r) => r.grade.isCorrect).length;
  const isDaily = Boolean(options?.isDailyMatch);
  const modeTitle = isDaily ? 'Daily Quiz' : MODE_LABELS[mode];
  const grid = records
    .map((r) => {
      if (r.grade.isCorrect) return '🟩';
      if (r.grade.isPartial) return '🟨';
      return '🟥';
    })
    .join('');

  const formattedScore = totalScore.toLocaleString('en-US');
  const formattedMax = maxScore.toLocaleString('en-US');

  const summaryLine =
    (mode === 'rare_call' || isDaily) && typeof options?.percentile === 'number'
      ? `I scored ${formattedScore}/${formattedMax} pts (Ahead of ${options.percentile}% of players!)`
      : `I scored ${formattedScore}/${formattedMax} pts (${correctCount}/${records.length})`;

  const resolvedUrl =
    options?.shareUrl ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const ctaLine = resolvedUrl
    ? `Can you beat my score? Play now: ${resolvedUrl}`
    : 'Can you beat my score on GoalLine?';

  return [
    `GoalLine — ${modeTitle}`,
    summaryLine,
    `${grid} · ${rank}`,
    ctaLine,
  ].join('\n');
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
