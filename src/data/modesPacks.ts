import editorialHigherLowerImg from '../assets/images/editorial_pack_higher_lower_blueprint_1798038430646.jpg';
import editorialLogicTimelineImg from '../assets/images/editorial_pack_logic_timeline_1798038017590.jpg';
import editorialMysteryImg from '../assets/images/editorial_pack_mystery_1798038019524.jpg';
import editorialRecallImg from '../assets/images/editorial_pack_recall_bench_1798038431269.jpg';
import type { ModeCategory } from './modesCatalog';
import type { ModePackSlug } from '../utils/storage';

export type PackId = ModePackSlug;

export type PackModeKey =
  | 'rare_call'
  | 'chronology'
  | 'true_false'
  | 'club_trail'
  | 'mystery_player'
  | 'career_trail'
  | 'transfer_chain'
  | 'higher_lower_stats'
  | 'higher_lower_off_pitch'
  | 'higher_lower_transfers'
  | 'higher_lower_mix';

export interface PackModeEntry {
  key: PackModeKey;
  title: string;
  oneLineRule: string;
  category: Exclude<ModeCategory, 'All'>;
  schedule: 'daily' | 'unlimited';
  metaLabel: string;
  hasArchive?: boolean;
}

export interface ModePackDefinition {
  id: PackId;
  title: string;
  subtitle: string;
  schedule: 'daily' | 'unlimited';
  headerImage: string;
  headerAlt: string;
  fallbackGradient: string;
  category: Exclude<ModeCategory, 'All'>;
  modes: PackModeEntry[];
}

export const MODE_PACKS: ModePackDefinition[] = [
  {
    id: 'recall',
    title: 'Recall',
    subtitle: 'Seven daily prompts against the 30-second shot clock—dig deep for rare, high-scoring picks.',
    schedule: 'daily',
    headerImage: editorialRecallImg,
    headerAlt: 'Atmospheric editorial illustration of a quiet football dressing room bench at night with emerald rim light',
    fallbackGradient: 'from-[#18222B] via-[#131C23] to-[#0B0F17]',
    category: 'Recall',
    modes: [
      {
        key: 'rare_call',
        title: 'Rare Call',
        oneLineRule: '7 daily prompts before the 30s clock expires—aim for 80m+ picks.',
        category: 'Recall',
        schedule: 'daily',
        metaLabel: '7 daily · 30s · 700 pts',
        hasArchive: true,
      },
    ],
  },
  {
    id: 'logic_timeline',
    title: 'Logic & Timeline',
    subtitle: 'Order iconic football moments across eras and separate real records from myths.',
    schedule: 'unlimited',
    headerImage: editorialLogicTimelineImg,
    headerAlt: 'Editorial illustration of an archival football study table with timeline cards and vintage ball',
    fallbackGradient: 'from-[#22211C] via-[#151A20] to-[#0B0F17]',
    category: 'Logic & Timeline',
    modes: [
      {
        key: 'chronology',
        title: 'Chronology',
        oneLineRule: 'Sort four football moments in order from earliest to latest.',
        category: 'Logic & Timeline',
        schedule: 'unlimited',
        metaLabel: '5 rounds · Order',
      },
      {
        key: 'true_false',
        title: 'True or False',
        oneLineRule: 'Spot real records and call out myths across 10 rapid statements.',
        category: 'Logic & Timeline',
        schedule: 'unlimited',
        metaLabel: '10 questions · 30s',
      },
    ],
  },
  {
    id: 'mystery',
    title: 'Mystery',
    subtitle: 'Decode daily club badges, player dossiers, attribute grids, and transfer trails.',
    schedule: 'daily',
    headerImage: editorialMysteryImg,
    headerAlt: 'Editorial illustration of a misty concrete stadium tunnel opening onto a green pitch',
    fallbackGradient: 'from-[#15201E] via-[#131A22] to-[#0B0F17]',
    category: 'Mystery',
    modes: [
      {
        key: 'club_trail',
        title: 'Club Trail',
        oneLineRule: 'Identify the mystery football club across up to four progressive clues.',
        category: 'Mystery',
        schedule: 'daily',
        metaLabel: '5 rounds · 1,000 pts',
        hasArchive: true,
      },
      {
        key: 'mystery_player',
        title: 'Mystery Player',
        oneLineRule: 'Deduce one daily footballer in 8 attribute-matching guesses.',
        category: 'Mystery',
        schedule: 'daily',
        metaLabel: 'Daily · 8 attempts',
        hasArchive: true,
      },
      {
        key: 'career_trail',
        title: 'Career Trail',
        oneLineRule: 'Name the mystery player from four progressive career clues.',
        category: 'Mystery',
        schedule: 'daily',
        metaLabel: '5 rounds · 1,000 pts',
        hasArchive: true,
      },
      {
        key: 'transfer_chain',
        title: 'Transfer Chain',
        oneLineRule: 'Guess 5 daily players from their chronological senior club path.',
        category: 'Mystery',
        schedule: 'daily',
        metaLabel: '5 rounds · 1,000 pts',
        hasArchive: true,
      },
    ],
  },
  {
    id: 'higher_lower',
    title: 'Higher or Lower',
    subtitle: 'Compare active stars across career output, social reach, and market valuation.',
    schedule: 'unlimited',
    headerImage: editorialHigherLowerImg,
    headerAlt: 'Minimalist dark editorial illustration of a tactical football pitch blueprint with muted gold timeline markers',
    fallbackGradient: 'from-[#161E28] via-[#121A22] to-[#0B0F17]',
    category: 'Higher or Lower',
    modes: [
      {
        key: 'higher_lower_stats',
        title: 'Higher or Lower: Stats',
        oneLineRule: 'Pick which player leads in career Goals, Assists, or Total G+A.',
        category: 'Higher or Lower',
        schedule: 'unlimited',
        metaLabel: '10 rounds · G / A / G+A',
      },
      {
        key: 'higher_lower_off_pitch',
        title: 'Higher or Lower: Off-Pitch',
        oneLineRule: 'Compare active players on Age and public Instagram follower counts.',
        category: 'Higher or Lower',
        schedule: 'unlimited',
        metaLabel: '10 rounds · Age / IG',
      },
      {
        key: 'higher_lower_transfers',
        title: 'Higher or Lower: Transfers',
        oneLineRule: 'Call which star holds the higher verified transfer market valuation.',
        category: 'Higher or Lower',
        schedule: 'unlimited',
        metaLabel: '10 rounds · Value (€M)',
      },
      {
        key: 'higher_lower_mix',
        title: 'Higher or Lower: Mix',
        oneLineRule: 'Random mix across Stats, Off-Pitch, and Transfer valuation categories every round.',
        category: 'Higher or Lower',
        schedule: 'unlimited',
        metaLabel: '10 rounds · All categories',
      },
    ],
  },
];

export const TOTAL_PACK_MODES = MODE_PACKS.reduce((sum, pack) => sum + pack.modes.length, 0);
