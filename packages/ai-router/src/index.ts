import {
  computeJensenShannonDivergence,
  computeProtocolSurvivalOdds,
  normalizeDistribution,
  type DeliveryChannel,
  type DetectedSignal,
  type DiagnosticQuestion,
  type EvidenceSource,
  type IntakeExtractionResult,
  type MathematicalAudit,
  type PosteriorHypothesis,
  type PragmaticHypothesis,
  type RelationshipStage,
  type TacticalProtocol
} from "@subtext/engine";
import {
  callProviderJson,
  PROVIDER_CATALOG,
  type AIProviderId,
  type ProviderCredential,
  type ProviderMetadata
} from "./providers.ts";
import {
  buildIntakeSystemPrompt,
  buildIntakeUserPrompt,
  buildVerdictSystemPrompt,
  buildVerdictUserPrompt
} from "./prompts.ts";
import {
  runHeuristicIntakeSimulation,
  runHeuristicVerdictSimulation
} from "./fallback.ts";

export {
  PROVIDER_CATALOG,
  type AIProviderId,
  type ProviderCredential,
  type ProviderMetadata
};

interface RawIntakeAIResponse {
  extractedUtterance: string;
  situationSummary: string;
  pragmaticArchetype: string;
  searchKeywords: string[];
  hypotheses: PragmaticHypothesis[];
  questions: DiagnosticQuestion[];
}

interface RawVerdictAIResponse {
  executiveTranslation: string;
  clinicalAnalysis: string;
  situationalDiagnosis: string;
  tacticalProtocols: Array<{
    classification: "OPTIMAL_RESPONSE" | "SAFE_PROBE" | "FATAL_ERROR_AVOID";
    script: string;
    predictedOutcome: string;
  }>;
}

/**
 * Sanitizes AI-generated hypotheses & questions so mathematical invariants ALWAYS hold:
 * - Normalized priors summing to 1.0
 * - Guaranteed presence of at least 1 Literal Baseline hypothesis
 * - Appends the deterministic "Situational Blindness / I don't know" option to every question
 */
function sanitizeIntakeStructure(
  raw: RawIntakeAIResponse,
  modelUsed: string
): IntakeExtractionResult {
  const hyps = (raw.hypotheses ?? []).slice(0, 4);
  if (hyps.length < 2) {
    throw new Error("AI provider returned fewer than 2 pragmatic hypotheses.");
  }

  // Ensure at least one Literal Baseline exists
  if (!hyps.some((h) => h.isLiteralBaseline)) {
    const last = hyps[hyps.length - 1]!;
    last.isLiteralBaseline = true;
    last.threatLevel = "BENIGN_LITERAL";
  }

  const normalizedPriors = normalizeDistribution(
    hyps.map((h) => Number(h.initialPrior) || 0.25)
  );
  const cleanHypotheses: PragmaticHypothesis[] = hyps.map((h, i) => ({
    id: h.id || `h${i + 1}`,
    code: h.code || `HYP-0${i + 1}`,
    label: h.label || `Hypothesis ${i + 1}`,
    decodedMeaning: h.decodedMeaning || h.label,
    isLiteralBaseline: Boolean(h.isLiteralBaseline),
    threatLevel: h.threatLevel || "LOW_AMBIGUITY",
    initialPrior: Number((normalizedPriors[i] ?? 0.25).toFixed(4)),
    tags: Array.isArray(h.tags) ? h.tags : []
  }));

  const hypIds = cleanHypotheses.map((h) => h.id);

  const cleanQuestions: DiagnosticQuestion[] = (raw.questions ?? [])
    .slice(0, 4)
    .map((q, qIdx) => {
      const qId = q.id || `q${qIdx + 1}`;
      const baseOptions = (q.options ?? [])
        .filter((o) => !o.isUnknownOption)
        .slice(0, 3)
        .map((opt, oIdx) => {
          const cleanLikelihoods: Record<string, number> = {};
          for (const hId of hypIds) {
            const val = Number(opt.likelihoods?.[hId]);
            cleanLikelihoods[hId] = Number.isFinite(val) && val > 0 ? val : 1.0;
          }
          return {
            id: opt.id || `${qId}_opt${oIdx + 1}`,
            label: opt.label,
            isUnknownOption: false,
            likelihoods: cleanLikelihoods
          };
        });

      const neutralLikelihoods: Record<string, number> = {};
      for (const hId of hypIds) neutralLikelihoods[hId] = 1.0;

      // Append deterministic Situational Blindness Audit option
      baseOptions.push({
        id: `${qId}_unknown`,
        label: "I honestly didn't notice / I don't remember.",
        isUnknownOption: true,
        likelihoods: neutralLikelihoods
      });

      return {
        id: qId,
        code: q.code || `DIAG-0${qIdx + 1}`,
        question: q.question,
        rationale:
          q.rationale ||
          "Disambiguates competing pragmatic hypotheses via contextual delta.",
        options: baseOptions
      };
    });

  return {
    extractedUtterance: raw.extractedUtterance?.trim() || "Unspecified utterance",
    situationSummary: raw.situationSummary || "",
    pragmaticArchetype: raw.pragmaticArchetype || "Conversational Implicature",
    searchKeywords:
      Array.isArray(raw.searchKeywords) && raw.searchKeywords.length > 0
        ? raw.searchKeywords.slice(0, 4)
        : ["conversational implicature", "indirect speech"],
    hypotheses: cleanHypotheses,
    questions: cleanQuestions,
    modelUsed
  };
}

const THREAT_BINS = [
  "BENIGN_LITERAL",
  "LOW_AMBIGUITY",
  "ELEVATED_IMPLICATURE",
  "CRITICAL_DIVERGENCE"
] as const;

/**
 * Two models write their own hypothesis labels, so labels can't be matched across them.
 * threatLevel is a fixed enum both share, so we compare how much prior mass each model
 * puts on each threat level. Sorting priors (the old approach) called "A is 70%" vs
 * "B is 70%" full agreement.
 */
export function priorMassByThreat(hyps: PragmaticHypothesis[]): number[] {
  return THREAT_BINS.map((t) =>
    hyps.filter((h) => h.threatLevel === t).reduce((s, h) => s + h.initialPrior, 0)
  );
}

/**
 * Stage 1 Orchestrator: Decomposes situation paragraph + utterance into
 * Bayesian hypotheses & targeted diagnostic questions. Supports optional
 * Multi-Model Council Consensus (JSD divergence calculation).
 */
export async function executeIntakeStage(params: {
  narrative: string;
  explicitUtterance?: string;
  channel: DeliveryChannel;
  relationshipStage: RelationshipStage;
  signals: DetectedSignal[];
  primaryCredential: ProviderCredential;
  secondaryCredential?: ProviderCredential | null;
}): Promise<IntakeExtractionResult> {
  if (params.primaryCredential.provider === "heuristic") {
    const sim = runHeuristicIntakeSimulation({
      narrative: params.narrative,
      explicitUtterance: params.explicitUtterance,
      channel: params.channel,
      signals: params.signals
    });
    // Ensure unknown options are attached consistently
    return sanitizeIntakeStructure(sim, sim.modelUsed);
  }

  const systemPrompt = buildIntakeSystemPrompt();
  const userPrompt = buildIntakeUserPrompt({
    narrative: params.narrative,
    explicitUtterance: params.explicitUtterance,
    channel: params.channel,
    relationshipStage: params.relationshipStage,
    signals: params.signals
  });

  const hasCouncil =
    params.secondaryCredential &&
    params.secondaryCredential.provider !== "heuristic" &&
    Boolean(params.secondaryCredential.apiKey?.trim());

  if (!hasCouncil) {
    const { data, modelUsed } = await callProviderJson<RawIntakeAIResponse>({
      credential: params.primaryCredential,
      systemPrompt,
      userPrompt
    });
    return sanitizeIntakeStructure(data, modelUsed);
  }

  // Multi-Model Council Consensus Execution
  const [primarySettled, secondarySettled] = await Promise.allSettled([
    callProviderJson<RawIntakeAIResponse>({
      credential: params.primaryCredential,
      systemPrompt,
      userPrompt
    }),
    callProviderJson<RawIntakeAIResponse>({
      credential: params.secondaryCredential!,
      systemPrompt,
      userPrompt
    })
  ]);

  if (primarySettled.status === "rejected" && secondarySettled.status === "rejected") {
    throw primarySettled.reason;
  }

  const reason = (r: unknown) => (r instanceof Error ? r.message : String(r)).slice(0, 160);
  const secondaryName = `${params.secondaryCredential!.provider}/${params.secondaryCredential!.model ?? ""}`;

  if (primarySettled.status === "fulfilled" && secondarySettled.status === "rejected") {
    return {
      ...sanitizeIntakeStructure(primarySettled.value.data, primarySettled.value.modelUsed),
      councilNote: `Second opinion (${secondaryName}) failed, so this run used one model: ${reason(secondarySettled.reason)}`
    };
  }

  if (primarySettled.status === "rejected" && secondarySettled.status === "fulfilled") {
    return {
      ...sanitizeIntakeStructure(secondarySettled.value.data, secondarySettled.value.modelUsed),
      councilNote: `Primary model failed, so this run used the second opinion only: ${reason(primarySettled.reason)}`
    };
  }

  // Both models succeeded — compute Jensen-Shannon Divergence on sorted priors
  const pRes = (primarySettled as PromiseFulfilledResult<{
    data: RawIntakeAIResponse;
    modelUsed: string;
  }>).value;
  const sRes = (secondarySettled as PromiseFulfilledResult<{
    data: RawIntakeAIResponse;
    modelUsed: string;
  }>).value;

  const cleanPrimary = sanitizeIntakeStructure(
    pRes.data,
    `${pRes.modelUsed} + ${sRes.modelUsed}`
  );
  const cleanSecondary = sanitizeIntakeStructure(sRes.data, sRes.modelUsed);

  const jsd = computeJensenShannonDivergence(
    priorMassByThreat(cleanPrimary.hypotheses),
    priorMassByThreat(cleanSecondary.hypotheses)
  );

  return {
    ...cleanPrimary,
    councilDivergenceJSD: jsd
  };
}

/**
 * Stage 2 Orchestrator: Synthesizes the locked mathematical verdict & citations
 * into the clinical forensic report while locking survival probabilities deterministically.
 */
export async function executeVerdictSynthesis(params: {
  narrative: string;
  utterance: string;
  channel: DeliveryChannel;
  relationshipStage: RelationshipStage;
  winningHypothesis: PosteriorHypothesis;
  rankedHypotheses: PosteriorHypothesis[];
  audit: MathematicalAudit;
  signals: DetectedSignal[];
  evidence: EvidenceSource[];
  answeredSummary: Array<{ question: string; selectedAnswer: string }>;
  primaryCredential: ProviderCredential;
}): Promise<{
  executiveTranslation: string;
  clinicalAnalysis: string;
  situationalDiagnosis: string;
  tacticalProtocols: TacticalProtocol[];
  modelUsed: string;
}> {
  const odds = computeProtocolSurvivalOdds(params.audit);

  const attachDeterministicOdds = (
    rawProtocols: RawVerdictAIResponse["tacticalProtocols"]
  ): TacticalProtocol[] => {
    return (rawProtocols ?? []).slice(0, 3).map((p, idx) => {
      const classification =
        p.classification ||
        (idx === 0
          ? "OPTIMAL_RESPONSE"
          : idx === 1
            ? "SAFE_PROBE"
            : "FATAL_ERROR_AVOID");
      const survivalProbability =
        classification === "OPTIMAL_RESPONSE"
          ? odds.optimal
          : classification === "SAFE_PROBE"
            ? odds.safeProbe
            : odds.fatalError;
      return {
        classification,
        script: p.script,
        predictedOutcome: p.predictedOutcome,
        survivalProbability
      };
    });
  };

  if (params.primaryCredential.provider === "heuristic") {
    const sim = runHeuristicVerdictSimulation({
      winningHypothesis: params.winningHypothesis,
      audit: params.audit
    });
    return {
      executiveTranslation: sim.executiveTranslation,
      clinicalAnalysis: sim.clinicalAnalysis,
      situationalDiagnosis: sim.situationalDiagnosis,
      tacticalProtocols: attachDeterministicOdds(sim.tacticalProtocols),
      modelUsed: "heuristic/subtext-symbolic-v1"
    };
  }

  const { data, modelUsed } = await callProviderJson<RawVerdictAIResponse>({
    credential: params.primaryCredential,
    systemPrompt: buildVerdictSystemPrompt(),
    userPrompt: buildVerdictUserPrompt({
      narrative: params.narrative,
      utterance: params.utterance,
      channel: params.channel,
      relationshipStage: params.relationshipStage,
      winningHypothesis: params.winningHypothesis,
      rankedHypotheses: params.rankedHypotheses,
      audit: params.audit,
      signals: params.signals,
      evidence: params.evidence,
      answeredSummary: params.answeredSummary
    }),
    temperature: 0.35
  });

  return {
    executiveTranslation: data.executiveTranslation,
    clinicalAnalysis: data.clinicalAnalysis,
    situationalDiagnosis: data.situationalDiagnosis,
    tacticalProtocols: attachDeterministicOdds(data.tacticalProtocols),
    modelUsed
  };
}
