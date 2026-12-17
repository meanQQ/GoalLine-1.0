import type { RarityTier } from '../types/game';

export type PlayableRarityTier = Exclude<RarityTier, 'Timeout'>;

export const RARITY_TIER_ORDER: PlayableRarityTier[] = [
  'GOAT',
  'Worldie',
  'Rare',
  'Squad Pick',
  'Tap-In',
];

export interface RarityTierStyle {
  badgeClass: string;
  textClass: string;
  rangeLabel: string;
}

export const RARITY_TIER_STYLES: Record<PlayableRarityTier, RarityTierStyle> = {
  GOAT: {
    badgeClass:
      'border-[#A3E635]/70 bg-[#A3E635]/20 text-[#A3E635] shadow-[0_0_12px_-4px_rgba(163,230,53,0.65)]',
    textClass: 'text-[#A3E635]',
    rangeLabel: '99m–100m',
  },
  Worldie: {
    badgeClass: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300',
    textClass: 'text-emerald-300',
    rangeLabel: '80m–98m',
  },
  Rare: {
    badgeClass: 'border-sky-400/45 bg-sky-400/12 text-sky-300',
    textClass: 'text-sky-300',
    rangeLabel: '55m–79m',
  },
  'Squad Pick': {
    badgeClass: 'border-amber-400/40 bg-amber-400/12 text-amber-300',
    textClass: 'text-amber-300',
    rangeLabel: '30m–54m',
  },
  'Tap-In': {
    badgeClass: 'border-[rgba(148,163,184,0.28)] bg-[#192232] text-[#94A3B8]',
    textClass: 'text-[#94A3B8]',
    rangeLabel: '10m–29m',
  },
};
