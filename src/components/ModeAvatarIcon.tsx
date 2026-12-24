import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Clock,
  Compass,
  Scale,
  Shield,
  Shuffle,
  Timer,
  TrendingUp,
  UserRoundSearch,
  Users,
} from 'lucide-react';
import type { PackModeKey } from '../data/modesPacks';

interface ModeAvatarIconProps {
  modeKey: PackModeKey;
  isLocked?: boolean;
  isActive?: boolean;
}

const MODE_ICON_CONFIG: Record<
  PackModeKey,
  {
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    surfaceClass: string;
    iconClass: string;
  }
> = {
  rare_call: {
    Icon: Timer,
    surfaceClass: 'bg-[#17211F]',
    iconClass: 'text-[#C6D8A4]',
  },
  chronology: {
    Icon: Clock,
    surfaceClass: 'bg-[#1E1E1A]',
    iconClass: 'text-[#D6C7A1]',
  },
  true_false: {
    Icon: Scale,
    surfaceClass: 'bg-[#191E24]',
    iconClass: 'text-[#CBD5E1]',
  },
  club_trail: {
    Icon: Shield,
    surfaceClass: 'bg-[#14201C]',
    iconClass: 'text-[#9ECBA8]',
  },
  mystery_player: {
    Icon: UserRoundSearch,
    surfaceClass: 'bg-[#171E24]',
    iconClass: 'text-[#B8C7D6]',
  },
  career_trail: {
    Icon: Compass,
    surfaceClass: 'bg-[#16211F]',
    iconClass: 'text-[#A7C9B9]',
  },
  transfer_chain: {
    Icon: ArrowLeftRight,
    surfaceClass: 'bg-[#152026]',
    iconClass: 'text-[#A3BFCF]',
  },
  higher_lower_stats: {
    Icon: BarChart3,
    surfaceClass: 'bg-[#14211B]',
    iconClass: 'text-[#A9CF9E]',
  },
  higher_lower_off_pitch: {
    Icon: Users,
    surfaceClass: 'bg-[#171D27]',
    iconClass: 'text-[#B2C2DA]',
  },
  higher_lower_transfers: {
    Icon: TrendingUp,
    surfaceClass: 'bg-[#201E19]',
    iconClass: 'text-[#D8C18B]',
  },
  higher_lower_mix: {
    Icon: Shuffle,
    surfaceClass: 'bg-[#181F26]',
    iconClass: 'text-[#A3E635]',
  },
};

/**
 * Clean 1:1 editorial square icon avatar for each GoalLine mode entry.
 */
export const ModeAvatarIcon: React.FC<ModeAvatarIconProps> = ({
  modeKey,
  isLocked = false,
  isActive = false,
}) => {
  const { Icon, surfaceClass, iconClass } = MODE_ICON_CONFIG[modeKey];

  const frameClass = isLocked
    ? 'border-[rgba(251,191,36,0.28)] bg-[#17181E] text-amber-200/70'
    : isActive
      ? `border-[rgba(163,230,53,0.5)] ${surfaceClass} text-[#D9F99D]`
      : `border-[rgba(148,163,184,0.18)] ${surfaceClass} ${iconClass} group-hover:border-[rgba(148,163,184,0.34)]`;

  return (
    <div
      aria-hidden="true"
      className={`aspect-square h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-xl border flex items-center justify-center transition-colors duration-150 ${frameClass}`}
    >
      <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.75} />
    </div>
  );
};
