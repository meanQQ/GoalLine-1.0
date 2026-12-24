import { SHARED_PLAYERS_POOL } from '../data/players';
import { supabase } from '../lib/supabase';
import type {
  CareerPathStep,
  Continent,
  FifaPosition,
  PositionGroup,
  SharedPlayer,
  SharedPlayerRaw,
} from '../types/mysteryPlayer';
import { getActiveUserId } from '../utils/auth';
import {
  computeAgeFromBirthDate,
  derivePositionGroup,
  inferContinentFromCountry,
} from './llmPlayerLookup';

const PUBLIC_PLAYERS_EXTENDED_SELECT =
  'id, slug, name, aliases, birth_date, current_club, team, team_country, team_continent, nationality, country, country_continent, shirt_number, market_value_eur, market_value_millions, career_goals, career_assists, position, position_group, trophies, ballon_dor_top30, ig_followers, instagram_followers_millions, career_clubs';

const PUBLIC_PLAYERS_CORE_SELECT =
  'id, slug, name, birth_date, current_club, nationality, position, market_value_eur, ig_followers, career_goals, career_assists, trophies, career_clubs';

export const PLAYERS_CACHE_KEY = 'goalline_players_cache_v1';
export const PLAYERS_CACHE_TTL_MS = 0;

interface CachedPlayersPayload {
  version: 1;
  fetchedAt: number;
  source: 'supabase';
  players: SharedPlayerRaw[];
}

export interface SupabaseCareerClubEntry {
  club?: string | null;
  name?: string | null;
  logo_key?: string | null;
  logoKey?: string | null;
  from?: string | number | null;
  to?: string | number | null;
  years?: string | null;
  fee?: string | null;
  is_loan?: boolean | null;
  isLoan?: boolean | null;
}

export interface SupabasePlayerRow {
  id: string;
  slug?: string | null;
  name: string;
  aliases?: string[] | null;
  birth_date?: string | null;
  current_club?: string | null;
  team?: string | null;
  team_country?: string | null;
  team_continent?: string | null;
  nationality?: string | null;
  country?: string | null;
  country_continent?: string | null;
  shirt_number?: number | string | null;
  market_value_eur?: number | string | null;
  market_value_millions?: number | string | null;
  career_goals?: number | string | null;
  career_assists?: number | string | null;
  position?: string | null;
  position_group?: string | null;
  trophies?: number | string | null;
  ballon_dor_top30?: number | string | null;
  ig_followers?: number | string | null;
  instagram_followers_millions?: number | string | null;
  career_clubs?: unknown;
}

export interface PlayersFetchResult {
  players: SharedPlayerRaw[];
  source: 'supabase' | 'local_fallback';
  fromCache?: boolean;
  error?: string;
}

export type DataReportMode =
  | 'mystery_player'
  | 'club_trail'
  | 'career_trail'
  | 'higher_lower';

export interface SubmitDataReportInput {
  playerId?: string | null;
  playerName: string;
  mode: DataReportMode;
  comment: string;
}

export interface SubmitDataReportResult {
  ok: boolean;
  error?: string;
}

const VALID_POSITIONS = new Set<FifaPosition>([
  'GK',
  'CB',
  'LB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'ST',
]);

const VALID_POSITION_GROUPS = new Set<PositionGroup>(['GK', 'DEF', 'MID', 'FWD']);

const VALID_CONTINENTS = new Set<Continent>([
  'Europe',
  'South America',
  'North America',
  'Africa',
  'Asia',
  'Oceania',
]);

const BASELINE_BY_ID = new Map<string, SharedPlayerRaw>(
  SHARED_PLAYERS_POOL.map((p) => [p.id, p]),
);

let cachedPlayersPool: SharedPlayerRaw[] | null = null;
let cachedSource: 'supabase' | 'local_fallback' = 'local_fallback';
let cachedFetchedAt: number | null = null;
let cacheBootstrapped = false;
let inFlightHydration: Promise<PlayersFetchResult> | null = null;
const poolListeners = new Set<() => void>();

function notifyPlayersPoolUpdated(): void {
  for (const listener of poolListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribePlayersPoolUpdated(listener: () => void): () => void {
  poolListeners.add(listener);
  return () => {
    poolListeners.delete(listener);
  };
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function loadPlayersCacheFromStorage(): CachedPlayersPayload | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(PLAYERS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedPlayersPayload>;
    if (
      parsed.version !== 1 ||
      parsed.source !== 'supabase' ||
      typeof parsed.fetchedAt !== 'number' ||
      !Number.isFinite(parsed.fetchedAt) ||
      !Array.isArray(parsed.players) ||
      parsed.players.length === 0
    ) {
      return null;
    }
    const validPlayers = parsed.players.filter(
      (p): p is SharedPlayerRaw =>
        Boolean(p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string'),
    );
    if (validPlayers.length === 0) return null;
    return {
      version: 1,
      fetchedAt: parsed.fetchedAt,
      source: 'supabase',
      players: validPlayers,
    };
  } catch {
    return null;
  }
}

function savePlayersCacheToStorage(players: SharedPlayerRaw[], fetchedAt = Date.now()): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: CachedPlayersPayload = {
      version: 1,
      fetchedAt,
      source: 'supabase',
      players,
    };
    localStorage.setItem(PLAYERS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

function bootstrapMemoryFromCache(): void {
  if (cacheBootstrapped) return;
  cacheBootstrapped = true;
  const stored = loadPlayersCacheFromStorage();
  if (stored) {
    cachedPlayersPool = stored.players;
    cachedSource = 'supabase';
    cachedFetchedAt = stored.fetchedAt;
  }
}

/**
 * Dynamically computes a player's age strictly from birth_date (YYYY-MM-DD).
 * Never relies on hardcoded static age integers.
 */
export function calculatePlayerAge(birthDate: string, now: Date = new Date()): number {
  return computeAgeFromBirthDate(birthDate, now);
}

function normalizeLogoKey(clubName: string): string {
  return clubName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseCareerClubsArray(raw: unknown): SupabaseCareerClubEntry[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is SupabaseCareerClubEntry =>
      Boolean(item && typeof item === 'object'),
    );
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is SupabaseCareerClubEntry =>
            Boolean(item && typeof item === 'object'),
          )
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Derives current club from the Supabase row, prioritizing explicit `current_club` / `team`
 * columns over `career_clubs` entries where `to === null` so manual DB edits always win.
 */
export function deriveCurrentClubFromRecord(
  row: Pick<SupabasePlayerRow, 'current_club' | 'team' | 'career_clubs'>,
  fallbackClub?: string,
): string {
  const direct = (row.current_club ?? '').trim() || (row.team ?? '').trim();
  if (direct) return direct;

  const careerClubs = parseCareerClubsArray(row.career_clubs);
  const activeStint = [...careerClubs].reverse().find((entry) => {
    const clubName = (entry.club ?? entry.name ?? '').trim();
    return Boolean(clubName) && entry.to === null;
  });

  if (activeStint) {
    const name = (activeStint.club ?? activeStint.name ?? '').trim();
    if (name) return name;
  }

  return fallbackClub?.trim() || 'Free Agent';
}

function mapCareerClubsToPath(
  rawCareerClubs: unknown,
  fallback?: CareerPathStep[],
): CareerPathStep[] | undefined {
  const entries = parseCareerClubsArray(rawCareerClubs);
  if (entries.length === 0) return fallback;

  const mapped: CareerPathStep[] = [];
  for (const entry of entries) {
    const club = (entry.club ?? entry.name ?? '').trim();
    if (!club) continue;
    const years = entry.years?.trim()
      ? entry.years.trim()
      : entry.from != null
        ? `${String(entry.from)}–${entry.to == null ? '' : String(entry.to)}`
        : '';
    mapped.push({
      club,
      logoKey: (entry.logoKey ?? entry.logo_key ?? '').trim() || normalizeLogoKey(club),
      years,
      fee: (entry.fee ?? '').trim() || '—',
      ...(entry.isLoan || entry.is_loan ? { isLoan: true } : {}),
    });
  }

  return mapped.length > 0 ? mapped : fallback;
}

function isMissingColumnError(err: { code?: string | null; message?: string | null }): boolean {
  return err.code === '42703' || Boolean(err.message?.toLowerCase().includes('does not exist'));
}

function mapSupabaseRowToPlayer(row: SupabasePlayerRow): SharedPlayerRaw | null {
  const cleanSlug = (row.slug ?? '').trim();
  const cleanDbId = String(row.id ?? '').trim();
  const id = cleanSlug || cleanDbId;
  const name = String(row.name ?? '').trim();
  if (!id || !name) return null;

  const baseline = BASELINE_BY_ID.get(id) ?? (cleanSlug ? BASELINE_BY_ID.get(cleanSlug) : undefined);
  const birthDate = String(row.birth_date ?? '').trim().slice(0, 10) || baseline?.birthDate || '1999-01-01';
  const rawPos = (row.position ?? '').trim().toUpperCase() as FifaPosition;
  const position: FifaPosition = VALID_POSITIONS.has(rawPos)
    ? rawPos
    : (baseline?.position ?? 'CM');

  const rawGroup = (row.position_group ?? '').trim().toUpperCase() as PositionGroup;
  const positionGroup: PositionGroup = VALID_POSITION_GROUPS.has(rawGroup)
    ? rawGroup
    : derivePositionGroup(position);

  const team = deriveCurrentClubFromRecord(row, baseline?.team);

  const teamCountry =
    (row.team_country ?? '').trim() ||
    (team === 'Free Agent' ? 'Free Agent' : (baseline?.teamCountry ?? 'Europe'));
  const rawTeamContinent = (row.team_continent ?? '').trim();
  const teamContinent =
    team === 'Free Agent'
      ? 'Free Agent'
      : VALID_CONTINENTS.has(rawTeamContinent as Continent)
        ? (rawTeamContinent as Continent)
        : inferContinentFromCountry(teamCountry, baseline?.teamContinent ?? 'Europe');

  const country =
    (row.country ?? '').trim() ||
    (row.nationality ?? '').trim() ||
    baseline?.country ||
    'Unknown';
  const rawCountryContinent = (row.country_continent ?? '').trim();
  const countryContinent: Continent = VALID_CONTINENTS.has(rawCountryContinent as Continent)
    ? (rawCountryContinent as Continent)
    : ((inferContinentFromCountry(country, baseline?.countryContinent ?? 'Europe') === 'Free Agent'
        ? 'Europe'
        : inferContinentFromCountry(country, baseline?.countryContinent ?? 'Europe')) as Continent);

  const aliases = Array.isArray(row.aliases)
    ? row.aliases.map((a) => String(a).trim()).filter(Boolean)
    : (baseline?.aliases ?? []);

  const shirtNumber = toFiniteNumber(row.shirt_number) ?? baseline?.shirtNumber ?? 0;

  const mvEur = toFiniteNumber(row.market_value_eur);
  const mvMillionsCol = toFiniteNumber(row.market_value_millions);
  const marketValueMillions =
    mvEur !== null && mvEur > 0
      ? Math.round((mvEur / 1_000_000) * 100) / 100
      : mvMillionsCol !== null && mvMillionsCol >= 0
        ? mvMillionsCol
        : mvEur === 0
          ? 0
          : (baseline?.marketValueMillions ?? 0);

  const careerGoals = toFiniteNumber(row.career_goals) ?? baseline?.careerGoals ?? 0;
  const careerAssists = toFiniteNumber(row.career_assists) ?? baseline?.careerAssists ?? 0;
  const trophies = toFiniteNumber(row.trophies) ?? baseline?.trophies ?? 0;
  const ballonDorTop30 = toFiniteNumber(row.ballon_dor_top30) ?? baseline?.ballonDorTop30 ?? 0;

  const igRaw = toFiniteNumber(row.ig_followers);
  const igMillionsCol = toFiniteNumber(row.instagram_followers_millions);
  const instagramFollowersMillions =
    igRaw !== null && igRaw > 0
      ? Math.round((igRaw / 1_000_000) * 100) / 100
      : igMillionsCol !== null && igMillionsCol > 0
        ? igMillionsCol
        : baseline?.instagramFollowersMillions;

  const careerPath = mapCareerClubsToPath(row.career_clubs, baseline?.careerPath);

  return {
    id,
    ...(cleanSlug ? { slug: cleanSlug } : {}),
    ...(cleanDbId ? { dbId: cleanDbId } : {}),
    name,
    aliases,
    birthDate,
    team,
    teamCountry,
    teamContinent,
    country,
    countryContinent,
    shirtNumber,
    marketValueMillions,
    careerGoals,
    careerAssists,
    position,
    positionGroup,
    trophies,
    ballonDorTop30,
    ...(typeof instagramFollowersMillions === 'number' ? { instagramFollowersMillions } : {}),
    ...(careerPath ? { careerPath } : {}),
  };
}

/**
 * Fetches players from Supabase `public.players` using a read-only SELECT,
 * caches valid results in `localStorage` for 24h, and falls back to the stale
 * cache or local static dataset if Supabase is unreachable, errors, or returns empty.
 */
export async function fetchPlayersFromSupabase(): Promise<PlayersFetchResult> {
  const staleCache = loadPlayersCacheFromStorage();
  const getFallback = (error?: string): PlayersFetchResult => {
    if (staleCache && staleCache.players.length > 0) {
      cachedPlayersPool = staleCache.players;
      cachedSource = 'supabase';
      cachedFetchedAt = staleCache.fetchedAt;
      return {
        players: staleCache.players,
        source: 'supabase',
        fromCache: true,
        ...(error ? { error } : {}),
      };
    }
    return {
      players: SHARED_PLAYERS_POOL,
      source: 'local_fallback',
      ...(error ? { error } : {}),
    };
  };

  if (!supabase) {
    return getFallback('Supabase client is not configured.');
  }

  try {
    let queryResult = await supabase
      .from('players')
      .select(PUBLIC_PLAYERS_EXTENDED_SELECT);

    if (queryResult.error && isMissingColumnError(queryResult.error)) {
      queryResult = await supabase
        .from('players')
        .select(PUBLIC_PLAYERS_CORE_SELECT);
    }

    if (queryResult.error) {
      console.warn('[GoalLine:Players] Falling back from Supabase:', {
        code: queryResult.error.code,
        message: queryResult.error.message,
      });
      return getFallback(queryResult.error.message);
    }

    const rows = (queryResult.data ?? []) as unknown as SupabasePlayerRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return getFallback();
    }

    const byId = new Map<string, SharedPlayerRaw>();
    for (const row of rows) {
      const mappedPlayer = mapSupabaseRowToPlayer(row);
      if (mappedPlayer) {
        byId.set(mappedPlayer.id, mappedPlayer);
      }
    }

    const remotePlayers = Array.from(byId.values());
    if (remotePlayers.length === 0) {
      return getFallback();
    }

    const now = Date.now();
    cachedPlayersPool = remotePlayers;
    cachedSource = 'supabase';
    cachedFetchedAt = now;
    cacheBootstrapped = true;
    savePlayersCacheToStorage(remotePlayers, now);
    notifyPlayersPoolUpdated();

    return {
      players: remotePlayers,
      source: 'supabase',
      fromCache: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected error fetching players.';
    console.warn('[GoalLine:Players] Exception; using fallback pool:', message);
    return getFallback(message);
  }
}

/**
 * Triggers a non-blocking fresh fetch from Supabase `public.players` on every page load
 * so manual database edits appear immediately, while keeping the `localStorage` snapshot
 * strictly as a fast initial bootstrap and offline/error fallback (before `SHARED_PLAYERS_POOL`).
 */
export function hydratePlayersFromSupabase(
  _options?: { forceRefresh?: boolean },
): Promise<PlayersFetchResult> {
  bootstrapMemoryFromCache();
  if (inFlightHydration) return inFlightHydration;
  inFlightHydration = fetchPlayersFromSupabase().finally(() => {
    inFlightHydration = null;
  });
  return inFlightHydration;
}

/**
 * Synchronous accessor returning the hydrated/cached Supabase pool when available,
 * or the local static dataset strictly as a fallback.
 */
export function getActivePlayersPool(): SharedPlayerRaw[] {
  bootstrapMemoryFromCache();
  return cachedPlayersPool ?? SHARED_PLAYERS_POOL;
}

/**
 * Case-insensitive, trimmed, Unicode-diacritics-safe normalization for player search.
 */
export function normalizePlayerSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns a deduplicated union of the local `SHARED_PLAYERS_POOL` fallback and the
 * live/cached Supabase `public.players` pool (Supabase rows override local entries
 * when IDs, slugs, or normalized names match so partial hydration never hides players).
 */
export function getCombinedSearchablePlayersPool(): SharedPlayerRaw[] {
  bootstrapMemoryFromCache();
  const remotePool = cachedPlayersPool;
  if (!remotePool || remotePool.length === 0) {
    return SHARED_PLAYERS_POOL;
  }

  const byKey = new Map<string, SharedPlayerRaw>();
  const keyByName = new Map<string, string>();

  for (const localPlayer of SHARED_PLAYERS_POOL) {
    const key = normalizePlayerSearchText(localPlayer.slug || localPlayer.id);
    if (!key) continue;
    byKey.set(key, localPlayer);
    const nameKey = normalizePlayerSearchText(localPlayer.name);
    if (nameKey) keyByName.set(nameKey, key);
  }

  for (const remotePlayer of remotePool) {
    const directKey = normalizePlayerSearchText(remotePlayer.slug || remotePlayer.id);
    const nameKey = normalizePlayerSearchText(remotePlayer.name);
    const existingNameKey = nameKey ? keyByName.get(nameKey) : undefined;
    const mergeKey = (directKey && byKey.has(directKey) ? directKey : existingNameKey) || directKey;
    if (!mergeKey) continue;
    const existing = byKey.get(mergeKey);
    // Preserve richer non-empty local aliases/careerPath only when the remote row omitted them.
    if (existing) {
      const mergedAliases = (() => {
        const seen = new Set<string>();
        const out: string[] = [];
        for (const raw of [...(existing.aliases ?? []), ...(remotePlayer.aliases ?? [])]) {
          const clean = typeof raw === 'string' ? raw.trim() : '';
          const norm = normalizePlayerSearchText(clean);
          if (!norm || seen.has(norm)) continue;
          seen.add(norm);
          out.push(clean);
        }
        return out;
      })();
      byKey.set(mergeKey, {
        ...existing,
        ...remotePlayer,
        aliases: mergedAliases,
        careerPath:
          remotePlayer.careerPath && remotePlayer.careerPath.length > 0
            ? remotePlayer.careerPath
            : existing.careerPath,
      });
    } else {
      byKey.set(mergeKey, remotePlayer);
    }
    if (nameKey) keyByName.set(nameKey, mergeKey);
  }

  return Array.from(byKey.values());
}

export interface SearchFootballPlayersOptions {
  limit?: number;
  includeClub?: boolean;
  excludeIds?: Set<string>;
}

/**
 * Searches footballers across both Supabase `public.players` (live/cached) and the local
 * `SHARED_PLAYERS_POOL` fallback by name, slug, id, dbId (UUID), aliases, and current club.
 */
export function searchFootballPlayers(
  rawQuery: string,
  options?: SearchFootballPlayersOptions,
): SharedPlayerRaw[] {
  const normQuery = normalizePlayerSearchText(rawQuery);
  if (!normQuery) return [];

  const limit = Math.max(1, options?.limit ?? 8);
  const includeClub = options?.includeClub ?? true;
  const excludeIds = options?.excludeIds;
  const querySpaced = normQuery.replace(/[-_]+/g, ' ').trim();
  const tokens = querySpaced.split(/\s+/).filter(Boolean);

  const pool = getCombinedSearchablePlayersPool();
  const scored: Array<{ player: SharedPlayerRaw; score: number }> = [];

  for (const player of pool) {
    if (excludeIds && (excludeIds.has(player.id) || (player.dbId && excludeIds.has(player.dbId)))) {
      continue;
    }

    const identityTerms = [
      player.name,
      player.slug ?? '',
      player.id,
      player.dbId ?? '',
      ...(Array.isArray(player.aliases) ? player.aliases : []),
    ]
      .flatMap((t) => {
        const clean = normalizePlayerSearchText(t);
        if (!clean) return [];
        const spaced = clean.replace(/[-_]+/g, ' ').trim();
        return spaced !== clean ? [clean, spaced] : [clean];
      });

    const clubTerms =
      includeClub && player.team && player.team !== 'Free Agent'
        ? [normalizePlayerSearchText(player.team)].filter(Boolean)
        : [];

    const haystack = [...identityTerms, ...clubTerms].join(' ');
    if (!haystack) continue;

    // Multi-token queries must match every token somewhere across name/slug/id/aliases/club.
    if (tokens.length > 1 && !tokens.every((tok) => haystack.includes(tok))) {
      continue;
    }

    let bestScore = Infinity;

    for (const term of identityTerms) {
      if (term === normQuery || term === querySpaced) {
        bestScore = Math.min(bestScore, 0);
      } else if (term.startsWith(normQuery) || term.startsWith(querySpaced)) {
        bestScore = Math.min(bestScore, 1);
      } else if (term.split(/[\s-_]+/).some((w) => w.startsWith(querySpaced))) {
        bestScore = Math.min(bestScore, 2);
      } else if (term.includes(normQuery) || term.includes(querySpaced)) {
        bestScore = Math.min(bestScore, 3);
      }
    }

    for (const club of clubTerms) {
      if (club === normQuery || club === querySpaced) {
        bestScore = Math.min(bestScore, 5);
      } else if (club.startsWith(querySpaced)) {
        bestScore = Math.min(bestScore, 6);
      } else if (club.includes(querySpaced)) {
        bestScore = Math.min(bestScore, 7);
      }
    }

    if (!Number.isFinite(bestScore) && tokens.length > 1) {
      bestScore = 8;
    }

    if (Number.isFinite(bestScore)) {
      scored.push({ player, score: bestScore });
    }
  }

  return scored
    .sort((a, b) => a.score - b.score || a.player.name.localeCompare(b.player.name))
    .slice(0, limit)
    .map((entry) => entry.player);
}

/**
 * Resolves a player record with live dynamically calculated age from birthDate.
 */
export function resolvePlayerWithLiveAge(
  raw: SharedPlayerRaw,
  now: Date = new Date(),
): SharedPlayer {
  return {
    ...raw,
    age: calculatePlayerAge(raw.birthDate, now),
    liveSource: 'baseline',
  };
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toValidUuidOrNull(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * Inserts a player data inaccuracy report into Supabase `public.data_reports`.
 */
export async function submitDataReport(
  input: SubmitDataReportInput,
): Promise<SubmitDataReportResult> {
  const playerName = input.playerName.trim();
  const comment = input.comment.trim();

  if (!playerName) {
    return { ok: false, error: 'Missing player or subject name.' };
  }
  if (comment.length < 3) {
    return { ok: false, error: 'Please add a short note (at least 3 characters).' };
  }
  if (comment.length > 500) {
    return { ok: false, error: 'Report note must be 500 characters or fewer.' };
  }
  if (!supabase) {
    return {
      ok: false,
      error: 'Reporting is unavailable right now because Supabase is not configured.',
    };
  }

  try {
    const userId = toValidUuidOrNull(getActiveUserId());
    const playerId = toValidUuidOrNull(input.playerId);
    const { error } = await supabase.from('data_reports').insert({
      player_id: playerId,
      player_name: playerName,
      mode: input.mode,
      comment,
      user_id: userId,
    });

    if (error) {
      console.warn('[GoalLine:DataReports] Insert failed:', {
        code: error.code,
        message: error.message,
      });
      return {
        ok: false,
        error: error.message || 'Could not submit report. Please try again.',
      };
    }

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error submitting report.';
    return { ok: false, error: message };
  }
}
