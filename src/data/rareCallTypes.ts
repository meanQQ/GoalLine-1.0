import type { RareCallAnswerOption, RareCallQuestion } from '../types/game';

export type TierHint = 'Common' | 'Squad Pick' | 'Rare' | 'Worldie' | 'Ultra-Rare';

export interface CompactRareAnswerInput {
  name: string;
  rarityWeight: number;
  note?: string;
  aliases?: string[];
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
  acceptedAnswers: Array<
    readonly [name: string, rarityWeight: number, note?: string, aliases?: string[]]
  >;
}

export function getTierHintForWeight(weight: number): TierHint {
  if (weight >= 99) return 'Ultra-Rare';
  if (weight >= 80) return 'Worldie';
  if (weight >= 55) return 'Rare';
  if (weight >= 30) return 'Squad Pick';
  return 'Common';
}

export function buildRareCallQuestion(entry: CompactRarePromptInput): RareCallQuestion {
  const validAnswers: RareCallAnswerOption[] = entry.acceptedAnswers.map(
    ([name, rarityWeight, note, aliases]) => {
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
    },
  );

  // Guarantee strictly one 100m GOAT pick per prompt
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
    explanation: entry.explanation,
  };
}
