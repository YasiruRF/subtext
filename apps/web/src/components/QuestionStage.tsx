"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type {
  IntakeExtractionResult,
  MathematicalAudit,
  PosteriorHypothesis
} from "@subtext/engine";
import { Button, Counter } from "./LabPrimitives";

interface QuestionStageProps {
  intake: IntakeExtractionResult;
  answers: Record<string, string>;
  liveRanked: PosteriorHypothesis[];
  liveAudit: MathematicalAudit | null;
  loading: boolean;
  trace: ReactNode;
  onSelectAnswer: (questionId: string, optionId: string, isUnknown: boolean) => void;
  onCompileVerdict: () => void;
  onAbort: () => void;
}

export default function QuestionStage({
  intake,
  answers,
  liveRanked,
  liveAudit,
  loading,
  trace,
  onSelectAnswer,
  onCompileVerdict,
  onAbort
}: QuestionStageProps) {
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const advanceTimer = useRef<number>();
  const total = intake.questions.length;
  const question = intake.questions[idx] ?? intake.questions[0];
  const answeredCount = intake.questions.filter((q) => answers[q.id]).length;
  const allAnswered = answeredCount === total;

  const choose = (optionId: string, isUnknown: boolean) => {
    if (!question) return;
    onSelectAnswer(question.id, optionId, isUnknown);
    window.clearTimeout(advanceTimer.current);
    if (idx < total - 1) {
      advanceTimer.current = window.setTimeout(
        () => setIdx((i) => Math.min(total - 1, i + 1)),
        260
      );
    }
  };

  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  // Keyboard: 1-4 to answer, arrows to move, Enter to finish.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || !question) return;
      const n = Number(e.key);
      const opt = question.options[n - 1];
      if (opt) choose(opt.id, Boolean(opt.isUnknownOption));
      else if (e.key === "ArrowRight") setIdx((i) => Math.min(total - 1, i + 1));
      else if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
      else if (e.key === "Enter" && allAnswered && !loading) onCompileVerdict();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!question) return null;

  return (
    <div className="mx-auto grid max-w-[1400px] gap-8 px-4 pb-20 pt-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="quiet" className="-ml-2 px-2" onClick={onAbort}>
            <ArrowLeft size={16} strokeWidth={1.75} />
            Start over
          </Button>
          <p className="max-w-full truncate rounded-full border border-line px-4 py-1.5 text-sm text-fg-muted">
            She said <span className="text-fg">&ldquo;{intake.extractedUtterance}&rdquo;</span>
          </p>
        </div>

        <div className="mt-5 h-[120px] overflow-hidden rounded-surface border border-line bg-lab-sunk">
          {trace}
        </div>

        <div className="mt-8 flex gap-1.5" role="tablist" aria-label="Questions">
          {intake.questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              role="tab"
              aria-selected={i === idx}
              aria-label={`Question ${i + 1}${answers[q.id] ? ", answered" : ""}`}
              onClick={() => setIdx(i)}
              className="group flex-1 py-2"
            >
              <span
                className={`block h-1 rounded-full transition-colors ${
                  i === idx
                    ? "bg-signal"
                    : answers[q.id]
                      ? "bg-fg/50"
                      : "bg-fg/10 group-hover:bg-fg/25"
                }`}
              />
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={reduce ? false : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -28 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="mt-6"
          >
            <p className="text-sm text-fg-muted">
              Question {idx + 1} of {total}
            </p>
            <h2 className="mt-2 max-w-[30ch] text-3xl font-semibold leading-[1.1] tracking-tight md:text-4xl">
              {question.question}
            </h2>
            {question.rationale && (
              <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-fg-muted">
                {question.rationale}
              </p>
            )}

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {question.options.map((opt, oIdx) => {
                const selected = answers[question.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => choose(opt.id, Boolean(opt.isUnknownOption))}
                    className={`group flex min-h-[116px] flex-col justify-between gap-4 rounded-surface border p-5 text-left transition-[border-color,background-color,transform] duration-200 active:scale-[0.99] ${
                      selected
                        ? "border-signal bg-signal/10"
                        : opt.isUnknownOption
                          ? "border-dashed border-line-strong hover:bg-fg/[0.03]"
                          : "border-line bg-lab-raised hover:border-line-strong hover:bg-fg/[0.03]"
                    }`}
                  >
                    <span className="flex w-full items-center justify-between">
                      <kbd
                        className={`grid h-6 w-6 place-items-center rounded-full border font-mono text-[11px] ${
                          selected
                            ? "border-signal bg-signal text-lab"
                            : "border-line-strong text-fg-muted"
                        }`}
                      >
                        {selected ? <Check size={12} strokeWidth={2.5} /> : oIdx + 1}
                      </kbd>
                      {opt.isUnknownOption && (
                        <span className="text-xs text-fg-muted">Lowers confidence</span>
                      )}
                    </span>
                    <span className="text-lg leading-snug">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-fg-muted">
            {allAnswered
              ? "All answered. Press Enter or get the reading."
              : `${total - answeredCount} left. Keys 1 to ${question.options.length} answer.`}
          </p>
          <Button disabled={!allAnswered || loading} onClick={onCompileVerdict}>
            {loading ? "Reading the signal..." : "Get the reading"}
            {!loading && <ArrowRight size={16} strokeWidth={1.75} />}
          </Button>
        </div>
      </div>

      <aside className="self-start rounded-surface border border-line bg-lab-raised p-6 lg:sticky lg:top-24">
        <h3 className="text-sm font-medium text-fg-muted">Live odds</h3>
        {liveAudit && (
          <div className="mt-3 flex items-baseline gap-2">
            <Counter
              value={liveAudit.confidenceScore}
              className="text-5xl font-semibold tracking-tighter"
            />
            <span className="text-sm text-fg-muted">% confident</span>
          </div>
        )}

        <ul className="mt-6 space-y-5">
          {liveRanked.map((hyp, i) => {
            const pct = Math.round(hyp.finalPosterior * 100);
            return (
              <li key={hyp.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={i === 0 ? "text-fg" : "text-fg-muted"}>
                    {hyp.label}
                  </span>
                  <span className="font-mono tabular-nums text-fg">{pct}%</span>
                </div>
                <motion.div
                  className={`mt-2 h-[3px] origin-left rounded-full ${
                    i === 0 ? "bg-signal" : "bg-fg/35"
                  }`}
                  initial={false}
                  animate={{ width: `${Math.max(2, pct)}%` }}
                  transition={{ type: "spring", stiffness: 200, damping: 28 }}
                />
              </li>
            );
          })}
        </ul>

        {liveAudit && (
          <p className="mt-6 border-t border-line pt-4 font-mono text-xs text-fg-muted">
            Entropy {liveAudit.shannonEntropyBits.toFixed(2)} bits
          </p>
        )}
      </aside>
    </div>
  );
}
