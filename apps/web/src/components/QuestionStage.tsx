"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type {
  IntakeExtractionResult,
  MathematicalAudit,
  PosteriorHypothesis
} from "@subtext/engine";
import { Button, Counter, Kbd, OptionRows, optionKeyIndex } from "./LabPrimitives";

interface QuestionStageProps {
  intake: IntakeExtractionResult;
  answers: Record<string, string>;
  liveRanked: PosteriorHypothesis[];
  liveAudit: MathematicalAudit | null;
  loading: boolean;
  onSelectAnswer: (questionId: string, optionId: string, isUnknown: boolean) => void;
  onHover: () => void;
  onCompileVerdict: () => void;
  onAbort: () => void;
}

export default function QuestionStage({
  intake,
  answers,
  liveRanked,
  liveAudit,
  loading,
  onSelectAnswer,
  onHover,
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

  const choose = (optionId: string) => {
    if (!question) return;
    const opt = question.options.find((o) => o.id === optionId);
    onSelectAnswer(question.id, optionId, Boolean(opt?.isUnknownOption));
    window.clearTimeout(advanceTimer.current);
    if (idx < total - 1) {
      advanceTimer.current = window.setTimeout(() => setIdx((i) => Math.min(total - 1, i + 1)), 420);
    }
  };

  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || !question || loading) return;
      const opt = question.options[optionKeyIndex(e)];
      if (opt) choose(opt.id);
      else if (e.key === "ArrowRight") setIdx((i) => Math.min(total - 1, i + 1));
      else if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
      else if (e.key === "Enter" && allAnswered) onCompileVerdict();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!question) return null;

  return (
    <div className="relative z-10 mx-auto grid min-h-[100dvh] max-w-[1400px] content-center gap-12 px-5 pb-20 pt-28 md:px-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-16">
      <div className="min-w-0">
        <p className="line-clamp-2 max-w-[70ch] text-base text-fg-muted">
          She said <span className="text-fg">&ldquo;{intake.extractedUtterance}&rdquo;</span>
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={reduce ? false : { opacity: 0, y: 40, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -30, filter: "blur(6px)" }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className="mt-6 max-w-[22ch] font-display text-[clamp(2rem,4.4vw,4rem)] font-semibold leading-[1] tracking-[-0.035em]">
              {question.question}
            </h2>
            {question.rationale && (
              <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-fg-muted md:text-lg">
                {question.rationale}
              </p>
            )}
            <div className="mt-10">
              <OptionRows
                options={question.options.map((o) => ({
                  id: o.id,
                  label: o.label,
                  note: o.isUnknownOption ? "Fog lowers confidence" : undefined
                }))}
                selectedId={answers[question.id]}
                onPick={choose}
                onHover={onHover}
                compact
              />
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Button
            variant="quiet"
            className="-ml-3 px-3"
            onClick={() => (idx > 0 ? setIdx(idx - 1) : onAbort())}
          >
            <ArrowLeft size={16} strokeWidth={1.75} /> {idx > 0 ? "Back" : "Start over"}
          </Button>
          <Button className="h-14 px-8 text-base" disabled={!allAnswered || loading} onClick={onCompileVerdict}>
            Issue the forecast <ArrowRight size={18} strokeWidth={1.75} />
          </Button>
          <span className="ml-2 hidden text-sm text-fg-muted sm:inline">
            {allAnswered ? (
              <>press <Kbd>Enter</Kbd></>
            ) : (
              <>
                {idx + 1} of {total}, press <Kbd>A</Kbd> to <Kbd>{"ABCDEFGH"[question.options.length - 1]}</Kbd>
              </>
            )}
          </span>
        </div>
      </div>

      <aside className="self-center lg:border-l lg:border-line lg:pl-8">
        <h3 className="text-sm text-fg-muted">Live forecast</h3>
        {liveAudit && (
          <p className="mt-2 font-display text-6xl font-semibold tracking-[-0.04em]">
            <Counter value={liveAudit.confidenceScore} />
            <span className="text-3xl text-fg-muted">%</span>
          </p>
        )}
        <ul className="mt-6 space-y-4">
          {liveRanked.map((hyp, i) => {
            const pct = Math.round(hyp.finalPosterior * 100);
            return (
              <li key={hyp.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={i === 0 ? "text-fg" : "text-fg-muted"}>{hyp.label}</span>
                  <span className="font-mono tabular-nums">{pct}%</span>
                </div>
                <motion.div
                  className={`mt-1.5 h-[2px] rounded-full ${i === 0 ? "bg-signal" : "bg-fg/30"}`}
                  initial={false}
                  animate={{ width: `${Math.max(2, pct)}%` }}
                  transition={{ type: "spring", stiffness: 160, damping: 24 }}
                />
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
