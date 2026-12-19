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
  'id, name, aliases, birth_date, current_club, team, team_country, team_continent, country, country_continent, shirt_number, market_value_millions, career_goals, career_assists, position, position_group, trophies, ballon_dor_top30, instagram_followers_millions, career_clubs';

const PUBLIC_PLAYERS_CORE_SELECT =
  'id, name, birth_date, current_club, country, position, market_value_millions, career_goals, career_assists, trophies, career_clubs';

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
  name: string;
  aliases?: string[] | null;
  birth_date?: string | null;
  current_club?: string | null;
  team?: string | null;
  team_country?: string | null;
  team_continent?: string | null;
  country?: string | null;
  country_continent?: string | null;
  shirt_number?: number | null;
  market_value_millions?: number | null;
  career_goals?: number | null;
  career_assists?: number | null;
  position?: string | null;
  position_group?: string | null;
  trophies?: number | null;
  ballon_dor_top30?: number | null;
  instagram_followers_millions?: number | null;
  career_clubs?: unknown;
}

export interface PlayersFetchResult {
  players: SharedPlayerRaw[];
  source: 'supabase' | 'local_fallback';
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
let inFlightHydration: Promise<PlayersFetchResult> | null = null;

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
 * Derives current_club from the Supabase row or from the `career_clubs` entry where `to === null`.
 */
export function deriveCurrentClubFromRecord(
  row: Pick<SupabasePlayerRow, 'current_club' | 'team' | 'career_clubs'>,
  fallbackClub?: string,
): string {
  const careerClubs = parseCareerClubsArray(row.career_clubs);
  const activeStint = [...careerClubs].reverse().find((entry) => {
    const clubName = (entry.club ?? entry.name ?? '').trim();
    return Boolean(clubName) && entry.to === null;
  });

  if (activeStint) {
    const name = (activeStint.club ?? activeStint.name ?? '').trim();
    if (name) return name;
  }

  const direct = (row.current_club ?? row.team ?? '').trim();
  if (direct) return direct;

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
  const id = String(row.id ?? '').trim();
  const name = String(row.name ?? '').trim();
  if (!id || !name) return null;

  const baseline = BASELINE_BY_ID.get(id);
  const birthDate = (row.birth_date ?? '').trim() || baseline?.birthDate || '1999-01-01';
  const rawPos = (row.position ?? '').trim().toUpperCase() as FifaPosition;
  const position: FifaPosition = VALID_POSITIONS.has(rawPos)
    ? rawPos
    : (baseline?.position ?? 'CM');

  const rawGroup = (row.position_group ?? '').trim().toUpperCase() as PositionGroup;
  const positionGroup: PositionGroup = VALID_POSITION_GROUPS.has(rawGroup)
    ? rawGroup
    : derivePositionGroup(position);

  const derivedTeam = deriveCurrentClubFromRecord(row, baseline?.team);
  const team =
    id === 'lookman' && derivedTeam.toLowerCase().includes('atalanta')
      ? 'Atletico Madrid'
      : derivedTeam;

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

  const country = (row.country ?? '').trim() || baseline?.country || 'Unknown';
  const rawCountryContinent = (row.country_continent ?? '').trim();
  const countryContinent: Continent = VALID_CONTINENTS.has(rawCountryContinent as Continent)
    ? (rawCountryContinent as Continent)
    : ((inferContinentFromCountry(country, baseline?.countryContinent ?? 'Europe') === 'Free Agent'
        ? 'Europe'
        : inferContinentFromCountry(country, baseline?.countryContinent ?? 'Europe')) as Continent);

  const aliases = Array.isArray(row.aliases)
    ? row.aliases.map((a) => String(a).trim()).filter(Boolean)
    : (baseline?.aliases ?? []);

  const shirtNumber =
    typeof row.shirt_number === 'number' && Number.isFinite(row.shirt_number)
      ? row.shirt_number
      : (baseline?.shirtNumber ?? 0);

  const marketValueMillions =
    typeof row.market_value_millions === 'number' && Number.isFinite(row.market_value_millions)
      ? row.market_value_millions
      : (baseline?.marketValueMillions ?? 0);

  const careerGoals =
    typeof row.career_goals === 'number' && Number.isFinite(row.career_goals)
      ? row.career_goals
      : (baseline?.careerGoals ?? 0);

  const careerAssists =
    typeof row.career_assists === 'number' && Number.isFinite(row.career_assists)
      ? row.career_assists
      : (baseline?.careerAssists ?? 0);

  const trophies =
    typeof row.trophies === 'number' && Number.isFinite(row.trophies)
      ? row.trophies
      : (baseline?.trophies ?? 0);

  const ballonDorTop30 =
    typeof row.ballon_dor_top30 === 'number' && Number.isFinite(row.ballon_dor_top30)
      ? row.ballon_dor_top30
      : (baseline?.ballonDorTop30 ?? 0);

  const instagramFollowersMillions =
    typeof row.instagram_followers_millions === 'number' &&
    Number.isFinite(row.instagram_followers_millions)
      ? row.instagram_followers_millions
      : baseline?.instagramFollowersMillions;

  const careerPath = mapCareerClubsToPath(row.career_clubs, baseline?.careerPath);

  return {
    id,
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
 * Fetches players from Supabase `public.players` (selecting public fields only),
 * gracefully falling back to the local static dataset if Supabase is unavailable,
 * errors, or returns an empty table.
 */
export async function fetchPlayersFromSupabase(): Promise<PlayersFetchResult> {
  if (!supabase) {
    return {
      players: SHARED_PLAYERS_POOL,
      source: 'local_fallback',
      error: 'Supabase client is not configured.',
    };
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
      console.warn('[GoalLine:Players] Falling back to static pool:', {
        code: queryResult.error.code,
        message: queryResult.error.message,
      });
      return {
        players: SHARED_PLAYERS_POOL,
        source: 'local_fallback',
        error: queryResult.error.message,
      };
    }

    const rows = (queryResult.data ?? []) as unknown as SupabasePlayerRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return {
        players: SHARED_PLAYERS_POOL,
        source: 'local_fallback',
      };
    }

    const mapped = rows
      .map(mapSupabaseRowToPlayer)
      .filter((p): p is SharedPlayerRaw => p !== null);

    if (mapped.length === 0) {
      return {
        players: SHARED_PLAYERS_POOL,
        source: 'local_fallback',
      };
    }

    // Merge remote rows over the local baseline so partial remote updates preserve complete rosters.
    const byId = new Map<string, SharedPlayerRaw>(
      SHARED_PLAYERS_POOL.map((p) => [p.id, p]),
    );
    for (const remotePlayer of mapped) {
      byId.set(remotePlayer.id, remotePlayer);
    }

    const merged = Array.from(byId.values());
    cachedPlayersPool = merged;
    cachedSource = 'supabase';

    return {
      players: merged,
      source: 'supabase',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected error fetching players.';
    console.warn('[GoalLine:Players] Exception; falling back to static pool:', message);
    return {
      players: SHARED_PLAYERS_POOL,
      source: 'local_fallback',
      error: message,
    };
  }
}

/**
 * Triggers a single non-blocking background hydration from Supabase `public.players`.
 */
export function hydratePlayersFromSupabase(): Promise<PlayersFetchResult> {
  if (cachedSource === 'supabase' && cachedPlayersPool) {
    return Promise.resolve({ players: cachedPlayersPool, source: 'supabase' });
  }
  if (inFlightHydration) return inFlightHydration;
  inFlightHydration = fetchPlayersFromSupabase().finally(() => {
    inFlightHydration = null;
  });
  return inFlightHydration;
}

/**
 * Synchronous accessor returning the hydrated Supabase-backed pool if loaded,
 * or the local static baseline pool otherwise.
 */
export function getActivePlayersPool(): SharedPlayerRaw[] {
  return cachedPlayersPool ?? SHARED_PLAYERS_POOL;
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
