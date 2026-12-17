import type { RareCallQuestion } from '../types/game';
import { RARE_CALL_ENTRIES_PART_1 } from './rareCallBankPart1';
import { RARE_CALL_ENTRIES_PART_2 } from './rareCallBankPart2';
import { buildRareCallQuestion, type CompactRarePromptInput } from './rareCallTypes';

export const RARE_CALL_BANK_ENTRIES: CompactRarePromptInput[] = [
  ...RARE_CALL_ENTRIES_PART_1,
  ...RARE_CALL_ENTRIES_PART_2,
];

export const RARE_CALL_BANK: RareCallQuestion[] = RARE_CALL_BANK_ENTRIES.map(buildRareCallQuestion);
