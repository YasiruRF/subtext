import {
  extractCandidateUtteranceHeuristic,
  type DeliveryChannel,
  type DetectedSignal,
  type DiagnosticQuestion,
  type IntakeExtractionResult,
  type MathematicalAudit,
  type PosteriorHypothesis,
  type PragmaticHypothesis
} from "@subtext/engine";

/**
 * Deterministic Offline Symbolic Fallback (used ONLY when user explicitly chooses
 * "Offline Pragmatic Simulator" demo mode without an API key).
 */
export function runHeuristicIntakeSimulation(params: {
  narrative: string;
  explicitUtterance?: string;
  channel: DeliveryChannel;
  signals: DetectedSignal[];
}): IntakeExtractionResult {
  const extractedUtterance =
    params.explicitUtterance?.trim() ||
    extractCandidateUtteranceHeuristic(params.narrative);

  const hasPermissive = params.signals.some(
    (s) => s.code === "PRAG-AUTONOMY-03"
  );
  const hasProbe = params.signals.some((s) => s.code === "INT-PROBE-07");

  const hypotheses: PragmaticHypothesis[] = [
    {
      id: "h1",
      code: hasProbe
        ? "HYP-CANDOR-AUDIT"
        : hasPermissive
          ? "HYP-AUTONOMY-TEST"
          : "HYP-UNMET-BID",
      label: hasProbe
        ? "Pre-Verified Candor Audit"
        : hasPermissive
          ? "Indirect Consideration Test"
          : "Unacknowledged Relational Bid",
      decodedMeaning: hasProbe
        ? "She already possesses the primary facts and is measuring transparency versus evasive omission."
        : hasPermissive
          ? "She holds a distinct preference and wants you to choose alignment voluntarily rather than under direct orders."
          : "An earlier comment, preference, or emotional bid went unacknowledged; brevity is protecting against further dismissal.",
      isLiteralBaseline: false,
      threatLevel: hasProbe ? "CRITICAL_DIVERGENCE" : "ELEVATED_IMPLICATURE",
      initialPrior: 0.36,
      tags: ["implicature", "subtext"]
    },
    {
      id: "h2",
      code: "HYP-FLOODING-SHIELD",
      label: "Conflict-Avoidant De-escalation",
      decodedMeaning:
        "She is genuinely irritated or disappointed right now, but is compressing communication to prevent an immediate argument in the wrong setting.",
      isLiteralBaseline: false,
      threatLevel: "CRITICAL_DIVERGENCE",
      initialPrior: 0.26,
      tags: ["withdrawal", "flooding"]
    },
    {
      id: "h3",
      code: "HYP-COGNITIVE-FATIGUE",
      label: "External Cognitive / Decision Fatigue",
      decodedMeaning:
        "Her low bandwidth stems from external work, sensory, or schedule exhaustion unrelated to hostility toward you.",
      isLiteralBaseline: false,
      threatLevel: "LOW_AMBIGUITY",
      initialPrior: 0.18,
      tags: ["fatigue", "external"]
    },
    {
      id: "h4",
      code: "HYP-LITERAL-BASELINE",
      label: "Literal Semantic Alignment",
      decodedMeaning:
        "Zero hidden subtext: her surface statement accurately reflects genuine neutrality or agreement.",
      isLiteralBaseline: true,
      threatLevel: "BENIGN_LITERAL",
      initialPrior: 0.2,
      tags: ["literal", "benign"]
    }
  ];

  const questions: DiagnosticQuestion[] = [
    {
      id: "q1",
      code: "DIAG-BASELINE-01",
      question:
        "Compared to her relaxed baseline with you, how sharp was the drop in warmth, punctuation, or eye contact?",
      rationale:
        "Pragmatic implicature depends on delta from personal baseline rather than absolute word length.",
      options: [
        {
          id: "q1_sharp",
          label:
            "Sharp drop — normally uses emojis/warm tone, switched abruptly to flat monotone or period.",
          likelihoods: { h1: 2.3, h2: 2.5, h3: 0.9, h4: 0.2 }
        },
        {
          id: "q1_mild",
          label: "Slightly shorter than usual, but she seemed tired or busy.",
          likelihoods: { h1: 0.9, h2: 0.8, h3: 2.4, h4: 1.3 }
        },
        {
          id: "q1_normal",
          label: "Completely normal — she always talks/texts this concisely.",
          likelihoods: { h1: 0.3, h2: 0.25, h3: 1.1, h4: 2.7 }
        }
      ]
    },
    {
      id: "q2",
      code: "DIAG-PRECEDENT-02",
      question:
        "In the 30 minutes prior, did you override a suggestion she made, change plans, or mention a sensitive topic?",
      rationale:
        "Identifies proximate conversational trigger for off-record indirectness.",
      options: [
        {
          id: "q2_yes",
          label:
            "Yes — I vetoed an idea, delayed/changed plans, or stepped on a known landmine.",
          likelihoods: { h1: 2.6, h2: 2.2, h3: 0.5, h4: 0.2 }
        },
        {
          id: "q2_external",
          label:
            "No friction between us, though she had a stressful day outside of us.",
          likelihoods: { h1: 0.6, h2: 0.7, h3: 2.6, h4: 1.4 }
        },
        {
          id: "q2_clean",
          label: "Neither — smooth interaction and relaxed day so far.",
          likelihoods: { h1: 0.35, h2: 0.25, h3: 0.9, h4: 2.6 }
        }
      ]
    },
    {
      id: "q3",
      code: "DIAG-FOLLOWUP-03",
      question:
        "What happened immediately after she delivered that line?",
      rationale:
        "Post-utterance kinesic or digital latency separates genuine closure from protective withdrawal.",
      options: [
        {
          id: "q3_withdrew",
          label:
            "Disengaged — scrolled phone, went silent, left room, or stopped replying.",
          likelihoods: { h1: 2.1, h2: 2.6, h3: 1.0, h4: 0.2 }
        },
        {
          id: "q3_waited",
          label:
            "Paused expectantly as if waiting to see what I would decide next.",
          likelihoods: { h1: 2.7, h2: 1.2, h3: 0.7, h4: 0.4 }
        },
        {
          id: "q3_engaged",
          label:
            "Continued chatting affectionately or casually about other topics.",
          likelihoods: { h1: 0.25, h2: 0.2, h3: 1.2, h4: 2.8 }
        }
      ]
    }
  ];

  return {
    extractedUtterance,
    situationSummary:
      "Symbolic decomposition completed on subject narrative and isolated utterance tokens.",
    pragmaticArchetype: hasProbe
      ? "Evidentiary Candor Probe"
      : hasPermissive
        ? "Permissive Autonomy Paradox"
        : "Gricean Quantity Compression",
    searchKeywords: [
      "conversational implicature",
      "indirect speech acts",
      extractedUtterance.slice(0, 32)
    ],
    hypotheses,
    questions,
    modelUsed: "heuristic/subtext-symbolic-v1"
  };
}

export function runHeuristicVerdictSimulation(params: {
  winningHypothesis: PosteriorHypothesis;
  audit: MathematicalAudit;
}): {
  executiveTranslation: string;
  clinicalAnalysis: string;
  situationalDiagnosis: string;
  tacticalProtocols: Array<{
    classification: "OPTIMAL_RESPONSE" | "SAFE_PROBE" | "FATAL_ERROR_AVOID";
    script: string;
    predictedOutcome: string;
  }>;
} {
  const { winningHypothesis, audit } = params;

  const obliviousNote =
    audit.unknownAnswersCount > 0
      ? ` Subject logged ${audit.unknownAnswersCount} situational awareness failure(s), triggering a deterministic ${(
          (1 - audit.situationalAwarenessFactor) *
          100
        ).toFixed(0)}% obliviousness confidence penalty.`
      : " Subject telemetry confirmed high contextual observation.";

  return {
    executiveTranslation: winningHypothesis.isLiteralBaseline
      ? `"I genuinely mean what I just said—there is no trap here, please don't over-interrogate me into getting annoyed."`
      : `"${winningHypothesis.decodedMeaning}"`,
    clinicalAnalysis: `Bayesian posterior converged on [${winningHypothesis.code}: ${winningHypothesis.label}] at ${(
      winningHypothesis.finalPosterior * 100
    ).toFixed(1)}% probability (Shannon entropy ${audit.shannonEntropyBits.toFixed(
      2
    )} bits). Empirical CMC literature (Gunraj et al.; Brown & Levinson) and 65%-hyperbole-discounted folklore indices corroborate off-record pragmatic signaling when baseline warmth drops abruptly.`,
    situationalDiagnosis: `Threat classification locked at ${audit.threatLevel} with ${audit.confidenceScore}% calibrated confidence.${obliviousNote}`,
    tacticalProtocols: winningHypothesis.isLiteralBaseline
      ? [
          {
            classification: "OPTIMAL_RESPONSE",
            script:
              "Take her at her word warmly, make a clear confident plan, and keep momentum light.",
            predictedOutcome:
              "Maintains high rapport without manufacturing phantom friction."
          },
          {
            classification: "SAFE_PROBE",
            script:
              "\"Awesome—I'm locking in [Concrete Plan X], let me know if you want anything adjusted.\"",
            predictedOutcome:
              "Demonstrates executive initiative while leaving a zero-pressure exit ramp."
          },
          {
            classification: "FATAL_ERROR_AVOID",
            script:
              "Asking \"Are you SURE you're not mad??\" four consecutive times.",
            predictedOutcome:
              "Self-fulfilling prophecy: creates genuine annoyance where none previously existed."
          }
        ]
      : [
          {
            classification: "OPTIMAL_RESPONSE",
            script:
              "Acknowledge the exact friction point directly without defensiveness: \"Hey, wait—I realized I brushed past what you wanted earlier. Let's back up, I actually care what feels good to you here.\"",
            predictedOutcome:
              "Repairs the unacknowledged relational bid and dissolves protective withdrawal."
          },
          {
            classification: "SAFE_PROBE",
            script:
              "\"Hold on, my radar says I missed something important just now—talk to me before we move on.\"",
            predictedOutcome:
              "Signals attentiveness and opens a low-threat channel for explicit disclosure."
          },
          {
            classification: "FATAL_ERROR_AVOID",
            script:
              "Taking surface permission at 100% literal face value (\"Awesome, catch you later!\") or saying \"Well you literally SAID it was fine.\"",
            predictedOutcome:
              "Weaponizes literal transcript against relational subtext; guarantees delayed escalation."
          }
        ]
  };
}
