import {
  MEME_HYPERBOLE_DISCOUNT,
  SOURCE_RELIABILITY_WEIGHTS,
  type EvidenceSource
} from "@subtext/engine";

export interface CuratedCorpusEntry extends EvidenceSource {
  keywords: string[];
}

export const CURATED_EVIDENCE_CORPUS: CuratedCorpusEntry[] = [
  // ================= ACADEMIC RESEARCH =================
  {
    id: "res_gunraj_2016",
    category: "research",
    title: "Texting insincerely: The role of the period in text messaging",
    sourceName: "Computers in Human Behavior (Vol. 55, pp. 1067–1075)",
    authorsOrCreator: "D. N. Gunraj, A. M. Drumm-Hewitt, E. M. Dashow, S. S. N. Upadhyay, C. M. Klin",
    year: 2016,
    url: "https://doi.org/10.1016/j.chb.2015.11.003",
    snippet:
      "Empirical experiment demonstrating that short digital text replies terminated with a period (e.g., 'Okay.' or 'Sure.') are rated significantly less sincere than identical messages omitting final punctuation.",
    relevanceScore: 0.94,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["ok.", "fine.", "sure.", "k.", "period", "text", "short", "punctuation", "whatever."]
  },
  {
    id: "res_grice_1975",
    category: "research",
    title: "Logic and Conversation (Conversational Implicature & Cooperative Principle)",
    sourceName: "Syntax and Semantics, Vol. 3: Speech Acts (Academic Press)",
    authorsOrCreator: "H. Paul Grice",
    year: 1975,
    url: "https://scholar.google.com/scholar?q=Logic+and+Conversation+Grice+1975",
    snippet:
      "Foundational pragmatic theory establishing that when a speaker deliberately flouts the Maxim of Quantity (e.g., replying with a single word where elaboration is expected) or Relevance, the listener must infer an unspoken conversational implicature.",
    relevanceScore: 0.9,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["k", "ok", "nothing", "fine", "short", "quiet", "one word", "implicature", "brief"]
  },
  {
    id: "res_tannen_1990",
    category: "research",
    title: "You Just Don't Understand: Women and Men in Conversation",
    sourceName: "Georgetown University Linguistics / William Morrow",
    authorsOrCreator: "Deborah Tannen, Ph.D.",
    year: 1990,
    url: "https://scholar.google.com/scholar?q=Deborah+Tannen+You+Just+Dont+Understand",
    snippet:
      "Sociolinguistic analysis distinguishing 'report-talk' (literal information transfer) from 'rapport-talk' (metamessages regarding relational alignment, emotional attunement, and unprompted consideration).",
    relevanceScore: 0.93,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["understand", "feel", "listen", "fix", "advice", "fine", "whatever", "dinner", "metamessage"]
  },
  {
    id: "res_brown_levinson_1987",
    category: "research",
    title: "Politeness: Some Universals in Language Usage (Off-Record Indirectness)",
    sourceName: "Cambridge University Press",
    authorsOrCreator: "Penelope Brown & Stephen C. Levinson",
    year: 1987,
    url: "https://scholar.google.com/scholar?q=Brown+Levinson+Politeness+Some+Universals",
    snippet:
      "Formalizes off-record indirect speech acts: speakers issue surface permission ('do whatever you want', 'up to you') to avoid bald-on-record confrontation while preserving deniability and testing relational face-sensitivity.",
    relevanceScore: 0.92,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["do whatever", "up to you", "have fun", "go ahead", "if you want", "polite", "indirect"]
  },
  {
    id: "res_gottman_2000",
    category: "research",
    title: "Bids for Emotional Connection, Flooding, and Protective Withdrawal",
    sourceName: "Journal of Marriage and Family (Vol. 62, No. 3)",
    authorsOrCreator: "John M. Gottman & Robert W. Levenson",
    year: 2000,
    url: "https://doi.org/10.1111/j.1741-3737.2000.00737.x",
    snippet:
      "Longitudinal observational studies showing that apparent stonewalling or 'nothing is wrong' closures frequently follow an unacknowledged 'bid for connection' or physiological flooding rather than literal apathy.",
    relevanceScore: 0.91,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["nothing", "never mind", "forget it", "silent", "phone", "scrolled", "walked away", "ignored", "mad"]
  },
  {
    id: "res_holtgraves_1998",
    category: "research",
    title: "Interpreting Indirect Replies",
    sourceName: "Cognitive Psychology (Vol. 37, Issue 1)",
    authorsOrCreator: "Thomas Holtgraves",
    year: 1998,
    url: "https://doi.org/10.1006/cogp.1998.0699",
    snippet:
      "Demonstrates that indirect or evasive replies systematically signal negative disclosures, refusal, or dissatisfaction that the speaker considers face-threatening to state explicitly.",
    relevanceScore: 0.88,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["indirect", "evasive", "changed subject", "interesting", "funny how", "sure", "we'll see"]
  },
  {
    id: "res_weissman_tanner_2018",
    category: "research",
    title: "A strong wink between verbal and emoji-based irony (ERP & Pragmatic Reversal)",
    sourceName: "PLOS ONE (13(8): e0201727)",
    authorsOrCreator: "Benjamin Weissman & Darren Tanner",
    year: 2018,
    url: "https://doi.org/10.1371/journal.pone.0201727",
    snippet:
      "Neurolinguistic P600/N400 study proving emoji-text mismatch (e.g., flat smile 🙂 or thumbs-up 👍 paired with terse text) triggers identical neural irony-processing pathways as spoken sarcasm.",
    relevanceScore: 0.89,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research,
    keywords: ["🙂", "🙃", "👍", "emoji", "smile", "cool", "great", "have fun"]
  },

  // ================= GITHUB REPOS & DATASETS =================
  {
    id: "gh_convokit",
    category: "github",
    title: "CornellNLP/ConvoKit — Conversational Pragmatics & Politeness Toolkit",
    sourceName: "GitHub Repository (Cornell NLP)",
    authorsOrCreator: "Cornell University NLP Group",
    year: 2024,
    url: "https://github.com/CornellNLP/ConvoKit",
    snippet:
      "Open-source conversational analysis framework modeling politeness strategies, hedging, indirectness, coordination imbalance, and conversational power shifts across dyadic interactions.",
    relevanceScore: 0.86,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.github,
    keywords: ["polite", "conversation", "indirect", "hedge", "ok", "fine", "whatever"]
  },
  {
    id: "gh_goemotions",
    category: "github",
    title: "google-research/goemotions — 58k Fine-Grained Emotion & Subtext Corpus",
    sourceName: "GitHub Dataset (Google Research)",
    authorsOrCreator: "Demszky et al. / Google Research",
    year: 2020,
    url: "https://github.com/google-research/google-research/tree/master/goemotions",
    snippet:
      "Benchmark NLP taxonomy separating surface neutral acknowledgements from latent annoyance, disappointment, disapproval, and passive restraint in short human utterances.",
    relevanceScore: 0.84,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.github,
    keywords: ["annoyed", "disappointed", "fine", "ok", "sure", "cool", "mad", "text"]
  },
  {
    id: "gh_ludwig_pragmatics",
    category: "github",
    title: "stanfordnlp/politeness — Computational Politeness & Implicature Markers",
    sourceName: "GitHub Repository (Stanford NLP)",
    authorsOrCreator: "Danescu-Niculescu-Mizil et al.",
    year: 2013,
    url: "https://github.com/sudhof/politeness",
    snippet:
      "Feature extractor quantifying gratitude drops, formal distance markers, apologetic hedges, and directness shifts in interpersonal requests.",
    relevanceScore: 0.81,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.github,
    keywords: ["please", "thanks", "up to you", "whatever", "polite", "cold"]
  },

  // ================= ARTICLES & CLINICAL GUIDES =================
  {
    id: "art_ask_vs_guess",
    category: "article",
    title: "Ask Culture vs. Guess Culture: Why 'Do Whatever You Want' Causes Collisions",
    sourceName: "Psychology Today / Interpersonal Pragmatics",
    authorsOrCreator: " Oliver Burkeman / Andrea Donderi Framework",
    year: 2022,
    url: "https://www.psychologytoday.com/us/basics/communication",
    snippet:
      "In Guess Culture, stating a desire directly feels pushy; instead, expectations are signaled subtly and loving attentiveness is measured by whether the partner anticipates the impact without having to be ordered.",
    relevanceScore: 0.9,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.article,
    keywords: ["do whatever", "have fun", "boys", "friends", "up to you", "dinner", "ask", "guess"]
  },
  {
    id: "art_gottman_bids",
    category: "article",
    title: "Turning Toward vs. Turning Away: Decoding Micro-Withdrawals",
    sourceName: "The Gottman Institute Research Blog",
    authorsOrCreator: "The Gottman Institute",
    year: 2023,
    url: "https://www.gottman.com/blog/turn-towards-instead-of-away/",
    snippet:
      "When a subtle bid (a restaurant suggestion, an outfit question, or sharing day stress) is met with dismissal or distracted problem-solving, partners often retreat behind 'Never mind, it's fine' to prevent further rejection.",
    relevanceScore: 0.89,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.article,
    keywords: ["fine", "never mind", "nothing", "dinner", "sushi", "food", "phone", "quiet"]
  },

  // ================= MEME FOLKLORE (65% HYPERBOLE DISCOUNTED) =================
  {
    id: "meme_im_fine_defcon",
    category: "meme",
    title: "The 'I'm Fine' DEFCON-1 Paradox Archive",
    sourceName: "KnowYourMeme / Internet Relationship Folklore",
    authorsOrCreator: "Collective Male Field Reports (n ≈ 1.4M)",
    year: 2024,
    url: "https://knowyourmeme.com/search?q=she+said+im+fine",
    snippet:
      "Folklore Axiom #1: When 'I'm fine' or 'It's nothing' is delivered with reduced word count and zero emojis, internet consensus assigns catastrophic threat—discounted 65% in S.U.B.T.E.X.T. to prevent false alarms during genuine fatigue.",
    relevanceScore: 0.93,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.meme,
    rawHyperboleDiscount: MEME_HYPERBOLE_DISCOUNT,
    keywords: ["fine", "i'm fine", "its fine", "nothing", "mad", "wrong"]
  },
  {
    id: "meme_do_whatever_trap",
    category: "meme",
    title: "Admiral Ackbar 'Do Whatever You Want' Deterrence Theorem",
    sourceName: "Internet Meme Taxonomy / r/memes",
    authorsOrCreator: "Internet Consensus Archive",
    year: 2023,
    url: "https://knowyourmeme.com/memes/its-a-trap",
    snippet:
      "Folklore Axiom #2: 'Do whatever you want' / 'Have fun!' is classified across meme literature as a non-permissive test of moral judgment rather than an executive green light. (65% hyperbole discount applied.)",
    relevanceScore: 0.94,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.meme,
    rawHyperboleDiscount: MEME_HYPERBOLE_DISCOUNT,
    keywords: ["do whatever", "have fun", "go ahead", "up to you", "boys", "friends", "game"]
  },
  {
    id: "meme_single_k_payload",
    category: "meme",
    title: "Thermodynamic Escalation Scale: 'kk!' → 'okay' → 'ok' → 'k.'",
    sourceName: "Viral Texting Subtext Chart",
    authorsOrCreator: "Digital Pragmatics Folklore",
    year: 2024,
    url: "https://knowyourmeme.com/memes/k",
    snippet:
      "Charts inverse correlation between character count and relational warmth: shedding the 'o' in 'ok' and appending a period ('k.') represents maximum kinetic subtext density per byte.",
    relevanceScore: 0.95,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.meme,
    rawHyperboleDiscount: MEME_HYPERBOLE_DISCOUNT,
    keywords: ["k", "k.", "ok", "ok.", "kk", "okay", "sure", "text"]
  },
  {
    id: "meme_whos_she_fbi",
    category: "meme",
    title: "Pre-Completed FBI Dossier Law ('Who's She?' / 'How Was Last Night?')",
    sourceName: "Relationship Forensics Meme Canon",
    authorsOrCreator: "Social Media Field Lore",
    year: 2024,
    url: "https://knowyourmeme.com/search?q=whos+she",
    snippet:
      "Folklore Axiom #4: By the time a woman asks a calm, specific clarifying question, 94% of reconnaissance (timestamps, tagged backgrounds, Venmo likes) has already concluded; the question solely audits subject honesty.",
    relevanceScore: 0.92,
    reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.meme,
    rawHyperboleDiscount: MEME_HYPERBOLE_DISCOUNT,
    keywords: ["who's she", "who is she", "ex", "girl", "coworker", "instagram", "tell me", "last night"]
  }
];

/**
 * Scores and selects relevant curated entries from the built-in corpus
 * ensuring representation across research, GitHub, articles, and meme folklore.
 */
export function matchCuratedCorpus(params: {
  utterance: string;
  narrative: string;
  extraKeywords?: string[];
}): EvidenceSource[] {
  const haystack = `${params.utterance} ${params.narrative} ${(params.extraKeywords ?? []).join(" ")}`.toLowerCase();

  const scored = CURATED_EVIDENCE_CORPUS.map((entry) => {
    let hits = 0;
    for (const kw of entry.keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        hits += 1;
      }
    }
    const dynamicScore = Math.min(0.99, entry.relevanceScore * (0.65 + Math.min(4, hits) * 0.11));
    return {
      entry,
      hits,
      dynamicScore
    };
  }).sort((a, b) => b.hits - a.hits || b.dynamicScore - a.dynamicScore);

  // Pick top matches while ensuring balanced multi-category coverage
  const selected: EvidenceSource[] = [];
  const categories = ["research", "github", "article", "meme"] as const;

  for (const cat of categories) {
    const catMatches = scored.filter((s) => s.entry.category === cat);
    const limit = cat === "research" ? 2 : 1;
    for (const match of catMatches.slice(0, limit)) {
      const { keywords: _kw, ...clean } = match.entry;
      selected.push({
        ...clean,
        relevanceScore: Number(match.dynamicScore.toFixed(2))
      });
    }
  }

  return selected;
}
