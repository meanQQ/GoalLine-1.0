import {
  getActivePlayersPool,
  resolvePlayerWithLiveAge,
} from '../services/playersData';
import type {
  ColumnMatchState,
  DirectionArrow,
  EvaluatedColumn,
  MysteryPlayer,
  MysteryPlayerGuessEvaluation,
  MysteryPlayerProgress,
} from '../types/mysteryPlayer';
import {
  pickSingleFromCycle,
} from './dailyArchive';
import { getUserStoragePrefix, isGuestOrUnauthenticated } from './auth';
import { getCurrentCetDateKey } from './dailyQuiz';
import { damerauLevenshtein, normalizeName } from './instantGrader';
import { MODE_SHARE_EMOJIS, formatCompactShareCard } from './share';

export const MAX_MYSTERY_PLAYER_ATTEMPTS = 8;

export function getMysteryPlayerPool(now: Date = new Date()): MysteryPlayer[] {
  return getActivePlayersPool().map((raw) => resolvePlayerWithLiveAge(raw, now));
}

export function getMysteryPlayerById(
  playerId: string,
  now: Date = new Date(),
): MysteryPlayer | null {
  const raw = getActivePlayersPool().find((p) => p.id === playerId);
  return raw ? resolvePlayerWithLiveAge(raw, now) : null;
}

export function getDailyMysteryPlayer(
  dateKey: string = getCurrentCetDateKey(),
  now: Date = new Date(),
): MysteryPlayer {
  const sortedPool = [...getActivePlayersPool()].sort((a, b) => a.id.localeCompare(b.id));
  const raw = pickSingleFromCycle(
    sortedPool,
    'mystery-player',
    dateKey,
    (player) => player.id,
  );
  return resolvePlayerWithLiveAge(raw, now);
}

/**
 * Keeps Mystery Player strictly synchronized with the verified src/data/players/ pool
 * so stats match Higher or Lower, Transfer Chain, and Daily Quiz identically.
 */
export async function hydrateActiveMysteryPlayers(
  _playerIds: string[],
): Promise<boolean> {
  return false;
}

export function searchMysteryPlayers(
  query: string,
  excludeIds: Set<string>,
  now: Date = new Date(),
  limit = 10,
): MysteryPlayer[] {
  const pool = getMysteryPlayerPool(now).filter((p) => !excludeIds.has(p.id));
  const normQuery = normalizeName(query);
  if (!normQuery) {
    return pool.slice(0, limit);
  }

  const scored: Array<{ player: MysteryPlayer; score: number }> = [];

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

function formatShortNumberTooltip(
  label: string,
  diff: number,
  thresholdLabel: string,
  state: ColumnMatchState,
  upVerb: string,
  downVerb: string,
): string {
  if (state === 'exact') return `Green: Exact ${label}`;
  const arrowHint = diff > 0 ? `▲ ${upVerb}` : `▼ ${downVerb}`;
  if (state === 'close') {
    return `Yellow: Within ${thresholdLabel} · ${arrowHint}`;
  }
  return `Miss: ${arrowHint}`;
}

function evaluateNumeric(
  guessVal: number,
  targetVal: number,
  closeThreshold: number,
  label: string,
  thresholdLabel: string,
  upVerb: string,
  downVerb: string,
): EvaluatedColumn<number> {
  const diff = targetVal - guessVal;
  const arrow: DirectionArrow = diff > 0 ? 'up' : diff < 0 ? 'down' : 'none';
  let state: ColumnMatchState = 'miss';
  if (diff === 0) {
    state = 'exact';
  } else if (Math.abs(diff) <= closeThreshold) {
    state = 'close';
  }
  return {
    value: guessVal,
    state,
    arrow,
    tooltip: formatShortNumberTooltip(label, diff, thresholdLabel, state, upVerb, downVerb),
  };
}

export function evaluateMysteryPlayerGuess(
  guess: MysteryPlayer,
  target: MysteryPlayer,
): MysteryPlayerGuessEvaluation {
  const isWinningGuess = guess.id === target.id;

  // 1. Team: Green = exact club (or both Free Agent); Yellow = same domestic country; Blue = same club continent
  const normGuessTeam = normalizeName(guess.team);
  const normTargetTeam = normalizeName(target.team);
  const normGuessCountry = normalizeName(guess.teamCountry);
  const normTargetCountry = normalizeName(target.teamCountry);

  let teamState: ColumnMatchState = 'miss';
  let teamTooltip = 'Miss: Different club & continent';

  if (normGuessTeam === normTargetTeam) {
    teamState = 'exact';
    teamTooltip =
      target.team === 'Free Agent'
        ? 'Green: Both are Free Agents'
        : `Green: Exact club (${target.team})`;
  } else if (target.team === 'Free Agent' || guess.team === 'Free Agent') {
    teamTooltip = 'Miss: Different club';
  } else if (normGuessCountry && normGuessCountry === normTargetCountry) {
    teamState = 'close';
    teamTooltip = `Yellow: Same club country (${guess.teamCountry})`;
  } else if (guess.teamContinent === target.teamContinent) {
    teamState = 'continent';
    teamTooltip = `Blue: Same club continent (${guess.teamContinent})`;
  }

  // 2. Country: Green = exact national team; Yellow = same continent (Europe != Asia, NA != SA)
  let countryState: ColumnMatchState = 'miss';
  let countryTooltip = `Miss: Different continent`;
  if (normalizeName(guess.country) === normalizeName(target.country)) {
    countryState = 'exact';
    countryTooltip = `Green: Exact nation (${target.country})`;
  } else if (guess.countryContinent === target.countryContinent) {
    countryState = 'close';
    countryTooltip = `Yellow: Same continent (${guess.countryContinent})`;
  }

  // 3. Position: Green = exact FIFA code; Yellow = same position group (DEF / MID / FWD)
  let positionState: ColumnMatchState = 'miss';
  let positionTooltip = `Miss: Different position group`;
  if (guess.position === target.position) {
    positionState = 'exact';
    positionTooltip = `Green: Exact position (${target.position})`;
  } else if (guess.positionGroup === target.positionGroup) {
    positionState = 'close';
    positionTooltip = `Yellow: Same group (${target.positionGroup})`;
  }

  // 4. Career Goals: Yellow within ±25 (or ±5 if either < 20 goals, e.g. GKs/defenders)
  const goalsThreshold = guess.careerGoals < 20 || target.careerGoals < 20 ? 5 : 25;
  const goalsThresholdLabel = goalsThreshold === 5 ? '±5 goals' : '±25 goals';

  return {
    guess,
    isWinningGuess,
    team: {
      value: guess.team,
      state: teamState,
      arrow: 'none',
      tooltip: teamTooltip,
    },
    country: {
      value: guess.country,
      state: countryState,
      arrow: 'none',
      tooltip: countryTooltip,
    },
    age: evaluateNumeric(
      guess.age,
      target.age,
      2,
      'age',
      '±2 yrs',
      'Mystery player is older',
      'Mystery player is younger',
    ),
    shirtNumber: evaluateNumeric(
      guess.shirtNumber,
      target.shirtNumber,
      5,
      'shirt',
      '±5',
      'Higher shirt',
      'Lower shirt',
    ),
    marketValueMillions: evaluateNumeric(
      guess.marketValueMillions,
      target.marketValueMillions,
      15,
      'market value',
      '±€15M',
      'Higher value',
      'Lower value',
    ),
    position: {
      value: guess.position,
      state: positionState,
      arrow: 'none',
      tooltip: positionTooltip,
    },
    careerGoals: evaluateNumeric(
      guess.careerGoals,
      target.careerGoals,
      goalsThreshold,
      'career goals',
      goalsThresholdLabel,
      'More goals',
      'Fewer goals',
    ),
    trophies: evaluateNumeric(
      guess.trophies,
      target.trophies,
      2,
      'trophies',
      '±2 trophies',
      'More trophies',
      'Fewer trophies',
    ),
    ballonDorTop30: evaluateNumeric(
      guess.ballonDorTop30,
      target.ballonDorTop30,
      1,
      "Bal. d'Or Top-30",
      '±1',
      'More Top-30 finishes',
      'Fewer Top-30 finishes',
    ),
  };
}

const MYSTERY_PROGRESS_SUFFIX = 'mystery_player_progress_v2';

function readMysteryProgressMap(): Record<string, MysteryPlayerProgress> {
  if (typeof localStorage === 'undefined' || isGuestOrUnauthenticated()) return {};
  try {
    const raw = localStorage.getItem(`${getUserStoragePrefix()}${MYSTERY_PROGRESS_SUFFIX}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, MysteryPlayerProgress>;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
    return {};
  } catch {
    return {};
  }
}

export function loadMysteryPlayerProgress(
  dateKey: string = getCurrentCetDateKey(),
): MysteryPlayerProgress | null {
  if (typeof localStorage === 'undefined' || isGuestOrUnauthenticated()) return null;
  try {
    const map = readMysteryProgressMap();
    const entry = map[dateKey];
    if (entry && entry.dateKey === dateKey && Array.isArray(entry.guessIds)) {
      return entry;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveMysteryPlayerProgress(progress: MysteryPlayerProgress): void {
  if (typeof localStorage === 'undefined' || isGuestOrUnauthenticated()) return;
  try {
    const map = readMysteryProgressMap();
    map[progress.dateKey] = progress;
    localStorage.setItem(`${getUserStoragePrefix()}${MYSTERY_PROGRESS_SUFFIX}`, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function clearMysteryPlayerProgress(
  dateKey: string = getCurrentCetDateKey(),
): void {
  if (typeof localStorage === 'undefined' || isGuestOrUnauthenticated()) return;
  try {
    const map = readMysteryProgressMap();
    if (map[dateKey]) {
      delete map[dateKey];
      localStorage.setItem(`${getUserStoragePrefix()}${MYSTERY_PROGRESS_SUFFIX}`, JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

export function buildMysteryPlayerShareText(
  dateKey: string,
  evaluations: MysteryPlayerGuessEvaluation[],
  won: boolean,
): string {
  const emojiRow = evaluations
    .map((ev, idx) => {
      if (ev.isWinningGuess) {
        return idx < 3 ? '⚽' : '🟩';
      }
      const states: ColumnMatchState[] = [
        ev.team.state,
        ev.country.state,
        ev.age.state,
        ev.shirtNumber.state,
        ev.marketValueMillions.state,
        ev.position.state,
        ev.careerGoals.state,
        ev.trophies.state,
        ev.ballonDorTop30.state,
      ];
      const exactCount = states.filter((s) => s === 'exact').length;
      const warmCount = states.filter((s) => s === 'exact' || s === 'close' || s === 'continent').length;
      if (exactCount >= 2 || warmCount >= 4) {
        return '🟨';
      }
      return '🟥';
    })
    .join('');

  const scoreLabel = won
    ? `${evaluations.length}/${MAX_MYSTERY_PLAYER_ATTEMPTS} guesses`
    : `X/${MAX_MYSTERY_PLAYER_ATTEMPTS} guesses`;

  const rankLabel = won
    ? evaluations.length <= 2
      ? 'Touchline Legend'
      : evaluations.length <= 4
        ? 'First-Team Pundit'
        : evaluations.length <= 6
          ? 'Tactical Analyst'
          : 'Academy Prospect'
    : 'Missed';

  return formatCompactShareCard({
    modeName: 'Mystery Player',
    modeEmoji: MODE_SHARE_EMOJIS.mystery_player,
    dailyDateKey: dateKey,
    scoreLabel,
    rankOrPercentile: rankLabel,
    emojiRow: emojiRow || '🟥',
  });
}
