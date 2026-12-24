import type {
  CareerTrailQuestion,
  ChronologyQuestion,
  ClubTrailQuestion,
  FootballIqQuestion,
  GameMode,
  MatchQuestion,
  RareCallAnswerOption,
  RareCallQuestion,
  StatComparisonQuestion,
  TrueFalseQuestion,
} from '../types/game';
import { getPointsForDistance } from './instantGrader';

export type DifficultyLabel = 'Open' | 'Balanced' | 'Tough' | 'Brutal';

export interface RoundDifficultyProfile {
  questionId: string;
  type: MatchQuestion['type'];
  difficulty: number; // 0.15 (easy) -> 0.95 (brutal)
  expectedMeanPts: number; // 0..200
}

export interface CurvePoint {
  score: number; // 0..1000
  density: number; // normalized 0..1
}

export interface CrowdSimulationResult {
  crowdSize: number;
  simulatedScores: number[];
  curvePoints: CurvePoint[];
  crowdMean: number;
  crowdMedian: number;
  top10Threshold: number; // 90th percentile score on this exact question set
  setDifficulty: number; // 0..1
  difficultyLabel: DifficultyLabel;
  roundProfiles: RoundDifficultyProfile[];
  percentile: number; // 0..99 exact rank against simulated field
}

interface VirtualTier {
  weight: number;
  meanSkill: number;
  skillSd: number;
}

const VIRTUAL_CROWD_TIERS: VirtualTier[] = [
  { weight: 0.24, meanSkill: 0.22, skillSd: 0.08 }, // Casual fans
  { weight: 0.38, meanSkill: 0.48, skillSd: 0.10 }, // Regular viewers
  { weight: 0.26, meanSkill: 0.71, skillSd: 0.08 }, // Trivia regulars
  { weight: 0.12, meanSkill: 0.89, skillSd: 0.05 }, // Football encyclopedias
];

const CROWD_SIZE = 600;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rand: () => number): number {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function computeEraAndNicheOffset(text: string): number {
  const lower = text.toLowerCase();
  let offset = 0;

  // Historical / deep-era cues increase difficulty
  const oldYears = lower.match(/\b19[2-8]\d\b/g);
  if (oldYears && oldYears.length > 0) {
    offset += Math.min(0.14, 0.06 + oldYears.length * 0.025);
  }

  const nicheKeywords = [
    'cup winners',
    'intertoto',
    'serie c',
    'steaua',
    'belodedici',
    'eastern european',
    'ifab',
    'zrinjski',
    'nagoya',
    'bielsa',
    'panucci',
    'parma',
    'sampdoria',
    'deportivo',
  ];
  for (const kw of nicheKeywords) {
    if (lower.includes(kw)) offset += 0.04;
  }

  // Mainstream headline competitions / superstars slightly increase familiarity
  const headlineKeywords = [
    'premier league',
    'world cup',
    'uefa champions league',
    'champions league',
    'european cup',
    'ucl',
    'лига чемпионов',
    'messi',
    'ronaldo',
    'ballon d’or',
    'ballon dor',
    'haaland',
    'mbappe',
    'arsenal',
    'liverpool',
    'real madrid',
    'barcelona',
  ];
  let headlineHits = 0;
  for (const kw of headlineKeywords) {
    if (lower.includes(kw)) headlineHits += 1;
  }
  offset -= Math.min(0.08, headlineHits * 0.025);

  return clamp(offset, -0.09, 0.18);
}

function analyzeRareCall(question: RareCallQuestion): {
  difficulty: number;
  sortedAnswers: RareCallAnswerOption[];
} {
  const sortedAnswers = [...question.validAnswers].sort(
    (a, b) => a.distanceMeters - b.distanceMeters,
  );
  const poolSize = sortedAnswers.length;
  const minDist = poolSize > 0 ? sortedAnswers[0].distanceMeters : 50;
  const accessibleCount = sortedAnswers.filter((a) => a.distanceMeters <= 45).length;
  const rareCount = sortedAnswers.filter((a) => a.distanceMeters >= 75).length;
  const avgDist =
    poolSize > 0
      ? sortedAnswers.reduce((sum, a) => sum + a.distanceMeters, 0) / poolSize
      : 60;

  // Tighter valid pool & lack of easy "Tap-In" superstars drives difficulty way up
  const poolDifficulty = clamp((24 - poolSize) / 26, -0.1, 0.25);
  const entryDifficulty = clamp((minDist - 16) / 48, 0, 0.26);
  const accessibleRelief = clamp((4 - accessibleCount) * 0.035, -0.08, 0.14);
  const avgRarityPush = clamp((avgDist - 54) / 55, -0.08, 0.18);
  const depthBonus = rareCount >= 5 ? -0.02 : 0.04;
  const eraOffset = computeEraAndNicheOffset(
    `${question.topic} ${question.prompt} ${question.criteria}`,
  );

  const poolComputedDifficulty = clamp(
    0.46 + poolDifficulty + entryDifficulty + accessibleRelief + avgRarityPush + depthBonus + eraOffset,
    0.2,
    0.92,
  );

  const explicitDifficulty =
    typeof question.difficulty === 'number'
      ? clamp(0.22 + ((question.difficulty - 1) / 4) * 0.68, 0.2, 0.92)
      : null;

  const difficulty =
    explicitDifficulty !== null
      ? clamp(explicitDifficulty * 0.55 + poolComputedDifficulty * 0.45, 0.2, 0.92)
      : poolComputedDifficulty;

  return { difficulty, sortedAnswers };
}

function analyzeChronology(question: ChronologyQuestion): {
  difficulty: number;
  minGap: number;
  avgGap: number;
} {
  const years = [...question.items].map((i) => i.year).sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < years.length; i++) {
    gaps.push(Math.max(0, years[i] - years[i - 1]));
  }
  const minGap = gaps.length > 0 ? Math.min(...gaps) : 5;
  const avgGap = gaps.length > 0 ? gaps.reduce((s, g) => s + g, 0) / gaps.length : 5;
  const earliestYear = years[0] ?? 2000;

  // Closely clustered events (e.g., 1–2 years apart) are far trickier than multi-decade spreads
  const tightnessPenalty = clamp((5.5 - minGap) * 0.055 + (7 - avgGap) * 0.03, -0.12, 0.28);
  const eraPenalty = earliestYear < 1985 ? 0.14 : earliestYear < 1995 ? 0.07 : 0;
  const textOffset = computeEraAndNicheOffset(
    `${question.topic} ${question.prompt} ${question.items.map((i) => i.label).join(' ')}`,
  );

  const computedDifficulty = clamp(0.42 + tightnessPenalty + eraPenalty + textOffset, 0.18, 0.9);
  const explicitDifficulty =
    typeof question.difficulty === 'number'
      ? clamp(0.2 + ((question.difficulty - 1) / 4) * 0.7, 0.18, 0.9)
      : null;

  const difficulty =
    explicitDifficulty !== null
      ? clamp(explicitDifficulty * 0.55 + computedDifficulty * 0.45, 0.18, 0.9)
      : computedDifficulty;
  return { difficulty, minGap, avgGap };
}

function analyzeTrueFalse(question: TrueFalseQuestion): { difficulty: number } {
  const lower = question.statement.toLowerCase();
  const hasAbsoluteTrap = /\b(never|only|every|always|all|no player|first ever|alone)\b/.test(
    lower,
  );
  const mythEdge = question.isTrue ? 0 : 0.08;
  const trapEdge = hasAbsoluteTrap ? 0.07 : 0;
  const textOffset = computeEraAndNicheOffset(`${question.topic} ${question.statement}`);

  const difficulty = clamp(0.44 + mythEdge + trapEdge + textOffset, 0.2, 0.88);
  return { difficulty };
}

function analyzeClubTrail(
  question: ClubTrailQuestion | CareerTrailQuestion,
): { difficulty: number } {
  const clubPenalty = question.category === 'Club' ? 0.04 : 0;
  const textOffset = computeEraAndNicheOffset(
    `${question.topic} ${question.answer} ${question.clues.join(' ')}`,
  );
  // Longer/richer clues give slight extra hooks for attentive players
  const clueLengthRelief = question.clues[0]?.length > 75 ? -0.03 : 0.03;

  const difficulty = clamp(0.46 + clubPenalty + textOffset + clueLengthRelief, 0.22, 0.9);
  return { difficulty };
}

function analyzeStatComparison(question: StatComparisonQuestion): { difficulty: number } {
  const a = Math.max(0, question.playerA.statValue);
  const b = Math.max(0, question.playerB.statValue);
  const top = Math.max(a, b, 1);
  const closeness = 1 - Math.abs(a - b) / top; // closer values -> higher difficulty
  const metricOffset =
    question.metric === 'assists' ? 0.06 : question.metric === 'market_value' ? 0.04 : 0;
  const textOffset = computeEraAndNicheOffset(
    `${question.playerA.name} ${question.playerB.name} ${question.metricLabel}`,
  );
  const difficulty = clamp(0.32 + closeness * 0.42 + metricOffset + textOffset, 0.22, 0.88);
  return { difficulty };
}

function analyzeFootballIq(question: FootballIqQuestion): { difficulty: number } {
  const baseDiff = question.difficulty === 1 ? 0.34 : question.difficulty === 2 ? 0.54 : 0.72;
  const textOffset = computeEraAndNicheOffset(
    `${question.topic} ${question.prompt} ${question.options.join(' ')}`,
  );
  const difficulty = clamp(baseDiff + textOffset, 0.22, 0.88);
  return { difficulty };
}

function simulateRareCallRound(
  difficulty: number,
  sortedAnswers: RareCallAnswerOption[],
  skill: number,
  rand: () => number,
): number {
  if (sortedAnswers.length === 0) return 0;

  // Probability the virtual player locks in any valid answer before the shot clock expires
  const solveProb = clamp(0.44 + skill * 0.72 - difficulty * 0.26, 0.24, 0.97);
  if (rand() > solveProb) {
    return 0; // Timeout
  }

  // Higher skill pushes selection deeper up the sorted rarity ladder (Tap-In -> GOAT)
  const targetQuantile = clamp(
    skill * 0.92 - difficulty * 0.14 + sampleStandardNormal(rand) * 0.19,
    0.04,
    0.99,
  );
  const idx = Math.min(
    sortedAnswers.length - 1,
    Math.max(0, Math.floor(targetQuantile * sortedAnswers.length)),
  );
  return getPointsForDistance(sortedAnswers[idx].distanceMeters);
}

function simulateChronologyRound(
  question: ChronologyQuestion,
  difficulty: number,
  minGap: number,
  skill: number,
  rand: () => number,
): number {
  const sorted = [...question.items].sort((a, b) => a.year - b.year);
  if (sorted.length !== 4) return 0;

  // Perceived year noise scales down with player skill and scales up with set difficulty
  const baseNoiseYears = (1 - skill * 0.76) * (6.2 + difficulty * 12.0);
  const effectiveNoise = Math.max(0.85, baseNoiseYears + (minGap <= 2 ? 1.5 : 0));

  const guessedOrder = sorted
    .map((item) => ({
      id: item.id,
      perceivedYear: item.year + sampleStandardNormal(rand) * effectiveNoise,
    }))
    .sort((a, b) => a.perceivedYear - b.perceivedYear);

  let exactSpots = 0;
  for (let i = 0; i < 4; i++) {
    if (guessedOrder[i].id === sorted[i].id) exactSpots += 1;
  }

  if (exactSpots === 4) return 200;
  if (exactSpots === 2) return 90;
  if (exactSpots === 1) return 40;
  return 0;
}

function simulateTrueFalseRound(
  difficulty: number,
  skill: number,
  rand: () => number,
): number {
  // Coin-flip baseline (~50%) lifted by football knowledge relative to question difficulty
  const knowledgeEdge = clamp((skill - difficulty * 0.64) * 0.52, -0.08, 0.38);
  const pCorrect = clamp(0.5 + knowledgeEdge, 0.38, 0.89);
  return rand() < pCorrect ? 200 : 0;
}

function simulateClubTrailRound(
  difficulty: number,
  skill: number,
  rand: () => number,
): number {
  // Simulate clue-by-clue recognition across Clues 1 (200), 2 (150), 3 (100), 4 (50)
  const clueRewards = [200, 150, 100, 50];
  const clueThresholds = [
    0.72 + difficulty * 0.28,
    0.48 + difficulty * 0.26,
    0.26 + difficulty * 0.24,
    0.08 + difficulty * 0.22,
  ];

  for (let clueIdx = 0; clueIdx < 4; clueIdx++) {
    const recognitionProb = clamp(
      0.24 + (skill - clueThresholds[clueIdx] * 0.72) * 1.15,
      0.06,
      0.88,
    );
    if (rand() < recognitionProb) {
      return clueRewards[clueIdx];
    }
  }
  return 0;
}

function simulateStatComparisonRound(
  difficulty: number,
  skill: number,
  rand: () => number,
): number {
  const edge = clamp((skill - difficulty * 0.62) * 0.56, -0.1, 0.38);
  const pCorrect = clamp(0.5 + edge, 0.38, 0.88);
  return rand() < pCorrect ? 200 : 0;
}

function simulateFootballIqRound(
  difficulty: number,
  skill: number,
  rand: () => number,
): number {
  const pCorrect = clamp(0.25 + (skill - difficulty * 0.45) * 0.88, 0.25, 0.9);
  return rand() < pCorrect ? 200 : 0;
}

function sampleVirtualPlayerSkill(rand: () => number): number {
  const r = rand();
  let acc = 0;
  let chosen = VIRTUAL_CROWD_TIERS[VIRTUAL_CROWD_TIERS.length - 1];
  for (const tier of VIRTUAL_CROWD_TIERS) {
    acc += tier.weight;
    if (r <= acc) {
      chosen = tier;
      break;
    }
  }
  return clamp(chosen.meanSkill + sampleStandardNormal(rand) * chosen.skillSd, 0.06, 0.98);
}

function getDifficultyLabel(avgDiff: number): DifficultyLabel {
  if (avgDiff < 0.38) return 'Open';
  if (avgDiff < 0.52) return 'Balanced';
  if (avgDiff < 0.66) return 'Tough';
  return 'Brutal';
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function buildInteriorBellDistribution(
  scores: number[],
  setDifficulty: number,
): {
  curvePoints: CurvePoint[];
  crowdMean: number;
  top10Threshold: number;
  cdfByStep: number[];
} {
  const n = scores.length;
  const rawMean = n > 0 ? scores.reduce((a, b) => a + b, 0) / n : 400;
  const rawVar =
    n > 0 ? scores.reduce((acc, s) => acc + (s - rawMean) * (s - rawMean), 0) / n : 16900;
  const rawSd = Math.sqrt(rawVar);

  // Anchor crowd peak (mu) inside realistic interior bounds:
  // ~225–285 on brutal/hard sets up to ~480–580 on accessible sets, never pinned to 0.
  const difficultyTargetMu = 570 - clamp(setDifficulty, 0.2, 0.92) * 355;
  const blendedMu = n > 0 ? rawMean * 0.58 + difficultyTargetMu * 0.42 : difficultyTargetMu;
  const mu = clamp(blendedMu, 225, 580);

  // Balanced spread sigma in [110, 150] so the hill is clearly readable and tapers cleanly
  const sigma = clamp(rawSd * 0.62, 112, 148);

  // Build bell density at 10-pt steps (0..1000) with smooth edge tapers to 0 at both 0 and 1,000
  const rawWeights: number[] = [];
  let maxWeight = 0;

  for (let s = 0; s <= 1000; s += 10) {
    const z = (s - mu) / sigma;
    const gaussian = Math.exp(-0.5 * z * z);
    // Smooth cosine/Hermite edge taper over the outer 120 pts so curve rises from 0 at x=0
    // and settles cleanly to 0 at x=1000 without distorting the interior bell peak
    const leftTaper = smoothstep(0, 130, s);
    const rightTaper = smoothstep(1000, 870, s);
    const weight = gaussian * leftTaper * rightTaper;
    if (weight > maxWeight) maxWeight = weight;
    rawWeights.push(weight);
  }

  const normalizer = maxWeight > 0 ? maxWeight : 1;
  const curvePoints: CurvePoint[] = rawWeights.map((w, idx) => ({
    score: idx * 10,
    density: w / normalizer,
  }));

  // Compute exact curve-aligned total mass, CDF, crowd mean, and Top 10% threshold
  const totalWeight = rawWeights.reduce((acc, w) => acc + w, 0) || 1;
  let weightedSum = 0;
  let cumulative = 0;
  const cdfByStep: number[] = [];
  let top10Threshold = 700;
  let foundTop10 = false;

  for (let idx = 0; idx < rawWeights.length; idx++) {
    const s = idx * 10;
    const prob = rawWeights[idx] / totalWeight;
    weightedSum += s * prob;
    cumulative += prob;
    cdfByStep.push(cumulative);
    if (!foundTop10 && cumulative >= 0.9) {
      // Interpolate 90th percentile cleanly between previous step and current step
      const prevCum = idx > 0 ? cdfByStep[idx - 1] : 0;
      const stepSpan = Math.max(1e-6, cumulative - prevCum);
      const frac = clamp((0.9 - prevCum) / stepSpan, 0, 1);
      top10Threshold = Math.round(((idx - 1 + frac) * 10) / 5) * 5;
      foundTop10 = true;
    }
  }

  const crowdMean = Math.round(weightedSum);

  return {
    curvePoints,
    crowdMean,
    top10Threshold: clamp(top10Threshold, crowdMean + 80, 960),
    cdfByStep,
  };
}

export function simulateMatchdayCrowd(
  questions: MatchQuestion[],
  mode: GameMode,
  cetDateKey: string,
  isDailyMatch: boolean,
  playerTotalScore: number,
  maxPossibleScore: number,
): CrowdSimulationResult {
  const questionSignature = questions
    .map((q) => {
      if (q.type === 'true_false') return `${q.id}:${q.statement.slice(0, 24)}`;
      if (q.type === 'club_trail' || q.type === 'career_trail') return `${q.id}:${q.answer}`;
      if (q.type === 'stat_comparison') return `${q.id}:${q.metric}:${q.playerA.id}-${q.playerB.id}`;
      return `${q.id}:${q.prompt.slice(0, 24)}`;
    })
    .join('|');

  const seed = hashSeed(
    `${mode}:${cetDateKey}:${isDailyMatch ? 'daily' : 'quick'}:${questionSignature}`,
  );
  const rand = createPrng(seed);

  // Pre-analyze each question in this exact 5-round set
  const analyzedRounds = questions.map((q) => {
    if (q.type === 'rare_call') {
      const analysis = analyzeRareCall(q);
      return {
        question: q,
        difficulty: analysis.difficulty,
        simulate: (skill: number) =>
          simulateRareCallRound(analysis.difficulty, analysis.sortedAnswers, skill, rand),
      };
    }
    if (q.type === 'chronology') {
      const analysis = analyzeChronology(q);
      return {
        question: q,
        difficulty: analysis.difficulty,
        simulate: (skill: number) =>
          simulateChronologyRound(q, analysis.difficulty, analysis.minGap, skill, rand),
      };
    }
    if (q.type === 'true_false') {
      const analysis = analyzeTrueFalse(q);
      return {
        question: q,
        difficulty: analysis.difficulty,
        simulate: (skill: number) =>
          simulateTrueFalseRound(analysis.difficulty, skill, rand),
      };
    }
    if (q.type === 'stat_comparison') {
      const analysis = analyzeStatComparison(q);
      return {
        question: q,
        difficulty: analysis.difficulty,
        simulate: (skill: number) =>
          simulateStatComparisonRound(analysis.difficulty, skill, rand),
      };
    }
    if (q.type === 'football_iq') {
      const analysis = analyzeFootballIq(q);
      return {
        question: q,
        difficulty: analysis.difficulty,
        simulate: (skill: number) =>
          simulateFootballIqRound(analysis.difficulty, skill, rand),
      };
    }
    const analysis = analyzeClubTrail(q);
    return {
      question: q,
      difficulty: analysis.difficulty,
      simulate: (skill: number) =>
        simulateClubTrailRound(analysis.difficulty, skill, rand),
    };
  });

  const roundPointTotals = new Array<number>(analyzedRounds.length).fill(0);
  const simulatedScores: number[] = [];
  const rawMax = Math.max(
    100,
    analyzedRounds.reduce((sum, r) => sum + (r.question.type === 'rare_call' ? 100 : 200), 0),
  );

  for (let p = 0; p < CROWD_SIZE; p++) {
    const skill = sampleVirtualPlayerSkill(rand);
    let total = 0;
    for (let r = 0; r < analyzedRounds.length; r++) {
      const pts = analyzedRounds[r].simulate(skill);
      roundPointTotals[r] += pts;
      total += pts;
    }
    // Scale onto standard 0..1000 scale if round count ever differs from 5
    const normalized1000 = Math.round((total / rawMax) * 1000);
    simulatedScores.push(clamp(normalized1000, 0, 1000));
  }

  const sortedScores = [...simulatedScores].sort((a, b) => a - b);
  const setDifficulty =
    analyzedRounds.length > 0
      ? analyzedRounds.reduce((acc, r) => acc + r.difficulty, 0) / analyzedRounds.length
      : 0.5;

  const { curvePoints, crowdMean, top10Threshold, cdfByStep } = buildInteriorBellDistribution(
    sortedScores,
    setDifficulty,
  );

  const crowdMedian = sortedScores[Math.floor(sortedScores.length * 0.5)] ?? crowdMean;

  const roundProfiles: RoundDifficultyProfile[] = analyzedRounds.map((r, idx) => ({
    questionId: r.question.id,
    type: r.question.type,
    difficulty: r.difficulty,
    expectedMeanPts: Math.round(roundPointTotals[idx] / CROWD_SIZE),
  }));

  const normalizedPlayerScore = clamp(
    maxPossibleScore > 0 ? Math.round((playerTotalScore / maxPossibleScore) * 1000) : playerTotalScore,
    0,
    1000,
  );

  // Interpolate exact percentile directly from the rendered curve's CDF so YOU, shaded area, and % match 1:1
  let percentile = 0;
  if (normalizedPlayerScore > 0) {
    const stepPos = normalizedPlayerScore / 10;
    const lowIdx = Math.min(cdfByStep.length - 1, Math.max(0, Math.floor(stepPos)));
    const highIdx = Math.min(cdfByStep.length - 1, lowIdx + 1);
    const frac = stepPos - lowIdx;
    const cdfLow = cdfByStep[lowIdx] ?? 0;
    const cdfHigh = cdfByStep[highIdx] ?? cdfLow;
    const exactCdf = cdfLow + (cdfHigh - cdfLow) * frac;
    percentile = clamp(Math.round(exactCdf * 100), 1, 99);
  }

  return {
    crowdSize: CROWD_SIZE,
    simulatedScores: sortedScores,
    curvePoints,
    crowdMean,
    crowdMedian,
    top10Threshold,
    setDifficulty,
    difficultyLabel: getDifficultyLabel(setDifficulty),
    roundProfiles,
    percentile,
  };
}
