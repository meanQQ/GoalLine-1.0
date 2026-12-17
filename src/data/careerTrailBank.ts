import type { CareerTrailQuestion } from '../types/game';
import { CAREER_TRAIL_ENTRIES_PART_1 } from './careerTrailBankPart1';
import { CAREER_TRAIL_ENTRIES_PART_2 } from './careerTrailBankPart2';
import {
  buildCareerTrailQuestion,
  type CompactCareerTrailInput,
} from './careerTrailTypes';
import { syncCareerTrailWithSharedPlayers } from './players/playerModeSync';

export const CAREER_TRAIL_BANK_ENTRIES: CompactCareerTrailInput[] = [
  ...CAREER_TRAIL_ENTRIES_PART_1,
  ...CAREER_TRAIL_ENTRIES_PART_2,
];

export const CURATED_CAREER_TRAIL: CareerTrailQuestion[] =
  CAREER_TRAIL_BANK_ENTRIES.map(buildCareerTrailQuestion).map(
    syncCareerTrailWithSharedPlayers,
  );
