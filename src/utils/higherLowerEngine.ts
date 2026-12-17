import { SHARED_PLAYERS_POOL, getPlayerCareerGA } from '../data/players';
import { resolveMysteryPlayerRecord } from '../services/llmPlayerLookup';
import type { HigherLowerVariant } from '../types/game';
import type { SharedPlayer } from '../types/mysteryPlayer';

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

function pickDistinctPair(candidates: SharedPlayer[]): [SharedPlayer, SharedPlayer] | null {
  if (candidates.length < 2) return null;
  const idxA = Math.floor(Math.random() * candidates.length);
  let idxB = Math.floor(Math.random() * (candidates.length - 1));
  if (idxB >= idxA) idxB += 1;
  return [candidates[idxA], candidates[idxB]];
}

/**
 * Generates a 10-round Higher or Lower match from the shared active/free-agent pool.
 * - Each round picks 2 distinct players (playerA.id !== playerB.id).
 * - Full replacement across rounds: any player may appear multiple times across the 10 rounds.
 * - In 'stats' variant: randomly chooses G, A, or G+A per round across the full pool.
 * - In 'off_pitch' variant: randomly chooses Age (full pool) or Instagram Followers (verified IG pool only).
 * - In 'transfers' variant: compares verified transfer market value (€M) across the full pool.
 */
export function generateHigherLowerMatch(
  variant: HigherLowerVariant = 'stats',
  now: Date = new Date(),
  totalRounds: number = TOTAL_HIGHER_LOWER_ROUNDS,
): HigherLowerRound[] {
  const pool: SharedPlayer[] = SHARED_PLAYERS_POOL.map((raw) =>
    resolveMysteryPlayerRecord(raw, now),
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

  const rounds: HigherLowerRound[] = [];
  for (let i = 0; i < totalRounds; i++) {
    let metric: HigherLowerMetric;
    if (variant === 'stats') {
      metric = STATS_METRICS[Math.floor(Math.random() * STATS_METRICS.length)];
    } else if (variant === 'transfers') {
      metric = 'market_value';
    } else {
      const availableOffPitch =
        igPool.length >= 2 ? OFF_PITCH_METRICS : (['age'] as HigherLowerMetric[]);
      metric = availableOffPitch[Math.floor(Math.random() * availableOffPitch.length)];
    }

    const candidates =
      metric === 'instagram' ? igPool : metric === 'market_value' ? transferPool : pool;
    const pair = pickDistinctPair(candidates);
    if (!pair) continue;
    const [playerA, playerB] = pair;

    rounds.push({
      roundNumber: i + 1,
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
