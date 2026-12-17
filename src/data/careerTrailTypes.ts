import type { CareerTrailQuestion } from '../types/game';

export interface CompactCareerTrailInput {
  id: string;
  topic: string;
  answer: string;
  aliases: string[];
  clues: [string, string, string, string];
  difficulty: 1 | 2 | 3 | 4 | 5;
  note: string;
}

export function buildCareerTrailQuestion(
  entry: CompactCareerTrailInput,
): CareerTrailQuestion {
  return {
    id: entry.id,
    type: 'career_trail',
    topic: entry.topic,
    category: 'Player',
    answer: entry.answer,
    acceptedAliases: entry.aliases,
    clues: entry.clues,
    difficulty: entry.difficulty,
    note: entry.note,
    explanation: entry.note,
  };
}
