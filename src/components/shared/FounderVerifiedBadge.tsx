import React from 'react';

export type VerifiedRoleLabel = 'Official Founder' | 'Official Admin' | 'Verified player';

export function getVerifiedRoleLabel(username?: string | null): VerifiedRoleLabel | null {
  const normalized = username?.trim().replace(/\s+/g, ' ').toUpperCase();
  if (normalized === 'FOUNDER') return 'Official Founder';
  if (normalized === 'ADMIN') return 'Official Admin';
  if (normalized === 'THE KING') return 'Verified player';
  return null;
}

export function isVerifiedUser(username?: string | null): boolean {
  return getVerifiedRoleLabel(username) !== null;
}

export const isVerifiedFounder = isVerifiedUser;

interface FounderVerifiedBadgeProps {
  username?: string | null;
  size?: 'sm' | 'md';
  className?: string;
}

export const FounderVerifiedBadge: React.FC<FounderVerifiedBadgeProps> = ({
  username,
  size = 'sm',
  className = '',
}) => {
  const roleLabel = getVerifiedRoleLabel(username);
  if (!roleLabel) {
    return null;
  }

  const dimensions = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <span
      title={roleLabel}
      aria-label={roleLabel}
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`.trim()}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={`${dimensions} drop-shadow-[0_0_6px_rgba(163,230,53,0.4)]`}
      >
        <path
          d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
          fill="#A3E635"
          stroke="#10B981"
          strokeWidth="1.2"
        />
        <path
          d="m9 12 2 2 4-4"
          stroke="#0B0F17"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

export const VerifiedBadge = FounderVerifiedBadge;
