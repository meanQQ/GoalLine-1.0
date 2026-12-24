import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { GameMode, RoundRecord } from '../types/game';
import { getActiveUserId, getPersistedSupabaseUserId } from './auth';
import { getOrCreateDeviceId } from './dailyQuiz';

export interface SeedRunIdentity {
  mode: string;
  seedKey: string;
}

export interface SeedDistributionBin {
  index: number;
  minScore: number;
  maxScore: number;
  label: string;
  count: number;
  isUserBin: boolean;
}

export interface SeedDistributionResult {
  mode: string;
  seedKey: string;
  actorKey: string;
  userScore: number;
  total: number;
  strictlyLowerCount: number;
  equalCount: number;
  higherCount: number;
  beatPercent: number;
  avgScore: number;
  minScore: number;
  maxScore: number;
  scores: number[];
  bins: SeedDistributionBin[];
  source: 'rpc' | 'table' | 'local';
  synced: boolean;
}

interface FallbackSeedRunMap {
  [compoundKey: string]: {
    score: number;
    updatedAt: string;
  };
}

interface RawSeedRunRow {
  score?: number | string | null;
  actor_key?: string | null;
}

const FALLBACK_STORAGE_KEY = 'goalline_seed_runs_fallback_v1';
const MAX_FALLBACK_ENTRIES = 60;
const BIN_COUNT = 10;

let rpcUnavailable = false;
let tableColumnFallback = false;
let seedRunWarned = false;
const inFlightUpserts = new Map<string, Promise<boolean>>();

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  const msg = String(error.message ?? '');
  return /column .* does not exist|could not find the .* column/i.test(msg);
}

function isMissingFunctionError(error: { code?: string; message?: string; status?: number } | null): boolean {
  if (!error) return false;
  if (error.code === 'PGRST202' || error.code === '42883' || error.status === 404) return true;
  const msg = String(error.message ?? '');
  return /could not find the function|function .* does not exist/i.test(msg);
}

function isValidScoreNumber(value: unknown): number | null {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0) return null;
  return Math.max(0, Math.min(1000, Math.round(num)));
}

export function normalizeSeedScore(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || score <= 0) return 0;
  if (!Number.isFinite(maxScore) || maxScore <= 0) {
    return Math.max(0, Math.min(1000, Math.round(score)));
  }
  return Math.max(0, Math.min(1000, Math.round((score / maxScore) * 1000)));
}

/**
 * Returns a stable actor_key across reloads:
 * - Authenticated user id (prefixed with `u_`) when signed in
 * - Persistent guest device id (prefixed with `d_`) stored in localStorage otherwise
 */
export async function resolveSeedActorKey(explicitUserId?: string | null): Promise<string> {
  if (explicitUserId && explicitUserId.trim()) {
    return `u_${explicitUserId.trim()}`;
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const sessionUid = session?.user?.id;
      if (sessionUid && sessionUid.trim()) {
        return `u_${sessionUid.trim()}`;
      }
    } catch {
      // fall through to synchronous fallbacks
    }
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

export function resolveSeedActorKeySync(explicitUserId?: string | null): string {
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

/**
 * Builds a deterministic (mode, seed_key) pair so players completing the exact same
 * Daily Quiz date or the exact same set of Rare Call prompts share one global seed.
 */
export function buildSeedRunIdentity(params: {
  mode: GameMode;
  isDailyMatch: boolean;
  dateKey: string;
  records?: RoundRecord[];
}): SeedRunIdentity {
  const { mode, isDailyMatch, dateKey, records = [] } = params;
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : 'unknown-date';

  if (isDailyMatch) {
    return { mode: 'daily_quiz', seedKey: cleanDate };
  }

  if (mode === 'rare_call') {
    return { mode: 'rare_call', seedKey: `rare_call:${cleanDate}` };
  }

  if (mode === 'club_trail' || mode === 'career_trail') {
    return { mode, seedKey: cleanDate };
  }

  const questionIds = Array.from(
    new Set(
      records
        .map((r) => r.question?.id)
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0),
    ),
  ).sort();

  if (questionIds.length > 0) {
    const hash = fnv1aHex(questionIds.join('|'));
    return { mode, seedKey: `${mode}_${hash}` };
  }

  return { mode, seedKey: cleanDate };
}

function readFallbackCache(): FallbackSeedRunMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as FallbackSeedRunMap) : {};
  } catch {
    return {};
  }
}

function writeFallbackRun(mode: string, seedKey: string, actorKey: string, score: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const map = readFallbackCache();
    const key = `${mode}::${seedKey}::${actorKey}`;
    map[key] = { score, updatedAt: new Date().toISOString() };

    const entries = Object.entries(map);
    if (entries.length > MAX_FALLBACK_ENTRIES) {
      entries.sort((a, b) => Date.parse(b[1].updatedAt) - Date.parse(a[1].updatedAt));
      const trimmed: FallbackSeedRunMap = {};
      for (const [k, v] of entries.slice(0, MAX_FALLBACK_ENTRIES)) {
        trimmed[k] = v;
      }
      localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function buildDistributionBins(scores: number[], userScore: number): SeedDistributionBin[] {
  const clampedUser = Math.max(0, Math.min(1000, Math.round(userScore)));
  const userBinIndex = Math.min(BIN_COUNT - 1, Math.floor(clampedUser / 100));

  const bins: SeedDistributionBin[] = Array.from({ length: BIN_COUNT }, (_, idx) => {
    const minScore = idx * 100;
    const maxScore = idx === BIN_COUNT - 1 ? 1000 : idx * 100 + 99;
    return {
      index: idx,
      minScore,
      maxScore,
      label: idx === BIN_COUNT - 1 ? '900–1,000' : `${minScore}–${maxScore}`,
      count: 0,
      isUserBin: idx === userBinIndex,
    };
  });

  for (const raw of scores) {
    const score = isValidScoreNumber(raw);
    if (score === null) continue;
    const binIdx = Math.min(BIN_COUNT - 1, Math.floor(score / 100));
    bins[binIdx].count += 1;
  }

  return bins;
}

export function computeSeedDistributionStats(params: {
  mode: string;
  seedKey: string;
  actorKey: string;
  userScore: number;
  scores: number[];
  source: 'rpc' | 'table' | 'local';
  synced: boolean;
}): SeedDistributionResult {
  const { mode, seedKey, actorKey, source, synced } = params;
  const clampedUser = Math.max(0, Math.min(1000, Math.round(params.userScore)));
  const validScores = params.scores
    .map((s) => isValidScoreNumber(s))
    .filter((s): s is number => s !== null);

  const finalScores = validScores.length > 0 ? validScores : [clampedUser];
  const total = finalScores.length;
  const strictlyLowerCount = finalScores.filter((s) => s < clampedUser).length;
  const equalCount = finalScores.filter((s) => s === clampedUser).length;
  const higherCount = finalScores.filter((s) => s > clampedUser).length;

  // Exact requested formula: 100 when total <= 1, else Math.round((strictlyLowerCount / total) * 100)
  const beatPercent =
    total <= 1 ? 100 : Math.round((strictlyLowerCount / total) * 100);

  let sum = 0;
  let minScore = finalScores[0];
  let maxScore = finalScores[0];
  for (const s of finalScores) {
    sum += s;
    if (s < minScore) minScore = s;
    if (s > maxScore) maxScore = s;
  }

  return {
    mode,
    seedKey,
    actorKey,
    userScore: clampedUser,
    total,
    strictlyLowerCount,
    equalCount,
    higherCount,
    beatPercent,
    avgScore: Math.round(sum / total),
    minScore,
    maxScore,
    scores: finalScores,
    bins: buildDistributionBins(finalScores, clampedUser),
    source,
    synced,
  };
}

/**
 * Upserts the completed match score into public.seed_runs using
 * UNIQUE (mode, seed_key, actor_key), with graceful fallback if optional columns differ.
 */
export async function upsertSeedRun(params: {
  mode: string;
  seedKey: string;
  score: number;
  maxScore: number;
  correctCount?: number;
  totalRounds?: number;
  actorKey?: string;
}): Promise<boolean> {
  const actorKey = params.actorKey ?? (await resolveSeedActorKey());
  const normalizedScore = normalizeSeedScore(params.score, params.maxScore);
  writeFallbackRun(params.mode, params.seedKey, actorKey, normalizedScore);

  if (!isSupabaseConfigured || !supabase) {
    return false;
  }

  const dedupeKey = `${params.mode}::${params.seedKey}::${actorKey}`;
  const existingFlight = inFlightUpserts.get(dedupeKey);
  if (existingFlight) {
    return existingFlight;
  }

  const runPromise = (async (): Promise<boolean> => {
    try {
      const minimalPayload = {
        mode: params.mode,
        seed_key: params.seedKey,
        actor_key: actorKey,
        score: normalizedScore,
      };

      const fullPayload = tableColumnFallback
        ? minimalPayload
        : {
            ...minimalPayload,
            max_score: 1000,
            ...(typeof params.correctCount === 'number' && Number.isFinite(params.correctCount)
              ? { correct_count: Math.max(0, Math.round(params.correctCount)) }
              : {}),
            ...(typeof params.totalRounds === 'number' && Number.isFinite(params.totalRounds)
              ? { total_rounds: Math.max(0, Math.round(params.totalRounds)) }
              : {}),
          };

      let { error } = await supabase
        .from('seed_runs')
        .upsert(fullPayload, { onConflict: 'mode,seed_key,actor_key' });

      if (error && !tableColumnFallback && isMissingColumnError(error)) {
        tableColumnFallback = true;
        const retry = await supabase
          .from('seed_runs')
          .upsert(minimalPayload, { onConflict: 'mode,seed_key,actor_key' });
        error = retry.error;
      }

      if (error) {
        if (!seedRunWarned) {
          seedRunWarned = true;
          console.warn('[GoalLine:seed_runs] Upsert skipped (using local fallback):', {
            code: error.code,
            message: error.message,
          });
        }
        return false;
      }

      return true;
    } catch (err) {
      if (!seedRunWarned) {
        seedRunWarned = true;
        console.warn('[GoalLine:seed_runs] Upsert error (using local fallback):', err);
      }
      return false;
    } finally {
      inFlightUpserts.delete(dedupeKey);
    }
  })();

  inFlightUpserts.set(dedupeKey, runPromise);
  return runPromise;
}

function parseRpcDistributionPayload(
  data: unknown,
  fallbackUserScore: number,
): number[] | null {
  if (!data) return null;

  // Case 1: Array of row objects [{ score: 720 }, ...] or raw numbers [720, 480]
  if (Array.isArray(data)) {
    const scores: number[] = [];
    for (const item of data) {
      if (typeof item === 'number' || typeof item === 'string') {
        const s = isValidScoreNumber(item);
        if (s !== null) scores.push(s);
      } else if (item && typeof item === 'object') {
        const row = item as {
          score?: unknown;
          bucket_min?: unknown;
          min_score?: unknown;
          bucket_count?: unknown;
          count?: unknown;
        };
        const directScore = isValidScoreNumber(row.score);
        if (directScore !== null) {
          scores.push(directScore);
          continue;
        }
        const bMin = isValidScoreNumber(row.bucket_min ?? row.min_score);
        const count = Number(row.bucket_count ?? row.count);
        if (bMin !== null && Number.isFinite(count) && count > 0) {
          const capped = Math.min(2000, Math.round(count));
          for (let i = 0; i < capped; i += 1) {
            scores.push(Math.min(1000, bMin + 50));
          }
        }
      }
    }
    return scores.length > 0 ? scores : null;
  }

  // Case 2: Single summary object { scores: [...] } or { buckets: [...] }
  if (typeof data === 'object') {
    const obj = data as {
      scores?: unknown;
      buckets?: unknown;
    };
    if (Array.isArray(obj.scores)) {
      return parseRpcDistributionPayload(obj.scores, fallbackUserScore);
    }
    if (Array.isArray(obj.buckets)) {
      return parseRpcDistributionPayload(obj.buckets, fallbackUserScore);
    }
  }

  return null;
}

/**
 * Fetches global score distribution for an exact (mode, seed_key) from RPC
 * get_seed_distribution (if available) or public.seed_runs directly.
 */
export async function fetchSeedDistribution(params: {
  mode: string;
  seedKey: string;
  score: number;
  maxScore: number;
  actorKey?: string;
}): Promise<SeedDistributionResult> {
  const actorKey = params.actorKey ?? (await resolveSeedActorKey());
  const userScore = normalizeSeedScore(params.score, params.maxScore);

  const pendingKey = `${params.mode}::${params.seedKey}::${actorKey}`;
  const pendingUpsert = inFlightUpserts.get(pendingKey);
  if (pendingUpsert) {
    await pendingUpsert.catch(() => false);
  }

  if (!isSupabaseConfigured || !supabase) {
    return computeSeedDistributionStats({
      mode: params.mode,
      seedKey: params.seedKey,
      actorKey,
      userScore,
      scores: [userScore],
      source: 'local',
      synced: false,
    });
  }

  // 1) Try RPC get_seed_distribution if present
  if (!rpcUnavailable) {
    try {
      const rpcRes = await supabase.rpc('get_seed_distribution', {
        p_mode: params.mode,
        p_seed_key: params.seedKey,
      });

      if (rpcRes.error) {
        if (isMissingFunctionError(rpcRes.error)) {
          rpcUnavailable = true;
        }
      } else {
        const parsedScores = parseRpcDistributionPayload(rpcRes.data, userScore);
        if (parsedScores && parsedScores.length > 0) {
          const hasUserScore = parsedScores.some((s) => s === userScore);
          const merged = hasUserScore ? parsedScores : [...parsedScores, userScore];
          return computeSeedDistributionStats({
            mode: params.mode,
            seedKey: params.seedKey,
            actorKey,
            userScore,
            scores: merged,
            source: 'rpc',
            synced: true,
          });
        }
      }
    } catch {
      rpcUnavailable = true;
    }
  }

  // 2) Query all rows for this exact (mode, seed_key) from public.seed_runs
  try {
    let queryRes = await supabase
      .from('seed_runs')
      .select('score, actor_key')
      .eq('mode', params.mode)
      .eq('seed_key', params.seedKey)
      .limit(5000);

    if (queryRes.error && isMissingColumnError(queryRes.error)) {
      queryRes = (await supabase
        .from('seed_runs')
        .select('score')
        .eq('mode', params.mode)
        .eq('seed_key', params.seedKey)
        .limit(5000)) as typeof queryRes;
    }

    if (queryRes.error) {
      if (!seedRunWarned) {
        seedRunWarned = true;
        console.warn('[GoalLine:seed_runs] Distribution fetch skipped (using local fallback):', {
          code: queryRes.error.code,
          message: queryRes.error.message,
        });
      }
      return computeSeedDistributionStats({
        mode: params.mode,
        seedKey: params.seedKey,
        actorKey,
        userScore,
        scores: [userScore],
        source: 'local',
        synced: false,
      });
    }

    const rows = Array.isArray(queryRes.data) ? (queryRes.data as RawSeedRunRow[]) : [];
    const scores: number[] = [];
    let sawCurrentActor = false;

    for (const row of rows) {
      const s = isValidScoreNumber(row.score);
      if (s === null) continue;
      if (typeof row.actor_key === 'string' && row.actor_key === actorKey) {
        sawCurrentActor = true;
        scores.push(s);
      } else {
        scores.push(s);
      }
    }

    if (!sawCurrentActor) {
      const hasExactUserScore = scores.some((s) => s === userScore);
      if (rows.length === 0 || !hasExactUserScore) {
        scores.push(userScore);
      }
    }

    return computeSeedDistributionStats({
      mode: params.mode,
      seedKey: params.seedKey,
      actorKey,
      userScore,
      scores,
      source: 'table',
      synced: true,
    });
  } catch (err) {
    if (!seedRunWarned) {
      seedRunWarned = true;
      console.warn('[GoalLine:seed_runs] Distribution fetch error (using local fallback):', err);
    }
    return computeSeedDistributionStats({
      mode: params.mode,
      seedKey: params.seedKey,
      actorKey,
      userScore,
      scores: [userScore],
      source: 'local',
      synced: false,
    });
  }
}
