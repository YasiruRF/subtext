"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Cpu,
  KeyRound,
  Loader2,
  MessageSquare,
  MessageSquareWarning,
  Mic,
  PhoneCall,
  Radar,
  ShieldCheck,
  SlidersHorizontal,
  Users
} from "lucide-react";
import {
  evaluateBayesianDiagnostic,
  type DeliveryChannel,
  type DetectedSignal,
  type EvidenceSource,
  type ForensicDossier,
  type IntakeExtractionResult,
  type QuestionAnswer,
  type RelationshipStage
} from "@subtext/engine";
import ProviderVaultModal, {
  DEFAULT_VAULT_STATE,
  VAULT_STORAGE_KEY,
  type VaultState
} from "./ProviderVaultModal";
import DossierView from "./DossierView";
import {
  AnimatedNumber,
  DecryptedText,
  SpotlightCard,
  StagePipelineStepper
} from "./MotionPrimitives";
import type {
  HypothesisNodeTelemetry,
  TensorMode
} from "./PragmaticTensorScene";

const AmbientBackdrop3D = dynamic(() => import("./AmbientBackdrop3D"), {
  ssr: false
});

const PragmaticTensorScene = dynamic(() => import("./PragmaticTensorScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[360px] sm:h-[410px] rounded-2xl forensic-panel flex flex-col items-center justify-center gap-3 text-xs font-mono text-sky-400">
      <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
      <span>BOOTING 3D QUANTUM PRAGMATIC TENSOR...</span>
    </div>
  )
});

interface SampleScenario {
  title: string;
  tag: string;
  channel: DeliveryChannel;
  stage: RelationshipStage;
  utterance: string;
  narrative: string;
}

const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    title: "The Sushi Veto & Phone Scroll",
    tag: "AUTONOMY PARADOX",
    channel: "in_person",
    stage: "committed",
    utterance: "Okay, do whatever you want.",
    narrative:
      "We were deciding on dinner and I told her I didn't care where we went. Then she suggested her favorite sushi spot, and I said I wasn't really feeling fish tonight. She paused for two seconds, smiled slightly, said \"Okay, do whatever you want.\" and immediately started scrolling her phone in silence. What does she mean?"
  },
  {
    title: "Extra Hour With The Boys ('ok.')",
    tag: "TERMINAL PERIOD",
    channel: "text_dm",
    stage: "committed",
    utterance: "ok.",
    narrative:
      "I texted her at 9:45 PM saying the guys wanted to play one more round so I'd probably head home around 11 instead of 10. She normally texts with exclamation marks and emojis like 'kk drive safe!! ❤️', took 22 minutes to respond, and just sent 'ok.' with a period. What does she actually mean?"
  },
  {
    title: "The Coworker Mention Probe",
    tag: "CANDOR AUDIT",
    channel: "in_person",
    stage: "early_dating",
    utterance: "Oh nice, who's Chloe?",
    narrative:
      "I was telling a story about our team lunch today and casually mentioned Chloe made a joke about my coffee order. She kept her voice super calm, didn't look up from folding her jacket, and asked \"Oh nice, who's Chloe?\" even though I swear I never saw her react. What's happening here?"
  },
  {
    title: "Long Shift Exhaustion",
    tag: "LITERAL CHECK",
    channel: "text_dm",
    stage: "long_term_married",
    utterance: "Honestly anything you pick sounds great!",
    narrative:
      "She just finished back-to-back hospital shifts and texted me on her commute home saying her brain is fried. When I asked if she wanted Thai or tacos tonight, she replied \"Honestly anything you pick sounds great!\" — is this a trap or literal?"
  }
];

const CHANNEL_OPTIONS: Array<{
  id: DeliveryChannel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "in_person", label: "In-Person", icon: Users },
  { id: "text_dm", label: "Text / DM", icon: MessageSquare },
  { id: "phone_video", label: "Call / Video", icon: PhoneCall },
  { id: "voice_note_transcript", label: "Voice Note", icon: Mic }
];

export default function DiagnosticConsole() {
  const [vault, setVault] = useState<VaultState>(DEFAULT_VAULT_STATE);
  const [vaultOpen, setVaultOpen] = useState(false);

  // Form State
  const [activeSampleTitle, setActiveSampleTitle] = useState<string>(
    SAMPLE_SCENARIOS[0]!.title
  );
  const [narrative, setNarrative] = useState(SAMPLE_SCENARIOS[0]!.narrative);
  const [explicitUtterance, setExplicitUtterance] = useState("");
  const [showAdvancedOverrides, setShowAdvancedOverrides] = useState(false);
  const [channel, setChannel] = useState<DeliveryChannel>("in_person");
  const [relationshipStage, setRelationshipStage] =
    useState<RelationshipStage>("committed");

  // Workflow State
  const [step, setStep] = useState<"INTAKE" | "INTERROGATION" | "VERDICT">(
    "INTAKE"
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Stage 1 -> Stage 2 Payloads
  const [intakeData, setIntakeData] = useState<IntakeExtractionResult | null>(
    null
  );
  const [signals, setSignals] = useState<DetectedSignal[]>([]);
  const [evidence, setEvidence] = useState<EvidenceSource[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Stage 3 Payload
  const [dossier, setDossier] = useState<ForensicDossier | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VAULT_STORAGE_KEY);
      if (saved) {
        setVault(JSON.parse(saved) as VaultState);
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  const handleSaveVault = (next: VaultState) => {
    setVault(next);
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  // Live deterministic Bayesian calculation in browser as the man clicks answers!
  const livePreview = useMemo(() => {
    if (!intakeData) return null;
    const answerList: QuestionAnswer[] = Object.entries(answers).map(
      ([questionId, optionId]) => ({ questionId, optionId })
    );
    return evaluateBayesianDiagnostic({
      hypotheses: intakeData.hypotheses,
      questions: intakeData.questions,
      answers: answerList,
      signals,
      evidence,
      councilDivergenceJSD: intakeData.councilDivergenceJSD
    });
  }, [intakeData, answers, signals, evidence]);

  const tensorMode: TensorMode = loading
    ? "SCANNING"
    : step === "INTERROGATION"
      ? "INTERROGATION"
      : step === "VERDICT"
        ? "VERDICT"
        : "STANDBY";

  const tensorNodes: HypothesisNodeTelemetry[] = useMemo(() => {
    if (step === "VERDICT" && dossier) {
      return dossier.rankedHypotheses.map((h, i) => ({
        id: h.id,
        code: h.code,
        label: h.label,
        probability: h.finalPosterior,
        threatLevel: h.threatLevel,
        isWinner: i === 0
      }));
    }
    if (livePreview) {
      return livePreview.rankedHypotheses.map((h, i) => ({
        id: h.id,
        code: h.code,
        label: h.label,
        probability: h.finalPosterior,
        threatLevel: h.threatLevel,
        isWinner: i === 0
      }));
    }
    return [];
  }, [step, dossier, livePreview]);

  const hasValidKey =
    vault.primary.provider === "heuristic" ||
    Boolean(vault.primary.apiKey?.trim());

  const runIntake = async (overrideVault?: VaultState) => {
    const activeVault = overrideVault ?? vault;
    if (
      activeVault.primary.provider !== "heuristic" &&
      !activeVault.primary.apiKey?.trim()
    ) {
      setVaultOpen(true);
      setErrorMsg(
        "Configure an API key in the BYOK Vault (OpenAI, Claude, Gemini, NVIDIA, OpenRouter) or select Offline Simulator mode."
      );
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/analyze/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          narrative,
          explicitUtterance: explicitUtterance.trim() || undefined,
          channel,
          relationshipStage,
          primaryCredential: activeVault.primary,
          secondaryCredential: activeVault.enableCouncil
            ? activeVault.secondary
            : null
        })
      });

      const json = (await res.json()) as {
        error?: string;
        intake?: IntakeExtractionResult;
        signals?: DetectedSignal[];
        evidence?: EvidenceSource[];
      };

      if (!res.ok || !json.intake) {
        throw new Error(json.error || "Failed to execute Stage 1 decomposition.");
      }

      setIntakeData(json.intake);
      setSignals(json.signals ?? []);
      setEvidence(json.evidence ?? []);
      setAnswers({});
      setStep("INTERROGATION");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Intake decomposition failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const runVerdict = async () => {
    if (!intakeData) return;
    setErrorMsg(null);
    setLoading(true);

    try {
      const answerList: QuestionAnswer[] = Object.entries(answers).map(
        ([questionId, optionId]) => ({ questionId, optionId })
      );

      const res = await fetch("/api/analyze/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          narrative,
          channel,
          relationshipStage,
          intake: intakeData,
          signals,
          evidence,
          answers: answerList,
          primaryCredential: vault.primary
        })
      });

      const json = (await res.json()) as {
        error?: string;
        dossier?: ForensicDossier;
      };

      if (!res.ok || !json.dossier) {
        throw new Error(json.error || "Failed to compile forensic dossier.");
      }

      setDossier(json.dossier);
      setStep("VERDICT");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verdict synthesis failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep("INTAKE");
    setDossier(null);
    setIntakeData(null);
    setAnswers({});
    setErrorMsg(null);
  };

  const switchToSimulatorAndRun = () => {
    const simVault: VaultState = {
      ...vault,
      primary: {
        provider: "heuristic",
        apiKey: "",
        model: "subtext-symbolic-v1"
      }
    };
    handleSaveVault(simVault);
    void runIntake(simVault);
  };

  const allQuestionsAnswered =
    intakeData !== null &&
    intakeData.questions.every((q) => Boolean(answers[q.id]));

  return (
    <>
      {/* Full-Viewport 3D Spatial Topographic Depth Stage */}
      <AmbientBackdrop3D />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        {/* Top Department Classification Header */}
        <motion.header
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5"
        >
          <div className="flex items-center gap-3.5">
            <motion.div
              whileHover={{ rotate: 90, scale: 1.06 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500/25 to-cyan-400/10 border border-sky-400/45 flex items-center justify-center shadow-[0_0_25px_rgba(56,189,248,0.22)]"
            >
              <Radar className="w-5 h-5 text-sky-300" />
            </motion.div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-widest font-mono text-white">
                  <DecryptedText text="S.U.B.T.E.X.T." speedMs={32} />
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-mono text-amber-300 uppercase tracking-wider">
                  Forensic Pragmatics Intelligence
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Semantic Utterance &amp; Behavioral Translation Engine •
                Neuro-Symbolic Bayesian Subtext Calculus
              </p>
            </div>
          </div>

          {/* BYOK Key Vault Status Button */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setVaultOpen(true)}
            className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-mono transition backdrop-blur-md ${
              hasValidKey
                ? "bg-slate-900/90 border-sky-500/45 text-sky-200 hover:border-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.12)]"
                : "bg-amber-950/35 border-amber-500/50 text-amber-200 hover:border-amber-300"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>
              ENGINE: {vault.primary.provider.toUpperCase()}
              {vault.enableCouncil && vault.primary.provider !== "heuristic"
                ? ` + ${vault.secondary.provider.toUpperCase()}`
                : ""}
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                hasValidKey ? "bg-emerald-400" : "bg-amber-400 animate-ping"
              }`}
            />
          </motion.button>
        </motion.header>

        {/* Animated 3-Stage Pipeline Rail */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.45 }}
        >
          <StagePipelineStepper currentStep={step} />
        </motion.div>

        {/* Hero Grid: 3D Pragmatic Tensor Core + Active Workflow Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Persistent Interactive 3D Tensor Core & Live Spring Leaderboard */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12, duration: 0.55 }}
            className="lg:col-span-5 space-y-4 lg:sticky lg:top-6"
          >
            <PragmaticTensorScene
              mode={tensorMode}
              threatLevel={
                step === "VERDICT"
                  ? dossier?.audit.threatLevel
                  : livePreview?.audit.threatLevel
              }
              confidenceScore={
                step === "VERDICT"
                  ? dossier?.audit.confidenceScore
                  : livePreview?.audit.confidenceScore
              }
              hypotheses={tensorNodes}
            />

            {/* Live Spring-Physics Hypothesis Leaderboard Card */}
            <SpotlightCard className="p-4 space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5 text-slate-200 font-semibold">
                  <Cpu className="w-3.5 h-3.5 text-sky-400" />
                  {livePreview
                    ? "LIVE BAYESIAN SIMPLEX"
                    : "NEURO-SYMBOLIC TELEMETRY"}
                </span>
                <span className="text-sky-300">
                  {livePreview ? (
                    <>
                      H ={" "}
                      <AnimatedNumber
                        value={livePreview.audit.shannonEntropyBits}
                        decimals={2}
                        suffix=" bits"
                      />
                    </>
                  ) : (
                    "READY"
                  )}
                </span>
              </div>

              {livePreview && step !== "INTAKE" ? (
                <div className="space-y-2 pt-1 border-t border-slate-800/90">
                  {livePreview.rankedHypotheses.map((h, idx) => {
                    const pct = Math.round(h.finalPosterior * 100);
                    return (
                      <motion.div
                        layout
                        key={h.id}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30
                        }}
                        className={`p-2 rounded-xl border ${
                          idx === 0
                            ? "bg-sky-950/35 border-sky-500/40"
                            : "bg-slate-950/60 border-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="truncate text-slate-200 pr-2">
                            {idx === 0 ? "▸ " : ""}
                            {h.label}
                          </span>
                          <AnimatedNumber
                            value={pct}
                            suffix="%"
                            className={`font-bold ${
                              idx === 0 ? "text-sky-300" : "text-slate-400"
                            }`}
                          />
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                          <motion.div
                            animate={{ width: `${Math.max(4, pct)}%` }}
                            transition={{
                              type: "spring",
                              stiffness: 220,
                              damping: 26
                            }}
                            className={`h-full rounded-full ${
                              idx === 0
                                ? "bg-gradient-to-r from-sky-400 to-amber-300"
                                : "bg-slate-600"
                            }`}
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  Fuses Gricean implicature research, live OpenAlex academic
                  papers, GitHub NLP datasets, and 65%-hyperbole-discounted
                  meme folklore into a deterministic Bayesian posterior.
                </p>
              )}
            </SpotlightCard>
          </motion.div>

          {/* Right Column: Interactive Stage Panel */}
          <div className="lg:col-span-7">
            <AnimatePresence>
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-4 rounded-xl bg-rose-950/50 border border-rose-500/45 p-4 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-3 backdrop-blur-md"
                >
                  <div className="flex items-center gap-2">
                    <MessageSquareWarning className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                  {!hasValidKey && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setVaultOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-mono font-bold"
                      >
                        Enter API Key
                      </button>
                      <button
                        type="button"
                        onClick={switchToSimulatorAndRun}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-mono"
                      >
                        Try Simulator (No Key)
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {/* ==================== STAGE 1: INTAKE ==================== */}
              {step === "INTAKE" && (
                <motion.div
                  key="stage-intake"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                >
                  <SpotlightCard className="p-6 sm:p-7 space-y-5">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-widest text-sky-400">
                        Incident Intake Briefing
                      </span>
                      <h2 className="text-lg sm:text-xl font-semibold text-white mt-0.5">
                        Explain the Situation &amp; What She Said
                      </h2>
                    </div>

                    {/* Preset Sample Scenarios with Active Glow */}
                    <div>
                      <div className="text-[11px] font-mono text-slate-400 mb-2">
                        LOAD VERIFIED FIELD INTERCEPT:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SAMPLE_SCENARIOS.map((sc) => {
                          const isSelected = activeSampleTitle === sc.title;
                          return (
                            <motion.button
                              whileHover={{ scale: 1.015 }}
                              whileTap={{ scale: 0.985 }}
                              key={sc.title}
                              type="button"
                              onClick={() => {
                                setActiveSampleTitle(sc.title);
                                setNarrative(sc.narrative);
                                setChannel(sc.channel);
                                setRelationshipStage(sc.stage);
                                setExplicitUtterance("");
                              }}
                              className={`text-left px-3.5 py-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                                isSelected
                                  ? "bg-sky-500/15 border-sky-400/60 text-white shadow-[0_0_20px_rgba(56,189,248,0.12)]"
                                  : "bg-slate-950/60 border-slate-800/90 hover:border-slate-700 text-slate-300"
                              }`}
                            >
                              <span className="text-xs font-medium truncate">
                                {sc.title}
                              </span>
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-sky-300 shrink-0">
                                {sc.tag}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Main Narrative Paragraph + Utterance Input */}
                    <div>
                      <label className="block text-xs font-mono text-slate-300 mb-1.5">
                        SITUATION PARAGRAPH / QUOTE (&ldquo;We were talking about X and she said Y, what does she mean?&rdquo;)
                      </label>
                      <textarea
                        rows={5}
                        value={narrative}
                        onChange={(e) => {
                          setNarrative(e.target.value);
                          setActiveSampleTitle("");
                        }}
                        placeholder={
                          'Write a full paragraph explaining what happened and what she said — e.g. We were talking about weekend plans, I mentioned grabbing drinks with coworkers Friday, and she paused and said "No, go ahead, have fun." then went quiet. What does she actually mean?'
                        }
                        className="w-full rounded-xl bg-slate-950/90 border border-slate-800 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20 focus:outline-none p-4 text-sm text-slate-100 leading-relaxed placeholder:text-slate-600 transition"
                      />
                    </div>

                    {/* Interactive Sliding Pill Selector for Transmission Medium */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                          Transmission Medium
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950/90 border border-slate-800">
                          {CHANNEL_OPTIONS.map((opt) => {
                            const Icon = opt.icon;
                            const active = channel === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setChannel(opt.id)}
                                className={`relative py-2 px-2.5 rounded-lg text-xs font-mono flex items-center justify-center gap-1.5 transition ${
                                  active
                                    ? "text-white font-semibold"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                {active && (
                                  <motion.div
                                    layoutId="active-channel-pill"
                                    transition={{
                                      type: "spring",
                                      stiffness: 400,
                                      damping: 30
                                    }}
                                    className="absolute inset-0 rounded-lg bg-sky-500/25 border border-sky-400/50"
                                  />
                                )}
                                <Icon className="relative z-10 w-3.5 h-3.5 text-sky-400" />
                                <span className="relative z-10 truncate">
                                  {opt.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                          Relational Jurisdiction
                        </label>
                        <select
                          value={relationshipStage}
                          onChange={(e) =>
                            setRelationshipStage(
                              e.target.value as RelationshipStage
                            )
                          }
                          className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                        >
                          <option value="early_dating">
                            Talking / Early Dating
                          </option>
                          <option value="committed">
                            Committed Relationship
                          </option>
                          <option value="long_term_married">
                            Married / Long-Term Partner
                          </option>
                          <option value="situationship">
                            Undefined Situationship
                          </option>
                          <option value="friend_colleague">
                            Friend / Colleague
                          </option>
                        </select>
                      </div>
                    </div>

                    {/* Optional Exact Quote Override */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowAdvancedOverrides((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-sky-300 transition"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        {showAdvancedOverrides
                          ? "Hide Manual Quote Isolate (Auto-extracted from paragraph)"
                          : "Optional: Isolate Her Exact Words Manually"}
                      </button>

                      <AnimatePresence>
                        {showAdvancedOverrides && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <input
                              type="text"
                              value={explicitUtterance}
                              onChange={(e) =>
                                setExplicitUtterance(e.target.value)
                              }
                              placeholder='Leave blank to auto-extract from paragraph, or type e.g. "Okay, do whatever you want."'
                              className="mt-2 w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-sky-400"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Action Footer */}
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        {hasValidKey
                          ? `Armed via ${vault.primary.provider.toUpperCase()}`
                          : "No API key yet — configure Vault or test Simulator"}
                      </div>

                      <div className="flex items-center gap-2.5">
                        {!hasValidKey && (
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            disabled={loading}
                            onClick={switchToSimulatorAndRun}
                            className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-400/50 text-xs font-mono text-slate-200 transition"
                          >
                            Demo Offline Simulator
                          </motion.button>
                        )}

                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          type="button"
                          disabled={loading || narrative.trim().length < 2}
                          onClick={() => void runIntake()}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:from-sky-300 hover:to-cyan-200 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs transition shadow-[0_0_28px_rgba(56,189,248,0.32)]"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Decomposing Pragmatics...
                            </>
                          ) : (
                            <>
                              Initiate Pragmatic Scan
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </SpotlightCard>
                </motion.div>
              )}

              {/* ==================== STAGE 2: INTERROGATION ==================== */}
              {step === "INTERROGATION" && intakeData && (
                <motion.div
                  key="stage-interrogation"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                >
                  <SpotlightCard
                    accentColor="rgba(245, 158, 11, 0.22)"
                    className="p-6 sm:p-7 space-y-6 border-amber-400/30"
                  >
                    <div className="border-b border-slate-800 pb-4">
                      <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
                        <span className="flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 animate-pulse" />
                          SUBJECT CROSS-EXAMINATION //{" "}
                          {intakeData.pragmaticArchetype.toUpperCase()}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30">
                          {Object.keys(answers).length} /{" "}
                          {intakeData.questions.length} LOCKED
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold text-white mt-1.5">
                        Isolate Intercept: &ldquo;
                        <DecryptedText
                          text={intakeData.extractedUtterance}
                          speedMs={18}
                        />
                        &rdquo;
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Watch the 3D Tensor Satellites &amp; Bayesian Simplex
                        shift live as you answer. Selecting &ldquo;I didn&apos;t
                        notice&rdquo; triggers a deterministic confidence penalty.
                      </p>
                    </div>

                    {/* Staggered Diagnostic Questions */}
                    <div className="space-y-5">
                      {intakeData.questions.map((q, qIndex) => (
                        <motion.div
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: qIndex * 0.09 }}
                          key={q.id}
                          className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-3"
                        >
                          <div>
                            <div className="text-[10px] font-mono text-sky-400 uppercase tracking-wider">
                              VARIABLE 0{qIndex + 1} // {q.code}
                            </div>
                            <div className="text-sm font-medium text-slate-100 mt-0.5">
                              {q.question}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Forensic Rationale: {q.rationale}
                            </div>
                          </div>

                          <div className="space-y-2">
                            {q.options.map((opt) => {
                              const selected = answers[q.id] === opt.id;
                              return (
                                <motion.button
                                  whileHover={{ x: 3 }}
                                  whileTap={{ scale: 0.99 }}
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: opt.id
                                    }))
                                  }
                                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 ${
                                    selected
                                      ? opt.isUnknownOption
                                        ? "bg-amber-500/15 border-amber-400 text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.18)]"
                                        : "bg-sky-500/20 border-sky-400 text-white shadow-[0_0_15px_rgba(56,189,248,0.18)]"
                                      : "bg-slate-900/60 border-slate-800/90 text-slate-300 hover:border-slate-700"
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  {opt.isUnknownOption && (
                                    <span className="text-[10px] font-mono text-amber-400/90 shrink-0">
                                      −14% CONFIDENCE
                                    </span>
                                  )}
                                </motion.button>
                              );
                            })}
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={handleReset}
                        className="px-4 py-2 rounded-xl border border-slate-800 text-xs font-mono text-slate-400 hover:text-white hover:border-slate-600 transition"
                      >
                        ← Edit Briefing
                      </button>

                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        disabled={loading || !allQuestionsAnswered}
                        onClick={() => void runVerdict()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-300 hover:from-amber-300 hover:to-orange-200 disabled:opacity-45 text-slate-950 font-mono font-bold text-xs transition shadow-[0_0_28px_rgba(245,158,11,0.3)]"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Synthesizing Verdict...
                          </>
                        ) : (
                          <>
                            Compile Classified Dossier
                            <ChevronRight className="w-4 h-4" />
                          </>
                        )}
                      </motion.button>
                    </div>
                  </SpotlightCard>
                </motion.div>
              )}

              {/* Stage 3 Inline Quick Summary Card Next to 3D Core */}
              {step === "VERDICT" && dossier && (
                <motion.div
                  key="stage-verdict-summary"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <SpotlightCard className="p-6 space-y-4">
                    <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                      Verdict Locked // Scroll Below For Complete Evidence Dossier
                    </div>
                    <h2 className="text-xl font-semibold text-white leading-snug">
                      {dossier.executiveTranslation}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {dossier.clinicalAnalysis}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-sky-300">
                        WINNER: {dossier.winningHypothesis.label}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-amber-300">
                        SOURCES CITED: {dossier.evidence.length}
                      </span>
                    </div>
                  </SpotlightCard>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ==================== STAGE 3: FULL WIDTH VERDICT DOSSIER ==================== */}
        {step === "VERDICT" && dossier && (
          <div className="pt-2">
            <DossierView dossier={dossier} onReset={handleReset} />
          </div>
        )}

        <ProviderVaultModal
          isOpen={vaultOpen}
          onClose={() => setVaultOpen(false)}
          vault={vault}
          onSave={handleSaveVault}
        />
      </div>
    </>
  );
}
