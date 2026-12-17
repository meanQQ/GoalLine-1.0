import type {
  CareerTrailQuestion,
  RareCallAnswerOption,
  RareCallQuestion,
} from '../../types/game';
import type { SharedPlayerRaw } from '../../types/mysteryPlayer';
import { buildRareCallQuestion } from '../rareCallTypes';
import { SHARED_PLAYERS_POOL } from './index';

function normalizeLookupKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`.]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SHARED_PLAYER_BY_KEY = new Map<string, SharedPlayerRaw>();

for (const player of SHARED_PLAYERS_POOL) {
  const keys = [player.name, ...(player.aliases ?? [])];
  for (const rawKey of keys) {
    const key = normalizeLookupKey(rawKey);
    if (key && !SHARED_PLAYER_BY_KEY.has(key)) {
      SHARED_PLAYER_BY_KEY.set(key, player);
    }
  }
}

export function findSharedPlayerByNameOrAlias(
  name: string,
  aliases: string[] = [],
): SharedPlayerRaw | undefined {
  for (const candidate of [name, ...aliases]) {
    const found = SHARED_PLAYER_BY_KEY.get(normalizeLookupKey(candidate));
    if (found) return found;
  }
  return undefined;
}

function mergeDistinctAliases(
  primaryName: string,
  existing: string[] = [],
  fromShared: string[] = [],
): string[] {
  const seen = new Set<string>([normalizeLookupKey(primaryName)]);
  const merged: string[] = [];

  for (const alias of [...existing, ...fromShared]) {
    const clean = alias.trim();
    const key = normalizeLookupKey(clean);
    if (!clean || !key || seen.has(key)) continue;
    seen.add(key);
    merged.push(clean);
  }

  return merged;
}

/**
 * Enriches Career Trail questions with aliases from the shared 2026–27 player pool
 * so alternate spellings and nicknames match consistently across modes.
 */
export function syncCareerTrailWithSharedPlayers(
  question: CareerTrailQuestion,
): CareerTrailQuestion {
  const shared = findSharedPlayerByNameOrAlias(
    question.answer,
    question.acceptedAliases,
  );
  if (!shared) return question;

  const syncedAliases = mergeDistinctAliases(
    question.answer,
    question.acceptedAliases,
    [shared.name, ...(shared.aliases ?? [])],
  );

  return {
    ...question,
    acceptedAliases: syncedAliases,
  };
}

/**
 * Enriches Rare Call answer options with aliases from the shared 2026–27 player pool
 * whenever an answer corresponds to an active player or free agent in `src/data/players/`.
 */
export function syncRareCallWithSharedPlayers(
  question: RareCallQuestion,
): RareCallQuestion {
  let modified = false;
  const validAnswers: RareCallAnswerOption[] = question.validAnswers.map((ans) => {
    const shared = findSharedPlayerByNameOrAlias(ans.name, ans.aliases ?? []);
    if (!shared) return ans;

    const mergedAliases = mergeDistinctAliases(
      ans.name,
      ans.aliases ?? [],
      [shared.name, ...(shared.aliases ?? [])],
    );
    if (
      mergedAliases.length === (ans.aliases?.length ?? 0) &&
      mergedAliases.every((val, i) => val === ans.aliases?.[i])
    ) {
      return ans;
    }

    modified = true;
    return {
      ...ans,
      aliases: mergedAliases,
    };
  });

  return modified ? { ...question, validAnswers } : question;
}

function rankPoolAnswersByMarketValue(
  players: SharedPlayerRaw[],
  noteFormatter: (player: SharedPlayerRaw) => string,
): Array<readonly [string, number, string, string[]]> {
  const sorted = [...players].sort((a, b) => {
    if (b.marketValueMillions !== a.marketValueMillions) {
      return b.marketValueMillions - a.marketValueMillions;
    }
    return b.careerGoals + b.careerAssists - (a.careerGoals + a.careerAssists);
  });

  const count = sorted.length;
  return sorted.map((player, index) => {
    const progress = count > 1 ? index / (count - 1) : 1;
    // Top market-value stars sit in Common / Tap-In (12m–30m);
    // deeper active picks climb progressively to Rare / Worldie / 100m GOAT.
    const rarityWeight =
      index === count - 1
        ? 100
        : Math.min(97, Math.max(12, Math.round(12 + progress * 85)));

    const aliases = mergeDistinctAliases(player.name, player.aliases ?? []);
    return [player.name, rarityWeight, noteFormatter(player), aliases] as const;
  });
}

/**
 * Generates live Rare Call challenges directly from `SHARED_PLAYERS_POOL`
 * so any 2026–27 roster, shirt number, goal tally, or trophy update propagates automatically.
 */
export function buildSharedPoolRareCallQuestions(): RareCallQuestion[] {
  const pl100GoalScorers = SHARED_PLAYERS_POOL.filter(
    (p) =>
      p.teamCountry === 'England' &&
      p.team !== 'Free Agent' &&
      p.careerGoals >= 100,
  );

  const activeNumberTens = SHARED_PLAYERS_POOL.filter(
    (p) => p.shirtNumber === 10 && p.team !== 'Free Agent',
  );

  const topFourEuropeanSquads = SHARED_PLAYERS_POOL.filter((p) =>
    ['Real Madrid', 'Barcelona', 'Bayern Munich', 'Paris Saint-Germain'].includes(
      p.team,
    ),
  );

  const trophyRichActivePlayers = SHARED_PLAYERS_POOL.filter(
    (p) => p.trophies >= 15,
  );

  const activeBallonDorNominees = SHARED_PLAYERS_POOL.filter(
    (p) => p.ballonDorTop30,
  );

  const generated: RareCallQuestion[] = [];

  if (pl100GoalScorers.length >= 6) {
    generated.push(
      buildRareCallQuestion({
        id: 'cur-rare-pool-pl-100',
        topic: '2026–27 Premier League Centurions',
        prompt: 'Active Premier League Players with 100+ Senior Career Goals',
        criteria:
          'Name an active player currently registered to an English club (2026–27) with at least 100 senior career goals.',
        hint: 'Covers marquee Premier League forwards and midfielders—from Haaland, Saka, and Watkins to Gabriel Jesus, Bowen, and Welbeck.',
        difficulty: 3,
        note: 'Computed live from the 2026–27 active roster (career senior club + international goals).',
        explanation:
          'Erling Haaland and Bukayo Saka are headline picks, while veteran forwards and deeper squad scorers push into the 80m+ Worldie zone.',
        acceptedAnswers: rankPoolAnswersByMarketValue(
          pl100GoalScorers,
          (p) => `${p.team} · ${p.careerGoals} career goals`,
        ),
      }),
    );
  }

  if (activeNumberTens.length >= 8) {
    generated.push(
      buildRareCallQuestion({
        id: 'cur-rare-pool-shirt-10',
        topic: 'Active #10 Shirts',
        prompt: 'Active Players Wearing the #10 Shirt (2026–27)',
        criteria:
          'Name an active player wearing shirt #10 for their club in the 2026–27 roster.',
        hint: 'Includes headline #10s like Mbappe, Yamal, Cole Palmer, Musiala, Dembele, Lautaro, and Leao alongside international stars.',
        difficulty: 2,
        note: 'Computed live from verified 2026–27 club squad numbers.',
        explanation:
          'Kylian Mbappe, Lamine Yamal, and Jamal Musiala lead the popular picks, while clubs outside the usual headlines offer 85m+ rarity.',
        acceptedAnswers: rankPoolAnswersByMarketValue(
          activeNumberTens,
          (p) => `${p.team} · #10`,
        ),
      }),
    );
  }

  if (topFourEuropeanSquads.length >= 12) {
    generated.push(
      buildRareCallQuestion({
        id: 'cur-rare-pool-big-four',
        topic: 'European Superclub Squads',
        prompt:
          'Active Players at Real Madrid, Barcelona, Bayern Munich, or PSG (2026–27)',
        criteria:
          'Name any active player currently on the 2026–27 roster of Real Madrid, Barcelona, Bayern Munich, or Paris Saint-Germain.',
        hint: 'Spans headline stars (Bellingham, Yamal, Kane, Dembele, Rodri) as well as defenders, goalkeepers, and summer signings.',
        difficulty: 2,
        note: 'Computed live from the 2026–27 squads of Real Madrid, Barcelona, Bayern Munich, and PSG.',
        explanation:
          'Star forwards get typed in seconds, while squad defenders, backups, and emerging talents score highest on distance.',
        acceptedAnswers: rankPoolAnswersByMarketValue(
          topFourEuropeanSquads,
          (p) => `${p.team} · #${p.shirtNumber || '—'} (${p.position})`,
        ),
      }),
    );
  }

  if (trophyRichActivePlayers.length >= 10) {
    generated.push(
      buildRareCallQuestion({
        id: 'cur-rare-pool-trophies-15',
        topic: 'Active Serial Winners',
        prompt: 'Active Players with 15+ Senior Career Trophies',
        criteria:
          'Name an active player or free agent who has won at least 15 official senior club and international trophies.',
        hint: 'Ranges from Lionel Messi, Modric, Carvajal, and Marquinhos to Rodri, Valverde, Neuer, Kimmich, and Alaba.',
        difficulty: 3,
        note: 'Includes official senior club and senior international team trophies from the active player pool.',
        explanation:
          'Lionel Messi and Real Madrid veterans come to mind quickly, whereas full-backs and keepers with long title runs push toward 95m–100m.',
        acceptedAnswers: rankPoolAnswersByMarketValue(
          trophyRichActivePlayers,
          (p) => `${p.team} · ${p.trophies} trophies`,
        ),
      }),
    );
  }

  if (activeBallonDorNominees.length >= 12) {
    generated.push(
      buildRareCallQuestion({
        id: 'cur-rare-pool-ballon-dor',
        topic: "Ballon d'Or Pedigree",
        prompt: "Active Players with a Ballon d'Or Top-30 Nomination",
        criteria:
          "Name any active player or free agent who has earned a Ballon d'Or Top-30 finish.",
        hint: 'Covers winners (Messi, Rodri, Benzema, Modric, Dembele) plus recent contenders, goalkeepers, and defenders across Europe.',
        difficulty: 2,
        note: "Computed live from active players with verified Ballon d'Or Top-30 finishes.",
        explanation:
          'Picking recent podium winners is safe, while naming nominated goalkeepers, defenders, or veterans in smaller leagues pays huge distance.',
        acceptedAnswers: rankPoolAnswersByMarketValue(
          activeBallonDorNominees,
          (p) => `${p.team} · ${p.country}`,
        ),
      }),
    );
  }

  return generated;
}
