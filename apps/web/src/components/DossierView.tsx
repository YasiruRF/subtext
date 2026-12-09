"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import type {
  EvidenceCategory,
  ForensicDossier,
  ThreatLevel
} from "@subtext/engine";
import {
  MagneticAction,
  RegistrationMark,
  RollingDigits
} from "./EditorialPrimitives";

interface DossierViewProps {
  dossier: ForensicDossier;
  initialVotes?: { accurate: number; partial: number; wrong: number };
  onReset?: () => void;
}

function getThreatDesignation(threat: ThreatLevel): {
  code: string;
  title: string;
  accentText: string;
} {
  switch (threat) {
    case "BENIGN_LITERAL":
      return {
        code: "CLASS IV // BENIGN LITERAL CONGRUENCE",
        title: "Zero Hidden Trap Detected",
        accentText: "text-ink"
      };
    case "LOW_AMBIGUITY":
      return {
        code: "CLASS III // LOW PRAGMATIC DIVERGENCE",
        title: "Mild Contextual Subtext",
        accentText: "text-ink"
      };
    case "ELEVATED_IMPLICATURE":
      return {
        code: "CLASS II // ELEVATED GRICEAN IMPLICATURE",
        title: "Indirect Relational Signal Active",
        accentText: "text-vermilion"
      };
    case "CRITICAL_DIVERGENCE":
      return {
        code: "CLASS I // CRITICAL SUBTEXT DIVERGENCE",
        title: "Severe Literal-to-Latent Inversion",
        accentText: "text-vermilion"
      };
  }
}

export default function DossierView({
  dossier,
  initialVotes = { accurate: 0, partial: 0, wrong: 0 },
  onReset
}: DossierViewProps) {
  const peelRef = useRef<HTMLDivElement>(null);
  const [loupe, setLoupe] = useState({ x: 50, y: 50, active: false });
  const [fullXrayLocked, setFullXrayLocked] = useState(false);

  const [activeTab, setActiveTab] = useState<"all" | EvidenceCategory>("all");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedScriptIdx, setCopiedScriptIdx] = useState<number | null>(null);
  const [votes, setVotes] = useState(initialVotes);
  const [hasVoted, setHasVoted] = useState(false);

  const designation = getThreatDesignation(dossier.audit.threatLevel);

  const filteredEvidence =
    activeTab === "all"
      ? dossier.evidence
      : dossier.evidence.filter((e) => e.category === activeTab);

  const handlePeelMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!peelRef.current) return;
    const rect = peelRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    setLoupe({ x: xPct, y: yPct, active: true });
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/case/${dossier.caseId}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2400);
  };

  const handleCopyScript = async (script: string, idx: number) => {
    await navigator.clipboard.writeText(script);
    setCopiedScriptIdx(idx);
    setTimeout(() => setCopiedScriptIdx(null), 2000);
  };

  const handlePeerVote = async (vote: "accurate" | "partial" | "wrong") => {
    if (hasVoted) return;
    setHasVoted(true);
    setVotes((prev) => ({ ...prev, [vote]: prev[vote] + 1 }));
    try {
      const res = await fetch(`/api/cases/${dossier.caseId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vote })
      });
      if (res.ok) {
        const json = (await res.json()) as {
          votes?: { accurate: number; partial: number; wrong: number };
        };
        if (json.votes) setVotes(json.votes);
      }
    } catch {
      // Optimistic count preserved
    }
  };

  const clipRadius = fullXrayLocked ? "150%" : loupe.active ? "175px" : "0px";

  return (
    <article className="text-ink pb-20">
      {/* Top Monograph Issue Strip */}
      <div className="px-6 sm:px-12 py-4 hairline-b flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-vermilion font-medium">{dossier.caseId}</span>
          <span className="opacity-30">/</span>
          <span className={designation.accentText}>{designation.code}</span>
          <span className="opacity-30 hidden sm:inline">/</span>
          <span className="text-ink-muted hidden sm:inline">
            ENGINE: {dossier.modelsConsulted.join(" + ")}
          </span>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="hover:text-vermilion transition-colors"
          >
            {copiedLink ? "[ PERMALINK COPIED ✓ ]" : "[ SHARE CASE FILE ↗ ]"}
          </button>

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-vermilion hover:underline"
            >
              [ NEW INTERCEPT + ]
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* HERO: INTERACTIVE X-RAY SUBTEXT PEEL STAGE                            */}
      {/* ===================================================================== */}
      <section
        ref={peelRef}
        onMouseMove={handlePeelMove}
        onMouseLeave={() => setLoupe((p) => ({ ...p, active: false }))}
        onClick={() => setFullXrayLocked((v) => !v)}
        className="relative hairline-b cursor-crosshair select-none overflow-hidden"
      >
        {/* Layer A: Surface Archival Paper (What She Literally Said) */}
        <div className="px-6 sm:px-12 py-14 sm:py-20 min-h-[340px] sm:min-h-[410px] flex flex-col justify-between bg-paper/75">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-ink-muted">
            <span>FIG. 01 // SURFACE LEXICAL UTTERANCE (SWEEP CURSOR TO X-RAY PEEL)</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setFullXrayLocked((v) => !v);
              }}
              className="px-2.5 py-1 hairline-box hover:bg-ink hover:text-paper transition-colors"
            >
              {fullXrayLocked ? "RESTORE SURFACE LAYER" : "LOCK FULL X-RAY"}
            </button>
          </div>

          <div className="my-8 max-w-5xl">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-2">
              WHAT SHE SAID:
            </div>
            <h1 className="font-serif italic text-5xl sm:text-7xl md:text-8xl leading-[0.95] tracking-[-0.02em] text-ink">
              &ldquo;{dossier.extractedUtterance}&rdquo;
            </h1>
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            <span>CLICK OR HOVER ANYWHERE ON SPECIMEN TO EXPOSE LATENT MEANING</span>
            <RegistrationMark />
          </div>
        </div>

        {/* Layer B: Darkroom Carbon X-Ray Subtext Layer (Clipped by Optical Loupe) */}
        <div
          style={{
            clipPath: `circle(${clipRadius} at ${loupe.x}% ${loupe.y}%)`,
            transition: fullXrayLocked
              ? "clip-path 520ms cubic-bezier(0.16, 1, 0.3, 1)"
              : "clip-path 75ms linear"
          }}
          className="pointer-events-none absolute inset-0 px-6 sm:px-12 py-14 sm:py-20 min-h-[340px] sm:min-h-[410px] flex flex-col justify-between bg-carbon text-paper"
        >
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-vermilion">
            <span>X-RAY SUBTEXT LAYER // {dossier.winningHypothesis.label}</span>
            <span>P = {(dossier.winningHypothesis.finalPosterior * 100).toFixed(1)}%</span>
          </div>

          <div className="my-8 max-w-5xl">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-vermilion mb-2">
              WHAT SHE ACTUALLY MEANT:
            </div>
            <p className="font-serif text-3xl sm:text-5xl md:text-6xl leading-[1.04] tracking-[-0.015em] text-paper">
              {dossier.executiveTranslation}
            </p>
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-paper/50">
            <span>CONFIDENCE LOCKED AT {dossier.audit.confidenceScore}%</span>
            <span className="text-vermilion">+</span>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* EDITORIAL TRANSCRIPT & DECODED TRANSLATION LEDGER (ALWAYS READABLE)   */}
      {/* ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 hairline-b">
        <div className="lg:col-span-5 px-6 sm:px-12 py-10 hairline-b lg:border-b-0 lg:hairline-r flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-3">
              01 / FIELD NARRATIVE SUBMITTED
            </div>
            <p className="font-serif text-2xl leading-[1.28] text-ink/90">
              {dossier.rawNarrative}
            </p>
          </div>

          {dossier.detectedSignals.length > 0 && (
            <div className="mt-8 pt-5 hairline-t">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-2.5">
                DETECTED PRAGMATIC MARKERS
              </div>
              <div className="flex flex-wrap gap-2">
                {dossier.detectedSignals.map((sig) => (
                  <span
                    key={sig.id}
                    title={sig.academicBasis}
                    className="px-2.5 py-1 hairline-box font-mono text-[10px] uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper transition-colors cursor-help"
                  >
                    {sig.code} // {sig.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 px-6 sm:px-12 py-10 space-y-6 bg-paper-deep/35">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-vermilion">
              02 / DECODED PRAGMATIC TRANSLATION
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              {dossier.winningHypothesis.code}
            </span>
          </div>

          <blockquote className="font-serif text-3xl sm:text-5xl leading-[1.08] text-ink">
            {dossier.executiveTranslation}
          </blockquote>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 hairline-t text-sm leading-relaxed text-ink/80">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-1.5">
                FORENSIC LINGUISTIC MECHANICS
              </div>
              <p>{dossier.clinicalAnalysis}</p>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-vermilion mb-1.5">
                MALE SUBJECT STANDING &amp; BLINDNESS AUDIT
              </div>
              <p>{dossier.situationalDiagnosis}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ARCHITECTURAL CONFIDENCE & BAYESIAN SIMPLEX DRAFTING                  */}
      {/* ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 hairline-b">
        {/* Colossal Syne Display Confidence Figure */}
        <div className="lg:col-span-5 px-6 sm:px-12 py-12 hairline-b lg:border-b-0 lg:hairline-r flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              03 / DETERMINISTIC CONFIDENCE INDEX
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <RollingDigits
                value={dossier.audit.confidenceScore}
                className="font-display font-extrabold text-7xl sm:text-8xl md:text-9xl leading-[0.85] tracking-[-0.04em] text-ink"
              />
              <span className="font-serif italic text-4xl sm:text-5xl text-vermilion">
                %
              </span>
            </div>

            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted mt-3">
              {designation.title}
            </p>
          </div>

          {/* 4-Cell Swiss Calculus Audit Grid */}
          <div className="grid grid-cols-2 hairline-t hairline-l mt-10 font-mono">
            <div className="p-3.5 hairline-r hairline-b">
              <div className="text-[9px] uppercase tracking-[0.18em] text-ink-muted">
                SHANNON ENTROPY
              </div>
              <div className="text-base font-medium mt-1">
                {dossier.audit.shannonEntropyBits.toFixed(2)} /{" "}
                {dossier.audit.maxPossibleEntropyBits.toFixed(2)}b
              </div>
            </div>

            <div className="p-3.5 hairline-r hairline-b">
              <div className="text-[9px] uppercase tracking-[0.18em] text-ink-muted">
                DOMINANCE Δ(H₁−H₂)
              </div>
              <div className="text-base font-medium mt-1">
                +{(dossier.audit.dominanceMargin * 100).toFixed(1)}%
              </div>
            </div>

            <div className="p-3.5 hairline-r hairline-b">
              <div className="text-[9px] uppercase tracking-[0.18em] text-ink-muted">
                AWARENESS FACTOR
              </div>
              <div className="text-base font-medium mt-1">
                ×{dossier.audit.situationalAwarenessFactor.toFixed(2)}{" "}
                <span className="text-[10px] text-vermilion">
                  ({dossier.audit.unknownAnswersCount} UNK)
                </span>
              </div>
            </div>

            <div className="p-3.5 hairline-r hairline-b">
              <div className="text-[9px] uppercase tracking-[0.18em] text-ink-muted">
                MEME HYPERBOLE CUT
              </div>
              <div className="text-base font-medium mt-1">
                0.35× (−65%)
              </div>
            </div>
          </div>
        </div>

        {/* Ranked Bayesian Hypothesis Ruler Table */}
        <div className="lg:col-span-7 px-6 sm:px-12 py-12">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-6">
            <span>04 / BAYESIAN POSTERIOR DISTRIBUTION</span>
            <span>∑ P(Hᵢ | E) = 1.000</span>
          </div>

          <div className="hairline-t">
            {dossier.rankedHypotheses.map((hyp, idx) => {
              const pct = Math.round(hyp.finalPosterior * 100);
              const delta = Math.round(hyp.deltaFromPrior * 100);
              return (
                <div key={hyp.id} className="py-5 hairline-b space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] text-ink-muted">
                        0{idx + 1}
                      </span>
                      <h3 className="font-serif text-2xl sm:text-3xl leading-none">
                        {hyp.label}
                      </h3>
                      {hyp.isLiteralBaseline && (
                        <span className="font-mono text-[9px] uppercase tracking-[0.16em] px-2 py-0.5 hairline-box text-ink-muted">
                          LITERAL BASELINE
                        </span>
                      )}
                    </div>

                    <div className="font-mono text-sm">
                      <span
                        className={`font-medium ${
                          idx === 0 ? "text-vermilion" : "text-ink"
                        }`}
                      >
                        {pct}%
                      </span>
                      <span className="text-xs text-ink-muted ml-2">
                        ({delta >= 0 ? `+${delta}%` : `${delta}%`} vs prior)
                      </span>
                    </div>
                  </div>

                  {/* Architectural 1px Drafting Bar */}
                  <div className="w-full h-[5px] bg-ink/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.max(2, pct)}%` }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.9,
                        delay: idx * 0.07,
                        ease: [0.16, 1, 0.3, 1]
                      }}
                      className={`h-full ${
                        idx === 0 ? "bg-vermilion" : "bg-ink"
                      }`}
                    />
                  </div>

                  <p className="text-xs text-ink-muted leading-relaxed">
                    {hyp.decodedMeaning}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TACTICAL RESPONSE PROTOCOLS (HOVER-INVERTING SWISS LEDGER ROWS)       */}
      {/* ===================================================================== */}
      <section className="hairline-b">
        <div className="px-6 sm:px-12 py-6 hairline-b flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
          <span>05 / TACTICAL RESPONSE PROTOCOLS &amp; SURVIVAL CALCULUS</span>
          <span>CLICK OPTIMAL ROW TO COPY SCRIPT</span>
        </div>

        <div>
          {dossier.tacticalProtocols.map((prot, idx) => {
            const isFatal = prot.classification === "FATAL_ERROR_AVOID";
            const tag = isFatal
              ? "PROHIBITED // FATAL ERROR"
              : prot.classification === "OPTIMAL_RESPONSE"
                ? "PROTOCOL α // OPTIMAL DEPLOYMENT"
                : "PROTOCOL β // CALIBRATION PROBE";

            return (
              <div
                key={idx}
                onClick={() => {
                  if (!isFatal) void handleCopyScript(prot.script, idx);
                }}
                className={`group grid grid-cols-1 lg:grid-cols-12 hairline-b px-6 sm:px-12 py-8 transition-colors duration-300 ${
                  isFatal
                    ? "bg-vermilion/[0.05] hover:bg-vermilion hover:text-paper"
                    : "hover:bg-ink hover:text-paper cursor-pointer"
                }`}
              >
                <div className="lg:col-span-3 flex flex-col justify-between pr-4">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.18em] ${
                      isFatal
                        ? "text-vermilion group-hover:text-paper"
                        : "text-ink-muted group-hover:text-paper/70"
                    }`}
                  >
                    {tag}
                  </span>

                  <div className="mt-3 lg:mt-6">
                    <span className="font-display font-bold text-4xl sm:text-5xl leading-none">
                      {prot.survivalProbability}%
                    </span>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.18em] opacity-60 mt-1">
                      SURVIVAL PROBABILITY
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-6 mt-4 lg:mt-0 pr-6 flex items-center">
                  <p className="font-serif text-2xl sm:text-3xl leading-[1.18]">
                    {prot.script}
                  </p>
                </div>

                <div className="lg:col-span-3 mt-4 lg:mt-0 flex flex-col justify-between items-start lg:items-end text-left lg:text-right">
                  <p className="text-xs opacity-75 leading-relaxed">
                    {prot.predictedOutcome}
                  </p>
                  {!isFatal && (
                    <span className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-vermilion group-hover:text-paper">
                      {copiedScriptIdx === idx
                        ? "[ COPIED TO CLIPBOARD ✓ ]"
                        : "[ COPY SCRIPT ↗ ]"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* FOOTNOTE BIBLIOGRAPHY: RESEARCH, GITHUB, ARTICLES & MEME LORE         */}
      {/* ===================================================================== */}
      <section className="px-6 sm:px-12 py-12 hairline-b">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 hairline-b">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              06 / CORROBORATING LITERATURE &amp; FOLKLORE INDEX
            </div>
            <h2 className="font-serif italic text-4xl sm:text-5xl mt-1 leading-none">
              Evidentiary Bibliography
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em]">
            {(
              [
                ["all", `ALL [${dossier.evidence.length}]`],
                ["research", `RESEARCH [${dossier.audit.sourceCounts.research}]`],
                ["github", `GITHUB [${dossier.audit.sourceCounts.github}]`],
                ["article", `ESSAYS [${dossier.audit.sourceCounts.article}]`],
                ["meme", `MEME LORE [${dossier.audit.sourceCounts.meme}]`]
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-3 py-1.5 hairline-box transition-colors ${
                  activeTab === key
                    ? "bg-ink text-paper"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 hairline-l">
          {filteredEvidence.map((item, idx) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="group p-6 hairline-r hairline-b hover:bg-paper-deep/65 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-3">
                  <span>
                    [{String(idx + 1).padStart(2, "0")}] // {item.category} •
                    WEIGHT {item.reliabilityWeight.toFixed(2)}×
                  </span>
                  <span className="text-vermilion group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                    ↗
                  </span>
                </div>

                <h3 className="font-serif text-2xl leading-[1.15] group-hover:text-vermilion transition-colors">
                  {item.title}
                </h3>

                <div className="font-mono text-[10px] text-ink-muted mt-1.5">
                  {item.sourceName}
                  {item.year ? ` (${item.year})` : ""}
                </div>

                <p className="text-xs text-ink/75 leading-relaxed mt-3">
                  {item.snippet}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PEER-REVIEW CALIBRATION COLOPHON                                      */}
      {/* ===================================================================== */}
      <footer className="px-6 sm:px-12 py-10 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
            07 / EMPIRICAL CALIBRATION STAMP (SEND PERMALINK TO HER FOR VERIFICATION)
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-[11px] uppercase tracking-[0.15em]">
            <button
              type="button"
              disabled={hasVoted}
              onClick={() => void handlePeerVote("accurate")}
              className="px-4 py-2 hairline-box hover:bg-ink hover:text-paper disabled:opacity-50 transition-colors"
            >
              SPOT ON [{votes.accurate}]
            </button>
            <button
              type="button"
              disabled={hasVoted}
              onClick={() => void handlePeerVote("partial")}
              className="px-4 py-2 hairline-box hover:bg-ink hover:text-paper disabled:opacity-50 transition-colors"
            >
              PARTIAL [{votes.partial}]
            </button>
            <button
              type="button"
              disabled={hasVoted}
              onClick={() => void handlePeerVote("wrong")}
              className="px-4 py-2 hairline-box hover:bg-vermilion hover:text-paper disabled:opacity-50 transition-colors"
            >
              DEAD WRONG [{votes.wrong}]
            </button>
          </div>
        </div>

        {onReset && (
          <MagneticAction variant="ink" onClick={onReset}>
            <span>EXAMINE NEW SPECIMEN</span>
            <span>↗</span>
          </MagneticAction>
        )}
      </footer>
    </article>
  );
}
