import type { ChronologyQuestion } from '../types/game';

export interface CompactChronologyInput {
  id: string;
  topic: string;
  prompt: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  note: string;
  explanation: string;
  events: readonly [
    readonly [label: string, year: number, detail: string],
    readonly [label: string, year: number, detail: string],
    readonly [label: string, year: number, detail: string],
    readonly [label: string, year: number, detail: string],
  ];
}

export function buildChronologyQuestion(entry: CompactChronologyInput): ChronologyQuestion {
  const letters = ['a', 'b', 'c', 'd'] as const;
  return {
    id: entry.id,
    type: 'chronology',
    topic: entry.topic,
    prompt: entry.prompt,
    difficulty: entry.difficulty,
    note: entry.note,
    items: entry.events.map(([label, year, detail], idx) => ({
      id: `${entry.id}-${letters[idx]}`,
      label,
      year,
      detail,
    })),
    explanation: entry.explanation,
  };
}
