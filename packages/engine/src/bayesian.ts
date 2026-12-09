import type {
  DetectedSignal,
  DiagnosticQuestion,
  EvidenceCategory,
  EvidenceSource,
  MathematicalAudit,
  PosteriorHypothesis,
  PragmaticHypothesis,
  QuestionAnswer,
  ThreatLevel
} from "./types.ts";

export const SOURCE_RELIABILITY_WEIGHTS: Record<EvidenceCategory, number> = {
  research: 1.0,
  github: 0.75,
  article: 0.7,
  meme: 0.35 // 65% Comedic Hyperbole Discount applied to internet memes
};

export const MEME_HYPERBOLE_DISCOUNT = 0.35;

const MIN_PROBABILITY_FLOOR = 0.03;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Normalizes a probability vector while enforcing Cromwell's Rule floor
 * so no hypothesis is mathematically unreachable during Bayesian updates.
 */
export function normalizeDistribution(weights: number[]): number[] {
  if (weights.length === 0) return [];
  const floored = weights.map((w) =>
    Number.isFinite(w) ? Math.max(MIN_PROBABILITY_FLOOR, w) : MIN_PROBABILITY_FLOOR
  );
  const sum = floored.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) {
    return floored.map(() => 1 / floored.length);
  }
  return floored.map((v) => v / sum);
}

/**
 * Computes normalized Shannon Entropy in bits and normalized certainty [0..1].
 */
export function computeShannonMetrics(probabilities: number[]): {
  entropyBits: number;
  maxEntropyBits: number;
  normalizedCertainty: number;
} {
  const n = probabilities.length;
  if (n <= 1) {
    return { entropyBits: 0, maxEntropyBits: 0, normalizedCertainty: 1 };
  }
  const maxEntropyBits = Math.log2(n);
  let entropyBits = 0;
  for (const p of probabilities) {
    if (p > 1e-12) {
      entropyBits -= p * Math.log2(p);
    }
  }
  const normalizedCertainty = clamp(1 - entropyBits / maxEntropyBits, 0, 1);
  return {
    entropyBits: Number(entropyBits.toFixed(4)),
    maxEntropyBits: Number(maxEntropyBits.toFixed(4)),
    normalizedCertainty: Number(normalizedCertainty.toFixed(4))
  };
}

/**
 * Computes Jensen-Shannon Divergence in [0, 1] (base-2 logarithm) between two probability distributions.
 * Used when Multi-Model Council Consensus compares independent AI feature extractors.
 */
export function computeJensenShannonDivergence(pRaw: number[], qRaw: number[]): number {
  if (pRaw.length === 0 || pRaw.length !== qRaw.length) return 0;
  const p = normalizeDistribution(pRaw);
  const q = normalizeDistribution(qRaw);
  const m = p.map((pi, idx) => 0.5 * (pi + (q[idx] ?? pi)));

  const kl = (a: number[], b: number[]) =>
    a.reduce((sum, ai, i) => {
      const bi = b[i] ?? 1e-12;
      if (ai <= 1e-12 || bi <= 1e-12) return sum;
      return sum + ai * Math.log2(ai / bi);
    }, 0);

  const jsd = 0.5 * kl(p, m) + 0.5 * kl(q, m);
  return Number(clamp(jsd, 0, 1).toFixed(4));
}

/**
 * Calibrates initial AI priors with deterministic micro-linguistic signals
 * and reliability-weighted multi-source retrieval evidence.
 */
export function calibrateEvidencePriors(params: {
  hypotheses: PragmaticHypothesis[];
  signals: DetectedSignal[];
  evidence: EvidenceSource[];
}): number[] {
  const { hypotheses, signals, evidence } = params;
  if (hypotheses.length === 0) return [];

  const basePriors = normalizeDistribution(hypotheses.map((h) => h.initialPrior));

  // Aggregate deterministic linguistic shift (-1..+1)
  const netSignalShift = clamp(
    signals.reduce((acc, s) => acc + s.implicatureShift, 0),
    -0.75,
    0.95
  );

  // Aggregate reliability-weighted evidence pressure
  // Memes carry 0.35 weight so comedic exaggeration never overwhelms empirical context
  let weightedSubtextPressure = 0;
  let totalWeight = 0;
  for (const item of evidence) {
    const tierWeight = SOURCE_RELIABILITY_WEIGHTS[item.category] ?? 0.5;
    const w = tierWeight * clamp(item.relevanceScore, 0.1, 1.0);
    totalWeight += w;
    // Research/articles acknowledge nuance; memes push non-literal subtext harder before discount
    const itemDirection = item.category === "meme" ? 0.25 : 0.12;
    weightedSubtextPressure += w * itemDirection;
  }
  const avgEvidencePressure =
    totalWeight > 0 ? weightedSubtextPressure / Math.max(1, totalWeight) : 0;

  const combinedImplicatureBoost = clamp(
    netSignalShift * 0.45 + avgEvidencePressure * 0.35,
    -0.45,
    0.55
  );

  const adjusted = basePriors.map((prior, idx) => {
    const hyp = hypotheses[idx]!;
    if (hyp.isLiteralBaseline) {
      // Positive implicature boost reduces literal baseline; negative boost reinforces literal baseline
      return prior * Math.exp(-combinedImplicatureBoost);
    }
    const severityMultiplier =
      hyp.threatLevel === "CRITICAL_DIVERGENCE"
        ? 1.1
        : hyp.threatLevel === "ELEVATED_IMPLICATURE"
          ? 1.0
          : 0.85;
    return prior * Math.exp(combinedImplicatureBoost * severityMultiplier);
  });

  return normalizeDistribution(adjusted);
}

/**
 * Executes sequential Bayesian updates across the man's interrogation answers
 * and computes the complete deterministic MathematicalAudit.
 */
export function evaluateBayesianDiagnostic(params: {
  hypotheses: PragmaticHypothesis[];
  questions: DiagnosticQuestion[];
  answers: QuestionAnswer[];
  signals: DetectedSignal[];
  evidence: EvidenceSource[];
  councilDivergenceJSD?: number;
}): {
  rankedHypotheses: PosteriorHypothesis[];
  winningHypothesis: PosteriorHypothesis;
  audit: MathematicalAudit;
} {
  const {
    hypotheses,
    questions,
    answers,
    signals,
    evidence,
    councilDivergenceJSD = 0
  } = params;

  if (hypotheses.length === 0) {
    throw new Error("Bayesian engine requires at least one hypothesis.");
  }

  const evidenceAdjustedPriors = calibrateEvidencePriors({
    hypotheses,
    signals,
    evidence
  });

  let posteriors = [...evidenceAdjustedPriors];
  let unknownAnswersCount = 0;

  const questionMap = new Map(questions.map((q) => [q.id, q]));

  for (const ans of answers) {
    const question = questionMap.get(ans.questionId);
    if (!question) continue;
    const option = question.options.find((o) => o.id === ans.optionId);
    if (!option) continue;

    if (option.isUnknownOption) {
      unknownAnswersCount += 1;
      // Slight flatten toward uniform entropy when subject didn't pay attention
      const uniform = 1 / posteriors.length;
      posteriors = normalizeDistribution(
        posteriors.map((p) => 0.88 * p + 0.12 * uniform)
      );
      continue;
    }

    const updated = posteriors.map((prior, idx) => {
      const hypId = hypotheses[idx]!.id;
      const rawLikelihood = option.likelihoods[hypId] ?? 1.0;
      const likelihood = clamp(rawLikelihood, 0.08, 3.5);
      return prior * likelihood;
    });

    posteriors = normalizeDistribution(updated);
  }

  const combined: PosteriorHypothesis[] = hypotheses.map((hyp, idx) => {
    const evPrior = Number((evidenceAdjustedPriors[idx] ?? 0).toFixed(4));
    const post = Number((posteriors[idx] ?? 0).toFixed(4));
    return {
      ...hyp,
      initialPrior: Number(hyp.initialPrior.toFixed(4)),
      evidenceAdjustedPrior: evPrior,
      finalPosterior: post,
      deltaFromPrior: Number((post - hyp.initialPrior).toFixed(4))
    };
  });

  const rankedHypotheses = [...combined].sort(
    (a, b) => b.finalPosterior - a.finalPosterior
  );
  const winningHypothesis = rankedHypotheses[0]!;
  const runnerUpPosterior = rankedHypotheses[1]?.finalPosterior ?? 0;

  // 1. Shannon Certainty
  const { entropyBits, maxEntropyBits, normalizedCertainty } =
    computeShannonMetrics(posteriors);

  // 2. Top-2 Dominance Margin
  const dominanceMargin = Number(
    clamp(winningHypothesis.finalPosterior - runnerUpPosterior, 0, 1).toFixed(4)
  );

  // 3. Multi-Source Evidence Coverage
  const sourceCounts: Record<EvidenceCategory, number> = {
    research: 0,
    github: 0,
    article: 0,
    meme: 0
  };
  for (const src of evidence) {
    sourceCounts[src.category] = (sourceCounts[src.category] ?? 0) + 1;
  }
  const categoriesCovered = Object.values(sourceCounts).filter((c) => c > 0).length;
  const weightedEvidenceVolume =
    sourceCounts.research * 0.32 +
    sourceCounts.github * 0.2 +
    sourceCounts.article * 0.2 +
    sourceCounts.meme * 0.1;
  const evidenceCorroborationScore = Number(
    clamp(0.35 + categoriesCovered * 0.11 + Math.min(0.25, weightedEvidenceVolume * 0.1), 0.35, 1.0).toFixed(4)
  );

  // 4. Subject Situational Awareness Penalty (punishes "I don't know" answers)
  const answeredRatio =
    questions.length > 0
      ? clamp(answers.length / questions.length, 0.35, 1.0)
      : 1.0;
  const situationalAwarenessFactor = Number(
    clamp((1 - 0.14 * unknownAnswersCount) * (0.7 + 0.3 * answeredRatio), 0.45, 1.0).toFixed(4)
  );

  // 5. Multi-Model Council Consensus Factor
  const councilConsensusFactor = Number(
    clamp(1 - 0.35 * clamp(councilDivergenceJSD, 0, 1), 0.65, 1.0).toFixed(4)
  );

  // Deterministic Final Confidence Score [15..98]
  const rawBaseConfidence =
    100 *
    (0.48 * normalizedCertainty +
      0.37 * dominanceMargin +
      0.15 * evidenceCorroborationScore);

  const calibratedConfidence =
    (18 + 0.84 * rawBaseConfidence) *
    situationalAwarenessFactor *
    councilConsensusFactor;

  const confidenceScore = Math.round(clamp(calibratedConfidence, 15, 98));

  const threatLevel: ThreatLevel = winningHypothesis.threatLevel;

  const audit: MathematicalAudit = {
    confidenceScore,
    shannonEntropyBits: entropyBits,
    maxPossibleEntropyBits: maxEntropyBits,
    normalizedCertainty,
    dominanceMargin,
    evidenceCorroborationScore,
    memeHyperboleDiscountApplied: MEME_HYPERBOLE_DISCOUNT,
    unknownAnswersCount,
    situationalAwarenessFactor,
    councilConsensusFactor,
    sourceCounts,
    threatLevel
  };

  return {
    rankedHypotheses,
    winningHypothesis,
    audit
  };
}

/**
 * Deterministically computes tactical response survival probabilities from the Bayesian audit
 * so the LLM writer cannot invent arbitrary percentages for recommended responses.
 */
export function computeProtocolSurvivalOdds(audit: MathematicalAudit): {
  optimal: number;
  safeProbe: number;
  fatalError: number;
} {
  const threatPenalty =
    audit.threatLevel === "CRITICAL_DIVERGENCE"
      ? 12
      : audit.threatLevel === "ELEVATED_IMPLICATURE"
        ? 6
        : 0;

  const optimal = Math.round(
    clamp(74 + audit.confidenceScore * 0.22 - threatPenalty * 0.4, 62, 96)
  );
  const safeProbe = Math.round(
    clamp(64 + audit.situationalAwarenessFactor * 18 - threatPenalty * 0.3, 51, 88)
  );
  const fatalError = Math.round(
    clamp(24 - threatPenalty * 1.1 - audit.dominanceMargin * 12, 2, 26)
  );

  return { optimal, safeProbe, fatalError };
}
