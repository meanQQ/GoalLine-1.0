import React, { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { FootballIqQuestion, GradeResponse } from '../../types/game';

interface FootballIqRoundProps {
  question: FootballIqQuestion;
  grade: GradeResponse | null;
  isSubmitting: boolean;
  onSubmit: (submission: { chosenIndex: number }, answerLabel: string) => void;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const FootballIqRound: React.FC<FootballIqRoundProps> = ({
  question,
  grade,
  isSubmitting,
  onSubmit,
}) => {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  useEffect(() => {
    setPickedIndex(null);
  }, [question.id]);

  const handleSelect = useCallback(
    (idx: number) => {
      if (grade || isSubmitting || pickedIndex !== null) return;
      setPickedIndex(idx);
      onSubmit({ chosenIndex: idx }, question.options[idx] ?? `Option ${idx + 1}`);
    },
    [grade, isSubmitting, pickedIndex, onSubmit, question.options],
  );

  useEffect(() => {
    if (grade || isSubmitting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if (e.key === '1' || e.key === 'a' || e.key === 'A') handleSelect(0);
      else if (e.key === '2' || e.key === 'b' || e.key === 'B') handleSelect(1);
      else if (e.key === '3' || e.key === 'c' || e.key === 'C') handleSelect(2);
      else if (e.key === '4' || e.key === 'd' || e.key === 'D') handleSelect(3);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [grade, isSubmitting, handleSelect]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-[#94A3B8]">
          <span>Football IQ · {question.topic}</span>
          <span className="font-mono tabular-nums text-[#CBD5E1]">200 pts</span>
        </div>

        <h2 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] sm:text-2xl text-balance leading-snug">
          {question.prompt}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {question.options.map((option, idx) => {
          const isCorrectOption = idx === question.correctIndex;
          const isPicked = pickedIndex === idx;

          let cardClass =
            'border-[rgba(148,163,184,0.2)] bg-[#0B0F17]/90 text-[#F8FAFC] hover:-translate-y-0.5 hover:border-[#A3E635]/70 hover:bg-[#192232]/85';
          let keyClass =
            'border-[rgba(148,163,184,0.25)] bg-[#131A26] text-[#CBD5E1]';

          if (grade) {
            if (isCorrectOption) {
              cardClass =
                'border-emerald-400 bg-emerald-500/14 text-[#F8FAFC] shadow-[0_0_24px_-12px_rgba(52,211,153,0.55)]';
              keyClass = 'border-emerald-400 bg-emerald-400 text-[#0B0F17]';
            } else if (isPicked) {
              cardClass = 'border-rose-400/80 bg-rose-500/12 text-[#F8FAFC]';
              keyClass = 'border-rose-400 bg-rose-500/20 text-rose-200';
            } else {
              cardClass =
                'border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/45 text-[#64748B] opacity-45';
              keyClass = 'border-[rgba(148,163,184,0.15)] bg-[#0B0F17] text-[#64748B]';
            }
          }

          return (
            <button
              key={`${question.id}-${idx}`}
              type="button"
              disabled={Boolean(grade) || isSubmitting}
              onClick={() => handleSelect(idx)}
              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 rounded-xl border px-3.5 py-3.5 sm:px-4 sm:py-4 text-left transition-all duration-150 cursor-pointer disabled:cursor-default min-h-[60px] focus-visible:outline-2 focus-visible:outline-[#A3E635] ${cardClass}`}
            >
              <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${keyClass}`}
                >
                  {OPTION_KEYS[idx] ?? idx + 1}
                </span>
                <span className="font-display text-sm sm:text-base font-semibold leading-snug">
                  {option}
                </span>
              </div>

              {grade && isCorrectOption && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                  <Check className="h-4 w-4" />
                  <span>Correct</span>
                </span>
              )}
              {grade && isPicked && !isCorrectOption && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 shrink-0">
                  <X className="h-4 w-4" />
                  <span>Your Pick</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {grade && (
        <div className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {grade.isCorrect ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">
                    Spot On · {question.options[question.correctIndex]}
                  </span>
                </>
              ) : (
                <>
                  <X className="h-4 w-4 text-rose-400" />
                  <span className="text-rose-400">
                    Answer: {question.options[question.correctIndex]}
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
