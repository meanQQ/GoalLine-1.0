import type {
  RareCallAnswerGroup,
  RareCallAnswerOption,
  RareCallQuestion,
  RareCallValidationRule,
} from '../types/game';

export type TierHint = 'Common' | 'Squad Pick' | 'Rare' | 'Worldie' | 'Ultra-Rare';

export interface CompactRareAnswerInput {
  name: string;
  rarityWeight: number;
  note?: string;
  aliases?: string[];
}

export type CompactRareAnswerTuple = readonly [
  name: string,
  rarityWeight: number,
  note?: string,
  aliases?: string[],
];

export interface CompactRareGroupInput {
  label: string;
  description?: string;
  answers: CompactRareAnswerTuple[];
}

export interface CompactRarePromptInput {
  id: string;
  topic: string;
  prompt: string;
  criteria: string;
  hint: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  note: string;
  explanation: string;
  acceptedAnswers: Array<CompactRareAnswerTuple>;
  groups?: CompactRareGroupInput[];
  validationRule?: RareCallValidationRule;
}

export function getTierHintForWeight(weight: number): TierHint {
  if (weight >= 99) return 'Ultra-Rare';
  if (weight >= 80) return 'Worldie';
  if (weight >= 55) return 'Rare';
  if (weight >= 30) return 'Squad Pick';
  return 'Common';
}

function normalizeTupleKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toAnswerOption([name, rarityWeight, note, aliases]: CompactRareAnswerTuple): RareCallAnswerOption {
  const clampedWeight = Math.min(100, Math.max(8, Math.round(rarityWeight)));
  return {
    name,
    aliases,
    rarityScore: clampedWeight,
    rarityWeight: clampedWeight,
    tierHint: getTierHintForWeight(clampedWeight),
    distanceMeters: clampedWeight,
    note,
  };
}

export function buildRareCallQuestion(entry: CompactRarePromptInput): RareCallQuestion {
  const validAnswers: RareCallAnswerOption[] = [];
  const answerByKey = new Map<string, RareCallAnswerOption>();

  const registerOption = (option: RareCallAnswerOption) => {
    const key = normalizeTupleKey(option.name);
    if (!key) return;
    if (answerByKey.has(key)) return;
    answerByKey.set(key, option);
    validAnswers.push(option);
  };

  for (const tuple of entry.acceptedAnswers) {
    registerOption(toAnswerOption(tuple));
  }

  if (entry.groups?.length) {
    for (const group of entry.groups) {
      for (const tuple of group.answers) {
        registerOption(toAnswerOption(tuple));
      }
    }
  }

  // Guarantee strictly one 100m GOAT pick per prompt
  if (validAnswers.length > 0) {
    let maxIdx = 0;
    for (let i = 1; i < validAnswers.length; i++) {
      if (validAnswers[i].distanceMeters > validAnswers[maxIdx].distanceMeters) {
        maxIdx = i;
      }
    }
    validAnswers.forEach((ans, idx) => {
      if (idx === maxIdx) {
        ans.distanceMeters = 100;
        ans.rarityScore = 100;
        ans.rarityWeight = 100;
        ans.tierHint = 'Ultra-Rare';
      } else if (ans.distanceMeters >= 99) {
        ans.distanceMeters = 97;
        ans.rarityScore = 97;
        ans.rarityWeight = 97;
        ans.tierHint = 'Worldie';
      }
    });
  }

  const groups: RareCallAnswerGroup[] | undefined = entry.groups?.length
    ? entry.groups.map((group) => ({
        label: group.label,
        ...(group.description ? { description: group.description } : {}),
        answers: group.answers
          .map(([name]) => answerByKey.get(normalizeTupleKey(name)))
          .filter((ans): ans is RareCallAnswerOption => Boolean(ans)),
      }))
    : undefined;

  return {
    id: entry.id,
    type: 'rare_call',
    topic: entry.topic,
    prompt: entry.prompt,
    criteria: entry.criteria,
    hint: entry.hint,
    difficulty: entry.difficulty,
    note: entry.note,
    validAnswers,
    ...(groups ? { groups } : {}),
    ...(entry.validationRule ? { validationRule: entry.validationRule } : {}),
    explanation: entry.explanation,
  };
}
