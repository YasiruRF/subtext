"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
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
import SpatialInterrogationStage from "./SpatialInterrogationStage";
import DossierView from "./DossierView";
import {
  MagneticAction,
  RegistrationMark,
  RotaryStamp
} from "./EditorialPrimitives";
import type { EditorialAct } from "./PolygraphSculpture3D";

const PolygraphSculpture3D = dynamic(() => import("./PolygraphSculpture3D"), {
  ssr: false
});

interface ArchivalSpecimen {
  code: string;
  title: string;
  channel: DeliveryChannel;
  stage: RelationshipStage;
  narrative: string;
}

const ARCHIVAL_SPECIMENS: ReadonlyArray<ArchivalSpecimen> = [
  {
    code: "№ 01",
    title: "Sushi Veto & Phone Scroll",
    channel: "in_person",
    stage: "committed",
    narrative:
      "We were deciding on dinner and I told her I didn't care where we went. Then she suggested her favorite sushi spot, and I said I wasn't really feeling fish tonight. She paused for two seconds, smiled slightly, said \"Okay, do whatever you want.\" and immediately started scrolling her phone in silence. What does she mean?"
  },
  {
    code: "№ 02",
    title: "Terminal Period ('ok.')",
    channel: "text_dm",
    stage: "committed",
    narrative:
      "I texted her at 9:45 PM saying the guys wanted to play one more round so I'd probably head home around 11 instead of 10. She normally texts with exclamation marks and emojis like 'kk drive safe!! ❤️', took 22 minutes to respond, and just sent 'ok.' with a period. What does she actually mean?"
  },
  {
    code: "№ 03",
    title: "The Calm 'Who's Chloe?' Probe",
    channel: "in_person",
    stage: "early_dating",
    narrative:
      "I was telling a story about our team lunch today and casually mentioned Chloe made a joke about my coffee order. She kept her voice super calm, didn't look up from folding her jacket, and asked \"Oh nice, who's Chloe?\" even though I swear I never saw her react. What's happening here?"
  },
  {
    code: "№ 04",
    title: "Double-Shift Exhaustion",
    channel: "text_dm",
    stage: "long_term_married",
    narrative:
      "She just finished back-to-back hospital shifts and texted me on her commute home saying her brain is fried. When I asked if she wanted Thai or tacos tonight, she replied \"Honestly anything you pick sounds great!\" — is this a trap or literal?"
  }
];

const CHANNEL_ROTARY: ReadonlyArray<{ id: DeliveryChannel; label: string }> = [
  { id: "in_person", label: "IN-PERSON" },
  { id: "text_dm", label: "TEXT / DM" },
  { id: "phone_video", label: "VOICE / VIDEO CALL" },
  { id: "voice_note_transcript", label: "VOICE TRANSCRIPT" }
];

const STAGE_ROTARY: ReadonlyArray<{ id: RelationshipStage; label: string }> = [
  { id: "early_dating", label: "EARLY DATING" },
  { id: "committed", label: "COMMITTED PARTNER" },
  { id: "long_term_married", label: "MARRIED / LONG-TERM" },
  { id: "situationship", label: "SITUATIONSHIP" },
  { id: "friend_colleague", label: "FRIEND / COLLEAGUE" }
];

export default function DiagnosticConsole() {
  const [vault, setVault] = useState<VaultState>(DEFAULT_VAULT_STATE);
  const [vaultOpen, setVaultOpen] = useState(false);

  // Editorial Canvas State
  const [narrative, setNarrative] = useState(ARCHIVAL_SPECIMENS[0]!.narrative);
  const [activeSpecimenCode, setActiveSpecimenCode] = useState("№ 01");
  const [explicitUtterance, setExplicitUtterance] = useState("");
  const [manualQuoteOpen, setManualQuoteOpen] = useState(false);
  const [channel, setChannel] = useState<DeliveryChannel>("in_person");
  const [relationshipStage, setRelationshipStage] =
    useState<RelationshipStage>("committed");

  // 3D GLSL Sculpture Coupling State
  const [impulseNonce, setImpulseNonce] = useState(0);
  const [pullVector, setPullVector] = useState({ x: 0, y: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Act / Pipeline State
  const [step, setStep] = useState<"INTAKE" | "INTERROGATION" | "VERDICT">(
    "INTAKE"
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Diagnostic Payloads
  const [intakeData, setIntakeData] = useState<IntakeExtractionResult | null>(
    null
  );
  const [signals, setSignals] = useState<DetectedSignal[]>([]);
  const [evidence, setEvidence] = useState<EvidenceSource[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [dossier, setDossier] = useState<ForensicDossier | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VAULT_STORAGE_KEY);
      if (saved) setVault(JSON.parse(saved) as VaultState);
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  // Auto-fit direct editorial canvas height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(180, el.scrollHeight)}px`;
  }, [narrative, step]);

  const handleSaveVault = (next: VaultState) => {
    setVault(next);
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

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

  const act: EditorialAct = loading
    ? "SCANNING"
    : step === "INTERROGATION"
      ? "INTERROGATION"
      : step === "VERDICT"
        ? "VERDICT"
        : "INTAKE";

  const isDarkroom = act === "INTERROGATION" || act === "SCANNING";

  const hasValidKey =
    vault.primary.provider === "heuristic" ||
    Boolean(vault.primary.apiKey?.trim());

  const fireImpulse = () => setImpulseNonce((n) => n + 1);

  const runIntake = async (overrideVault?: VaultState) => {
    const activeVault = overrideVault ?? vault;
    if (
      activeVault.primary.provider !== "heuristic" &&
      !activeVault.primary.apiKey?.trim()
    ) {
      setVaultOpen(true);
      setErrorMsg(
        "BYOK key required — configure OpenAI, Claude, Gemini, NVIDIA, or OpenRouter in the Calibration Drawer, or run the Offline Symbolic Simulator."
      );
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    fireImpulse();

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
      window.scrollTo({ top: 0, behavior: "smooth" });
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
    fireImpulse();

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
        throw new Error(json.error || "Failed to develop verdict monograph.");
      }

      setDossier(json.dossier);
      setPullVector({ x: 0, y: 0 });
      setStep("VERDICT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verdict synthesis failed."
      );
    } finally {
      setLoading(false);
    }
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

  const handleReset = () => {
    setStep("INTAKE");
    setDossier(null);
    setIntakeData(null);
    setAnswers({});
    setErrorMsg(null);
    setPullVector({ x: 0, y: 0 });
    fireImpulse();
  };

  return (
    <div
      className={`relative min-h-screen transition-colors duration-700 ${
        isDarkroom ? "bg-carbon text-paper darkroom" : "bg-paper text-ink"
      }`}
    >
      {/* Analog Archival Grain Texture */}
      <div
        className={`editorial-grain ${isDarkroom ? "editorial-grain-dark" : ""}`}
      />

      {/* Full-Bleed Unboxed Custom GLSL Ferrofluid 3D Sculpture */}
      <PolygraphSculpture3D
        act={act}
        impulseNonce={impulseNonce}
        pullVector={pullVector}
        tension={
          livePreview ? 1 - livePreview.audit.normalizedCertainty : 0.28
        }
        threatLevel={
          step === "VERDICT"
            ? dossier?.audit.threatLevel
            : livePreview?.audit.threatLevel
        }
      />

      {/* Edge-Anchored Swiss Architectural Masthead */}
      <header className="relative z-20 px-6 sm:px-12 h-[76px] hairline-b flex items-center justify-between">
        <div className="flex items-baseline gap-4">
          <button
            type="button"
            onClick={handleReset}
            className="font-display font-extrabold text-base sm:text-lg tracking-[0.22em] uppercase"
          >
            S.U.B.T.E.X.T.
          </button>
          <span className="hidden md:inline font-mono text-[10px] uppercase tracking-[0.18em] opacity-50">
            DEPT. OF PRAGMATIC FORENSICS &amp; IMPLICATURE
          </span>
        </div>

        {/* Act Indicator + Minimal BYOK Calibration Trigger */}
        <div className="flex items-center gap-6 font-mono text-[10px] uppercase tracking-[0.18em]">
          <div className="hidden sm:flex items-center gap-2 opacity-65">
            <span>ACT</span>
            <span className="text-vermilion font-medium">
              {step === "INTAKE"
                ? "I / SPECIMEN"
                : step === "INTERROGATION"
                  ? "II / POLYGRAPH"
                  : "III / MONOGRAPH"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className="inline-flex items-center gap-2 py-1.5 px-3 hairline-box hover:border-vermilion transition-colors"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                hasValidKey ? "bg-vermilion" : "bg-ink-muted animate-ping"
              }`}
            />
            <span>
              ENGINE // {vault.primary.provider}
              {vault.enableCouncil && vault.primary.provider !== "heuristic"
                ? ` + ${vault.secondary.provider}`
                : ""}
            </span>
          </button>
        </div>
      </header>

      {/* Subtle Editorial Error Strip (Zero SaaS Alert Boxes) */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="relative z-20 hairline-b bg-vermilion text-paper px-6 sm:px-12 py-3 flex flex-wrap items-center justify-between gap-4 font-mono text-xs"
          >
            <span>NOTICE // {errorMsg}</span>
            {!hasValidKey && (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setVaultOpen(true)}
                  className="underline uppercase tracking-[0.15em]"
                >
                  [ OPEN KEY DRAWER ]
                </button>
                <button
                  type="button"
                  onClick={switchToSimulatorAndRun}
                  className="px-3 py-1 bg-paper text-ink uppercase tracking-[0.15em]"
                >
                  RUN SIMULATOR WITHOUT KEY →
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MAIN SPATIAL STAGE                                                    */}
      {/* ===================================================================== */}
      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {/* ---------------- ACT I: CANVAS-DIRECT OPEN SHEET ---------------- */}
          {step === "INTAKE" && (
            <motion.section
              key="act-intake"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45 }}
              className="min-h-[calc(100vh-76px)] flex flex-col justify-between"
            >
              {/* Top Margin Rotary Metadata Strip (Replaces Dropdown Forms) */}
              <div className="px-6 sm:px-12 py-3 hairline-b flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-4">
                  <RotaryStamp
                    prefix="01 / MEDIUM:"
                    value={channel}
                    options={CHANNEL_ROTARY}
                    onChange={(v) => {
                      setChannel(v);
                      fireImpulse();
                    }}
                  />
                  <span className="opacity-20">|</span>
                  <RotaryStamp
                    prefix="02 / BOND:"
                    value={relationshipStage}
                    options={STAGE_ROTARY}
                    onChange={(v) => {
                      setRelationshipStage(v);
                      fireImpulse();
                    }}
                  />
                  <span className="opacity-20 hidden sm:inline">|</span>
                  <button
                    type="button"
                    onClick={() => setManualQuoteOpen((v) => !v)}
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-ink py-2 px-2"
                  >
                    03 / QUOTE:{" "}
                    <span className="text-ink border-b border-ink/40 pb-0.5">
                      {explicitUtterance.trim()
                        ? `"${explicitUtterance.slice(0, 20)}…"`
                        : "AUTO-EXTRACT"}
                    </span>
                  </button>
                </div>

                <div className="hidden lg:flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                  <span>TYPE DIRECTLY ON SHEET</span>
                  <RegistrationMark />
                </div>
              </div>

              {/* Optional Manual Utterance Margin Line */}
              <AnimatePresence>
                {manualQuoteOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-6 sm:px-12 py-3 hairline-b bg-paper-deep/45 flex items-center gap-4 overflow-hidden"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-vermilion shrink-0">
                      EXACT QUOTE PIN:
                    </span>
                    <input
                      type="text"
                      value={explicitUtterance}
                      onChange={(e) => {
                        setExplicitUtterance(e.target.value);
                        fireImpulse();
                      }}
                      placeholder="Leave empty for automatic AI isolation from your paragraph, or pin her exact phrase here..."
                      className="w-full bg-transparent font-serif italic text-xl text-ink focus:outline-none"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Center Open Paper Editorial Canvas (No Box, Direct Serif Typing) */}
              <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 py-10 max-w-5xl">
                <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink-muted mb-4 flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-vermilion inline-block" />
                  <span>
                    INCIDENT TRANSCRIPT // WRITE THE FULL STORY OR &ldquo;SHE SAID
                    X, WHAT DOES SHE MEAN?&rdquo;
                  </span>
                </div>

                <textarea
                  ref={textareaRef}
                  value={narrative}
                  onChange={(e) => {
                    setNarrative(e.target.value);
                    setActiveSpecimenCode("");
                    fireImpulse();
                  }}
                  placeholder="Write what happened and what she said directly onto the sheet..."
                  className="canvas-serif-input w-full font-serif text-3xl sm:text-5xl md:text-[3.45rem] leading-[1.09] tracking-[-0.015em] text-ink"
                />

                {/* Primary Sculptural Magnetic Action Row */}
                <div className="mt-10 flex flex-wrap items-center gap-5">
                  <MagneticAction
                    variant="ink"
                    disabled={loading || narrative.trim().length < 2}
                    onClick={() => void runIntake()}
                  >
                    {loading ? (
                      <span>ISOLATING PRAGMATIC VECTORS...</span>
                    ) : (
                      <>
                        <span>ENTER POLYGRAPH DARKROOM</span>
                        <span className="text-vermilion group-hover:text-paper transition-colors">
                          ↗
                        </span>
                      </>
                    )}
                  </MagneticAction>

                  {!hasValidKey && !loading && (
                    <button
                      type="button"
                      onClick={switchToSimulatorAndRun}
                      className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted hover:text-vermilion border-b border-ink/25 hover:border-vermilion pb-1 transition-colors"
                    >
                      OR TEST SYMBOLIC SIMULATOR (NO API KEY) →
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Archival Specimen Strips */}
              <div className="hairline-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-paper/70 backdrop-blur-[2px]">
                {ARCHIVAL_SPECIMENS.map((sp, idx) => {
                  const active = activeSpecimenCode === sp.code;
                  return (
                    <button
                      key={sp.code}
                      type="button"
                      onClick={() => {
                        setActiveSpecimenCode(sp.code);
                        setNarrative(sp.narrative);
                        setChannel(sp.channel);
                        setRelationshipStage(sp.stage);
                        setExplicitUtterance("");
                        fireImpulse();
                      }}
                      className={`group text-left px-6 py-5 transition-colors ${
                        idx < 3 ? "lg:hairline-r" : ""
                      } ${idx < 2 ? "sm:hairline-b lg:border-b-0" : ""} ${
                        active
                          ? "bg-ink text-paper"
                          : "hover:bg-paper-deep/75 text-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em]">
                        <span
                          className={
                            active ? "text-vermilion" : "text-ink-muted"
                          }
                        >
                          SPECIMEN {sp.code}
                        </span>
                        <span className="opacity-50">
                          {sp.channel === "text_dm" ? "SMS" : "LIVE"}
                        </span>
                      </div>
                      <div className="font-serif italic text-xl mt-1 leading-tight">
                        {sp.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* ---------------- ACT II: DARKROOM POLYGRAPH ---------------- */}
          {step === "INTERROGATION" && intakeData && (
            <motion.section
              key="act-interrogation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            >
              <SpatialInterrogationStage
                intake={intakeData}
                answers={answers}
                liveRanked={livePreview?.rankedHypotheses ?? []}
                liveAudit={livePreview?.audit ?? null}
                loading={loading}
                onSelectAnswer={(qId, optId) => {
                  setAnswers((prev) => ({ ...prev, [qId]: optId }));
                  fireImpulse();
                }}
                onHoverVector={setPullVector}
                onCompileVerdict={() => void runVerdict()}
                onAbort={handleReset}
              />
            </motion.section>
          )}

          {/* ---------------- ACT III: X-RAY MONOGRAPH ---------------- */}
          {step === "VERDICT" && dossier && (
            <motion.section
              key="act-verdict"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55 }}
            >
              <DossierView dossier={dossier} onReset={handleReset} />
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      <ProviderVaultModal
        isOpen={vaultOpen}
        onClose={() => setVaultOpen(false)}
        vault={vault}
        onSave={handleSaveVault}
      />
    </div>
  );
}
