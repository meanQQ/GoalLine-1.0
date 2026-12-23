import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { GameMode, MatchHistoryEntry, RankTitle, RoundRecord } from '../types/game';
import { MODE_LABELS, computeRankTitle, loadMatchHistory } from './storage';

export interface PlayedPerformancePoint {
  id: string;
  completedAt: string;
  timestampMs: number;
  dateKey: string;
  mode: GameMode | 'daily_quiz';
  label: string;
  score: number;
  maxScore: number;
  normalizedScore: number;
  correctCount: number;
  totalRounds: number;
  rank: RankTitle;
  source: 'supabase' | 'local' | 'current';
  isCurrentMatch?: boolean;
}

export interface ActualPerformanceSummary {
  count: number;
  avgNormalized: number;
  bestNormalized: number;
  latestNormalized: number;
  avgRaw: number;
  bestRaw: number;
}

export interface CurrentMatchSnapshot {
  id?: string;
  mode: GameMode;
  isDailyMatch: boolean;
  dateKey: string;
  completedAt?: string;
  score: number;
  maxScore: number;
  records: RoundRecord[];
  rank: RankTitle;
}

interface SupabaseDailyAttemptRow {
  user_id?: string | null;
  date_key?: string | null;
  status?: string | null;
  score?: number | null;
  max_score?: number | null;
  correct_count?: number | null;
  total_rounds?: number | null;
  completed_at?: string | null;
}

let remotePerfWarned = false;

const SUPPORTED_MODES = new Set<GameMode>([
  'chronology',
  'rare_call',
  'true_false',
  'club_trail',
  'career_trail',
]);

function normalizeScoreTo1000(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) return 0;
  return Math.max(0, Math.min(1000, Math.round((score / maxScore) * 1000)));
}

function getDateKeyFromIso(iso: string, fallback?: string): string {
  if (fallback && /^\d{4}-\d{2}-\d{2}$/.test(fallback)) return fallback;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return fallback ?? '';
  return parsed.toISOString().slice(0, 10);
}

function isValidPlayedPoint(
  score: unknown,
  maxScore: unknown,
  completedAt: unknown,
): { ok: true; score: number; maxScore: number; timestampMs: number; iso: string } | { ok: false } {
  if (
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    score < 0 ||
    typeof maxScore !== 'number' ||
    !Number.isFinite(maxScore) ||
    maxScore <= 0 ||
    typeof completedAt !== 'string' ||
    !completedAt.trim()
  ) {
    return { ok: false };
  }
  const timestampMs = Date.parse(completedAt);
  if (!Number.isFinite(timestampMs)) {
    return { ok: false };
  }
  return { ok: true, score, maxScore, timestampMs, iso: completedAt };
}

/**
 * Fetches fresh completed Daily Quiz attempts from Supabase for the authenticated user.
 * Gracefully falls back to an empty array when offline, signed out, or if the table is unavailable.
 */
export async function fetchFreshPlayedPerformancesFromSupabase(): Promise<PlayedPerformancePoint[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return [];

    const { data, error } = await supabase
      .from('daily_quiz_attempts')
      .select('user_id, date_key, status, score, max_score, correct_count, total_rounds, completed_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: true })
      .limit(60);

    if (error) {
      if (!remotePerfWarned) {
        remotePerfWarned = true;
        console.warn('[GoalLine:StatsChart] Supabase completed performances fetch skipped:', {
          code: error.code,
          message: error.message,
        });
      }
      return [];
    }

    if (!Array.isArray(data)) return [];

    const points: PlayedPerformancePoint[] = [];
    for (const raw of data as SupabaseDailyAttemptRow[]) {
      if (raw.status !== 'completed') continue;
      const valid = isValidPlayedPoint(raw.score, raw.max_score, raw.completed_at);
      if (!valid.ok) continue;
      const dateKey = getDateKeyFromIso(valid.iso, raw.date_key ?? undefined);
      const totalRounds =
        typeof raw.total_rounds === 'number' && Number.isFinite(raw.total_rounds) && raw.total_rounds > 0
          ? Math.round(raw.total_rounds)
          : 5;
      const correctCount =
        typeof raw.correct_count === 'number' && Number.isFinite(raw.correct_count) && raw.correct_count >= 0
          ? Math.min(totalRounds, Math.round(raw.correct_count))
          : 0;

      points.push({
        id: `daily:${dateKey || valid.iso}`,
        completedAt: valid.iso,
        timestampMs: valid.timestampMs,
        dateKey,
        mode: 'daily_quiz',
        label: 'Daily Quiz',
        score: valid.score,
        maxScore: valid.maxScore,
        normalizedScore: normalizeScoreTo1000(valid.score, valid.maxScore),
        correctCount,
        totalRounds,
        rank: computeRankTitle(valid.score, valid.maxScore),
        source: 'supabase',
      });
    }

    return points;
  } catch (err) {
    if (!remotePerfWarned) {
      remotePerfWarned = true;
      console.warn('[GoalLine:StatsChart] Supabase fetch error (using local fallback):', err);
    }
    return [];
  }
}

function mapHistoryEntryToPoint(entry: MatchHistoryEntry): PlayedPerformancePoint | null {
  if (
    entry.mode === 'mystery_player' ||
    entry.mode === 'transfer_chain' ||
    entry.mode === 'higher_lower'
  ) {
    return null;
  }
  if (!SUPPORTED_MODES.has(entry.mode)) return null;

  const valid = isValidPlayedPoint(entry.totalScore, entry.maxPossibleScore, entry.completedAt);
  if (!valid.ok) return null;

  const totalRounds = Array.isArray(entry.records) ? entry.records.length : 0;
  if (totalRounds <= 0) return null;

  const correctCount = entry.records.filter((r) => r.grade?.isCorrect).length;
  const dateKey = getDateKeyFromIso(valid.iso, entry.cetDateKey);
  const resolvedMode: GameMode | 'daily_quiz' = entry.isDailyMatch ? 'daily_quiz' : entry.mode;
  const id = entry.isDailyMatch ? `daily:${dateKey || entry.id}` : entry.id;

  return {
    id,
    completedAt: valid.iso,
    timestampMs: valid.timestampMs,
    dateKey,
    mode: resolvedMode,
    label: entry.isDailyMatch ? 'Daily Quiz' : MODE_LABELS[entry.mode],
    score: valid.score,
    maxScore: valid.maxScore,
    normalizedScore: normalizeScoreTo1000(valid.score, valid.maxScore),
    correctCount,
    totalRounds,
    rank: entry.rank || computeRankTitle(valid.score, valid.maxScore),
    source: 'local',
  };
}

/**
 * Merges actual completed match records from local history, fresh Supabase rows,
 * and the current match summary, strictly deduplicating and sorting chronologically.
 * No predictions, projections, or simulated series are ever added.
 */
export function buildPlayedPerformanceSeries(params: {
  localHistory?: MatchHistoryEntry[];
  remotePoints?: PlayedPerformancePoint[];
  currentMatch?: CurrentMatchSnapshot | null;
  scope: 'mode' | 'all';
  targetMode: GameMode | 'daily_quiz';
  maxPoints?: number;
}): PlayedPerformancePoint[] {
  const {
    localHistory = loadMatchHistory(),
    remotePoints = [],
    currentMatch = null,
    scope,
    targetMode,
    maxPoints = 30,
  } = params;

  const mergedById = new Map<string, PlayedPerformancePoint>();

  // 1) Local completed history (base / offline fallback)
  for (const entry of localHistory) {
    const pt = mapHistoryEntryToPoint(entry);
    if (!pt) continue;
    mergedById.set(pt.id, pt);
  }

  // 2) Fresh Supabase completed rows take precedence for synced records
  for (const remotePt of remotePoints) {
    if (!isValidPlayedPoint(remotePt.score, remotePt.maxScore, remotePt.completedAt).ok) {
      continue;
    }
    const existing = mergedById.get(remotePt.id);
    if (existing) {
      mergedById.set(remotePt.id, {
        ...existing,
        ...remotePt,
        source: 'supabase',
      });
    } else {
      mergedById.set(remotePt.id, remotePt);
    }
  }

  // 3) Tag or insert the current completed match without duplicating a saved history entry
  if (currentMatch && currentMatch.records.length > 0 && currentMatch.maxScore > 0) {
    const resolvedMode: GameMode | 'daily_quiz' = currentMatch.isDailyMatch
      ? 'daily_quiz'
      : currentMatch.mode;
    const currentId = currentMatch.isDailyMatch
      ? `daily:${currentMatch.dateKey}`
      : currentMatch.id || `current-${resolvedMode}-${currentMatch.dateKey}`;
    const existing = mergedById.get(currentId);

    if (existing) {
      mergedById.set(currentId, { ...existing, isCurrentMatch: true });
    } else {
      // Avoid duplicating if the latest local entry matches mode, score, and is very recent
      const nowMs = currentMatch.completedAt
        ? Date.parse(currentMatch.completedAt)
        : Date.now();
      let matchedExistingKey: string | null = null;
      for (const [k, pt] of mergedById.entries()) {
        if (
          pt.mode === resolvedMode &&
          pt.score === currentMatch.score &&
          pt.maxScore === currentMatch.maxScore &&
          Math.abs(pt.timestampMs - nowMs) < 120_000
        ) {
          matchedExistingKey = k;
          break;
        }
      }

      if (matchedExistingKey) {
        const matched = mergedById.get(matchedExistingKey)!;
        mergedById.set(matchedExistingKey, { ...matched, isCurrentMatch: true });
      } else {
        const iso = currentMatch.completedAt || new Date().toISOString();
        const ts = Date.parse(iso);
        mergedById.set(currentId, {
          id: currentId,
          completedAt: iso,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          dateKey: currentMatch.dateKey,
          mode: resolvedMode,
          label: currentMatch.isDailyMatch ? 'Daily Quiz' : MODE_LABELS[currentMatch.mode],
          score: currentMatch.score,
          maxScore: currentMatch.maxScore,
          normalizedScore: normalizeScoreTo1000(currentMatch.score, currentMatch.maxScore),
          correctCount: currentMatch.records.filter((r) => r.grade?.isCorrect).length,
          totalRounds: currentMatch.records.length,
          rank: currentMatch.rank,
          source: 'current',
          isCurrentMatch: true,
        });
      }
    }
  }

  const allPoints = Array.from(mergedById.values());
  const filtered =
    scope === 'all' ? allPoints : allPoints.filter((pt) => pt.mode === targetMode);

  // Strictly chronological ascending order (oldest -> newest)
  filtered.sort((a, b) => a.timestampMs - b.timestampMs || a.id.localeCompare(b.id));

  if (maxPoints > 0 && filtered.length > maxPoints) {
    return filtered.slice(filtered.length - maxPoints);
  }
  return filtered;
}

export function computeActualPerformanceSummary(
  points: PlayedPerformancePoint[],
): ActualPerformanceSummary {
  if (points.length === 0) {
    return {
      count: 0,
      avgNormalized: 0,
      bestNormalized: 0,
      latestNormalized: 0,
      avgRaw: 0,
      bestRaw: 0,
    };
  }

  let sumNorm = 0;
  let bestNorm = 0;
  let sumRaw = 0;
  let bestRaw = 0;

  for (const pt of points) {
    sumNorm += pt.normalizedScore;
    if (pt.normalizedScore > bestNorm) bestNorm = pt.normalizedScore;
    sumRaw += pt.score;
    if (pt.score > bestRaw) bestRaw = pt.score;
  }

  const count = points.length;
  return {
    count,
    avgNormalized: Math.round(sumNorm / count),
    bestNormalized: bestNorm,
    latestNormalized: points[count - 1].normalizedScore,
    avgRaw: Math.round(sumRaw / count),
    bestRaw,
  };
}
