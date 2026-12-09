import type { DeliveryChannel, DetectedSignal } from "./types.ts";

/**
 * Extracts quotation-isolated utterance if the user submitted a full narrative paragraph
 * like: `We were arguing about dinner and she said "fine, do whatever you want." what does she mean?`
 */
export function extractCandidateUtteranceHeuristic(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return "";

  // 1. Explicit double or curly quotes
  const doubleQuoteMatch = trimmed.match(/[""]([^""]{1,180})[""]/);
  if (doubleQuoteMatch?.[1]) {
    return doubleQuoteMatch[1].trim();
  }

  // 2. Pattern like: she said 'ok' / she texted 'whatever' / replied 'k.'
  const verbSingleQuote = trimmed.match(
    /\b(?:said|texted|replied|went|goes|wrote|messaged|muttered|whispered)\s+['']([^'']{1,140})['']/i
  );
  if (verbSingleQuote?.[1]) {
    return verbSingleQuote[1].trim();
  }

  // 3. Pattern like: she just said ok but what does she mean
  const unquotedVerb = trimmed.match(
    /\b(?:she\s+(?:just\s+)?(?:said|texted|replied|wrote))\s+(.{1,80}?)(?:\s+(?:and|but|then|what\s+does|so\s+what)\b|[?!]|$)/i
  );
  if (unquotedVerb?.[1]) {
    return unquotedVerb[1].replace(/^[,:\s]+|[,:\s]+$/g, "");
  }

  // If short input (< 90 chars), treat whole input as utterance unless it starts with "what does"
  if (trimmed.length <= 90 && !/^what\s+does\b/i.test(trimmed)) {
    return trimmed;
  }

  return trimmed.slice(0, 140);
}

/**
 * Deterministic micro-linguistic & behavioral signal scanner grounded in published
 * pragmatics and CMC (Computer-Mediated Communication) research.
 */
export function detectPragmaticSignals(params: {
  utterance: string;
  narrative: string;
  channel: DeliveryChannel;
}): DetectedSignal[] {
  const { utterance, narrative, channel } = params;
  const u = utterance.trim();
  const uLower = u.toLowerCase();
  const fullLower = `${u} ${narrative}`.toLowerCase();
  const signals: DetectedSignal[] = [];

  const wordCount = u.split(/\s+/).filter(Boolean).length;

  // 1. Terminal Period Anomaly in short digital messages (Gunraj et al., 2016)
  if (
    channel === "text_dm" &&
    wordCount >= 1 &&
    wordCount <= 5 &&
    /\.$/.test(u) &&
    !/\.\.\.$/.test(u)
  ) {
    signals.push({
      id: "sig_terminal_period",
      code: "CMC-PUNCT-01",
      label: "Terminal Period Sincerity Drop",
      severity: "high",
      description:
        "Short digital utterance terminated with a hard full-stop period rather than normative omission or softened punctuation.",
      implicatureShift: 0.42,
      academicBasis:
        "Gunraj et al. (2016), Computers in Human Behavior — Short text messages ending in periods are rated significantly less sincere."
    });
  }

  // 2. Lexical Brevity Collapse ("k", "ok", "fine", "sure", "cool", "whatever")
  if (
    wordCount <= 2 &&
    /^(k|kk|ok|okay|fine|sure|cool|whatever|nothing|nm|nvm|bet|alright)\.?$/i.test(u)
  ) {
    const isSingleByteK = /^k\.?$/i.test(u);
    signals.push({
      id: "sig_brevity_collapse",
      code: isSingleByteK ? "LEX-COLLAPSE-K" : "LEX-MINIMAL-02",
      label: isSingleByteK
        ? "Single-Token 'K' Bandwidth Collapse"
        : "Minimalist Acknowledgement Compression",
      severity: isSingleByteK ? "high" : "medium",
      description:
        "Violation of Grice's Maxim of Quantity via extreme lexical compression, often signaling conversational withdrawal or suppressed affect.",
      implicatureShift: isSingleByteK ? 0.55 : 0.28,
      academicBasis:
        "Grice (1975) Cooperative Principle & Maxim of Quantity; Tannen (1990) conversational involvement withdrawal."
    });
  }

  // 3. Permissive Paradox / Faux-Autonomy Grant
  if (
    /\b(do whatever you want|up to you|have fun|you do you|if that'?s what you want|don'?t worry about me|go ahead)\b/i.test(
      uLower
    )
  ) {
    signals.push({
      id: "sig_permissive_paradox",
      code: "PRAG-AUTONOMY-03",
      label: "Permissive Autonomy Paradox",
      severity: "high",
      description:
        "Surface syntax grants unrestricted permission, while pragmatic framing transfers accountability onto the listener to infer unspoken relational preference.",
      implicatureShift: 0.48,
      academicBasis:
        "Brown & Levinson (1987) Off-Record Politeness & Indirect Face-Threatening Acts; Holtgraves (1998) Indirect Replies."
    });
  }

  // 4. Denial of Affect / Zero-State Claim ("i'm fine", "nothing's wrong", "it's nothing", "never mind")
  if (
    /\b(i'?m fine|it'?s fine|nothing'?s wrong|it'?s nothing|never\s*mind|forget it|i'?m not mad|don'?t worry about it)\b/i.test(
      uLower
    )
  ) {
    signals.push({
      id: "sig_affect_denial",
      code: "PRAG-SHIELD-04",
      label: "Explicit Affective Shielding",
      severity: "high",
      description:
        "Declarative closure of emotional inquiry; frequently functions either as conflict-de-escalation flooding protection or an invitation to demonstrate attentiveness.",
      implicatureShift: 0.44,
      academicBasis:
        "Gottman & Levenson (2000) Emotional Flooding & Protective Withdrawal; Tannen (1990) Metamessages."
    });
  }

  // 5. Temporal / Universal Quantifier Escalation ("always", "never", "every time")
  if (/\b(you always|you never|every single time|as usual|typical)\b/i.test(fullLower)) {
    signals.push({
      id: "sig_universal_quantifier",
      code: "SEM-QUANT-05",
      label: "Universal Quantifier Generalization",
      severity: "high",
      description:
        "Presence of universal temporal quantifiers shifts the referent from the immediate incident to an accumulated historical ledger.",
      implicatureShift: 0.5,
      academicBasis:
        "Gottman Institute — Globalized critique markers vs. localized situational complaint."
    });
  }

  // 6. Behavioral / Non-Verbal Withdrawal Cues in Narrative Paragraph
  if (
    /\b(scrolled|scrolling her phone|walked away|went quiet|silent|hasn'?t replied|left me on read|stopped talking|sighed|rolled her eyes|smiled slightly|paused before|one word)\b/i.test(
      narrative.toLowerCase()
    )
  ) {
    signals.push({
      id: "sig_behavioral_withdrawal",
      code: "KINESIC-LATENCY-06",
      label: "Behavioral Disengagement / Latency Delta",
      severity: "medium",
      description:
        "Subject's situational narrative reports paralinguistic or behavioral withdrawal (silence, latency spike, sighing, or attention redirection) incongruent with benign literal closure.",
      implicatureShift: 0.36,
      academicBasis:
        "Watzlawick, Beavin & Jackson (1967) Pragmatics of Human Communication — 'One cannot not communicate.'"
    });
  }

  // 7. Pre-Answered Investigative Trap ("who's she", "anything you want to tell me", "what did you say")
  if (
    /\b(who'?s she|who is she|anything you want to tell me|how was last night|funny how|interesting\.?$)\b/i.test(
      uLower
    )
  ) {
    signals.push({
      id: "sig_evidentiary_probe",
      code: "INT-PROBE-07",
      label: "Pre-Verified Evidentiary Probe",
      severity: "high",
      description:
        "Interrogative syntax masks an existing evidentiary baseline; question tests subject candor rather than requesting novel facts.",
      implicatureShift: 0.58,
      academicBasis:
        "Gricean Quality Verification & Forensic Interviewing — Baseline-known elicitation."
    });
  }

  // 8. Positive Enthusiastic Markers (shifts toward literal/benign when genuine warmth cues exist)
  if (
    /[!]{1,3}|❤️|🥰|😊|😂/.test(u) &&
    !/🙂|🙃|👍/.test(u) &&
    signals.length === 0
  ) {
    signals.push({
      id: "sig_affiliative_warmth",
      code: "AFFIL-WARM-08",
      label: "Affiliative Expressive Congruence",
      severity: "low",
      description:
        "Presence of high-arousal positive punctuation/affective markers without passive-aggressive qualifiers increases probability of literal semantic alignment.",
      implicatureShift: -0.35,
      academicBasis:
        "Riordan (2017) Emojis as tools for emotion work and disambiguation in digital text."
    });
  }

  // 9. Passive-Aggressive Micro-Emoji Anomaly (🙂, 🙃, 👍 alone)
  if (/🙂|🙃/.test(u) || /^👍\.?$/.test(u)) {
    signals.push({
      id: "sig_ironic_glyph",
      code: "CMC-GLYPH-09",
      label: "Ironic Glyph / Thumbs-Up Termination",
      severity: "medium",
      description:
        "Deployment of flat-smile or standalone thumbs-up glyph frequently marks ironic restraint or abrupt topic termination in modern digital pragmatics.",
      implicatureShift: 0.34,
      academicBasis:
        "Weissman & Tanner (2018) Irony and emoji-induced pragmatic reversal."
    });
  }

  return signals;
}
