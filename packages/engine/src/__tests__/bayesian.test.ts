import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeJensenShannonDivergence,
  detectPragmaticSignals,
  evaluateBayesianDiagnostic,
  extractCandidateUtteranceHeuristic
} from "../index.ts";
import type {
  DiagnosticQuestion,
  EvidenceSource,
  PragmaticHypothesis
} from "../types.ts";

const SAMPLE_HYPOTHESES: PragmaticHypothesis[] = [
  {
    id: "h1",
    code: "HYP-SUBTEXT-TEST",
    label: "Indirect Preference Test",
    decodedMeaning:
      "She has a strong preference and expects you to recognize the unspoken objection without forcing her to issue an explicit veto.",
    isLiteralBaseline: false,
    threatLevel: "ELEVATED_IMPLICATURE",
    initialPrior: 0.35,
    tags: ["indirect", "autonomy-paradox"]
  },
  {
    id: "h2",
    code: "HYP-FLOODING",
    label: "Conflict De-escalation Withdrawal",
    decodedMeaning:
      "She feels mildly dismissed and is withdrawing from decision-making to avoid an argument.",
    isLiteralBaseline: false,
    threatLevel: "CRITICAL_DIVERGENCE",
    initialPrior: 0.25,
    tags: ["withdrawal"]
  },
  {
    id: "h3",
    code: "HYP-FATIGUE",
    label: "Decision Fatigue",
    decodedMeaning: "She is cognitively tired and wants you to take executive initiative.",
    isLiteralBaseline: false,
    threatLevel: "LOW_AMBIGUITY",
    initialPrior: 0.2,
    tags: ["fatigue"]
  },
  {
    id: "h4",
    code: "HYP-LITERAL",
    label: "Literal Indifference Baseline",
    decodedMeaning: "She genuinely has no preference and is happy with your choice.",
    isLiteralBaseline: true,
    threatLevel: "BENIGN_LITERAL",
    initialPrior: 0.2,
    tags: ["literal"]
  }
];

const SAMPLE_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: "q1",
    code: "Q-PRECEDING",
    question: "Did you veto an option she suggested immediately prior to her statement?",
    rationale: "Tests whether permissive syntax followed rejection of her bid.",
    options: [
      {
        id: "q1_yes",
        label: "Yes — she suggested a place and I shot it down.",
        likelihoods: { h1: 2.6, h2: 2.2, h3: 0.6, h4: 0.25 }
      },
      {
        id: "q1_no",
        label: "No — she hadn't proposed anything yet.",
        likelihoods: { h1: 0.5, h2: 0.4, h3: 1.8, h4: 2.3 }
      },
      {
        id: "q1_unk",
        label: "I wasn't really paying attention / I don't remember.",
        isUnknownOption: true,
        likelihoods: { h1: 1, h2: 1, h3: 1, h4: 1 }
      }
    ]
  },
  {
    id: "q2",
    code: "Q-BASELINE",
    question: "How did her body language or punctuation compare to her relaxed baseline?",
    rationale: "Evaluates kinesic/orthographic delta against personal baseline.",
    options: [
      {
        id: "q2_cold",
        label: "Abrupt smile, stopped eye contact, started scrolling phone.",
        likelihoods: { h1: 2.4, h2: 2.5, h3: 0.7, h4: 0.15 }
      },
      {
        id: "q2_warm",
        label: "Relaxed tone, affectionate, normal baseline.",
        likelihoods: { h1: 0.25, h2: 0.2, h3: 1.3, h4: 2.8 }
      },
      {
        id: "q2_unk",
        label: "I didn't look up from my screen / I don't know.",
        isUnknownOption: true,
        likelihoods: { h1: 1, h2: 1, h3: 1, h4: 1 }
      }
    ]
  }
];

const SAMPLE_EVIDENCE: EvidenceSource[] = [
  {
    id: "ev1",
    category: "research",
    title: "Texting insincerely: The role of the period in text messaging",
    sourceName: "Computers in Human Behavior",
    url: "https://doi.org/10.1016/j.chb.2015.11.003",
    snippet: "Short texts ending with periods are perceived as less sincere.",
    relevanceScore: 0.92,
    reliabilityWeight: 1.0
  },
  {
    id: "ev2",
    category: "meme",
    title: "'Do Whatever You Want' Trap Law",
    sourceName: "Internet Pragmatics Lore",
    url: "https://knowyourmeme.com",
    snippet: "Classic trap meme warning never to actually do whatever you want.",
    relevanceScore: 0.95,
    reliabilityWeight: 0.35,
    rawHyperboleDiscount: 0.35
  }
];

describe("@subtext/engine deterministic calculations", () => {
  it("extracts quoted utterances from long situational paragraphs", () => {
    const paragraph =
      'We were picking dinner and after I vetoed sushi she smiled slightly and said "Okay, do whatever you want." and scrolled her phone. What does she mean?';
    const extracted = extractCandidateUtteranceHeuristic(paragraph);
    assert.equal(extracted, "Okay, do whatever you want.");
  });

  it("detects terminal period, permissive paradox, and behavioral withdrawal signals", () => {
    const signals = detectPragmaticSignals({
      utterance: "Do whatever you want.",
      narrative: "She sighed and started scrolling her phone without replying.",
      channel: "text_dm"
    });
    const codes = signals.map((s) => s.code);
    assert.ok(codes.includes("CMC-PUNCT-01"));
    assert.ok(codes.includes("PRAG-AUTONOMY-03"));
    assert.ok(codes.includes("KINESIC-LATENCY-06"));
  });

  it("shifts winner to Literal Baseline when context confirms warm baseline and no veto", () => {
    const result = evaluateBayesianDiagnostic({
      hypotheses: SAMPLE_HYPOTHESES,
      questions: SAMPLE_QUESTIONS,
      answers: [
        { questionId: "q1", optionId: "q1_no" },
        { questionId: "q2", optionId: "q2_warm" }
      ],
      signals: [],
      evidence: []
    });

    assert.equal(result.winningHypothesis.id, "h4");
    assert.equal(result.winningHypothesis.isLiteralBaseline, true);
  });

  it("penalizes confidence mathematically when the man selects 'I don't know' answers", () => {
    const informed = evaluateBayesianDiagnostic({
      hypotheses: SAMPLE_HYPOTHESES,
      questions: SAMPLE_QUESTIONS,
      answers: [
        { questionId: "q1", optionId: "q1_yes" },
        { questionId: "q2", optionId: "q2_cold" }
      ],
      signals: [],
      evidence: SAMPLE_EVIDENCE
    });

    const oblivious = evaluateBayesianDiagnostic({
      hypotheses: SAMPLE_HYPOTHESES,
      questions: SAMPLE_QUESTIONS,
      answers: [
        { questionId: "q1", optionId: "q1_unk" },
        { questionId: "q2", optionId: "q2_unk" }
      ],
      signals: [],
      evidence: SAMPLE_EVIDENCE
    });

    assert.ok(
      informed.audit.confidenceScore > oblivious.audit.confidenceScore + 15,
      `Expected informed (${informed.audit.confidenceScore}) >> oblivious (${oblivious.audit.confidenceScore})`
    );
    assert.equal(oblivious.audit.unknownAnswersCount, 2);
    assert.ok(oblivious.audit.situationalAwarenessFactor < 0.8);
  });

  it("computes Jensen-Shannon Divergence = 0 for identical distributions and > 0 for divergent ones", () => {
    assert.equal(computeJensenShannonDivergence([0.5, 0.5], [0.5, 0.5]), 0);
    const divergent = computeJensenShannonDivergence([0.85, 0.15], [0.15, 0.85]);
    assert.ok(divergent > 0.3 && divergent <= 1);
  });
});
