import React from 'react';

interface DataDisclaimerNoteProps {
  className?: string;
}

export const DataDisclaimerNote: React.FC<DataDisclaimerNoteProps> = ({ className = '' }) => {
  return (
    <p
      className={`text-[11px] sm:text-xs leading-relaxed text-[#94A3B8]/85 ${className}`.trim()}
    >
      Note: Some player stats, market values, or club details may be outdated or approximate.
    </p>
  );
};
