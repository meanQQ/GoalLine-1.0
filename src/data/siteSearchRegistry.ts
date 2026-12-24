import type { ComponentType } from 'react';
import {
  ArrowUpDown,
  Award,
  Clock,
  Compass,
  FileText,
  Flame,
  History,
  Home,
  Info,
  LayoutGrid,
  Mail,
  MessageSquarePlus,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import type { NavDestination } from '../components/TopBar';
import type { ProfileSubTab } from '../components/ProfileView';
import type { SiteInfoPage } from '../components/SiteInfoView';
import type { GameMode, HigherLowerVariant } from '../types/game';
import type { PublicPlayerProfile } from '../utils/auth';
import { MODES_CATALOG } from './modesCatalog';

export type SearchGroupId = 'sections' | 'game_modes' | 'players' | 'clubs';

export interface SearchGroupMeta {
  id: SearchGroupId;
  label: string;
  order: number;
}

export const SEARCH_GROUP_META: Record<SearchGroupId, SearchGroupMeta> = {
  sections: { id: 'sections', label: 'Sections', order: 1 },
  game_modes: { id: 'game_modes', label: 'Game Modes', order: 2 },
  players: { id: 'players', label: 'Players', order: 3 },
  clubs: { id: 'clubs', label: 'Clubs', order: 4 },
};

export type SiteSearchBadge = 'Section' | 'Daily' | 'Unlimited' | 'Player' | 'Club';

export type SiteSearchAction =
  | { type: 'navigate_tab'; tab: NavDestination; profileTab?: ProfileSubTab }
  | { type: 'open_info'; page: SiteInfoPage }
  | { type: 'start_daily_quiz' }
  | { type: 'start_mode'; mode: GameMode }
  | { type: 'launch_mystery_player' }
  | { type: 'launch_transfer_chain' }
  | { type: 'launch_higher_lower'; variant: HigherLowerVariant }
  | { type: 'view_player_profile'; player: PublicPlayerProfile };

export interface SiteSearchItem {
  id: string;
  group: SearchGroupId;
  title: string;
  description: string;
  badge: SiteSearchBadge;
  statusNote?: string;
  requiresAccount?: boolean;
  verifiedUsername?: string;
  keywords: string[];
  icon: ComponentType<{ className?: string }>;
  action: SiteSearchAction;
}

export interface SiteSearchBuildContext {
  dailyCompleted: boolean;
  isGuest: boolean;
}

export type SiteSearchProvider = (ctx: SiteSearchBuildContext) => SiteSearchItem[];

const DEFAULT_SECTIONS_PROVIDER: SiteSearchProvider = ({ isGuest }) => [
  {
    id: 'section-home',
    group: 'sections',
    title: 'Matchday Hub',
    description: 'Home screen, Daily Quiz kickoff, and mode spotlight.',
    badge: 'Section',
    keywords: ['home', 'matchday', 'hub', 'lobby', 'start', 'main'],
    icon: Home,
    action: { type: 'navigate_tab', tab: 'HOME' },
  },
  {
    id: 'section-modes',
    group: 'sections',
    title: 'Game Modes',
    description: 'Browse, filter, and launch all football trivia modes.',
    badge: 'Section',
    keywords: ['modes', 'directory', 'all games', 'arcade', 'play', 'catalog'],
    icon: LayoutGrid,
    action: { type: 'navigate_tab', tab: 'MODES' },
  },
  {
    id: 'section-profile-career',
    group: 'sections',
    title: 'Profile & Career',
    description: isGuest
      ? 'Player card, rank ladder, and personal bests (account optional).'
      : 'Player card, rank ladder, streak, and personal bests.',
    badge: 'Section',
    keywords: ['profile', 'career', 'rank', 'stats', 'xp', 'account', 'badge', 'bests'],
    icon: Award,
    action: { type: 'navigate_tab', tab: 'PROFILE', profileTab: 'career' },
  },
  {
    id: 'section-profile-history',
    group: 'sections',
    title: 'Match History',
    description: 'Review past completed matches and daily scorecards.',
    badge: 'Section',
    keywords: ['history', 'past', 'matches', 'results', 'scores', 'log', 'archive'],
    icon: History,
    action: { type: 'navigate_tab', tab: 'PROFILE', profileTab: 'history' },
  },
  {
    id: 'section-profile-settings',
    group: 'sections',
    title: 'Profile Settings',
    description: 'Edit favorite club, favorite footballer, username, and bio.',
    badge: 'Section',
    requiresAccount: isGuest,
    statusNote: isGuest ? 'Account' : undefined,
    keywords: ['settings', 'account', 'username', 'password', 'favorite club', 'bio', 'details'],
    icon: Settings,
    action: { type: 'navigate_tab', tab: 'PROFILE', profileTab: 'settings' },
  },
  {
    id: 'section-feedback',
    group: 'sections',
    title: 'Feedback & Report',
    description: 'Send bug reports, question corrections, or feature ideas.',
    badge: 'Section',
    keywords: ['feedback', 'report', 'bug', 'issue', 'suggestion', 'support'],
    icon: MessageSquarePlus,
    action: { type: 'navigate_tab', tab: 'FEEDBACK' },
  },
  {
    id: 'section-about',
    group: 'sections',
    title: 'About GoalLine',
    description: 'Learn how GoalLine works, CET daily resets, and scoring.',
    badge: 'Section',
    keywords: ['about', 'info', 'rules', 'how to play', 'cet'],
    icon: Info,
    action: { type: 'open_info', page: 'about' },
  },
  {
    id: 'section-privacy',
    group: 'sections',
    title: 'Privacy Policy',
    description: 'How local profile, stats, and preferences data are stored.',
    badge: 'Section',
    keywords: ['privacy', 'policy', 'data', 'storage', 'cookies'],
    icon: ShieldCheck,
    action: { type: 'open_info', page: 'privacy' },
  },
  {
    id: 'section-contact',
    group: 'sections',
    title: 'Contact',
    description: 'Reach the GoalLine team with questions or inquiries.',
    badge: 'Section',
    keywords: ['contact', 'email', 'reach', 'support'],
    icon: Mail,
    action: { type: 'open_info', page: 'contact' },
  },
];

const MODE_ICON_FALLBACK: Record<GameMode, ComponentType<{ className?: string }>> = {
  rare_call: Sparkles,
  chronology: Clock,
  club_trail: Compass,
  career_trail: UserCheck,
  true_false: Scale,
};

const DEFAULT_GAME_MODES_PROVIDER: SiteSearchProvider = ({ dailyCompleted, isGuest }) => {
  const dailyQuizItem: SiteSearchItem = {
    id: 'mode-daily-quiz',
    group: 'game_modes',
    title: 'Daily Quiz',
    description: '5-round daily mix resetting at midnight CET.',
    badge: 'Daily',
    statusNote: dailyCompleted ? 'Completed' : 'Available',
    keywords: ['daily', 'quiz', 'cet', 'today', '5 rounds', 'mix'],
    icon: Flame,
    action: { type: 'start_daily_quiz' },
  };

  const mysteryPlayerItem: SiteSearchItem = {
    id: 'mode-mystery-player',
    group: 'game_modes',
    title: 'Mystery Player',
    description: 'Guess the daily footballer in up to 8 attribute clues.',
    badge: 'Daily',
    requiresAccount: isGuest,
    statusNote: isGuest ? 'Account' : undefined,
    keywords: ['mystery', 'player', 'grid', 'wordle', 'daily', 'archive', '8 guesses'],
    icon: Compass,
    action: { type: 'launch_mystery_player' },
  };

  const transferChainItem: SiteSearchItem = {
    id: 'mode-transfer-chain',
    group: 'game_modes',
    title: 'Transfer Chain',
    description: 'Trace 5 daily players from senior club crests and transfers.',
    badge: 'Daily',
    requiresAccount: isGuest,
    statusNote: isGuest ? 'Account' : undefined,
    keywords: ['transfer', 'chain', 'clubs', 'crests', 'daily', 'archive', 'career'],
    icon: FileText,
    action: { type: 'launch_transfer_chain' },
  };

  const catalogModeItems: SiteSearchItem[] = MODES_CATALOG.map((mode) => {
    const isDaily = mode.schedule === 'daily';
    return {
      id: `mode-${mode.id}`,
      group: 'game_modes',
      title: mode.title,
      description: mode.subtitle,
      badge: isDaily ? 'Daily' : 'Unlimited',
      requiresAccount: isDaily && isGuest,
      statusNote: isDaily && isGuest ? 'Account' : undefined,
      keywords: [mode.category.toLowerCase(), ...mode.keywords],
      icon: mode.icon ?? MODE_ICON_FALLBACK[mode.id],
      action: { type: 'start_mode', mode: mode.id },
    };
  });

  const higherLowerItems: SiteSearchItem[] = [
    {
      id: 'mode-hl-stats',
      group: 'game_modes',
      title: 'Higher or Lower: Stats',
      description: 'Compare career Goals (G), Assists (A), and Total G+A.',
      badge: 'Unlimited',
      keywords: ['higher', 'lower', 'stats', 'goals', 'assists', 'g+a', 'compare'],
      icon: ArrowUpDown,
      action: { type: 'launch_higher_lower', variant: 'stats' },
    },
    {
      id: 'mode-hl-off-pitch',
      group: 'game_modes',
      title: 'Higher or Lower: Off-Pitch',
      description: 'Compare live player Age and verified Instagram followers.',
      badge: 'Unlimited',
      keywords: ['higher', 'lower', 'off pitch', 'age', 'instagram', 'followers'],
      icon: ArrowUpDown,
      action: { type: 'launch_higher_lower', variant: 'off_pitch' },
    },
    {
      id: 'mode-hl-transfers',
      group: 'game_modes',
      title: 'Higher or Lower: Transfers',
      description: 'Compare €M market valuations across top footballers.',
      badge: 'Unlimited',
      keywords: ['higher', 'lower', 'transfers', 'market value', 'valuation', 'price'],
      icon: ArrowUpDown,
      action: { type: 'launch_higher_lower', variant: 'transfers' },
    },
    {
      id: 'mode-hl-mix',
      group: 'game_modes',
      title: 'Higher or Lower: Mix',
      description: 'Random mix across Stats, Off-Pitch, and Transfer valuations.',
      badge: 'Unlimited',
      keywords: ['higher', 'lower', 'mix', 'random', 'all', 'stats', 'age', 'instagram', 'transfers'],
      icon: ArrowUpDown,
      action: { type: 'launch_higher_lower', variant: 'mix' },
    },
  ];

  // Put daily modes cleanly up front, followed by unlimited modes
  const dailyCatalog = catalogModeItems.filter((item) => item.badge === 'Daily');
  const unlimitedCatalog = catalogModeItems.filter((item) => item.badge === 'Unlimited');

  return [
    dailyQuizItem,
    mysteryPlayerItem,
    transferChainItem,
    ...dailyCatalog,
    ...unlimitedCatalog,
    ...higherLowerItems,
  ];
};

const CORE_SEARCH_PROVIDERS: SiteSearchProvider[] = [
  DEFAULT_SECTIONS_PROVIDER,
  DEFAULT_GAME_MODES_PROVIDER,
];

/**
 * Builds the unified search index from real sections/modes and optional future
 * providers (e.g., structured Players or Clubs registries).
 */
export function buildSiteSearchItems(
  ctx: SiteSearchBuildContext,
  extraProviders: SiteSearchProvider[] = [],
): SiteSearchItem[] {
  const seen = new Set<string>();
  const items: SiteSearchItem[] = [];

  for (const provider of [...CORE_SEARCH_PROVIDERS, ...extraProviders]) {
    for (const item of provider(ctx)) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        items.push(item);
      }
    }
  }

  return items;
}

export interface SearchResultGroup {
  group: SearchGroupId;
  label: string;
  items: SiteSearchItem[];
}

function normalizeSearchFold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function scoreSearchItem(item: SiteSearchItem, tokens: string[], normalizedQuery: string): number {
  if (tokens.length === 0) return 1;

  const title = normalizeSearchFold(item.title);
  const description = normalizeSearchFold(item.description);
  const badge = normalizeSearchFold(item.badge);
  const statusNote = normalizeSearchFold(item.statusNote ?? '');
  const keywords = item.keywords.map((k) => normalizeSearchFold(k));
  const haystack = `${title} ${description} ${badge} ${statusNote} ${keywords.join(' ')}`;

  // Every query word must appear somewhere in the searchable text
  for (const token of tokens) {
    if (!haystack.includes(token)) {
      return 0;
    }
  }

  if (title === normalizedQuery) return 100;
  if (title.startsWith(normalizedQuery)) return 85;
  if (title.split(/[\s:&-]+/).some((word) => word.startsWith(normalizedQuery))) return 70;
  if (title.includes(normalizedQuery)) return 55;
  if (keywords.some((k) => k === normalizedQuery || k.startsWith(normalizedQuery))) return 40;
  if (badge.includes(normalizedQuery)) return 30;
  return 15;
}

export function buildPlayerSearchItems(players: PublicPlayerProfile[]): SiteSearchItem[] {
  return players
    .filter((player) => Boolean(player && player.id))
    .map((player) => {
      const displayName = (player.username ?? '').trim() || 'GoalLine Player';
      const safeXp =
        typeof player.totalXp === 'number' && Number.isFinite(player.totalXp)
          ? Math.max(0, Math.round(player.totalXp))
          : 0;
      const favClub = (player.favoriteClub ?? '').trim();
      const favPlayer = (player.favoritePlayer ?? '').trim();
      const details = [
        `${safeXp.toLocaleString('en-US')} XP`,
        favClub || null,
        favPlayer ? `Fav: ${favPlayer}` : null,
      ].filter((part): part is string => Boolean(part));

      return {
        id: `player-${player.id}`,
        group: 'players',
        title: displayName,
        description: details.join(' · ') || 'GoalLine Player',
        badge: 'Player',
        verifiedUsername: (player.username ?? '').trim() || undefined,
        keywords: [displayName, favClub, favPlayer].filter(Boolean),
        icon: User,
        action: { type: 'view_player_profile', player: { ...player, username: displayName, totalXp: safeXp, favoriteClub: favClub, favoritePlayer: favPlayer } },
      };
    });
}

export function filterAndGroupSiteSearchItems(
  items: SiteSearchItem[],
  rawQuery: string,
  extraMatchedItems: SiteSearchItem[] = [],
): SearchResultGroup[] {
  const normalizedQuery = normalizeSearchFold(rawQuery);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  const scored = items
    .map((item, originalIndex) => ({
      item,
      originalIndex,
      score: scoreSearchItem(item, tokens, normalizedQuery),
    }))
    .filter((entry) => entry.score > 0);

  const groupedMap = new Map<SearchGroupId, typeof scored>();

  for (const entry of scored) {
    const bucket = groupedMap.get(entry.item.group) ?? [];
    bucket.push(entry);
    groupedMap.set(entry.item.group, bucket);
  }

  for (let i = 0; i < extraMatchedItems.length; i++) {
    const extraItem = extraMatchedItems[i];
    const bucket = groupedMap.get(extraItem.group) ?? [];
    if (!bucket.some((existing) => existing.item.id === extraItem.id)) {
      bucket.push({ item: extraItem, originalIndex: 1000 + i, score: 50 });
      groupedMap.set(extraItem.group, bucket);
    }
  }

  const orderedGroupIds = (Object.keys(SEARCH_GROUP_META) as SearchGroupId[]).sort(
    (a, b) => SEARCH_GROUP_META[a].order - SEARCH_GROUP_META[b].order,
  );

  const groups: SearchResultGroup[] = [];

  for (const groupId of orderedGroupIds) {
    const bucket = groupedMap.get(groupId);
    if (!bucket || bucket.length === 0) continue;

    if (tokens.length > 0 && groupId !== 'players') {
      bucket.sort((a, b) => b.score - a.score || a.originalIndex - b.originalIndex);
    }

    groups.push({
      group: groupId,
      label: SEARCH_GROUP_META[groupId].label,
      items: bucket.map((entry) => entry.item),
    });
  }

  return groups;
}
