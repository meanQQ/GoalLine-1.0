import type { ChronologyQuestion } from '../types/game';
import { CHRONOLOGY_ENTRIES_PART_1 } from './chronologyBankPart1';
import { CHRONOLOGY_ENTRIES_PART_2 } from './chronologyBankPart2';
import { buildChronologyQuestion, type CompactChronologyInput } from './chronologyTypes';

export const CHRONOLOGY_BANK_ENTRIES: CompactChronologyInput[] = [
  ...CHRONOLOGY_ENTRIES_PART_1,
  ...CHRONOLOGY_ENTRIES_PART_2,
];

export const CHRONOLOGY_BANK: ChronologyQuestion[] =
  CHRONOLOGY_BANK_ENTRIES.map(buildChronologyQuestion);
