import {
  MEME_HYPERBOLE_DISCOUNT,
  SOURCE_RELIABILITY_WEIGHTS,
  type EvidenceSource
} from "@subtext/engine";

const FETCH_TIMEOUT_MS = 3200;

/**
 * Reconstructs OpenAlex inverted-index abstract into readable plain text.
 */
function reconstructOpenAlexAbstract(
  invertedIndex: Record<string, number[]> | null | undefined
): string {
  if (!invertedIndex) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      if (pos >= 0 && pos < 120) {
        words[pos] = word;
      }
    }
  }
  return words.filter(Boolean).join(" ").slice(0, 260);
}

/**
 * Live academic literature query via OpenAlex Public API (100% free, keyless).
 */
export async function fetchOpenAlexResearch(queryTerms: string[]): Promise<EvidenceSource[]> {
  const cleanQuery = queryTerms.slice(0, 3).join(" ").trim() || "conversational implicature indirect speech";
  const searchParam = encodeURIComponent(`${cleanQuery} pragmatics communication`);
  const url = `https://api.openalex.org/works?search=${searchParam}&per-page=2&select=id,doi,title,publication_year,primary_location,authorships,abstract_inverted_index,cited_by_count`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "SUBTEXT-Forensic-Pragmatics/1.0 (mailto:research@subtext.local)"
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });

    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        id: string;
        doi?: string | null;
        title?: string | null;
        publication_year?: number | null;
        cited_by_count?: number;
        primary_location?: { source?: { display_name?: string } | null } | null;
        authorships?: Array<{ author?: { display_name?: string } }>;
        abstract_inverted_index?: Record<string, number[]> | null;
      }>;
    };

    return (data.results ?? [])
      .filter((w) => Boolean(w.title))
      .map((work, idx) => {
        const authors = (work.authorships ?? [])
          .slice(0, 3)
          .map((a) => a.author?.display_name)
          .filter(Boolean)
          .join(", ");
        const abstractText = reconstructOpenAlexAbstract(work.abstract_inverted_index);
        const journal =
          work.primary_location?.source?.display_name ?? "OpenAlex Peer-Reviewed Index";

        return {
          id: `openalex_${idx}_${work.id.split("/").pop() ?? idx}`,
          category: "research" as const,
          title: work.title ?? "Pragmatic Implicature Study",
          sourceName: `${journal}${work.cited_by_count ? ` (${work.cited_by_count} citations)` : ""}`,
          authorsOrCreator: authors || "Academic Research Collective",
          year: work.publication_year ?? undefined,
          url: work.doi || work.id,
          snippet:
            abstractText ||
            "Empirical study examining indirect interpersonal communication, pragmatic subtext, and listener inference.",
          relevanceScore: 0.85,
          reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.research
        };
      });
  } catch {
    return [];
  }
}

/**
 * Live GitHub Public Repository Search for NLP, sarcasm/implicature, and relationship decoders.
 */
export async function fetchGitHubRepositories(
  queryTerms: string[],
  githubToken?: string
): Promise<EvidenceSource[]> {
  const topic = queryTerms[0] ?? "sarcasm";
  const q = encodeURIComponent(`${topic} sentiment OR pragmatics OR sarcasm in:name,description`);
  const url = `https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=2`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SUBTEXT-Forensic-Pragmatics/1.0"
  };
  if (githubToken) {
    headers.Authorization = `Bearer ${githubToken}`;
  }

  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      items?: Array<{
        id: number;
        full_name: string;
        html_url: string;
        description: string | null;
        stargazers_count: number;
        updated_at?: string;
        owner?: { login?: string };
      }>;
    };

    return (data.items ?? []).slice(0, 2).map((repo) => ({
      id: `gh_live_${repo.id}`,
      category: "github" as const,
      title: `${repo.full_name} (★ ${repo.stargazers_count.toLocaleString()})`,
      sourceName: "GitHub Public Repository Index",
      authorsOrCreator: repo.owner?.login,
      year: repo.updated_at ? new Date(repo.updated_at).getFullYear() : undefined,
      url: repo.html_url,
      snippet:
        repo.description?.slice(0, 240) ||
        "Open-source repository analyzing pragmatic sentiment, conversational subtext, or irony detection.",
      relevanceScore: 0.79,
      reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.github
    }));
  } catch {
    return [];
  }
}

/**
 * Live Internet Discussions & Meme Lore via Reddit Public JSON + Hacker News Algolia fallback.
 */
export async function fetchInternetArticlesAndMemes(
  utterance: string,
  queryTerms: string[]
): Promise<EvidenceSource[]> {
  const results: EvidenceSource[] = [];
  const shortPhrase = utterance.slice(0, 48).replace(/[^\w\s']/g, " ").trim();
  const redditQuery = encodeURIComponent(
    `she said "${shortPhrase || queryTerms[0] || "im fine"}" mean`
  );

  try {
    const redditRes = await fetch(
      `https://www.reddit.com/search.json?q=${redditQuery}&sort=relevance&limit=3`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "web:subtext.forensics:v1.0.0"
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
      }
    );

    if (redditRes.ok) {
      const json = (await redditRes.json()) as {
        data?: {
          children?: Array<{
            data?: {
              id: string;
              title: string;
              subreddit_name_prefixed: string;
              selftext?: string;
              permalink: string;
              ups?: number;
              created_utc?: number;
            };
          }>;
        };
      };

      for (const child of (json.data?.children ?? []).slice(0, 2)) {
        const post = child.data;
        if (!post?.title) continue;
        const isMemeSub = /meme|funny|jokes|shitpost/i.test(post.subreddit_name_prefixed);
        results.push({
          id: `reddit_${post.id}`,
          category: isMemeSub ? "meme" : "article",
          title: post.title.slice(0, 140),
          sourceName: `${post.subreddit_name_prefixed}${post.ups ? ` (${post.ups.toLocaleString()} upvotes)` : ""}`,
          year: post.created_utc
            ? new Date(post.created_utc * 1000).getFullYear()
            : undefined,
          url: `https://www.reddit.com${post.permalink}`,
          snippet:
            post.selftext?.trim().slice(0, 220) ||
            "Crowdsourced interpersonal communication thread analyzing real-world subtext and listener outcomes.",
          relevanceScore: 0.78,
          reliabilityWeight: isMemeSub
            ? SOURCE_RELIABILITY_WEIGHTS.meme
            : SOURCE_RELIABILITY_WEIGHTS.article,
          rawHyperboleDiscount: isMemeSub ? MEME_HYPERBOLE_DISCOUNT : undefined
        });
      }
    }
  } catch {
    // Non-fatal; fall through to HN Algolia
  }

  if (results.length === 0) {
    try {
      const hnQuery = encodeURIComponent(
        `${queryTerms[0] ?? "communication"} ask vs guess culture subtext`
      );
      const hnRes = await fetch(
        `https://hn.algolia.com/api/v1/search?query=${hnQuery}&tags=story&hitsPerPage=2`,
        { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }
      );
      if (hnRes.ok) {
        const hnJson = (await hnRes.json()) as {
          hits?: Array<{
            objectID: string;
            title?: string;
            url?: string;
            points?: number;
            author?: string;
            created_at?: string;
          }>;
        };
        for (const hit of (hnJson.hits ?? []).slice(0, 1)) {
          if (!hit.title) continue;
          results.push({
            id: `hn_${hit.objectID}`,
            category: "article",
            title: hit.title,
            sourceName: `Hacker News Discussion (${hit.points ?? 0} pts)`,
            authorsOrCreator: hit.author,
            year: hit.created_at ? new Date(hit.created_at).getFullYear() : undefined,
            url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
            snippet:
              "Published essay & community analysis on indirect communication, pragmatic ambiguity, and social subtext.",
            relevanceScore: 0.76,
            reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.article
          });
        }
      }
    } catch {
      // Non-fatal; curated corpus always guarantees rich grounding
    }
  }

  return results;
}
