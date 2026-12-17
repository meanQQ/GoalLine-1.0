import React, { useState } from 'react';
import { getClubLogoMeta } from '../../data/clubLogos';

interface ClubCrestProps {
  logoKey: string;
  clubName: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8',
  md: 'h-12 w-12',
  lg: 'h-14 w-14',
};

const TEXT_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-[10px]',
  md: 'text-xs',
  lg: 'text-sm',
};

export const ClubCrest: React.FC<ClubCrestProps> = ({
  logoKey,
  clubName,
  size = 'md',
}) => {
  const meta = getClubLogoMeta(logoKey, clubName);
  const [imgFailed, setImgFailed] = useState(false);

  const showImg = Boolean(meta.logoUrl) && !imgFailed;

  if (showImg && meta.logoUrl) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} relative inline-flex shrink-0 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#F8FAFC]/[0.06] p-1.5`}
      >
        <img
          src={meta.logoUrl}
          alt={`${clubName} crest`}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
        />
      </div>
    );
  }

  // Stylized football shield badge fallback when an external PNG fails or is unavailable
  return (
    <div
      aria-label={`${clubName} crest`}
      className={`${SIZE_CLASSES[size]} relative inline-flex shrink-0 items-center justify-center`}
    >
      <svg
        viewBox="0 0 48 54"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
      >
        <path
          d="M6 6C6 4.34315 7.34315 3 9 3H39C40.6569 3 42 4.34315 42 6V26.5C42 38.2 31.8 46.8 24 51C16.2 46.8 6 38.2 6 26.5V6Z"
          fill={meta.primaryColor}
          stroke={meta.accentColor}
          strokeWidth="2.5"
        />
        <path
          d="M9 11H39"
          stroke={meta.accentColor}
          strokeOpacity="0.45"
          strokeWidth="1.8"
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center pt-1 font-mono font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${TEXT_CLASSES[size]}`}
      >
        {meta.shortCode}
      </span>
    </div>
  );
};
