"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, Settings2 } from "lucide-react";
import {
  evaluateBayesianDiagnostic,
  type DeliveryChannel,
  type DetectedSignal,
  type EvidenceSource,
  type ForensicDossier,
  type IntakeExtractionResult,
  type QuestionAnswer,
  type RelationshipStage,
  type ThreatLevel
} from "@subtext/engine";
import { PROVIDER_CATALOG } from "@subtext/ai-router";
import ProviderVaultModal, {
  DEFAULT_VAULT_STATE,
  VAULT_STORAGE_KEY,
  type VaultState
} from "./ProviderVaultModal";
import QuestionStage from "./QuestionStage";
import DossierView from "./DossierView";
import PressureMap from "./PressureMap";
import { Button, Kbd, OptionRows, ScrambleText, optionKeyIndex } from "./LabPrimitives";

interface ExampleCase {
  id: string;
  quote: string;
  channel: DeliveryChannel;
  stage: RelationshipStage;
  narrative: string;
}

const EXAMPLES: ReadonlyArray<ExampleCase> = [
  {
    id: "sushi",
    quote: "Okay, do whatever you want.",
    channel: "in_person",
    stage: "committed",
    narrative:
      "We were deciding on dinner and I told her I didn't care where we went. Then she suggested her favorite sushi spot, and I said I wasn't really feeling fish tonight. She paused for two seconds, smiled slightly, said \"Okay, do whatever you want.\" and immediately started scrolling her phone in silence. What does she mean?"
  },
  {
    id: "ok",
    quote: "ok.",
    channel: "text_dm",
    stage: "committed",
    narrative:
      "I texted her at 9:45 PM saying the guys wanted to play one more round so I'd probably head home around 11 instead of 10. She normally texts with exclamation marks and emojis like 'kk drive safe!! ❤️', took 22 minutes to respond, and just sent 'ok.' with a period. What does she actually mean?"
  },
  {
    id: "chloe",
    quote: "Oh nice, who's Chloe?",
    channel: "in_person",
    stage: "early_dating",
    narrative:
      "I was telling a story about our team lunch today and casually mentioned Chloe made a joke about my coffee order. She kept her voice super calm, didn't look up from folding her jacket, and asked \"Oh nice, who's Chloe?\" even though I swear I never saw her react. What's happening here?"
  },
  {
    id: "shift",
    quote: "Anything you pick sounds great!",
    channel: "text_dm",
    stage: "long_term_married",
    narrative:
      "She just finished back-to-back hospital shifts and texted me on her commute home saying her brain is fried. When I asked if she wanted Thai or tacos tonight, she replied \"Honestly anything you pick sounds great!\" Is this a trap or literal?"
  }
];

const CHANNELS: ReadonlyArray<{ id: DeliveryChannel; label: string }> = [
  { id: "in_person", label: "Face to face" },
  { id: "text_dm", label: "Over text" },
  { id: "phone_video", label: "On a call" },
  { id: "voice_note_transcript", label: "In a voice note" }
];

const STAGES: ReadonlyArray<{ id: RelationshipStage; label: string }> = [
  { id: "early_dating", label: "Early dating" },
  { id: "committed", label: "Together" },
  { id: "long_term_married", label: "Married, or close to it" },
  { id: "situationship", label: "A situationship" },
  { id: "friend_colleague", label: "Friends, or work" }
];

type Screen = "cover" | "story" | "where" | "who" | "words" | "questions" | "forecast";
const INTAKE: ReadonlyArray<Screen> = ["story", "where", "who", "words"];

const THREAT_TENSION: Record<ThreatLevel, number> = {
  BENIGN_LITERAL: 0.08,
  LOW_AMBIGUITY: 0.35,
  ELEVATED_IMPLICATURE: 0.72,
  CRITICAL_DIVERGENCE: 1
};

/** Best guess at the quoted line inside the story, for the loading screen. */
function guessQuote(narrative: string, explicit: string) {
  if (explicit.trim()) return explicit.trim();
  // Her reply is usually the last quoted line in the story.
  const all = [...narrative.matchAll(/["“]([^"”]{2,90})["”]/g)];
  return all.at(-1)?.[1] ?? narrative.slice(0, 60);
}

export default function DiagnosticConsole() {
  const reduce = useReducedMotion();
  const [vault, setVault] = useState<VaultState>(DEFAULT_VAULT_STATE);
  const [vaultOpen, setVaultOpen] = useState(false);

  const [screen, setScreen] = useState<Screen>("cover");
  const [narrative, setNarrative] = useState("");
  const [explicitUtterance, setExplicitUtterance] = useState("");
  const [channel, setChannel] = useState<DeliveryChannel | undefined>();
  const [relationshipStage, setRelationshipStage] = useState<RelationshipStage | undefined>();

  const [pulse, setPulse] = useState({ key: 0, strength: 0.9 });
  const storyRef = useRef<HTMLTextAreaElement>(null);
  const wordsRef = useRef<HTMLInputElement>(null);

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

  // Focus the field on text screens, Typeform-style.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (screen === "story") storyRef.current?.focus();
      if (screen === "words") wordsRef.current?.focus();
    }, 450);
    return () => window.clearTimeout(t);
  }, [screen]);

  const fire = (strength = 0.9) => setPulse((p) => ({ key: p.key + 1, strength }));

  const go = (next: Screen) => {
    setScreen(next);
    setErrorMsg(null);
    window.scrollTo({ top: 0 });
    fire(0.5);
  };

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

  const tension =
    screen === "forecast" && dossier
      ? THREAT_TENSION[dossier.audit.threatLevel]
      : livePreview
        ? 1 - livePreview.audit.normalizedCertainty
        : 0.22 + Math.min(0.35, narrative.length / 1400);

  // ponytail: a joke barometer, not a measurement. 1018 hPa is calm, ~975 hPa is a hurricane.
  const pressure = Math.round(1018 - tension * 44);

  const runIntake = async (overrideVault?: VaultState) => {
    const activeVault = overrideVault ?? vault;
    if (activeVault.primary.provider !== "heuristic" && !activeVault.primary.apiKey?.trim()) {
      setErrorMsg("No forecast without an engine. Add an API key, or use the offline simulator.");
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    fire(1.4);

    try {
      const res = await fetch("/api/analyze/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          narrative,
          explicitUtterance: explicitUtterance.trim() || undefined,
          channel: channel ?? "in_person",
          relationshipStage: relationshipStage ?? "committed",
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
      if (!res.ok || !json.intake) throw new Error(json.error || "The forecast could not start.");

      setIntakeData(json.intake);
      setSignals(json.signals ?? []);
      setEvidence(json.evidence ?? []);
      setAnswers({});
      go("questions");
      if (json.intake.councilNote) setErrorMsg(json.intake.councilNote);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "The forecast could not start.");
    } finally {
      setLoading(false);
    }
  };

  const runVerdict = async () => {
    if (!intakeData) return;
    setErrorMsg(null);
    setLoading(true);
    fire(1.4);

    try {
      const answerList: QuestionAnswer[] = Object.entries(answers).map(
        ([questionId, optionId]) => ({ questionId, optionId })
      );
      const res = await fetch("/api/analyze/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          narrative,
          channel: channel ?? "in_person",
          relationshipStage: relationshipStage ?? "committed",
          intake: intakeData,
          signals,
          evidence,
          answers: answerList,
          primaryCredential: vault.primary
        })
      });
      const json = (await res.json()) as { error?: string; dossier?: ForensicDossier };
      if (!res.ok || !json.dossier) throw new Error(json.error || "The forecast could not be issued.");

      setDossier(json.dossier);
      go("forecast");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "The forecast could not be issued.");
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

  const reset = () => {
    setDossier(null);
    setIntakeData(null);
    setAnswers({});
    go("cover");
  };

  const loadExample = (ex: ExampleCase) => {
    setNarrative(ex.narrative);
    setChannel(ex.channel);
    setRelationshipStage(ex.stage);
    setExplicitUtterance("");
    fire(1);
    go("story");
  };

  const intakeIdx = INTAKE.indexOf(screen);
  const back = () => {
    if (intakeIdx > 0) go(INTAKE[intakeIdx - 1]!);
    else go("cover");
  };

  // One keyboard handler for the whole intake, Typeform-style.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (vaultOpen || loading) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA";

      if (screen === "cover" && e.key === "Enter" && !typing) {
        e.preventDefault();
        go("story");
      } else if (screen === "where" || screen === "who") {
        if (typing) return;
        const i = optionKeyIndex(e);
        const list = screen === "where" ? CHANNELS : STAGES;
        const opt = list[i];
        if (opt) pick(screen, opt.id);
        else if (e.key === "Enter") {
          const chosen = screen === "where" ? channel : relationshipStage;
          if (chosen) go(screen === "where" ? "who" : "words");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const advanceTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const pick = (which: "where" | "who", id: string) => {
    if (which === "where") setChannel(id as DeliveryChannel);
    else setRelationshipStage(id as RelationshipStage);
    fire(0.7);
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => go(which === "where" ? "who" : "words"), 420);
  };

  const progress =
    intakeIdx >= 0
      ? (intakeIdx + 1) / (INTAKE.length + 1)
      : screen === "questions" && intakeData
        ? (Object.keys(answers).length + 1) / (intakeData.questions.length + 1)
        : screen === "forecast"
          ? 1
          : 0;

  const screenMotion = reduce
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 60, filter: "blur(8px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -40, filter: "blur(6px)" },
        transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as const }
      };

  const SHELL = "relative z-10 mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-center px-5 pb-20 pt-28 md:px-10";
  const QUESTION = "font-display text-[clamp(2.3rem,5.6vw,5.2rem)] font-semibold leading-[0.98] tracking-[-0.035em]";
  const HELP = "mt-4 max-w-[52ch] text-lg leading-relaxed text-fg-muted";

  return (
    <div className="relative min-h-[100dvh] overflow-x-clip">
      <PressureMap
        tension={tension}
        pulseKey={pulse.key}
        pulseStrength={pulse.strength}
        scanning={loading}
        className="fixed inset-0 z-0 h-[100dvh] w-full"
      />
      <div className="map-scrim" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-30 h-[3px] origin-left bg-signal"
        initial={false}
        animate={{ scaleX: progress }}
        transition={{ type: "spring", stiffness: 120, damping: 24 }}
      />

      <header className="fixed inset-x-0 top-0 z-20 bg-gradient-to-b from-lab via-lab/80 to-transparent pb-4">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 md:px-10">
          <button type="button" onClick={reset} className="group flex items-baseline gap-3 text-left">
            <span className="font-mono text-sm font-medium tracking-[0.2em]">S.U.B.T.E.X.T.</span>
            <span className="hidden text-sm text-fg-muted transition-colors group-hover:text-fg md:inline">
              The Emotional Weather Service
            </span>
          </button>
          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-lab/60 px-3.5 text-sm text-fg-muted backdrop-blur-md transition-colors hover:border-line-strong hover:text-fg"
          >
            <span className="max-w-[18ch] truncate">{hasValidKey ? providerName : "Add an engine"}</span>
            <Settings2 size={15} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Barometer readout: decorative, tied to the live tension. */}
      {screen !== "forecast" && (
        <div aria-hidden="true" className="pointer-events-none fixed bottom-6 right-6 z-20 hidden text-right font-mono text-xs text-fg-muted md:block">
          <div className="text-2xl tabular-nums text-fg">{pressure} hPa</div>
          <div className="mt-1">
            {tension > 0.7 ? "Pressure falling fast" : tension > 0.4 ? "Pressure falling" : "Pressure steady"}
          </div>
        </div>
      )}

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed inset-x-0 top-20 z-20 mx-auto w-[min(92vw,720px)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-surface border border-signal/50 bg-lab/90 px-4 py-3 text-sm backdrop-blur-md">
              <span className="inline-flex items-center gap-2">
                <AlertCircle size={16} strokeWidth={1.75} className="shrink-0 text-signal" />
                {errorMsg}
              </span>
              {!hasValidKey && (
                <div className="flex gap-2">
                  <Button variant="ghost" className="h-9 px-4" onClick={() => setVaultOpen(true)}>
                    Add key
                  </Button>
                  <Button className="h-9 px-4" onClick={runSimulator}>
                    Use simulator
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading: the barometer reads her words. */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="status"
            className="fixed inset-0 z-40 flex flex-col justify-center bg-lab/70 px-5 backdrop-blur-[2px] md:px-10"
          >
            <div className="mx-auto w-full max-w-[1400px]">
              <p className="text-lg text-fg-muted">
                {screen === "questions" ? "Running the models" : "Reading the barometer"}
              </p>
              <p className="mt-4 max-w-[18ch] break-words font-display text-[clamp(2.6rem,8vw,7.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
                &ldquo;
                <ScrambleText
                  text={
                    screen === "questions" && intakeData
                      ? intakeData.extractedUtterance
                      : guessQuote(narrative, explicitUtterance)
                  }
                />
                &rdquo;
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {screen === "cover" && (
            <motion.div key="cover" {...screenMotion}>
              <section className="relative z-10 mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-end px-5 pb-16 pt-28 md:px-10 md:pb-20">
                <h1 className="font-display text-[clamp(3.4rem,10.5vw,10.5rem)] font-bold leading-[0.86] tracking-[-0.055em]">
                  Is it fine,
                  <br />
                  or is it <span className="text-signal">fine</span>?
                </h1>
                <div className="mt-10 flex flex-wrap items-end justify-between gap-8">
                  <p className="max-w-[38ch] text-lg leading-relaxed text-fg-muted md:text-xl">
                    The Emotional Weather Service reads what she said and forecasts what happens next.
                  </p>
                  <div className="flex items-center gap-4">
                    <span className="hidden text-sm text-fg-muted sm:inline">
                      press <Kbd>Enter</Kbd>
                    </span>
                    <Button className="h-14 px-8 text-base" onClick={() => go("story")}>
                      Get the forecast <ArrowRight size={18} strokeWidth={1.75} />
                    </Button>
                  </div>
                </div>
              </section>

              <section className="relative z-10 mx-auto max-w-[1400px] px-5 pb-28 md:px-10">
                <h2 className="text-xl font-medium text-fg-muted">Recent storms</h2>
                <ul className="mt-6 border-b border-line">
                  {EXAMPLES.map((ex) => (
                    <li key={ex.id} className="border-t border-line">
                      <button
                        type="button"
                        onClick={() => loadExample(ex)}
                        onMouseEnter={() => fire(0.25)}
                        className="group flex w-full items-baseline justify-between gap-6 py-6 text-left"
                      >
                        <span className="font-display text-3xl font-semibold tracking-[-0.03em] transition-[color,transform] duration-300 group-hover:translate-x-3 group-hover:text-signal md:text-6xl">
                          &ldquo;{ex.quote}&rdquo;
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-2 text-sm text-fg-muted group-hover:text-fg">
                          <span className="hidden sm:inline">{CHANNELS.find((c) => c.id === ex.channel)?.label}</span>
                          <ArrowUpRight size={18} strokeWidth={1.75} className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </motion.div>
          )}

          {screen === "story" && (
            <motion.section key="story" {...screenMotion} className={SHELL}>
              <label htmlFor="story" className={`${QUESTION} max-w-[14ch]`}>
                Describe the conditions.
              </label>
              <p className={HELP}>What happened, and what did she say? Forecasters love detail.</p>
              <textarea
                id="story"
                ref={storyRef}
                value={narrative}
                onChange={(e) => {
                  setNarrative(e.target.value);
                  if (e.target.value.length % 6 === 0) fire(0.15);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && narrative.trim().length > 1) {
                    e.preventDefault();
                    go("where");
                  }
                }}
                placeholder="She said she was fine. She was not fine..."
                rows={3}
                className="field-reset mt-10 block min-h-[120px] w-full max-w-[60rem] [field-sizing:content] border-b-2 border-line-strong pb-4 font-display text-2xl leading-snug tracking-[-0.01em] transition-colors focus:border-signal md:text-4xl"
              />
              <StepActions
                onBack={back}
                onNext={() => go("where")}
                nextDisabled={narrative.trim().length < 2}
                hint={<>press <Kbd>Ctrl</Kbd> <Kbd>Enter</Kbd></>}
              />
            </motion.section>
          )}

          {screen === "where" && (
            <motion.section key="where" {...screenMotion} className={SHELL}>
              <h2 className={QUESTION}>Where did it happen?</h2>
              <p className={HELP}>Tone travels differently through a screen.</p>
              <div className="mt-10 max-w-[60rem]">
                <OptionRows
                  options={CHANNELS}
                  selectedId={channel}
                  onPick={(id) => pick("where", id)}
                  onHover={() => fire(0.12)}
                />
              </div>
              <StepActions onBack={back} onNext={() => go("who")} nextDisabled={!channel} hint={<>press <Kbd>A</Kbd> to <Kbd>D</Kbd></>} />
            </motion.section>
          )}

          {screen === "who" && (
            <motion.section key="who" {...screenMotion} className={SHELL}>
              <h2 className={QUESTION}>What are you two?</h2>
              <p className={HELP}>Same words, very different weather.</p>
              <div className="mt-10 max-w-[60rem]">
                <OptionRows
                  options={STAGES}
                  selectedId={relationshipStage}
                  onPick={(id) => pick("who", id)}
                  onHover={() => fire(0.12)}
                />
              </div>
              <StepActions onBack={back} onNext={() => go("words")} nextDisabled={!relationshipStage} hint={<>press <Kbd>A</Kbd> to <Kbd>E</Kbd></>} />
            </motion.section>
          )}

          {screen === "words" && (
            <motion.section key="words" {...screenMotion} className={SHELL}>
              <label htmlFor="words" className={`${QUESTION} max-w-[16ch]`}>
                Her exact words?
              </label>
              <p className={HELP}>Optional. Leave it blank and we will find the line in your story.</p>
              <div className="mt-10 flex max-w-[60rem] items-baseline gap-2 border-b-2 border-line-strong pb-3 transition-colors focus-within:border-signal">
                <span className="font-display text-4xl text-fg-faint md:text-6xl">&ldquo;</span>
                <input
                  id="words"
                  ref={wordsRef}
                  type="text"
                  value={explicitUtterance}
                  onChange={(e) => setExplicitUtterance(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void runIntake();
                    }
                  }}
                  placeholder="ok."
                  className="field-reset w-full font-display text-4xl tracking-[-0.03em] md:text-6xl"
                />
                <span className="font-display text-4xl text-fg-faint md:text-6xl">&rdquo;</span>
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <Button variant="quiet" className="-ml-3 px-3" onClick={back}>
                  <ArrowLeft size={16} strokeWidth={1.75} /> Back
                </Button>
                <Button className="h-14 px-8 text-base" onClick={() => void runIntake()}>
                  Read the weather <ArrowRight size={18} strokeWidth={1.75} />
                </Button>
                {!hasValidKey && (
                  <Button variant="ghost" onClick={runSimulator}>
                    Use the offline simulator
                  </Button>
                )}
                <span className="ml-2 hidden text-sm text-fg-muted sm:inline">
                  press <Kbd>Enter</Kbd>
                </span>
              </div>
            </motion.section>
          )}

          {screen === "questions" && intakeData && (
            <motion.div key="questions" {...screenMotion}>
              <QuestionStage
                intake={intakeData}
                answers={answers}
                liveRanked={livePreview?.rankedHypotheses ?? []}
                liveAudit={livePreview?.audit ?? null}
                loading={loading}
                onSelectAnswer={(qId, optId, isUnknown) => {
                  setAnswers((prev) => ({ ...prev, [qId]: optId }));
                  // ponytail: spike size keys off "unknown" only; wire option likelihoods for a truer spike.
                  fire(isUnknown ? 1.5 : 0.9);
                }}
                onHover={() => fire(0.12)}
                onCompileVerdict={() => void runVerdict()}
                onAbort={reset}
              />
            </motion.div>
          )}

          {screen === "forecast" && dossier && (
            <motion.div key="forecast" {...screenMotion} className="relative z-10">
              <DossierView dossier={dossier} onReset={reset} />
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

function StepActions({
  onBack,
  onNext,
  nextDisabled,
  hint
}: {
  onBack: () => void;
  onNext: () => void;
  nextDisabled: boolean;
  hint: React.ReactNode;
}) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3">
      <Button variant="quiet" className="-ml-3 px-3" onClick={onBack}>
        <ArrowLeft size={16} strokeWidth={1.75} /> Back
      </Button>
      <Button disabled={nextDisabled} onClick={onNext}>
        OK <ArrowRight size={16} strokeWidth={1.75} />
      </Button>
      <span className="ml-2 hidden text-sm text-fg-muted sm:inline">{hint}</span>
    </div>
  );
}
