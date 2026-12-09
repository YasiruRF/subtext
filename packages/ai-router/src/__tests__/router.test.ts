import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeJensenShannonDivergence, type PragmaticHypothesis } from "@subtext/engine";
import { parseStructuredJson } from "../providers.ts";
import { priorMassByThreat } from "../index.ts";

describe("parseStructuredJson", () => {
  it("strips a full think block", () => {
    assert.deepEqual(parseStructuredJson('<think>{"x":0}</think>{"a":1}'), { a: 1 });
  });
  it("handles a dangling </think> with no opener (Nemotron style)", () => {
    assert.deepEqual(parseStructuredJson('reasoning {"x":0}\n</think>\n```json\n{"a":1}\n```'), { a: 1 });
  });
  it("reports finish_reason when a truncated think block leaves no JSON", () => {
    assert.throws(() => parseStructuredJson('<think>still thinking {"x"', "length"), /finish_reason: length/);
  });
});

describe("council divergence", () => {
  const h = (threatLevel: PragmaticHypothesis["threatLevel"], initialPrior: number) =>
    ({ threatLevel, initialPrior }) as PragmaticHypothesis;

  it("sees disagreement when models back opposite threat levels with the same priors", () => {
    const a = [h("CRITICAL_DIVERGENCE", 0.7), h("BENIGN_LITERAL", 0.3)];
    const b = [h("CRITICAL_DIVERGENCE", 0.3), h("BENIGN_LITERAL", 0.7)];
    assert.ok(computeJensenShannonDivergence(priorMassByThreat(a), priorMassByThreat(b)) > 0.1);
  });
});
