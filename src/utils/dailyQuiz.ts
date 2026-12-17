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
  getGuestMemoryValue,
  getUserStoragePrefix,
  isGuestOrUnauthenticated,
  setGuestMemoryValue,
} from './auth';

const DAILY_QUIZ_SUFFIX = 'daily_quiz_v1';
const GUEST_DAILY_QUIZ_LOCK_KEY = 'goalline_guest_daily_quiz_lock_v1';
const GUEST_DAILY_RECORDS_MEM_KEY = 'guest_daily_records';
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

export function loadTodayDailyResult(now: Date = new Date()): DailyQuizResult | null {
  try {
    const todayKey = getCurrentCetDateKey(now);
    const isGuest = isGuestOrUnauthenticated();
    const storageKey = isGuest
      ? GUEST_DAILY_QUIZ_LOCK_KEY
      : `${getUserStoragePrefix()}${DAILY_QUIZ_SUFFIX}`;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyQuizResult> | null;
    if (
      parsed &&
      parsed.dateKey === todayKey &&
      typeof parsed.score === 'number' &&
      typeof parsed.maxScore === 'number' &&
      typeof parsed.correctCount === 'number' &&
      typeof parsed.totalRounds === 'number' &&
      typeof parsed.rank === 'string'
    ) {
      const memRecords = isGuest
        ? getGuestMemoryValue<{ dateKey: string; records: RoundRecord[] }>(
            GUEST_DAILY_RECORDS_MEM_KEY,
          )
        : undefined;
      const records = isGuest
        ? memRecords && memRecords.dateKey === todayKey
          ? memRecords.records
          : undefined
        : Array.isArray(parsed.records)
          ? parsed.records.filter((r) => Boolean(r && r.question && r.grade))
          : undefined;
      return {
        ...(parsed as DailyQuizResult),
        records,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveTodayDailyResult(
  result: Omit<DailyQuizResult, 'dateKey' | 'completedAt'>,
): DailyQuizResult {
  const dateKey = getCurrentCetDateKey();
  const full: DailyQuizResult = {
    ...result,
    dateKey,
    completedAt: new Date().toISOString(),
  };
  try {
    if (isGuestOrUnauthenticated()) {
      // Persist date-keyed completion lock in localStorage so refresh cannot replay Daily Quiz;
      // keep full question breakdown records only in memory for the active guest visit.
      if (full.records) {
        setGuestMemoryValue(GUEST_DAILY_RECORDS_MEM_KEY, { dateKey, records: full.records });
      }
      const { records: _omit, ...lockPayload } = full;
      void _omit;
      localStorage.setItem(GUEST_DAILY_QUIZ_LOCK_KEY, JSON.stringify(lockPayload));
    } else {
      localStorage.setItem(`${getUserStoragePrefix()}${DAILY_QUIZ_SUFFIX}`, JSON.stringify(full));
    }
  } catch {
    // ignore storage errors
  }
  return full;
}

export function clearTodayDailyResult(): void {
  try {
    if (isGuestOrUnauthenticated()) {
      localStorage.removeItem(GUEST_DAILY_QUIZ_LOCK_KEY);
    } else {
      localStorage.removeItem(`${getUserStoragePrefix()}${DAILY_QUIZ_SUFFIX}`);
    }
  } catch {
    // ignore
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
 * Smooth progressive arc (no jarring 30s Rare Call shifts):
 *   Round 1 (Warm-Up): Football Fact Check (untimed True/False)
 *   Round 2 (Squad IQ): Football Knowledge (4-choice)
 *   Round 3 (Stat Duel): Verified Player Stat Comparison
 *   Round 4 (Timeline): Chronology (mid-to-high difficulty)
 *   Round 5 (Main Event): Mystery Club or Career Dossier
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
