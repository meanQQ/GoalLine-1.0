import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Flame,
  Home,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Search,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import type {
  GameMode,
  PlayerStats,
  RankTitle,
  RareCallAnswerOption,
  RoundRecord,
} from '../types/game';
import { AdSlot } from './AdSlot';
import { DataDisclaimerNote } from './shared/DataDisclaimerNote';
import { getPointsForDistance, getRarityTierFromDistance } from '../utils/instantGrader';
import {
  type PlayableRarityTier,
  RARITY_TIER_ORDER,
  RARITY_TIER_STYLES,
} from '../utils/rarityTiers';
import {
  formatShareableResult,
  MODE_LABELS,
  saveMatchRating,
  saveQuestionSuggestion,
} from '../utils/storage';
import { simulateMatchdayCrowd } from '../utils/crowdSimulation';
import { RANK_LADDER } from '../data/modesCatalog';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  getRemainingFeedbackCooldownSec,
  sendToTelegram,
} from '../utils/telegramFeedback';
import {
  ReportIssueModal,
  ReportIssueTriggerButton,
  type ReportableModeName,
} from './ReportIssueModal';
import { CopyFallbackModal } from './CopyFallbackModal';
import { getActiveUserId, isGuestOrUnauthenticated } from '../utils/auth';
import {
  type ShareCopyDebugMeta,
  buildCanonicalModeUrl,
  copyShareTextWithDiagnostics,
  normalizeShareModeSlug,
} from '../utils/share';

interface FullTimeSummaryProps {
  mode: GameMode;
  records: RoundRecord[];
  totalScore: number;
  maxPossibleScore: number;
  rank: RankTitle;
  isNewBest: boolean;
  isDailyMatch?: boolean;
  cetDateKey: string;
  activeDateKey?: string;
  countdownStr?: string;
  stats: PlayerStats;
  onPlayAgain: () => void;
  onOpenArchive?: () => void;
  onSelectTodayChallenge?: () => void;
  onBackToHub: () => void;
  onBackToHistory?: () => void;
}

const ROUND_TYPE_LABELS: Record<string, string> = {
  chronology: 'Chronology',
  rare_call: 'Rare Call',
  true_false: 'True or False',
  club_trail: 'Club Trail',
  career_trail: 'Career Trail',
  stat_comparison: 'Stat Comparison',
  football_iq: 'Football IQ',
};

type TierFilter = 'All' | PlayableRarityTier;

const DIFFICULTY_BADGE_CLASS: Record<string, string> = {
  Open: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300',
  Balanced: 'border-[rgba(148,163,184,0.22)] bg-[#131A26] text-[#CBD5E1]',
  Tough: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
  Brutal: 'border-red-400/30 bg-red-500/10 text-red-300',
};

const ScoreDistributionCurve: React.FC<{
  mode: GameMode;
  records: RoundRecord[];
  cetDateKey: string;
  isDailyMatch: boolean;
  totalScore: number;
  maxPossibleScore: number;
}> = ({ mode, records, cetDateKey, isDailyMatch, totalScore, maxPossibleScore }) => {
  const normalizedScore = Math.max(
    0,
    Math.min(
      1000,
      maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 1000) : totalScore,
    ),
  );

  const sim = useMemo(
    () =>
      simulateMatchdayCrowd(
        records.map((r) => r.question),
        mode,
        cetDateKey,
        isDailyMatch,
        totalScore,
        maxPossibleScore,
      ),
    [records, mode, cetDateKey, isDailyMatch, totalScore, maxPossibleScore],
  );

  const { areaPath, linePath, markerX, markerY, avgX, top10X } = useMemo(() => {
    const startX = 28;
    const endX = 672;
    const width = endX - startX;
    const baseY = 128;
    const peakHeight = 90;

    const pts = sim.curvePoints.map((pt) => ({
      x: startX + (pt.score / 1000) * width,
      y: baseY - pt.density * peakHeight,
    }));

    const line = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${endX} ${baseY} L ${startX} ${baseY} Z`;

    const mx = startX + (normalizedScore / 1000) * width;

    // Linearly interpolate curve height at exact player score
    const exactStep = normalizedScore / 10;
    const lowIdx = Math.min(sim.curvePoints.length - 1, Math.max(0, Math.floor(exactStep)));
    const highIdx = Math.min(sim.curvePoints.length - 1, lowIdx + 1);
    const frac = exactStep - lowIdx;
    const dLow = sim.curvePoints[lowIdx]?.density ?? 0;
    const dHigh = sim.curvePoints[highIdx]?.density ?? dLow;
    const interpDensity = dLow + (dHigh - dLow) * frac;
    const my = baseY - interpDensity * peakHeight;

    const ax = startX + (sim.crowdMean / 1000) * width;
    const t10x = startX + (sim.top10Threshold / 1000) * width;

    return {
      areaPath: area,
      linePath: line,
      markerX: mx,
      markerY: my,
      avgX: ax,
      top10X: t10x,
    };
  }, [sim, normalizedScore]);

  const youLabelX = Math.max(62, Math.min(638, markerX));
  const showTop10Marker = Math.abs(top10X - avgX) >= 48;
  const ptsToTop10 = Math.max(0, sim.top10Threshold - normalizedScore);

  return (
    <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Score Distribution (0 – 1,000 pts)
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
              DIFFICULTY_BADGE_CLASS[sim.difficultyLabel] ?? DIFFICULTY_BADGE_CLASS.Balanced
            }`}
          >
            {sim.difficultyLabel} Set
          </span>
        </div>
        <span className="text-xs sm:text-sm font-medium text-[#E2E8F0]">
          {totalScore === 0
            ? 'Ready for kickoff — ahead of 0% of matchday players'
            : `Ahead of ${sim.percentile}% of matchday players`}
        </span>
      </div>

      <svg
        viewBox="0 0 700 164"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`Simulated ${sim.crowdSize}-player score distribution for this ${sim.difficultyLabel.toLowerCase()} question set. Crowd average is ${sim.crowdMean}, Top 10% benchmark is ${sim.top10Threshold}, and your score of ${normalizedScore} is ahead of ${sim.percentile}% of players.`}
      >
        <defs>
          <linearGradient id="distLimeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A3E635" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#A3E635" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="distSlateFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1E293B" stopOpacity="0.04" />
          </linearGradient>
          <clipPath id="distLeftClip">
            <rect x="0" y="0" width={markerX} height="164" />
          </clipPath>
          <clipPath id="distRightClip">
            <rect x={markerX} y="0" width={700 - markerX} height="164" />
          </clipPath>
        </defs>

        {/* Baseline & subtle grid ticks */}
        {[0, 250, 500, 750, 1000].map((tick) => {
          const tx = 28 + (tick / 1000) * 644;
          return (
            <g key={tick}>
              <line
                x1={tx}
                y1="28"
                x2={tx}
                y2="128"
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={tx}
                y="148"
                textAnchor="middle"
                fill="#64748B"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick === 1000 ? '1,000' : tick}
              </text>
            </g>
          );
        })}

        {/* Crowd Average Line */}
        <line
          x1={avgX}
          y1="34"
          x2={avgX}
          y2="128"
          stroke="rgba(148,163,184,0.35)"
          strokeDasharray="2 3"
          strokeWidth="1.2"
        />
        <text
          x={Math.max(46, Math.min(654, avgX))}
          y="123"
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          AVG
        </text>

        {/* Top 10% Benchmark Line */}
        {showTop10Marker && (
          <g>
            <line
              x1={top10X}
              y1="34"
              x2={top10X}
              y2="128"
              stroke="rgba(251,191,36,0.38)"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
            <text
              x={Math.max(52, Math.min(646, top10X))}
              y="123"
              textAnchor="middle"
              fill="#FBBF24"
              fillOpacity="0.85"
              fontSize="9"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              TOP 10%
            </text>
          </g>
        )}

        <line
          x1="28"
          y1="128"
          x2="672"
          y2="128"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="1.2"
        />

        {/* Right (unclaimed) slate fill */}
        <path d={areaPath} fill="url(#distSlateFill)" clipPath="url(#distRightClip)" />
        {/* Left (surpassed) turf-lime fill */}
        <path d={areaPath} fill="url(#distLimeFill)" clipPath="url(#distLeftClip)" />

        {/* Curve outline */}
        <path d={linePath} fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="2" />
        <path
          d={linePath}
          fill="none"
          stroke="#A3E635"
          strokeWidth="2.5"
          clipPath="url(#distLeftClip)"
        />

        {/* Vertical YOU marker line */}
        <line
          x1={markerX}
          y1="26"
          x2={markerX}
          y2="128"
          stroke="#A3E635"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />

        {/* Marker dot on curve */}
        <circle cx={markerX} cy={markerY} r="7" fill="#A3E635" fillOpacity="0.25" />
        <circle
          cx={markerX}
          cy={markerY}
          r="4.5"
          fill="#A3E635"
          stroke="#0B0F17"
          strokeWidth="1.5"
        />

        {/* YOU Pill */}
        <g transform={`translate(${youLabelX}, 14)`}>
          <rect x="-32" y="-10" width="64" height="20" rx="10" fill="#A3E635" />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fill="#0B0F17"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            YOU
          </text>
        </g>
      </svg>

      {/* Subtle Benchmark Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(148,163,184,0.1)] pt-2.5 text-[11px] font-mono tabular-nums text-[#94A3B8]">
        <span>
          {sim.crowdSize}-player match simulation · Avg{' '}
          <strong className="text-[#E2E8F0]">{sim.crowdMean}</strong> pts · Top 10%{' '}
          <strong className="text-amber-300">{sim.top10Threshold}+</strong> pts
        </span>
        {totalScore > 0 && (
          <span className={ptsToTop10 === 0 ? 'text-[#A3E635] font-semibold' : 'text-[#64748B]'}>
            {ptsToTop10 === 0
              ? 'Top 10% finish on this set'
              : `+${ptsToTop10} pts to reach Top 10%`}
          </span>
        )}
      </div>

      {/* Krillion-Style Rank Range Brackets Directly Below Chart */}
      <KrillionRankBrackets activeRank={rankForScore(totalScore, maxPossibleScore)} maxPossibleScore={maxPossibleScore} />
    </div>
  );
};

function rankForScore(totalScore: number, maxPossibleScore: number): RankTitle {
  const ratio = maxPossibleScore > 0 ? totalScore / maxPossibleScore : 0;
  if (ratio >= 0.78) return 'Touchline Legend';
  if (ratio >= 0.6) return 'First-Team Pundit';
  if (ratio >= 0.42) return 'Tactical Analyst';
  if (ratio >= 0.24) return 'Academy Prospect';
  return 'Sunday League';
}

const RANK_MIN_RATIO: Record<RankTitle, number> = {
  'Touchline Legend': 0.78,
  'First-Team Pundit': 0.6,
  'Tactical Analyst': 0.42,
  'Academy Prospect': 0.24,
  'Sunday League': 0,
};

const RANK_MAX_RATIO: Record<RankTitle, number> = {
  'Touchline Legend': 1,
  'First-Team Pundit': 0.779,
  'Tactical Analyst': 0.599,
  'Academy Prospect': 0.419,
  'Sunday League': 0.239,
};

const KrillionRankBrackets: React.FC<{
  activeRank: RankTitle;
  maxPossibleScore: number;
}> = ({ activeRank, maxPossibleScore }) => {
  const scale = maxPossibleScore > 0 ? maxPossibleScore : 1000;

  return (
    <div
      aria-label="Rank score brackets"
      className="border-t border-[rgba(148,163,184,0.12)] pt-3 space-y-1.5"
    >
      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
        <span>Rank Brackets</span>
        <span>Range · Tier · Guide</span>
      </div>
      <div className="grid gap-1.5">
        {RANK_LADDER.map((tier) => {
          const isCurrent = tier.rank === activeRank;
          const minPts = Math.round(RANK_MIN_RATIO[tier.rank as RankTitle] * scale);
          const maxPts =
            tier.rank === 'Touchline Legend'
              ? scale
              : Math.floor(RANK_MAX_RATIO[tier.rank as RankTitle] * scale);
          const rangeText = `${minPts.toLocaleString('en-US')}–${maxPts.toLocaleString('en-US')} pts`;

          return (
            <div
              key={tier.rank}
              className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                isCurrent
                  ? 'border-[#A3E635]/60 bg-[#A3E635]/10 text-[#F8FAFC]'
                  : 'border-[rgba(148,163,184,0.1)] bg-[#131A26]/65 text-[#94A3B8]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap min-w-[92px] ${
                    isCurrent ? 'text-[#A3E635]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {rangeText}
                </span>
                <span
                  className={`font-display font-semibold whitespace-nowrap ${
                    isCurrent ? 'text-[#A3E635]' : 'text-[#E2E8F0]'
                  }`}
                >
                  {tier.rank}
                </span>
                {isCurrent && (
                  <span className="rounded bg-[#A3E635] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0B0F17]">
                    YOU
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#94A3B8] truncate">{tier.note}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RareCallExplorer: React.FC<{ record: RoundRecord }> = ({ record }) => {
  const [activeFilter, setActiveFilter] = useState<TierFilter>('All');
  const [searchTerm, setSearchTerm] = useState('');

  const validAnswers =
    record.question.type === 'rare_call' ? record.question.validAnswers : [];

  const sortedAnswers: RareCallAnswerOption[] = useMemo(
    () => [...validAnswers].sort((a, b) => b.distanceMeters - a.distanceMeters),
    [validAnswers],
  );

  const counts = useMemo(() => {
    const map: Record<PlayableRarityTier, number> = {
      GOAT: 0,
      Worldie: 0,
      Rare: 0,
      'Squad Pick': 0,
      'Tap-In': 0,
    };
    for (const ans of sortedAnswers) {
      const tier = getRarityTierFromDistance(ans.distanceMeters);
      if (tier !== 'Timeout') map[tier] += 1;
    }
    return map;
  }, [sortedAnswers]);

  const filteredAnswers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sortedAnswers.filter((ans) => {
      const tier = getRarityTierFromDistance(ans.distanceMeters);
      if (activeFilter !== 'All' && tier !== activeFilter) return false;
      if (!q) return true;
      return (
        ans.name.toLowerCase().includes(q) ||
        Boolean(ans.note?.toLowerCase().includes(q))
      );
    });
  }, [sortedAnswers, activeFilter, searchTerm]);

  if (record.question.type !== 'rare_call') return null;

  const userPickName = record.grade.matchedAnswer?.name ?? record.grade.canonicalAnswer;
  const userTier = record.grade.rarityTier;

  return (
    <div className="mt-4 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/85 p-4 sm:p-5 space-y-4">
      {/* Player's Pick Highlight */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#131A26] px-4 py-3">
        <div className="space-y-0.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
            Your Answer
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#F8FAFC]">
              {record.grade.isCorrect ? userPickName : 'No valid answer locked in (Timeout)'}
            </span>
            {record.grade.isCorrect && userTier && userTier !== 'Timeout' && (
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${RARITY_TIER_STYLES[userTier].badgeClass}`}
              >
                {userTier}
              </span>
            )}
          </div>
        </div>
        <div className="text-right font-mono tabular-nums">
          <div className="text-sm font-bold text-[#A3E635]">+{record.grade.pointsEarned} pts</div>
          <div className="text-xs text-[#94A3B8]">
            {record.grade.isCorrect ? `${record.grade.distanceMeters}m` : '0m'}
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveFilter('All')}
          className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
            activeFilter === 'All'
              ? 'border-[#A3E635]/70 bg-[#A3E635]/15 text-[#A3E635]'
              : 'border-[rgba(148,163,184,0.18)] bg-[#131A26] text-[#94A3B8] hover:text-[#F8FAFC]'
          }`}
        >
          All <span className="font-mono opacity-80">({sortedAnswers.length})</span>
        </button>

        {RARITY_TIER_ORDER.map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setActiveFilter(tier)}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
              activeFilter === tier
                ? RARITY_TIER_STYLES[tier].badgeClass
                : 'border-[rgba(148,163,184,0.18)] bg-[#131A26] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {tier} <span className="font-mono opacity-80">({counts[tier]})</span>
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="flex items-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-3 focus-within:border-[#A3E635]">
        <Search className="h-4 w-4 text-[#64748B] shrink-0" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search valid answers..."
          className="w-full bg-transparent px-2.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none min-h-[44px]"
        />
      </div>

      {/* Scrollable Valid Answers List */}
      <div className="max-h-72 overflow-y-auto divide-y divide-[rgba(148,163,184,0.1)] rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#131A26]/70">
        {filteredAnswers.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-[#64748B]">
            No matching answers in this tier.
          </div>
        ) : (
          filteredAnswers.map((pick) => {
            const tier = getRarityTierFromDistance(pick.distanceMeters);
            const pts = getPointsForDistance(pick.distanceMeters);
            const isUserPick =
              record.grade.isCorrect &&
              userPickName?.toLowerCase() === pick.name.toLowerCase();

            return (
              <div
                key={pick.name}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-3.5 py-2.5 text-xs sm:text-sm ${
                  isUserPick ? 'bg-[#A3E635]/10' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#F8FAFC]">{pick.name}</span>
                    {isUserPick && (
                      <span className="rounded bg-[#A3E635] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0B0F17]">
                        YOUR PICK
                      </span>
                    )}
                  </div>
                  {pick.note && <div className="text-xs text-[#64748B]">{pick.note}</div>}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  {tier !== 'Timeout' && (
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${RARITY_TIER_STYLES[tier].badgeClass}`}
                    >
                      {tier}
                    </span>
                  )}
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-[#94A3B8] tabular-nums w-10 text-right">
                      {pick.distanceMeters}m
                    </span>
                    <span className="font-mono text-xs font-bold text-[#A3E635] tabular-nums w-14 text-right">
                      {pts} pts
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const FullTimeSummary: React.FC<FullTimeSummaryProps> = ({
  mode,
  records,
  totalScore,
  maxPossibleScore,
  rank,
  isNewBest,
  isDailyMatch = false,
  cetDateKey,
  activeDateKey,
  countdownStr,
  stats,
  onPlayAgain,
  onOpenArchive,
  onSelectTodayChallenge,
  onBackToHub,
  onBackToHistory,
}) => {
  const [copied, setCopied] = useState(false);
  const [copyErrorBanner, setCopyErrorBanner] = useState<string | null>(null);
  const [copyFallbackPayload, setCopyFallbackPayload] = useState<{
    open: boolean;
    text: string;
    errorReason: string | null;
    debugMeta?: ShareCopyDebugMeta;
  }>({ open: false, text: '', errorReason: null });
  const [expandedRoundId, setExpandedRoundId] = useState<string | null>(() => {
    const firstRare = records.find((r) => r.question.type === 'rare_call');
    return firstRare ? firstRare.question.id : null;
  });

  const isDailySoloMode = !isDailyMatch && (mode === 'club_trail' || mode === 'career_trail');
  const displayDateKey = activeDateKey ?? cetDateKey;
  const isViewingPastArchive = isDailySoloMode && displayDateKey !== cetDateKey;
  const isRareCallMode = mode === 'rare_call' && !isDailyMatch;
  const showMatchDistribution = isRareCallMode || isDailyMatch;

  const matchPercentile = useMemo(() => {
    if (!showMatchDistribution) return undefined;
    return simulateMatchdayCrowd(
      records.map((r) => r.question),
      mode,
      cetDateKey,
      isDailyMatch,
      totalScore,
      maxPossibleScore,
    ).percentile;
  }, [showMatchDistribution, records, mode, cetDateKey, isDailyMatch, totalScore, maxPossibleScore]);

  const [suggestionInput, setSuggestionInput] = useState('');
  const [suggestionStatus, setSuggestionStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>(
    'idle',
  );
  const [suggestionFeedbackMsg, setSuggestionFeedbackMsg] = useState('');
  const [suggestionCooldownSec, setSuggestionCooldownSec] = useState<number>(() =>
    getRemainingFeedbackCooldownSec(),
  );
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const reportModeName: ReportableModeName = isDailyMatch
    ? 'Daily Quiz'
    : (MODE_LABELS[mode] as ReportableModeName);

  useEffect(() => {
    if (suggestionCooldownSec <= 0) return;
    const timer = setInterval(() => {
      setSuggestionCooldownSec(getRemainingFeedbackCooldownSec());
    }, 1000);
    return () => clearInterval(timer);
  }, [suggestionCooldownSec]);

  // Enter triggers primary action when not typing, viewing history, or reporting an error
  useEffect(() => {
    if (onBackToHistory || reportOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || e.isComposing) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        activeEl?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      e.preventDefault();
      if (isDailyMatch) {
        onBackToHub();
      } else if (isDailySoloMode) {
        if (onOpenArchive) {
          onOpenArchive();
        } else {
          onBackToHub();
        }
      } else {
        onPlayAgain();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPlayAgain, onOpenArchive, onBackToHub, onBackToHistory, isDailyMatch, isDailySoloMode, reportOpen]);

  const handleCopy = async () => {
    const modeSlug = normalizeShareModeSlug(mode, isDailyMatch);
    const shareUrl = buildCanonicalModeUrl(mode, { isDailyMatch });
    const authState = getActiveUserId()
      ? 'user'
      : isGuestOrUnauthenticated()
        ? 'guest'
        : 'none';
    const historySource = onBackToHistory
      ? authState === 'user'
        ? 'local_storage'
        : 'guest_memory'
      : 'live_match';

    const debugMeta: ShareCopyDebugMeta = {
      modeSlug,
      score: totalScore,
      maxScore: maxPossibleScore,
      result: `${rank} (${records.filter((r) => r.grade.isCorrect).length}/${records.length})`,
      timestamp: new Date().toISOString(),
      authState,
      historySource,
      shareUrl,
    };

    const text = formatShareableResult(mode, records, totalScore, maxPossibleScore, rank, {
      isDailyMatch,
      dateKey: displayDateKey,
      percentile: matchPercentile,
      shareUrl,
    });

    const res = await copyShareTextWithDiagnostics(text, debugMeta);
    if (res.ok) {
      setCopyErrorBanner(null);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } else {
      setCopied(false);
      setCopyErrorBanner(res.errorReason ?? 'Copy failed.');
      setCopyFallbackPayload({
        open: true,
        text: res.payload || text,
        errorReason: res.errorReason ?? 'Unable to write to clipboard automatically.',
        debugMeta,
      });
    }
  };

  const handleSuggestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suggestionStatus === 'sending') return;

    const trimmed = suggestionInput.trim();
    if (trimmed.length < FEEDBACK_MIN_CHARS) {
      setSuggestionStatus('error');
      setSuggestionFeedbackMsg(
        `Please enter at least ${FEEDBACK_MIN_CHARS} characters before sending.`,
      );
      return;
    }

    if (suggestionCooldownSec > 0) {
      setSuggestionStatus('error');
      setSuggestionFeedbackMsg(
        `Please wait ${suggestionCooldownSec}s before sending another submission.`,
      );
      return;
    }

    setSuggestionStatus('sending');
    setSuggestionFeedbackMsg('Sending...');

    const result = await sendToTelegram({
      type: 'question',
      message: trimmed,
      targetMode: isDailyMatch ? 'daily_quiz' : mode,
      context: isDailyMatch
        ? `Daily Quiz Full-Time Screen (${cetDateKey})`
        : 'Rare Call Full-Time Screen',
    });

    if (result.ok) {
      saveQuestionSuggestion(trimmed, isDailyMatch ? 'daily_quiz' : mode);
      setSuggestionInput('');
      setSuggestionStatus('sent');
      setSuggestionFeedbackMsg('Sent to Telegram');
      setSuggestionCooldownSec(getRemainingFeedbackCooldownSec());
    } else {
      setSuggestionStatus('error');
      setSuggestionFeedbackMsg(result.error);
      setSuggestionCooldownSec(getRemainingFeedbackCooldownSec());
    }
  };

  const handleSelectRating = (rating: number) => {
    setSelectedRating(rating);
    saveMatchRating(rating, mode, cetDateKey);
  };

  const toggleRound = (id: string) => {
    setExpandedRoundId((prev) => (prev === id ? null : id));
  };

  const avgPts =
    stats.matchesPlayed > 0 ? Math.round(stats.totalPoints / stats.matchesPlayed) : 0;

  const copiedToast = copied ? (
    <div
      role="status"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-40 inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/60 bg-[#0B0F17]/95 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F8FAFC] shadow-[0_12px_32px_-8px_rgba(163,230,53,0.4)] backdrop-blur-md"
    >
      <Check className="h-4 w-4 text-[#A3E635]" />
      <span>Copied! Ready to share with friends.</span>
    </div>
  ) : copyErrorBanner ? (
    <div
      role="alert"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-40 inline-flex items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-[#0B0F17]/95 px-4 py-2.5 text-xs text-amber-200 shadow-lg backdrop-blur-md"
    >
      <AlertCircle className="h-4 w-4 text-amber-300 shrink-0" />
      <span>{copyErrorBanner}</span>
    </div>
  ) : null;

  const copyFallbackModal = (
    <CopyFallbackModal
      isOpen={copyFallbackPayload.open}
      text={copyFallbackPayload.text}
      errorReason={copyFallbackPayload.errorReason}
      debugMeta={copyFallbackPayload.debugMeta}
      onClose={() => setCopyFallbackPayload((prev) => ({ ...prev, open: false }))}
    />
  );

  const bottomRecapAndFeedback = (
    <section
      aria-label="Matchday career recap and feedback"
      className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26] p-4 sm:p-6 space-y-5"
    >
      {/* Top Row: Compact Single-Line Career Strip + Live CET Countdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(148,163,184,0.12)] pb-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-mono tabular-nums text-[#CBD5E1]">
          <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            <span>Streak {stats.currentStreak}</span>
          </span>
          <span className="text-[#64748B]" aria-hidden="true">
            ·
          </span>
          <span>Played {stats.matchesPlayed}</span>
          <span className="text-[#64748B]" aria-hidden="true">
            ·
          </span>
          <span>Avg {avgPts} pts</span>
          <span className="text-[#64748B]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#A3E635] font-semibold">Best {stats.bestScore}</span>
        </div>

        {isDailyMatch && countdownStr && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/80 px-3 py-1.5 text-xs font-mono tabular-nums text-[#CBD5E1]">
            <Clock className="h-3.5 w-3.5 text-[#A3E635]" />
            <span>
              Next Daily Quiz in{' '}
              <strong className="text-[#A3E635] font-bold">{countdownStr}</strong> CET
            </span>
          </div>
        )}
      </div>

      {/* Bottom Row: Suggest a Question (via Telegram) + 1–5 Match Rating */}
      <div className="grid gap-5 md:grid-cols-12 md:items-start">
        {/* Suggest a Question */}
        <form onSubmit={handleSuggestionSubmit} className="md:col-span-7 space-y-2">
          <label
            htmlFor="suggest-question-input"
            className="flex items-center justify-between gap-2 text-xs font-medium text-[#94A3B8]"
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageSquarePlus className="h-3.5 w-3.5 text-[#A3E635]" />
              <span>
                {isDailyMatch
                  ? 'Suggest a question for future Daily Quiz decks'
                  : 'Suggest a question for future Rare Call decks'}
              </span>
            </span>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
              {suggestionInput.length}/{FEEDBACK_MAX_CHARS}
            </span>
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              id="suggest-question-input"
              type="text"
              maxLength={FEEDBACK_MAX_CHARS}
              value={suggestionInput}
              onChange={(e) => {
                setSuggestionInput(e.target.value);
                if (suggestionStatus === 'sent' || suggestionStatus === 'error') {
                  setSuggestionStatus('idle');
                  setSuggestionFeedbackMsg('');
                }
              }}
              placeholder={
                isDailyMatch
                  ? 'e.g., Champions League trivia, career path, or True/False stat...'
                  : 'e.g., Clubs with multiple European Cups before 1992...'
              }
              className="w-full min-w-0 rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#0B0F17] px-3.5 py-2.5 text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
            />
            <button
              type="submit"
              disabled={
                suggestionStatus === 'sending' ||
                suggestionCooldownSec > 0 ||
                suggestionInput.trim().length < FEEDBACK_MIN_CHARS
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#192232] border border-[rgba(148,163,184,0.24)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F8FAFC] hover:border-[#A3E635]/60 hover:text-[#A3E635] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px] shrink-0"
            >
              {suggestionStatus === 'sending' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : suggestionCooldownSec > 0 ? (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  <span>{suggestionCooldownSec}s</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </>
              )}
            </button>
          </div>
          {suggestionStatus === 'sent' && (
            <div role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              <span>{suggestionFeedbackMsg}</span>
            </div>
          )}
          {suggestionStatus === 'error' && (
            <div role="alert" className="inline-flex items-start gap-1.5 text-xs text-red-300">
              <AlertCircle className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
              <span>{suggestionFeedbackMsg}</span>
            </div>
          )}
        </form>

        {/* 1–5 Match Rating Selector */}
        <div className="md:col-span-5 space-y-1.5 md:text-right">
          <div className="text-xs font-medium text-[#94A3B8]">
            {selectedRating !== null
              ? `Match rated ${selectedRating}/5 — thanks!`
              : 'Rate this match (1–5)'}
          </div>
          <div
            role="group"
            aria-label="Rate this match from 1 to 5"
            className="flex flex-wrap items-center gap-2 md:justify-end"
          >
            {[1, 2, 3, 4, 5].map((num) => {
              const isActive = selectedRating === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleSelectRating(num)}
                  aria-pressed={isActive}
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border font-mono text-sm font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#A3E635] bg-[#A3E635] text-[#0B0F17]'
                      : 'border-[rgba(148,163,184,0.2)] bg-[#0B0F17] text-[#CBD5E1] hover:border-[#A3E635]/60 hover:text-[#A3E635]'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );

  if (!isRareCallMode) {
    return (
      <main className="mx-auto max-w-[900px] 2xl:max-w-[960px] px-4 pb-16 pt-6 sm:px-8 sm:pt-12 space-y-6">
        {onBackToHistory && (
          <button
            type="button"
            onClick={onBackToHistory}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to History</span>
          </button>
        )}
        <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
                <span>Full Time</span>
                <span aria-hidden="true">·</span>
                <span>{isDailyMatch ? 'Daily Quiz' : MODE_LABELS[mode]}</span>
                {isDailySoloMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#CBD5E1] tabular-nums">
                      {isViewingPastArchive ? `Archive · ${displayDateKey}` : `Daily · ${displayDateKey}`}
                    </span>
                  </>
                )}
                {(isDailyMatch || (isDailySoloMode && !isViewingPastArchive)) && countdownStr && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#A3E635] tabular-nums">
                      Next in {countdownStr} CET
                    </span>
                  </>
                )}
                {isNewBest && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#A3E635]">New Personal Best</span>
                  </>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {rank}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-[#94A3B8]">Total Score</div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#A3E635] tabular-nums">
                  {totalScore}
                  <span className="text-sm font-normal text-[#64748B]">
                    {' '}
                    / {maxPossibleScore} pts
                  </span>
                </div>
              </div>
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635] shrink-0">
                <Trophy className="h-6 w-6" />
              </div>
            </div>
          </div>

          {/* Top Chart + Krillion-Style Rank Brackets (Daily Quiz) */}
          {isDailyMatch && (
            <ScoreDistributionCurve
              mode={mode}
              records={records}
              cetDateKey={cetDateKey}
              isDailyMatch={isDailyMatch}
              totalScore={totalScore}
              maxPossibleScore={maxPossibleScore}
            />
          )}

          {/* Primary Action Buttons */}
          {isDailyMatch ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBackToHub}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
              >
                <Home className="h-4 w-4" />
                <span>Back to Hub</span>
              </button>

              <ReportIssueTriggerButton onClick={() => setReportOpen(true)} />
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {isDailySoloMode ? (
                  <>
                    {onOpenArchive && (
                      <button
                        type="button"
                        onClick={onOpenArchive}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
                      >
                        <Archive className="h-4 w-4" />
                        <span>Archive</span>
                      </button>
                    )}

                    {isViewingPastArchive && onSelectTodayChallenge && (
                      <button
                        type="button"
                        onClick={onSelectTodayChallenge}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/45 bg-[#A3E635]/10 px-4 py-3 text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635]/20 transition-colors cursor-pointer min-h-[46px]"
                      >
                        <span>Today&apos;s Challenge</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onPlayAgain}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Play Again</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#192232] px-5 py-3 text-sm font-medium text-[#F8FAFC] hover:border-[#A3E635]/60 transition-colors cursor-pointer min-h-[46px]"
                >
                  {copied ? <Check className="h-4 w-4 text-[#A3E635]" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Result'}</span>
                </button>

                <button
                  type="button"
                  onClick={onBackToHub}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.16)] bg-transparent px-4 py-3 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[46px]"
                >
                  <Home className="h-4 w-4" />
                  <span>Back to Hub</span>
                </button>
              </div>

              <ReportIssueTriggerButton onClick={() => setReportOpen(true)} />
            </div>
          )}
        </section>

        {/* Clean Itemized Question-by-Question Breakdown (No Distribution Graph or Rarity Badges) */}
        <section className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26] p-4 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Question-by-Question Breakdown
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Every prompt played, your answer, and exact points earned.
              </p>
            </div>
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
              {String(records.length).padStart(2, '0')} Questions
            </span>
          </div>

          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {records.map((rec) => {
              const promptText =
                rec.question.type === 'true_false'
                  ? rec.question.statement
                  : rec.question.type === 'club_trail' || rec.question.type === 'career_trail'
                    ? `Mystery ${rec.question.category}: ${rec.question.clues[0]}`
                    : rec.question.type === 'stat_comparison'
                      ? `${rec.question.prompt} (${rec.question.playerA.name} vs ${rec.question.playerB.name})`
                      : rec.question.prompt;

              const fallbackRareCorrect =
                rec.question.type === 'rare_call'
                  ? rec.question.validAnswers[0]?.name
                  : undefined;
              const correctLabel = rec.grade.canonicalAnswer ?? fallbackRareCorrect;

              return (
                <div
                  key={rec.question.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span className="font-mono font-semibold tabular-nums text-[#CBD5E1]">
                        {String(rec.roundIndex + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ROUND_TYPE_LABELS[rec.question.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.question.topic}</span>
                    </div>

                    <div className="text-sm font-medium text-[#F8FAFC] leading-snug">
                      {promptText}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94A3B8]">
                      <span>
                        <span className="text-[#CBD5E1]">Your answer:</span> {rec.userAnswerLabel}
                      </span>
                      {!rec.grade.isCorrect && correctLabel && (
                        <span>
                          <span className="text-emerald-300 font-medium">Correct answer:</span>{' '}
                          <span className="text-[#E2E8F0]">{correctLabel}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                    {rec.grade.isCorrect ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : rec.grade.isPartial ? (
                      <span className="text-xs font-semibold text-amber-400">Partial</span>
                    ) : (
                      <X className="h-4 w-4 text-red-400" />
                    )}
                    <span
                      className={`font-mono text-sm font-bold tabular-nums min-w-[64px] text-right ${
                        rec.grade.pointsEarned > 0 ? 'text-[#A3E635]' : 'text-[#64748B]'
                      }`}
                    >
                      {rec.grade.pointsEarned > 0 ? `+${rec.grade.pointsEarned} pts` : '0 pts'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Daily Quiz Bottom Rating / Telegram Suggestion */}
        {isDailyMatch && bottomRecapAndFeedback}
        <DataDisclaimerNote className="text-center" />
        {copiedToast}
        {copyFallbackModal}
        <ReportIssueModal
          isOpen={reportOpen}
          defaultType="bug"
          modeName={reportModeName}
          contextNote={`Full Time · ${totalScore}/${maxPossibleScore} pts`}
          onClose={() => setReportOpen(false)}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[900px] 2xl:max-w-[960px] px-4 pb-16 pt-6 sm:px-8 sm:pt-12 space-y-6">
      {onBackToHistory && (
        <button
          type="button"
          onClick={onBackToHistory}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#A3E635] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to History</span>
        </button>
      )}
      <section className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#131A26] p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
              <span>Full Time</span>
              <span aria-hidden="true">·</span>
              <span>{MODE_LABELS[mode]}</span>
              {isNewBest && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#A3E635]">New Personal Best</span>
                </>
              )}
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
              {rank}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-[#94A3B8]">Total Score</div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#A3E635] tabular-nums">
                {totalScore}
                <span className="text-sm font-normal text-[#64748B]">
                  {' '}
                  / {maxPossibleScore} pts
                </span>
              </div>
            </div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635] shrink-0">
              <Trophy className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Dynamic GoalLine Score Distribution Curve (Rare Call Exclusive) */}
        <ScoreDistributionCurve
          mode={mode}
          records={records}
          cetDateKey={cetDateKey}
          isDailyMatch={isDailyMatch}
          totalScore={totalScore}
          maxPossibleScore={maxPossibleScore}
        />

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#192232] px-5 py-3 text-sm font-medium text-[#F8FAFC] hover:border-[#A3E635]/60 transition-colors cursor-pointer min-h-[46px]"
            >
              {copied ? <Check className="h-4 w-4 text-[#A3E635]" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied!' : 'Copy Result'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.16)] bg-transparent px-4 py-3 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[46px]"
            >
              <Home className="h-4 w-4" />
              <span>Back to Hub</span>
            </button>
          </div>

          <ReportIssueTriggerButton onClick={() => setReportOpen(true)} />
        </div>
      </section>

      {/* Clickable Round Breakdown & Rarity Explorer */}
      <section className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26] p-4 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Match Breakdown</h2>
            <p className="text-xs text-[#94A3B8]">
              Click any round to inspect valid answers, rarity tiers, and points.
            </p>
          </div>
          <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
            {String(records.length).padStart(2, '0')} Rounds
          </span>
        </div>

        <div className="divide-y divide-[rgba(148,163,184,0.12)]">
          {records.map((rec) => {
            const promptText =
              rec.question.type === 'true_false'
                ? rec.question.statement
                : rec.question.type === 'club_trail' || rec.question.type === 'career_trail'
                ? `Mystery ${rec.question.category}: ${rec.question.answer}`
                : rec.question.prompt;

            const isExpanded = expandedRoundId === rec.question.id;
            const tier = rec.grade.rarityTier;

            return (
              <div key={rec.question.id} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => toggleRound(rec.question.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left rounded-lg px-2 py-2.5 sm:px-3 hover:bg-[#192232]/60 transition-colors cursor-pointer space-y-1.5 min-h-[44px]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                        <span className="font-mono tabular-nums text-[#CBD5E1]">
                          R0{rec.roundIndex + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ROUND_TYPE_LABELS[rec.question.type]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.question.topic}</span>
                        {tier && tier !== 'Timeout' && (
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${RARITY_TIER_STYLES[tier].badgeClass}`}
                          >
                            {tier}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-medium text-[#F8FAFC]">{promptText}</div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {rec.grade.isCorrect ? (
                        <Check className="h-4 w-4 text-emerald-400" />
                      ) : rec.grade.isPartial ? (
                        <span className="text-xs font-semibold text-amber-400">Partial</span>
                      ) : (
                        <X className="h-4 w-4 text-red-400" />
                      )}
                      <span className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
                        +{rec.grade.pointsEarned}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-[#94A3B8]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#64748B]" />
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-[#94A3B8]">
                    <span className="text-[#CBD5E1]">Your pick:</span> {rec.userAnswerLabel}
                    {tier && tier !== 'Timeout' && (
                      <span>
                        {' '}
                        · {rec.grade.distanceMeters}m ({tier})
                      </span>
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="pt-2 pb-1">
                    {rec.question.type === 'rare_call' ? (
                      <div className="space-y-3">
                        <p className="text-xs leading-relaxed text-[#94A3B8]">
                          {rec.grade.feedback}
                        </p>
                        <RareCallExplorer record={rec} />
                      </div>
                    ) : (
                      <div className="mt-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/85 p-4 space-y-2">
                        <div className="text-xs font-semibold text-[#A3E635]">
                          Answer: {rec.grade.canonicalAnswer}
                        </div>
                        <p className="text-xs leading-relaxed text-[#94A3B8]">
                          {rec.grade.feedback}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean GoalLine Matchday Footer Recap with Telegram Question Submission */}
      {bottomRecapAndFeedback}
      <DataDisclaimerNote className="text-center" />
      <AdSlot placement="post_match" format="banner" />
      {copiedToast}
      {copyFallbackModal}
      <ReportIssueModal
        isOpen={reportOpen}
        defaultType="bug"
        modeName={reportModeName}
        contextNote={`Full Time · ${totalScore}/${maxPossibleScore} pts`}
        onClose={() => setReportOpen(false)}
      />
    </main>
  );
};
