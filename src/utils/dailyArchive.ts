import type {
  DailyModeId,
  RankTitle,
  RoundRecord,
  TransferChainHistorySummary,
} from '../types/game';
import { getUserStoragePrefix, isGuestOrUnauthenticated } from './auth';
import { getCurrentCetDateKey } from './dailyQuiz';

const DAILY_ARCHIVE_SUFFIX = 'daily_archive_v1';

export const ARCHIVE_START_DATE_KEY = '2026-12-16';
export const ARCHIVE_WINDOW_DAYS = 45;

export const DAILY_MODE_IDS: DailyModeId[] = [
  'rare_call',
  'mystery_player',
  'transfer_chain',
  'club_trail',
  'career_trail',
];

export interface DailyModeMeta {
  id: DailyModeId;
  title: string;
  subtitle: string;
  maxLabel: string;
}

export const DAILY_MODE_META: Record<DailyModeId, DailyModeMeta> = {
  rare_call: {
    id: 'rare_call',
    title: 'Rare Call',
    subtitle: '7 daily prompts · 1,400 pts max',
    maxLabel: '1,400 pts',
  },
  mystery_player: {
    id: 'mystery_player',
    title: 'Mystery Player',
    subtitle: '1 daily player · 8 attempts',
    maxLabel: '8 attempts',
  },
  transfer_chain: {
    id: 'transfer_chain',
    title: 'Transfer Chain',
    subtitle: '5 daily club chains · 1,000 pts max',
    maxLabel: '1,000 pts',
  },
  club_trail: {
    id: 'club_trail',
    title: 'Club Trail',
    subtitle: '5 daily club dossiers · 1,000 pts max',
    maxLabel: '1,000 pts',
  },
  career_trail: {
    id: 'career_trail',
    title: 'Career Trail',
    subtitle: '5 daily player dossiers · 1,000 pts max',
    maxLabel: '1,000 pts',
  },
};

export function isDailyModeId(mode: string): mode is DailyModeId {
  return (
    mode === 'rare_call' ||
    mode === 'mystery_player' ||
    mode === 'transfer_chain' ||
    mode === 'club_trail' ||
    mode === 'career_trail'
  );
}

/**
 * Deterministic 32-bit FNV-1a hash + Mulberry32 PRNG keyed by (scope, YYYY-MM-DD).
 * Ensures every player sees the exact same daily challenge for a given date.
 */
export function hashSeedString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createDateSeededPrng(scope: string, dateKey: string): () => number {
  let state = hashSeedString(`${scope}:${dateKey}`) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deterministicShuffle<T>(items: T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function shiftCetDateKey(dateKey: string, deltaDays: number): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateKey;
  }
  const [y, m, d] = parts;
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function parseCetDateUtcMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
}

export function getDayIndexFromLaunch(dateKey: string): number {
  const startMs = parseCetDateUtcMs(ARCHIVE_START_DATE_KEY) ?? 0;
  const targetMs = parseCetDateUtcMs(dateKey) ?? startMs;
  const delta = Math.round((targetMs - startMs) / 86400000);
  return delta >= 0 ? delta : Math.abs(delta);
}

function buildAdjustedCyclePermutation<T>(
  sortedItems: readonly T[],
  scope: string,
  cycleIndex: number,
  avoidSourceCount: number,
  protectFrontCount: number,
  idOf: (item: T) => string,
): T[] {
  const perm = deterministicShuffle(
    [...sortedItems],
    createDateSeededPrng(`${scope}-cycle`, String(cycleIndex)),
  );
  if (
    cycleIndex <= 0 ||
    avoidSourceCount <= 0 ||
    protectFrontCount <= 0 ||
    sortedItems.length <= protectFrontCount
  ) {
    return perm;
  }

  const prev = deterministicShuffle(
    [...sortedItems],
    createDateSeededPrng(`${scope}-cycle`, String(cycleIndex - 1)),
  );
  const cappedAvoid = Math.min(avoidSourceCount, sortedItems.length - protectFrontCount);
  if (cappedAvoid <= 0) return perm;

  const avoidIds = new Set(prev.slice(-cappedAvoid).map(idOf));
  const safeLimit = Math.min(protectFrontCount, perm.length);

  for (let i = 0; i < safeLimit; i++) {
    if (avoidIds.has(idOf(perm[i]))) {
      const swapIdx = perm.findIndex(
        (candidate, idx) => idx >= safeLimit && !avoidIds.has(idOf(candidate)),
      );
      if (swapIdx !== -1) {
        [perm[i], perm[swapIdx]] = [perm[swapIdx], perm[i]];
      }
    }
  }
  return perm;
}

/**
 * Deterministically picks 1 item per day from shuffled full cycles starting at ARCHIVE_START_DATE_KEY,
 * guaranteeing zero repeats until every item in the pool has appeared and zero back-to-back collisions.
 */
export function pickSingleFromCycle<T>(
  sortedItems: readonly T[],
  scope: string,
  dateKey: string,
  idOf: (item: T) => string,
): T {
  const dayIndex = getDayIndexFromLaunch(dateKey);
  const len = sortedItems.length;
  const cycleIndex = Math.floor(dayIndex / len);
  const offset = dayIndex % len;
  const perm = buildAdjustedCyclePermutation(sortedItems, scope, cycleIndex, 1, 1, idOf);
  return perm[offset];
}

/**
 * Deterministically picks a batch of `batchSize` distinct items per day across consecutive shuffled cycles,
 * guaranteeing no duplicate items on the same day or on adjacent days.
 */
export function pickBatchFromCycle<T>(
  sortedItems: readonly T[],
  batchSize: number,
  scope: string,
  dateKey: string,
  idOf: (item: T) => string,
): T[] {
  const len = sortedItems.length;
  if (len <= batchSize) {
    return deterministicShuffle([...sortedItems], createDateSeededPrng(scope, dateKey)).slice(
      0,
      batchSize,
    );
  }

  const rawDayIndex = getDayIndexFromLaunch(dateKey);
  const boundedDayIndex = rawDayIndex % Math.max(len * 4, 365);

  let cycle = 0;
  let bag: T[] = deterministicShuffle(
    [...sortedItems],
    createDateSeededPrng(`${scope}-cycle`, String(cycle)),
  );
  let prevIds = new Set<string>();
  let currentBatch: T[] = [];

  for (let day = 0; day <= boundedDayIndex; day++) {
    const picked: T[] = [];
    const deferred: T[] = [];
    const pickedIds = new Set<string>();

    for (const item of bag) {
      const id = idOf(item);
      if (picked.length < batchSize && !prevIds.has(id) && !pickedIds.has(id)) {
        picked.push(item);
        pickedIds.add(id);
      } else {
        deferred.push(item);
      }
    }

    while (picked.length < batchSize) {
      cycle += 1;
      const nextCycleItems = deterministicShuffle(
        [...sortedItems],
        createDateSeededPrng(`${scope}-cycle`, String(cycle)),
      );
      for (const item of nextCycleItems) {
        const id = idOf(item);
        if (picked.length < batchSize && !prevIds.has(id) && !pickedIds.has(id)) {
          picked.push(item);
          pickedIds.add(id);
        } else {
          deferred.push(item);
        }
      }
    }

    bag = deferred;
    prevIds = pickedIds;
    currentBatch = picked;
  }

  return currentBatch;
}

export function getArchiveDateKeys(
  todayDateKey: string = getCurrentCetDateKey(),
  days: number = ARCHIVE_WINDOW_DAYS,
): string[] {
  if (todayDateKey < ARCHIVE_START_DATE_KEY) {
    return [todayDateKey];
  }
  const result: string[] = [];
  for (let i = 0; i < days; i++) {
    const key = shiftCetDateKey(todayDateKey, -i);
    if (key < ARCHIVE_START_DATE_KEY) break;
    result.push(key);
  }
  return result.length > 0 ? result : [todayDateKey];
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatArchiveDateLabel(
  dateKey: string,
  todayDateKey: string = getCurrentCetDateKey(),
): { primary: string; tag?: string } {
  const parts = dateKey.split('-').map(Number);
  let primary = dateKey;
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const [y, m, d] = parts;
    const monthName = SHORT_MONTHS[m - 1] ?? String(m).padStart(2, '0');
    primary = `${monthName} ${d}, ${y}`;
  }
  const yesterdayKey = shiftCetDateKey(todayDateKey, -1);
  if (dateKey === todayDateKey) return { primary, tag: 'Today' };
  if (dateKey === yesterdayKey) return { primary, tag: 'Yesterday' };
  return { primary };
}

export interface DailyArchiveEntry {
  modeId: DailyModeId;
  dateKey: string;
  completedAt: string;
  status: 'won' | 'lost' | 'completed';
  score: number;
  maxScore: number;
  rank: RankTitle;
  compactSummary: string;
  mysteryProgress?: {
    targetPlayerId: string;
    guessIds: string[];
    won: boolean;
  };
  transferChainSummary?: TransferChainHistorySummary;
  records?: RoundRecord[];
}

type DailyArchiveStore = Record<DailyModeId, Record<string, DailyArchiveEntry>>;

function emptyStore(): DailyArchiveStore {
  return {
    rare_call: {},
    mystery_player: {},
    transfer_chain: {},
    club_trail: {},
    career_trail: {},
  };
}

function readArchiveStore(): DailyArchiveStore {
  if (typeof localStorage === 'undefined' || isGuestOrUnauthenticated()) return emptyStore();
  try {
    const raw = localStorage.getItem(`${getUserStoragePrefix()}${DAILY_ARCHIVE_SUFFIX}`);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<DailyArchiveStore>;
    return {
      rare_call: parsed.rare_call ?? {},
      mystery_player: parsed.mystery_player ?? {},
      transfer_chain: parsed.transfer_chain ?? {},
      club_trail: parsed.club_trail ?? {},
      career_trail: parsed.career_trail ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function writeArchiveStore(store: DailyArchiveStore): void {
  if (typeof localStorage === 'undefined' || isGuestOrUnauthenticated()) return;
  try {
    localStorage.setItem(`${getUserStoragePrefix()}${DAILY_ARCHIVE_SUFFIX}`, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function loadDailyArchiveMap(modeId: DailyModeId): Record<string, DailyArchiveEntry> {
  const store = readArchiveStore();
  return store[modeId] ?? {};
}

export function loadDailyArchiveEntry(
  modeId: DailyModeId,
  dateKey: string,
): DailyArchiveEntry | null {
  const map = loadDailyArchiveMap(modeId);
  return map[dateKey] ?? null;
}

export function saveDailyArchiveCompletion(entry: DailyArchiveEntry): DailyArchiveEntry {
  const store = readArchiveStore();
  store[entry.modeId] = {
    ...(store[entry.modeId] ?? {}),
    [entry.dateKey]: entry,
  };
  writeArchiveStore(store);
  return entry;
}

export function clearDailyArchiveEntry(modeId: DailyModeId, dateKey: string): void {
  const store = readArchiveStore();
  if (store[modeId] && store[modeId][dateKey]) {
    const copy = { ...store[modeId] };
    delete copy[dateKey];
    store[modeId] = copy;
    writeArchiveStore(store);
  }
}
