import type { ComponentType } from 'react';
import {
  ArrowUpDown,
  Clock,
  Compass,
  Layers,
  LayoutGrid,
  Scale,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { GameMode } from '../types/game';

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

export const RANK_LADDER = [
  { rank: 'Touchline Legend', threshold: '780–1,000 pts', note: 'Top-tier recall across eras' },
  { rank: 'First-Team Pundit', threshold: '600–779 pts', note: 'Sharp matchday knowledge' },
  { rank: 'Tactical Analyst', threshold: '420–599 pts', note: 'Solid across major leagues' },
  { rank: 'Academy Prospect', threshold: '240–419 pts', note: 'Building your match form' },
  { rank: 'Sunday League', threshold: '0–239 pts', note: 'Just warming up' },
];
