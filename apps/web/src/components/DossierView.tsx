"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  RotateCcw,
  X
} from "lucide-react";
import type {
  EvidenceCategory,
  ForensicDossier,
  ThreatLevel
} from "@subtext/engine";
import { Button, Counter } from "./LabPrimitives";
import SignalTrace from "./SignalTrace";

interface DossierViewProps {
  dossier: ForensicDossier;
  initialVotes?: { accurate: number; partial: number; wrong: number };
  onReset?: () => void;
}

const THREAT: Record<ThreatLevel, { title: string; hot: boolean }> = {
  BENIGN_LITERAL: { title: "She meant it literally", hot: false },
  LOW_AMBIGUITY: { title: "Mild subtext", hot: false },
  ELEVATED_IMPLICATURE: { title: "There is a signal here", hot: true },
  CRITICAL_DIVERGENCE: { title: "She meant the opposite", hot: true }
};

const EASE = [0.16, 1, 0.3, 1] as const;

export default function DossierView({
  dossier,
  initialVotes = { accurate: 0, partial: 0, wrong: 0 },
  onReset
}: DossierViewProps) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<"all" | EvidenceCategory>("all");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [votes, setVotes] = useState(initialVotes);
  const [hasVoted, setHasVoted] = useState(false);

  const threat = THREAT[dossier.audit.threatLevel];
  const audit = dossier.audit;
  const evidence =
    tab === "all" ? dossier.evidence : dossier.evidence.filter((e) => e.category === tab);
  const protocols = [...dossier.tacticalProtocols].sort((a, b) => {
    const rank = (c: string) =>
      c === "OPTIMAL_RESPONSE" ? 0 : c === "FATAL_ERROR_AVOID" ? 2 : 1;
    return rank(a.classification) - rank(b.classification);
  });

  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true },
          transition: { duration: 0.7, delay, ease: EASE }
        };

  const copyLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/case/${dossier.caseId}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const copyScript = async (script: string, idx: number) => {
    await navigator.clipboard.writeText(script);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const vote = async (v: "accurate" | "partial" | "wrong") => {
    if (hasVoted) return;
    setHasVoted(true);
    setVotes((prev) => ({ ...prev, [v]: prev[v] + 1 }));
    try {
      const res = await fetch(`/api/cases/${dossier.caseId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vote: v })
      });
      if (res.ok) {
        const json = (await res.json()) as { votes?: typeof votes };
        if (json.votes) setVotes(json.votes);
      }
    } catch {
      // Keep optimistic count
    }
  };

  const TABS = [
    ["all", "All", dossier.evidence.length],
    ["research", "Research", audit.sourceCounts.research],
    ["github", "Datasets", audit.sourceCounts.github],
    ["article", "Essays", audit.sourceCounts.article],
    ["meme", "Folklore", audit.sourceCounts.meme]
  ] as const;

  return (
    <article className="mx-auto max-w-[1400px] px-4 pb-24 md:px-8">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-6">
        <span className="font-mono text-xs text-fg-muted">Case {dossier.caseId}</span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="h-9 px-4" onClick={() => void copyLink()}>
            {copiedLink ? <Check size={15} strokeWidth={1.75} /> : <Link2 size={15} strokeWidth={1.75} />}
            {copiedLink ? "Link copied" : "Share"}
          </Button>
          {onReset && (
            <Button variant="ghost" className="h-9 px-4" onClick={onReset}>
              <RotateCcw size={15} strokeWidth={1.75} />
              New case
            </Button>
          )}
        </div>
      </div>

      {/* Hero: literal vs meant */}
      <section className="grid gap-10 pt-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14 lg:pt-14">
        <div>
          <p className="text-sm text-fg-muted">She said</p>
          <h1 className="mt-2 text-4xl font-semibold leading-[1.1] tracking-tighter text-fg-muted md:text-6xl">
            {/* Inline background strike grows across wrapped lines in reading order. */}
            <motion.span
              style={{
                backgroundImage: "linear-gradient(var(--signal), var(--signal))",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "0 56%"
              }}
              initial={reduce ? false : { backgroundSize: "0% 3px" }}
              animate={{ backgroundSize: "100% 3px" }}
              transition={{ duration: 1.1, delay: 0.5, ease: EASE }}
            >
              &ldquo;{dossier.extractedUtterance}&rdquo;
            </motion.span>
          </h1>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.1, ease: EASE }}
            className="mt-10"
          >
            <p className="text-sm text-signal">She meant</p>
            <p className="mt-2 max-w-[32ch] text-2xl font-medium leading-snug tracking-tight md:text-4xl">
              {dossier.executiveTranslation}
            </p>
          </motion.div>
        </div>

        <div className="self-start overflow-hidden rounded-surface border border-line bg-lab-raised">
          <SignalTrace
            tension={(1 - audit.normalizedCertainty) * 0.6}
            className="h-[140px] border-b border-line bg-lab-sunk"
          />
          <div className="p-6">
            <div className="flex items-baseline gap-1">
              <Counter
                value={audit.confidenceScore}
                className="text-7xl font-semibold leading-none tracking-tighter md:text-8xl"
              />
              <span className="text-3xl font-semibold text-fg-muted">%</span>
            </div>
            <p className={`mt-2 text-base ${threat.hot ? "text-signal" : "text-fg"}`}>
              {threat.title}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-sm">
              <Stat label="Top reading" value={`${(dossier.winningHypothesis.finalPosterior * 100).toFixed(1)}%`} />
              <Stat label="Lead over next" value={`+${(audit.dominanceMargin * 100).toFixed(1)}%`} />
              <Stat label="Entropy" value={`${audit.shannonEntropyBits.toFixed(2)} / ${audit.maxPossibleEntropyBits.toFixed(2)} b`} />
              <Stat label="Unknown answers" value={String(audit.unknownAnswersCount)} />
            </dl>
          </div>
        </div>
      </section>

      {/* Reading */}
      <motion.section {...reveal()} className="mt-24 grid gap-10 border-t border-line pt-12 md:grid-cols-2 md:gap-14">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">How we read it</h2>
          <p className="mt-4 max-w-[62ch] leading-relaxed text-fg-muted">{dossier.clinicalAnalysis}</p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Where you stand</h2>
          <p className="mt-4 max-w-[62ch] leading-relaxed text-fg-muted">{dossier.situationalDiagnosis}</p>
        </div>
        {dossier.detectedSignals.length > 0 && (
          <div className="flex flex-wrap gap-2 md:col-span-2">
            {dossier.detectedSignals.map((sig) => (
              <span
                key={sig.id}
                title={sig.academicBasis}
                className="cursor-help rounded-full border border-line px-3 py-1.5 text-sm text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                {sig.label}
              </span>
            ))}
          </div>
        )}
      </motion.section>

      {/* What to say */}
      <section className="mt-24">
        <motion.h2 {...reveal()} className="text-3xl font-semibold tracking-tight md:text-4xl">
          What to say next
        </motion.h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {protocols.map((p, i) => {
            const fatal = p.classification === "FATAL_ERROR_AVOID";
            const best = p.classification === "OPTIMAL_RESPONSE";
            return (
              <motion.div
                key={i}
                {...reveal(i * 0.06)}
                className={`flex flex-col justify-between gap-6 rounded-surface border p-6 ${
                  best
                    ? "border-signal/40 bg-signal/[0.07] md:col-span-2 md:p-8"
                    : fatal
                      ? "border-dashed border-line-strong"
                      : "border-line bg-lab-raised"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className={best ? "text-signal" : "text-fg-muted"}>
                      {best ? "Best move" : fatal ? "Do not say this" : "Safe probe"}
                    </span>
                    <span className="font-mono tabular-nums text-fg-muted">
                      {p.survivalProbability}% goes well
                    </span>
                  </div>
                  <p
                    className={`mt-4 leading-snug ${
                      best ? "text-2xl font-medium md:text-3xl" : "text-xl"
                    } ${fatal ? "text-fg-muted line-through decoration-signal/70" : ""}`}
                  >
                    {p.script}
                  </p>
                  <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-fg-muted">
                    {p.predictedOutcome}
                  </p>
                </div>
                {fatal ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-fg-faint">
                    <X size={15} strokeWidth={1.75} /> Not copyable
                  </span>
                ) : (
                  <Button
                    variant={best ? "primary" : "ghost"}
                    className="self-start"
                    onClick={() => void copyScript(p.script, i)}
                  >
                    {copiedIdx === i ? <Check size={15} strokeWidth={1.75} /> : <Copy size={15} strokeWidth={1.75} />}
                    {copiedIdx === i ? "Copied" : "Copy line"}
                  </Button>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Every reading */}
      <section className="mt-24 grid gap-10 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)] lg:gap-14">
        <motion.div {...reveal()}>
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Every reading we weighed
          </h2>
          <p className="mt-4 max-w-[40ch] text-fg-muted">
            Odds after your answers, and how far each moved from where it started.
          </p>
        </motion.div>
        <ol className="space-y-8">
          {dossier.rankedHypotheses.map((hyp, i) => {
            const pct = Math.round(hyp.finalPosterior * 100);
            const delta = Math.round(hyp.deltaFromPrior * 100);
            return (
              <motion.li key={hyp.id} {...reveal(i * 0.05)} className="grid grid-cols-[1fr_auto] gap-x-6">
                <div className="min-w-0">
                  <h3 className={`text-lg font-medium ${i === 0 ? "text-fg" : "text-fg/80"}`}>
                    {hyp.label}
                    {hyp.isLiteralBaseline && (
                      <span className="ml-2 align-middle text-xs font-normal text-fg-muted">literal</span>
                    )}
                  </h3>
                  <motion.div
                    className={`mt-2 h-[3px] origin-left rounded-full ${i === 0 ? "bg-signal" : "bg-fg/35"}`}
                    style={{ width: `${Math.max(2, pct)}%` }}
                    initial={reduce ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: i * 0.07, ease: EASE }}
                  />
                  <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-fg-muted">
                    {hyp.decodedMeaning}
                  </p>
                </div>
                <div className="text-right">
                  <div className={`text-3xl font-semibold tabular-nums tracking-tight ${i === 0 ? "text-signal" : ""}`}>
                    {pct}%
                  </div>
                  <div className="font-mono text-xs tabular-nums text-fg-muted">
                    {delta >= 0 ? `+${delta}` : delta} pts
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </section>

      {/* Sources */}
      <section className="mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Sources</h2>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter sources">
            {TABS.map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                  tab === key ? "bg-fg text-lab" : "text-fg-muted hover:bg-fg/[0.06] hover:text-fg"
                }`}
              >
                {label} <span className="font-mono tabular-nums opacity-60">{count}</span>
              </button>
            ))}
          </div>
        </div>

        {evidence.length === 0 ? (
          <p className="mt-8 rounded-surface border border-dashed border-line-strong p-8 text-center text-fg-muted">
            No sources in this category for this case.
          </p>
        ) : (
          <div className="mt-8 columns-1 gap-4 md:columns-2">
            {evidence.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="group mb-4 block break-inside-avoid rounded-surface border border-line bg-lab-raised p-5 transition-colors hover:border-line-strong"
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-base font-medium leading-snug group-hover:text-signal">
                    {item.title}
                  </h3>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-fg-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal"
                  />
                </div>
                <p className="mt-1 text-xs text-fg-muted">
                  {item.sourceName}
                  {item.year ? `, ${item.year}` : ""}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-fg-muted">{item.snippet}</p>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Feedback */}
      <section className="mt-24 flex flex-col gap-6 rounded-surface border border-line bg-lab-raised p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Was this reading right?</h2>
          <p className="mt-1 text-sm text-fg-muted">Your vote calibrates the engine for the next case.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["accurate", "Spot on"],
              ["partial", "Partly"],
              ["wrong", "Wrong"]
            ] as const
          ).map(([key, label]) => (
            <Button key={key} variant="ghost" disabled={hasVoted} onClick={() => void vote(key)}>
              {label}
              <span className="font-mono tabular-nums text-fg-muted">{votes[key]}</span>
            </Button>
          ))}
        </div>
      </section>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="mt-0.5 font-mono tabular-nums text-fg">{value}</dd>
    </div>
  );
}
