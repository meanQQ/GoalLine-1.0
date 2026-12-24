import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight, Flame } from 'lucide-react';
import type { GameMode, GradeResponse, MatchQuestion, RoundRecord } from '../types/game';
import { MODE_LABELS } from '../utils/storage';
import {
  ReportIssueModal,
  ReportIssueTriggerButton,
  type ReportableModeName,
} from './ReportIssueModal';
import { DataDisclaimerNote } from './shared/DataDisclaimerNote';

const ChronologyRound = lazy(() =>
  import('./rounds/ChronologyRound').then((m) => ({ default: m.ChronologyRound })),
);
const TrueFalseRound = lazy(() =>
  import('./rounds/TrueFalseRound').then((m) => ({ default: m.TrueFalseRound })),
);
const RareCallRound = lazy(() =>
  import('./rounds/RareCallRound').then((m) => ({ default: m.RareCallRound })),
);
const ClubTrailRound = lazy(() =>
  import('./rounds/ClubTrailRound').then((m) => ({ default: m.ClubTrailRound })),
);
const CareerTrailRound = lazy(() =>
  import('./rounds/CareerTrailRound').then((m) => ({ default: m.CareerTrailRound })),
);
const StatComparisonRound = lazy(() =>
  import('./rounds/StatComparisonRound').then((m) => ({ default: m.StatComparisonRound })),
);
const FootballIqRound = lazy(() =>
  import('./rounds/FootballIqRound').then((m) => ({ default: m.FootballIqRound })),
);

const DAILY_STAGE_LABELS: Record<MatchQuestion['type'], string> = {
  true_false: 'Stage 01 · Fact Check',
  football_iq: 'Stage 02 · Football IQ',
  stat_comparison: 'Stage 03 · Stat Duel',
  chronology: 'Stage 04 · Chronology',
  club_trail: 'Stage 05 · Mystery Dossier',
  career_trail: 'Stage 05 · Mystery Dossier',
  rare_call: 'Bonus · Rare Call',
};

interface MatchArenaProps {
  mode: GameMode;
  questions: MatchQuestion[];
  currentIndex: number;
  records: RoundRecord[];
  currentGrade: GradeResponse | null;
  runningScore: number;
  matchStreak: number;
  isDailyMatch?: boolean;
  cetDateKey?: string;
  notice?: string;
  onSubmitRound: (
    submission: Record<string, unknown>,
    answerLabel: string,
  ) => void;
  onNextRound: () => void;
  onOpenArchive?: () => void;
}

const RoundSkeleton: React.FC<{ fullScreen?: boolean }> = ({ fullScreen = false }) => (
  <div
    className={
      fullScreen
        ? 'flex min-h-[calc(100dvh-64px)] w-full items-center justify-center bg-[#060A11]'
        : 'flex min-h-[260px] w-full items-center justify-center'
    }
  >
    <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-[#94A3B8]">
      <span className="h-2 w-2 rounded-full bg-[#A3E635] animate-pulse" />
      <span>Loading Round...</span>
    </div>
  </div>
);

export const MatchArena: React.FC<MatchArenaProps> = ({
  mode,
  questions,
  currentIndex,
  records,
  currentGrade,
  runningScore,
  matchStreak,
  isDailyMatch = false,
  cetDateKey,
  notice,
  onSubmitRound,
  onNextRound,
  onOpenArchive,
}) => {
  const [reportOpen, setReportOpen] = useState(false);
  const activeQuestion = questions[currentIndex];
  const isLastRound = currentIndex === questions.length - 1;
  const resolvedActiveModeLabel =
    activeQuestion && activeQuestion.type in MODE_LABELS
      ? MODE_LABELS[activeQuestion.type as GameMode]
      : MODE_LABELS[mode];
  const activeReportModeName: ReportableModeName = isDailyMatch
    ? 'Daily Quiz'
    : (resolvedActiveModeLabel as ReportableModeName);

  // Enter advances to Next Round / Full-Time Summary once graded (for non-RareCall modes)
  useEffect(() => {
    if (!activeQuestion || activeQuestion.type === 'rare_call' || !currentGrade) return;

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
      onNextRound();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestion, currentGrade, onNextRound]);

  if (!activeQuestion) {
    return (
      <main className="mx-auto max-w-[680px] px-5 pb-20 pt-10">
        <section className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#131A26] p-6 text-center space-y-2">
          <h1 className="font-display text-lg font-bold text-[#F8FAFC]">
            Preparing Round
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Use the navigation bar above if this round does not appear automatically.
          </p>
        </section>
      </main>
    );
  }

  if (activeQuestion.type === 'rare_call') {
    return (
      <main className="w-full">
        <Suspense fallback={<RoundSkeleton fullScreen />}>
          <RareCallRound
            question={activeQuestion}
            grade={currentGrade}
            roundNumber={currentIndex + 1}
            totalRounds={questions.length}
            modeLabel={isDailyMatch ? 'Bonus · Rare Call' : MODE_LABELS.rare_call}
            isDailyMatch={isDailyMatch}
            records={records}
            runningScore={runningScore}
            matchStreak={matchStreak}
            notice={notice}
            isLastRound={isLastRound}
            onSubmit={onSubmitRound}
            onNextRound={onNextRound}
            onOpenArchive={!isDailyMatch ? onOpenArchive : undefined}
          />
        </Suspense>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[860px] px-3 pb-14 pt-3 sm:px-6 lg:px-8 sm:pb-20 sm:pt-10 space-y-4 sm:space-y-6">
      {/* Matchday Prime / Broadcast Match HUD */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#94A3B8]">
            <span className="font-mono text-sm font-bold text-[#F8FAFC] tabular-nums">
              {String(currentIndex + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
            {isDailyMatch ? (
              <>
                <span className="font-display font-semibold uppercase tracking-wide text-[#A3E635]">
                  Daily Quiz {cetDateKey ? `· ${cetDateKey} CET` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#CBD5E1]">{DAILY_STAGE_LABELS[activeQuestion.type]}</span>
              </>
            ) : (
              <span>{resolvedActiveModeLabel}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5 font-mono text-sm text-[#CBD5E1] tabular-nums">
              <Flame className="h-4 w-4 text-[#A3E635]" />
              <span>{matchStreak}</span>
            </div>

            <div className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
              {runningScore} pts
            </div>

            <ReportIssueTriggerButton
              compact
              reportOnly
              onClick={() => setReportOpen(true)}
            />
          </div>
        </div>

        {/* Multi-segment broadcast progress bar */}
        <div
          className="grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, questions.length)}, minmax(0, 1fr))` }}
          aria-label="Match progress"
        >
          {questions.map((q, idx) => {
            const pastRecord = records[idx];
            let barClass = 'bg-[#192232]';
            if (pastRecord) {
              barClass = pastRecord.grade.isCorrect
                ? 'bg-emerald-400 shadow-[0_0_10px_-2px_rgba(52,211,153,0.7)]'
                : pastRecord.grade.isPartial
                ? 'bg-amber-400'
                : 'bg-red-500/80';
            } else if (idx === currentIndex) {
              barClass = currentGrade
                ? currentGrade.isCorrect
                  ? 'bg-emerald-400 shadow-[0_0_10px_-2px_rgba(52,211,153,0.7)]'
                  : currentGrade.isPartial
                  ? 'bg-amber-400'
                  : 'bg-red-500/80'
                : 'bg-[#A3E635] shadow-[0_0_10px_-2px_rgba(163,230,53,0.65)]';
            }
            return (
              <div
                key={q.id}
                className={`h-1.5 rounded-full transition-all duration-300 ${barClass}`}
              />
            );
          })}
        </div>

        {!isDailyMatch && notice && <div className="text-xs text-[#94A3B8]">{notice}</div>}
      </div>

      {/* Active Round Card (Matchday Prime broadcast frame + horizontal slide-in per round) */}
      <section
        className={`relative overflow-hidden rounded-xl border bg-[#131A26] p-4 sm:p-8 transition-colors ${
          isDailyMatch
            ? 'border-[#A3E635]/35 shadow-[0_20px_50px_-24px_rgba(163,230,53,0.22)]'
            : 'border-[rgba(148,163,184,0.16)]'
        }`}
      >
        {isDailyMatch && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#A3E635] via-emerald-400 to-[#A3E635]/35"
          />
        )}

        <div key={activeQuestion.id} className="animate-round-slide-in">
          <Suspense fallback={<RoundSkeleton />}>
            {activeQuestion.type === 'chronology' && (
              <ChronologyRound
                key={activeQuestion.id}
                question={activeQuestion}
                grade={currentGrade}
                isSubmitting={false}
                onSubmit={onSubmitRound}
              />
            )}

            {activeQuestion.type === 'true_false' && (
              <TrueFalseRound
                key={activeQuestion.id}
                question={activeQuestion}
                grade={currentGrade}
                isSubmitting={false}
                maxPoints={mode === 'true_false' && !isDailyMatch ? 100 : 200}
                timeLimitSeconds={isDailyMatch ? null : 30}
                onSubmit={onSubmitRound}
              />
            )}

            {activeQuestion.type === 'football_iq' && (
              <FootballIqRound
                key={activeQuestion.id}
                question={activeQuestion}
                grade={currentGrade}
                isSubmitting={false}
                onSubmit={onSubmitRound}
              />
            )}

            {activeQuestion.type === 'stat_comparison' && (
              <StatComparisonRound
                key={activeQuestion.id}
                question={activeQuestion}
                grade={currentGrade}
                isSubmitting={false}
                onSubmit={onSubmitRound}
              />
            )}

            {activeQuestion.type === 'club_trail' && (
              <ClubTrailRound
                key={activeQuestion.id}
                question={activeQuestion}
                grade={currentGrade}
                isSubmitting={false}
                onSubmit={onSubmitRound}
              />
            )}

            {activeQuestion.type === 'career_trail' && (
              <CareerTrailRound
                key={activeQuestion.id}
                question={activeQuestion}
                grade={currentGrade}
                isSubmitting={false}
                onSubmit={onSubmitRound}
              />
            )}
          </Suspense>

          {currentGrade && (
            <div className="mt-6 pt-5 border-t border-[rgba(148,163,184,0.14)] flex justify-end">
              <button
                type="button"
                onClick={onNextRound}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#A3E635] px-6 py-3.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] transition-colors cursor-pointer min-h-[48px]"
              >
                <span>{isLastRound ? 'View Full-Time Summary' : 'Next Round'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      <DataDisclaimerNote className="text-center" />

      <ReportIssueModal
        isOpen={reportOpen}
        reportOnly
        modeName={activeReportModeName}
        onClose={() => setReportOpen(false)}
      />
    </main>
  );
};
