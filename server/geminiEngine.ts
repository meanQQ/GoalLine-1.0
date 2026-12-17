import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { buildCuratedMatch, shuffleChronologyItems } from '../src/data/curatedPool.js';
import type {
  CareerTrailQuestion,
  ChronologyQuestion,
  ClubTrailQuestion,
  GameMode,
  MatchQuestion,
  RareCallAnswerOption,
  RareCallQuestion,
  TrueFalseQuestion,
} from '../src/types/game.js';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-4-hydrogen';
const GENERATION_TIMEOUT_MS = 15000;
const DEFAULT_QUOTA_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour default if retryDelay unavailable

const modelCooldownUntil = new Map<string, number>();

function isQuotaExhaustedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function isTransient503Error(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('503') || msg.includes('UNAVAILABLE');
}

function parseRetryDelayMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (match) {
    const seconds = Number(match[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 24 * 60 * 60 * 1000);
    }
  }
  return DEFAULT_QUOTA_COOLDOWN_MS;
}

function recordModelQuotaCooldown(model: string, err: unknown): number {
  const until = Date.now() + parseRetryDelayMs(err);
  modelCooldownUntil.set(model, until);
  return until;
}

function isModelAvailable(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return true;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return true;
  }
  return false;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const CHRONOLOGY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    prompt: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      description: 'Exactly 4 football events in 4 strictly different calendar years.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          year: { type: Type.INTEGER },
          detail: { type: Type.STRING },
        },
        required: ['label', 'year', 'detail'],
      },
    },
    explanation: { type: Type.STRING },
  },
  required: ['topic', 'prompt', 'items', 'explanation'],
};

const RARE_CALL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    prompt: { type: Type.STRING },
    criteria: { type: Type.STRING },
    validAnswers: {
      type: Type.ARRAY,
      description: '10 to 13 valid football answers spanning obvious (10m) to ultra-rare (100m).',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          rarityScore: { type: Type.INTEGER },
          distanceMeters: { type: Type.INTEGER },
          note: { type: Type.STRING, description: 'Brief 3-6 word stat/club note.' },
        },
        required: ['name', 'rarityScore', 'distanceMeters'],
      },
    },
    explanation: { type: Type.STRING },
  },
  required: ['topic', 'prompt', 'criteria', 'validAnswers', 'explanation'],
};

const TRUE_FALSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    statement: { type: Type.STRING },
    isTrue: { type: Type.BOOLEAN },
    explanation: { type: Type.STRING },
  },
  required: ['topic', 'statement', 'isTrue', 'explanation'],
};

const CLUB_TRAIL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    category: { type: Type.STRING, description: 'Must always be Club' },
    answer: { type: Type.STRING },
    acceptedAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    clues: {
      type: Type.ARRAY,
      description: 'Exactly 4 progressive approachable clues ordered hardest to easiest; never mention the club name or nickname.',
      items: { type: Type.STRING },
    },
    explanation: { type: Type.STRING },
  },
  required: ['topic', 'category', 'answer', 'acceptedAliases', 'clues', 'explanation'],
};

const CAREER_TRAIL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    category: { type: Type.STRING, description: 'Must always be Player' },
    answer: { type: Type.STRING },
    acceptedAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    clues: {
      type: Type.ARRAY,
      description: 'Exactly 4 progressive approachable clues ordered hardest to easiest; never mention the player name or surname.',
      items: { type: Type.STRING },
    },
    difficulty: { type: Type.INTEGER, description: 'Difficulty from 1 (easy) to 5 (deep football knowledge).' },
    explanation: { type: Type.STRING },
  },
  required: ['topic', 'category', 'answer', 'acceptedAliases', 'clues', 'explanation'],
};

function getSchemaAndPromptForMode(mode: GameMode, avoidList: string) {
  const avoidNote = avoidList ? `\nAvoid repeating: ${avoidList}` : '';

  if (mode === 'chronology') {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: CHRONOLOGY_SCHEMA } },
        required: ['rounds'],
      },
      prompt:
        'Generate 5 distinct football (soccer) Chronology rounds. Each round MUST have 4 events in 4 strictly different calendar years (1950-2026) with short, punchy event labels (under 42 chars, e.g. "Zidane joins Real Madrid") plus concise details and a 1-2 sentence explanation. CRITICAL: NEVER mention any calendar years, season years (e.g. 2024-25), or tournament edition years (e.g. Euro 96) inside item labels or item details.' +
        avoidNote,
    };
  }

  if (mode === 'rare_call') {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: RARE_CALL_SCHEMA } },
        required: ['rounds'],
      },
      prompt:
        'Generate 3 distinct football (soccer) Rare Call rounds (focus on World Cup, Euros, or UEFA Champions League). Each round MUST have 10-13 factually accurate validAnswers spanning rarityScore 10..100 and distanceMeters 10..100 (exactly 1 at 100), plus a crisp 1-sentence explanation.' +
        avoidNote,
    };
  }

  if (mode === 'true_false') {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: TRUE_FALSE_SCHEMA } },
        required: ['rounds'],
      },
      prompt:
        'Generate 10 distinct football (soccer) True or False rounds mixing verified historical records and convincing myths, each with a 1-2 sentence explanation.' +
        avoidNote,
    };
  }

  if (mode === 'club_trail') {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: CLUB_TRAIL_SCHEMA } },
        required: ['rounds'],
      },
      prompt:
        'Generate 5 distinct football (soccer) Club Trail mystery CLUB dossiers (clubs only, never players). Each round has 4 progressive approachable clues (Clue 1 clear league/era hint, Clue 4 iconic stadium/trophy) without ever putting the club name or alias inside any clue.' +
        avoidNote,
    };
  }

  return {
    schema: {
      type: Type.OBJECT,
      properties: { rounds: { type: Type.ARRAY, items: CAREER_TRAIL_SCHEMA } },
      required: ['rounds'],
    },
    prompt:
      'Generate 5 distinct football (soccer) Career Trail mystery PLAYER dossiers (players only, never clubs). Each round has 4 progressive approachable clues (clubs, eras, nationalities, milestones) without ever putting the player name, surname, or alias inside any clue.' +
      avoidNote,
  };
}

interface RawChronology {
  topic?: string;
  prompt?: string;
  items?: Array<{ label?: string; year?: number; detail?: string }>;
  explanation?: string;
}

interface RawRareCall {
  topic?: string;
  prompt?: string;
  criteria?: string;
  hint?: string;
  validAnswers?: Array<{
    name?: string;
    aliases?: string[];
    rarityScore?: number;
    distanceMeters?: number;
    note?: string;
  }>;
  explanation?: string;
}

interface RawTrueFalse {
  topic?: string;
  statement?: string;
  isTrue?: boolean;
  explanation?: string;
}

interface RawClubTrail {
  topic?: string;
  category?: string;
  answer?: string;
  acceptedAliases?: string[];
  clues?: string[];
  difficulty?: number;
  explanation?: string;
}

function makeId(index: number) {
  return `ai-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

function scrubYearsFromChronologyCardText(text: string): string {
  return text
    .replace(/\b(?:in|since|from|until|before|after|for)\s+(?:18|19|20)\d{2}(?:[–-]\d{2,4})?\b/gi, '')
    .replace(/\bEuro\s*'?\d{2,4}\b/gi, 'Euros')
    .replace(/\b(?:18|19|20)\d{2}(?:[–-]\d{2,4})?\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

function normalizeChronology(raw: RawChronology | undefined, index: number): ChronologyQuestion | null {
  if (!raw?.prompt?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.items) || raw.items.length !== 4) {
    return null;
  }
  const id = makeId(index);
  const years = new Set<number>();
  const items = raw.items.map((item, idx) => {
    const year = Number(item.year);
    if (Number.isFinite(year)) years.add(year);
    return {
      id: `${id}-i${idx}`,
      label: scrubYearsFromChronologyCardText(item.label?.trim() || ''),
      year,
      detail: scrubYearsFromChronologyCardText(item.detail?.trim() || ''),
    };
  });
  if (years.size !== 4 || items.some((i) => !i.label || !Number.isInteger(i.year) || i.year < 1880 || i.year > 2027)) {
    return null;
  }
  return shuffleChronologyItems({
    id,
    type: 'chronology',
    topic: raw.topic?.trim() || 'Football Timeline',
    prompt: raw.prompt.trim(),
    items,
    explanation: raw.explanation.trim(),
  });
}

function normalizeRareCall(raw: RawRareCall | undefined, index: number): RareCallQuestion | null {
  if (!raw?.prompt?.trim() || !raw.criteria?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.validAnswers)) {
    return null;
  }
  const rawValidAnswers: RareCallAnswerOption[] = raw.validAnswers
    .map((a) => {
      const name = a.name?.trim();
      if (!name) return null;
      const rarity = Math.min(98, Math.max(5, Math.round(Number(a.rarityScore) || 50)));
      const dist = Math.min(98, Math.max(10, Math.round(Number(a.distanceMeters) || rarity)));
      return {
        name,
        rarityScore: rarity,
        distanceMeters: dist,
        note: a.note?.trim() || undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (rawValidAnswers.length < 6) return null;

  // Enforce strictly ONE GOAT pick (100m) per question
  const validAnswers = [...rawValidAnswers].sort((a, b) => b.distanceMeters - a.distanceMeters);
  validAnswers[0] = {
    ...validAnswers[0],
    distanceMeters: 100,
    rarityScore: 100,
  };
  for (let i = 1; i < validAnswers.length; i++) {
    if (validAnswers[i].distanceMeters >= 99) {
      validAnswers[i] = {
        ...validAnswers[i],
        distanceMeters: 98,
        rarityScore: Math.min(98, validAnswers[i].rarityScore),
      };
    }
  }

  return {
    id: makeId(index),
    type: 'rare_call',
    topic: raw.topic?.trim() || 'Rare Call',
    prompt: raw.prompt.trim(),
    criteria: raw.criteria.trim(),
    hint: '',
    validAnswers,
    explanation: raw.explanation.trim(),
  };
}

function normalizeTrueFalse(raw: RawTrueFalse | undefined, index: number): TrueFalseQuestion | null {
  if (!raw?.statement?.trim() || !raw.explanation?.trim() || typeof raw.isTrue !== 'boolean') {
    return null;
  }
  return {
    id: makeId(index),
    type: 'true_false',
    topic: raw.topic?.trim() || 'Matchday Fact Check',
    statement: raw.statement.trim(),
    isTrue: raw.isTrue,
    explanation: raw.explanation.trim(),
  };
}

function normalizeClubTrail(raw: RawClubTrail | undefined, index: number): ClubTrailQuestion | null {
  if (!raw?.answer?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.clues) || raw.clues.length !== 4) {
    return null;
  }
  const clues = raw.clues.map((c) => c.trim()).filter(Boolean);
  if (clues.length !== 4) return null;
  const aliases = Array.isArray(raw.acceptedAliases)
    ? raw.acceptedAliases.map((a) => a.trim()).filter(Boolean)
    : [raw.answer.trim()];
  return {
    id: makeId(index),
    type: 'club_trail',
    topic: raw.topic?.trim() || 'Mystery Club',
    category: 'Club',
    answer: raw.answer.trim(),
    acceptedAliases: aliases,
    clues,
    explanation: raw.explanation.trim(),
  };
}

function normalizeCareerTrail(raw: RawClubTrail | undefined, index: number): CareerTrailQuestion | null {
  if (!raw?.answer?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.clues) || raw.clues.length !== 4) {
    return null;
  }
  const clues = raw.clues.map((c) => c.trim()).filter(Boolean);
  if (clues.length !== 4) return null;
  const aliases = Array.isArray(raw.acceptedAliases)
    ? raw.acceptedAliases.map((a) => a.trim()).filter(Boolean)
    : [raw.answer.trim()];
  const rawDiff = Number(raw.difficulty);
  const difficulty = (
    Number.isInteger(rawDiff) && rawDiff >= 1 && rawDiff <= 5 ? rawDiff : 2
  ) as 1 | 2 | 3 | 4 | 5;
  return {
    id: makeId(index),
    type: 'career_trail',
    topic: raw.topic?.trim() || 'Mystery Player',
    category: 'Player',
    answer: raw.answer.trim(),
    acceptedAliases: aliases,
    clues,
    difficulty,
    note: raw.explanation.trim(),
    explanation: raw.explanation.trim(),
  };
}

export async function generateMatchQuestions(
  mode: GameMode,
  recentPrompts: string[] = [],
): Promise<{ questions: MatchQuestion[]; source: 'ai' | 'curated'; rateLimitedUntil?: number }> {
  const ai = getAiClient();
  const activeModels = [PRIMARY_MODEL, FALLBACK_MODEL].filter(isModelAvailable);
  if (!ai || activeModels.length === 0) {
    const cooldownValues = Array.from(modelCooldownUntil.values());
    const nextRetry = cooldownValues.length > 0 ? Math.min(...cooldownValues) : undefined;
    return {
      questions: buildCuratedMatch(mode, recentPrompts),
      source: 'curated',
      rateLimitedUntil: nextRetry,
    };
  }

  const avoidList = recentPrompts.slice(-10).join(' | ');
  const { schema, prompt } = getSchemaAndPromptForMode(mode, avoidList);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GENERATION_TIMEOUT_MS);

  try {
    const callModel = async (
      model: string,
      thinkingLevel: ThinkingLevel,
      reqPrompt: string,
      reqSchema: Record<string, unknown>,
    ) =>
      ai.models.generateContent({
        model,
        contents: reqPrompt,
        config: {
          systemInstruction:
            'You are GoalLine’s senior football archivist (current date: December 2026). Produce 100% factually accurate football (soccer) trivia through the 2026 season in strict JSON. Key verified 2025-2026 milestones: Liverpool (Arne Slot) won the 2024-25 Premier League and Arsenal (Mikel Arteta) won 2025-26; PSG won back-to-back UEFA Champions League titles in 2025 and 2026; Ousmane Dembele won the 2025 Ballon d’Or and Harry Kane won 2026; Spain won the 2026 FIFA World Cup with Kylian Mbappe winning the Golden Boot.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel },
          responseSchema: reqSchema,
          abortSignal: controller.signal,
        },
      });

    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const callWithFallback = async (reqPrompt: string, reqSchema: Record<string, unknown>) => {
      // 1. Try primary model (with transient 503 exponential backoff before falling back)
      if (isModelAvailable(PRIMARY_MODEL)) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            return await callModel(PRIMARY_MODEL, ThinkingLevel.MINIMAL, reqPrompt, reqSchema);
          } catch (err: unknown) {
            if (controller.signal.aborted) throw err;
            if (isQuotaExhaustedError(err)) {
              recordModelQuotaCooldown(PRIMARY_MODEL, err);
              break;
            }
            if (isTransient503Error(err) && attempt === 0) {
              await delay(400);
              if (controller.signal.aborted) throw err;
              continue;
            }
            if (isTransient503Error(err)) {
              break;
            }
            throw err;
          }
        }
      }

      // 2. Fallback model (only if not in 429 cooldown)
      if (isModelAvailable(FALLBACK_MODEL)) {
        try {
          return await callModel(FALLBACK_MODEL, ThinkingLevel.LOW, reqPrompt, reqSchema);
        } catch (fallbackErr: unknown) {
          if (controller.signal.aborted) throw fallbackErr;
          if (isQuotaExhaustedError(fallbackErr)) {
            recordModelQuotaCooldown(FALLBACK_MODEL, fallbackErr);
          }
          throw fallbackErr;
        }
      }

      throw new Error('QUOTA_COOLDOWN');
    };

    const validated: MatchQuestion[] = [];
    // Single request per match generation across all modes (conserves API quota & avoids timeouts)
    const response = await callWithFallback(prompt, schema);
    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as Record<string, unknown>;

    const rounds = Array.isArray(parsed.rounds) ? parsed.rounds : [];
    rounds.forEach((raw, idx) => {
      let q: MatchQuestion | null = null;
      if (mode === 'chronology') q = normalizeChronology(raw as RawChronology, idx);
      else if (mode === 'rare_call') q = normalizeRareCall(raw as RawRareCall, idx);
      else if (mode === 'true_false') q = normalizeTrueFalse(raw as RawTrueFalse, idx);
      else if (mode === 'club_trail') q = normalizeClubTrail(raw as RawClubTrail, idx);
      else if (mode === 'career_trail') q = normalizeCareerTrail(raw as RawClubTrail, idx);
      if (q) validated.push(q);
    });

    const targetCount = mode === 'true_false' ? 10 : 5;
    if (validated.length >= targetCount) {
      return { questions: validated.slice(0, targetCount), source: 'ai' };
    }

    const fallback = buildCuratedMatch(mode, recentPrompts);
    const merged = [...validated];
    for (const fq of fallback) {
      if (merged.length >= targetCount) break;
      merged.push(fq);
    }
    return {
      questions: merged.slice(0, targetCount),
      source: validated.length > 0 ? 'ai' : 'curated',
    };
  } catch (error) {
    if (isQuotaExhaustedError(error)) {
      const until = recordModelQuotaCooldown(FALLBACK_MODEL, error);
      return {
        questions: buildCuratedMatch(mode, recentPrompts),
        source: 'curated',
        rateLimitedUntil: until,
      };
    }
    const cooldownValues = Array.from(modelCooldownUntil.values());
    const nextRetry = cooldownValues.length > 0 ? Math.min(...cooldownValues) : undefined;
    return {
      questions: buildCuratedMatch(mode, recentPrompts),
      source: 'curated',
      rateLimitedUntil: nextRetry,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface ServerPlayerLookupPayload {
  team: string;
  teamCountry: string;
  shirtNumber: number;
  marketValueMillions: number;
  careerGoals: number;
  position: 'GK' | 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';
  trophies: number;
  ballonDorTop30: number;
}

const VALID_POSITIONS = new Set([
  'GK',
  'CB',
  'LB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'ST',
]);

function extractJsonObject(rawText: string): unknown | null {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function validateServerPlayerPayload(raw: unknown): ServerPlayerLookupPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;

  const team = typeof rec.team === 'string' ? rec.team.trim() : '';
  const teamCountryRaw = typeof rec.teamCountry === 'string' ? rec.teamCountry.trim() : '';
  const position = typeof rec.position === 'string' ? rec.position.trim().toUpperCase() : '';

  const shirtNumber = Number(rec.shirtNumber);
  const marketValueMillions = Number(rec.marketValueMillions);
  const careerGoals = Number(rec.careerGoals);
  const trophies = Number(rec.trophies);
  const ballonDorTop30 = Number(rec.ballonDorTop30);

  if (!team || team.length > 60) return null;
  if (!VALID_POSITIONS.has(position)) return null;
  if (
    !Number.isFinite(shirtNumber) ||
    shirtNumber < 0 ||
    shirtNumber > 99 ||
    !Number.isFinite(marketValueMillions) ||
    marketValueMillions < 0 ||
    marketValueMillions > 500 ||
    !Number.isFinite(careerGoals) ||
    careerGoals < 0 ||
    careerGoals > 2000 ||
    !Number.isFinite(trophies) ||
    trophies < 0 ||
    trophies > 100 ||
    !Number.isFinite(ballonDorTop30) ||
    ballonDorTop30 < 0 ||
    ballonDorTop30 > 30
  ) {
    return null;
  }

  const normalizedTeam = /^free agent$/i.test(team) ? 'Free Agent' : team;
  const teamCountry =
    normalizedTeam === 'Free Agent'
      ? 'Free Agent'
      : teamCountryRaw || 'Unknown';
  if (teamCountry === 'Unknown') return null;

  return {
    team: normalizedTeam,
    teamCountry,
    shirtNumber: Math.round(shirtNumber),
    marketValueMillions: Math.round(marketValueMillions * 10) / 10,
    careerGoals: Math.round(careerGoals),
    position: position as ServerPlayerLookupPayload['position'],
    trophies: Math.round(trophies),
    ballonDorTop30: Math.round(ballonDorTop30),
  };
}

export async function lookupPlayerProfileWithGemini(
  playerName: string,
  year = 2026,
): Promise<{ data: ServerPlayerLookupPayload | null; source: 'gemini' | 'fallback' }> {
  const cleanName = playerName.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80);
  if (!cleanName) {
    return { data: null, source: 'fallback' };
  }

  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';
  if (!ai || !isModelAvailable(model)) {
    return { data: null, source: 'fallback' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const interaction = await ai.interactions.create(
      {
        model,
        store: false,
        system_instruction:
          'You are a structured football (soccer) data resolver. Return ONLY valid JSON with zero markdown or commentary. Use Google Search to verify current club, shirt number, Transfermarkt-style market value in EUR millions, senior club+country career goals, primary FIFA position, official senior club+country trophies (excluding individual awards), and Ballon d Or Top-30 finishes.',
        input: `Return strictly JSON for active/free-agent footballer "${cleanName}" as of year ${year}. Allowed position values: GK, CB, LB, RB, CDM, CM, CAM, LW, RW, ST. If currently without a club, set team="Free Agent", teamCountry="Free Agent", shirtNumber=0. Fields required: team, teamCountry, shirtNumber, marketValueMillions, careerGoals, position, trophies, ballonDorTop30.`,
        tools: [{ type: 'google_search' }],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              team: { type: 'string' },
              teamCountry: { type: 'string' },
              shirtNumber: { type: 'integer' },
              marketValueMillions: { type: 'number' },
              careerGoals: { type: 'integer' },
              position: { type: 'string' },
              trophies: { type: 'integer' },
              ballonDorTop30: { type: 'integer' },
            },
            required: [
              'team',
              'teamCountry',
              'shirtNumber',
              'marketValueMillions',
              'careerGoals',
              'position',
              'trophies',
              'ballonDorTop30',
            ],
          },
        },
      },
      { signal: controller.signal },
    );

    const parsed = extractJsonObject(interaction.output_text ?? '');
    const validated = validateServerPlayerPayload(parsed);
    if (!validated) {
      return { data: null, source: 'fallback' };
    }
    return { data: validated, source: 'gemini' };
  } catch (err) {
    if (isQuotaExhaustedError(err)) {
      recordModelQuotaCooldown(model, err);
    }
    return { data: null, source: 'fallback' };
  } finally {
    clearTimeout(timeoutId);
  }
}
