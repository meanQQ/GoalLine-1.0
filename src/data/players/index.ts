import type { SharedPlayerRaw } from '../../types/mysteryPlayer';
import { PLAYER_CAREER_PATHS } from './careerPaths';
import { FRANCE_AND_WORLD_PLAYERS } from './franceAndWorld';
import { LA_LIGA_GERMANY_ITALY_PLAYERS } from './laLigaGermanyItaly';
import { VERIFIED_INSTAGRAM_FOLLOWERS_MILLIONS } from './offPitchVerified';
import { PREMIER_LEAGUE_PLAYERS } from './premierLeague';

/**
 * Shared verified late-2026 active football player & free-agent dataset
 * powering Mystery Player, Higher or Lower, and Transfer Chain.
 *
 * Maintenance notes:
 * - Retired players are strictly excluded.
 * - Ages are calculated dynamically from `birthDate` ("YYYY-MM-DD").
 * - `careerGoals` and `careerAssists` cover official senior club + senior international football.
 * - `instagramFollowersMillions` is attached only where verified public counts exist.
 * - `careerPath` holds chronological senior club transfers (strictly 2+ distinct clubs).
 */
export const SHARED_PLAYERS_DATASET_META = {
  snapshotLabel: 'Verified Active & Free-Agent Baseline · 2026–27',
  lastVerifiedDate: '2026-12-15',
  trophiesRule:
    'Official senior club & senior international team trophies only (individual awards excluded).',
} as const;

export const SHARED_PLAYERS_POOL: SharedPlayerRaw[] = [
  ...PREMIER_LEAGUE_PLAYERS,
  ...LA_LIGA_GERMANY_ITALY_PLAYERS,
  ...FRANCE_AND_WORLD_PLAYERS,
].map((player) => {
  const igFollowers = VERIFIED_INSTAGRAM_FOLLOWERS_MILLIONS[player.id];
  const careerPath = PLAYER_CAREER_PATHS[player.id];
  if (typeof igFollowers !== 'number' && !careerPath) {
    return player;
  }
  return {
    ...player,
    ...(typeof igFollowers === 'number' ? { instagramFollowersMillions: igFollowers } : {}),
    ...(careerPath ? { careerPath } : {}),
  };
});

export function getPlayerCareerGA(
  player: Pick<SharedPlayerRaw, 'careerGoals' | 'careerAssists'>,
): number {
  return player.careerGoals + player.careerAssists;
}
