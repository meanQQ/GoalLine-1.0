import {
  CURATED_CAREER_TRAIL,
  CURATED_CHRONOLOGY,
  CURATED_CLUB_TRAIL,
  CURATED_TRUE_FALSE,
} from '../data/curatedPool';
import {
  DAILY_QUIZ_KNOWLEDGE_BANK,
  buildDailyStatComparisonQuestion,
} from '../data/dailyQuizBank';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  ChronologyQuestion,
  FootballIqQuestion,
  MatchQuestion,
  RankTitle,
  RoundRecord,
} from '../types/game';
import {
  createDateSeededPrng,
  deterministicShuffle,
  pickSingleFromCycle,
} from './dailyArchive';
import {
  getActiveUserId,
  getGuestMemoryValue,
  getPersistedSupabaseUserId,
  getUserStoragePrefix,
  isGuestOrUnauthenticated,
  setGuestMemoryValue,
} from './auth';

const DAILY_QUIZ_SUFFIX = 'daily_quiz_v1';
const GUEST_DAILY_QUIZ_LOCK_KEY = 'goalline_guest_daily_quiz_lock_v1';
const GUEST_DAILY_RECORDS_MEM_KEY = 'guest_daily_records';
const DEVICE_ID_STORAGE_KEY = 'goalline_device_id_v1';
const DAILY_QUIZ_STATE_PREFIX = 'goalline_daily_quiz_state_v1_';
const CET_TIMEZONE = 'Europe/Berlin';

export interface DailyQuizResult {
  dateKey: string; // YYYY-MM-DD in Europe/Berlin
  score: number;
  maxScore: number;
  correctCount: number;
  totalRounds: number;
  roundStates?: Array<'correct' | 'partial' | 'miss'>;
  rank: RankTitle;
  completedAt: string;
  records?: RoundRecord[];
}

export interface DailyQuizSessionState {
  version: 1;
  ownerKey: string;
  userId: string | null;
  dateKey: string;
  puzzleId: string;
  status: 'in_progress' | 'completed';
  attemptLocked: true;
  deck: MatchQuestion[];
  currentIndex: number;
  records: RoundRecord[];
  runningScore: number;
  matchStreak: number;
  completedResult?: DailyQuizResult;
  updatedAt: string;
}

let dailyQuizRemoteWarned = false;

function getBerlinParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: CET_TIMEZONE,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

export function getCurrentCetDateKey(now: Date = new Date()): string {
  const { year, month, day } = getBerlinParts(now);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getDailyQuizPuzzleId(dateKey: string = getCurrentCetDateKey()): string {
  return `daily-quiz-${dateKey}`;
}

export function getMsUntilNextCetMidnight(now: Date = new Date()): number {
  const { hour, minute, second } = getBerlinParts(now);
  const secondsElapsedToday = hour * 3600 + minute * 60 + second;
  const secondsRemaining = Math.max(0, 86400 - secondsElapsedToday);
  const msOffset = now.getMilliseconds();
  return Math.max(0, secondsRemaining * 1000 - msOffset);
}

export function formatCetCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function getOrCreateDeviceId(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (existing && existing.trim().length >= 8) {
        return existing.trim();
      }
      const generated =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
      return generated;
    }
  } catch {
    // ignore storage access issues
  }
  return 'default-device';
}

export function resolveDailyQuizUserId(explicitUserId?: string | null): string | null {
  if (explicitUserId && explicitUserId.trim()) return explicitUserId.trim();
  const active = getActiveUserId();
  if (active && active.trim()) return active.trim();
  const persisted = getPersistedSupabaseUserId();
  if (persisted && persisted.trim()) return persisted.trim();
  return null;
}

export function getDailyQuizOwnerKey(explicitUserId?: string | null): string {
  const userId = resolveDailyQuizUserId(explicitUserId);
  if (userId) return `u_${userId}`;
  return `d_${getOrCreateDeviceId()}`;
}

export function getDailyQuizStateStorageKey(
  dateKey: string = getCurrentCetDateKey(),
  explicitUserId?: string | null,
): string {
  return `${DAILY_QUIZ_STATE_PREFIX}${getDailyQuizOwnerKey(explicitUserId)}_${dateKey}`;
}

function isValidRoundRecord(value: unknown): value is RoundRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<RoundRecord>;
  return Boolean(
    typeof r.roundIndex === 'number' &&
      r.question &&
      typeof r.question === 'object' &&
      typeof r.question.id === 'string' &&
      r.grade &&
      typeof r.grade === 'object' &&
      typeof r.grade.pointsEarned === 'number',
  );
}

function isValidDailyResult(value: unknown, expectedDateKey: string): value is DailyQuizResult {
  if (!value || typeof value !== 'object') return false;
  const parsed = value as Partial<DailyQuizResult>;
  return Boolean(
    parsed.dateKey === expectedDateKey &&
      typeof parsed.score === 'number' &&
      Number.isFinite(parsed.score) &&
      typeof parsed.maxScore === 'number' &&
      Number.isFinite(parsed.maxScore) &&
      typeof parsed.correctCount === 'number' &&
      Number.isFinite(parsed.correctCount) &&
      typeof parsed.totalRounds === 'number' &&
      Number.isFinite(parsed.totalRounds) &&
      typeof parsed.rank === 'string',
  );
}

function readLegacyDailyResultForDate(
  dateKey: string,
  explicitUserId?: string | null,
): DailyQuizResult | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const userId = resolveDailyQuizUserId(explicitUserId);
    const isGuest = !userId;
    const storageKey = isGuest
      ? GUEST_DAILY_QUIZ_LOCK_KEY
      : `goalline_u_${userId}_${DAILY_QUIZ_SUFFIX}`;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidDailyResult(parsed, dateKey)) return null;
    const memRecords = isGuest
      ? getGuestMemoryValue<{ dateKey: string; records: RoundRecord[] }>(
          GUEST_DAILY_RECORDS_MEM_KEY,
        )
      : undefined;
    const records = Array.isArray(parsed.records)
      ? parsed.records.filter(isValidRoundRecord)
      : isGuest && memRecords && memRecords.dateKey === dateKey
        ? memRecords.records.filter(isValidRoundRecord)
        : undefined;
    return {
      ...parsed,
      records,
    };
  } catch {
    return null;
  }
}

export function loadDailyQuizSession(
  dateKey: string = getCurrentCetDateKey(),
  explicitUserId?: string | null,
): DailyQuizSessionState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const ownerKey = getDailyQuizOwnerKey(explicitUserId);
    const userId = resolveDailyQuizUserId(explicitUserId);
    const expectedPuzzleId = getDailyQuizPuzzleId(dateKey);
    const storageKey = `${DAILY_QUIZ_STATE_PREFIX}${ownerKey}_${dateKey}`;
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuizSessionState> | null;
      if (
        parsed &&
        typeof parsed === 'object' &&
        parsed.version === 1 &&
        parsed.dateKey === dateKey &&
        parsed.puzzleId === expectedPuzzleId &&
        parsed.attemptLocked === true &&
        (parsed.status === 'in_progress' || parsed.status === 'completed') &&
        Array.isArray(parsed.deck) &&
        parsed.deck.length > 0 &&
        Array.isArray(parsed.records)
      ) {
        const cleanRecords = parsed.records.filter(isValidRoundRecord);
        const safeCompletedResult = isValidDailyResult(parsed.completedResult, dateKey)
          ? {
              ...parsed.completedResult,
              records: Array.isArray(parsed.completedResult.records)
                ? parsed.completedResult.records.filter(isValidRoundRecord)
                : cleanRecords.length > 0
                  ? cleanRecords
                  : undefined,
            }
          : undefined;
        const effectiveStatus: 'in_progress' | 'completed' =
          parsed.status === 'completed' || cleanRecords.length >= parsed.deck.length
            ? 'completed'
            : 'in_progress';
        const safeIndex =
          effectiveStatus === 'completed'
            ? parsed.deck.length - 1
            : Math.max(
                0,
                Math.min(
                  Math.max(
                    typeof parsed.currentIndex === 'number' && Number.isInteger(parsed.currentIndex)
                      ? parsed.currentIndex
                      : 0,
                    cleanRecords.length,
                  ),
                  parsed.deck.length - 1,
                ),
              );
        return {
          version: 1,
          ownerKey,
          userId,
          dateKey,
          puzzleId: expectedPuzzleId,
          status: effectiveStatus,
          attemptLocked: true,
          deck: parsed.deck,
          currentIndex: safeIndex,
          records: cleanRecords,
          runningScore:
            typeof parsed.runningScore === 'number' && Number.isFinite(parsed.runningScore)
              ? parsed.runningScore
              : cleanRecords.reduce((sum, r) => sum + r.grade.pointsEarned, 0),
          matchStreak:
            typeof parsed.matchStreak === 'number' && Number.isFinite(parsed.matchStreak)
              ? Math.max(0, Math.round(parsed.matchStreak))
              : 0,
          ...(safeCompletedResult ? { completedResult: safeCompletedResult } : {}),
          updatedAt:
            typeof parsed.updatedAt === 'string' && parsed.updatedAt
              ? parsed.updatedAt
              : new Date().toISOString(),
        };
      }
    }

    // Backwards-compatible migration from legacy completed lock so users who already finished today stay locked.
    const legacy = readLegacyDailyResultForDate(dateKey, explicitUserId);
    if (legacy) {
      const legacyRecords = Array.isArray(legacy.records) ? legacy.records : [];
      const deck =
        legacyRecords.length > 0
          ? legacyRecords.map((r) => r.question)
          : buildDailyQuizDeck(dateKey);
      return {
        version: 1,
        ownerKey,
        userId,
        dateKey,
        puzzleId: expectedPuzzleId,
        status: 'completed',
        attemptLocked: true,
        deck,
        currentIndex: Math.max(0, deck.length - 1),
        records: legacyRecords,
        runningScore: legacy.score,
        matchStreak: 0,
        completedResult: legacy,
        updatedAt: legacy.completedAt || new Date().toISOString(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function saveDailyQuizSession(
  input: Omit<
    DailyQuizSessionState,
    'version' | 'ownerKey' | 'userId' | 'puzzleId' | 'attemptLocked' | 'updatedAt'
  >,
  explicitUserId?: string | null,
): DailyQuizSessionState {
  const userId = resolveDailyQuizUserId(explicitUserId);
  const ownerKey = getDailyQuizOwnerKey(explicitUserId);
  const puzzleId = getDailyQuizPuzzleId(input.dateKey);
  const existing = loadDailyQuizSession(input.dateKey, explicitUserId);

  // Strict resume-only invariant: never downgrade a completed attempt or shrink recorded answers.
  if (existing?.status === 'completed' && input.status !== 'completed') {
    return existing;
  }

  const nextRecords =
    existing && existing.records.length > input.records.length
      ? existing.records
      : input.records;

  const full: DailyQuizSessionState = {
    version: 1,
    ownerKey,
    userId,
    dateKey: input.dateKey,
    puzzleId,
    status: existing?.status === 'completed' ? 'completed' : input.status,
    attemptLocked: true,
    deck: input.deck.length > 0 ? input.deck : existing?.deck ?? buildDailyQuizDeck(input.dateKey),
    currentIndex: Math.max(
      0,
      Math.min(
        Math.max(input.currentIndex, nextRecords.length >= input.deck.length ? input.deck.length - 1 : nextRecords.length),
        Math.max(0, input.deck.length - 1),
      ),
    ),
    records: nextRecords,
    runningScore: Number.isFinite(input.runningScore) ? input.runningScore : 0,
    matchStreak: Number.isFinite(input.matchStreak) ? Math.max(0, Math.round(input.matchStreak)) : 0,
    completedResult: input.completedResult ?? existing?.completedResult,
    updatedAt: new Date().toISOString(),
  };

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        `${DAILY_QUIZ_STATE_PREFIX}${ownerKey}_${input.dateKey}`,
        JSON.stringify(full),
      );

      if (full.status === 'completed' && full.completedResult) {
        if (!userId) {
          if (full.completedResult.records) {
            setGuestMemoryValue(GUEST_DAILY_RECORDS_MEM_KEY, {
              dateKey: full.dateKey,
              records: full.completedResult.records,
            });
          }
          localStorage.setItem(
            GUEST_DAILY_QUIZ_LOCK_KEY,
            JSON.stringify(full.completedResult),
          );
        } else {
          localStorage.setItem(
            `goalline_u_${userId}_${DAILY_QUIZ_SUFFIX}`,
            JSON.stringify(full.completedResult),
          );
        }
      }
    }
  } catch {
    // ignore storage quota errors
  }

  return full;
}

export function loadTodayDailyResult(
  now: Date = new Date(),
  explicitUserId?: string | null,
): DailyQuizResult | null {
  const todayKey = getCurrentCetDateKey(now);
  const session = loadDailyQuizSession(todayKey, explicitUserId);
  if (session?.status === 'completed' && session.completedResult) {
    return session.completedResult;
  }
  return readLegacyDailyResultForDate(todayKey, explicitUserId);
}

export function saveTodayDailyResult(
  result: Omit<DailyQuizResult, 'dateKey' | 'completedAt'>,
  explicitUserId?: string | null,
): DailyQuizResult {
  const dateKey = getCurrentCetDateKey();
  const full: DailyQuizResult = {
    ...result,
    dateKey,
    completedAt: new Date().toISOString(),
  };

  const existing = loadDailyQuizSession(dateKey, explicitUserId);
  const records = Array.isArray(full.records)
    ? full.records
    : existing?.records ?? [];
  const deck =
    existing?.deck && existing.deck.length > 0
      ? existing.deck
      : records.length > 0
        ? records.map((r) => r.question)
        : buildDailyQuizDeck(dateKey);

  const savedSession = saveDailyQuizSession(
    {
      dateKey,
      status: 'completed',
      deck,
      currentIndex: Math.max(0, deck.length - 1),
      records,
      runningScore: full.score,
      matchStreak: existing?.matchStreak ?? 0,
      completedResult: full,
    },
    explicitUserId,
  );

  void syncDailyQuizSessionToSupabase(savedSession);

  try {
    if (isGuestOrUnauthenticated() && !resolveDailyQuizUserId(explicitUserId)) {
      if (full.records) {
        setGuestMemoryValue(GUEST_DAILY_RECORDS_MEM_KEY, { dateKey, records: full.records });
      }
      localStorage.setItem(GUEST_DAILY_QUIZ_LOCK_KEY, JSON.stringify(full));
    } else {
      localStorage.setItem(`${getUserStoragePrefix()}${DAILY_QUIZ_SUFFIX}`, JSON.stringify(full));
    }
  } catch {
    // ignore storage errors
  }
  return full;
}

/**
 * Strict resume-only guard: never clears the current day's locked Daily Quiz attempt.
 */
export function clearTodayDailyResult(): void {
  // Intentionally a no-op so today's Daily Quiz attempt cannot be reset or bypassed.
}

/**
 * Best-effort sync of Daily Quiz progress/completion to Supabase `public.daily_quiz_attempts`.
 * Gracefully degrades to localStorage lock if the remote table/RPC is not yet provisioned.
 */
export async function syncDailyQuizSessionToSupabase(
  session: DailyQuizSessionState,
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase || !session.userId) return false;
  try {
    const {
      data: { session: sbSession },
    } = await supabase.auth.getSession();
    const verifiedUid = sbSession?.user?.id;
    if (!verifiedUid || verifiedUid !== session.userId) {
      return false;
    }

    const payload = {
      user_id: verifiedUid,
      date_key: session.dateKey,
      puzzle_id: session.puzzleId,
      status: session.status,
      current_index: session.currentIndex,
      score: session.completedResult?.score ?? session.runningScore,
      max_score: session.completedResult?.maxScore ?? 1000,
      correct_count:
        session.completedResult?.correctCount ??
        session.records.filter((r) => r.grade.isCorrect).length,
      total_rounds: session.completedResult?.totalRounds ?? session.deck.length,
      records: session.records,
      completed_at:
        session.status === 'completed'
          ? session.completedResult?.completedAt ?? new Date().toISOString()
          : null,
      updated_at: session.updatedAt,
    };

    const { error } = await supabase
      .from('daily_quiz_attempts')
      .upsert(payload, { onConflict: 'user_id,date_key' });

    if (error) {
      if (!dailyQuizRemoteWarned) {
        dailyQuizRemoteWarned = true;
        console.warn('[GoalLine:DailyQuiz] Supabase sync skipped:', {
          code: error.code,
          message: error.message,
        });
      }
      return false;
    }
    return true;
  } catch (err) {
    if (!dailyQuizRemoteWarned) {
      dailyQuizRemoteWarned = true;
      console.warn('[GoalLine:DailyQuiz] Supabase sync error:', err);
    }
    return false;
  }
}

export async function fetchDailyQuizSessionFromSupabase(
  userId: string,
  dateKey: string = getCurrentCetDateKey(),
): Promise<DailyQuizSessionState | null> {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  try {
    const {
      data: { session: sbSession },
    } = await supabase.auth.getSession();
    if (!sbSession?.user?.id || sbSession.user.id !== userId) {
      return null;
    }

    const { data, error } = await supabase
      .from('daily_quiz_attempts')
      .select(
        'user_id, date_key, puzzle_id, status, current_index, score, max_score, correct_count, total_rounds, records, completed_at, updated_at',
      )
      .eq('user_id', userId)
      .eq('date_key', dateKey)
      .maybeSingle();

    if (error) {
      if (!dailyQuizRemoteWarned) {
        dailyQuizRemoteWarned = true;
        console.warn('[GoalLine:DailyQuiz] Supabase fetch skipped:', {
          code: error.code,
          message: error.message,
        });
      }
      return null;
    }
    if (!data) return null;

    const row = data as {
      date_key: string;
      puzzle_id?: string | null;
      status?: string | null;
      current_index?: number | null;
      score?: number | null;
      max_score?: number | null;
      correct_count?: number | null;
      total_rounds?: number | null;
      records?: unknown;
      completed_at?: string | null;
      updated_at?: string | null;
    };

    const records = Array.isArray(row.records)
      ? row.records.filter(isValidRoundRecord)
      : [];
    const deck =
      records.length > 0 && row.status === 'completed'
        ? records.map((r) => r.question)
        : buildDailyQuizDeck(dateKey);
    const totalRounds =
      typeof row.total_rounds === 'number' && row.total_rounds > 0
        ? row.total_rounds
        : deck.length;
    const score = typeof row.score === 'number' && Number.isFinite(row.score) ? row.score : 0;
    const maxScore =
      typeof row.max_score === 'number' && Number.isFinite(row.max_score) ? row.max_score : 1000;
    const correctCount =
      typeof row.correct_count === 'number' && Number.isFinite(row.correct_count)
        ? row.correct_count
        : records.filter((r) => r.grade.isCorrect).length;
    const isCompleted = row.status === 'completed' || records.length >= deck.length;
    const pct = maxScore > 0 ? score / maxScore : 0;
    const derivedRank: RankTitle =
      pct >= 0.78
        ? 'Touchline Legend'
        : pct >= 0.6
          ? 'First-Team Pundit'
          : pct >= 0.42
            ? 'Tactical Analyst'
            : pct >= 0.24
              ? 'Academy Prospect'
              : 'Sunday League';

    const completedResult: DailyQuizResult | undefined = isCompleted
      ? {
          dateKey,
          score,
          maxScore,
          correctCount,
          totalRounds,
          roundStates: records.map((r) =>
            r.grade.isCorrect ? 'correct' : r.grade.isPartial ? 'partial' : 'miss',
          ),
          rank: derivedRank,
          completedAt: row.completed_at || new Date().toISOString(),
          records: records.length > 0 ? records : undefined,
        }
      : undefined;

    return saveDailyQuizSession(
      {
        dateKey,
        status: isCompleted ? 'completed' : 'in_progress',
        deck,
        currentIndex: isCompleted
          ? Math.max(0, deck.length - 1)
          : Math.max(
              0,
              Math.min(
                Math.max(row.current_index ?? 0, records.length),
                Math.max(0, deck.length - 1),
              ),
            ),
        records,
        runningScore: score,
        matchStreak: 0,
        completedResult,
      },
      userId,
    );
  } catch {
    return null;
  }
}

function deterministicShuffleChronology(
  q: ChronologyQuestion,
  rand: () => number,
): ChronologyQuestion {
  const sorted = [...q.items].sort((a, b) => a.year - b.year);
  const shuffled = deterministicShuffle(q.items, rand);
  if (shuffled.every((item, idx) => item.id === sorted[idx].id) && shuffled.length > 1) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return { ...q, items: shuffled };
}

function deterministicShuffleKnowledgeOptions(
  q: FootballIqQuestion,
  rand: () => number,
): FootballIqQuestion {
  const correctText = q.options[q.correctIndex];
  const shuffledOptions = deterministicShuffle(q.options, rand);
  const nextCorrectIndex = Math.max(0, shuffledOptions.indexOf(correctText));
  return {
    ...q,
    options: shuffledOptions,
    correctIndex: nextCorrectIndex,
  };
}

/**
 * Deterministically builds today's cohesive 5-round Daily Quiz for a YYYY-MM-DD CET date.
 */
export function buildDailyQuizDeck(dateKey: string = getCurrentCetDateKey()): MatchQuestion[] {
  const rand = createDateSeededPrng('daily-quiz-v2', dateKey);

  // Stage 1: Warm-Up Fact Check (True/False)
  const sortedTf = [...CURATED_TRUE_FALSE].sort((a, b) => a.id.localeCompare(b.id));
  const tfPick = pickSingleFromCycle(sortedTf, 'daily-quiz-tf', dateKey, (q) => q.id);

  // Stage 2: Football Knowledge (4-choice)
  const sortedIq = [...DAILY_QUIZ_KNOWLEDGE_BANK].sort((a, b) => a.id.localeCompare(b.id));
  const iqRaw = pickSingleFromCycle(sortedIq, 'daily-quiz-iq', dateKey, (q) => q.id);
  const iqPick = deterministicShuffleKnowledgeOptions(iqRaw, rand);

  // Stage 3: Head-to-Head Stat Comparison from verified SHARED_PLAYERS_POOL
  const statPick = buildDailyStatComparisonQuestion(dateKey, rand);

  // Stage 4: Timeline / Chronology (prefer medium-to-challenging eras for Round 4 progression)
  const sortedChron = [...CURATED_CHRONOLOGY].sort((a, b) => a.id.localeCompare(b.id));
  const tougherChron = sortedChron.filter((q) => (q.difficulty ?? 2) >= 2);
  const chronPool = tougherChron.length >= 20 ? tougherChron : sortedChron;
  const chronRaw = pickSingleFromCycle(chronPool, 'daily-quiz-chron', dateKey, (q) => q.id);
  const chronPick = deterministicShuffleChronology(chronRaw, rand);

  // Stage 5: Main Event Dossier (Club Trail or Career Trail)
  const useClubTrail = rand() < 0.5;
  const trailPick = useClubTrail
    ? pickSingleFromCycle(
        [...CURATED_CLUB_TRAIL].sort((a, b) => a.id.localeCompare(b.id)),
        'daily-quiz-club',
        dateKey,
        (q) => q.id,
      )
    : pickSingleFromCycle(
        [...CURATED_CAREER_TRAIL].sort((a, b) => a.id.localeCompare(b.id)),
        'daily-quiz-career',
        dateKey,
        (q) => q.id,
      );

  return [
    { ...tfPick, id: `daily-${dateKey}-1` },
    { ...iqPick, id: `daily-${dateKey}-2` },
    statPick,
    { ...chronPick, id: `daily-${dateKey}-4` },
    { ...trailPick, id: `daily-${dateKey}-5` },
  ];
}
