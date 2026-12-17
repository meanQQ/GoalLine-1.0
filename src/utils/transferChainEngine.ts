import { SHARED_PLAYERS_POOL } from '../data/players';
import type { CareerPathStep, SharedPlayerRaw } from '../types/mysteryPlayer';
import {
  createDateSeededPrng,
  deterministicShuffle,
  pickBatchFromCycle,
} from './dailyArchive';
import { getCurrentCetDateKey } from './dailyQuiz';
import { damerauLevenshtein, normalizeName } from './instantGrader';

export const TOTAL_TRANSFER_CHAIN_ROUNDS = 5;
export const TRANSFER_CHAIN_MAX_ROUND_POINTS = 200;
export const TRANSFER_CHAIN_HINT_PENALTY = 80;
export const TRANSFER_CHAIN_HINT_MAX_POINTS =
  TRANSFER_CHAIN_MAX_ROUND_POINTS - TRANSFER_CHAIN_HINT_PENALTY;
export const TRANSFER_CHAIN_MAX_MATCH_SCORE =
  TOTAL_TRANSFER_CHAIN_ROUNDS * TRANSFER_CHAIN_MAX_ROUND_POINTS;

export interface TransferChainRound {
  roundNumber: number;
  player: SharedPlayerRaw;
  careerPath: CareerPathStep[];
}

export interface TransferChainRoundResult {
  roundNumber: number;
  player: SharedPlayerRaw;
  careerPath: CareerPathStep[];
  guessedPlayer: SharedPlayerRaw;
  usedHint: boolean;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
}

export function countDistinctCareerClubs(steps: CareerPathStep[] | undefined): number {
  if (!steps || steps.length === 0) return 0;
  return new Set(steps.map((step) => normalizeName(step.club)).filter(Boolean)).size;
}

/**
 * Eligible players must have a verified senior career path with at least
 * 2 distinct senior clubs (strictly excluding one-club players).
 */
export function getTransferChainEligiblePool(): Array<
  SharedPlayerRaw & { careerPath: CareerPathStep[] }
> {
  return SHARED_PLAYERS_POOL.filter(
    (player): player is SharedPlayerRaw & { careerPath: CareerPathStep[] } =>
      Array.isArray(player.careerPath) && countDistinctCareerClubs(player.careerPath) >= 2,
  );
}

/**
 * Generates a deterministic 5-round Transfer Chain match for a given YYYY-MM-DD CET date.
 * Uses a non-repeating cycle schedule so players do not repeat back-to-back across consecutive days.
 */
export function generateDailyTransferChainMatch(
  dateKey: string = getCurrentCetDateKey(),
): TransferChainRound[] {
  const rand = createDateSeededPrng('transfer-chain-order', dateKey);
  const eligible = [...getTransferChainEligiblePool()].sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const richChains = eligible.filter((p) => countDistinctCareerClubs(p.careerPath) >= 3);
  const twoClubChains = eligible.filter((p) => countDistinctCareerClubs(p.careerPath) === 2);

  let selected: Array<SharedPlayerRaw & { careerPath: CareerPathStep[] }>;
  if (richChains.length >= 8 && twoClubChains.length >= 2) {
    const pickedRich = pickBatchFromCycle(
      richChains,
      4,
      'transfer-chain-rich',
      dateKey,
      (p) => p.id,
    );
    const pickedTwo = pickBatchFromCycle(
      twoClubChains,
      1,
      'transfer-chain-two',
      dateKey,
      (p) => p.id,
    );
    selected = [...pickedRich, ...pickedTwo];
  } else {
    selected = pickBatchFromCycle(
      eligible,
      TOTAL_TRANSFER_CHAIN_ROUNDS,
      'transfer-chain-all',
      dateKey,
      (p) => p.id,
    );
  }

  return deterministicShuffle(selected, rand).map((player, idx) => ({
    roundNumber: idx + 1,
    player,
    careerPath: player.careerPath,
  }));
}

export function generateTransferChainMatch(): TransferChainRound[] {
  return generateDailyTransferChainMatch(getCurrentCetDateKey());
}

/**
 * Matches strictly by player name and aliases (never by club or country)
 * across the shared player pool so the dropdown behaves identically to
 * Mystery Player without leaking who is in the Transfer Chain pool.
 */
export function searchTransferChainPlayers(
  query: string,
  excludeIds: Set<string> = new Set(),
  limit = 9,
): SharedPlayerRaw[] {
  const pool = SHARED_PLAYERS_POOL.filter((p) => !excludeIds.has(p.id));
  const normQuery = normalizeName(query);
  if (!normQuery) {
    return pool.slice(0, limit);
  }

  const scored: Array<{ player: SharedPlayerRaw; score: number }> = [];

  for (const player of pool) {
    const terms = [player.name, ...player.aliases].map(normalizeName).filter(Boolean);
    let bestScore = Infinity;

    for (const term of terms) {
      if (term === normQuery) {
        bestScore = Math.min(bestScore, 0);
      } else if (term.startsWith(normQuery)) {
        bestScore = Math.min(bestScore, 1);
      } else if (term.split(' ').some((tok) => tok.startsWith(normQuery))) {
        bestScore = Math.min(bestScore, 2);
      } else if (term.includes(normQuery)) {
        bestScore = Math.min(bestScore, 3);
      } else if (normQuery.length >= 3) {
        const tokens = term.split(' ');
        for (const tok of [...tokens, term]) {
          if (Math.abs(tok.length - normQuery.length) > 2) continue;
          const dist = damerauLevenshtein(normQuery, tok);
          const maxDist = tok.length <= 5 ? 1 : 2;
          if (dist <= maxDist) {
            bestScore = Math.min(bestScore, 10 + dist);
          }
        }
      }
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

export function evaluateTransferChainGuess(
  round: TransferChainRound,
  guessedPlayer: SharedPlayerRaw,
  usedHint: boolean,
): TransferChainRoundResult {
  const maxPoints = usedHint
    ? TRANSFER_CHAIN_HINT_MAX_POINTS
    : TRANSFER_CHAIN_MAX_ROUND_POINTS;
  const isCorrect = round.player.id === guessedPlayer.id;
  const pointsEarned = isCorrect ? maxPoints : 0;

  return {
    roundNumber: round.roundNumber,
    player: round.player,
    careerPath: round.careerPath,
    guessedPlayer,
    usedHint,
    isCorrect,
    pointsEarned,
    maxPoints,
  };
}
