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
  RareCallAnswerGroup,
  RareCallAnswerOption,
  RoundRecord,
} from '../types/game';
import { AdSlot } from './AdSlot';
import { DataDisclaimerNote } from './shared/DataDisclaimerNote';
import { getResolvedRareCallAnswers } from '../data/rareCallRuleEngine';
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
import {
  type PlayedPerformancePoint,
  buildPlayedPerformanceSeries,
  computeActualPerformanceSummary,
  fetchFreshPlayedPerformancesFromSupabase,
} from '../utils/matchPerformance';
import { RANK_LADDER } from '../data/modesCatalog';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  getRemainingFeedbackCooldownSec,
  submitQuestionSuggestion,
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
  onPlayAgain: (mode?: GameMode) => void;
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

const TIER_RANGE_LABELS: Record<PlayableRarityTier, string> = {
  GOAT: '99–100m',
  Worldie: '80–98m',
  Rare: '55–79m',
  'Squad Pick': '30–54m',
  'Tap-In': '0–29m',
};

interface QuizRatingMeta {
  grade: string;
  label: string;
  badgeClass: string;
  accentHex: string;
}

function computeQuizRating(score: number, maxScore: number): QuizRatingMeta {
  const ratio = maxScore > 0 ? Math.max(0, Math.min(1, score / maxScore)) : 0;
  if (ratio >= 0.92) {
    return {
      grade: 'S+',
      label: 'World Class',
      badgeClass: 'border-[#A3E635]/70 bg-[#A3E635]/18 text-[#A3E635] shadow-[0_0_24px_-8px_rgba(163,230,53,0.65)]',
      accentHex: '#A3E635',
    };
  }
  if (ratio >= 0.8) {
    return {
      grade: 'S',
      label: 'Elite Form',
      badgeClass: 'border-emerald-400/65 bg-emerald-500/15 text-emerald-300',
      accentHex: '#34D399',
    };
  }
  if (ratio >= 0.65) {
    return {
      grade: 'A',
      label: 'First Team',
      badgeClass: 'border-sky-400/60 bg-sky-500/15 text-sky-300',
      accentHex: '#38BDF8',
    };
  }
  if (ratio >= 0.45) {
    return {
      grade: 'B',
      label: 'Squad Level',
      badgeClass: 'border-amber-400/55 bg-amber-500/12 text-amber-300',
      accentHex: '#FBBF24',
    };
  }
  if (ratio >= 0.25) {
    return {
      grade: 'C',
      label: 'Developing',
      badgeClass: 'border-[rgba(148,163,184,0.35)] bg-[#192232] text-[#CBD5E1]',
      accentHex: '#CBD5E1',
    };
  }
  return {
    grade: 'D',
    label: 'Warm-Up',
    badgeClass: 'border-red-400/40 bg-red-500/10 text-red-300',
    accentHex: '#F87171',
  };
}

const RoundDetailPanel: React.FC<{ record: RoundRecord }> = ({ record }) => {
  const q = record.question;
  const g = record.grade;

  const statusLabel = g.isCorrect ? 'Correct' : g.isPartial ? 'Partial' : 'Missed';
  const statusClass = g.isCorrect
    ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300'
    : g.isPartial
      ? 'border-amber-400/40 bg-amber-500/12 text-amber-300'
      : 'border-red-400/40 bg-red-500/12 text-red-300';

  if (q.type === 'rare_call') {
    return (
      <div className="space-y-3">
        {g.feedback && <p className="text-xs leading-relaxed text-[#94A3B8]">{g.feedback}</p>}
        <RareCallExplorer record={record} />
      </div>
    );
  }

  return (
    <div className="mt-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/88 p-4 space-y-3.5">
      {/* User Answer vs Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#131A26] px-3.5 py-2.5 text-xs">
        <div className="space-y-0.5 min-w-0">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
            Your Submitted Answer
          </div>
          <div className="font-medium text-[#F8FAFC] break-words">{record.userAnswerLabel}</div>
        </div>
        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider shrink-0 ${statusClass}`}>
          {statusLabel}
        </span>
      </div>

      {/* Mode-specific grouped breakdown */}
      {q.type === 'chronology' && (
        <div className="space-y-2">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            Verified Timeline Order
          </div>
          <div className="space-y-1.5">
            {[...q.items]
              .sort((a, b) => a.year - b.year)
              .map((item, idx) => {
                const res = g.chronologyResults?.find((cr) => cr.id === item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      res?.isCorrectSpot
                        ? 'border-emerald-500/35 bg-emerald-500/8'
                        : 'border-[rgba(148,163,184,0.14)] bg-[#131A26]/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-[#A3E635] tabular-nums shrink-0">
                        {item.year}
                      </span>
                      <span className="text-[#F8FAFC] font-medium">
                        {idx + 1}. {item.label}
                      </span>
                    </div>
                    {res && (
                      <span className={`font-mono text-[10px] font-semibold ${res.isCorrectSpot ? 'text-emerald-300' : 'text-red-300'}`}>
                        {res.isCorrectSpot ? 'Spot On' : 'Misplaced'}
                      </span>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {q.type === 'football_iq' && (
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            All Options
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {q.options.map((opt, idx) => {
              const isCorrectOpt = idx === q.correctIndex;
              const isPicked = opt === record.userAnswerLabel;
              return (
                <div
                  key={`${q.id}-opt-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    isCorrectOpt
                      ? 'border-emerald-400/50 bg-emerald-500/12 text-emerald-200'
                      : isPicked
                        ? 'border-red-400/45 bg-red-500/10 text-red-200'
                        : 'border-[rgba(148,163,184,0.12)] bg-[#131A26]/60 text-[#94A3B8]'
                  }`}
                >
                  <span className="font-medium">{opt}</span>
                  {isCorrectOpt && <span className="font-mono text-[10px] font-bold text-emerald-300 shrink-0">ANSWER</span>}
                  {!isCorrectOpt && isPicked && <span className="font-mono text-[10px] font-bold text-red-300 shrink-0">PICKED</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {q.type === 'stat_comparison' && (
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
          {([
            { side: q.playerA, key: 'a' as const },
            { side: q.playerB, key: 'b' as const },
          ]).map(({ side, key }) => {
            const isWinner = q.winnerSide === key;
            return (
              <div
                key={key}
                className={`rounded-lg border px-3 py-2.5 flex items-center justify-between gap-2 ${
                  isWinner
                    ? 'border-emerald-400/45 bg-emerald-500/10'
                    : 'border-[rgba(148,163,184,0.14)] bg-[#131A26]/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#F8FAFC] truncate">{side.name}</div>
                  <div className="text-[11px] text-[#94A3B8] truncate">{side.team}</div>
                </div>
                <span className={`font-mono font-bold tabular-nums shrink-0 ${isWinner ? 'text-[#A3E635]' : 'text-[#CBD5E1]'}`}>
                  {side.displayValue}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {(q.type === 'club_trail' || q.type === 'career_trail') && (
        <div className="space-y-2">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            Clue Dossier · Answer: <span className="text-[#A3E635]">{q.answer}</span>
          </div>
          <div className="space-y-1.5">
            {q.clues.map((clue, idx) => (
              <div key={idx} className="flex items-start gap-2.5 rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#131A26]/70 px-3 py-2 text-xs">
                <span className="font-mono font-bold text-[#A3E635] shrink-0">0{idx + 1}</span>
                <span className="text-[#CBD5E1]">{clue}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {q.type === 'true_false' && (
        <div className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider border-[#A3E635]/35 bg-[#A3E635]/10 text-[#A3E635]">
          Verdict: {q.isTrue ? 'TRUE (Verified Fact)' : 'FALSE (Myth Exposed)'}
        </div>
      )}

      {g.feedback && (
        <p className="text-xs leading-relaxed text-[#94A3B8] pt-1 border-t border-[rgba(148,163,184,0.1)]">
          {g.feedback}
        </p>
      )}
    </div>
  );
};

function formatShortDate(iso: string, dateKey: string): string {
  const parsed = new Date(iso);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return dateKey.slice(5);
  }
  return 'Played';
}

const ActualPerformanceChart: React.FC<{
  mode: GameMode;
  records: RoundRecord[];
  cetDateKey: string;
  isDailyMatch: boolean;
  totalScore: number;
  maxPossibleScore: number;
}> = ({ mode, records, cetDateKey, isDailyMatch, totalScore, maxPossibleScore }) => {
  const targetMode: GameMode | 'daily_quiz' = isDailyMatch ? 'daily_quiz' : mode;
  const targetModeLabel = isDailyMatch ? 'Daily Quiz' : MODE_LABELS[mode];
  const [scope, setScope] = useState<'mode' | 'all'>('mode');
  const [remotePoints, setRemotePoints] = useState<PlayedPerformancePoint[]>([]);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      setHistoryVersion((v) => v + 1);
      void fetchFreshPlayedPerformancesFromSupabase().then((rows) => {
        if (!active) return;
        setRemotePoints(rows);
      });
    };

    refresh();

    if (typeof window !== 'undefined') {
      window.addEventListener('focus', refresh);
      window.addEventListener('online', refresh);
      window.addEventListener('storage', refresh);
      return () => {
        active = false;
        window.removeEventListener('focus', refresh);
        window.removeEventListener('online', refresh);
        window.removeEventListener('storage', refresh);
      };
    }
    return () => {
      active = false;
    };
  }, [targetMode, cetDateKey]);

  const points = useMemo(() => {
    void historyVersion;
    return buildPlayedPerformanceSeries({
      remotePoints,
      currentMatch:
        records.length > 0 && maxPossibleScore > 0
          ? {
              mode,
              isDailyMatch,
              dateKey: cetDateKey,
              score: totalScore,
              maxScore: maxPossibleScore,
              records,
              rank: rankForScore(totalScore, maxPossibleScore),
            }
          : null,
      scope,
      targetMode,
      maxPoints: 30,
    });
  }, [
    historyVersion,
    remotePoints,
    records,
    mode,
    isDailyMatch,
    cetDateKey,
    totalScore,
    maxPossibleScore,
    scope,
    targetMode,
  ]);

  const summary = useMemo(() => computeActualPerformanceSummary(points), [points]);

  const chartGeometry = useMemo(() => {
    const startX = 48;
    const endX = 668;
    const width = endX - startX;
    const topY = 26;
    const baseY = 128;
    const height = baseY - topY;

    const coords = points.map((pt, idx) => {
      const x =
        points.length === 1
          ? startX + width / 2
          : startX + (idx / (points.length - 1)) * width;
      const y = baseY - (pt.normalizedScore / 1000) * height;
      return { pt, x, y };
    });

    const linePath =
      coords.length >= 2
        ? coords
            .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
            .join(' ')
        : '';
    const areaPath =
      coords.length >= 2
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY} L ${coords[0].x.toFixed(1)} ${baseY} Z`
        : '';
    const avgY = baseY - (summary.avgNormalized / 1000) * height;

    return { startX, endX, topY, baseY, coords, linePath, areaPath, avgY };
  }, [points, summary.avgNormalized]);

  const activePoint = useMemo(() => {
    if (points.length === 0) return null;
    if (hoveredId) {
      return points.find((p) => p.id === hoveredId) ?? points[points.length - 1];
    }
    return points.find((p) => p.isCurrentMatch) ?? points[points.length - 1];
  }, [points, hoveredId]);

  const firstCoord = chartGeometry.coords[0];
  const lastCoord = chartGeometry.coords[chartGeometry.coords.length - 1];

  return (
    <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            Played Performances (0 – 1,000 pts)
          </span>
          <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
            {summary.count} {summary.count === 1 ? 'match' : 'matches'}
          </span>
        </div>

        <div
          className="inline-flex rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-0.5 text-[11px] font-medium"
          role="group"
          aria-label="Filter played performances"
        >
          <button
            type="button"
            onClick={() => setScope('mode')}
            className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
              scope === 'mode'
                ? 'bg-[#A3E635] text-[#0B0F17] font-semibold'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {targetModeLabel}
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
              scope === 'all'
                ? 'bg-[#A3E635] text-[#0B0F17] font-semibold'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            All Played
          </button>
        </div>
      </div>

      {/* Selected / Hovered Actual Match Readout */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#131A26]/70 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#CBD5E1]">
            <span className="font-semibold text-[#F8FAFC]">{activePoint.label}</span>
            <span aria-hidden="true" className="text-[#475569]">·</span>
            <span className="font-mono text-[#94A3B8] tabular-nums">
              {formatShortDate(activePoint.completedAt, activePoint.dateKey)}
            </span>
            {activePoint.isCurrentMatch && (
              <>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                  This Match
                </span>
              </>
            )}
          </div>
          <div className="font-mono tabular-nums text-[#CBD5E1]">
            <strong className="text-[#A3E635]">{activePoint.normalizedScore}</strong>
            <span className="text-[#64748B]"> / 1,000 pts</span>
            <span aria-hidden="true" className="mx-1.5 text-[#475569]">·</span>
            <span>
              {activePoint.correctCount}/{activePoint.totalRounds} correct
            </span>
          </div>
        </div>
      )}

      {points.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[rgba(148,163,184,0.18)] bg-[#131A26]/40 px-4 py-8 text-center text-xs text-[#94A3B8]">
          Complete a match to record your first actual played performance.
        </div>
      ) : (
        <svg
          viewBox="0 0 700 162"
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`Chronological chart of ${summary.count} completed ${scope === 'all' ? '' : `${targetModeLabel} `}matches. Actual average is ${summary.avgNormalized} out of 1,000 points and best score is ${summary.bestNormalized}.`}
        >
          <defs>
            <linearGradient id="actualPerfLimeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A3E635" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#A3E635" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-axis gridlines (0 – 1,000 actual points) */}
          {[0, 250, 500, 750, 1000].map((tick) => {
            const ty =
              chartGeometry.baseY -
              (tick / 1000) * (chartGeometry.baseY - chartGeometry.topY);
            return (
              <g key={tick}>
                <line
                  x1={chartGeometry.startX}
                  y1={ty}
                  x2={chartGeometry.endX}
                  y2={ty}
                  stroke={tick === 0 ? 'rgba(148,163,184,0.28)' : 'rgba(148,163,184,0.1)'}
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                  strokeWidth="1"
                />
                <text
                  x={chartGeometry.startX - 8}
                  y={ty + 3.5}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick === 1000 ? '1k' : tick}
                </text>
              </g>
            );
          })}

          {/* Historical actual average reference line (only when 2+ real matches played) */}
          {points.length >= 2 && (
            <g>
              <line
                x1={chartGeometry.startX}
                y1={chartGeometry.avgY}
                x2={chartGeometry.endX}
                y2={chartGeometry.avgY}
                stroke="rgba(148,163,184,0.38)"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
              <text
                x={chartGeometry.endX}
                y={Math.max(16, chartGeometry.avgY - 5)}
                textAnchor="end"
                fill="#94A3B8"
                fontSize="9"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                AVG {summary.avgNormalized}
              </text>
            </g>
          )}

          {/* Actual played series area & connecting line */}
          {chartGeometry.areaPath && (
            <path d={chartGeometry.areaPath} fill="url(#actualPerfLimeFill)" />
          )}
          {chartGeometry.linePath && (
            <path
              d={chartGeometry.linePath}
              fill="none"
              stroke="#A3E635"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Plotted actual match nodes */}
          {chartGeometry.coords.map(({ pt, x, y }) => {
            const isHighlighted = activePoint?.id === pt.id;
            const isCurrent = Boolean(pt.isCurrentMatch);
            return (
              <g
                key={pt.id}
                tabIndex={0}
                role="button"
                aria-label={`${pt.label} on ${formatShortDate(pt.completedAt, pt.dateKey)}: ${pt.normalizedScore} out of 1,000 points`}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setHoveredId(pt.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(pt.id)}
                onBlur={() => setHoveredId(null)}
              >
                <circle cx={x} cy={y} r="14" fill="transparent" />
                {(isHighlighted || isCurrent) && (
                  <circle
                    cx={x}
                    cy={y}
                    r={isHighlighted ? 9 : 7}
                    fill="#A3E635"
                    fillOpacity="0.24"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isHighlighted ? 5.2 : isCurrent ? 4.6 : 3.8}
                  fill={isCurrent || isHighlighted ? '#A3E635' : '#E2E8F0'}
                  stroke="#0B0F17"
                  strokeWidth="1.6"
                />
              </g>
            );
          })}

          {/* Chronological X-axis endpoint dates */}
          {firstCoord && (
            <text
              x={firstCoord.x}
              y="149"
              textAnchor={points.length === 1 ? 'middle' : 'start'}
              fill="#64748B"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {formatShortDate(firstCoord.pt.completedAt, firstCoord.pt.dateKey)}
            </text>
          )}
          {points.length >= 2 && lastCoord && (
            <text
              x={lastCoord.x}
              y="149"
              textAnchor="end"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {formatShortDate(lastCoord.pt.completedAt, lastCoord.pt.dateKey)}
            </text>
          )}
          {points.length === 1 && firstCoord && (
            <text
              x={firstCoord.x}
              y={Math.max(15, firstCoord.y - 12)}
              textAnchor="middle"
              fill="#A3E635"
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {firstCoord.pt.normalizedScore} pts
            </text>
          )}
        </svg>
      )}

      {/* Actual Recorded Summary Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(148,163,184,0.1)] pt-2.5 text-[11px] font-mono tabular-nums text-[#94A3B8]">
        <span>
          Recorded avg <strong className="text-[#E2E8F0]">{summary.avgNormalized}</strong> pts · Best{' '}
          <strong className="text-[#A3E635]">{summary.bestNormalized}</strong> pts
        </span>
        <span className="text-[#64748B]">
          {points.length === 1
            ? 'Play another match to build your timeline'
            : 'Completed matches · Chronological'}
        </span>
      </div>

      {/* Static Rank Scoring Thresholds */}
      <KrillionRankBrackets
        activeRank={rankForScore(totalScore, maxPossibleScore)}
        maxPossibleScore={maxPossibleScore}
      />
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
  const [activeGroupFilter, setActiveGroupFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  const rareQuestion = record.question.type === 'rare_call' ? record.question : null;
  const customGroups = rareQuestion?.groups;
  const hasCustomGroups = Boolean(customGroups && customGroups.length > 0);

  const resolvedPool: RareCallAnswerOption[] = useMemo(
    () => (rareQuestion ? getResolvedRareCallAnswers(rareQuestion) : []),
    [rareQuestion],
  );

  const displayGroups: RareCallAnswerGroup[] = useMemo(() => {
    if (!customGroups || customGroups.length === 0) return [];
    const seen = new Set<string>();
    const normalizeKey = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

    const groups: RareCallAnswerGroup[] = customGroups.map((g) => {
      const unique = g.answers.filter((a) => {
        const k = normalizeKey(a.name);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      return {
        ...g,
        answers: [...unique].sort((a, b) => b.distanceMeters - a.distanceMeters),
      };
    });

    const extraMatches = resolvedPool.filter((a) => !seen.has(normalizeKey(a.name)));
    if (extraMatches.length > 0) {
      groups.push({
        label: 'More Accepted Matches',
        description: 'Additional verified rule-engine & active dataset answers accepted in grading',
        answers: [...extraMatches].sort((a, b) => b.distanceMeters - a.distanceMeters),
      });
    }

    return groups;
  }, [customGroups, resolvedPool]);

  const validAnswers = rareQuestion ? rareQuestion.validAnswers : [];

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

  const filteredDisplayGroups = useMemo(() => {
    if (!hasCustomGroups) return [];
    const q = searchTerm.trim().toLowerCase();
    return displayGroups
      .filter((g) => activeGroupFilter === 'All' || g.label === activeGroupFilter)
      .map((g) => ({
        ...g,
        answers: q
          ? g.answers.filter(
              (ans) =>
                ans.name.toLowerCase().includes(q) ||
                Boolean(ans.note?.toLowerCase().includes(q)),
            )
          : g.answers,
      }))
      .filter((g) => g.answers.length > 0);
  }, [hasCustomGroups, displayGroups, activeGroupFilter, searchTerm]);

  if (!rareQuestion) return null;

  const userPickName = record.grade.matchedAnswer?.name ?? record.grade.canonicalAnswer;
  const userTier = record.grade.rarityTier;
  const totalCustomCount = displayGroups.reduce((sum, g) => sum + g.answers.length, 0);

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

      {rareQuestion.validationRule?.label && (
        <div className="text-[11px] font-mono text-[#94A3B8]">
          {rareQuestion.validationRule.label}
        </div>
      )}

      {/* Filter Pills */}
      {hasCustomGroups ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveGroupFilter('All')}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
              activeGroupFilter === 'All'
                ? 'border-[#A3E635]/70 bg-[#A3E635]/15 text-[#A3E635]'
                : 'border-[rgba(148,163,184,0.18)] bg-[#131A26] text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            All <span className="font-mono opacity-80">({totalCustomCount})</span>
          </button>

          {displayGroups.map((group) => (
            <button
              key={group.label}
              type="button"
              onClick={() => setActiveGroupFilter(group.label)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
                activeGroupFilter === group.label
                  ? 'border-[#A3E635]/70 bg-[#A3E635]/15 text-[#A3E635]'
                  : 'border-[rgba(148,163,184,0.18)] bg-[#131A26] text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {group.label}{' '}
              <span className="font-mono opacity-80">({group.answers.length})</span>
            </button>
          ))}
        </div>
      ) : (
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
      )}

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

      {/* Grouped Scrollable Valid Answers List */}
      <div className="max-h-96 overflow-y-auto rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#131A26]/70 divide-y divide-[rgba(148,163,184,0.12)]">
        {hasCustomGroups ? (
          filteredDisplayGroups.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-[#64748B]">
              No matching answers in this group.
            </div>
          ) : (
            filteredDisplayGroups.map((group) => (
              <div key={group.label}>
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-[#0B0F17]/95 backdrop-blur-sm border-b border-[rgba(148,163,184,0.12)] px-3.5 py-2">
                  <div className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
                    <span className="inline-flex items-center rounded border border-[#A3E635]/40 bg-[#A3E635]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A3E635] w-fit">
                      {group.label}
                    </span>
                    {group.description && (
                      <span className="text-[10px] text-[#94A3B8] truncate">
                        {group.description}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-[#64748B] tabular-nums shrink-0">
                    {group.answers.length} {group.answers.length === 1 ? 'option' : 'options'}
                  </span>
                </div>

                <div className="divide-y divide-[rgba(148,163,184,0.08)]">
                  {group.answers.map((pick) => {
                    const pts = getPointsForDistance(pick.distanceMeters);
                    const isUserPick =
                      record.grade.isCorrect &&
                      userPickName?.toLowerCase() === pick.name.toLowerCase();

                    return (
                      <div
                        key={pick.name}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 px-3.5 py-2.5 text-xs sm:text-sm ${
                          isUserPick ? 'bg-[#A3E635]/12 border-l-2 border-l-[#A3E635]' : ''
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

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono text-xs text-[#94A3B8] tabular-nums w-10 text-right">
                            {pick.distanceMeters}m
                          </span>
                          <span className="font-mono text-xs font-bold text-[#A3E635] tabular-nums w-14 text-right">
                            {pts} pts
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )
        ) : filteredAnswers.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-[#64748B]">
            No matching answers in this tier.
          </div>
        ) : (
          (activeFilter === 'All' ? RARITY_TIER_ORDER : [activeFilter]).map((groupTier) => {
            const groupItems = filteredAnswers.filter(
              (pick) => getRarityTierFromDistance(pick.distanceMeters) === groupTier,
            );
            if (groupItems.length === 0) return null;

            return (
              <div key={groupTier}>
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-[#0B0F17]/95 backdrop-blur-sm border-b border-[rgba(148,163,184,0.12)] px-3.5 py-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${RARITY_TIER_STYLES[groupTier].badgeClass}`}
                    >
                      {groupTier}
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                      {TIER_RANGE_LABELS[groupTier]}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                    {groupItems.length} {groupItems.length === 1 ? 'option' : 'options'}
                  </span>
                </div>

                <div className="divide-y divide-[rgba(148,163,184,0.08)]">
                  {groupItems.map((pick) => {
                    const pts = getPointsForDistance(pick.distanceMeters);
                    const isUserPick =
                      record.grade.isCorrect &&
                      userPickName?.toLowerCase() === pick.name.toLowerCase();

                    return (
                      <div
                        key={pick.name}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 px-3.5 py-2.5 text-xs sm:text-sm ${
                          isUserPick ? 'bg-[#A3E635]/12 border-l-2 border-l-[#A3E635]' : ''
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

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono text-xs text-[#94A3B8] tabular-nums w-10 text-right">
                            {pick.distanceMeters}m
                          </span>
                          <span className="font-mono text-xs font-bold text-[#A3E635] tabular-nums w-14 text-right">
                            {pts} pts
                          </span>
                        </div>
                      </div>
                    );
                  })}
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

  // Derive actual played mode from round records so header never displays a stale mode (e.g. "True or False" after Rare Call)
  const effectiveMode: GameMode = useMemo(() => {
    if (isDailyMatch) return mode;
    const distinctTypes = Array.from(new Set(records.map((r) => r.question.type)));
    if (distinctTypes.length === 1 && distinctTypes[0] in MODE_LABELS) {
      return distinctTypes[0] as GameMode;
    }
    return mode;
  }, [isDailyMatch, mode, records]);

  const effectiveModeLabel = isDailyMatch ? 'Daily Quiz' : MODE_LABELS[effectiveMode];
  const isDailySoloMode =
    !isDailyMatch && (effectiveMode === 'club_trail' || effectiveMode === 'career_trail');
  const displayDateKey = activeDateKey ?? cetDateKey;
  const isViewingPastArchive = isDailySoloMode && displayDateKey !== cetDateKey;
  const isRareCallMode = effectiveMode === 'rare_call' && !isDailyMatch;
  const quizRating = useMemo(
    () => computeQuizRating(totalScore, maxPossibleScore),
    [totalScore, maxPossibleScore],
  );
  const correctRoundCount = useMemo(
    () => records.filter((r) => r.grade.isCorrect).length,
    [records],
  );
  const avgRoundDistance = useMemo(() => {
    if (!isRareCallMode || records.length === 0) return 0;
    const sum = records.reduce(
      (acc, r) => acc + (r.grade.isCorrect ? r.grade.distanceMeters ?? 0 : 0),
      0,
    );
    return Math.round(sum / records.length);
  }, [isRareCallMode, records]);

  const [suggestModalOpen, setSuggestModalOpen] = useState(false);
  const [suggestionInput, setSuggestionInput] = useState('');
  const [suggestionNotes, setSuggestionNotes] = useState('');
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
    : (MODE_LABELS[effectiveMode] as ReportableModeName);

  useEffect(() => {
    if (suggestionCooldownSec <= 0) return;
    const timer = setInterval(() => {
      setSuggestionCooldownSec(getRemainingFeedbackCooldownSec());
    }, 1000);
    return () => clearInterval(timer);
  }, [suggestionCooldownSec]);

  useEffect(() => {
    if (!suggestModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSuggestModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [suggestModalOpen]);

  // Enter triggers primary action when not typing, viewing history, or reporting an error
  useEffect(() => {
    if (onBackToHistory || reportOpen || suggestModalOpen) return;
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
        onPlayAgain(effectiveMode);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPlayAgain, effectiveMode, onOpenArchive, onBackToHub, onBackToHistory, isDailyMatch, isDailySoloMode, reportOpen, suggestModalOpen]);

  const handleCopy = async () => {
    const modeSlug = normalizeShareModeSlug(effectiveMode, isDailyMatch);
    const shareUrl = buildCanonicalModeUrl(effectiveMode, { isDailyMatch });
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

    const text = formatShareableResult(effectiveMode, records, totalScore, maxPossibleScore, rank, {
      isDailyMatch,
      dateKey: displayDateKey,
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

    const trimmedNotes = suggestionNotes.trim();
    const combinedMessage = trimmedNotes
      ? `${trimmed}\n\nSample answers / notes: ${trimmedNotes}`
      : trimmed;

    const result = await submitQuestionSuggestion({
      message: combinedMessage,
      targetMode: isDailyMatch ? 'daily_quiz' : effectiveMode,
      context: isDailyMatch
        ? `Daily Quiz Full-Time Screen (${cetDateKey})`
        : `${effectiveModeLabel} Full-Time Screen`,
    });

    if (result.ok) {
      saveQuestionSuggestion(combinedMessage, isDailyMatch ? 'daily_quiz' : effectiveMode);
      setSuggestionInput('');
      setSuggestionNotes('');
      setSuggestionStatus('sent');
      setSuggestionFeedbackMsg('Sent! Thanks for helping expand GoalLine.');
      setSuggestionCooldownSec(getRemainingFeedbackCooldownSec());
    } else {
      setSuggestionStatus('error');
      setSuggestionFeedbackMsg(result.error);
      setSuggestionCooldownSec(getRemainingFeedbackCooldownSec());
    }
  };

  const handleSelectRating = (rating: number) => {
    setSelectedRating(rating);
    saveMatchRating(rating, effectiveMode, cetDateKey);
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

  const suggestQuestionModal = suggestModalOpen ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="suggest-question-modal-title"
      onClick={() => setSuggestModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[rgba(148,163,184,0.26)] bg-[#0B0F17] p-5 sm:p-6 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.95)] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A3E635]">
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>{effectiveModeLabel}</span>
            </div>
            <h2
              id="suggest-question-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
            >
              Suggest a Question
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Pitch a football prompt for future {effectiveModeLabel} decks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSuggestModalOpen(false)}
            aria-label="Close suggest question modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] text-[#94A3B8] hover:border-[#A3E635]/50 hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSuggestionSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="suggest-modal-prompt"
              className="flex items-center justify-between text-xs font-medium text-[#CBD5E1]"
            >
              <span>Question Prompt</span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {suggestionInput.length}/{FEEDBACK_MAX_CHARS}
              </span>
            </label>
            <textarea
              id="suggest-modal-prompt"
              autoFocus
              rows={3}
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
                isRareCallMode
                  ? 'e.g., Name a player who scored in both a Champions League final and World Cup final...'
                  : 'e.g., Trivia prompt, timeline sequence, or mystery player idea...'
              }
              className="w-full rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#131A26] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="suggest-modal-notes"
              className="text-xs font-medium text-[#CBD5E1]"
            >
              Sample Answers / Notes <span className="text-[#64748B]">(optional)</span>
            </label>
            <input
              id="suggest-modal-notes"
              type="text"
              maxLength={240}
              value={suggestionNotes}
              onChange={(e) => setSuggestionNotes(e.target.value)}
              placeholder="e.g., Messi, Zidane, Ronaldo Nazário..."
              className="w-full rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#A3E635] focus:outline-none min-h-[44px]"
            />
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

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[rgba(148,163,184,0.12)]">
            <button
              type="button"
              onClick={() => setSuggestModalOpen(false)}
              className="rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#131A26] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                suggestionStatus === 'sending' ||
                suggestionCooldownSec > 0 ||
                suggestionInput.trim().length < FEEDBACK_MIN_CHARS
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
            >
              {suggestionStatus === 'sending' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : suggestionCooldownSec > 0 ? (
                <>
                  <Clock className="h-4 w-4" />
                  <span>Wait {suggestionCooldownSec}s</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Submit Question</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  ) : null;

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

      {/* Bottom Row: Suggest Question Trigger + 1–5 Match Rating */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#94A3B8]">
            Got a great prompt for future {effectiveModeLabel} decks?
          </div>
          <button
            type="button"
            onClick={() => {
              setSuggestionStatus('idle');
              setSuggestionFeedbackMsg('');
              setSuggestModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#A3E635]/40 bg-[#0B0F17] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635]/12 transition-colors cursor-pointer min-h-[44px]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>Suggest Question</span>
          </button>
        </div>

        {/* 1–5 Match Rating Selector */}
        <div className="space-y-1.5 sm:text-right">
          <div className="text-xs font-medium text-[#94A3B8]">
            {selectedRating !== null
              ? `Match rated ${selectedRating}/5 — thanks!`
              : 'Rate this match (1–5)'}
          </div>
          <div
            role="group"
            aria-label="Rate this match from 1 to 5"
            className="flex flex-wrap items-center gap-2 sm:justify-end"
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
                <span className="font-semibold text-[#A3E635]">{effectiveModeLabel}</span>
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

            <div className="flex items-center gap-3.5 sm:gap-4">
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
              <div
                aria-label={`Quiz rating grade ${quizRating.grade}: ${quizRating.label}`}
                className={`inline-flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 min-w-[58px] shrink-0 ${quizRating.badgeClass}`}
              >
                <span className="font-display text-xl font-extrabold leading-none">{quizRating.grade}</span>
                <span className="font-mono text-[9px] uppercase tracking-wider mt-0.5 opacity-90">{quizRating.label.split(' ')[0]}</span>
              </div>
            </div>
          </div>

          {/* Compact Score Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/75 px-3.5 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">Accuracy</div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#F8FAFC] tabular-nums">
                {correctRoundCount}/{records.length}
              </div>
            </div>
            <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/75 px-3.5 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                Avg / Round
              </div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#CBD5E1] tabular-nums">
                {records.length > 0 ? Math.round(totalScore / records.length) : 0} pts
              </div>
            </div>
          </div>

          {/* Chronological Actual Played Performances Chart (Daily Quiz) */}
          {isDailyMatch && (
            <ActualPerformanceChart
              mode={effectiveMode}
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
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onBackToHub}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
                >
                  <Home className="h-4 w-4" />
                  <span>Back to Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSuggestionStatus('idle');
                    setSuggestionFeedbackMsg('');
                    setSuggestModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/40 bg-[#0B0F17] px-4 py-3 text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635]/12 transition-colors cursor-pointer min-h-[46px]"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  <span>Suggest Question</span>
                </button>
              </div>

              <ReportIssueTriggerButton onClick={() => setReportOpen(true)} />
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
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
                    onClick={() => onPlayAgain(effectiveMode)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Play Again</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#192232] px-4 py-3 text-sm font-medium text-[#F8FAFC] hover:border-[#A3E635]/60 transition-colors cursor-pointer min-h-[46px]"
                >
                  {copied ? <Check className="h-4 w-4 text-[#A3E635]" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Result'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSuggestionStatus('idle');
                    setSuggestionFeedbackMsg('');
                    setSuggestModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/40 bg-[#0B0F17] px-4 py-3 text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635]/12 transition-colors cursor-pointer min-h-[46px]"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  <span>Suggest Question</span>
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

        {/* Expandable / Clickable Question-by-Question Breakdown */}
        <section className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26] p-4 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Question-by-Question Breakdown
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Click any question to open its full answer breakdown and explanation.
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

              const isExpanded = expandedRoundId === rec.question.id;

              return (
                <div key={rec.question.id} className="py-2.5 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={() => toggleRound(rec.question.id)}
                    aria-expanded={isExpanded}
                    className="w-full text-left rounded-lg px-2 py-2.5 sm:px-3 hover:bg-[#192232]/60 transition-colors cursor-pointer space-y-1.5 min-h-[44px]"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0 flex-1">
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
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pt-0.5">
                        {rec.grade.isCorrect ? (
                          <Check className="h-4 w-4 text-emerald-400" />
                        ) : rec.grade.isPartial ? (
                          <span className="text-xs font-semibold text-amber-400">Partial</span>
                        ) : (
                          <X className="h-4 w-4 text-red-400" />
                        )}
                        <span
                          className={`font-mono text-sm font-bold tabular-nums min-w-[56px] text-right ${
                            rec.grade.pointsEarned > 0 ? 'text-[#A3E635]' : 'text-[#64748B]'
                          }`}
                        >
                          {rec.grade.pointsEarned > 0 ? `+${rec.grade.pointsEarned}` : '0'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-[#94A3B8]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#64748B]" />
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-[#94A3B8]">
                      <span className="text-[#CBD5E1]">Your answer:</span> {rec.userAnswerLabel}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="pt-1 pb-1">
                      <RoundDetailPanel record={rec} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Rating & Recap Strip */}
        {isDailyMatch && bottomRecapAndFeedback}
        <DataDisclaimerNote className="text-center" />
        {copiedToast}
        {copyFallbackModal}
        {suggestQuestionModal}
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
              <span className="font-semibold text-[#A3E635]">{effectiveModeLabel}</span>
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

          <div className="flex items-center gap-3.5 sm:gap-4">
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
            <div
              aria-label={`Quiz rating grade ${quizRating.grade}: ${quizRating.label}`}
              className={`inline-flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 min-w-[58px] shrink-0 ${quizRating.badgeClass}`}
            >
              <span className="font-display text-xl font-extrabold leading-none">{quizRating.grade}</span>
              <span className="font-mono text-[9px] uppercase tracking-wider mt-0.5 opacity-90">{quizRating.label.split(' ')[0]}</span>
            </div>
          </div>
        </div>

        {/* Krillion-Style Score Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/75 px-3.5 py-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">Accuracy</div>
            <div className="font-mono text-base sm:text-lg font-bold text-[#F8FAFC] tabular-nums">
              {correctRoundCount}/{records.length}
            </div>
          </div>
          <div className="rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/75 px-3.5 py-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">Avg Distance</div>
            <div className="font-mono text-base sm:text-lg font-bold text-[#CBD5E1] tabular-nums">
              {avgRoundDistance}m
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg border border-[rgba(148,163,184,0.14)] bg-[#0B0F17]/75 px-3.5 py-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">Avg / Round</div>
            <div className="font-mono text-base sm:text-lg font-bold text-[#A3E635] tabular-nums">
              {records.length > 0 ? Math.round(totalScore / records.length) : 0} pts
            </div>
          </div>
        </div>

        {/* Chronological Actual Played Performances Chart (Rare Call) */}
        <ActualPerformanceChart
          mode={effectiveMode}
          records={records}
          cetDateKey={cetDateKey}
          isDailyMatch={isDailyMatch}
          totalScore={totalScore}
          maxPossibleScore={maxPossibleScore}
        />

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onPlayAgain(effectiveMode)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-5 py-3 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[46px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#192232] px-4 py-3 text-sm font-medium text-[#F8FAFC] hover:border-[#A3E635]/60 transition-colors cursor-pointer min-h-[46px]"
            >
              {copied ? <Check className="h-4 w-4 text-[#A3E635]" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied!' : 'Copy Result'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSuggestionStatus('idle');
                setSuggestionFeedbackMsg('');
                setSuggestModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#A3E635]/40 bg-[#0B0F17] px-4 py-3 text-sm font-semibold text-[#A3E635] hover:bg-[#A3E635]/12 transition-colors cursor-pointer min-h-[46px]"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>Suggest Question</span>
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

      {/* Clickable Question-by-Question Breakdown & Grouped Rarity Explorer */}
      <section className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#131A26] p-4 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Question-by-Question Breakdown
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Click any round to inspect valid answers grouped by rarity tier, club/era notes, and points.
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
                          R{String(rec.roundIndex + 1).padStart(2, '0')}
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
                    <RoundDetailPanel record={rec} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean GoalLine Matchday Footer Recap with Rating */}
      {bottomRecapAndFeedback}
      <DataDisclaimerNote className="text-center" />
      <AdSlot placement="post_match" format="banner" />
      {copiedToast}
      {copyFallbackModal}
      {suggestQuestionModal}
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
