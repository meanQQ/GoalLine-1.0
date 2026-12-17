import React from 'react';

interface GoalLineLogoMarkProps {
  size?: number;
  className?: string;
}

export const GoalLineLogoMark: React.FC<GoalLineLogoMarkProps> = ({
  size = 36,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Circular dark pitch-navy frame */}
      <circle
        cx="20"
        cy="20"
        r="18.5"
        fill="#131A26"
        stroke="rgba(148, 163, 184, 0.24)"
        strokeWidth="1.25"
      />

      {/* Rounded geometric "G" outer arc + lower lip */}
      <path
        d="M 28.2 12.6 A 11 11 0 1 0 30.8 22.2"
        stroke="#F8FAFC"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Crossing turf-lime goal line and ball node */}
      <g className="transition-all duration-200 group-hover:drop-shadow-[0_0_8px_rgba(163,230,53,0.75)]">
        <line
          x1="18.5"
          y1="20"
          x2="34.5"
          y2="20"
          stroke="#A3E635"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="24" cy="20" r="3.4" fill="#A3E635" />
        <circle cx="24" cy="20" r="1.2" fill="#0B0F17" />
      </g>
    </svg>
  );
};

interface GoalLineBrandProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const GoalLineBrand: React.FC<GoalLineBrandProps> = ({
  size = 'md',
  className = '',
}) => {
  const iconSize = size === 'sm' ? 30 : size === 'lg' ? 42 : 36;
  const textClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <GoalLineLogoMark size={iconSize} />
      <span className={`font-display ${textClass} font-bold tracking-tight text-[#F8FAFC]`}>
        Goal<span className="text-[#A3E635]">Line</span>
      </span>
    </span>
  );
};
