export type GameMode =
  | 'chronology'
  | 'rare_call'
  | 'true_false'
  | 'club_trail'
  | 'career_trail';

export type DailyModeId =
  | 'rare_call'
  | 'mystery_player'
  | 'transfer_chain'
  | 'club_trail'
  | 'career_trail';

export type PlayableModeSlug =
  | GameMode
  | 'daily_quiz'
  | 'mystery_player'
  | 'transfer_chain'
  | 'higher_lower';

export interface RecentPlayedMode {
  modeId: PlayableModeSlug;
  lastPlayedAt: string;
  lastScore?: number;
  maxScore?: number;
}

export type RoundType =
  | 'chronology'
  | 'rare_call'
  | 'true_false'
  | 'club_trail'
  | 'career_trail'
  | 'stat_comparison'
  | 'football_iq';

export interface ChronologyItem {
  id: string;
  label: string;
  year: number;
  detail: string;
}

export interface ChronologyQuestion {
  id: string;
  type: 'chronology';
  topic: string;
  prompt: string;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  note?: string;
  items: ChronologyItem[];
  explanation: string;
}

export interface RareCallAnswerOption {
  name: string;
  aliases?: string[];
  rarityScore: number; // 1-100 (100 = ultra-rare deep cut, 10 = obvious superstar)
  rarityWeight?: number; // 1-100 obscurity weight for crowd & rarity weighting
  tierHint?: 'Common' | 'Squad Pick' | 'Rare' | 'Worldie' | 'Ultra-Rare';
  distanceMeters: number; // 10-100 meters
  note?: string;
}

export interface RareCallAnswerGroup {
  label: string;
  description?: string;
  answers: RareCallAnswerOption[];
}

export type RareCallValidationRuleId =
  | 'golden_shoe_since_2000'
  | 'defender_50_top5_goals'
  | 'teenage_world_cup_scorers'
  | 'ucl_knockout_hat_tricks'
  | 'over_35_europe_scorers'
  | 'afcon_or_asian_cup_winners'
  | 'world_cup_final_scorers'
  | 'one_club_icons'
  | 'world_record_transfers'
  | 'copa_libertadores_winners'
  | 'teammate_cristiano_ronaldo'
  | 'teammate_lionel_messi'
  | 'teammate_luka_modric'
  | 'teammate_kevin_de_bruyne'
  | 'teammate_kylian_mbappe'
  | 'teammate_neymar'
  | 'teammate_zinedine_zidane'
  | 'teammate_zlatan_ibrahimovic'
  | 'teammate_sergio_ramos'
  | 'teammate_virgil_van_dijk';

export interface RareCallValidationRule {
  id: RareCallValidationRuleId;
  label?: string;
  excludePositions?: Array<'GK' | 'DEF' | 'MID' | 'FWD'>;
  requirePositionGroups?: Array<'GK' | 'DEF' | 'MID' | 'FWD'>;
  tags?: string[];
}

export interface RareCallQuestion {
  id: string;
  type: 'rare_call';
  topic: string;
  prompt: string;
  criteria: string;
  hint: string;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  note?: string;
  validAnswers: RareCallAnswerOption[];
  groups?: RareCallAnswerGroup[];
  validationRule?: RareCallValidationRule;
  explanation: string;
}

export interface TrueFalseQuestion {
  id: string;
  type: 'true_false';
  topic: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface ClubTrailQuestion {
  id: string;
  type: 'club_trail';
  topic: string;
  category: 'Club';
  answer: string;
  acceptedAliases: string[];
  clues: string[];
  explanation: string;
}

export interface CareerTrailQuestion {
  id: string;
  type: 'career_trail';
  topic: string;
  category: 'Player';
  answer: string;
  acceptedAliases: string[];
  clues: string[];
  difficulty?: 1 | 2 | 3 | 4 | 5;
  note?: string;
  explanation: string;
}

export type StatComparisonMetric =
  | 'goals'
  | 'assists'
  | 'ga'
  | 'trophies'
  | 'market_value';

export interface StatComparisonSide {
  id: string;
  name: string;
  team: string;
  country: string;
  position: string;
  statValue: number;
  displayValue: string;
}

export interface StatComparisonQuestion {
  id: string;
  type: 'stat_comparison';
  topic: string;
  prompt: string;
  metric: StatComparisonMetric;
  metricLabel: string;
  playerA: StatComparisonSide;
  playerB: StatComparisonSide;
  winnerSide: 'a' | 'b';
  explanation: string;
}

export interface FootballIqQuestion {
  id: string;
  type: 'football_iq';
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  difficulty: 1 | 2 | 3;
  explanation: string;
}

export type MatchQuestion =
  | ChronologyQuestion
  | RareCallQuestion
  | TrueFalseQuestion
  | ClubTrailQuestion
  | CareerTrailQuestion
  | StatComparisonQuestion
  | FootballIqQuestion;

export interface MatchDeckResponse {
  matchId: string;
  mode: GameMode;
  source: 'ai' | 'curated';
  questions: MatchQuestion[];
  notice?: string;
  rateLimitedUntil?: number;
}

export type RarityTier = 'Tap-In' | 'Squad Pick' | 'Rare' | 'Worldie' | 'GOAT' | 'Timeout';

export interface ChronologyResultItem {
  id: string;
  label: string;
  year: number;
  detail: string;
  isCorrectSpot: boolean;
}

export interface GradeResponse {
  isCorrect: boolean;
  isPartial?: boolean;
  pointsEarned: number;
  maxPoints: number;
  feedback: string;
  canonicalAnswer?: string;
  rarityTier?: RarityTier;
  rarityScore?: number;
  distanceMeters?: number;
  matchedAnswer?: RareCallAnswerOption;
  topRarePicks?: RareCallAnswerOption[];
  commonPicks?: RareCallAnswerOption[];
  chronologyResults?: ChronologyResultItem[];
  rescuedOnTimeout?: boolean;
  autoCorrectedFrom?: string;
  gradedBy: 'instant';
}

export interface RoundRecord {
  roundIndex: number;
  question: MatchQuestion;
  userAnswerLabel: string;
  grade: GradeResponse;
}

export interface ModeBestRecord {
  bestScore: number;
  bestAccuracy: number;
  bestStreak: number;
  matchesPlayed: number;
}

export interface PlayerStats {
  matchesPlayed: number;
  currentStreak: number;
  bestStreak: number;
  bestScore: number;
  totalPoints: number;
  totalRounds: number;
  correctRounds: number;
  lastPlayedMode: GameMode;
  modeBests: Record<GameMode, ModeBestRecord>;
}

export type RankTitle =
  | 'Sunday League'
  | 'Academy Prospect'
  | 'Tactical Analyst'
  | 'First-Team Pundit'
  | 'Touchline Legend';

export interface MysteryPlayerHistorySummary {
  targetPlayerId: string;
  targetPlayerName: string;
  guessIds: string[];
  won: boolean;
  attemptsUsed: number;
  maxAttempts: number;
}

export type HigherLowerVariant = 'stats' | 'off_pitch' | 'transfers' | 'mix';

export interface HigherLowerHistoryRound {
  roundNumber: number;
  metric: 'goals' | 'assists' | 'ga' | 'age' | 'instagram' | 'market_value';
  playerAName: string;
  playerBName: string;
  statA: number;
  statB: number;
  choice: 'higher' | 'lower';
  isCorrect: boolean;
  isTie: boolean;
}

export interface HigherLowerHistorySummary {
  variant?: HigherLowerVariant;
  correctCount: number;
  totalRounds: number;
  bestStreak: number;
  rounds: HigherLowerHistoryRound[];
}

export interface TransferChainHistoryRound {
  roundNumber: number;
  playerId: string;
  playerName: string;
  guessedPlayerName: string;
  clubs: string[];
  usedHint: boolean;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
}

export interface TransferChainHistorySummary {
  correctCount: number;
  totalRounds: number;
  hintsUsed: number;
  rounds: TransferChainHistoryRound[];
}

export interface MatchHistoryEntry {
  id: string;
  completedAt: string;
  playerUsername?: string;
  mode: GameMode | 'mystery_player' | 'higher_lower' | 'transfer_chain';
  isDailyMatch: boolean;
  cetDateKey: string;
  totalScore: number;
  maxPossibleScore: number;
  rank: RankTitle;
  records: RoundRecord[];
  percentile?: number;
  mysteryPlayerSummary?: MysteryPlayerHistorySummary;
  higherLowerSummary?: HigherLowerHistorySummary;
  transferChainSummary?: TransferChainHistorySummary;
}
