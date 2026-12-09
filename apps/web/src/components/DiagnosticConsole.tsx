"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowRight, Settings2 } from "lucide-react";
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
import { PROVIDER_CATALOG } from "@subtext/ai-router";
import ProviderVaultModal, {
  DEFAULT_VAULT_STATE,
  VAULT_STORAGE_KEY,
  type VaultState
} from "./ProviderVaultModal";
import QuestionStage from "./QuestionStage";
import DossierView from "./DossierView";
import SignalTrace from "./SignalTrace";
import { Button } from "./LabPrimitives";

interface ExampleCase {
  id: string;
  title: string;
  channel: DeliveryChannel;
  stage: RelationshipStage;
  narrative: string;
}

const EXAMPLES: ReadonlyArray<ExampleCase> = [
  {
    id: "sushi",
    title: "“Do whatever you want.”",
    channel: "in_person",
    stage: "committed",
    narrative:
      "We were deciding on dinner and I told her I didn't care where we went. Then she suggested her favorite sushi spot, and I said I wasn't really feeling fish tonight. She paused for two seconds, smiled slightly, said \"Okay, do whatever you want.\" and immediately started scrolling her phone in silence. What does she mean?"
  },
  {
    id: "ok",
    title: "“ok.” with a period",
    channel: "text_dm",
    stage: "committed",
    narrative:
      "I texted her at 9:45 PM saying the guys wanted to play one more round so I'd probably head home around 11 instead of 10. She normally texts with exclamation marks and emojis like 'kk drive safe!! ❤️', took 22 minutes to respond, and just sent 'ok.' with a period. What does she actually mean?"
  },
  {
    id: "chloe",
    title: "“Oh nice, who's Chloe?”",
    channel: "in_person",
    stage: "early_dating",
    narrative:
      "I was telling a story about our team lunch today and casually mentioned Chloe made a joke about my coffee order. She kept her voice super calm, didn't look up from folding her jacket, and asked \"Oh nice, who's Chloe?\" even though I swear I never saw her react. What's happening here?"
  },
  {
    id: "shift",
    title: "“Anything you pick sounds great!”",
    channel: "text_dm",
    stage: "long_term_married",
    narrative:
      "She just finished back-to-back hospital shifts and texted me on her commute home saying her brain is fried. When I asked if she wanted Thai or tacos tonight, she replied \"Honestly anything you pick sounds great!\" Is this a trap or literal?"
  }
];

const CHANNELS: ReadonlyArray<{ id: DeliveryChannel; label: string }> = [
  { id: "in_person", label: "In person" },
  { id: "text_dm", label: "Text or DM" },
  { id: "phone_video", label: "Call or video" },
  { id: "voice_note_transcript", label: "Voice note" }
];

const STAGES: ReadonlyArray<{ id: RelationshipStage; label: string }> = [
  { id: "early_dating", label: "Early dating" },
  { id: "committed", label: "Committed" },
  { id: "long_term_married", label: "Married or long-term" },
  { id: "situationship", label: "Situationship" },
  { id: "friend_colleague", label: "Friend or colleague" }
];

const STEPS = ["Story", "Questions", "Reading"] as const;
type Step = "INTAKE" | "INTERROGATION" | "VERDICT";
const STEP_INDEX: Record<Step, number> = { INTAKE: 0, INTERROGATION: 1, VERDICT: 2 };

const SELECT =
  "field-select w-full rounded-field border border-line bg-lab-sunk py-2.5 pl-3.5 pr-9 text-sm text-fg transition-colors focus:border-signal focus:outline-none";
const LABEL = "mb-2 block text-sm text-fg-muted";

export default function DiagnosticConsole() {
  const reduce = useReducedMotion();
  const [vault, setVault] = useState<VaultState>(DEFAULT_VAULT_STATE);
  const [vaultOpen, setVaultOpen] = useState(false);

  const [narrative, setNarrative] = useState(EXAMPLES[0]!.narrative);
  const [activeExample, setActiveExample] = useState<string>(EXAMPLES[0]!.id);
  const [explicitUtterance, setExplicitUtterance] = useState("");
  const [channel, setChannel] = useState<DeliveryChannel>("in_person");
  const [relationshipStage, setRelationshipStage] =
    useState<RelationshipStage>("committed");

  const [pulse, setPulse] = useState({ key: 0, strength: 0.9 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [step, setStep] = useState<Step>("INTAKE");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [intakeData, setIntakeData] = useState<IntakeExtractionResult | null>(null);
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

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(176, el.scrollHeight)}px`;
  }, [narrative, step]);

  const fire = (strength = 0.9) => setPulse((p) => ({ key: p.key + 1, strength }));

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

  const hasValidKey =
    vault.primary.provider === "heuristic" || Boolean(vault.primary.apiKey?.trim());
  const providerName =
    PROVIDER_CATALOG.find((p) => p.id === vault.primary.provider)?.name ??
    vault.primary.provider;

  const tension = livePreview ? 1 - livePreview.audit.normalizedCertainty : 0.28;

  const runIntake = async (overrideVault?: VaultState) => {
    const activeVault = overrideVault ?? vault;
    if (activeVault.primary.provider !== "heuristic" && !activeVault.primary.apiKey?.trim()) {
      setVaultOpen(true);
      setErrorMsg(
        "Add an API key for your provider, or run the offline simulator with no key."
      );
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    fire(1.2);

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
          secondaryCredential: activeVault.enableCouncil ? activeVault.secondary : null
        })
      });

      const json = (await res.json()) as {
        error?: string;
        intake?: IntakeExtractionResult;
        signals?: DetectedSignal[];
        evidence?: EvidenceSource[];
      };

      if (!res.ok || !json.intake) {
        throw new Error(json.error || "The analysis could not start.");
      }

      setIntakeData(json.intake);
      setSignals(json.signals ?? []);
      setEvidence(json.evidence ?? []);
      setAnswers({});
      setStep("INTERROGATION");
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "The analysis could not start.");
    } finally {
      setLoading(false);
    }
  };

  const runVerdict = async () => {
    if (!intakeData) return;
    setErrorMsg(null);
    setLoading(true);
    fire(1.2);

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

      const json = (await res.json()) as { error?: string; dossier?: ForensicDossier };

      if (!res.ok || !json.dossier) {
        throw new Error(json.error || "The reading could not be built.");
      }

      setDossier(json.dossier);
      setStep("VERDICT");
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "The reading could not be built.");
    } finally {
      setLoading(false);
    }
  };

  const runSimulator = () => {
    const simVault: VaultState = {
      ...vault,
      primary: { provider: "heuristic", apiKey: "", model: "subtext-symbolic-v1" }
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
    fire(0.6);
  };

  const stepIdx = STEP_INDEX[step];
  const fade = reduce
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const }
      };

  return (
    <div className="relative min-h-[100dvh] overflow-x-clip">
      <div className="grain" aria-hidden="true" />

      <header className="sticky top-0 z-20 border-b border-line bg-lab/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8">
          <button
            type="button"
            onClick={handleReset}
            className="font-mono text-sm font-medium tracking-[0.2em]"
          >
            S.U.B.T.E.X.T.
          </button>

          <ol className="hidden items-center gap-1 text-sm md:flex" aria-label="Progress">
            {STEPS.map((label, i) => (
              <li
                key={label}
                aria-current={i === stepIdx ? "step" : undefined}
                className={`rounded-full px-3 py-1 transition-colors ${
                  i === stepIdx
                    ? "bg-fg/[0.08] text-fg"
                    : i < stepIdx
                      ? "text-fg-muted"
                      : "text-fg-faint"
                }`}
              >
                {label}
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-3.5 text-sm text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${hasValidKey ? "bg-fg" : "animate-pulse bg-signal"}`}
            />
            <span className="max-w-[16ch] truncate">
              {hasValidKey ? providerName : "Add a key"}
            </span>
            <Settings2 size={15} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="mx-auto mt-4 max-w-[1400px] px-4 md:px-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-surface border border-signal/40 bg-signal/10 px-4 py-3 text-sm">
              <span className="inline-flex items-center gap-2">
                <AlertCircle size={16} strokeWidth={1.75} className="shrink-0 text-signal" />
                {errorMsg}
              </span>
              {!hasValidKey && (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" className="h-9 px-4" onClick={() => setVaultOpen(true)}>
                    Add key
                  </Button>
                  <Button className="h-9 px-4" onClick={runSimulator}>
                    Run simulator
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative">
        <AnimatePresence mode="wait">
          {step === "INTAKE" && (
            <motion.div key="intake" {...fade}>
              <div className="bloom" aria-hidden="true" />
              <section className="relative mx-auto grid max-w-[1400px] gap-10 px-4 pb-16 pt-10 md:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:pt-16">
                <div className="min-w-0">
                  <h1 className="text-5xl font-semibold leading-[1.02] tracking-tighter md:text-6xl">
                    What did she <span className="text-signal">actually</span> mean?
                  </h1>
                  <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-fg-muted">
                    Tell the story. We ask a few questions, weigh the evidence, and give you a straight reading.
                  </p>

                  <div className="mt-8 rounded-surface border border-line bg-lab-raised">
                    <label htmlFor="narrative" className="sr-only">
                      What happened
                    </label>
                    <textarea
                      id="narrative"
                      ref={textareaRef}
                      value={narrative}
                      onChange={(e) => {
                        setNarrative(e.target.value);
                        setActiveExample("");
                        fire(0.12);
                      }}
                      placeholder="What happened, and what exactly did she say?"
                      className="field-reset block w-full px-5 pb-4 pt-5 text-lg leading-relaxed text-fg md:text-xl"
                    />

                    <div className="grid gap-4 border-t border-line p-5 sm:grid-cols-3">
                      <div>
                        <label htmlFor="channel" className={LABEL}>Where</label>
                        <select
                          id="channel"
                          value={channel}
                          onChange={(e) => {
                            setChannel(e.target.value as DeliveryChannel);
                            fire(0.4);
                          }}
                          className={SELECT}
                        >
                          {CHANNELS.map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="stage" className={LABEL}>You two are</label>
                        <select
                          id="stage"
                          value={relationshipStage}
                          onChange={(e) => {
                            setRelationshipStage(e.target.value as RelationshipStage);
                            fire(0.4);
                          }}
                          className={SELECT}
                        >
                          {STAGES.map((s) => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="quote" className={LABEL}>Exact words (optional)</label>
                        <input
                          id="quote"
                          type="text"
                          value={explicitUtterance}
                          onChange={(e) => setExplicitUtterance(e.target.value)}
                          placeholder="We'll find it if empty"
                          className="w-full rounded-field border border-line bg-lab-sunk px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-faint transition-colors focus:border-signal focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Button
                      className="h-12 px-6 text-base"
                      disabled={loading || narrative.trim().length < 2}
                      onClick={() => void runIntake()}
                    >
                      {loading ? "Reading the signal..." : "Run analysis"}
                      {!loading && <ArrowRight size={18} strokeWidth={1.75} />}
                    </Button>
                    {!hasValidKey && !loading && (
                      <Button variant="quiet" className="h-12" onClick={runSimulator}>
                        Try without a key
                      </Button>
                    )}
                  </div>
                </div>

                <div className="self-start lg:sticky lg:top-24">
                  <div className="overflow-hidden rounded-surface border border-line bg-lab-sunk">
                    <SignalTrace
                      tension={tension}
                      pulseKey={pulse.key}
                      pulseStrength={pulse.strength}
                      scanning={loading}
                      className="h-[280px] md:h-[440px]"
                    />
                  </div>
                  <p className="mt-3 text-sm text-fg-muted">
                    {loading
                      ? "Isolating what she said and pulling the research."
                      : "The trace reacts as you write and answer. It settles as the reading gets more certain."}
                  </p>
                </div>
              </section>

              <section className="relative mx-auto max-w-[1400px] px-4 pb-24 md:px-8">
                <h2 className="text-xl font-semibold tracking-tight">Or start from a real case</h2>
                <div className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
                  {EXAMPLES.map((ex) => {
                    const active = activeExample === ex.id;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setActiveExample(ex.id);
                          setNarrative(ex.narrative);
                          setChannel(ex.channel);
                          setRelationshipStage(ex.stage);
                          setExplicitUtterance("");
                          fire(0.8);
                        }}
                        className={`w-[78vw] max-w-[320px] shrink-0 snap-start rounded-surface border p-5 text-left transition-colors sm:w-[300px] lg:w-auto lg:max-w-none ${
                          active
                            ? "border-signal/50 bg-signal/[0.07]"
                            : "border-line bg-lab-raised hover:border-line-strong"
                        }`}
                      >
                        <span className="block text-lg font-medium leading-snug">{ex.title}</span>
                        <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-fg-muted">
                          {ex.narrative}
                        </span>
                        <span className="mt-4 block text-xs text-fg-faint">
                          {CHANNELS.find((c) => c.id === ex.channel)?.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {step === "INTERROGATION" && intakeData && (
            <motion.div key="questions" {...fade}>
              <QuestionStage
                intake={intakeData}
                answers={answers}
                liveRanked={livePreview?.rankedHypotheses ?? []}
                liveAudit={livePreview?.audit ?? null}
                loading={loading}
                trace={
                  <SignalTrace
                    tension={tension}
                    pulseKey={pulse.key}
                    pulseStrength={pulse.strength}
                    scanning={loading}
                    className="h-full"
                  />
                }
                onSelectAnswer={(qId, optId, isUnknown) => {
                  setAnswers((prev) => ({ ...prev, [qId]: optId }));
                  // ponytail: spike size keys off "unknown" only; wire option likelihoods for a truer spike.
                  fire(isUnknown ? 1.4 : 0.8);
                }}
                onCompileVerdict={() => void runVerdict()}
                onAbort={handleReset}
              />
            </motion.div>
          )}

          {step === "VERDICT" && dossier && (
            <motion.div key="verdict" {...fade}>
              <DossierView dossier={dossier} onReset={handleReset} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ProviderVaultModal
        isOpen={vaultOpen}
        onClose={() => setVaultOpen(false)}
        vault={vault}
        onSave={handleSaveVault}
      />
    </div>
  );
}
