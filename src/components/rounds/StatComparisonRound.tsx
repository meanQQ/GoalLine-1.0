import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import type { GradeResponse, StatComparisonQuestion, StatComparisonSide } from '../../types/game';
import { ClubCrest } from '../shared/ClubCrest';

interface StatComparisonRoundProps {
  question: StatComparisonQuestion;
  grade: GradeResponse | null;
  isSubmitting: boolean;
  onSubmit: (submission: { chosenSide: 'a' | 'b' }, answerLabel: string) => void;
}

export const StatComparisonRound: React.FC<StatComparisonRoundProps> = ({
  question,
  grade,
  isSubmitting,
  onSubmit,
}) => {
  const [pickedSide, setPickedSide] = useState<'a' | 'b' | null>(null);

  useEffect(() => {
    setPickedSide(null);
  }, [question.id]);

  const handleSelectSide = useCallback(
    (side: 'a' | 'b') => {
      if (grade || isSubmitting || pickedSide !== null) return;
      setPickedSide(side);
      const chosenPlayer = side === 'a' ? question.playerA : question.playerB;
      onSubmit({ chosenSide: side }, chosenPlayer.name);
    },
    [grade, isSubmitting, pickedSide, onSubmit, question.playerA, question.playerB],
  );

  useEffect(() => {
    if (grade || isSubmitting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if (e.key === '1' || e.key === 'ArrowLeft') {
        handleSelectSide('a');
      } else if (e.key === '2' || e.key === 'ArrowRight') {
        handleSelectSide('b');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [grade, isSubmitting, handleSelectSide]);

  const renderPlayerCard = (player: StatComparisonSide, side: 'a' | 'b') => {
    const isWinner = question.winnerSide === side;
    const isPicked = pickedSide === side;

    let cardStyle =
      'border-[rgba(148,163,184,0.2)] bg-[#0B0F17]/90 hover:-translate-y-0.5 hover:border-[#A3E635]/75 hover:bg-[#192232]/85';
    if (grade) {
      if (isWinner) {
        cardStyle =
          'border-emerald-400 bg-emerald-500/14 shadow-[0_0_26px_-12px_rgba(52,211,153,0.55)]';
      } else if (isPicked) {
        cardStyle = 'border-rose-400/80 bg-rose-500/12';
      } else {
        cardStyle = 'border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/45 opacity-55';
      }
    }

    return (
      <button
        type="button"
        disabled={Boolean(grade) || isSubmitting}
        onClick={() => handleSelectSide(side)}
        className={`flex flex-col justify-between rounded-xl border p-4 sm:p-6 text-left transition-all duration-150 cursor-pointer disabled:cursor-default min-h-[140px] sm:min-h-[168px] focus-visible:outline-2 focus-visible:outline-[#A3E635] ${cardStyle}`}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {player.team && player.team !== 'Free Agent' ? (
                <ClubCrest
                  logoKey={player.team
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '')}
                  clubName={player.team}
                  size="md"
                />
              ) : (
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.22)] bg-[#131A26] font-mono text-xs font-bold text-[#94A3B8]">
                  FA
                </span>
              )}
              <div className="min-w-0">
                <div className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] leading-tight truncate">
                  {player.name}
                </div>
                <div className="mt-1 text-xs text-[#94A3B8] truncate">
                  {player.team} · {player.country} · {player.position}
                </div>
              </div>
            </div>

            <span className="hidden sm:inline font-mono text-xs font-semibold text-[#64748B] shrink-0">
              {side === 'a' ? 'Key 1' : 'Key 2'}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[rgba(148,163,184,0.14)] flex items-center justify-between gap-3">
          {grade ? (
            <>
              <span
                className={`font-mono text-xl font-extrabold tabular-nums ${
                  isWinner ? 'text-[#A3E635]' : 'text-[#CBD5E1]'
                }`}
              >
                {player.displayValue}
              </span>
              {isWinner ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                  <Check className="h-4 w-4" />
                  <span>Leader</span>
                </span>
              ) : isPicked ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300">
                  <X className="h-4 w-4" />
                  <span>Your Pick</span>
                </span>
              ) : (
                <span className="text-xs text-[#64748B]">Runner-up</span>
              )}
            </>
          ) : (
            <>
              <span className="text-xs font-medium text-[#94A3B8]">
                Pick {player.name.split(' ').slice(-1)[0]}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A3E635]">
                <span>Select</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </>
          )}
        </div>
      </button>
    );
  };

  const winningPlayer =
    question.winnerSide === 'a' ? question.playerA : question.playerB;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-[#94A3B8]">
          <span>Stat Comparison · {question.metricLabel}</span>
          <span className="font-mono tabular-nums text-[#CBD5E1]">200 pts</span>
        </div>

        <h2 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl text-balance leading-snug">
          {question.prompt}
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {renderPlayerCard(question.playerA, 'a')}
        {renderPlayerCard(question.playerB, 'b')}
      </div>

      {grade && (
        <div className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {grade.isCorrect ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">
                    Correct · {winningPlayer.name} ({winningPlayer.displayValue})
                  </span>
                </>
              ) : (
                <>
                  <X className="h-4 w-4 text-rose-400" />
                  <span className="text-rose-400">
                    Missed · {winningPlayer.name} leads ({winningPlayer.displayValue})
                  </span>
                </>
              )}
            </div>
            <span className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
              +{grade.pointsEarned} pts
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#CBD5E1]">{grade.feedback}</p>
        </div>
      )}
    </div>
  );
};
