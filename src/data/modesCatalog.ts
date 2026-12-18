import type { ComponentType } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Calendar,
  Clock,
  Compass,
  Grid2x2Check,
  Layers,
  LayoutGrid,
  Scale,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { GameMode, PlayableModeSlug } from '../types/game';

export type ModeCategory =
  | 'All'
  | 'Recall'
  | 'Logic & Timeline'
  | 'Mystery'
  | 'Higher or Lower';

export const MODE_CATEGORIES: ModeCategory[] = [
  'All',
  'Recall',
  'Logic & Timeline',
  'Mystery',
  'Higher or Lower',
];

export const CATEGORY_ICONS: Record<ModeCategory, ComponentType<{ className?: string }>> = {
  All: LayoutGrid,
  Recall: Sparkles,
  'Logic & Timeline': Layers,
  Mystery: Compass,
  'Higher or Lower': ArrowUpDown,
};

export interface ModeCatalogItem {
  id: GameMode;
  title: string;
  subtitle: string;
  mechanicTag: string;
  category: Exclude<ModeCategory, 'All'>;
  schedule: 'daily' | 'unlimited';
  featured: boolean;
  keywords: string[];
  icon: ComponentType<{ className?: string }>;
}

export const MODES_CATALOG: ModeCatalogItem[] = [
  {
    id: 'rare_call',
    title: 'Rare Call',
    subtitle: '30s shot clock—find valid answers and aim for 80m+ picks.',
    mechanicTag: '5 rounds · 30s clock · 1,000 pts',
    category: 'Recall',
    schedule: 'unlimited',
    featured: true,
    keywords: ['shot clock', 'distance', 'goat', 'worldie', 'stadium', 'obscure', 'unlimited'],
    icon: Sparkles,
  },
  {
    id: 'chronology',
    title: 'Chronology',
    subtitle: 'Order four football moments from earliest to latest.',
    mechanicTag: '5 rounds · Order · 1,000 pts',
    category: 'Logic & Timeline',
    schedule: 'unlimited',
    featured: true,
    keywords: ['years', 'timeline', 'history', 'order', 'unlimited'],
    icon: Clock,
  },
  {
    id: 'club_trail',
    title: 'Club Trail',
    subtitle: 'Identify the mystery football club across up to four progressive clues.',
    mechanicTag: '5 rounds · Clubs · 1,000 pts',
    category: 'Mystery',
    schedule: 'daily',
    featured: true,
    keywords: ['clues', 'dossier', 'clubs', 'badges', 'detective', 'daily', 'archive'],
    icon: Compass,
  },
  {
    id: 'career_trail',
    title: 'Career Trail',
    subtitle: 'Name the mystery football player from up to four progressive career clues.',
    mechanicTag: '5 rounds · Players · 1,000 pts',
    category: 'Mystery',
    schedule: 'daily',
    featured: true,
    keywords: ['clues', 'dossier', 'players', 'career', 'transfers', 'detective', 'daily', 'archive'],
    icon: UserCheck,
  },
  {
    id: 'true_false',
    title: 'True or False',
    subtitle: 'Spot real football records and call out myths across 10 rapid rounds.',
    mechanicTag: '10 Questions · 30s · 1,000 pts',
    category: 'Logic & Timeline',
    schedule: 'unlimited',
    featured: false,
    keywords: ['facts', 'myths', 'records', 'fast', 'binary', '30s', 'unlimited'],
    icon: Scale,
  },
];

export const FEATURED_MODES = MODES_CATALOG.filter((m) => m.featured);

export interface PlayableModeMeta {
  id: PlayableModeSlug;
  title: string;
  subtitle: string;
  schedule: 'daily' | 'unlimited';
  requiresAccount: boolean;
  badge: string;
  icon: ComponentType<{ className?: string }>;
}

export const PLAYABLE_MODE_META: Record<PlayableModeSlug, PlayableModeMeta> = {
  rare_call: {
    id: 'rare_call',
    title: 'Rare Call',
    subtitle: '30s shot clock—find valid answers and aim for 80m+ picks.',
    schedule: 'unlimited',
    requiresAccount: false,
    badge: 'Unlimited',
    icon: Sparkles,
  },
  chronology: {
    id: 'chronology',
    title: 'Chronology',
    subtitle: 'Order four football moments from earliest to latest.',
    schedule: 'unlimited',
    requiresAccount: false,
    badge: 'Unlimited',
    icon: Clock,
  },
  club_trail: {
    id: 'club_trail',
    title: 'Club Trail',
    subtitle: 'Identify the mystery football club across up to four clues.',
    schedule: 'daily',
    requiresAccount: true,
    badge: 'Daily',
    icon: Compass,
  },
  career_trail: {
    id: 'career_trail',
    title: 'Career Trail',
    subtitle: 'Name the mystery footballer from four progressive career clues.',
    schedule: 'daily',
    requiresAccount: true,
    badge: 'Daily',
    icon: UserCheck,
  },
  true_false: {
    id: 'true_false',
    title: 'True or False',
    subtitle: 'Spot real football records and myths across 10 fast rounds.',
    schedule: 'unlimited',
    requiresAccount: false,
    badge: 'Unlimited',
    icon: Scale,
  },
  daily_quiz: {
    id: 'daily_quiz',
    title: 'Daily Quiz',
    subtitle: 'Five progressive stages resetting daily at 00:00 CET.',
    schedule: 'daily',
    requiresAccount: false,
    badge: 'Daily',
    icon: Calendar,
  },
  mystery_player: {
    id: 'mystery_player',
    title: 'Mystery Player',
    subtitle: 'Deduce the mystery footballer in 8 attribute-comparison guesses.',
    schedule: 'daily',
    requiresAccount: true,
    badge: 'Daily',
    icon: Grid2x2Check,
  },
  transfer_chain: {
    id: 'transfer_chain',
    title: 'Transfer Chain',
    subtitle: 'Guess the footballer from their chronological club transfer path.',
    schedule: 'daily',
    requiresAccount: true,
    badge: 'Daily',
    icon: ArrowLeftRight,
  },
  higher_lower: {
    id: 'higher_lower',
    title: 'Higher or Lower',
    subtitle: 'Compare stars on career stats, transfer values, or social reach.',
    schedule: 'unlimited',
    requiresAccount: false,
    badge: 'Unlimited',
    icon: ArrowUpDown,
  },
};

export const RECOMMENDED_STARTER_MODE_IDS: PlayableModeSlug[] = [
  'club_trail',
  'career_trail',
  'mystery_player',
  'chronology',
];

export function formatPlayedTimeAgo(isoDate: string, nowMs: number = Date.now()): string {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  try {
    return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export const RANK_LADDER = [
  { rank: 'Touchline Legend', threshold: '780–1,000 pts', note: 'Top-tier recall across eras' },
  { rank: 'First-Team Pundit', threshold: '600–779 pts', note: 'Sharp matchday knowledge' },
  { rank: 'Tactical Analyst', threshold: '420–599 pts', note: 'Solid across major leagues' },
  { rank: 'Academy Prospect', threshold: '240–419 pts', note: 'Building your match form' },
  { rank: 'Sunday League', threshold: '0–239 pts', note: 'Just warming up' },
];
