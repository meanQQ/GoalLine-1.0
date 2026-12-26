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
  errorDetail?: string;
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
  created_at?: string | null;
}

const FALLBACK_STORAGE_KEY = 'goalline_seed_runs_fallback_v1';
const MAX_FALLBACK_ENTRIES = 60;
const BIN_COUNT = 10;

/**
 * Explicit allowlist of modes that display a global seed distribution chart
 * and persist scores into public.seed_runs.
 */
export const SEED_RUN_CHART_MODES = new Set<string>([
  'daily_quiz',
  'rare_call',
]);

export function isSeedRunModeAllowed(mode: string): boolean {
  return SEED_RUN_CHART_MODES.has(String(mode ?? '').trim().toLowerCase());
}

let rpcUnavailable = false;
let rpcMissingLogged = false;
const inFlightUpserts = new Map<string, Promise<boolean>>();

interface SupabaseErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  status?: number | null;
}

function formatSupabaseError(
  error: SupabaseErrorLike | null | undefined,
  status?: number | null,
): { status: number | null; code: string | null; message: string; details: string | null } {
  return {
    status: typeof status === 'number' ? status : (typeof error?.status === 'number' ? error.status : null),
    code: error?.code ?? null,
    message: error?.message ? String(error.message) : 'Unknown Supabase error',
    details: error?.details ?? null,
  };
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function isMissingFunctionError(error: { code?: string; message?: string; status?: number } | null): boolean {
  if (!error) return false;
  if (error.code === 'PGRST202' || error.code === '42883' || error.status === 404) return true;
  const msg = String(error.message ?? '');
  return /could not find the function|function .* does not exist/i.test(msg);
}

export function getSeedMaxScoreForMode(mode: string, fallbackMaxScore?: number): number {
  const normalized = String(mode ?? '').trim().toLowerCase();
  if (normalized === 'rare_call') return 700;
  if (typeof fallbackMaxScore === 'number' && Number.isFinite(fallbackMaxScore) && fallbackMaxScore > 0) {
    return Math.round(fallbackMaxScore);
  }
  return 1000;
}

function isValidScoreNumber(value: unknown, maxScore = 1000): number | null {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0) return null;
  const cap = Number.isFinite(maxScore) && maxScore > 0 ? Math.round(maxScore) : 1000;
  return Math.max(0, Math.min(cap, Math.round(num)));
}

/**
 * Deduplicates raw public.seed_runs rows to each unique actor_key's best score.
 * If actor_key is missing on a legacy row, it is kept as its own unique entry.
 */
export function deduplicateSeedRunRows(
  rows: RawSeedRunRow[],
  maxScore = 1000,
): {
  scores: number[];
  byActor: Map<string, number>;
} {
  const byActor = new Map<string, number>();
  const anonymousScores: number[] = [];

  for (const row of rows) {
    const score = isValidScoreNumber(row.score, maxScore);
    if (score === null) continue;
    const rawActor = typeof row.actor_key === 'string' ? row.actor_key.trim() : '';
    if (!rawActor) {
      anonymousScores.push(score);
      continue;
    }
    const existing = byActor.get(rawActor);
    if (existing === undefined || score > existing) {
      byActor.set(rawActor, score);
    }
  }

  return {
    scores: [...byActor.values(), ...anonymousScores],
    byActor,
  };
}

/**
 * Clamps a run score to its exact native integer range (0..700 for Rare Call,
 * 0..1000 for Daily Quiz). Never scales scores up to 1000.
 */
export function normalizeSeedScore(score: number, maxScore: number, mode?: string): number {
  const cap = mode
    ? getSeedMaxScoreForMode(mode, maxScore)
    : Number.isFinite(maxScore) && maxScore > 0
      ? Math.round(maxScore)
      : 1000;
  if (!Number.isFinite(score) || score <= 0) return 0;
  return Math.max(0, Math.min(cap, Math.round(score)));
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

export function buildDistributionBins(
  scores: number[],
  userScore: number,
  maxScore = 1000,
): SeedDistributionBin[] {
  const cap = Number.isFinite(maxScore) && maxScore > 0 ? Math.round(maxScore) : 1000;
  const binCount = cap === 700 ? 7 : BIN_COUNT;
  const step = cap / binCount;
  const clampedUser = Math.max(0, Math.min(cap, Math.round(userScore)));
  const userBinIndex = Math.min(binCount - 1, Math.floor(clampedUser / step));

  const bins: SeedDistributionBin[] = Array.from({ length: binCount }, (_, idx) => {
    const minScore = Math.round(idx * step);
    const binMax = idx === binCount - 1 ? cap : Math.round((idx + 1) * step) - 1;
    return {
      index: idx,
      minScore,
      maxScore: binMax,
      label: `${minScore.toLocaleString('en-US')}–${binMax.toLocaleString('en-US')}`,
      count: 0,
      isUserBin: idx === userBinIndex,
    };
  });

  for (const raw of scores) {
    const score = isValidScoreNumber(raw, cap);
    if (score === null) continue;
    const binIdx = Math.min(binCount - 1, Math.floor(score / step));
    bins[binIdx].count += 1;
  }

  return bins;
}

export function computeSeedDistributionStats(params: {
  mode: string;
  seedKey: string;
  actorKey: string;
  userScore: number;
  maxPossibleScore?: number;
  scores: number[];
  source: 'rpc' | 'table' | 'local';
  synced: boolean;
  errorDetail?: string;
}): SeedDistributionResult {
  const { mode, seedKey, actorKey, source, synced, errorDetail } = params;
  const cap = getSeedMaxScoreForMode(mode, params.maxPossibleScore);
  const clampedUser = Math.max(0, Math.min(cap, Math.round(params.userScore)));
  const validScores = params.scores
    .map((s) => isValidScoreNumber(s, cap))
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
    bins: buildDistributionBins(finalScores, clampedUser, cap),
    source,
    synced,
    ...(errorDetail ? { errorDetail } : {}),
  };
}

/**
 * Upserts the completed match score into public.seed_runs using
 * UNIQUE (mode, seed_key, actor_key) with exact snake_case columns.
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
  const normalizedMode = String(params.mode ?? '').trim().toLowerCase();
  if (normalizedMode === 'true_false' || !isSeedRunModeAllowed(normalizedMode)) {
    return false;
  }

  const actorKey = params.actorKey ?? (await resolveSeedActorKey());
  const normalizedScore = normalizeSeedScore(params.score, params.maxScore, normalizedMode);
  writeFallbackRun(normalizedMode, params.seedKey, actorKey, normalizedScore);

  if (!isSupabaseConfigured || !supabase) {
    console.error('[GoalLine:seed_runs] Upsert skipped: Supabase client is not configured.');
    return false;
  }

  const dedupeKey = `${normalizedMode}::${params.seedKey}::${actorKey}`;
  const existingFlight = inFlightUpserts.get(dedupeKey);
  if (existingFlight) {
    return existingFlight;
  }

  const runPromise = (async (): Promise<boolean> => {
    try {
      const payload = {
        mode: normalizedMode,
        seed_key: params.seedKey,
        actor_key: actorKey,
        score: normalizedScore,
      };

      const res = await supabase
        .from('seed_runs')
        .upsert(payload, { onConflict: 'mode,seed_key,actor_key' });

      if (res.error) {
        console.error(
          '[GoalLine:seed_runs] Upsert failed:',
          formatSupabaseError(res.error, res.status),
        );
        return false;
      }

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[GoalLine:seed_runs] Upsert exception:', {
        status: null,
        code: null,
        message,
        details: err instanceof Error ? err.stack ?? null : null,
      });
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
  maxScore = 1000,
): number[] | null {
  if (!data) return null;
  const cap = Number.isFinite(maxScore) && maxScore > 0 ? Math.round(maxScore) : 1000;

  // Case 1: Array of row objects [{ score: 720 }, ...] or raw numbers [720, 480]
  if (Array.isArray(data)) {
    const scores: number[] = [];
    for (const item of data) {
      if (typeof item === 'number' || typeof item === 'string') {
        const s = isValidScoreNumber(item, cap);
        if (s !== null) scores.push(s);
      } else if (item && typeof item === 'object') {
        const row = item as {
          score?: unknown;
          bucket_min?: unknown;
          min_score?: unknown;
          bucket_count?: unknown;
          count?: unknown;
        };
        const directScore = isValidScoreNumber(row.score, cap);
        if (directScore !== null) {
          scores.push(directScore);
          continue;
        }
        const bMin = isValidScoreNumber(row.bucket_min ?? row.min_score, cap);
        const count = Number(row.bucket_count ?? row.count);
        if (bMin !== null && Number.isFinite(count) && count > 0) {
          const capped = Math.min(2000, Math.round(count));
          for (let i = 0; i < capped; i += 1) {
            scores.push(Math.min(cap, bMin + 50));
          }
        }
      }
    }
    return scores.length > 0 ? scores : null;
  }

  // Case 2: Single summary object { scores: [...] } or { buckets: [...] } or { bins: [...] }
  if (typeof data === 'object') {
    const obj = data as {
      scores?: unknown;
      buckets?: unknown;
      bins?: unknown;
    };
    if (Array.isArray(obj.scores)) {
      return parseRpcDistributionPayload(obj.scores, fallbackUserScore, cap);
    }
    if (Array.isArray(obj.buckets)) {
      return parseRpcDistributionPayload(obj.buckets, fallbackUserScore, cap);
    }
    if (Array.isArray(obj.bins)) {
      return parseRpcDistributionPayload(obj.bins, fallbackUserScore, cap);
    }
  }

  return null;
}

function parseRpcAggregateSummary(params: {
  data: unknown;
  mode: string;
  seedKey: string;
  actorKey: string;
  userScore: number;
  maxPossibleScore: number;
}): SeedDistributionResult | null {
  const { data, mode, seedKey, actorKey, userScore, maxPossibleScore } = params;
  const cap = getSeedMaxScoreForMode(mode, maxPossibleScore);
  const candidate = Array.isArray(data) && data.length === 1 && data[0] && typeof data[0] === 'object'
    ? (data[0] as Record<string, unknown>)
    : data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;
  if (!candidate) return null;

  const rawTotal = Number(candidate.total ?? candidate.total_count ?? candidate.count);
  if (!Number.isFinite(rawTotal) || rawTotal <= 0) return null;
  const total = Math.max(1, Math.round(rawTotal));

  const rawLower = Number(
    candidate.strictly_lower_count ?? candidate.lower_count ?? candidate.beaten_count,
  );
  const rawEqual = Number(candidate.equal_count);
  const rawHigher = Number(candidate.higher_count);
  const rawBeat = Number(candidate.beat_percent ?? candidate.percentile);
  const rawAvg = isValidScoreNumber(candidate.avg_score ?? candidate.mean_score, cap);
  const rawMin = isValidScoreNumber(candidate.min_score, cap);
  const rawMax = isValidScoreNumber(candidate.max_score, cap);

  const clampedUser = Math.max(0, Math.min(cap, Math.round(userScore)));
  const strictlyLowerCount = Number.isFinite(rawLower) && rawLower >= 0 ? Math.round(rawLower) : 0;
  const equalCount = Number.isFinite(rawEqual) && rawEqual >= 0 ? Math.round(rawEqual) : 1;
  const higherCount =
    Number.isFinite(rawHigher) && rawHigher >= 0
      ? Math.round(rawHigher)
      : Math.max(0, total - strictlyLowerCount - equalCount);

  const beatPercent =
    total <= 1
      ? 100
      : Number.isFinite(rawBeat)
        ? Math.max(0, Math.min(100, Math.round(rawBeat)))
        : Math.round((strictlyLowerCount / total) * 100);

  const parsedScores =
    parseRpcDistributionPayload(candidate.scores ?? candidate.buckets ?? candidate.bins, clampedUser, cap) ??
    [];
  const mergedScores =
    parsedScores.length > 0
      ? parsedScores
      : [clampedUser];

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
    avgScore: rawAvg ?? clampedUser,
    minScore: rawMin ?? clampedUser,
    maxScore: rawMax ?? clampedUser,
    scores: mergedScores,
    bins: buildDistributionBins(mergedScores, clampedUser, cap),
    source: 'rpc',
    synced: true,
  };
}

/**
 * Fetches global score distribution for an exact (mode, seed_key) directly from
 * public.seed_runs (deduplicated to each actor_key's best score), falling back to
 * RPC get_seed_distribution(p_mode, p_seed_key, p_score) only if the table query fails.
 */
export async function fetchSeedDistribution(params: {
  mode: string;
  seedKey: string;
  score: number;
  maxScore: number;
  actorKey?: string;
}): Promise<SeedDistributionResult> {
  const normalizedMode = String(params.mode ?? '').trim().toLowerCase();
  const maxPossibleScore = getSeedMaxScoreForMode(normalizedMode, params.maxScore);
  const userScore = normalizeSeedScore(params.score, maxPossibleScore, normalizedMode);

  if (normalizedMode === 'true_false' || !isSeedRunModeAllowed(normalizedMode)) {
    return computeSeedDistributionStats({
      mode: normalizedMode,
      seedKey: params.seedKey,
      actorKey: params.actorKey ?? resolveSeedActorKeySync(),
      userScore,
      maxPossibleScore,
      scores: [userScore],
      source: 'local',
      synced: false,
    });
  }

  const actorKey = params.actorKey ?? (await resolveSeedActorKey());

  const pendingKey = `${normalizedMode}::${params.seedKey}::${actorKey}`;
  const pendingUpsert = inFlightUpserts.get(pendingKey);
  if (pendingUpsert) {
    await pendingUpsert.catch(() => false);
  }

  if (!isSupabaseConfigured || !supabase) {
    const errMsg = 'Supabase client is not configured';
    console.error('[GoalLine:seed_runs] Distribution fetch skipped:', errMsg);
    return computeSeedDistributionStats({
      mode: normalizedMode,
      seedKey: params.seedKey,
      actorKey,
      userScore,
      maxPossibleScore,
      scores: [userScore],
      source: 'local',
      synced: false,
      errorDetail: errMsg,
    });
  }

  // 1) Primary source: exact query on public.seed_runs deduplicated by actor_key (best score)
  let tableErrorSummary: string | undefined;
  try {
    const queryRes = await supabase
      .from('seed_runs')
      .select('actor_key, score, created_at')
      .eq('mode', normalizedMode)
      .eq('seed_key', params.seedKey);

    if (queryRes.error) {
      const formatted = formatSupabaseError(queryRes.error, queryRes.status);
      console.error('[GoalLine:seed_runs] Distribution fetch failed:', formatted);
      tableErrorSummary = [
        formatted.status ? `HTTP ${formatted.status}` : null,
        formatted.code,
        formatted.message,
      ]
        .filter(Boolean)
        .join(' · ');
    } else {
      const rows = Array.isArray(queryRes.data) ? (queryRes.data as RawSeedRunRow[]) : [];
      const { scores: dedupedScores, byActor } = deduplicateSeedRunRows(rows, maxPossibleScore);

      // Include current actor's run only if they don't already have a row in public.seed_runs
      // (avoids inflating player count when re-viewing or if an actor already has a stored score)
      const finalScores = [...dedupedScores];
      const existingActorScore = byActor.get(actorKey);
      if (existingActorScore === undefined) {
        finalScores.push(userScore);
      }

      return computeSeedDistributionStats({
        mode: normalizedMode,
        seedKey: params.seedKey,
        actorKey,
        userScore,
        maxPossibleScore,
        scores: finalScores,
        source: 'table',
        synced: true,
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[GoalLine:seed_runs] Distribution fetch exception:', {
      status: null,
      code: null,
      message,
      details: err instanceof Error ? err.stack ?? null : null,
    });
    tableErrorSummary = message;
  }

  // 2) Fallback: try RPC get_seed_distribution(p_mode, p_seed_key, p_score) if table read failed
  if (!rpcUnavailable) {
    try {
      const rpcRes = await supabase.rpc('get_seed_distribution', {
        p_mode: normalizedMode,
        p_seed_key: params.seedKey,
        p_score: userScore,
      });

      if (rpcRes.error) {
        const missingFn = isMissingFunctionError(rpcRes.error) || rpcRes.status === 404;
        if (missingFn) {
          rpcUnavailable = true;
          if (!rpcMissingLogged) {
            rpcMissingLogged = true;
            console.warn(
              '[GoalLine:seed_runs] RPC get_seed_distribution unavailable:',
              formatSupabaseError(rpcRes.error, rpcRes.status),
            );
          }
        } else {
          console.error(
            '[GoalLine:seed_runs] RPC get_seed_distribution failed:',
            formatSupabaseError(rpcRes.error, rpcRes.status),
          );
        }
      } else {
        const parsedScores = parseRpcDistributionPayload(rpcRes.data, userScore, maxPossibleScore);
        if (parsedScores && parsedScores.length > 0) {
          return computeSeedDistributionStats({
            mode: normalizedMode,
            seedKey: params.seedKey,
            actorKey,
            userScore,
            maxPossibleScore,
            scores: parsedScores,
            source: 'rpc',
            synced: true,
          });
        }

        const aggregate = parseRpcAggregateSummary({
          data: rpcRes.data,
          mode: normalizedMode,
          seedKey: params.seedKey,
          actorKey,
          userScore,
          maxPossibleScore,
        });
        if (aggregate) {
          return aggregate;
        }
      }
    } catch (err) {
      rpcUnavailable = true;
      const message = err instanceof Error ? err.message : String(err);
      console.error('[GoalLine:seed_runs] RPC get_seed_distribution exception:', {
        status: null,
        code: null,
        message,
        details: err instanceof Error ? err.stack ?? null : null,
      });
    }
  }

  return computeSeedDistributionStats({
    mode: normalizedMode,
    seedKey: params.seedKey,
    actorKey,
    userScore,
    maxPossibleScore,
    scores: [userScore],
    source: 'local',
    synced: false,
    errorDetail: tableErrorSummary,
  });
}
