"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileText,
  GitBranch,
  Laugh,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Terminal
} from "lucide-react";
import type {
  EvidenceCategory,
  ForensicDossier,
  ThreatLevel
} from "@subtext/engine";
import {
  AnimatedNumber,
  ConfidenceReactorRing,
  DecryptedText,
  SpotlightCard
} from "./MotionPrimitives";

interface DossierViewProps {
  dossier: ForensicDossier;
  initialVotes?: { accurate: number; partial: number; wrong: number };
  onReset?: () => void;
}

function getThreatBadge(threat: ThreatLevel) {
  switch (threat) {
    case "BENIGN_LITERAL":
      return {
        label: "DEFCON 5 // BENIGN LITERAL ALIGNMENT",
        classes:
          "bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.2)]",
        spotlight: "rgba(16, 185, 129, 0.2)"
      };
    case "LOW_AMBIGUITY":
      return {
        label: "DEFCON 4 // LOW PRAGMATIC AMBIGUITY",
        classes:
          "bg-sky-500/15 text-sky-300 border-sky-500/40 shadow-[0_0_20px_rgba(56,189,248,0.2)]",
        spotlight: "rgba(56, 189, 248, 0.2)"
      };
    case "ELEVATED_IMPLICATURE":
      return {
        label: "DEFCON 2 // ELEVATED SUBTEXT IMPLICATURE",
        classes:
          "bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.2)]",
        spotlight: "rgba(245, 158, 11, 0.22)"
      };
    case "CRITICAL_DIVERGENCE":
      return {
        label: "DEFCON 1 // CRITICAL SUBTEXT DIVERGENCE",
        classes:
          "bg-rose-500/15 text-rose-300 border-rose-500/50 shadow-[0_0_24px_rgba(244,63,94,0.25)]",
        spotlight: "rgba(244, 63, 94, 0.24)"
      };
  }
}

const sectionVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: (idx: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: idx * 0.08,
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1]
    }
  })
};

export default function DossierView({
  dossier,
  initialVotes = { accurate: 0, partial: 0, wrong: 0 },
  onReset
}: DossierViewProps) {
  const [activeTab, setActiveTab] = useState<"all" | EvidenceCategory>("all");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedScriptIdx, setCopiedScriptIdx] = useState<number | null>(null);
  const [votes, setVotes] = useState(initialVotes);
  const [hasVoted, setHasVoted] = useState(false);

  const badge = getThreatBadge(dossier.audit.threatLevel);

  const filteredEvidence =
    activeTab === "all"
      ? dossier.evidence
      : dossier.evidence.filter((e) => e.category === activeTab);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/case/${dossier.caseId}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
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
      // Optimistic UI preserved
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Top 3D Tilt Executive Classification Banner with Laser Scan Reveal */}
      <motion.div
        custom={0}
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        <SpotlightCard
          enableTilt
          accentColor={badge.spotlight}
          className="p-6 sm:p-8 border-sky-400/30"
        >
          {/* Initial Holographic Scan Sweep Beam */}
          <motion.div
            initial={{ top: "-10%", opacity: 0.9 }}
            animate={{ top: "115%", opacity: 0 }}
            transition={{ duration: 1.35, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-x-0 h-14 bg-gradient-to-b from-transparent via-sky-400/20 to-transparent z-20"
          />

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/90 pb-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                <span className="text-sky-300 font-semibold">
                  DOSSIER // {dossier.caseId}
                </span>
                <span>•</span>
                <span>COUNCIL: {dossier.modelsConsulted.join(", ")}</span>
              </div>
              <motion.span
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 320 }}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono font-semibold ${badge.classes}`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <DecryptedText text={badge.label} speedMs={16} />
              </motion.span>
            </div>

            <div className="flex items-center gap-5">
              <ConfidenceReactorRing
                score={dossier.audit.confidenceScore}
                threatLevel={dossier.audit.threatLevel}
                size={104}
              />

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-sky-400 text-xs font-mono text-slate-100 transition shadow-lg"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Permalink Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-sky-400" />
                    <span>Share Dossier</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>

          {/* Literal vs. Actual Pragmatic Translation Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="rounded-xl bg-slate-950/85 border border-slate-800/90 p-5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                Surface Lexical Intercept (What She Said)
              </div>
              <p className="text-base sm:text-lg font-mono text-slate-200 italic">
                &ldquo;{dossier.extractedUtterance}&rdquo;
              </p>
              {dossier.rawNarrative !== dossier.extractedUtterance && (
                <p className="mt-3 text-xs text-slate-400 leading-relaxed border-t border-slate-800/80 pt-2.5">
                  <span className="font-mono text-slate-500">
                    INCIDENT TRANSCRIPT:{" "}
                  </span>
                  {dossier.rawNarrative}
                </p>
              )}
            </div>

            <div className="relative rounded-xl bg-gradient-to-br from-sky-950/40 via-slate-950/80 to-indigo-950/30 border border-sky-400/40 p-5 shadow-[inset_0_1px_0_rgba(56,189,248,0.2)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-sky-300 font-semibold">
                  Decoded Meaning // {dossier.winningHypothesis.label}
                </span>
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-xs font-mono font-bold text-sky-300">
                  P ={" "}
                  <AnimatedNumber
                    value={dossier.winningHypothesis.finalPosterior * 100}
                    decimals={1}
                    suffix="%"
                  />
                </span>
              </div>
              <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                <DecryptedText
                  text={dossier.executiveTranslation}
                  speedMs={12}
                />
              </p>
            </div>
          </div>

          {/* Clinical Forensic Analysis & Male Situational Diagnosis */}
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-xl bg-slate-900/60 border border-slate-800 p-4">
              <div className="text-[11px] font-mono uppercase text-sky-400/90 mb-1.5">
                Forensic Linguistic Synthesis
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {dossier.clinicalAnalysis}
              </p>
            </div>

            <div className="rounded-xl bg-amber-950/25 border border-amber-500/30 p-4">
              <div className="text-[11px] font-mono uppercase text-amber-300 mb-1.5">
                Subject Standing &amp; Blindness Audit
              </div>
              <p className="text-sm text-amber-100/90 leading-relaxed">
                {dossier.situationalDiagnosis}
              </p>
            </div>
          </div>
        </SpotlightCard>
      </motion.div>

      {/* 2. Deterministic Mathematical Audit & Competing Hypotheses */}
      <motion.div
        custom={1}
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <SpotlightCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-sky-300 flex items-center gap-2">
              <Terminal className="w-4 h-4" />
              Bayesian Posterior Simplex
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              ∑ P(Hᵢ | E) = 1.00
            </span>
          </div>

          <div className="space-y-4">
            {dossier.rankedHypotheses.map((hyp, idx) => {
              const pct = Math.round(hyp.finalPosterior * 100);
              const deltaPct = Math.round(hyp.deltaFromPrior * 100);
              return (
                <div key={hyp.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-200 font-medium">
                      #{idx + 1} {hyp.label}{" "}
                      {hyp.isLiteralBaseline && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 ml-1">
                          LITERAL BASELINE
                        </span>
                      )}
                    </span>
                    <span className="text-slate-300">
                      <AnimatedNumber
                        value={pct}
                        suffix="%"
                        className="font-bold text-sky-300 mr-1"
                      />
                      <span
                        className={
                          deltaPct >= 0 ? "text-emerald-400" : "text-rose-400"
                        }
                      >
                        ({deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`})
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-900/90 border border-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, pct)}%` }}
                      transition={{
                        duration: 0.9,
                        delay: 0.15 + idx * 0.08,
                        ease: [0.16, 1, 0.3, 1]
                      }}
                      className={`h-full rounded-full ${
                        idx === 0
                          ? "bg-gradient-to-r from-sky-500 to-cyan-300 shadow-[0_0_12px_rgba(56,189,248,0.6)]"
                          : "bg-slate-600"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {hyp.decodedMeaning}
                  </p>
                </div>
              );
            })}
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-6">
          <h3 className="text-xs font-mono uppercase tracking-widest text-sky-300 mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Deterministic Confidence Calculus
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 hover:border-sky-500/30 transition">
              <div className="text-slate-400 text-[10px]">SHANNON ENTROPY</div>
              <div className="text-base font-bold text-slate-100 mt-1">
                <AnimatedNumber
                  value={dossier.audit.shannonEntropyBits}
                  decimals={2}
                />{" "}
                / {dossier.audit.maxPossibleEntropyBits.toFixed(2)} bits
              </div>
              <div className="text-[10px] text-sky-400 mt-0.5">
                Certainty: {Math.round(dossier.audit.normalizedCertainty * 100)}%
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 hover:border-sky-500/30 transition">
              <div className="text-slate-400 text-[10px]">DOMINANCE MARGIN</div>
              <div className="text-base font-bold text-slate-100 mt-1">
                +
                <AnimatedNumber
                  value={dossier.audit.dominanceMargin * 100}
                  decimals={1}
                  suffix="%"
                />
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                P(H₁) − P(H₂) separation
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 hover:border-amber-500/30 transition">
              <div className="text-slate-400 text-[10px]">
                SITUATIONAL AWARENESS
              </div>
              <div className="text-base font-bold text-slate-100 mt-1">
                ×{dossier.audit.situationalAwarenessFactor.toFixed(2)}
              </div>
              <div className="text-[10px] text-amber-400 mt-0.5">
                {dossier.audit.unknownAnswersCount} &ldquo;I don&apos;t know&rdquo; penalty
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 hover:border-emerald-500/30 transition">
              <div className="text-slate-400 text-[10px]">
                MEME HYPERBOLE WEIGHT
              </div>
              <div className="text-base font-bold text-slate-100 mt-1">
                {dossier.audit.memeHyperboleDiscountApplied.toFixed(2)} (65% cut)
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">
                Prevents meme paranoia bias
              </div>
            </div>
          </div>

          {dossier.detectedSignals.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-slate-800">
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-2">
                Triggered Micro-Linguistic &amp; Kinesic Markers
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dossier.detectedSignals.map((sig) => (
                  <motion.span
                    key={sig.id}
                    whileHover={{ scale: 1.04, y: -1 }}
                    title={sig.academicBasis}
                    className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-sky-500/25 text-[11px] font-mono text-sky-100 cursor-help"
                  >
                    {sig.code}: {sig.label}
                  </motion.span>
                ))}
              </div>
            </div>
          )}
        </SpotlightCard>
      </motion.div>

      {/* 3. Tactical Response Protocols */}
      <motion.div
        custom={2}
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        <SpotlightCard className="p-6">
          <h3 className="text-xs font-mono uppercase tracking-widest text-sky-300 mb-4">
            Recommended Countermeasures &amp; Deterministic Survival Odds
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dossier.tacticalProtocols.map((prot, idx) => {
              const isFatal = prot.classification === "FATAL_ERROR_AVOID";
              const isOptimal = prot.classification === "OPTIMAL_RESPONSE";
              return (
                <motion.div
                  key={idx}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className={`rounded-xl border p-4 flex flex-col justify-between transition-shadow ${
                    isFatal
                      ? "bg-rose-950/20 border-rose-500/35 hover:shadow-[0_10px_30px_-10px_rgba(244,63,94,0.25)]"
                      : isOptimal
                        ? "bg-emerald-950/20 border-emerald-500/35 hover:shadow-[0_10px_30px_-10px_rgba(16,185,129,0.25)]"
                        : "bg-slate-900/65 border-slate-700 hover:border-sky-500/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono mb-2.5">
                      <span
                        className={
                          isFatal
                            ? "text-rose-300 font-semibold"
                            : isOptimal
                              ? "text-emerald-300 font-semibold"
                              : "text-sky-300 font-semibold"
                        }
                      >
                        {isFatal
                          ? "FATAL ERROR — AVOID"
                          : isOptimal
                            ? "OPTIMAL PROTOCOL"
                            : "SAFE CALIBRATION PROBE"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-800 text-slate-100 font-bold">
                        <AnimatedNumber
                          value={prot.survivalProbability}
                          suffix="% SURVIVAL"
                        />
                      </span>
                    </div>
                    <p className="text-sm text-slate-100 font-medium leading-snug">
                      {prot.script}
                    </p>
                    <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                      {prot.predictedOutcome}
                    </p>
                  </div>

                  {!isFatal && (
                    <button
                      type="button"
                      onClick={() => handleCopyScript(prot.script, idx)}
                      className="mt-3.5 self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-sky-400 text-[11px] font-mono text-sky-300 transition"
                    >
                      {copiedScriptIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Copied to Clipboard
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Script
                        </>
                      )}
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </SpotlightCard>
      </motion.div>

      {/* 4. Multi-Source Evidence Grounding with Sliding layoutId Pill Tabs */}
      <motion.div
        custom={3}
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        <SpotlightCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-sky-300">
                Corroborating Research, GitHub Repos, Articles &amp; Meme Folklore
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live &amp; curated citations weighted by empirical reliability tier.
              </p>
            </div>

            <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono">
              {(
                [
                  ["all", `All (${dossier.evidence.length})`],
                  [
                    "research",
                    `Research (${dossier.audit.sourceCounts.research})`
                  ],
                  ["github", `GitHub (${dossier.audit.sourceCounts.github})`],
                  [
                    "article",
                    `Articles (${dossier.audit.sourceCounts.article})`
                  ],
                  ["meme", `Memes (${dossier.audit.sourceCounts.meme})`]
                ] as const
              ).map(([tabKey, label]) => {
                const isActive = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setActiveTab(tabKey)}
                    className={`relative px-3 py-1.5 rounded-lg transition ${
                      isActive
                        ? "text-white font-semibold"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="evidence-active-tab"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 30
                        }}
                        className="absolute inset-0 rounded-lg bg-sky-500/25 border border-sky-400/50"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
          >
            <AnimatePresence mode="popLayout">
              {filteredEvidence.map((item) => (
                <motion.a
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.22 }}
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-xl bg-slate-950/75 border border-slate-800 hover:border-sky-400/50 p-4 transition block shadow-md"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 uppercase">
                      {item.category === "research" && (
                        <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                      )}
                      {item.category === "github" && (
                        <GitBranch className="w-3.5 h-3.5 text-purple-400" />
                      )}
                      {item.category === "article" && (
                        <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      {item.category === "meme" && (
                        <Laugh className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      {item.category} • Weight {item.reliabilityWeight.toFixed(2)}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 text-sky-400 transition" />
                  </div>

                  <div className="text-sm font-semibold text-slate-100 group-hover:text-sky-300 transition">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {item.sourceName}
                    {item.year ? ` • ${item.year}` : ""}
                  </div>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {item.snippet}
                  </p>
                </motion.a>
              ))}
            </AnimatePresence>
          </motion.div>
        </SpotlightCard>
      </motion.div>

      {/* 5. Subject Peer-Review Calibration Footer + New Analysis Button */}
      <motion.div
        custom={4}
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        <SpotlightCard className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase text-slate-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Empirical Calibration Telemetry (Send link to her for peer-review)
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                disabled={hasVoted}
                onClick={() => handlePeerVote("accurate")}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-mono text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-60"
              >
                Spot On ({votes.accurate})
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                disabled={hasVoted}
                onClick={() => handlePeerVote("partial")}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-xs font-mono text-amber-300 hover:bg-amber-500/25 disabled:opacity-60"
              >
                Close / Partial ({votes.partial})
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                disabled={hasVoted}
                onClick={() => handlePeerVote("wrong")}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs font-mono text-rose-300 hover:bg-rose-500/25 disabled:opacity-60"
              >
                Dead Wrong ({votes.wrong})
              </motion.button>
            </div>
          </div>

          {onReset && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:from-sky-300 hover:to-cyan-200 text-slate-950 font-mono font-bold text-xs transition shadow-[0_0_25px_rgba(56,189,248,0.3)]"
            >
              <RotateCcw className="w-4 h-4" />
              Open New Case Intercept
            </motion.button>
          )}
        </SpotlightCard>
      </motion.div>
    </div>
  );
}
