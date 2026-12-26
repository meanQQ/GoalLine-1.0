import React, { useEffect, useMemo, useState } from 'react';
import type { GameMode, RoundRecord } from '../types/game';
import {
  type SeedDistributionBin,
  type SeedDistributionResult,
  buildSeedRunIdentity,
  computeSeedDistributionStats,
  fetchSeedDistribution,
  isSeedRunModeAllowed,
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
  const isChartModeAllowed = isSeedRunModeAllowed(identity.mode);

  const displayMax = identity.mode === 'rare_call' ? 700 : (maxPossibleScore > 0 ? maxPossibleScore : 1000);

  const normalizedUserScore = useMemo(
    () => normalizeSeedScore(totalScore, displayMax, identity.mode),
    [totalScore, displayMax, identity.mode],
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
      maxPossibleScore: displayMax,
      scores: [normalizedUserScore],
      source: 'local',
      synced: false,
    }),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredBin, setHoveredBin] = useState<number | null>(null);

  useEffect(() => {
    if (!isChartModeAllowed) {
      setIsLoading(false);
      return;
    }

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
      void resolveSeedActorKey().then((actorKey) =>
        fetchSeedDistribution({
          mode: identity.mode,
          seedKey: identity.seedKey,
          score: totalScore,
          maxScore: maxPossibleScore,
          actorKey,
        }),
      ).then((next) => {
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
    isChartModeAllowed,
  ]);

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

    // High-resolution Gaussian KDE grid (201 samples) with smooth adaptive bandwidth
    // so multi-player scores form a silky bell curve with zero jagged ripples or stair-stepping.
    const scoreSamples = distribution.scores.length > 0 ? distribution.scores : [distribution.userScore];
    const meanScore =
      scoreSamples.reduce((acc, s) => acc + s, 0) / scoreSamples.length;
    const variance =
      scoreSamples.length > 1
        ? scoreSamples.reduce((acc, s) => acc + (s - meanScore) ** 2, 0) / scoreSamples.length
        : 0;
    const stdDev = Math.sqrt(variance);
    const scaleMax = displayMax > 0 ? displayMax : 1000;
    const silvermanBandwidth =
      scoreSamples.length > 1 && stdDev > 0
        ? 1.06 * stdDev * Math.pow(scoreSamples.length, -0.2)
        : scaleMax * 0.175;
    const bandwidth = Math.max(scaleMax * 0.15, Math.min(scaleMax * 0.23, silvermanBandwidth));

    const evalGaussianKde = (scoreAtX: number): number => {
      let sum = 0;
      for (const s of scoreSamples) {
        const z = (scoreAtX - s) / bandwidth;
        sum += Math.exp(-0.5 * z * z);
      }
      // For very sparse samples (1-3 players), softly widen into a balanced bell shape
      if (scoreSamples.length <= 3) {
        const zMean = (scoreAtX - meanScore) / (scaleMax * 0.185);
        const prior = Math.exp(-0.5 * zMean * zMean) * 0.45;
        return sum / scoreSamples.length + prior;
      }
      return sum / scoreSamples.length;
    };

    const sampleCount = 200;
    const rawValues: Array<{ score: number; x: number; density: number }> = [];
    let maxDensity = 0;

    const taperSpan = scaleMax * 0.06;
    for (let i = 0; i <= sampleCount; i += 1) {
      const t = i / sampleCount;
      const scoreAtX = t * scaleMax;
      const x = startX + t * plotWidth;
      // Smooth cosine windowing at the extreme outer 6% edges avoids abrupt cutoffs
      const edgeTaper =
        scoreAtX < taperSpan
          ? 0.5 - 0.5 * Math.cos((Math.max(0, scoreAtX) / taperSpan) * Math.PI)
          : scoreAtX > scaleMax - taperSpan
            ? 0.5 - 0.5 * Math.cos(((scaleMax - Math.min(scaleMax, scoreAtX)) / taperSpan) * Math.PI)
            : 1;
      const density = evalGaussianKde(scoreAtX) * (0.04 + 0.96 * edgeTaper);
      if (density > maxDensity) maxDensity = density;
      rawValues.push({ score: scoreAtX, x, density });
    }

    const safeMaxDensity = maxDensity > 0 ? maxDensity : 1;
    const densityToY = (d: number) =>
      baseY - (d / safeMaxDensity) * (plotHeight * 0.9);

    const curvePoints = rawValues.map((pt) => ({
      x: pt.x,
      y: densityToY(pt.density),
    }));

    // Fritsch-Carlson monotone cubic Hermite spline (identical math to type="monotone")
    // Downsample to 40 evenly spaced knots for compact, silky cubic Bezier segments.
    const knotStep = 5;
    const knots: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < curvePoints.length; i += knotStep) {
      knots.push(curvePoints[i]);
    }
    if (knots[knots.length - 1] !== curvePoints[curvePoints.length - 1]) {
      knots.push(curvePoints[curvePoints.length - 1]);
    }

    const n = knots.length;
    const dx: number[] = new Array(n - 1);
    const dy: number[] = new Array(n - 1);
    const slopes: number[] = new Array(n - 1);
    for (let i = 0; i < n - 1; i += 1) {
      dx[i] = knots[i + 1].x - knots[i].x;
      dy[i] = knots[i + 1].y - knots[i].y;
      slopes[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
    }

    const tangents: number[] = new Array(n);
    tangents[0] = slopes[0] ?? 0;
    tangents[n - 1] = slopes[n - 2] ?? 0;
    for (let i = 1; i < n - 1; i += 1) {
      const m0 = slopes[i - 1];
      const m1 = slopes[i];
      if (m0 * m1 <= 0) {
        tangents[i] = 0;
      } else {
        tangents[i] = (m0 + m1) / 2;
      }
    }
    // Enforce monotonicity so the spline never overshoots or oscillates
    for (let i = 0; i < n - 1; i += 1) {
      if (slopes[i] === 0) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
      } else {
        const a = tangents[i] / slopes[i];
        const b = tangents[i + 1] / slopes[i];
        const sumSq = a * a + b * b;
        if (sumSq > 9) {
          const tau = 3 / Math.sqrt(sumSq);
          tangents[i] = tau * a * slopes[i];
          tangents[i + 1] = tau * b * slopes[i];
        }
      }
    }

    let curvePath = '';
    if (n > 0) {
      curvePath = `M ${knots[0].x.toFixed(2)} ${knots[0].y.toFixed(2)}`;
      for (let i = 0; i < n - 1; i += 1) {
        const h = dx[i] / 3;
        const cp1x = knots[i].x + h;
        const cp1y = knots[i].y + tangents[i] * h;
        const cp2x = knots[i + 1].x - h;
        const cp2y = knots[i + 1].y - tangents[i + 1] * h;
        curvePath += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${knots[i + 1].x.toFixed(2)} ${knots[i + 1].y.toFixed(2)}`;
      }
    }

    const areaPath =
      n > 0
        ? `${curvePath} L ${knots[n - 1].x.toFixed(2)} ${baseY} L ${knots[0].x.toFixed(2)} ${baseY} Z`
        : '';

    const userClamped = Math.max(0, Math.min(scaleMax, normalizedUserScore));
    const userX = startX + (userClamped / scaleMax) * plotWidth;
    // Evaluate exact monotone Hermite spline Y coordinate at userX so the dot sits dead-on the line
    let userCurveY = baseY;
    for (let i = 0; i < n - 1; i += 1) {
      if (userX >= knots[i].x && userX <= knots[i + 1].x) {
        const span = dx[i] || 1;
        const t = (userX - knots[i].x) / span;
        const t2 = t * t;
        const t3 = t2 * t;
        const h00 = 2 * t3 - 3 * t2 + 1;
        const h10 = t3 - 2 * t2 + t;
        const h01 = -2 * t3 + 3 * t2;
        const h11 = t3 - t2;
        userCurveY =
          h00 * knots[i].y +
          h10 * span * tangents[i] +
          h01 * knots[i + 1].y +
          h11 * span * tangents[i + 1];
        break;
      }
    }

    const avgX = startX + (Math.max(0, Math.min(scaleMax, distribution.avgScore)) / scaleMax) * plotWidth;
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
  }, [distribution, displayMax, normalizedUserScore]);

  const activeBin: SeedDistributionBin | null = useMemo(() => {
    if (hoveredBin === null) return null;
    return distribution.bins.find((b) => b.index === hoveredBin) ?? null;
  }, [distribution.bins, hoveredBin]);

  const seedTitle = isDailyMatch
    ? `Daily Quiz · ${identity.seedKey}`
    : `Rare Call · ${identity.seedKey}`;

  const displayUserScore = normalizedUserScore;
  const displayAvgScore = Math.round(distribution.avgScore);
  const displayHighScore = Math.round(distribution.maxScore);
  const exclusivePct =
    distribution.total > 0
      ? Math.round((distribution.strictlyLowerCount / distribution.total) * 100)
      : 0;
  const percentileLabel: { primary: string; note?: string } = useMemo(() => {
    const total = distribution.total;
    const strictlyBelow = distribution.strictlyLowerCount;
    const isTop = displayUserScore === displayHighScore;

    if (total <= 1) {
      return { primary: 'First score today' };
    }
    if (total === 2) {
      if (isTop) {
        return {
          primary: strictlyBelow >= 1 ? '#1 of 2 today' : 'Tied for #1 (2 players)',
        };
      }
      return { primary: '#2 of 2 today' };
    }
    if (exclusivePct === 0 && isTop) {
      return {
        primary: 'Tied for #1 today',
        note: `(Based on ${total} players)`,
      };
    }
    return {
      primary: `Better than ${exclusivePct}% of today's players`,
      note: `(Based on ${total} players)`,
    };
  }, [distribution.total, distribution.strictlyLowerCount, displayUserScore, displayHighScore, exclusivePct]);
  const formatBinLabel = (bin: SeedDistributionBin) =>
    `${bin.minScore.toLocaleString('en-US')}–${bin.maxScore.toLocaleString('en-US')}`;

  if (!isChartModeAllowed) {
    return null;
  }

  return (
    <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#070B12] p-4 sm:p-5 space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Global Score Distribution
          </div>
          <div className="font-mono text-[11px] text-[#64748B] tabular-nums">
            {seedTitle}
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
          {activeBin && (
            <div className="text-[11px] text-[#94A3B8]">
              {formatBinLabel(activeBin)} pts
            </div>
          )}
        </div>
      </div>

      {/* Smooth Glowing Bell-Curve Area Chart with "YOU" Marker */}
      <svg
        viewBox="0 0 700 162"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`Global score distribution curve for ${seedTitle}. Your score is ${displayUserScore.toLocaleString('en-US')} out of ${displayMax.toLocaleString('en-US')} points. ${percentileLabel.primary}${percentileLabel.note ? ` ${percentileLabel.note}` : ''}.`}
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
            aria-label={`${formatBinLabel(bin)} points`}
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

      {/* Krillion-Style Percentile / Rank Headline Underneath */}
      <div className="pt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center font-mono">
        <span className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#A3E635]">
          {percentileLabel.primary}
        </span>
        {percentileLabel.note && (
          <span className="text-[11px] font-normal normal-case tracking-normal text-[#94A3B8]">
            {percentileLabel.note}
          </span>
        )}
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
