import type { RareCallQuestion } from '../types/game';
import { RARE_CALL_ENTRIES_PART_1 } from './rareCallBankPart1';
import { RARE_CALL_ENTRIES_PART_2 } from './rareCallBankPart2';
import { RARE_CALL_ENTRIES_PART_3 } from './rareCallBankPart3';
import { RARE_CALL_RULE_ENTRIES } from './rareCallRuleBank';
import { RARE_CALL_TEAMMATE_ENTRIES } from './rareCallTeammateBank';
import { buildRareCallQuestion, type CompactRarePromptInput } from './rareCallTypes';

function normalizePromptDedupKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function dedupeRareCallByIdAndPrompt<T extends { id: string; prompt: string }>(
  items: readonly T[],
): T[] {
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();
  const result: T[] = [];

  for (const item of items) {
    const idKey = item.id.trim().toLowerCase();
    const promptKey = normalizePromptDedupKey(item.prompt);
    if (!idKey || seenIds.has(idKey) || (promptKey && seenPrompts.has(promptKey))) {
      continue;
    }
    seenIds.add(idKey);
    if (promptKey) seenPrompts.add(promptKey);
    result.push(item);
  }

  return result;
}

export const RARE_CALL_BANK_ENTRIES: CompactRarePromptInput[] = dedupeRareCallByIdAndPrompt([
  ...RARE_CALL_ENTRIES_PART_1,
  ...RARE_CALL_ENTRIES_PART_2,
  ...RARE_CALL_ENTRIES_PART_3,
  ...RARE_CALL_RULE_ENTRIES,
  ...RARE_CALL_TEAMMATE_ENTRIES,
]);

export const RARE_CALL_BANK: RareCallQuestion[] = dedupeRareCallByIdAndPrompt(
  RARE_CALL_BANK_ENTRIES.map(buildRareCallQuestion),
);
