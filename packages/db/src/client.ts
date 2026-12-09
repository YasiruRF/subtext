import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, sql } from "drizzle-orm";
import type { EvidenceSource, ForensicDossier } from "@subtext/engine";
import { caseFiles, evidenceCache } from "./schema.ts";

export type PeerVoteType = "accurate" | "partial" | "wrong";

export interface StoredCaseRecord {
  dossier: ForensicDossier;
  votes: {
    accurate: number;
    partial: number;
    wrong: number;
  };
  storageBackend: "neon_postgres" | "memory_fallback";
}

interface MemoryStore {
  evidence: Map<string, { data: EvidenceSource[]; expiresAt: number }>;
  cases: Map<string, StoredCaseRecord>;
}

const globalForSubtextDb = globalThis as unknown as {
  __subtextMemoryStore?: MemoryStore;
};

function getMemoryStore(): MemoryStore {
  if (!globalForSubtextDb.__subtextMemoryStore) {
    globalForSubtextDb.__subtextMemoryStore = {
      evidence: new Map(),
      cases: new Map()
    };
  }
  return globalForSubtextDb.__subtextMemoryStore;
}

function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes("ep-example")) {
    return null;
  }
  const client = neon(url);
  return drizzle(client);
}

export async function getCachedEvidence(
  queryHash: string
): Promise<EvidenceSource[] | null> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(evidenceCache)
        .where(eq(evidenceCache.queryHash, queryHash))
        .limit(1);
      const row = rows[0];
      if (row && row.expiresAt.getTime() > Date.now()) {
        return row.resultsJson;
      }
    } catch {
      // Fall back cleanly if schema not yet migrated
    }
  }

  const mem = getMemoryStore().evidence.get(queryHash);
  if (mem && mem.expiresAt > Date.now()) {
    return mem.data;
  }
  return null;
}

export async function setCachedEvidence(
  queryHash: string,
  results: EvidenceSource[],
  ttlSeconds = 3600 * 12
): Promise<void> {
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  const store = getMemoryStore();
  if (store.evidence.size > 250) {
    const oldestKey = store.evidence.keys().next().value;
    if (oldestKey) store.evidence.delete(oldestKey);
  }
  store.evidence.set(queryHash, {
    data: results,
    expiresAt: expiresAt.getTime()
  });

  const db = getDb();
  if (db) {
    try {
      await db
        .insert(evidenceCache)
        .values({
          queryHash,
          resultsJson: results,
          expiresAt
        })
        .onConflictDoUpdate({
          target: evidenceCache.queryHash,
          set: {
            resultsJson: results,
            expiresAt
          }
        });
    } catch {
      // Memory fallback already populated
    }
  }
}

export async function saveCaseFile(
  dossier: ForensicDossier
): Promise<StoredCaseRecord> {
  const memRecord: StoredCaseRecord = {
    dossier,
    votes: { accurate: 0, partial: 0, wrong: 0 },
    storageBackend: "memory_fallback"
  };

  const store = getMemoryStore();
  if (store.cases.size > 300) {
    const oldestKey = store.cases.keys().next().value;
    if (oldestKey) store.cases.delete(oldestKey);
  }
  store.cases.set(dossier.caseId, memRecord);

  const db = getDb();
  if (db) {
    try {
      await db
        .insert(caseFiles)
        .values({
          id: dossier.caseId,
          dossierJson: dossier,
          confidenceScore: dossier.audit.confidenceScore,
          threatLevel: dossier.audit.threatLevel,
          winningLabel: dossier.winningHypothesis.label
        })
        .onConflictDoNothing();
      memRecord.storageBackend = "neon_postgres";
    } catch {
      // Graceful fallback
    }
  }

  return memRecord;
}

export async function getCaseFile(
  caseId: string
): Promise<StoredCaseRecord | null> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(caseFiles)
        .where(eq(caseFiles.id, caseId))
        .limit(1);
      const row = rows[0];
      if (row) {
        return {
          dossier: row.dossierJson,
          votes: {
            accurate: row.accurateVotes,
            partial: row.partialVotes,
            wrong: row.wrongVotes
          },
          storageBackend: "neon_postgres"
        };
      }
    } catch {
      // Fall through to memory
    }
  }

  return getMemoryStore().cases.get(caseId) ?? null;
}

export async function recordPeerVerdict(
  caseId: string,
  vote: PeerVoteType
): Promise<StoredCaseRecord | null> {
  const db = getDb();
  if (db) {
    try {
      const updateSet =
        vote === "accurate"
          ? { accurateVotes: sql`${caseFiles.accurateVotes} + 1` }
          : vote === "partial"
            ? { partialVotes: sql`${caseFiles.partialVotes} + 1` }
            : { wrongVotes: sql`${caseFiles.wrongVotes} + 1` };

      const updated = await db
        .update(caseFiles)
        .set(updateSet)
        .where(eq(caseFiles.id, caseId))
        .returning();

      const row = updated[0];
      if (row) {
        return {
          dossier: row.dossierJson,
          votes: {
            accurate: row.accurateVotes,
            partial: row.partialVotes,
            wrong: row.wrongVotes
          },
          storageBackend: "neon_postgres"
        };
      }
    } catch {
      // Fall through to memory
    }
  }

  const existing = getMemoryStore().cases.get(caseId);
  if (!existing) return null;
  existing.votes[vote] += 1;
  return existing;
}
