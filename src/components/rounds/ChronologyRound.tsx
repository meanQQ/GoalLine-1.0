import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { ChronologyQuestion, GradeResponse } from '../../types/game';
import { soundFX } from '../../utils/sound';

interface ChronologyRoundProps {
  question: ChronologyQuestion;
  grade: GradeResponse | null;
  isSubmitting: boolean;
  onSubmit: (submission: { orderedIds: string[] }, answerLabel: string) => void;
}

export const ChronologyRound: React.FC<ChronologyRoundProps> = ({
  question,
  grade,
  isSubmitting,
  onSubmit,
}) => {
  const [orderedItems, setOrderedItems] = useState(question.items);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (grade || isSubmitting) return;
    if (toIndex < 0 || toIndex >= orderedItems.length) return;
    const next = [...orderedItems];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setOrderedItems(next);
    setSelectedIndex(null);
    soundFX.playTap();
  };

  const handleCardTap = (index: number) => {
    if (grade || isSubmitting) return;
    if (selectedIndex === null) {
      setSelectedIndex(index);
      soundFX.playTap();
      return;
    }
    if (selectedIndex === index) {
      setSelectedIndex(null);
      return;
    }
    const next = [...orderedItems];
    [next[selectedIndex], next[index]] = [next[index], next[selectedIndex]];
    setOrderedItems(next);
    setSelectedIndex(null);
    soundFX.playTap();
  };

  const handleConfirm = () => {
    if (grade || isSubmitting) return;
    const orderedIds = orderedItems.map((i) => i.id);
    const label = orderedItems.map((i) => i.label).join(' → ');
    onSubmit({ orderedIds }, label);
  };

  const resultMap = new Map(
    (grade?.chronologyResults ?? []).map((r) => [r.id, r]),
  );
  const correctSequence = [...question.items].sort((a, b) => a.year - b.year);
  const truePositionMap = new Map(
    correctSequence.map((item, idx) => [item.id, idx + 1]),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-[#94A3B8]">
          <span>Chronology · {question.topic}</span>
          <span className="font-mono tabular-nums text-[#CBD5E1]">Up to 200 pts</span>
        </div>
        <h2 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] sm:text-2xl leading-snug text-balance">
          {question.prompt}
        </h2>
        {!grade && (
          <p className="text-sm text-[#94A3B8]">
            Use the arrows or tap two cards to swap, earliest (top) to latest (bottom).
          </p>
        )}
      </div>

      {/* Sleek Horizontal Broadcast Timeline Rail */}
      <div
        aria-label="Broadcast timeline rail"
        className="relative overflow-hidden rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B0F17]/90 px-3.5 py-3 sm:px-5 sm:py-3.5"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
          <span className="shrink-0">Earliest</span>
          {selectedIndex !== null && !grade ? (
            <span className="text-center text-[#A3E635] font-semibold truncate">
              Slot 0{selectedIndex + 1} selected — tap target
            </span>
          ) : grade ? (
            <span className={`text-center font-semibold ${grade.isCorrect ? 'text-[#A3E635]' : 'text-amber-300'}`}>
              {grade.isCorrect ? 'Timeline Verified' : 'True Era Order'}
            </span>
          ) : (
            <span className="text-center text-[#64748B]">Era Sequence</span>
          )}
          <span className="shrink-0">Latest</span>
        </div>

        {/* Horizontal Guide Track + Era Ticks */}
        <div className="relative flex items-center justify-between px-2 py-1">
          {/* Base rail line */}
          <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 bg-[#192232]" />
          {/* Active turf-lime guide line */}
          <div
            className={`absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 transition-colors duration-300 ${
              grade
                ? grade.isCorrect
                  ? 'bg-[#A3E635]'
                  : 'bg-amber-400/65'
                : 'bg-[#A3E635]/45'
            }`}
          />

          {/* Subtle era tick marks between nodes */}
          <div className="pointer-events-none absolute left-10 right-10 top-1/2 -translate-y-1/2 flex justify-between opacity-35">
            {Array.from({ length: 13 }).map((_, tIdx) => (
              <span key={tIdx} className="h-2 w-px bg-[#94A3B8]" />
            ))}
          </div>

          {/* Crisp Horizontal Light Sweep on Valid Order */}
          {grade?.isCorrect && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#A3E635]/60 to-transparent blur-[2px] animate-timeline-sweep"
            />
          )}

          {/* 4 Timeline Slot Nodes */}
          {(grade && !grade.isCorrect ? correctSequence : orderedItems).map((item, idx) => {
            const gradedItem = resultMap.get(item.id);
            const isSelected = !grade && selectedIndex === idx;
            const nodeSpotLabel = `0${idx + 1}`;

            let nodeClass =
              'border-[rgba(148,163,184,0.35)] bg-[#131A26] text-[#E2E8F0]';
            if (grade) {
              nodeClass = gradedItem?.isCorrectSpot
                ? 'border-[#A3E635] bg-[#A3E635] text-[#0B0F17] shadow-[0_0_16px_-2px_rgba(163,230,53,0.65)]'
                : 'border-amber-400/75 bg-[#192232] text-amber-300 animate-spring-snap';
            } else if (isSelected) {
              nodeClass =
                'border-[#A3E635] bg-[#A3E635] text-[#0B0F17] scale-110 shadow-[0_0_14px_-2px_rgba(163,230,53,0.7)]';
            }

            return (
              <div key={item.id} className="relative z-10 flex flex-col items-center gap-1">
                <div
                  className={`flex h-7 sm:h-8 items-center justify-center rounded-full border font-mono text-xs font-bold tabular-nums transition-all duration-200 ${
                    grade ? 'min-w-[2.5rem] px-1.5 sm:min-w-[2.85rem] sm:px-2' : 'w-7 sm:w-8'
                  } ${nodeClass}`}
                >
                  {grade ? (
                    <span className="text-[10px] sm:text-[11px]">{item.year}</span>
                  ) : (
                    nodeSpotLabel
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Smoothly Shifting Event Slots */}
      <div className="space-y-2.5">
        {orderedItems.map((item, idx) => {
          const gradedItem = resultMap.get(item.id);
          const trueSpot = truePositionMap.get(item.id) ?? idx + 1;
          const isSelected = selectedIndex === idx;

          let borderClass = 'border-[rgba(148,163,184,0.16)] bg-[#192232]/70';
          if (grade && gradedItem) {
            borderClass = gradedItem.isCorrectSpot
              ? 'border-emerald-500/55 bg-emerald-500/10'
              : 'border-red-500/45 bg-red-500/10';
          } else if (isSelected) {
            borderClass =
              'border-[#A3E635] bg-[#192232] shadow-[0_0_22px_-10px_rgba(163,230,53,0.55)]';
          }

          return (
            <motion.div
              key={item.id}
              layout="position"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 rounded-xl border p-3 sm:p-4 transition-colors ${borderClass}`}
            >
              <button
                type="button"
                disabled={Boolean(grade) || isSubmitting}
                onClick={() => handleCardTap(idx)}
                className="flex flex-1 items-center gap-2.5 sm:gap-3.5 text-left cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[#A3E635] rounded-lg min-w-0 min-h-[44px]"
              >
                <span
                  className={`font-mono text-sm font-bold tabular-nums w-7 shrink-0 ${
                    isSelected ? 'text-[#A3E635]' : 'text-[#94A3B8]'
                  }`}
                >
                  0{idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-[#F8FAFC] leading-snug">{item.label}</div>
                  <div className="mt-0.5 text-xs text-[#94A3B8]">{item.detail}</div>
                </div>
              </button>

              {!grade ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || isSubmitting}
                    onClick={() => moveItem(idx, idx - 1)}
                    aria-label={`Move ${item.label} earlier`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] text-[#CBD5E1] hover:border-[#A3E635] hover:text-[#A3E635] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedItems.length - 1 || isSubmitting}
                    onClick={() => moveItem(idx, idx + 1)}
                    aria-label={`Move ${item.label} later`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0B0F17] text-[#CBD5E1] hover:border-[#A3E635] hover:text-[#A3E635] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-sm font-bold text-[#F8FAFC] tabular-nums">
                    {item.year}
                  </span>
                  {gradedItem?.isCorrectSpot ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <Check className="h-4 w-4" />
                      <span className="hidden sm:inline">Spot On</span>
                    </span>
                  ) : (
                    <span className="animate-spring-snap inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-400/12 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                      <X className="h-3.5 w-3.5 text-red-400" />
                      <span>True #0{trueSpot}</span>
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {!grade ? (
        <div className="pt-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-[#A3E635] px-6 py-3.5 text-sm font-bold text-[#0B0F17] hover:bg-[#84CC16] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
          >
            {isSubmitting ? 'Checking Timeline...' : 'Lock In Order'}
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[rgba(148,163,184,0.18)] bg-[#0B0F17]/80 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {grade.isCorrect ? (
                <span className="text-emerald-400">Exact Chronology</span>
              ) : grade.isPartial ? (
                <span className="text-amber-400">Partial Timeline Match</span>
              ) : (
                <span className="text-red-400">Timeline Missed</span>
              )}
            </div>
            <span className="font-mono text-sm font-bold text-[#A3E635] tabular-nums">
              +{grade.pointsEarned} pts
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#CBD5E1]">{grade.feedback}</p>
          {!grade.isCorrect && (
            <div className="animate-spring-snap pt-2 border-t border-[rgba(148,163,184,0.12)] text-xs text-[#94A3B8]">
              <span className="font-semibold text-[#CBD5E1]">Correct Order: </span>
              {correctSequence.map((c) => `${c.year} (${c.label})`).join(' · ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
