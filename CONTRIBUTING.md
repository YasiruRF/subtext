# Contributing to S.U.B.T.E.X.T.

Thank you for helping improve **S.U.B.T.E.X.T.** (*Semantic Utterance & Behavioral Translation Engine for Cross-Gender Pragmatics*)! Whether you are contributing sociolinguistics literature, refining Bayesian calibration math, adding AI provider adapters, or sharpening the 3D WebGL telemetry interface, your work is welcome.

---

## Branch Protection & Pull Request Workflow

Direct pushes to `main` are **blocked** for all contributors. Every change must go through a Pull Request and pass automated CI (`test`, `typecheck`, and `build`).

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/<your-username>/subtext.git
   cd subtext
   npm install
   ```
2. **Create a Feature Branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
   Use descriptive prefixes:
   - `feat/` — New capabilities, signals, corpus citations, or UI features
   - `fix/` — Bug fixes or mathematical edge-case patches
   - `docs/` — Documentation improvements
   - `chore/` — Tooling, CI, or dependency updates
3. **Verify Locally Before Opening a PR**:
   ```bash
   npm run test
   npm run typecheck
   npm run build
   ```
4. **Open a Pull Request** targeting `main` and fill out the PR template checklist.

---

## High-Impact Ways to Contribute

### 1. Adding Academic Research, GitHub Corpora, or Meme Archetypes (`@subtext/retrieval`)
Edit [`packages/retrieval/src/corpus.ts`](./packages/retrieval/src/corpus.ts):
- **Academic Papers (`category: "research"`)**: Include full citation metadata (`authorsOrCreator`, `year`, journal `sourceName`, valid DOI or Scholar URL, concise empirical finding `snippet`, and trigger `keywords`).
- **GitHub Projects (`category: "github"`)**: Link open-source conversational pragmatics, politeness, emotion, or sarcasm datasets/toolkits.
- **Meme Folklore (`category: "meme"`)**: Document widespread internet communication memes while preserving `reliabilityWeight: SOURCE_RELIABILITY_WEIGHTS.meme` (`0.35`) and `rawHyperboleDiscount: MEME_HYPERBOLE_DISCOUNT` so comedic tropes never overwhelm empirical context.

### 2. Adding Deterministic Micro-Linguistic Signals (`@subtext/engine`)
Edit [`packages/engine/src/signals.ts`](./packages/engine/src/signals.ts):
- Every new signal must cite an empirical or pragmatic rationale (`academicBasis`) and keep `implicatureShift` bounded sensibly within `[-0.5, +0.6]`.
- Add corresponding unit tests in [`packages/engine/src/__tests__/bayesian.test.ts`](./packages/engine/src/__tests__/bayesian.test.ts).
- **Anti-Bias Invariant**: Never remove or weaken the engine's mandatory `isLiteralBaseline` hypothesis guarantee. S.U.B.T.E.X.T. must always accurately recognize genuine literal statements when context is benign.

### 3. Security & Privacy Invariants (`@subtext/ai-router` & `@subtext/db`)
- **Never log, analytics-track, or persist BYOK API keys** on the server or in Neon Postgres. Keys must remain strictly in browser `localStorage` and transient request payloads.

---

## Tone & Community Standards

S.U.B.T.E.X.T. achieves its humor through **deadpan clinical seriousness**—treating everyday human misunderstandings with DARPA-grade forensic gravitas while delivering genuinely empathetic, accurate communication insights. Keep all copy witty, respectful, and grounded in real human pragmatics (see [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)).
