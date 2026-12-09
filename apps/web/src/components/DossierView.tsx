"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Copy, Link2, RotateCcw } from "lucide-react";
import type { EvidenceCategory, ForensicDossier, ThreatLevel } from "@subtext/engine";
import { Button, Counter } from "./LabPrimitives";

interface DossierViewProps {
  dossier: ForensicDossier;
  initialVotes?: { accurate: number; partial: number; wrong: number };
  onReset?: () => void;
}

const FORECAST: Record<ThreatLevel, { title: string; line: string }> = {
  BENIGN_LITERAL: { title: "Clear skies", line: "She meant exactly what she said. Enjoy the weather." },
  LOW_AMBIGUITY: { title: "Light cloud", line: "A little subtext in the air. Nothing a good question can't clear." },
  ELEVATED_IMPLICATURE: { title: "Storm watch", line: "Conditions are building. Read the advisory before you reply." },
  CRITICAL_DIVERGENCE: { title: "Hurricane warning", line: "She meant the opposite. Do not say “but you said”." }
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

  const audit = dossier.audit;
  const forecast = FORECAST[audit.threatLevel];
  const evidence = tab === "all" ? dossier.evidence : dossier.evidence.filter((e) => e.category === tab);
  const rank = (c: string) => (c === "OPTIMAL_RESPONSE" ? 0 : c === "FATAL_ERROR_AVOID" ? 2 : 1);
  const protocols = [...dossier.tacticalProtocols].sort((a, b) => rank(a.classification) - rank(b.classification));
  const best = protocols[0]?.classification === "OPTIMAL_RESPONSE" ? protocols[0] : undefined;
  const rest = best ? protocols.slice(1) : protocols;

  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 30 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true },
          transition: { duration: 0.8, delay, ease: EASE }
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

  const tickerItems = [
    `${forecast.title} in effect`,
    `“${dossier.extractedUtterance}”`,
    ...dossier.detectedSignals.map((s) => s.label),
    `Forecast confidence ${audit.confidenceScore}%`
  ];

  return (
    <article className="pb-24">
      {/* Broadcast hero */}
      <section className="mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-end px-5 pb-12 pt-24 md:px-10">
        <div className="mb-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <span className="font-mono text-xs text-fg-muted">Forecast {dossier.caseId}</span>
          <div className="flex gap-2">
            <Button variant="ghost" className="h-10 bg-lab/50 px-4 backdrop-blur-md" onClick={() => void copyLink()}>
              {copiedLink ? <Check size={15} strokeWidth={1.75} /> : <Link2 size={15} strokeWidth={1.75} />}
              {copiedLink ? "Link copied" : "Share"}
            </Button>
            {onReset && (
              <Button variant="ghost" className="h-10 bg-lab/50 px-4 backdrop-blur-md" onClick={onReset}>
                <RotateCcw size={15} strokeWidth={1.75} /> New forecast
              </Button>
            )}
          </div>
        </div>

        <h1
          aria-label={forecast.title}
          className="mt-16 font-display text-[clamp(3.6rem,13vw,13rem)] font-bold leading-[0.84] tracking-[-0.06em]"
        >
          {forecast.title.split(" ").map((word, wi) => (
            <span key={wi} aria-hidden="true" className="mr-[0.18em] inline-block overflow-hidden whitespace-nowrap pb-[0.06em] align-bottom">
              {word.split("").map((ch, ci) => (
                <motion.span
                  key={ci}
                  className={`inline-block ${wi === 1 ? "text-signal" : ""}`}
                  initial={reduce ? false : { y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.9, delay: 0.15 + (wi * 6 + ci) * 0.035, ease: EASE }}
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          ))}
        </h1>
        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.8 }}
          className="mt-6 max-w-[44ch] text-xl leading-relaxed text-fg-muted md:text-2xl"
        >
          {forecast.line}
        </motion.p>

        <div className="mt-14 grid gap-10 border-t border-line pt-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:gap-16">
          <div>
            <p className="text-sm text-fg-muted">She said</p>
            <p className="mt-2 font-display text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-fg-muted md:text-5xl">
              <motion.span
                style={{
                  backgroundImage: "linear-gradient(var(--signal), var(--signal))",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "0 58%"
                }}
                initial={reduce ? false : { backgroundSize: "0% 4px" }}
                animate={{ backgroundSize: "100% 4px" }}
                transition={{ duration: 1.1, delay: 1.2, ease: EASE }}
              >
                &ldquo;{dossier.extractedUtterance}&rdquo;
              </motion.span>
            </p>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 1.8, ease: EASE }}
              className="mt-8"
            >
              <p className="text-sm text-signal">She meant</p>
              <p className="mt-2 max-w-[34ch] text-2xl font-medium leading-snug tracking-[-0.01em] md:text-3xl">
                {dossier.executiveTranslation}
              </p>
            </motion.div>
          </div>

          <div>
            <p className="font-display text-[clamp(4.5rem,9vw,8rem)] font-bold leading-[0.85] tracking-[-0.05em]">
              <Counter value={audit.confidenceScore} />
              <span className="text-[0.45em] text-fg-muted">%</span>
            </p>
            <p className="mt-2 text-sm text-fg-muted">forecast confidence</p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <Stat label="Top reading" value={`${(dossier.winningHypothesis.finalPosterior * 100).toFixed(1)}%`} />
              <Stat label="Lead over next" value={`+${(audit.dominanceMargin * 100).toFixed(1)}%`} />
              <Stat label="Entropy" value={`${audit.shannonEntropyBits.toFixed(2)} b`} />
              <Stat label="Fog (unknowns)" value={String(audit.unknownAnswersCount)} />
            </dl>
          </div>
        </div>
      </section>

      {/* Broadcast ticker: the one marquee */}
      <div className="ticker-wrap overflow-hidden border-y border-signal/40 bg-signal py-3 text-lab">
        <div className="ticker" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0">
              {tickerItems.map((item, i) => (
                <span key={`${copy}-${i}`} className="flex items-center whitespace-nowrap px-6 font-display text-lg font-semibold tracking-[-0.01em]">
                  {item}
                  <span className="ml-12 inline-block h-2 w-2 rotate-45 bg-lab/70" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10">
        {/* Advisories */}
        <section className="pt-28">
          <motion.h2 {...reveal()} className="font-display text-[clamp(2.4rem,6vw,5rem)] font-bold leading-none tracking-[-0.045em]">
            Advisories
          </motion.h2>

          {best && (
            <motion.div {...reveal(0.05)} className="mt-10 rounded-surface bg-fg p-7 text-lab md:p-12">
              <div className="flex flex-wrap items-baseline justify-between gap-4 text-sm">
                <span className="font-medium">Recommended route</span>
                <span className="font-mono tabular-nums">{best.survivalProbability}% chance it goes well</span>
              </div>
              <p className="mt-6 max-w-[30ch] font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] md:text-5xl">
                &ldquo;{best.script}&rdquo;
              </p>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
                <p className="max-w-[56ch] text-base leading-relaxed text-lab/70">{best.predictedOutcome}</p>
                <Button
                  className="bg-lab text-fg hover:bg-lab-raised"
                  onClick={() => void copyScript(best.script, -1)}
                >
                  {copiedIdx === -1 ? <Check size={16} strokeWidth={1.75} /> : <Copy size={16} strokeWidth={1.75} />}
                  {copiedIdx === -1 ? "Copied" : "Copy line"}
                </Button>
              </div>
            </motion.div>
          )}

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {rest.map((p, i) => {
              const fatal = p.classification === "FATAL_ERROR_AVOID";
              return (
                <motion.div
                  key={i}
                  {...reveal(0.08 * i)}
                  className={`flex flex-col justify-between gap-6 rounded-surface border p-6 md:p-8 ${
                    fatal ? "border-signal/60 bg-signal/[0.06]" : "border-line bg-lab/70 backdrop-blur-sm"
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <span className={fatal ? "font-medium text-signal" : "text-fg-muted"}>
                        {fatal ? "Do not travel" : "Scenic route"}
                      </span>
                      <span className="font-mono tabular-nums text-fg-muted">{p.survivalProbability}%</span>
                    </div>
                    <p className={`mt-4 font-display text-2xl font-medium leading-snug tracking-[-0.02em] ${fatal ? "text-fg-muted line-through decoration-signal decoration-2" : ""}`}>
                      &ldquo;{p.script}&rdquo;
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-fg-muted">{p.predictedOutcome}</p>
                  </div>
                  {!fatal && (
                    <Button variant="ghost" className="h-10 self-start px-4" onClick={() => void copyScript(p.script, i)}>
                      {copiedIdx === i ? <Check size={15} strokeWidth={1.75} /> : <Copy size={15} strokeWidth={1.75} />}
                      {copiedIdx === i ? "Copied" : "Copy line"}
                    </Button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Ensemble */}
        <section className="pt-32">
          <motion.h2 {...reveal()} className="max-w-[14ch] font-display text-[clamp(2.4rem,6vw,5rem)] font-bold leading-none tracking-[-0.045em]">
            Every model we ran
          </motion.h2>
          <ol className="mt-12 space-y-10">
            {dossier.rankedHypotheses.map((hyp, i) => {
              const pct = Math.round(hyp.finalPosterior * 100);
              const delta = Math.round(hyp.deltaFromPrior * 100);
              return (
                <motion.li key={hyp.id} {...reveal(i * 0.06)} className="grid grid-cols-[5.5rem_1fr] gap-x-6 md:grid-cols-[11rem_1fr] md:gap-x-10">
                  <div className={`font-display text-5xl font-bold leading-none tracking-[-0.05em] tabular-nums md:text-8xl ${i === 0 ? "text-signal" : "text-fg/70"}`}>
                    {pct}
                    <span className="text-[0.4em]">%</span>
                  </div>
                  <div className="min-w-0 pt-1">
                    <h3 className="text-xl font-medium md:text-2xl">
                      {hyp.label}
                      {hyp.isLiteralBaseline && <span className="ml-2 align-middle text-sm font-normal text-fg-muted">the literal reading</span>}
                    </h3>
                    <motion.div
                      className={`mt-3 h-[3px] origin-left rounded-full ${i === 0 ? "bg-signal" : "bg-fg/30"}`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                      initial={reduce ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.1, delay: i * 0.08, ease: EASE }}
                    />
                    <p className="mt-3 max-w-[64ch] text-base leading-relaxed text-fg-muted">{hyp.decodedMeaning}</p>
                    <p className="mt-2 font-mono text-xs text-fg-faint">
                      {delta >= 0 ? `+${delta}` : delta} pts from the first guess
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </section>

        {/* Notes */}
        <section className="grid gap-12 pt-32 md:grid-cols-2 md:gap-16">
          <motion.div {...reveal()}>
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] md:text-4xl">The meteorology</h2>
            <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-fg-muted">{dossier.clinicalAnalysis}</p>
          </motion.div>
          <motion.div {...reveal(0.1)}>
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] md:text-4xl">Where you stand</h2>
            <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-fg-muted">{dossier.situationalDiagnosis}</p>
          </motion.div>
        </section>

        {/* Stations */}
        <section className="pt-32">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-[clamp(2.4rem,6vw,5rem)] font-bold leading-none tracking-[-0.045em]">
              Weather stations
            </h2>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter sources">
              {TABS.map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`rounded-full px-4 py-2 text-sm transition-colors ${
                    tab === key ? "bg-fg text-lab" : "text-fg-muted hover:bg-fg/[0.06] hover:text-fg"
                  }`}
                >
                  {label} <span className="font-mono tabular-nums opacity-60">{count}</span>
                </button>
              ))}
            </div>
          </div>

          {evidence.length === 0 ? (
            <p className="mt-10 rounded-surface border border-dashed border-line-strong p-10 text-center text-fg-muted">
              No stations reporting in this category.
            </p>
          ) : (
            <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:-mx-10 md:px-10">
              {evidence.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex w-[82vw] max-w-[380px] shrink-0 snap-start flex-col justify-between rounded-surface border border-line bg-lab/80 p-6 backdrop-blur-sm transition-colors hover:border-signal/60"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-lg font-medium leading-snug group-hover:text-signal">{item.title}</h3>
                      <ArrowUpRight size={18} strokeWidth={1.75} className="mt-1 shrink-0 text-fg-muted transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-signal" />
                    </div>
                    <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-fg-muted">{item.snippet}</p>
                  </div>
                  <p className="mt-6 text-xs text-fg-faint">
                    {item.sourceName}
                    {item.year ? `, ${item.year}` : ""}
                  </p>
                </a>
              ))}
            </div>
          )}
        </section>

        {/* Vote */}
        <section className="pt-32">
          <motion.h2 {...reveal()} className="font-display text-[clamp(2.4rem,7vw,6rem)] font-bold leading-[0.95] tracking-[-0.05em]">
            Did the forecast <span className="text-signal">hold</span>?
          </motion.h2>
          <div className="mt-10 flex flex-wrap gap-3">
            {(
              [
                ["accurate", "Spot on"],
                ["partial", "Partly"],
                ["wrong", "Way off"]
              ] as const
            ).map(([key, label]) => (
              <Button key={key} variant="ghost" className="h-14 bg-lab/60 px-7 text-base backdrop-blur-md" disabled={hasVoted} onClick={() => void vote(key)}>
                {label}
                <span className="font-mono tabular-nums text-fg-muted">{votes[key]}</span>
              </Button>
            ))}
          </div>
          {hasVoted && <p className="mt-4 text-fg-muted">Logged. The models thank you.</p>}
        </section>
      </div>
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
