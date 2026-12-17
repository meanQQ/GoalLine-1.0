import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Clock, X } from 'lucide-react';
import type { GradeResponse, TrueFalseQuestion } from '../../types/game';

interface TrueFalseRoundProps {
  question: TrueFalseQuestion;
  grade: GradeResponse | null;
  isSubmitting: boolean;
  maxPoints?: number;
  timeLimitSeconds?: number | null;
  onSubmit: (
    submission: { choice: boolean | null; timedOut?: boolean },
    answerLabel: string,
  ) => void;
}

export const TrueFalseRound: React.FC<TrueFalseRoundProps> = ({
  question,
  grade,
  isSubmitting,
  maxPoints = 200,
  timeLimitSeconds = 30,
  onSubmit,
}) => {
  const hasTimer = typeof timeLimitSeconds === 'number' && timeLimitSeconds > 0;
  const effectiveDuration = hasTimer ? timeLimitSeconds : 30;
  const [picked, setPicked] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(effectiveDuration);
  const submittedRef = useRef(false);

  useEffect(() => {
    setPicked(null);
    setTimeLeft(effectiveDuration);
    submittedRef.current = false;
  }, [question.id, effectiveDuration]);

  const handlePick = useCallback(
    (choice: boolean) => {
      if (grade || isSubmitting || submittedRef.current) return;
      submittedRef.current = true;
      setPicked(choice);
      onSubmit({ choice, timedOut: false }, choice ? 'True' : 'False');
    },
    [grade, isSubmitting, onSubmit],
  );

  useEffect(() => {
    if (!hasTimer || grade || isSubmitting || submittedRef.current) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!submittedRef.current) {
            submittedRef.current = true;
            onSubmit({ choice: null, timedOut: true }, 'Time ran out');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [hasTimer, grade, isSubmitting, onSubmit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (grade || isSubmitting) return;
      if (e.key === 't' || e.key === 'T' || e.key === '1') {
        handlePick(true);
      } else if (e.key === 'f' || e.key === 'F' || e.key === '2') {
        handlePick(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [grade, isSubmitting, handlePick]);

  const timerPct = hasTimer
    ? Math.max(0, Math.min(100, (timeLeft / effectiveDuration) * 100))
    : 0;
  const isLowTime = hasTimer && !grade && timeLeft <= 10 && timeLeft > 5;
  const isCriticalTime = hasTimer && !grade && timeLeft <= 5;

  const getDecisionCardStyle = (btnValue: boolean) => {
    if (!grade) {
      return btnValue
        ? 'border-[#A3E635]/35 bg-[#0B0F17]/85 text-[#F8FAFC] hover:-translate-y-0.5 hover:border-[#A3E635] hover:bg-[#A3E635]/10 hover:shadow-[0_14px_30px_-14px_rgba(163,230,53,0.45)]'
        : 'border-rose-400/35 bg-[#0B0F17]/85 text-[#F8FAFC] hover:-translate-y-0.5 hover:border-rose-400 hover:bg-rose-500/10 hover:shadow-[0_14px_30px_-14px_rgba(251,113,133,0.4)]';
    }

    const isVerifiedAnswer = question.isTrue === btnValue;
    if (isVerifiedAnswer) {
      return btnValue
        ? 'border-[#A3E635] bg-[#A3E635]/14 text-[#F8FAFC] shadow-[0_0_28px_-10px_rgba(163,230,53,0.55)]'
        : 'border-rose-400 bg-rose-500/14 text-[#F8FAFC] shadow-[0_0_28px_-10px_rgba(251,113,133,0.5)]';
    }

    return 'border-[rgba(148,163,184,0.12)] bg-[#0B0F17]/45 text-[#64748B] opacity-35 scale-[0.985]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-[#94A3B8]">
        <span>True or False · {question.topic}</span>
        <div className="flex items-center gap-3">
          {hasTimer && (
            <div
              aria-label={`Decision timer: ${timeLeft} seconds remaining`}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-bold tabular-nums transition-colors ${
                grade
                  ? 'border-[rgba(148,163,184,0.16)] bg-[#0B0F17] text-[#64748B]'
                  : isCriticalTime
                    ? 'border-red-400/50 bg-red-500/15 text-red-300 animate-pulse'
                    : isLowTime
                      ? 'border-amber-400/45 bg-amber-500/12 text-amber-300'
                      : 'border-[#A3E635]/35 bg-[#0B0F17] text-[#A3E635]'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{grade ? 'Locked' : `${timeLeft}s`}</span>
            </div>
          )}
          <span className="font-mono tabular-nums text-[#CBD5E1]">{maxPoints} pts</span>
        </div>
      </div>

      {/* Centered Editorial Verdict Statement Card */}
      <div className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#0B0F17]/90 px-4 py-6 sm:px-10 sm:py-10 text-center">
        {/* Top Timer Bar integrated into the active prompt card */}
        {hasTimer && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-[#192232]"
          >
            <div
              className={`h-full transition-all duration-1000 linear ${
                grade
                  ? 'bg-[#334155]'
                  : isCriticalTime
                    ? 'bg-red-400'
                    : isLowTime
                      ? 'bg-amber-400'
                      : 'bg-[#A3E635]'
              }`}
              style={{ width: `${grade ? 0 : timerPct}%` }}
            />
          </div>
        )}

        {/* Horizontal Verdict Scan Line on Selection */}
        {grade && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent ${
              grade.isCorrect ? 'via-[#A3E635]/35' : 'via-rose-400/35'
            } to-transparent animate-verdict-scan`}
          />
        )}

        <div className="relative z-10 mx-auto max-w-2xl space-y-2.5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
            {grade
              ? question.isTrue
                ? 'Verdict · Fact Confirmed'
                : 'Verdict · Myth Exposed'
              : 'Fact Check'}
          </div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl leading-snug text-balance">
            “{question.statement}”
          </h2>
        </div>
      </div>

      {/* Wide Dual Decision Blocks: TRUE (Turf-Lime) vs FALSE (Coral/Red) */}
      <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
        {/* TRUE Block */}
        <button
          type="button"
          disabled={Boolean(grade) || isSubmitting}
          onClick={() => handlePick(true)}
          className={`relative overflow-hidden flex items-center justify-between rounded-xl border px-4 py-4 sm:px-5 sm:py-5 text-left transition-all duration-200 cursor-pointer disabled:cursor-default min-h-[76px] focus-visible:outline-2 focus-visible:outline-[#A3E635] ${getDecisionCardStyle(
            true,
          )}`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-0.5 bg-[#A3E635]/80"
          />
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#A3E635]/40 bg-[#A3E635]/15 text-[#A3E635] shrink-0">
              <Check className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display text-lg font-extrabold tracking-wide text-[#A3E635]">
                TRUE
              </div>
              <div className="text-xs text-[#CBD5E1]">Real football fact</div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            {grade && question.isTrue && (
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#A3E635]">
                Verified
              </span>
            )}
            {grade && picked === true && !question.isTrue && (
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-400">
                Your Pick
              </span>
            )}
            {!grade && <span className="hidden sm:inline font-mono text-xs text-[#94A3B8]">Key T</span>}
          </div>
        </button>

        {/* FALSE Block */}
        <button
          type="button"
          disabled={Boolean(grade) || isSubmitting}
          onClick={() => handlePick(false)}
          className={`relative overflow-hidden flex items-center justify-between rounded-xl border px-4 py-4 sm:px-5 sm:py-5 text-left transition-all duration-200 cursor-pointer disabled:cursor-default min-h-[76px] focus-visible:outline-2 focus-visible:outline-rose-400 ${getDecisionCardStyle(
            false,
          )}`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-0.5 bg-rose-400/80"
          />
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-300 shrink-0">
              <X className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display text-lg font-extrabold tracking-wide text-rose-300">
                FALSE
              </div>
              <div className="text-xs text-[#CBD5E1]">Myth or wrong</div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            {grade && !question.isTrue && (
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                Verified
              </span>
            )}
            {grade && picked === false && question.isTrue && (
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-400">
                Your Pick
              </span>
            )}
            {!grade && <span className="hidden sm:inline font-mono text-xs text-[#94A3B8]">Key F</span>}
          </div>
        </button>
      </div>

      {grade && (
        <div className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#0B0F17]/80 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {grade.isCorrect ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">
                    Correct · {question.isTrue ? 'Verified Fact' : 'Football Myth'}
                  </span>
                </>
              ) : (
                <>
                  <X className="h-4 w-4 text-rose-400" />
                  <span className="text-rose-400">
                    {picked === null ? 'Time ran out' : 'Missed'} · Actually{' '}
                    {question.isTrue ? 'True' : 'False'}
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
