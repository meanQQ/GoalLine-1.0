import { LLM_LOOKUP_CONFIG } from '../config/llmLookupConfig';
import type {
  Continent,
  FifaPosition,
  LlmPlayerLookupCacheEntry,
  LlmPlayerLookupFields,
  MysteryPlayer,
  MysteryPlayerRaw,
  PositionGroup,
} from '../types/mysteryPlayer';

const PLAYER_CACHE_STORAGE_KEY = 'goalline_llm_player_cache_v2';
const DAILY_QUOTA_STORAGE_KEY = 'goalline_llm_player_quota_v1';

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

const COUNTRY_TO_CONTINENT: Record<string, Continent> = {
  england: 'Europe',
  spain: 'Europe',
  germany: 'Europe',
  italy: 'Europe',
  france: 'Europe',
  portugal: 'Europe',
  netherlands: 'Europe',
  belgium: 'Europe',
  scotland: 'Europe',
  wales: 'Europe',
  'northern ireland': 'Europe',
  ireland: 'Europe',
  'republic of ireland': 'Europe',
  turkey: 'Europe',
  turkiye: 'Europe',
  greece: 'Europe',
  austria: 'Europe',
  switzerland: 'Europe',
  denmark: 'Europe',
  norway: 'Europe',
  sweden: 'Europe',
  croatia: 'Europe',
  serbia: 'Europe',
  slovenia: 'Europe',
  hungary: 'Europe',
  czechia: 'Europe',
  'czech republic': 'Europe',
  georgia: 'Europe',
  ukraine: 'Europe',
  russia: 'Europe',
  poland: 'Europe',
  usa: 'North America',
  'united states': 'North America',
  canada: 'North America',
  mexico: 'North America',
  brazil: 'South America',
  argentina: 'South America',
  colombia: 'South America',
  uruguay: 'South America',
  chile: 'South America',
  ecuador: 'South America',
  peru: 'South America',
  'saudi arabia': 'Asia',
  qatar: 'Asia',
  uae: 'Asia',
  'united arab emirates': 'Asia',
  japan: 'Asia',
  'south korea': 'Asia',
  uzbekistan: 'Asia',
  china: 'Asia',
  iran: 'Asia',
  egypt: 'Africa',
  morocco: 'Africa',
  senegal: 'Africa',
  cameroon: 'Africa',
  ghana: 'Africa',
  'ivory coast': 'Africa',
  "cote d'ivoire": 'Africa',
  guinea: 'Africa',
  'south africa': 'Africa',
  nigeria: 'Africa',
  algeria: 'Africa',
  tunisia: 'Africa',
  australia: 'Oceania',
  'new zealand': 'Oceania',
};

const inMemoryCache = new Map<string, LlmPlayerLookupCacheEntry>();
const inFlightRequests = new Map<string, Promise<LlmPlayerLookupCacheEntry | null>>();

/**
 * Pure local runtime age calculation from YYYY-MM-DD birthDate (zero network/API calls).
 */
export function computeAgeFromBirthDate(birthDate: string, now: Date = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!match) return 25;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const nowYear = now.getUTCFullYear();
  const nowMonth = now.getUTCMonth() + 1;
  const nowDay = now.getUTCDate();

  let age = nowYear - year;
  if (nowMonth < month || (nowMonth === month && nowDay < day)) {
    age -= 1;
  }
  return Math.max(15, Math.min(55, age));
}

export function derivePositionGroup(position: FifaPosition): PositionGroup {
  if (position === 'GK') return 'GK';
  if (position === 'CB' || position === 'LB' || position === 'RB') return 'DEF';
  if (position === 'CDM' || position === 'CM' || position === 'CAM') return 'MID';
  return 'FWD';
}

export function inferContinentFromCountry(
  teamCountry: string,
  fallbackContinent: Continent | 'Free Agent',
): Continent | 'Free Agent' {
  const key = teamCountry.trim().toLowerCase();
  if (!key || key === 'free agent') return 'Free Agent';
  return COUNTRY_TO_CONTINENT[key] ?? fallbackContinent;
}

/**
 * Parses and strictly validates structured JSON from any LLM response (direct JSON object,
 * OpenAI-style chat completion string, or fenced JSON string). Returns null on invalid data.
 */
export function parseAndValidateLlmPlayerJson(raw: unknown): LlmPlayerLookupFields | null {
  let candidate: unknown = raw;

  if (typeof raw === 'string') {
    const cleaned = raw
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return null;
    try {
      candidate = JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }

  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return null;
  }

  const obj = candidate as Record<string, unknown>;
  const rawTeam = typeof obj.team === 'string' ? obj.team.trim() : '';
  const rawTeamCountry = typeof obj.teamCountry === 'string' ? obj.teamCountry.trim() : '';
  const rawPosition = typeof obj.position === 'string' ? obj.position.trim().toUpperCase() : '';

  const shirtNumber = Number(obj.shirtNumber);
  const marketValueMillions = Number(obj.marketValueMillions);
  const careerGoals = Number(obj.careerGoals);
  const trophies = Number(obj.trophies);
  const ballonDorTop30 = Number(obj.ballonDorTop30);

  if (!rawTeam || rawTeam.length > 60) return null;
  if (!VALID_POSITIONS.has(rawPosition as FifaPosition)) return null;
  if (
    !Number.isFinite(shirtNumber) ||
    shirtNumber < 0 ||
    shirtNumber > 99 ||
    !Number.isFinite(marketValueMillions) ||
    marketValueMillions < 0 ||
    marketValueMillions > 500 ||
    !Number.isFinite(careerGoals) ||
    careerGoals < 0 ||
    careerGoals > 2000 ||
    !Number.isFinite(trophies) ||
    trophies < 0 ||
    trophies > 100 ||
    !Number.isFinite(ballonDorTop30) ||
    ballonDorTop30 < 0 ||
    ballonDorTop30 > 30
  ) {
    return null;
  }

  const isFreeAgent = /^free agent$/i.test(rawTeam);
  const team = isFreeAgent ? 'Free Agent' : rawTeam;
  const teamCountry = isFreeAgent ? 'Free Agent' : rawTeamCountry;
  if (!teamCountry) return null;

  return {
    team,
    teamCountry,
    shirtNumber: isFreeAgent ? 0 : Math.round(shirtNumber),
    marketValueMillions: Math.round(marketValueMillions * 10) / 10,
    careerGoals: Math.round(careerGoals),
    position: rawPosition as FifaPosition,
    trophies: Math.round(trophies),
    ballonDorTop30: Math.round(ballonDorTop30),
  };
}

function readStoredCache(): Record<string, LlmPlayerLookupCacheEntry> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PLAYER_CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LlmPlayerLookupCacheEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredCache(cache: Record<string, LlmPlayerLookupCacheEntry>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PLAYER_CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getCachedPlayerLookup(
  playerId: string,
  nowMs: number = Date.now(),
): LlmPlayerLookupCacheEntry | null {
  const mem = inMemoryCache.get(playerId);
  if (mem && nowMs - mem.fetchedAt <= LLM_LOOKUP_CONFIG.cacheTtlMs) {
    return mem;
  }

  const stored = readStoredCache();
  const entry = stored[playerId];
  if (
    entry &&
    typeof entry.fetchedAt === 'number' &&
    nowMs - entry.fetchedAt <= LLM_LOOKUP_CONFIG.cacheTtlMs
  ) {
    const validated = parseAndValidateLlmPlayerJson(entry);
    if (validated) {
      const normalized: LlmPlayerLookupCacheEntry = {
        ...validated,
        fetchedAt: entry.fetchedAt,
        source: entry.source === 'external' ? 'external' : 'server_gemini',
      };
      inMemoryCache.set(playerId, normalized);
      return normalized;
    }
  }
  return null;
}

export function setCachedPlayerLookup(
  playerId: string,
  fields: LlmPlayerLookupFields,
  source: 'external' | 'server_gemini',
  nowMs: number = Date.now(),
): LlmPlayerLookupCacheEntry {
  const entry: LlmPlayerLookupCacheEntry = {
    ...fields,
    fetchedAt: nowMs,
    source,
  };
  inMemoryCache.set(playerId, entry);
  const stored = readStoredCache();
  stored[playerId] = entry;
  writeStoredCache(stored);
  return entry;
}

function canMakeNetworkLookup(nowMs: number = Date.now()): boolean {
  if (typeof localStorage === 'undefined') return true;
  try {
    const todayKey = new Date(nowMs).toISOString().slice(0, 10);
    const raw = localStorage.getItem(DAILY_QUOTA_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date !== todayKey) return true;
    return (parsed.count ?? 0) < LLM_LOOKUP_CONFIG.maxDailyNetworkLookups;
  } catch {
    return true;
  }
}

function recordNetworkLookup(nowMs: number = Date.now()): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const todayKey = new Date(nowMs).toISOString().slice(0, 10);
    const raw = localStorage.getItem(DAILY_QUOTA_STORAGE_KEY);
    let count = 0;
    if (raw) {
      const parsed = JSON.parse(raw) as { date?: string; count?: number };
      if (parsed.date === todayKey && typeof parsed.count === 'number') {
        count = parsed.count;
      }
    }
    localStorage.setItem(
      DAILY_QUOTA_STORAGE_KEY,
      JSON.stringify({ date: todayKey, count: count + 1 }),
    );
  } catch {
    // ignore storage errors
  }
}

async function queryExternalLlmEndpoint(
  playerName: string,
  year: number,
  signal: AbortSignal,
): Promise<LlmPlayerLookupFields | null> {
  const { endpointUrl, apiKey, model } = LLM_LOOKUP_CONFIG;
  if (!endpointUrl || !apiKey) return null;

  const response = await fetch(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Return ONLY valid JSON with fields: team, teamCountry, shirtNumber, marketValueMillions, careerGoals, position (GK|CB|LB|RB|CDM|CM|CAM|LW|RW|ST), trophies (official senior club+country trophies only), ballonDorTop30. No markdown.',
        },
        {
          role: 'user',
          content: `Current verified ${year} profile for footballer "${playerName}". If free agent, use team="Free Agent", teamCountry="Free Agent", shirtNumber=0.`,
        },
      ],
    }),
    signal,
  });

  if (!response.ok) return null;
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) return null;

  // Support both OpenAI chat-completions shape and direct JSON payload shape
  const choices = Array.isArray(payload.choices) ? payload.choices : null;
  const content =
    choices && choices[0] && typeof choices[0] === 'object'
      ? (choices[0] as { message?: { content?: unknown } }).message?.content
      : payload;

  return parseAndValidateLlmPlayerJson(content);
}

async function queryServerGeminiLookup(
  playerName: string,
  year: number,
  signal: AbortSignal,
): Promise<LlmPlayerLookupFields | null> {
  if (!LLM_LOOKUP_CONFIG.useServerProxyFallback) return null;

  const response = await fetch('/api/player/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName, year }),
    signal,
  });

  if (!response.ok) return null;
  const json = (await response.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
  } | null;

  if (!json?.ok || !json.data) return null;
  return parseAndValidateLlmPlayerJson(json.data);
}

/**
 * Lazy per-player structured JSON lookup with 7-day localStorage cache.
 * Falls back gracefully to null (so caller uses local verified 2026 baseline) on
 * timeout, network error, daily quota guard, or invalid JSON.
 */
export async function lookupPlayerStats2026(
  playerName: string,
  playerId: string,
): Promise<LlmPlayerLookupCacheEntry | null> {
  const cached = getCachedPlayerLookup(playerId);
  if (cached) return cached;

  const existingPromise = inFlightRequests.get(playerId);
  if (existingPromise) return existingPromise;

  if (!canMakeNetworkLookup()) return null;

  const task = (async (): Promise<LlmPlayerLookupCacheEntry | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LLM_LOOKUP_CONFIG.requestTimeoutMs);

    try {
      recordNetworkLookup();

      if (LLM_LOOKUP_CONFIG.endpointUrl && LLM_LOOKUP_CONFIG.apiKey) {
        const externalData = await queryExternalLlmEndpoint(
          playerName,
          LLM_LOOKUP_CONFIG.targetYear,
          controller.signal,
        ).catch(() => null);
        if (externalData) {
          return setCachedPlayerLookup(playerId, externalData, 'external');
        }
      }

      const serverData = await queryServerGeminiLookup(
        playerName,
        LLM_LOOKUP_CONFIG.targetYear,
        controller.signal,
      ).catch(() => null);
      if (serverData) {
        return setCachedPlayerLookup(playerId, serverData, 'server_gemini');
      }

      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      inFlightRequests.delete(playerId);
    }
  })();

  inFlightRequests.set(playerId, task);
  return task;
}

/**
 * Resolves a verified baseline player record with live runtime age from birthDate,
 * keeping src/data/players/ as the single source of truth across all game modes.
 */
export function resolveMysteryPlayerRecord(
  raw: MysteryPlayerRaw,
  now: Date = new Date(),
): MysteryPlayer {
  return {
    ...raw,
    age: computeAgeFromBirthDate(raw.birthDate, now),
    liveSource: 'baseline',
  };
}
