import type { EvidenceSource } from "@subtext/engine";
import { matchCuratedCorpus } from "./corpus.ts";
import {
  fetchGitHubRepositories,
  fetchInternetArticlesAndMemes,
  fetchOpenAlexResearch
} from "./live-fetchers.ts";

export { CURATED_EVIDENCE_CORPUS, matchCuratedCorpus } from "./corpus.ts";

export interface GatherEvidenceParams {
  utterance: string;
  narrative: string;
  searchKeywords?: string[];
  githubToken?: string;
  skipLiveNetwork?: boolean;
}

/**
 * Hybrid Evidence Orchestrator:
 * Combines instant curated pragmatics/GitHub/article/meme entries with concurrent
 * live lookups (OpenAlex, GitHub REST API, Reddit/HN discussions), deduplicated by URL.
 */
export async function gatherMultiSourceEvidence(
  params: GatherEvidenceParams
): Promise<EvidenceSource[]> {
  const keywords =
    params.searchKeywords && params.searchKeywords.length > 0
      ? params.searchKeywords
      : ["conversational implicature", "indirect speech", "passive aggressive text"];

  const curated = matchCuratedCorpus({
    utterance: params.utterance,
    narrative: params.narrative,
    extraKeywords: keywords
  });

  if (params.skipLiveNetwork) {
    return curated;
  }

  const [openAlexRes, githubRes, internetRes] = await Promise.allSettled([
    fetchOpenAlexResearch(keywords),
    fetchGitHubRepositories(keywords, params.githubToken),
    fetchInternetArticlesAndMemes(params.utterance, keywords)
  ]);

  const liveItems: EvidenceSource[] = [
    ...(openAlexRes.status === "fulfilled" ? openAlexRes.value : []),
    ...(githubRes.status === "fulfilled" ? githubRes.value : []),
    ...(internetRes.status === "fulfilled" ? internetRes.value : [])
  ];

  const seenUrls = new Set<string>();
  const merged: EvidenceSource[] = [];

  // Interleave live & curated while preserving all 4 categories
  for (const item of [...liveItems, ...curated]) {
    const key = item.url.toLowerCase();
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    merged.push(item);
  }

  return merged.slice(0, 10);
}
