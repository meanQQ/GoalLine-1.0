import React, { useEffect, useMemo, useState } from 'react';
import type { GameMode, RoundRecord } from '../types/game';
import {
  type SeedDistributionBin,
  type SeedDistributionResult,
  buildSeedRunIdentity,
  computeSeedDistributionStats,
  fetchSeedDistribution,
  normalizeSeedScore,
  resolveSeedActorKey,
  resolveSeedActorKeySync,
  upsertSeedRun,
} from '../utils/seedRuns';

interface SeedDistributionChartProps {
  mode: GameMode;
  records: RoundRecord[];
  dateKey: string;
  isDailyMatch: boolean;
  totalScore: number;
  maxPossibleScore: number;
  shouldUpsert?: boolean;
  footerSlot?: React.ReactNode;
}

export const SeedDistributionChart: React.FC<SeedDistributionChartProps> = ({
  mode,
  records,
  dateKey,
  isDailyMatch,
  totalScore,
  maxPossibleScore,
  shouldUpsert = false,
  footerSlot,
}) => {
  const identity = useMemo(
    () => buildSeedRunIdentity({ mode, isDailyMatch, dateKey, records }),
    [mode, isDailyMatch, dateKey, records],
  );

  const normalizedUserScore = useMemo(
    () => normalizeSeedScore(totalScore, maxPossibleScore),
    [totalScore, maxPossibleScore],
  );

  const correctCount = useMemo(
    () => records.filter((r) => r.grade?.isCorrect).length,
    [records],
  );

  const [distribution, setDistribution] = useState<SeedDistributionResult>(() =>
    computeSeedDistributionStats({
      mode: identity.mode,
      seedKey: identity.seedKey,
      actorKey: resolveSeedActorKeySync(),
      userScore: normalizedUserScore,
      scores: [normalizedUserScore],
      source: 'local',
      synced: false,
    }),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredBin, setHoveredBin] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setIsLoading(true);
      const actorKey = await resolveSeedActorKey();

      if (shouldUpsert) {
        await upsertSeedRun({
          mode: identity.mode,
          seedKey: identity.seedKey,
          score: totalScore,
          maxScore: maxPossibleScore,
          correctCount,
          totalRounds: records.length,
          actorKey,
        });
      }

      const next = await fetchSeedDistribution({
        mode: identity.mode,
        seedKey: identity.seedKey,
        score: totalScore,
        maxScore: maxPossibleScore,
        actorKey,
      });

      if (!active) return;
      setDistribution(next);
      setIsLoading(false);
    };

    void load();

    const handleRefresh = () => {
      void fetchSeedDistribution({
        mode: identity.mode,
        seedKey: identity.seedKey,
        score: totalScore,
        maxScore: maxPossibleScore,
      }).then((next) => {
        if (!active) return;
        setDistribution(next);
      });
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleRefresh);
      window.addEventListener('focus', handleRefresh);
      return () => {
        active = false;
        window.removeEventListener('online', handleRefresh);
        window.removeEventListener('focus', handleRefresh);
      };
    }

    return () => {
      active = false;
    };
  }, [
    identity.mode,
    identity.seedKey,
    totalScore,
    maxPossibleScore,
    correctCount,
    records.length,
    shouldUpsert,
  ]);

  const geometry = useMemo(() => {
    const startX = 44;
    const endX = 668;
    const plotWidth = endX - startX;
    const topY = 30;
    const baseY = 128;
    const plotHeight = baseY - topY;
    const binWidth = plotWidth / distribution.bins.length;
    const barGap = 6;
    const maxCount = Math.max(1, ...distribution.bins.map((b) => b.count));

    const bars = distribution.bins.map((bin, idx) => {
      const x = startX + idx * binWidth + barGap / 2;
      const w = Math.max(8, binWidth - barGap);
      const rawH = bin.count > 0 ? (bin.count / maxCount) * plotHeight : 0;
      const h = bin.count > 0 ? Math.max(6, rawH) : 0;
      const y = baseY - h;
      const cx = x + w / 2;
      return { bin, x, w, y, h, cx };
    });

    const curvePath =
      distribution.total >= 2
        ? bars
            .map((bar, idx) => {
              const cy = bar.bin.count > 0 ? bar.y : baseY;
              return `${idx === 0 ? 'M' : 'L'} ${bar.cx.toFixed(1)} ${cy.toFixed(1)}`;
            })
            .join(' ')
        : '';

    const userX = startX + (distribution.userScore / 1000) * plotWidth;
    const avgX = startX + (distribution.avgScore / 1000) * plotWidth;
    const clampedYouLabelX = Math.max(startX + 18, Math.min(endX - 18, userX));
    const clampedAvgLabelX = Math.max(startX + 26, Math.min(endX - 26, avgX));

    return {
      startX,
      endX,
      plotWidth,
      topY,
      baseY,
      plotHeight,
      maxCount,
      bars,
      curvePath,
      userX,
      avgX,
      clampedYouLabelX,
      clampedAvgLabelX,
    };
  }, [distribution]);

  const activeBin: SeedDistributionBin | null = useMemo(() => {
    if (hoveredBin === null) return null;
    return distribution.bins.find((b) => b.index === hoveredBin) ?? null;
  }, [distribution.bins, hoveredBin]);

  const seedTitle = isDailyMatch
    ? `Daily Quiz · ${identity.seedKey}`
    : `Rare Call · ${identity.seedKey}`;

  const displayMax = maxPossibleScore > 0 ? maxPossibleScore : 1000;
  const toDisplayPts = (normalizedVal: number) =>
    Math.round((normalizedVal / 1000) * displayMax);
  const displayUserScore = Math.max(0, Math.min(displayMax, Math.round(totalScore)));
  const displayAvgScore = toDisplayPts(distribution.avgScore);
  const displayHighScore = toDisplayPts(distribution.maxScore);
  const formatBinLabel = (bin: SeedDistributionBin) => {
    const low = toDisplayPts(bin.minScore);
    const high = bin.index === distribution.bins.length - 1 ? displayMax : toDisplayPts(bin.maxScore);
    return `${low.toLocaleString('en-US')}–${high.toLocaleString('en-US')}`;
  };

  return (
    <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-3.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Global Score Distribution
          </div>
          <div className="font-mono text-[11px] text-[#64748B] tabular-nums">
            {seedTitle} · {distribution.total}{' '}
            {distribution.total === 1 ? 'player' : 'players'}
            {isLoading ? ' · Updating…' : ''}
          </div>
        </div>

        <div className="text-right font-mono tabular-nums">
          <div className="text-lg sm:text-xl font-bold text-[#A3E635] leading-tight">
            Beats {distribution.beatPercent}%
          </div>
          <div className="text-[11px] text-[#94A3B8]">
            {distribution.total <= 1
              ? 'First score on this seed'
              : `${distribution.strictlyLowerCount} of ${distribution.total} lower`}
          </div>
        </div>
      </div>

      {/* Interactive Bucket Readout (only on hover/focus to stay calm) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#131A26]/70 px-3 py-2 text-xs font-mono tabular-nums">
        {activeBin ? (
          <>
            <span className="text-[#F8FAFC] font-medium">
              {formatBinLabel(activeBin)} pts
              {activeBin.isUserBin && (
                <span className="ml-2 text-[#A3E635] font-semibold">Your bucket</span>
              )}
            </span>
            <span className="text-[#CBD5E1]">
              {activeBin.count} {activeBin.count === 1 ? 'player' : 'players'}
            </span>
          </>
        ) : (
          <>
            <span className="text-[#CBD5E1]">
              Your score:{' '}
              <strong className="text-[#A3E635]">{displayUserScore.toLocaleString('en-US')}</strong>
              <span className="text-[#64748B]"> / {displayMax.toLocaleString('en-US')} pts</span>
            </span>
            <span className="text-[#94A3B8]">
              {distribution.total <= 1
                ? '1st recorded score'
                : `${distribution.total} runs compared`}
            </span>
          </>
        )}
      </div>

      {/* Single Global Distribution Histogram with "YOU" Marker */}
      <svg
        viewBox="0 0 700 162"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`Global score distribution for ${seedTitle}. Your score is ${displayUserScore.toLocaleString('en-US')} out of ${displayMax.toLocaleString('en-US')} points, beating ${distribution.beatPercent}% of ${distribution.total} players.`}
      >
        {/* Subtle horizontal baseline and mid gridline */}
        <line
          x1={geometry.startX}
          y1={geometry.topY}
          x2={geometry.endX}
          y2={geometry.topY}
          stroke="rgba(148,163,184,0.08)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1={geometry.startX}
          y1={(geometry.topY + geometry.baseY) / 2}
          x2={geometry.endX}
          y2={(geometry.topY + geometry.baseY) / 2}
          stroke="rgba(148,163,184,0.09)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1={geometry.startX}
          y1={geometry.baseY}
          x2={geometry.endX}
          y2={geometry.baseY}
          stroke="rgba(148,163,184,0.28)"
          strokeWidth="1"
        />

        {/* Y-axis count ticks */}
        <text
          x={geometry.startX - 8}
          y={geometry.topY + 3.5}
          textAnchor="end"
          fill="#64748B"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          {geometry.maxCount}
        </text>
        <text
          x={geometry.startX - 8}
          y={geometry.baseY + 3.5}
          textAnchor="end"
          fill="#64748B"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          0
        </text>

        {/* Distribution Bars */}
        {geometry.bars.map(({ bin, x, w, y, h }) => {
          const isHovered = hoveredBin === bin.index;
          const fill = bin.isUserBin
            ? isHovered
              ? '#BEF264'
              : '#A3E635'
            : isHovered
              ? '#475569'
              : '#263447';
          const fillOpacity = bin.isUserBin ? 0.9 : 0.85;

          return (
            <g
              key={bin.index}
              tabIndex={0}
              role="button"
              aria-label={`${formatBinLabel(bin)} points: ${bin.count} ${bin.count === 1 ? 'player' : 'players'}`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setHoveredBin(bin.index)}
              onMouseLeave={() => setHoveredBin(null)}
              onFocus={() => setHoveredBin(bin.index)}
              onBlur={() => setHoveredBin(null)}
            >
              {/* Invisible generous hit column */}
              <rect
                x={x - 3}
                y={geometry.topY}
                width={w + 6}
                height={geometry.plotHeight}
                fill="transparent"
              />
              {h > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="4"
                  fill={fill}
                  fillOpacity={fillOpacity}
                />
              )}
            </g>
          );
        })}

        {/* Actual density contour when 2+ scores exist */}
        {geometry.curvePath && (
          <path
            d={geometry.curvePath}
            fill="none"
            stroke="#94A3B8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            pointerEvents="none"
          />
        )}

        {/* Real average vertical marker when 2+ players exist */}
        {distribution.total >= 2 && (
          <g pointerEvents="none">
            <line
              x1={geometry.avgX}
              y1={geometry.topY}
              x2={geometry.avgX}
              y2={geometry.baseY}
              stroke="rgba(203,213,225,0.45)"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
            {Math.abs(geometry.avgX - geometry.userX) > 42 && (
              <text
                x={geometry.clampedAvgLabelX}
                y={geometry.topY - 8}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="9"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                AVG {displayAvgScore.toLocaleString('en-US')}
              </text>
            )}
          </g>
        )}

        {/* "YOU" Vertical Score Marker */}
        <g pointerEvents="none">
          <line
            x1={geometry.userX}
            y1={geometry.topY - 4}
            x2={geometry.userX}
            y2={geometry.baseY}
            stroke="#A3E635"
            strokeWidth="2"
          />
          <circle
            cx={geometry.userX}
            cy={geometry.topY - 4}
            r="3.5"
            fill="#A3E635"
            stroke="#0B0F17"
            strokeWidth="1.5"
          />
          <rect
            x={geometry.clampedYouLabelX - 18}
            y={4}
            width="36"
            height="16"
            rx="4"
            fill="#A3E635"
          />
          <text
            x={geometry.clampedYouLabelX}
            y={15}
            textAnchor="middle"
            fill="#0B0F17"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            YOU
          </text>
        </g>

        {/* X-axis score ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const tick = Math.round(ratio * displayMax);
          const tx = geometry.startX + ratio * geometry.plotWidth;
          return (
            <text
              key={ratio}
              x={tx}
              y="148"
              textAnchor={ratio === 0 ? 'start' : ratio === 1 ? 'end' : 'middle'}
              fill="#64748B"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {tick.toLocaleString('en-US')}
            </text>
          );
        })}
      </svg>

      {/* Footer Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(148,163,184,0.1)] pt-2.5 text-[11px] font-mono tabular-nums text-[#94A3B8]">
        <span>
          Avg <strong className="text-[#E2E8F0]">{displayAvgScore.toLocaleString('en-US')}</strong> pts · High{' '}
          <strong className="text-[#A3E635]">{displayHighScore.toLocaleString('en-US')}</strong> pts
        </span>
        <span className="text-[#64748B]">
          {distribution.synced ? 'Global · Same seed' : 'Local fallback · Saved offline'}
        </span>
      </div>

      {footerSlot}
    </div>
  );
};
