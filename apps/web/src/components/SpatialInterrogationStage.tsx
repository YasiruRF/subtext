"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  IntakeExtractionResult,
  MathematicalAudit,
  PosteriorHypothesis
} from "@subtext/engine";
import { MagneticAction, RollingDigits } from "./EditorialPrimitives";

interface SpatialInterrogationStageProps {
  intake: IntakeExtractionResult;
  answers: Record<string, string>;
  liveRanked: PosteriorHypothesis[];
  liveAudit: MathematicalAudit | null;
  loading: boolean;
  onSelectAnswer: (questionId: string, optionId: string) => void;
  onHoverVector: (vec: { x: number; y: number }) => void;
  onCompileVerdict: () => void;
  onAbort: () => void;
}

const QUADRANT_VECTORS: ReadonlyArray<{
  code: string;
  vec: { x: number; y: number };
}> = [
  { code: "NW // α", vec: { x: -0.92, y: 0.72 } },
  { code: "NE // β", vec: { x: 0.92, y: 0.72 } },
  { code: "SW // γ", vec: { x: -0.92, y: -0.72 } },
  { code: "SE // Ø", vec: { x: 0.92, y: -0.72 } }
];

export default function SpatialInterrogationStage({
  intake,
  answers,
  liveRanked,
  liveAudit,
  loading,
  onSelectAnswer,
  onHoverVector,
  onCompileVerdict,
  onAbort
}: SpatialInterrogationStageProps) {
  const [plateIdx, setPlateIdx] = useState(0);
  const totalPlates = intake.questions.length;
  const activeQuestion = intake.questions[plateIdx] ?? intake.questions[0];

  const answeredCount = intake.questions.filter((q) =>
    Boolean(answers[q.id])
  ).length;
  const allAnswered = answeredCount === totalPlates;

  const handleChooseOption = (qId: string, optId: string) => {
    onSelectAnswer(qId, optId);
    // Automatically advance to next unanswered plate after brief shutter beat
    if (plateIdx < totalPlates - 1) {
      window.setTimeout(() => {
        setPlateIdx((prev) => Math.min(totalPlates - 1, prev + 1));
      }, 240);
    }
  };

  if (!activeQuestion) return null;

  return (
    <div className="darkroom min-h-[calc(100vh-76px)] flex flex-col justify-between text-paper">
      {/* Top Specimen Intercept & Plate Selector Strip */}
      <div className="px-6 sm:px-12 py-5 hairline-b flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onAbort}
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50 hover:text-vermilion transition-colors"
          >
            ← ABORT INTERCEPT
          </button>
          <span className="text-paper/20">|</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-vermilion">
            SPECIMEN: &ldquo;{intake.extractedUtterance}&rdquo;
          </span>
        </div>

        {/* Plate Stepper Index */}
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="text-paper/45 uppercase tracking-[0.18em] mr-2">
            POLYGRAPH PLATE
          </span>
          {intake.questions.map((q, idx) => {
            const isDone = Boolean(answers[q.id]);
            const isCurrent = idx === plateIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setPlateIdx(idx)}
                className={`w-8 h-8 flex items-center justify-center transition-colors hairline-box ${
                  isCurrent
                    ? "bg-vermilion text-paper border-vermilion"
                    : isDone
                      ? "bg-paper/15 text-paper"
                      : "text-paper/40 hover:text-paper"
                }`}
              >
                0{idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Central Spatial Crosshair Stage (One Plate at a Time) */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 py-10 max-w-6xl w-full mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeQuestion.id}
            initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-10"
          >
            {/* Editorial Question Headline */}
            <div className="max-w-4xl space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-paper/50 flex items-center gap-3">
                <span className="text-vermilion">
                  PLATE 0{plateIdx + 1} / 0{totalPlates}
                </span>
                <span>•</span>
                <span>{activeQuestion.code}</span>
                <span>•</span>
                <span className="truncate">{activeQuestion.rationale}</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-5xl md:text-6xl leading-[1.04] tracking-[-0.015em] text-paper">
                {activeQuestion.question}
              </h2>
            </div>

            {/* 2x2 Architectural Crosshair Quadrant Matrix */}
            <div
              onMouseLeave={() => onHoverVector({ x: 0, y: 0 })}
              className="relative grid grid-cols-1 md:grid-cols-2 hairline-t hairline-l"
            >
              {/* Central Vermilion Optical Reticle Intersection */}
              <span
                aria-hidden="true"
                className="hidden md:flex pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 items-center justify-center font-mono text-sm text-vermilion z-20"
              >
                +
              </span>

              {activeQuestion.options.map((opt, oIdx) => {
                const quad = QUADRANT_VECTORS[oIdx] ?? QUADRANT_VECTORS[0]!;
                const selected = answers[activeQuestion.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onMouseEnter={() => onHoverVector(quad.vec)}
                    onClick={() => handleChooseOption(activeQuestion.id, opt.id)}
                    className={`group relative text-left p-6 sm:p-9 hairline-r hairline-b transition-colors duration-300 flex flex-col justify-between min-h-[155px] ${
                      selected
                        ? "bg-paper text-ink"
                        : "bg-carbon/45 hover:bg-paper/[0.06] text-paper"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full font-mono text-[10px] uppercase tracking-[0.2em]">
                      <span
                        className={
                          selected
                            ? "text-vermilion font-medium"
                            : "text-paper/45 group-hover:text-vermilion"
                        }
                      >
                        {quad.code}
                      </span>

                      {opt.isUnknownOption ? (
                        <span
                          className={
                            selected
                              ? "text-vermilion"
                              : "text-paper/40 group-hover:text-vermilion"
                          }
                        >
                          BLINDNESS PENALTY [−14%]
                        </span>
                      ) : selected ? (
                        <span className="text-ink font-medium">LOCKED ●</span>
                      ) : (
                        <span className="opacity-0 group-hover:opacity-70 transition-opacity">
                          SELECT VECTOR ↗
                        </span>
                      )}
                    </div>

                    <p
                      className={`font-serif text-2xl sm:text-3xl leading-[1.14] mt-4 ${
                        opt.isUnknownOption ? "italic opacity-80" : ""
                      }`}
                    >
                      {opt.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Develop Final Verdict CTA once all plates are locked */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper/55">
            {allAnswered
              ? "ALL POLYGRAPH VARIABLES LOCKED — READY TO DEVELOP MONOGRAPH"
              : `AWAITING ${totalPlates - answeredCount} REMAINING VARIABLE(S)`}
          </div>

          <MagneticAction
            variant="vermilion"
            disabled={!allAnswered || loading}
            onClick={onCompileVerdict}
          >
            {loading ? (
              <span>DEVELOPING X-RAY DOSSIER...</span>
            ) : (
              <>
                <span>DEVELOP VERDICT BROADSHEET</span>
                <span>↗</span>
              </>
            )}
          </MagneticAction>
        </div>
      </div>

      {/* Bottom Full-Bleed Live Proportional Bayesian Vector Strip */}
      <div className="hairline-t px-6 sm:px-12 py-4 bg-carbon/80 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-paper/50 mb-2.5">
          <span>LIVE POSTERIOR SIMPLEX // REAL-TIME BAYESIAN OSCILLATION</span>
          {liveAudit && (
            <span className="text-paper">
              ENTROPY:{" "}
              <RollingDigits
                value={liveAudit.shannonEntropyBits}
                decimals={2}
                suffix=" BITS"
              />{" "}
              • EST. CONFIDENCE:{" "}
              <RollingDigits
                value={liveAudit.confidenceScore}
                suffix="%"
                className="text-vermilion"
              />
            </span>
          )}
        </div>

        {/* Continuous Architectural Proportional Partition Bar */}
        <div className="w-full flex h-8 hairline-box overflow-hidden">
          {liveRanked.map((hyp, idx) => {
            const pct = Math.max(6, Math.round(hyp.finalPosterior * 100));
            return (
              <motion.div
                key={hyp.id}
                layout
                animate={{ width: `${pct}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 28 }}
                className={`h-full px-2.5 flex items-center justify-between font-mono text-[10px] overflow-hidden whitespace-nowrap ${
                  idx === 0
                    ? "bg-vermilion text-paper font-medium"
                    : "bg-transparent text-paper/65 hairline-l"
                }`}
              >
                <span className="truncate mr-1">{hyp.label}</span>
                <span>{Math.round(hyp.finalPosterior * 100)}%</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
