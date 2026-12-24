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

  const displayMax = maxPossibleScore > 0 ? maxPossibleScore : 1000;
  const xTicks = useMemo(() => {
    if (displayMax === 700) {
      return [0, 100, 200, 300, 400, 500, 600, 700];
    }
    if (displayMax === 1000) {
      return [0, 200, 400, 600, 800, 1000];
    }
    return [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(r * displayMax));
  }, [displayMax]);

  const geometry = useMemo(() => {
    const startX = 24;
    const endX = 676;
    const plotWidth = endX - startX;
    const topY = 38;
    const baseY = 132;
    const plotHeight = baseY - topY;
    const binWidth = plotWidth / distribution.bins.length;

    const hitColumns = distribution.bins.map((bin, idx) => ({
      bin,
      x: startX + idx * binWidth,
      w: binWidth,
    }));

    // Smooth Gaussian/KDE bell-curve contour across 0..1000 normalized score space
    const sampleCount = 80;
    const bandwidth =
      distribution.total <= 1
        ? 155
        : distribution.total <= 4
          ? 140
          : 112;

    const evalDensity = (scoreAtX: number): number => {
      let sum = 0;
      for (const s of distribution.scores) {
        const diff = (scoreAtX - s) / bandwidth;
        sum += Math.exp(-0.5 * diff * diff);
      }
      // Subtle edge taper so the curve settles smoothly toward the baseline at 0 and max
      const leftEdge = Math.min(1, Math.max(0, scoreAtX / 75));
      const rightEdge = Math.min(1, Math.max(0, (1000 - scoreAtX) / 75));
      const smoothLeft = leftEdge * leftEdge * (3 - 2 * leftEdge);
      const smoothRight = rightEdge * rightEdge * (3 - 2 * rightEdge);
      return sum * (0.2 + 0.8 * smoothLeft) * (0.2 + 0.8 * smoothRight);
    };

    const rawCurve: Array<{ x: number; density: number }> = [];
    let maxDensity = 0;

    for (let i = 0; i <= sampleCount; i += 1) {
      const t = i / sampleCount;
      const scoreAtX = t * 1000;
      const x = startX + t * plotWidth;
      const density = evalDensity(scoreAtX);
      if (density > maxDensity) maxDensity = density;
      rawCurve.push({ x, density });
    }

    const safeMaxDensity = maxDensity > 0 ? maxDensity : 1;
    const densityToY = (d: number) =>
      baseY - (d / safeMaxDensity) * (plotHeight * 0.9);

    const curvePoints = rawCurve.map((pt) => ({
      x: pt.x,
      y: densityToY(pt.density),
    }));

    const curvePath = curvePoints
      .map((pt, idx) => {
        if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        const prev = curvePoints[idx - 1];
        const midX = ((prev.x + pt.x) / 2).toFixed(1);
        return `C ${midX} ${prev.y.toFixed(1)}, ${midX} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ');

    const areaPath =
      curvePoints.length > 0
        ? `${curvePath} L ${curvePoints[curvePoints.length - 1].x.toFixed(1)} ${baseY} L ${curvePoints[0].x.toFixed(1)} ${baseY} Z`
        : '';

    const userClamped = Math.max(0, Math.min(1000, distribution.userScore));
    const userX = startX + (userClamped / 1000) * plotWidth;
    const userCurveY = densityToY(evalDensity(userClamped));

    const avgX = startX + (Math.max(0, Math.min(1000, distribution.avgScore)) / 1000) * plotWidth;
    const clampedYouLabelX = Math.max(startX + 20, Math.min(endX - 20, userX));
    const clampedAvgLabelX = Math.max(startX + 28, Math.min(endX - 28, avgX));

    return {
      startX,
      endX,
      plotWidth,
      topY,
      baseY,
      plotHeight,
      hitColumns,
      curvePath,
      areaPath,
      userX,
      userCurveY,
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

  const toDisplayPts = (normalizedVal: number) =>
    Math.round((normalizedVal / 1000) * displayMax);
  const displayUserScore = Math.max(0, Math.min(displayMax, Math.round(totalScore)));
  const displayAvgScore = toDisplayPts(distribution.avgScore);
  const displayHighScore = toDisplayPts(distribution.maxScore);
  const formatBinLabel = (bin: SeedDistributionBin) => {
    const low = toDisplayPts(bin.minScore);
    const high =
      bin.index === distribution.bins.length - 1 ? displayMax : toDisplayPts(bin.maxScore);
    return `${low.toLocaleString('en-US')}–${high.toLocaleString('en-US')}`;
  };

  return (
    <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#070B12] p-4 sm:p-5 space-y-3">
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
          <div className="text-sm sm:text-base font-bold text-[#A3E635]">
            {displayUserScore.toLocaleString('en-US')}
            <span className="text-xs font-normal text-[#64748B]">
              {' '}
              / {displayMax.toLocaleString('en-US')} pts
            </span>
          </div>
          <div className="text-[11px] text-[#94A3B8]">
            {activeBin
              ? `${formatBinLabel(activeBin)} pts · ${activeBin.count} ${activeBin.count === 1 ? 'player' : 'players'}`
              : distribution.total <= 1
                ? 'First score on this seed'
                : `${distribution.strictlyLowerCount} of ${distribution.total} lower`}
          </div>
        </div>
      </div>

      {/* Smooth Glowing Bell-Curve Area Chart with "YOU" Marker */}
      <svg
        viewBox="0 0 700 162"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`Global score distribution curve for ${seedTitle}. Your score is ${displayUserScore.toLocaleString('en-US')} out of ${displayMax.toLocaleString('en-US')} points, better than ${distribution.beatPercent}% of today's players.`}
      >
        <defs>
          <linearGradient id="seed-bell-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="55%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#A3E635" />
          </linearGradient>
          <linearGradient id="seed-bell-area-fill" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#34D399" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#A3E635" stopOpacity="0.24" />
          </linearGradient>
          <linearGradient id="seed-bell-vertical-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>
          <mask id="seed-bell-area-mask">
            <rect
              x={geometry.startX}
              y={geometry.topY - 8}
              width={geometry.plotWidth}
              height={geometry.baseY - geometry.topY + 12}
              fill="url(#seed-bell-vertical-fade)"
            />
          </mask>
          <filter id="seed-bell-glow" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="seed-you-dot-glow" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Minimal Horizontal Gridlines */}
        <line
          x1={geometry.startX}
          y1={geometry.topY}
          x2={geometry.endX}
          y2={geometry.topY}
          stroke="rgba(148,163,184,0.08)"
          strokeDasharray="3 4"
          strokeWidth="1"
        />
        <line
          x1={geometry.startX}
          y1={(geometry.topY + geometry.baseY) / 2}
          x2={geometry.endX}
          y2={(geometry.topY + geometry.baseY) / 2}
          stroke="rgba(148,163,184,0.08)"
          strokeDasharray="3 4"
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

        {/* Smooth Translucent Gradient Area Fill */}
        {geometry.areaPath && (
          <path
            d={geometry.areaPath}
            fill="url(#seed-bell-area-fill)"
            mask="url(#seed-bell-area-mask)"
            pointerEvents="none"
          />
        )}

        {/* Smooth Glowing Cyan → Lime Curve */}
        {geometry.curvePath && (
          <path
            d={geometry.curvePath}
            fill="none"
            stroke="url(#seed-bell-stroke)"
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
            filter="url(#seed-bell-glow)"
            pointerEvents="none"
          />
        )}

        {/* Subtle Average Vertical Guide when 2+ players exist */}
        {distribution.total >= 2 && (
          <g pointerEvents="none">
            <line
              x1={geometry.avgX}
              y1={geometry.topY}
              x2={geometry.avgX}
              y2={geometry.baseY}
              stroke="rgba(203,213,225,0.38)"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
            {Math.abs(geometry.avgX - geometry.userX) > 48 && (
              <text
                x={geometry.clampedAvgLabelX}
                y={geometry.topY - 10}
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

        {/* Invisible Interactive Hover Columns for Score Range Readout */}
        {geometry.hitColumns.map(({ bin, x, w }) => (
          <rect
            key={bin.index}
            x={x}
            y={geometry.topY - 6}
            width={w}
            height={geometry.plotHeight + 10}
            fill="transparent"
            tabIndex={0}
            role="button"
            aria-label={`${formatBinLabel(bin)} points: ${bin.count} ${bin.count === 1 ? 'player' : 'players'}`}
            className="cursor-pointer outline-none"
            onMouseEnter={() => setHoveredBin(bin.index)}
            onMouseLeave={() => setHoveredBin(null)}
            onFocus={() => setHoveredBin(bin.index)}
            onBlur={() => setHoveredBin(null)}
          />
        ))}

        {/* Crisp Vertical "YOU" Marker Line + Glowing Dot on Curve */}
        <g pointerEvents="none">
          <line
            x1={geometry.userX}
            y1={24}
            x2={geometry.userX}
            y2={geometry.baseY}
            stroke="#A3E635"
            strokeWidth="2"
            strokeOpacity="0.92"
          />
          <circle
            cx={geometry.userX}
            cy={geometry.userCurveY}
            r="5.5"
            fill="#A3E635"
            stroke="#070B12"
            strokeWidth="2"
            filter="url(#seed-you-dot-glow)"
          />
          <rect
            x={geometry.clampedYouLabelX - 20}
            y={5}
            width="40"
            height="17"
            rx="4"
            fill="#A3E635"
          />
          <text
            x={geometry.clampedYouLabelX}
            y={16.5}
            textAnchor="middle"
            fill="#070B12"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            YOU
          </text>
        </g>

        {/* Horizontal Axis Ticks (0..700 step 100 for Rare Call, 0..1000 step 200 for Daily Quiz) */}
        {xTicks.map((tick, idx) => {
          const ratio = displayMax > 0 ? tick / displayMax : 0;
          const tx = geometry.startX + ratio * geometry.plotWidth;
          return (
            <g key={tick}>
              <line
                x1={tx}
                y1={geometry.baseY}
                x2={tx}
                y2={geometry.baseY + 4}
                stroke="rgba(148,163,184,0.35)"
                strokeWidth="1"
              />
              <text
                x={tx}
                y="151"
                textAnchor={idx === 0 ? 'start' : idx === xTicks.length - 1 ? 'end' : 'middle'}
                fill="#94A3B8"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick.toLocaleString('en-US')}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Krillion-Style Percentile Headline Underneath */}
      <div className="pt-0.5 text-center font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#A3E635]">
        Better than {distribution.beatPercent}% of today&apos;s players
      </div>

      {/* Footer Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(148,163,184,0.12)] pt-2.5 text-[11px] font-mono tabular-nums text-[#94A3B8]">
        <span>
          Avg <strong className="text-[#E2E8F0]">{displayAvgScore.toLocaleString('en-US')}</strong> pts · High{' '}
          <strong className="text-[#A3E635]">{displayHighScore.toLocaleString('en-US')}</strong> pts
        </span>
        <span
          className={distribution.synced ? 'text-[#64748B]' : 'text-amber-300/90'}
          title={distribution.errorDetail}
        >
          {distribution.synced
            ? 'Global · Same seed'
            : distribution.errorDetail
              ? `Sync error · ${distribution.errorDetail}`
              : 'Offline · Saved locally'}
        </span>
      </div>

      {footerSlot}
    </div>
  );
};
