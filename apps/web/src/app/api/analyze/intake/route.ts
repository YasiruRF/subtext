import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  detectPragmaticSignals,
  extractCandidateUtteranceHeuristic,
  type DeliveryChannel,
  type RelationshipStage
} from "@subtext/engine";
import { executeIntakeStage, type ProviderCredential } from "@subtext/ai-router";
import { gatherMultiSourceEvidence } from "@subtext/retrieval";
import { getCachedEvidence, setCachedEvidence } from "@subtext/db";

export const maxDuration = 60;

interface IntakeRequestBody {
  narrative: string;
  explicitUtterance?: string;
  channel?: DeliveryChannel;
  relationshipStage?: RelationshipStage;
  primaryCredential?: ProviderCredential;
  secondaryCredential?: ProviderCredential | null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as IntakeRequestBody;
    const narrative = body.narrative?.trim() ?? "";

    if (narrative.length < 2) {
      return NextResponse.json(
        { error: "Please provide her words or a paragraph explaining the situation." },
        { status: 400 }
      );
    }

    const channel: DeliveryChannel = body.channel ?? "text_dm";
    const relationshipStage: RelationshipStage =
      body.relationshipStage ?? "committed";

    // Resolve credential: BYOK first, optional server fallback if configured, or error
    let primaryCredential: ProviderCredential | undefined = body.primaryCredential;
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
        {
          error:
            "API key required: configure your BYOK provider (OpenAI, Claude, Gemini, NVIDIA, or OpenRouter) or switch to Offline Simulator mode in the Key Vault."
        },
        { status: 401 }
      );
    }

    const heuristicUtterance =
      body.explicitUtterance?.trim() ||
      extractCandidateUtteranceHeuristic(narrative);

    const preSignals = detectPragmaticSignals({
      utterance: heuristicUtterance,
      narrative,
      channel
    });

    const intake = await executeIntakeStage({
      narrative,
      explicitUtterance: body.explicitUtterance,
      channel,
      relationshipStage,
      signals: preSignals,
      primaryCredential,
      secondaryCredential: body.secondaryCredential
    });

    // Re-evaluate signals on the exact AI-isolated utterance
    const finalSignals = detectPragmaticSignals({
      utterance: intake.extractedUtterance,
      narrative,
      channel
    });

    // Fetch multi-source evidence (Neon cache -> Live OpenAlex/GitHub/Reddit + Curated Corpus)
    const queryKey = createHash("sha256")
      .update(
        `${intake.extractedUtterance.toLowerCase()}::${intake.searchKeywords
          .join(",")
          .toLowerCase()}`
      )
      .digest("hex")
      .slice(0, 32);

    let evidence = await getCachedEvidence(queryKey);
    if (!evidence) {
      evidence = await gatherMultiSourceEvidence({
        utterance: intake.extractedUtterance,
        narrative,
        searchKeywords: intake.searchKeywords,
        githubToken: process.env.GITHUB_TOKEN
      });
      await setCachedEvidence(queryKey, evidence);
    }

    return NextResponse.json({
      intake,
      signals: finalSignals,
      evidence
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected intake analysis error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
