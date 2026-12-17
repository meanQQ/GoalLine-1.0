import React from 'react';

interface StadiumBackdropFrameProps {
  isPlaying: boolean;
  dailyAvailable: boolean;
  cetDateKey: string;
  hideSideRails?: boolean;
}

const DISTANCE_TICKS = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0];

export const StadiumBackdropFrame: React.FC<StadiumBackdropFrameProps> = ({
  isPlaying,
  dailyAvailable,
  cetDateKey,
  hideSideRails = false,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Ambient Floodlight & Stadium Turf Glows */}
      <div
        className="absolute -top-36 left-1/4 h-[420px] w-[520px] rounded-full blur-[120px] animate-floodlight"
        style={{
          background:
            'radial-gradient(circle, rgba(163,230,53,0.08) 0%, rgba(16,185,129,0.05) 45%, transparent 72%)',
        }}
      />
      <div
        className="absolute -top-28 right-1/5 h-[440px] w-[520px] rounded-full blur-[130px] animate-ambient-drift"
        style={{
          background:
            'radial-gradient(circle, rgba(20,184,166,0.08) 0%, rgba(56,189,248,0.04) 48%, transparent 74%)',
        }}
      />
      <div
        className="absolute bottom-[-180px] left-1/2 -translate-x-1/2 h-[380px] w-[960px] rounded-full blur-[140px]"
        style={{
          background:
            'radial-gradient(ellipse, rgba(16,185,129,0.07) 0%, rgba(163,230,53,0.03) 50%, transparent 75%)',
        }}
      />

      {/* Left Stadium Broadcast Gutter: Rare Shot Distance Scale (0m–100m) + Angled Floodlight */}
      {!hideSideRails && (
      <aside className="hidden xl:flex fixed left-3 2xl:left-7 top-24 bottom-12 w-16 2xl:w-20 flex-col justify-between items-start">
        {/* Soft angled floodlight beam */}
        <div
          className="absolute -top-12 -left-10 h-80 w-44 -rotate-12 blur-2xl animate-floodlight"
          style={{
            background:
              'linear-gradient(180deg, rgba(163,230,53,0.12) 0%, rgba(16,185,129,0.045) 55%, transparent 100%)',
          }}
        />

        <div className="relative flex flex-col gap-1.5">
          <span className="font-mono text-[10px] font-semibold tracking-[0.15em] text-[#A3E635]/85 uppercase">
            Shot Scale
          </span>
          <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
            0m — 100m
          </span>
        </div>

        {/* Vertical Yardage & Telemetry Ticks */}
        <div className="relative my-auto flex flex-col justify-between h-[64%] w-full py-2">
          {/* Vertical Spine Line */}
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-[#A3E635]/60 via-emerald-400/25 to-slate-700/35" />

          {DISTANCE_TICKS.map((meters) => {
            const isWorldieZone = meters >= 80;
            const isMajor = meters % 20 === 0;
            return (
              <div key={meters} className="relative flex items-center gap-2">
                <span
                  className={`h-px shrink-0 ${
                    isWorldieZone
                      ? 'w-4 bg-[#A3E635]/85'
                      : isMajor
                      ? 'w-3.5 bg-slate-400/45'
                      : 'w-2 bg-slate-600/45'
                  }`}
                />
                {(isMajor || meters === 90) && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isWorldieZone
                        ? 'text-[#A3E635]/90 font-semibold'
                        : 'text-slate-500/80'
                    }`}
                  >
                    {meters}m
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="relative font-mono text-[10px] tracking-[0.14em] text-slate-500/80 uppercase">
          Touchline
        </div>
      </aside>
      )}

      {/* Right Stadium Broadcast Gutter: Tactical Pitch Geometry + Vertical Matchday Indicator */}
      {!hideSideRails && (
      <aside className="hidden xl:flex fixed right-3 2xl:right-7 top-24 bottom-12 w-16 2xl:w-20 flex-col justify-between items-end">
        {/* Balanced ambient floodlight */}
        <div
          className="absolute -top-12 -right-10 h-80 w-44 rotate-12 blur-2xl animate-ambient-drift"
          style={{
            background:
              'linear-gradient(180deg, rgba(20,184,166,0.12) 0%, rgba(163,230,53,0.04) 55%, transparent 100%)',
          }}
        />

        {/* Compact Vertical Matchday Status */}
        <div className="relative flex flex-col items-end gap-1.5">
          <div className="inline-flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isPlaying
                  ? 'bg-amber-400'
                  : dailyAvailable
                  ? 'bg-[#A3E635]'
                  : 'bg-emerald-400'
              }`}
            />
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-300/80 uppercase">
              {isPlaying ? 'In Play' : dailyAvailable ? 'Daily Open' : 'Daily Set'}
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
            {cetDateKey}
          </span>
        </div>

        {/* Tactical Pitch-Line Geometry SVG */}
        <div className="relative my-auto flex items-center justify-end w-full">
          <svg
            width="64"
            height="340"
            viewBox="0 0 64 340"
            fill="none"
            className="text-slate-400/20"
          >
            {/* Outer touchline */}
            <line x1="52" y1="10" x2="52" y2="330" stroke="currentColor" strokeWidth="1" />
            {/* Corner arcs */}
            <path d="M 52 22 A 12 12 0 0 1 40 10" stroke="rgba(163,230,53,0.35)" strokeWidth="1" />
            <path d="M 40 330 A 12 12 0 0 1 52 318" stroke="rgba(163,230,53,0.35)" strokeWidth="1" />
            {/* Penalty box & arc profile */}
            <rect
              x="22"
              y="100"
              width="30"
              height="140"
              stroke="currentColor"
              strokeWidth="1"
            />
            <rect
              x="38"
              y="140"
              width="14"
              height="60"
              stroke="rgba(16,185,129,0.28)"
              strokeWidth="1"
            />
            <path
              d="M 22 142 A 28 28 0 0 0 22 198"
              stroke="rgba(163,230,53,0.3)"
              strokeWidth="1"
            />
            <circle cx="32" cy="170" r="2" fill="rgba(163,230,53,0.5)" />
            {/* Halfway / tactical ticks */}
            <line x1="46" y1="60" x2="58" y2="60" stroke="currentColor" strokeWidth="1" />
            <line x1="46" y1="280" x2="58" y2="280" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>

        <div className="relative font-mono text-[10px] tracking-[0.14em] text-slate-500/80 uppercase text-right">
          CET 00:00
        </div>
      </aside>
      )}
    </div>
  );
};
