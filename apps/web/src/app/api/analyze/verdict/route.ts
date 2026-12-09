import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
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
import {
  executeVerdictSynthesis,
  type ProviderCredential
} from "@subtext/ai-router";
import { saveCaseFile } from "@subtext/db";

export const maxDuration = 60;

interface VerdictRequestBody {
  narrative: string;
  channel: DeliveryChannel;
  relationshipStage: RelationshipStage;
  intake: IntakeExtractionResult;
  signals: DetectedSignal[];
  evidence: EvidenceSource[];
  answers: QuestionAnswer[];
  primaryCredential?: ProviderCredential;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as VerdictRequestBody;

    if (!body.intake || !Array.isArray(body.intake.hypotheses)) {
      return NextResponse.json(
        { error: "Invalid intake diagnostic payload." },
        { status: 400 }
      );
    }

    let primaryCredential = body.primaryCredential;
    if (
      (!primaryCredential ||
        (primaryCredential.provider !== "heuristic" &&
          !primaryCredential.apiKey?.trim())) &&
      process.env.DEFAULT_OPENROUTER_API_KEY
    ) {
      primaryCredential = {
        provider: "openrouter",
        apiKey: process.env.DEFAULT_OPENROUTER_API_KEY,
        model: "google/gemini-2.5-flash"
      };
    }

    if (
      !primaryCredential ||
      (primaryCredential.provider !== "heuristic" &&
        !primaryCredential.apiKey?.trim())
    ) {
      return NextResponse.json(
        { error: "Missing BYOK provider credential for dossier synthesis." },
        { status: 401 }
      );
    }

    // 1. Run Pure Deterministic Bayesian & Entropy Engine
    const { rankedHypotheses, winningHypothesis, audit } =
      evaluateBayesianDiagnostic({
        hypotheses: body.intake.hypotheses,
        questions: body.intake.questions,
        answers: body.answers ?? [],
        signals: body.signals ?? [],
        evidence: body.evidence ?? [],
        councilDivergenceJSD: body.intake.councilDivergenceJSD
      });

    const answeredSummary = body.intake.questions.map((q) => {
      const ans = (body.answers ?? []).find((a) => a.questionId === q.id);
      const opt = q.options.find((o) => o.id === ans?.optionId);
      return {
        question: q.question,
        selectedAnswer: opt?.label ?? "Unanswered"
      };
    });

    // 2. Run Clinical Forensic Dossier Writer constrained strictly by locked math
    const synthesis = await executeVerdictSynthesis({
      narrative: body.narrative,
      utterance: body.intake.extractedUtterance,
      channel: body.channel,
      relationshipStage: body.relationshipStage,
      winningHypothesis,
      rankedHypotheses,
      audit,
      signals: body.signals ?? [],
      evidence: body.evidence ?? [],
      answeredSummary,
      primaryCredential
    });

    const caseId = `CASE-${randomBytes(4).toString("hex").toUpperCase()}`;
    const modelsConsulted = Array.from(
      new Set([body.intake.modelUsed, synthesis.modelUsed])
    );

    const dossier: ForensicDossier = {
      caseId,
      createdAt: new Date().toISOString(),
      rawNarrative: body.narrative,
      extractedUtterance: body.intake.extractedUtterance,
      channel: body.channel,
      relationshipStage: body.relationshipStage,
      winningHypothesis,
      rankedHypotheses,
      detectedSignals: body.signals ?? [],
      audit,
      executiveTranslation: synthesis.executiveTranslation,
      clinicalAnalysis: synthesis.clinicalAnalysis,
      situationalDiagnosis: synthesis.situationalDiagnosis,
      tacticalProtocols: synthesis.tacticalProtocols,
      evidence: body.evidence ?? [],
      modelsConsulted
    };

    const saved = await saveCaseFile(dossier);

    return NextResponse.json({
      dossier,
      storageBackend: saved.storageBackend
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected verdict synthesis error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
