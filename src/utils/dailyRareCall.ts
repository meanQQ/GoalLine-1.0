import type { RareCallQuestion, RoundRecord } from '../types/game';
import type { DailyArchiveEntry } from './dailyArchive';
import { getActiveUserId, getPersistedSupabaseUserId } from './auth';
import { getCurrentCetDateKey, getOrCreateDeviceId } from './dailyQuiz';

export const RARE_CALL_DAILY_ROUNDS = 7;
export const RARE_CALL_POINTS_PER_ROUND = 100;
export const RARE_CALL_MAX_SCORE = RARE_CALL_DAILY_ROUNDS * RARE_CALL_POINTS_PER_ROUND;

const RARE_CALL_SESSION_STORAGE_PREFIX = 'goalline_rare_call_daily_v1_';
const MAX_STORED_SESSIONS = 60;

export interface RareCallDailySessionState {
  version: 1;
  ownerKey: string;
  dateKey: string;
  seedKey: string;
  status: 'in_progress' | 'completed';
  attemptLocked: true;
  deck: RareCallQuestion[];
  currentIndex: number;
  records: RoundRecord[];
  runningScore: number;
  matchStreak: number;
  completedEntry?: DailyArchiveEntry;
  updatedAt: string;
}

type RareCallSessionMap = Record<string, RareCallDailySessionState>;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function getRareCallSeedKey(dateKey: string = getCurrentCetDateKey()): string {
  const cleanDate = ISO_DATE_RE.test(dateKey.trim()) ? dateKey.trim() : getCurrentCetDateKey();
  return `rare_call:${cleanDate}`;
}

export function resolveRareCallOwnerKey(explicitUserId?: string | null): string {
  if (explicitUserId && explicitUserId.trim()) {
    return `u_${explicitUserId.trim()}`;
  }
  const activeUid = getActiveUserId();
  if (activeUid && activeUid.trim()) {
    return `u_${activeUid.trim()}`;
  }
  const persistedUid = getPersistedSupabaseUserId();
  if (persistedUid && persistedUid.trim()) {
    return `u_${persistedUid.trim()}`;
  }
  return `d_${getOrCreateDeviceId()}`;
}

function getStorageKey(ownerKey: string): string {
  return `${RARE_CALL_SESSION_STORAGE_PREFIX}${ownerKey}`;
}

function readSessionMap(ownerKey: string): RareCallSessionMap {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(getStorageKey(ownerKey));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as RareCallSessionMap) : {};
  } catch {
    return {};
  }
}

function writeSessionMap(ownerKey: string, map: RareCallSessionMap): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const entries = Object.entries(map);
    if (entries.length > MAX_STORED_SESSIONS) {
      entries.sort((a, b) => {
        const tsA = Date.parse(a[1]?.updatedAt ?? '') || 0;
        const tsB = Date.parse(b[1]?.updatedAt ?? '') || 0;
        return tsB - tsA;
      });
      const trimmed: RareCallSessionMap = {};
      for (const [key, val] of entries.slice(0, MAX_STORED_SESSIONS)) {
        trimmed[key] = val;
      }
      localStorage.setItem(getStorageKey(ownerKey), JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(getStorageKey(ownerKey), JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function isValidRareCallDeck(deck: unknown): deck is RareCallQuestion[] {
  if (!Array.isArray(deck) || deck.length !== RARE_CALL_DAILY_ROUNDS) return false;
  return deck.every(
    (q) =>
      Boolean(
        q &&
          typeof q === 'object' &&
          q.type === 'rare_call' &&
          typeof q.id === 'string' &&
          q.id.length > 0 &&
          typeof q.prompt === 'string' &&
          q.prompt.length > 0 &&
          Array.isArray(q.validAnswers),
      ),
  );
}

function isValidSessionSnapshot(
  raw: unknown,
  dateKey: string,
  expectedSeedKey: string,
): raw is RareCallDailySessionState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Partial<RareCallDailySessionState>;
  if (
    s.version !== 1 ||
    s.dateKey !== dateKey ||
    s.seedKey !== expectedSeedKey ||
    (s.status !== 'in_progress' && s.status !== 'completed') ||
    !isValidRareCallDeck(s.deck) ||
    !Array.isArray(s.records) ||
    typeof s.currentIndex !== 'number' ||
    !Number.isInteger(s.currentIndex)
  ) {
    return false;
  }

  // Ensure every recorded answer aligns with the deterministic deck
  for (let i = 0; i < s.records.length; i += 1) {
    const rec = s.records[i];
    const deckQ = s.deck[i];
    if (
      !rec ||
      typeof rec !== 'object' ||
      !rec.question ||
      !rec.grade ||
      !deckQ ||
      rec.question.id !== deckQ.id
    ) {
      return false;
    }
  }

  if (s.status === 'completed' && !s.completedEntry && s.records.length < s.deck.length) {
    return false;
  }

  return true;
}

function normalizeRareCallRecord(rec: RoundRecord): RoundRecord {
  const g = rec.grade;
  const rawMax = typeof g.maxPoints === 'number' && g.maxPoints > 0 ? g.maxPoints : RARE_CALL_POINTS_PER_ROUND;
  const rawEarned = typeof g.pointsEarned === 'number' && Number.isFinite(g.pointsEarned) ? g.pointsEarned : 0;
  const scaledEarned =
    g.isCorrect
      ? rawMax === RARE_CALL_POINTS_PER_ROUND
        ? Math.max(0, Math.min(RARE_CALL_POINTS_PER_ROUND, Math.round(rawEarned)))
        : Math.max(0, Math.min(RARE_CALL_POINTS_PER_ROUND, Math.round((rawEarned / rawMax) * RARE_CALL_POINTS_PER_ROUND)))
      : 0;

  if (rawMax === RARE_CALL_POINTS_PER_ROUND && scaledEarned === rawEarned) {
    return rec;
  }

  return {
    ...rec,
    grade: {
      ...g,
      maxPoints: RARE_CALL_POINTS_PER_ROUND,
      pointsEarned: scaledEarned,
    },
  };
}

function normalizeRareCallSessionScores(
  records: RoundRecord[],
  fallbackRunningScore: number,
  completedEntry?: DailyArchiveEntry,
): {
  records: RoundRecord[];
  runningScore: number;
  completedEntry?: DailyArchiveEntry;
} {
  const normalizedRecords = records.map(normalizeRareCallRecord);
  const recomputedScore = Math.min(
    RARE_CALL_MAX_SCORE,
    Math.max(
      0,
      normalizedRecords.length > 0
        ? normalizedRecords.reduce((acc, r) => acc + r.grade.pointsEarned, 0)
        : Math.round(Number.isFinite(fallbackRunningScore) ? fallbackRunningScore : 0),
    ),
  );
  const normalizedCompleted = completedEntry
    ? {
        ...completedEntry,
        score: recomputedScore,
        maxScore: RARE_CALL_MAX_SCORE,
        ...(completedEntry.records ? { records: normalizedRecords } : {}),
        compactSummary: `${normalizedRecords.filter((r) => r.grade.isCorrect).length}/${normalizedRecords.length || RARE_CALL_DAILY_ROUNDS} hit · ${recomputedScore.toLocaleString('en-US')} pts`,
      }
    : undefined;

  return {
    records: normalizedRecords,
    runningScore: recomputedScore,
    ...(normalizedCompleted ? { completedEntry: normalizedCompleted } : {}),
  };
}

export function loadRareCallDailySession(
  dateKey: string,
  explicitUserId?: string | null,
): RareCallDailySessionState | null {
  if (!ISO_DATE_RE.test(dateKey.trim())) return null;
  const cleanDate = dateKey.trim();
  const expectedSeedKey = getRareCallSeedKey(cleanDate);
  const ownerKey = resolveRareCallOwnerKey(explicitUserId);
  const map = readSessionMap(ownerKey);
  const candidate = map[cleanDate];
  if (!candidate) return null;

  if (!isValidSessionSnapshot(candidate, cleanDate, expectedSeedKey)) {
    // Drop corrupted or outdated snapshot cleanly
    const next = { ...map };
    delete next[cleanDate];
    writeSessionMap(ownerKey, next);
    return null;
  }

  const safeIndex =
    candidate.status === 'completed'
      ? Math.max(0, candidate.deck.length - 1)
      : Math.max(
          0,
          Math.min(
            Math.max(candidate.currentIndex, candidate.records.length),
            candidate.deck.length - 1,
          ),
        );

  const normalizedScores = normalizeRareCallSessionScores(
    candidate.records,
    candidate.runningScore,
    candidate.completedEntry,
  );

  return {
    ...candidate,
    currentIndex: safeIndex,
    records: normalizedScores.records,
    runningScore: normalizedScores.runningScore,
    ...(normalizedScores.completedEntry
      ? { completedEntry: normalizedScores.completedEntry }
      : {}),
    matchStreak:
      typeof candidate.matchStreak === 'number' && Number.isFinite(candidate.matchStreak)
        ? candidate.matchStreak
        : 0,
  };
}

export function saveRareCallDailySession(
  input: {
    dateKey: string;
    status: 'in_progress' | 'completed';
    deck: RareCallQuestion[];
    currentIndex: number;
    records: RoundRecord[];
    runningScore: number;
    matchStreak: number;
    completedEntry?: DailyArchiveEntry;
  },
  explicitUserId?: string | null,
): RareCallDailySessionState {
  const cleanDate = ISO_DATE_RE.test(input.dateKey.trim())
    ? input.dateKey.trim()
    : getCurrentCetDateKey();
  const seedKey = getRareCallSeedKey(cleanDate);
  const ownerKey = resolveRareCallOwnerKey(explicitUserId);
  const map = readSessionMap(ownerKey);
  const existing = map[cleanDate];

  // Strict one-attempt lock: never downgrade a completed date back to in_progress
  if (
    existing &&
    isValidSessionSnapshot(existing, cleanDate, seedKey) &&
    existing.status === 'completed' &&
    input.status !== 'completed'
  ) {
    return existing;
  }

  const normalizedScores = normalizeRareCallSessionScores(
    input.records,
    input.runningScore,
    input.completedEntry,
  );

  const normalized: RareCallDailySessionState = {
    version: 1,
    ownerKey,
    dateKey: cleanDate,
    seedKey,
    status: input.status,
    attemptLocked: true,
    deck: input.deck,
    currentIndex:
      input.status === 'completed'
        ? Math.max(0, input.deck.length - 1)
        : Math.max(0, Math.min(input.currentIndex, Math.max(0, input.deck.length - 1))),
    records: normalizedScores.records,
    runningScore: normalizedScores.runningScore,
    matchStreak: Number.isFinite(input.matchStreak) ? input.matchStreak : 0,
    ...(normalizedScores.completedEntry
      ? { completedEntry: normalizedScores.completedEntry }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  map[cleanDate] = normalized;
  writeSessionMap(ownerKey, map);
  return normalized;
}

export function loadRareCallArchiveMap(
  explicitUserId?: string | null,
): Record<string, DailyArchiveEntry> {
  const ownerKey = resolveRareCallOwnerKey(explicitUserId);
  const map = readSessionMap(ownerKey);
  const out: Record<string, DailyArchiveEntry> = {};
  for (const [dateKey, session] of Object.entries(map)) {
    if (
      session &&
      session.status === 'completed' &&
      session.completedEntry &&
      session.dateKey === dateKey &&
      session.seedKey === getRareCallSeedKey(dateKey)
    ) {
      out[dateKey] = session.completedEntry;
    }
  }
  return out;
}

export function loadRareCallArchiveEntry(
  dateKey: string,
  explicitUserId?: string | null,
): DailyArchiveEntry | null {
  const session = loadRareCallDailySession(dateKey, explicitUserId);
  if (session?.status === 'completed' && session.completedEntry) {
    return session.completedEntry;
  }
  return null;
}
