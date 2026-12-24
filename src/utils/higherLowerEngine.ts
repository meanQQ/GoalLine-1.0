import { getPlayerCareerGA } from '../data/players';
import {
  getActivePlayersPool,
  resolvePlayerWithLiveAge,
} from '../services/playersData';
import type { HigherLowerVariant } from '../types/game';
import type { SharedPlayer } from '../types/mysteryPlayer';
import { fisherYatesShuffle, pickUnseenWithCycle } from './storage';

export const TOTAL_HIGHER_LOWER_ROUNDS = 10;

export type { HigherLowerVariant };
export type HigherLowerMetric =
  | 'goals'
  | 'assists'
  | 'ga'
  | 'age'
  | 'instagram'
  | 'market_value';
export type HigherLowerChoice = 'higher' | 'lower';

export interface HigherLowerMetricMeta {
  code: 'G' | 'A' | 'G+A' | 'AGE' | 'IG' | '€M';
  label: string;
  shortUnit: string;
  detail: string;
}

export interface HigherLowerVariantMeta {
  id: HigherLowerVariant;
  title: string;
  shortLabel: string;
  subtitle: string;
}

export interface HigherLowerRound {
  roundNumber: number;
  variant: HigherLowerVariant;
  metric: HigherLowerMetric;
  playerA: SharedPlayer;
  playerB: SharedPlayer;
  statA: number;
  statB: number;
}

export interface HigherLowerRoundResult extends HigherLowerRound {
  choice: HigherLowerChoice;
  isCorrect: boolean;
  isTie: boolean;
  feedback: string;
}

const STATS_METRICS: HigherLowerMetric[] = ['goals', 'assists', 'ga'];
const OFF_PITCH_METRICS: HigherLowerMetric[] = ['age', 'instagram'];
const MIX_METRICS: HigherLowerMetric[] = [
  'goals',
  'assists',
  'ga',
  'age',
  'instagram',
  'market_value',
];

function isGoalkeeper(player: Pick<SharedPlayer, 'position' | 'positionGroup'>): boolean {
  const pos = String(player.position ?? '').trim().toUpperCase();
  const group = String(player.positionGroup ?? '').trim().toUpperCase();
  return group === 'GK' || pos === 'GK' || pos === 'GOALKEEPER';
}

function isAttackingMetric(metric: HigherLowerMetric): boolean {
  return metric === 'goals' || metric === 'assists' || metric === 'ga';
}

function isExtremeOutlierPair(valA: number, valB: number): boolean {
  const high = Math.max(valA, valB);
  const low = Math.min(valA, valB);
  if (low === 0 && high >= 20) return true;
  if (low > 0 && high / low > 5) return true;
  return false;
}

export function getHigherLowerVariantMeta(variant: HigherLowerVariant): HigherLowerVariantMeta {
  if (variant === 'off_pitch') {
    return {
      id: 'off_pitch',
      title: 'Higher or Lower: Off-Pitch',
      shortLabel: 'Higher or Lower: Off-Pitch',
      subtitle: 'Live age from birth date and verified public Instagram followers.',
    };
  }
  if (variant === 'transfers') {
    return {
      id: 'transfers',
      title: 'Higher or Lower: Transfers',
      shortLabel: 'Higher or Lower: Transfers',
      subtitle: 'Verified player transfer market valuations (€M) across active squads.',
    };
  }
  if (variant === 'mix') {
    return {
      id: 'mix',
      title: 'Higher or Lower: Mix',
      shortLabel: 'Higher or Lower: Mix',
      subtitle: 'Random mix across career Stats, Off-Pitch, and Transfer market value (€M).',
    };
  }
  return {
    id: 'stats',
    title: 'Higher or Lower: Stats',
    shortLabel: 'Higher or Lower: Stats',
    subtitle: 'Senior career Goals (G), Assists (A), and Total G+A across active players.',
  };
}

export function getHigherLowerMetricMeta(metric: HigherLowerMetric): HigherLowerMetricMeta {
  if (metric === 'goals') {
    return {
      code: 'G',
      label: 'Career Goals',
      shortUnit: 'goals',
      detail: 'Senior club + senior international goals',
    };
  }
  if (metric === 'assists') {
    return {
      code: 'A',
      label: 'Career Assists',
      shortUnit: 'assists',
      detail: 'Senior club + senior international assists',
    };
  }
  if (metric === 'ga') {
    return {
      code: 'G+A',
      label: 'Total G+A',
      shortUnit: 'G+A',
      detail: 'Combined senior career goals + assists',
    };
  }
  if (metric === 'age') {
    return {
      code: 'AGE',
      label: 'Player Age',
      shortUnit: 'yrs',
      detail: 'Live age computed from verified birth date',
    };
  }
  if (metric === 'market_value') {
    return {
      code: '€M',
      label: 'Market Value',
      shortUnit: 'market value',
      detail: 'Verified 2026/27 transfer market valuation in EUR millions',
    };
  }
  return {
    code: 'IG',
    label: 'Instagram Followers',
    shortUnit: 'followers',
    detail: 'Verified public Instagram follower count (only players with verified data)',
  };
}

export function formatHigherLowerStat(value: number, metric: HigherLowerMetric): string {
  if (metric === 'market_value') {
    const formatted = Number.isInteger(value) ? String(value) : String(Number(value.toFixed(1)));
    return `€${formatted}M`;
  }
  if (metric === 'instagram') {
    const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1);
    return `${formatted}M`;
  }
  if (metric === 'age') {
    return `${value} yrs`;
  }
  return value.toLocaleString('en-US');
}

export function getPlayerStatForMetric(
  player: Pick<
    SharedPlayer,
    | 'careerGoals'
    | 'careerAssists'
    | 'age'
    | 'instagramFollowersMillions'
    | 'marketValueMillions'
  >,
  metric: HigherLowerMetric,
): number {
  if (metric === 'goals') return player.careerGoals;
  if (metric === 'assists') return player.careerAssists;
  if (metric === 'ga') return getPlayerCareerGA(player);
  if (metric === 'age') return player.age;
  if (metric === 'market_value') return player.marketValueMillions;
  return player.instagramFollowersMillions ?? 0;
}

function buildPairsWithoutIntraMatchDuplicates(
  players: SharedPlayer[],
  metricForPair: (idx: number) => HigherLowerMetric,
  roundCount: number,
): Array<{ playerA: SharedPlayer; playerB: SharedPlayer; metric: HigherLowerMetric }> {
  const ordered = fisherYatesShuffle(players);
  const pairs: Array<{ playerA: SharedPlayer; playerB: SharedPlayer; metric: HigherLowerMetric }> = [];

  for (let i = 0; i < roundCount; i++) {
    const aIdx = i * 2;
    const bIdx = i * 2 + 1;
    if (bIdx >= ordered.length) break;
    const metric = metricForPair(i);
    let playerA = ordered[aIdx];
    let playerB = ordered[bIdx];

    const valA = getPlayerStatForMetric(playerA, metric);
    const valB = getPlayerStatForMetric(playerB, metric);
    const attacking = isAttackingMetric(metric);

    // Prefer non-tied, non-extreme comparisons when a later unused slot swaps cleanly
    if (valA === valB || (attacking && isExtremeOutlierPair(valA, valB))) {
      let swapCandidate = -1;
      if (attacking) {
        swapCandidate = ordered.findIndex((cand, idx) => {
          if (idx <= bIdx) return false;
          const candVal = getPlayerStatForMetric(cand, metric);
          return candVal !== valA && !isExtremeOutlierPair(valA, candVal);
        });
      }
      if (swapCandidate === -1 && valA === valB) {
        swapCandidate = ordered.findIndex(
          (cand, idx) => idx > bIdx && getPlayerStatForMetric(cand, metric) !== valA,
        );
      }
      if (swapCandidate !== -1) {
        [ordered[bIdx], ordered[swapCandidate]] = [ordered[swapCandidate], ordered[bIdx]];
        playerB = ordered[bIdx];
      }
    }

    pairs.push({ playerA, playerB, metric });
  }

  return pairs;
}

/**
 * Generates a 10-round Higher or Lower match from the shared active/free-agent pool.
 * - Uses Fisher-Yates shuffling + per-variant seen-ID tracking so players do not repeat
 *   within a match or across consecutive matches until the pool is exhausted, then cycles cleanly.
 */
export function generateHigherLowerMatch(
  variant: HigherLowerVariant = 'stats',
  now: Date = new Date(),
  totalRounds: number = TOTAL_HIGHER_LOWER_ROUNDS,
): HigherLowerRound[] {
  const pool: SharedPlayer[] = getActivePlayersPool().map((raw) =>
    resolvePlayerWithLiveAge(raw, now),
  );
  const igPool = pool.filter(
    (p) => typeof p.instagramFollowersMillions === 'number' && p.instagramFollowersMillions > 0,
  );
  const transferPool = pool.filter(
    (p) => typeof p.marketValueMillions === 'number' && p.marketValueMillions > 0,
  );

  if (pool.length < 2) {
    return [];
  }

  if (variant === 'mix') {
    const outfieldPool = pool.filter((p) => !isGoalkeeper(p));
    const cleanAttackingPool = outfieldPool.filter(
      (p) => p.careerGoals > 0 && p.careerAssists > 0,
    );
    const statsPool =
      cleanAttackingPool.length >= 2
        ? cleanAttackingPool
        : outfieldPool.length >= 2
          ? outfieldPool
          : pool;

    const availableMixMetrics = MIX_METRICS.filter((metric) => {
      if (metric === 'instagram') return igPool.length >= 2;
      if (metric === 'market_value') return transferPool.length >= 2;
      if (isAttackingMetric(metric)) return statsPool.length >= 2;
      return pool.length >= 2;
    });

    const metricPoolSource =
      availableMixMetrics.length > 0 ? availableMixMetrics : (['age'] as HigherLowerMetric[]);
    const scheduledMetrics: HigherLowerMetric[] = [];
    while (scheduledMetrics.length < totalRounds) {
      scheduledMetrics.push(...fisherYatesShuffle(metricPoolSource));
    }
    const plannedMetrics = fisherYatesShuffle(scheduledMetrics.slice(0, totalRounds));

    const usedPlayerIds = new Set<string>();
    const pickPairForMetric = (metric: HigherLowerMetric): [SharedPlayer, SharedPlayer] | null => {
      const basePool =
        metric === 'instagram'
          ? igPool
          : metric === 'market_value'
            ? transferPool
            : isAttackingMetric(metric)
              ? statsPool
              : pool;
      if (basePool.length < 2) return null;

      const unseenCandidates = fisherYatesShuffle(
        pickUnseenWithCycle({
          items: basePool,
          count: Math.min(basePool.length, totalRounds * 2),
          modeKey: `higher_lower_mix_${metric}`,
          getId: (p) => p.id,
        }),
      );
      const fresh = unseenCandidates.filter((p) => !usedPlayerIds.has(p.id));
      const fallbackFresh =
        fresh.length >= 2 ? fresh : fisherYatesShuffle(basePool.filter((p) => !usedPlayerIds.has(p.id)));
      const candidates = fallbackFresh.length >= 2 ? fallbackFresh : fisherYatesShuffle(basePool);

      const playerA = candidates[0];
      const valA = getPlayerStatForMetric(playerA, metric);
      const attacking = isAttackingMetric(metric);

      let playerB = candidates.slice(1).find((cand) => {
        const valB = getPlayerStatForMetric(cand, metric);
        return valB !== valA && (!attacking || !isExtremeOutlierPair(valA, valB));
      });
      if (!playerB) {
        playerB = candidates.slice(1).find((cand) => getPlayerStatForMetric(cand, metric) !== valA);
      }
      if (!playerB) {
        playerB = candidates[1];
      }
      if (!playerA || !playerB || playerA.id === playerB.id) return null;

      usedPlayerIds.add(playerA.id);
      usedPlayerIds.add(playerB.id);
      return [playerA, playerB];
    };

    const rounds: HigherLowerRound[] = [];
    for (const metric of plannedMetrics) {
      const pair = pickPairForMetric(metric);
      if (!pair) continue;
      const [playerA, playerB] = pair;
      rounds.push({
        roundNumber: rounds.length + 1,
        variant: 'mix',
        metric,
        playerA,
        playerB,
        statA: getPlayerStatForMetric(playerA, metric),
        statB: getPlayerStatForMetric(playerB, metric),
      });
    }
    return rounds;
  }

  if (variant === 'transfers') {
    const selected = pickUnseenWithCycle({
      items: transferPool,
      count: totalRounds * 2,
      modeKey: 'higher_lower_transfers',
      getId: (p) => p.id,
    });
    const paired = buildPairsWithoutIntraMatchDuplicates(
      selected,
      () => 'market_value',
      totalRounds,
    );
    return paired.map(({ playerA, playerB, metric }, idx) => ({
      roundNumber: idx + 1,
      variant,
      metric,
      playerA,
      playerB,
      statA: getPlayerStatForMetric(playerA, metric),
      statB: getPlayerStatForMetric(playerB, metric),
    }));
  }

  if (variant === 'stats') {
    const outfieldPool = pool.filter((p) => !isGoalkeeper(p));
    const cleanAttackingPool = outfieldPool.filter(
      (p) => p.careerGoals > 0 && p.careerAssists > 0,
    );
    const statsCandidatePool =
      cleanAttackingPool.length >= totalRounds * 2
        ? cleanAttackingPool
        : outfieldPool.length >= 2
          ? outfieldPool
          : pool;

    const selected = pickUnseenWithCycle({
      items: statsCandidatePool,
      count: totalRounds * 2,
      modeKey: 'higher_lower_stats',
      getId: (p) => p.id,
    });
    const metricSchedule: HigherLowerMetric[] = [];
    while (metricSchedule.length < totalRounds) {
      metricSchedule.push(...fisherYatesShuffle(STATS_METRICS));
    }
    const paired = buildPairsWithoutIntraMatchDuplicates(
      selected,
      (idx) => metricSchedule[idx],
      totalRounds,
    );
    return paired.map(({ playerA, playerB, metric }, idx) => ({
      roundNumber: idx + 1,
      variant,
      metric,
      playerA,
      playerB,
      statA: getPlayerStatForMetric(playerA, metric),
      statB: getPlayerStatForMetric(playerB, metric),
    }));
  }

  // 'off_pitch' variant: mix age (full pool) and Instagram (verified IG pool) without repeating IDs in-match
  const availableOffPitch =
    igPool.length >= 2 ? OFF_PITCH_METRICS : (['age'] as HigherLowerMetric[]);
  const metricsForMatch: HigherLowerMetric[] = [];
  while (metricsForMatch.length < totalRounds) {
    metricsForMatch.push(...fisherYatesShuffle(availableOffPitch));
  }
  const plannedMetrics = fisherYatesShuffle(metricsForMatch.slice(0, totalRounds));
  const igCountNeeded = plannedMetrics.filter((m) => m === 'instagram').length * 2;
  const ageCountNeeded = plannedMetrics.filter((m) => m === 'age').length * 2;

  const pickedIg = fisherYatesShuffle(
    pickUnseenWithCycle({
      items: igPool,
      count: igCountNeeded,
      modeKey: 'higher_lower_off_pitch_ig',
      getId: (p) => p.id,
    }),
  );
  const pickedIgIds = new Set(pickedIg.map((p) => p.id));
  const ageCandidates = pool.filter((p) => !pickedIgIds.has(p.id));
  const pickedAge = fisherYatesShuffle(
    pickUnseenWithCycle({
      items: ageCandidates.length >= ageCountNeeded ? ageCandidates : pool,
      count: ageCountNeeded,
      modeKey: 'higher_lower_off_pitch_age',
      getId: (p) => p.id,
    }),
  );

  let igCursor = 0;
  let ageCursor = 0;
  const rounds: HigherLowerRound[] = [];

  for (let i = 0; i < plannedMetrics.length; i++) {
    const metric = plannedMetrics[i];
    const source = metric === 'instagram' ? pickedIg : pickedAge;
    const cursor = metric === 'instagram' ? igCursor : ageCursor;
    if (cursor + 1 >= source.length) continue;
    const playerA = source[cursor];
    const playerB = source[cursor + 1];
    if (metric === 'instagram') {
      igCursor += 2;
    } else {
      ageCursor += 2;
    }

    rounds.push({
      roundNumber: rounds.length + 1,
      variant,
      metric,
      playerA,
      playerB,
      statA: getPlayerStatForMetric(playerA, metric),
      statB: getPlayerStatForMetric(playerB, metric),
    });
  }

  return rounds;
}

/**
 * Evaluates a user's Higher/Lower pick.
 * Ties (statA === statB) are handled cleanly & fairly by awarding the point with clear tie feedback.
 */
export function evaluateHigherLowerPick(
  round: HigherLowerRound,
  choice: HigherLowerChoice,
): HigherLowerRoundResult {
  const meta = getHigherLowerMetricMeta(round.metric);
  const isTie = round.statA === round.statB;
  const isCorrect = isTie
    ? true
    : choice === 'higher'
      ? round.statB > round.statA
      : round.statB < round.statA;

  const formattedA = formatHigherLowerStat(round.statA, round.metric);
  const formattedB = formatHigherLowerStat(round.statB, round.metric);

  let feedback: string;
  if (isTie) {
    if (round.metric === 'age') {
      feedback = `Same age at ${formattedB} (Tie) — Point awarded!`;
    } else if (round.metric === 'market_value') {
      feedback = `Same valuation at ${formattedB} (Tie) — Point awarded!`;
    } else {
      feedback = `Level on ${formattedB} ${round.metric === 'instagram' ? 'followers' : meta.shortUnit} (Tie) — Point awarded!`;
    }
  } else if (round.metric === 'age') {
    const relation = round.statB > round.statA ? 'older' : 'younger';
    feedback = isCorrect
      ? `Correct — ${round.playerB.name} is ${formattedB} (${relation} than ${formattedA}).`
      : `Missed — ${round.playerB.name} is ${formattedB} (${relation} than ${formattedA}).`;
  } else if (round.metric === 'market_value') {
    const relation = round.statB > round.statA ? 'higher' : 'lower';
    feedback = isCorrect
      ? `Correct — ${round.playerB.name} is valued at ${formattedB} (${relation} than ${formattedA}).`
      : `Missed — ${round.playerB.name} is valued at ${formattedB} (${relation} than ${formattedA}).`;
  } else {
    const relation = round.statB > round.statA ? 'higher' : 'lower';
    const unitSuffix = round.metric === 'instagram' ? ' followers' : ` ${meta.shortUnit}`;
    feedback = isCorrect
      ? `Correct — ${round.playerB.name} has ${formattedB}${unitSuffix} (${relation} than ${formattedA}).`
      : `Missed — ${round.playerB.name} has ${formattedB}${unitSuffix} (${relation} than ${formattedA}).`;
  }

  return {
    ...round,
    choice,
    isCorrect,
    isTie,
    feedback,
  };
}
