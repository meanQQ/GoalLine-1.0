export type Continent =
  | 'Europe'
  | 'South America'
  | 'North America'
  | 'Africa'
  | 'Asia'
  | 'Oceania';

export type FifaPosition =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'ST';

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface CareerPathStep {
  club: string;
  logoKey: string;
  years: string;
  fee: string;
  isLoan?: boolean;
}

export interface MysteryPlayerRaw {
  id: string;
  slug?: string;
  dbId?: string;
  name: string;
  aliases: string[];
  birthDate: string; // YYYY-MM-DD (used to compute age dynamically at runtime)
  team: string; // Current club name or "Free Agent"
  teamCountry: string; // Domestic club country (e.g. "England", "Spain") or "Free Agent"
  teamContinent: Continent | 'Free Agent';
  country: string; // Senior national team country
  countryContinent: Continent;
  shirtNumber: number; // Current club shirt number (0 if unassigned Free Agent)
  marketValueMillions: number; // Market value in EUR millions (e.g. 180 = €180M)
  careerGoals: number; // Senior club + senior international goals
  careerAssists: number; // Senior club + senior international assists
  position: FifaPosition;
  positionGroup: PositionGroup;
  trophies: number; // Official senior club + senior national team trophies (excludes individual awards)
  ballonDorTop30: number; // Career Ballon d'Or Top-30 finishes
  instagramFollowersMillions?: number; // Verified public Instagram follower count in millions (omitted when unavailable)
  careerPath?: CareerPathStep[]; // Chronological senior club career path (excluding youth-only steps unless senior debut)
}

export interface MysteryPlayer extends MysteryPlayerRaw {
  age: number;
  liveSource?: 'llm' | 'baseline';
  liveUpdatedAt?: string;
}

export type SharedPlayerRaw = MysteryPlayerRaw;
export type SharedPlayer = MysteryPlayer;

/**
 * Strictly typed JSON payload returned by llmPlayerLookup (and /api/player/lookup).
 */
export interface LlmPlayerLookupFields {
  team: string;
  teamCountry: string;
  shirtNumber: number;
  marketValueMillions: number;
  careerGoals: number;
  position: FifaPosition;
  trophies: number;
  ballonDorTop30: number;
}

export interface LlmPlayerLookupCacheEntry extends LlmPlayerLookupFields {
  fetchedAt: number;
  source: 'external' | 'server_gemini';
}

export type ColumnMatchState = 'exact' | 'close' | 'continent' | 'miss';
export type DirectionArrow = 'up' | 'down' | 'none';

export interface EvaluatedColumn<T> {
  value: T;
  state: ColumnMatchState;
  arrow: DirectionArrow;
  tooltip: string;
}

export interface MysteryPlayerGuessEvaluation {
  guess: MysteryPlayer;
  isWinningGuess: boolean;
  team: EvaluatedColumn<string>;
  country: EvaluatedColumn<string>;
  age: EvaluatedColumn<number>;
  shirtNumber: EvaluatedColumn<number>;
  marketValueMillions: EvaluatedColumn<number>;
  position: EvaluatedColumn<FifaPosition>;
  careerGoals: EvaluatedColumn<number>;
  trophies: EvaluatedColumn<number>;
  ballonDorTop30: EvaluatedColumn<number>;
}

export interface MysteryPlayerProgress {
  dateKey: string;
  targetPlayerId: string;
  guessIds: string[];
  status: 'playing' | 'won' | 'lost';
  completedAt?: string;
}
