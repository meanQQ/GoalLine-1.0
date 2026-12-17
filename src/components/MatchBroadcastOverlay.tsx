import React from 'react';

interface KickOffBannerProps {
  modeLabel: string;
  isDailyMatch: boolean;
}

export const KickOffBanner: React.FC<KickOffBannerProps> = ({ modeLabel, isDailyMatch }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center px-4 select-none"
    >
      <div className="animate-kickoff-overlay relative w-full max-w-md overflow-hidden rounded-2xl border border-[#A3E635]/45 bg-[#0B0F17]/94 shadow-[0_28px_80px_-15px_rgba(0,0,0,0.95)] backdrop-blur-md">
        <div className="flex items-stretch">
          <div className="w-2 shrink-0 bg-[#A3E635]" />
          <div className="flex-1 px-6 py-5 space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#A3E635]">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#A3E635]" />
                {isDailyMatch ? 'DAILY QUIZ' : modeLabel.toUpperCase()}
              </span>
              <span className="text-[#94A3B8]">ROUND 01</span>
            </div>

            <div className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F8FAFC] leading-none">
              KICK OFF
            </div>
          </div>
        </div>

        <div className="h-1 w-full bg-[#192232]">
          <div className="animate-kickoff-sweep h-full w-full bg-[#A3E635]" />
        </div>
      </div>
    </div>
  );
};

interface FullTimeTransitionCardProps {
  modeLabel: string;
  isDailyMatch: boolean;
  totalScore: number;
  maxPossibleScore: number;
}

export const FullTimeTransitionCard: React.FC<FullTimeTransitionCardProps> = ({
  modeLabel,
  isDailyMatch,
  totalScore,
  maxPossibleScore,
}) => {
  return (
    <main
      role="status"
      aria-live="polite"
      className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden px-5 py-12 select-none"
    >
      {/* Subtle Stadium Center-Circle & Turf-Lime Glow Pulse */}
      <div
        aria-hidden="true"
        className="animate-fulltime-pulse pointer-events-none absolute h-[380px] w-[380px] rounded-full border border-[#A3E635]/20"
        style={{
          background:
            'radial-gradient(circle, rgba(163,230,53,0.12) 0%, rgba(11,15,23,0) 68%)',
        }}
      />

      <div className="animate-fulltime-card relative w-full max-w-lg overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.28)] bg-[#0B0F17] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)]">
        {/* Crisp Turf-Lime Top Accent Bar */}
        <div className="h-1.5 w-full bg-[#A3E635]" />

        <div className="px-7 py-8 sm:px-9 sm:py-10 text-center space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#A3E635]">
            <span className="h-2 w-2 rounded-full bg-[#A3E635] animate-pulse" />
            <span>{isDailyMatch ? 'DAILY QUIZ COMPLETE' : `${modeLabel.toUpperCase()} · COMPLETE`}</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-[#F8FAFC] leading-none">
            FULL TIME
          </h1>

          <div className="pt-1 font-mono text-base sm:text-lg font-bold text-[#CBD5E1] tabular-nums">
            FINAL SCORE ·{' '}
            <span className="text-[#A3E635]">{totalScore}</span>{' '}
            <span className="text-[#64748B]">/ {maxPossibleScore} PTS</span>
          </div>
        </div>

        {/* 1.2s Transition Sweep Bar */}
        <div className="h-1 w-full bg-[#192232]">
          <div className="animate-fulltime-sweep h-full w-full bg-[#A3E635]" />
        </div>
      </div>
    </main>
  );
};
