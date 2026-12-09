import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp
} from "drizzle-orm/pg-core";
import type { EvidenceSource, ForensicDossier } from "@subtext/engine";

export const evidenceCache = pgTable("evidence_cache", {
  queryHash: text("query_hash").primaryKey(),
  resultsJson: jsonb("results_json").$type<EvidenceSource[]>().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});

export const caseFiles = pgTable("case_files", {
  id: text("id").primaryKey(),
  dossierJson: jsonb("dossier_json").$type<ForensicDossier>().notNull(),
  confidenceScore: integer("confidence_score").notNull(),
  threatLevel: text("threat_level").notNull(),
  winningLabel: text("winning_label").notNull(),
  accurateVotes: integer("accurate_votes").default(0).notNull(),
  partialVotes: integer("partial_votes").default(0).notNull(),
  wrongVotes: integer("wrong_votes").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});
