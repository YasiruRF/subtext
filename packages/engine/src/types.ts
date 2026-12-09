export type DeliveryChannel =
  | "text_dm"
  | "in_person"
  | "phone_video"
  | "voice_note_transcript";

export type RelationshipStage =
  | "early_dating"
  | "committed"
  | "long_term_married"
  | "situationship"
  | "friend_colleague";

export type ThreatLevel =
  | "BENIGN_LITERAL"
  | "LOW_AMBIGUITY"
  | "ELEVATED_IMPLICATURE"
  | "CRITICAL_DIVERGENCE";

export type EvidenceCategory = "research" | "github" | "article" | "meme";

export interface EvidenceSource {
  id: string;
  category: EvidenceCategory;
  title: string;
  sourceName: string;
  url: string;
  authorsOrCreator?: string;
  year?: number;
  snippet: string;
  relevanceScore: number; // 0.0 to 1.0
  supportedArchetype?: string;
  reliabilityWeight: number; // Applied after hyperbole discounting
  rawHyperboleDiscount?: number; // e.g., 0.35 for memes
}

export interface DetectedSignal {
  id: string;
  code: string;
  label: string;
  severity: "low" | "medium" | "high";
  description: string;
  implicatureShift: number; // -1.0 (literal boost) to +1.0 (subtext boost)
  academicBasis?: string;
}

export interface PragmaticHypothesis {
  id: string;
  code: string;
  label: string;
  decodedMeaning: string;
  isLiteralBaseline: boolean;
  threatLevel: ThreatLevel;
  initialPrior: number; // Normalized 0..1
  tags: string[];
}

export interface DiagnosticOption {
  id: string;
  label: string;
  isUnknownOption?: boolean;
  /**
   * Maps hypothesis.id -> likelihood multiplier in [0.1, 3.0]
   * (> 1.0 supports hypothesis, < 1.0 penalizes hypothesis, 1.0 neutral)
   */
  likelihoods: Record<string, number>;
}

export interface DiagnosticQuestion {
  id: string;
  code: string;
  question: string;
  rationale: string; // Clinical explanation of WHY we ask this
  options: DiagnosticOption[];
}

export interface IntakeExtractionResult {
  extractedUtterance: string;
  situationSummary: string;
  pragmaticArchetype: string;
  searchKeywords: string[];
  hypotheses: PragmaticHypothesis[];
  questions: DiagnosticQuestion[];
  modelUsed: string;
  councilDivergenceJSD?: number; // 0..1 when multi-model consensus runs
  councilNote?: string; // set when the second opinion was requested but one model failed
}

export interface QuestionAnswer {
  questionId: string;
  optionId: string;
}

export interface PosteriorHypothesis extends PragmaticHypothesis {
  evidenceAdjustedPrior: number;
  finalPosterior: number; // 0..1
  deltaFromPrior: number;
}

export interface MathematicalAudit {
  confidenceScore: number; // 15..98 integer percentage
  shannonEntropyBits: number;
  maxPossibleEntropyBits: number;
  normalizedCertainty: number; // 0..1
  dominanceMargin: number; // P(h1) - P(h2)
  evidenceCorroborationScore: number; // 0..1
  memeHyperboleDiscountApplied: number; // 0.35
  unknownAnswersCount: number;
  situationalAwarenessFactor: number; // <= 1.0
  councilConsensusFactor: number; // <= 1.0
  sourceCounts: Record<EvidenceCategory, number>;
  threatLevel: ThreatLevel;
}

export interface TacticalProtocol {
  classification: "OPTIMAL_RESPONSE" | "SAFE_PROBE" | "FATAL_ERROR_AVOID";
  script: string;
  predictedOutcome: string;
  survivalProbability: number; // Calculated deterministic %
}

export interface ForensicDossier {
  caseId: string;
  createdAt: string;
  rawNarrative: string;
  extractedUtterance: string;
  channel: DeliveryChannel;
  relationshipStage: RelationshipStage;
  winningHypothesis: PosteriorHypothesis;
  rankedHypotheses: PosteriorHypothesis[];
  detectedSignals: DetectedSignal[];
  audit: MathematicalAudit;
  executiveTranslation: string;
  clinicalAnalysis: string;
  situationalDiagnosis: string;
  tacticalProtocols: TacticalProtocol[];
  evidence: EvidenceSource[];
  modelsConsulted: string[];
}
