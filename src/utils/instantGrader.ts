import {
  getResolvedRareCallAnswers,
  isDisallowedByRulePosition,
} from '../data/rareCallRuleEngine';
import type {
  CareerTrailQuestion,
  ChronologyQuestion,
  ChronologyResultItem,
  ClubTrailQuestion,
  FootballIqQuestion,
  GradeResponse,
  MatchQuestion,
  RareCallAnswerOption,
  RareCallQuestion,
  RarityTier,
  StatComparisonQuestion,
  TrueFalseQuestion,
} from '../types/game';

export function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const CLUB_ABBREVIATION_MAP: Record<string, string> = {
  'man utd': 'manchester united',
  'man united': 'manchester united',
  'manchester utd': 'manchester united',
  'man city': 'manchester city',
  'psg': 'paris saint germain',
  'paris sg': 'paris saint germain',
  'paris st germain': 'paris saint germain',
  'bvb': 'borussia dortmund',
  'dortmund': 'borussia dortmund',
  'barca': 'barcelona',
  'fc barcelona': 'barcelona',
  'spurs': 'tottenham hotspur',
  'tottenham': 'tottenham hotspur',
  'inter': 'inter milan',
  'internazionale': 'inter milan',
  'inter milano': 'inter milan',
  'juve': 'juventus',
  'hsv': 'hamburger sv',
  'hamburg': 'hamburger sv',
  'psv': 'psv eindhoven',
  'wolves': 'wolverhampton wanderers',
  'om': 'olympique marseille',
  'fc porto': 'porto',
  'ssc napoli': 'napoli',
  'fc bayern': 'bayern munich',
  'bayern': 'bayern munich',
  'atleti': 'atletico madrid',
  'atletico': 'atletico madrid',
  'real': 'real madrid',
  'notts forest': 'nottingham forest',
  'european cup': 'uefa champions league',
  'european champion clubs cup': 'uefa champions league',
  'champions league': 'uefa champions league',
  'ucl': 'uefa champions league',
  'cl': 'uefa champions league',
};

export const COMPETITION_ALIAS_GROUPS: Record<string, string[]> = {
  'uefa champions league': [
    'uefa champions league',
    'champions league',
    'european cup',
    'european champion clubs cup',
    'ucl',
    'cl',
    'лига чемпионов',
    'лига чемпионов уефа',
    'лч',
  ],
};

export function normalizeCompetitionAlias(value: string): string {
  const cleaned = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [canonical, aliases] of Object.entries(COMPETITION_ALIAS_GROUPS)) {
    if (aliases.includes(cleaned)) return canonical;
  }
  return cleaned;
}

const NAME_PARTICLES = new Set([
  'van',
  'von',
  'der',
  'den',
  'de',
  'da',
  'das',
  'do',
  'dos',
  'del',
  'di',
  'la',
  'le',
  'el',
  'al',
  'san',
  'saint',
  'st',
]);

const CLUB_AFFIX_TOKENS = new Set(['fc', 'cf', 'afc', 'sc', 'ssc', 'sv', 'as', 'fk', 'nk']);

function collapseSingleLetterAcronyms(normalized: string): string {
  const tokens = normalized.split(' ').filter(Boolean);
  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (tokens[i].length === 1 && /^[a-z]$/.test(tokens[i])) {
      let acronym = tokens[i];
      let j = i + 1;
      while (j < tokens.length && tokens[j].length === 1 && /^[a-z]$/.test(tokens[j])) {
        acronym += tokens[j];
        j += 1;
      }
      if (acronym.length >= 2) {
        out.push(acronym);
        i = j;
        continue;
      }
    }
    out.push(tokens[i]);
    i += 1;
  }
  return out.join(' ');
}

function expandFootballForms(rawNormalized: string): string[] {
  if (!rawNormalized) return [];
  const acronymCollapsed = collapseSingleLetterAcronyms(rawNormalized);
  const forms = new Set<string>([rawNormalized, acronymCollapsed]);

  // Replace standard token abbreviations like "st" -> "saint", "utd" -> "united"
  const tokenExpanded = acronymCollapsed
    .split(' ')
    .map((tok) => {
      if (tok === 'utd') return 'united';
      if (tok === 'st') return 'saint';
      return tok;
    })
    .join(' ');
  forms.add(tokenExpanded);

  for (const candidate of [rawNormalized, acronymCollapsed, tokenExpanded]) {
    const mapped = CLUB_ABBREVIATION_MAP[candidate];
    if (mapped) forms.add(mapped);

    const tokens = candidate.split(' ');
    if (tokens.length > 1) {
      const strippedAffixes = tokens.filter((t) => !CLUB_AFFIX_TOKENS.has(t)).join(' ').trim();
      if (strippedAffixes) {
        forms.add(strippedAffixes);
        if (CLUB_ABBREVIATION_MAP[strippedAffixes]) {
          forms.add(CLUB_ABBREVIATION_MAP[strippedAffixes]);
        }
      }
    }
  }

  return Array.from(forms);
}

/**
 * Optimal String Alignment (Damerau-Levenshtein) distance.
 * Treats adjacent character transpositions (e.g. "arttea" -> "arteta") as 1 edit.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function maxTypoDistanceForLengths(aLen: number, bLen: number, sameFirstChar: boolean): number {
  const maxLen = Math.max(aLen, bLen);
  const minLen = Math.min(aLen, bLen);
  if (minLen < 3 || maxLen < 4) return 0;
  if (maxLen <= 5) return 1;
  if (maxLen === 6) return sameFirstChar ? 2 : 1;
  return 2;
}

function getSurnameAndSuffixCandidates(normalizedFullName: string): string[] {
  const tokens = normalizedFullName.split(' ').filter(Boolean);
  if (tokens.length <= 1) return [];

  const candidates = new Set<string>();
  const last = tokens[tokens.length - 1];
  if (last.length >= 4 && !NAME_PARTICLES.has(last)) {
    candidates.add(last);
  }

  // Trailing multi-word surnames like "van der sar", "le tissier", "van basten"
  for (let start = 1; start < tokens.length; start++) {
    const suffix = tokens.slice(start).join(' ');
    if (suffix.length >= 4) {
      candidates.add(suffix);
    }
  }

  return Array.from(candidates);
}

export type RareCallMatchEvaluation =
  | { kind: 'exact'; option: RareCallAnswerOption }
  | { kind: 'suggestion'; option: RareCallAnswerOption; matchedText: string; distance: number }
  | { kind: 'none' };

export function evaluateRareCallInput(
  question: RareCallQuestion,
  rawInput: string,
): RareCallMatchEvaluation {
  const normalizedInput = normalizeName(rawInput);
  if (!normalizedInput) return { kind: 'none' };

  const inputForms = expandFootballForms(normalizedInput);
  const inputCompact = normalizedInput.replace(/\s+/g, '');

  // Rule/dataset-backed questions merge extended registries + live dataset predicates
  const candidatePool = getResolvedRareCallAnswers(question);

  // Strict position-group rejection guard (e.g., reject GK guesses on outfield-only #55)
  if (isDisallowedByRulePosition(question, rawInput)) {
    return { kind: 'none' };
  }

  // Pass 1A: Exact full name match across all options
  for (const option of candidatePool) {
    const normName = normalizeName(option.name);
    const nameForms = expandFootballForms(normName);
    if (inputForms.some((f) => nameForms.includes(f))) {
      return { kind: 'exact', option };
    }
    if (inputCompact.length >= 6 && normName.replace(/\s+/g, '') === inputCompact) {
      return { kind: 'exact', option };
    }
  }

  // Pass 1B: Exact explicit alias match across all options
  for (const option of candidatePool) {
    if (!option.aliases?.length) continue;
    for (const alias of option.aliases) {
      const normAlias = normalizeName(alias);
      const aliasForms = expandFootballForms(normAlias);
      if (inputForms.some((f) => aliasForms.includes(f))) {
        return { kind: 'exact', option };
      }
      if (inputCompact.length >= 6 && normAlias.replace(/\s+/g, '') === inputCompact) {
        return { kind: 'exact', option };
      }
    }
  }

  // Pass 1C: Surname / trailing-name match across valid options
  // (picks the single match, or lowest-distance recognizable match if multiple share a surname)
  if (normalizedInput.length >= 4) {
    const surnameMatches: RareCallAnswerOption[] = [];
    for (const option of candidatePool) {
      const normName = normalizeName(option.name);
      const suffixes = getSurnameAndSuffixCandidates(normName);
      const matched = suffixes.some(
        (suffix) =>
          inputForms.includes(suffix) ||
          (inputCompact.length >= 6 && suffix.replace(/\s+/g, '') === inputCompact),
      );
      if (matched) {
        surnameMatches.push(option);
      }
    }
    if (surnameMatches.length >= 1) {
      const bestMatch = [...surnameMatches].sort(
        (a, b) => a.distanceMeters - b.distanceMeters,
      )[0];
      return { kind: 'exact', option: bestMatch };
    }
  }

  // Pass 2: Close typo suggestion (Levenshtein / Damerau-Levenshtein distance 1-2)
  if (normalizedInput.length < 3) {
    return { kind: 'none' };
  }

  let bestSuggestion: {
    option: RareCallAnswerOption;
    matchedText: string;
    distance: number;
    score: number;
  } | null = null;

  for (const option of candidatePool) {
    const normName = normalizeName(option.name);
    const targets = new Set<string>([
      ...expandFootballForms(normName),
      ...getSurnameAndSuffixCandidates(normName),
    ]);
    for (const alias of option.aliases ?? []) {
      for (const form of expandFootballForms(normalizeName(alias))) {
        targets.add(form);
      }
    }

    for (const target of targets) {
      if (!target) continue;
      for (const inputForm of inputForms) {
        if (Math.abs(inputForm.length - target.length) > 2) continue;

        const dist = damerauLevenshtein(inputForm, target);
        const sameFirst = inputForm[0] === target[0];
        const maxDist = maxTypoDistanceForLengths(inputForm.length, target.length, sameFirst);
        if (dist > 0 && dist <= maxDist) {
          // Prefer smallest edit distance, then highest length similarity, then full-name alignment
          const lengthRatio =
            1 - Math.abs(inputForm.length - target.length) / Math.max(inputForm.length, target.length);
          const isFullName = target === normName ? 0.05 : 0;
          const score = dist * 10 - lengthRatio - isFullName;

          if (!bestSuggestion || score < bestSuggestion.score) {
            bestSuggestion = {
              option,
              matchedText: option.name,
              distance: dist,
              score,
            };
          }
        }
      }
    }
  }

  if (bestSuggestion) {
    return {
      kind: 'suggestion',
      option: bestSuggestion.option,
      matchedText: bestSuggestion.matchedText,
      distance: bestSuggestion.distance,
    };
  }

  return { kind: 'none' };
}

export function matchRareCallAnswer(
  question: RareCallQuestion,
  rawInput: string,
): RareCallAnswerOption | null {
  const evaluated = evaluateRareCallInput(question, rawInput);
  return evaluated.kind === 'exact' ? evaluated.option : null;
}

export type ClubTrailMatchEvaluation =
  | { kind: 'exact'; canonical: string }
  | { kind: 'suggestion'; suggestedAnswer: string; distance: number }
  | { kind: 'none' };

export function evaluateClubTrailInput(
  question: ClubTrailQuestion | CareerTrailQuestion,
  rawInput: string,
): ClubTrailMatchEvaluation {
  const normalizedInput = normalizeName(rawInput);
  if (!normalizedInput) return { kind: 'none' };

  const inputForms = expandFootballForms(normalizedInput);
  const inputCompact = normalizedInput.replace(/\s+/g, '');

  const normAnswer = normalizeName(question.answer);
  const exactTargets = new Set<string>([
    ...expandFootballForms(normAnswer),
    ...getSurnameAndSuffixCandidates(normAnswer),
  ]);
  for (const alias of question.acceptedAliases ?? []) {
    for (const form of expandFootballForms(normalizeName(alias))) {
      exactTargets.add(form);
    }
  }

  for (const target of exactTargets) {
    if (inputForms.includes(target)) {
      return { kind: 'exact', canonical: question.answer };
    }
    if (inputCompact.length >= 6 && target.replace(/\s+/g, '') === inputCompact) {
      return { kind: 'exact', canonical: question.answer };
    }
  }

  if (normalizedInput.length < 3) {
    return { kind: 'none' };
  }

  let bestDistance = Infinity;
  for (const target of exactTargets) {
    for (const inputForm of inputForms) {
      if (Math.abs(inputForm.length - target.length) > 2) continue;
      const dist = damerauLevenshtein(inputForm, target);
      const maxDist = maxTypoDistanceForLengths(
        inputForm.length,
        target.length,
        inputForm[0] === target[0],
      );
      if (dist > 0 && dist <= maxDist && dist < bestDistance) {
        bestDistance = dist;
      }
    }
  }

  if (Number.isFinite(bestDistance)) {
    return {
      kind: 'suggestion',
      suggestedAnswer: question.answer,
      distance: bestDistance,
    };
  }

  return { kind: 'none' };
}

export interface AnswerCandidateEntity {
  name: string;
  aliases?: string[];
}

export type EntityMatchEvaluation =
  | { kind: 'exact'; canonical: string; matchedFromRoundTarget: boolean }
  | { kind: 'suggestion'; suggestedAnswer: string; distance: number }
  | { kind: 'none' };

/**
 * Evaluates a player's text guess in single-answer modes (Club Trail, Career Trail, Daily Quiz)
 * against BOTH the active round target and the full entity dictionary so typos are caught
 * consistently without spoiling whether a suggested entity is the winning answer before confirmation.
 */
export function evaluateEntityDictionaryInput(
  question: ClubTrailQuestion | CareerTrailQuestion,
  dictionary: AnswerCandidateEntity[],
  rawInput: string,
): EntityMatchEvaluation {
  const normalizedInput = normalizeName(rawInput);
  if (!normalizedInput) return { kind: 'none' };

  const inputForms = expandFootballForms(normalizedInput);
  const inputCompact = normalizedInput.replace(/\s+/g, '');

  const matchesExactCandidate = (name: string, aliases: string[] = []): boolean => {
    const normName = normalizeName(name);
    const targets = new Set<string>([
      ...expandFootballForms(normName),
      ...(normalizedInput.length >= 4 ? getSurnameAndSuffixCandidates(normName) : []),
    ]);
    for (const alias of aliases) {
      for (const form of expandFootballForms(normalizeName(alias))) {
        targets.add(form);
      }
    }
    for (const target of targets) {
      if (inputForms.includes(target)) return true;
      if (inputCompact.length >= 6 && target.replace(/\s+/g, '') === inputCompact) return true;
    }
    return false;
  };

  // Pass 1A: Exact / alias match on the active round's target answer submits immediately
  if (matchesExactCandidate(question.answer, question.acceptedAliases ?? [])) {
    return { kind: 'exact', canonical: question.answer, matchedFromRoundTarget: true };
  }

  // Pass 1B: Exact / alias match on any other known entity in the dictionary submits immediately
  for (const entity of dictionary) {
    if (matchesExactCandidate(entity.name, entity.aliases ?? [])) {
      return { kind: 'exact', canonical: entity.name, matchedFromRoundTarget: false };
    }
  }

  // Pass 2: Close typo suggestion (distance 1-2) across the full pool (target + dictionary)
  if (normalizedInput.length < 3) {
    return { kind: 'none' };
  }

  const mergedPool = new Map<string, AnswerCandidateEntity>();
  const registerEntity = (name: string, aliases: string[] = []) => {
    const key = normalizeName(name);
    if (!key) return;
    const existing = mergedPool.get(key);
    if (existing) {
      const combined = new Set([...(existing.aliases ?? []), ...aliases]);
      existing.aliases = Array.from(combined);
    } else {
      mergedPool.set(key, { name, aliases: [...aliases] });
    }
  };

  registerEntity(question.answer, question.acceptedAliases ?? []);
  for (const entity of dictionary) {
    registerEntity(entity.name, entity.aliases ?? []);
  }

  let bestSuggestion: {
    name: string;
    distance: number;
    score: number;
  } | null = null;

  for (const entity of mergedPool.values()) {
    const normName = normalizeName(entity.name);
    const targets = new Set<string>([
      ...expandFootballForms(normName),
      ...getSurnameAndSuffixCandidates(normName),
    ]);
    for (const alias of entity.aliases ?? []) {
      for (const form of expandFootballForms(normalizeName(alias))) {
        targets.add(form);
      }
    }

    for (const target of targets) {
      if (!target) continue;
      for (const inputForm of inputForms) {
        if (Math.abs(inputForm.length - target.length) > 2) continue;
        const dist = damerauLevenshtein(inputForm, target);
        const sameFirst = inputForm[0] === target[0];
        const maxDist = maxTypoDistanceForLengths(inputForm.length, target.length, sameFirst);
        if (dist > 0 && dist <= maxDist) {
          const lengthRatio =
            1 -
            Math.abs(inputForm.length - target.length) /
              Math.max(inputForm.length, target.length);
          const isFullName = target === normName ? 0.05 : 0;
          const score = dist * 10 - lengthRatio - isFullName;

          if (!bestSuggestion || score < bestSuggestion.score) {
            bestSuggestion = {
              name: entity.name,
              distance: dist,
              score,
            };
          }
        }
      }
    }
  }

  if (bestSuggestion) {
    return {
      kind: 'suggestion',
      suggestedAnswer: bestSuggestion.name,
      distance: bestSuggestion.distance,
    };
  }

  return { kind: 'none' };
}

export const evaluateCareerTrailInput = evaluateClubTrailInput;

export function getRarityTierFromDistance(distanceMeters: number): RarityTier {
  if (distanceMeters >= 99) return 'GOAT';
  if (distanceMeters >= 80) return 'Worldie';
  if (distanceMeters >= 55) return 'Rare';
  if (distanceMeters >= 30) return 'Squad Pick';
  return 'Tap-In';
}

export function getPointsForDistance(distanceMeters: number): number {
  if (distanceMeters <= 0) return 0;
  if (distanceMeters >= 99) return 100;
  return Math.max(10, Math.min(99, Math.round(distanceMeters)));
}

export function buildRareCallBreakdown(question: RareCallQuestion): {
  topRarePicks: RareCallAnswerOption[];
  commonPicks: RareCallAnswerOption[];
} {
  const sortedByRarity = [...question.validAnswers].sort(
    (a, b) => b.distanceMeters - a.distanceMeters,
  );
  return {
    topRarePicks: sortedByRarity.slice(0, 3),
    commonPicks: sortedByRarity.slice(-2).reverse(),
  };
}

export function gradeRareCallInstant(
  question: RareCallQuestion,
  matchedOption: RareCallAnswerOption | null,
  timedOut: boolean,
  rescueMeta?: { rescuedOnTimeout?: boolean; autoCorrectedFrom?: string },
  maxPoints = 100,
): GradeResponse {
  const { topRarePicks, commonPicks } = buildRareCallBreakdown(question);
  const effectiveMax = maxPoints > 0 ? maxPoints : 100;

  if (timedOut || !matchedOption) {
    return {
      isCorrect: false,
      pointsEarned: 0,
      maxPoints: effectiveMax,
      rarityTier: 'Timeout',
      rarityScore: 0,
      distanceMeters: 0,
      feedback: `Time ran out before a valid pick. ${question.explanation}`,
      topRarePicks,
      commonPicks,
      gradedBy: 'instant',
    };
  }

  const tier = getRarityTierFromDistance(matchedOption.distanceMeters);
  const basePts = getPointsForDistance(matchedOption.distanceMeters);
  const pointsEarned =
    effectiveMax === 100 ? basePts : Math.round((basePts / 100) * effectiveMax);
  const autoCorrectedPrefix = rescueMeta?.autoCorrectedFrom
    ? `Auto-corrected "${rescueMeta.autoCorrectedFrom}" on timeout → `
    : rescueMeta?.rescuedOnTimeout
    ? 'Locked at the buzzer → '
    : '';

  return {
    isCorrect: true,
    pointsEarned,
    maxPoints: effectiveMax,
    rarityTier: tier,
    rarityScore: matchedOption.rarityScore,
    distanceMeters: matchedOption.distanceMeters,
    matchedAnswer: matchedOption,
    canonicalAnswer: matchedOption.name,
    rescuedOnTimeout: rescueMeta?.rescuedOnTimeout,
    autoCorrectedFrom: rescueMeta?.autoCorrectedFrom,
    feedback: matchedOption.note
      ? `${autoCorrectedPrefix}${matchedOption.name} (${matchedOption.note}) reached ${matchedOption.distanceMeters}m. ${question.explanation}`
      : `${autoCorrectedPrefix}${matchedOption.name} reached ${matchedOption.distanceMeters}m. ${question.explanation}`,
    topRarePicks,
    commonPicks,
    gradedBy: 'instant',
  };
}

export function gradeChronologyInstant(
  question: ChronologyQuestion,
  orderedIds: string[],
): GradeResponse {
  const correctOrder = [...question.items].sort((a, b) => a.year - b.year);
  const itemById = new Map(question.items.map((item) => [item.id, item]));
  const submittedItems = orderedIds
    .map((id) => itemById.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const finalOrder = submittedItems.length === 4 ? submittedItems : question.items;
  let exactSpots = 0;

  const chronologyResults: ChronologyResultItem[] = finalOrder.map((item, idx) => {
    const isCorrectSpot = item.id === correctOrder[idx].id;
    if (isCorrectSpot) exactSpots += 1;
    return {
      id: item.id,
      label: item.label,
      year: item.year,
      detail: item.detail,
      isCorrectSpot,
    };
  });

  const maxPoints = 200;
  let pointsEarned = 0;
  if (exactSpots === 4) pointsEarned = 200;
  else if (exactSpots === 2) pointsEarned = 90;
  else if (exactSpots === 1) pointsEarned = 40;

  return {
    isCorrect: exactSpots === 4,
    isPartial: exactSpots > 0 && exactSpots < 4,
    pointsEarned,
    maxPoints,
    feedback: question.explanation,
    canonicalAnswer: correctOrder.map((i) => `${i.year}`).join(' → '),
    chronologyResults,
    gradedBy: 'instant',
  };
}

export function gradeTrueFalseInstant(
  question: TrueFalseQuestion,
  choice: boolean | null,
  timedOut = false,
  maxPoints = 200,
): GradeResponse {
  if (timedOut || choice === null) {
    return {
      isCorrect: false,
      pointsEarned: 0,
      maxPoints,
      feedback: `Time ran out before locking in an answer. ${question.explanation}`,
      canonicalAnswer: question.isTrue ? 'True' : 'False',
      gradedBy: 'instant',
    };
  }
  const isCorrect = choice === question.isTrue;
  return {
    isCorrect,
    pointsEarned: isCorrect ? maxPoints : 0,
    maxPoints,
    feedback: question.explanation,
    canonicalAnswer: question.isTrue ? 'True' : 'False',
    gradedBy: 'instant',
  };
}

export function gradeClubTrailInstant(
  question: ClubTrailQuestion | CareerTrailQuestion,
  answerText: string,
  cluesRevealed: number,
  gaveUp: boolean,
): GradeResponse {
  const tierPoints = [200, 150, 100, 50];
  const clampedClues = Math.min(4, Math.max(1, cluesRevealed));
  const maxPoints = 200;
  const available = tierPoints[clampedClues - 1];

  if (gaveUp || !answerText.trim()) {
    return {
      isCorrect: false,
      pointsEarned: 0,
      maxPoints,
      feedback: question.explanation,
      canonicalAnswer: question.answer,
      gradedBy: 'instant',
    };
  }

  const evaluation = evaluateClubTrailInput(question, answerText);
  const isCorrect = evaluation.kind === 'exact';

  return {
    isCorrect,
    pointsEarned: isCorrect ? available : 0,
    maxPoints,
    feedback: question.explanation,
    canonicalAnswer: question.answer,
    gradedBy: 'instant',
  };
}

export function gradeStatComparisonInstant(
  question: StatComparisonQuestion,
  chosenSide: 'a' | 'b' | null,
): GradeResponse {
  const winningSide = question.winnerSide === 'a' ? question.playerA : question.playerB;
  const isCorrect = chosenSide === question.winnerSide;
  const maxPoints = 200;

  return {
    isCorrect,
    pointsEarned: isCorrect ? maxPoints : 0,
    maxPoints,
    feedback: question.explanation,
    canonicalAnswer: `${winningSide.name} (${winningSide.displayValue})`,
    gradedBy: 'instant',
  };
}

export function gradeFootballIqInstant(
  question: FootballIqQuestion,
  chosenIndex: number | null,
): GradeResponse {
  const isCorrect = chosenIndex === question.correctIndex;
  const maxPoints = 200;
  const correctOption = question.options[question.correctIndex] ?? '';

  return {
    isCorrect,
    pointsEarned: isCorrect ? maxPoints : 0,
    maxPoints,
    feedback: question.explanation,
    canonicalAnswer: correctOption,
    gradedBy: 'instant',
  };
}

export function gradeRoundInstant(
  question: MatchQuestion,
  submission: {
    orderedIds?: string[];
    answerText?: string;
    choice?: boolean | null;
    chosenSide?: 'a' | 'b' | null;
    chosenIndex?: number | null;
    cluesRevealed?: number;
    gaveUp?: boolean;
    timedOut?: boolean;
    matchedOption?: RareCallAnswerOption | null;
    maxPointsOverride?: number;
    rescuedOnTimeout?: boolean;
    autoCorrectedFrom?: string;
  },
): GradeResponse {
  if (question.type === 'chronology') {
    return gradeChronologyInstant(question, submission.orderedIds ?? []);
  }
  if (question.type === 'true_false') {
    return gradeTrueFalseInstant(
      question,
      submission.choice ?? null,
      Boolean(submission.timedOut),
      submission.maxPointsOverride ?? 200,
    );
  }
  if (question.type === 'stat_comparison') {
    return gradeStatComparisonInstant(question, submission.chosenSide ?? null);
  }
  if (question.type === 'football_iq') {
    return gradeFootballIqInstant(question, submission.chosenIndex ?? null);
  }
  if (question.type === 'club_trail' || question.type === 'career_trail') {
    return gradeClubTrailInstant(
      question,
      submission.answerText ?? '',
      submission.cluesRevealed ?? 4,
      Boolean(submission.gaveUp),
    );
  }
  const matched =
    submission.matchedOption ??
    matchRareCallAnswer(question, submission.answerText ?? '');
  return gradeRareCallInstant(
    question,
    matched,
    Boolean(submission.timedOut),
    {
      rescuedOnTimeout: submission.rescuedOnTimeout,
      autoCorrectedFrom: submission.autoCorrectedFrom,
    },
    submission.maxPointsOverride ?? 100,
  );
}
