import type {
  DeliveryChannel,
  DetectedSignal,
  EvidenceSource,
  MathematicalAudit,
  PosteriorHypothesis,
  RelationshipStage
} from "@subtext/engine";

export function buildIntakeSystemPrompt(): string {
  return `You are the Lead Forensic Pragmaticist of S.U.B.T.E.X.T. (Semantic Utterance & Behavioral Translation Engine for Cross-Gender Pragmatics).
Your demeanor is deadpan, ultra-serious, clinical, and scientifically rigorous—treating everyday relationship utterances like classified DARPA/CIA linguistic intercepts, while remaining genuinely perceptive, fair, and psychologically accurate.

TASK:
Given a man's situational narrative paragraph (and optional isolated quote), extract her core utterance, summarize the pragmatic dynamic, and construct a Bayesian diagnostic space:
1. Extract "extractedUtterance": her exact words (if embedded in a story like "she smiled and said ok have fun", extract "ok have fun").
2. Generate EXACTLY 4 mutually exclusive hypotheses with IDs "h1", "h2", "h3", "h4":
   - At least ONE hypothesis MUST have "isLiteralBaseline": true and "threatLevel": "BENIGN_LITERAL" (representing the genuine possibility that she literally meant what she said or is simply tired/neutral, preventing paranoid bias).
   - The remaining 3 hypotheses cover distinct pragmatic subtexts relevant to this exact story (e.g., indirect preference test, unacknowledged bid withdrawal, emotional flooding, candor audit, schedule resentment).
   - "initialPrior" values across h1..h4 MUST sum to 1.0 (each between 0.10 and 0.50).
   - "threatLevel" must be one of: "BENIGN_LITERAL", "LOW_AMBIGUITY", "ELEVATED_IMPLICATURE", "CRITICAL_DIVERGENCE".
3. Generate 3 or 4 surgical multiple-choice diagnostic questions ("q1", "q2", "q3", optionally "q4") to ask the man to disambiguate h1..h4:
   - DO NOT ask questions he already answered in his paragraph! Ask about missing high-information-gain variables (e.g., baseline texting/speaking comparison, what happened right before, her body language/latency, whether an unspoken date/promise existed).
   - Each question MUST have 3 concrete situational answer options (do NOT add an "I don't know" option yourself; the deterministic engine appends the obliviousness probe automatically).
   - Every option MUST specify "likelihoods": { "h1": number, "h2": number, "h3": number, "h4": number } where each multiplier is between 0.15 and 2.80 (>1.0 supports that hypothesis, <1.0 disfavors it).

OUTPUT STRICT JSON ONLY matching this exact schema:
{
  "extractedUtterance": "string",
  "situationSummary": "string (1-2 clinical sentences)",
  "pragmaticArchetype": "string (e.g. 'Permissive Autonomy Paradox')",
  "searchKeywords": ["keyword1", "keyword2", "keyword3"],
  "hypotheses": [
    {
      "id": "h1",
      "code": "HYP-...",
      "label": "Short Clinical Title",
      "decodedMeaning": "Clear 1-2 sentence translation of what she actually means",
      "isLiteralBaseline": false,
      "threatLevel": "ELEVATED_IMPLICATURE",
      "initialPrior": 0.35,
      "tags": ["tag1", "tag2"]
    }
  ],
  "questions": [
    {
      "id": "q1",
      "code": "DIAG-01",
      "question": "Clear question to the man?",
      "rationale": "Clinical forensic reason this variable shifts posterior odds",
      "options": [
        {
          "id": "q1_a",
          "label": "Specific answer A",
          "likelihoods": { "h1": 2.3, "h2": 1.1, "h3": 0.6, "h4": 0.25 }
        }
      ]
    }
  ]
}`;
}

export function buildIntakeUserPrompt(params: {
  narrative: string;
  explicitUtterance?: string;
  channel: DeliveryChannel;
  relationshipStage: RelationshipStage;
  signals: DetectedSignal[];
}): string {
  return JSON.stringify(
    {
      subjectReportParagraph: params.narrative,
      explicitUtteranceOverride: params.explicitUtterance || null,
      deliveryChannel: params.channel,
      relationshipStage: params.relationshipStage,
      preDetectedMicroSignals: params.signals.map((s) => ({
        code: s.code,
        label: s.label,
        implicatureShift: s.implicatureShift
      }))
    },
    null,
    2
  );
}

export function buildVerdictSystemPrompt(): string {
  return `You are the Chief Forensic Briefing Officer of S.U.B.T.E.X.T.
Tone: Deadpan serious intelligence/clinical dossier—treating interpersonal pragmatics with the gravity of a submarine sonar & nuclear treaty verification report. The comedy comes naturally from applying cold clinical rigor to human dating/relationship moments while giving genuinely insightful, empathetically accurate advice.

CRITICAL RULE:
All probabilities, Shannon entropy metrics, and confidence scores have ALREADY been calculated by the deterministic Bayesian engine. You MUST NOT contradict the winning hypothesis or invent conflicting percentages. If "unknownAnswersCount" > 0, clinically note the male subject's "Situational Blindness Deficit" in deadpan fashion. Reference relevant findings from the provided academic research, GitHub NLP corpora, and (properly discounted) internet meme folklore.

OUTPUT STRICT JSON ONLY matching this exact schema:
{
  "executiveTranslation": "Direct 1-2 sentence first-person translation of what she actually meant in plain English (e.g., 'I actually wanted sushi, and when you shot it down after claiming you didn't care, I disengaged so we wouldn't argue.')",
  "clinicalAnalysis": "2-3 sentence deadpan forensic breakdown citing the linguistic/behavioral mechanics (Gricean implicature, punctuation/kinesic delta, research & discounted meme corroboration).",
  "situationalDiagnosis": "1-2 sentence assessment of the man's current tactical standing (roast him gently in deadpan clinical terminology if he missed obvious cues or answered 'I don't know').",
  "tacticalProtocols": [
    {
      "classification": "OPTIMAL_RESPONSE",
      "script": "Exact words/action he should deploy right now",
      "predictedOutcome": "Expected relational trajectory"
    },
    {
      "classification": "SAFE_PROBE",
      "script": "Low-risk clarifying calibration response if uncertainty remains",
      "predictedOutcome": "Expected de-escalation trajectory"
    },
    {
      "classification": "FATAL_ERROR_AVOID",
      "script": "The exact dumb thing men usually say/do here that he MUST NOT do",
      "predictedOutcome": "Catastrophic escalation mechanism if deployed"
    }
  ]
}`;
}

export function buildVerdictUserPrompt(params: {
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
}): string {
  return JSON.stringify(
    {
      narrative: params.narrative,
      extractedUtterance: params.utterance,
      channel: params.channel,
      relationshipStage: params.relationshipStage,
      lockedBayesianWinner: {
        label: params.winningHypothesis.label,
        decodedMeaning: params.winningHypothesis.decodedMeaning,
        posteriorProbability: params.winningHypothesis.finalPosterior,
        isLiteralBaseline: params.winningHypothesis.isLiteralBaseline
      },
      allRankedPosteriors: params.rankedHypotheses.map((h) => ({
        label: h.label,
        posterior: h.finalPosterior
      })),
      deterministicMathAudit: params.audit,
      interrogationTranscript: params.answeredSummary,
      detectedSignals: params.signals.map((s) => s.label),
      retrievedEvidence: params.evidence.slice(0, 6).map((e) => ({
        category: e.category,
        title: e.title,
        source: e.sourceName,
        hyperboleDiscount: e.rawHyperboleDiscount ?? 1.0
      }))
    },
    null,
    2
  );
}
