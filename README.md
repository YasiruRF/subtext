# S.U.B.T.E.X.T.

**Semantic Utterance & Behavioral Translation Engine for Cross-Gender Pragmatics**

[![CI](https://github.com/YasiruRF/subtext/actions/workflows/ci.yml/badge.svg)](https://github.com/YasiruRF/subtext/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black.svg)](https://nextjs.org/)
[![Three.js / R3F](https://img.shields.io/badge/3D-React_Three_Fiber-f59e0b.svg)](https://r3f.docs.pmnd.rs/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-10b981.svg)](./CONTRIBUTING.md)

> **S.U.B.T.E.X.T.** is an open-source neuro-symbolic forensic pragmatics engine that helps decode interpersonal subtext. Submit a full situational paragraph (*"We were picking dinner, I vetoed sushi, she smiled slightly, said 'Okay, do whatever you want.' and started scrolling her phone..."*) or a terse message (*"She texted 'ok.' after I stayed an extra hour, what does she mean?"*), answer 3–4 dynamically generated diagnostic questions, and receive a **mathematically calculated** pragmatic translation, confidence score, and tactical response protocol.

---

## Why S.U.B.T.E.X.T. Exists

Prompting a generic LLM to *"give a confidence score on what she meant"* produces hallucinated theater (`87%` every time) or leans into exaggerated internet tropes.

S.U.B.T.E.X.T. separates **AI language understanding** from **deterministic probability math** inside a deadpan-serious 3D forensic telemetry interface:

1. **Zero Hallucinated Percentages**: LLMs act strictly as Stage 1 pragmatic feature/question extractors and Stage 3 clinical report writers. Every prior, likelihood update, entropy score, and final confidence percentage is computed deterministically in [`@subtext/engine`](./packages/engine).
2. **Mandatory Literal Baseline**: Every hypothesis simplex is mathematically required to include a **Literal / Benign Baseline** (*"She genuinely means what she said—no hidden trap"*) so the engine never defaults to paranoia when context is warm.
3. **Multi-Source Grounding with Meme Hyperbole Discounting**: Retrieves peer-reviewed linguistics & psychology papers (**OpenAlex** + curated studies like Gunraj et al. 2016 on terminal periods, Grice 1975, Tannen 1990, Gottman 2000, Brown & Levinson 1987), **GitHub NLP corpora**, **articles**, and **internet meme folklore**—applying a **65% Comedic Hyperbole Discount (`0.35x`)** to memes so they enrich cultural corroboration without corrupting empirical accuracy.
4. **Interactive 3D WebGL Quantum Tensor UI**: Real-time 360° Three.js / React Three Fiber holographic containment core with tethered energy filaments to orbiting hypothesis satellites that physically resize and re-rank at 60fps as you answer interrogation questions.
5. **Zero-Liability BYOK (Bring Your Own Key)**: Supports **OpenAI**, **Anthropic Claude**, **Google Gemini**, **NVIDIA NIM**, and **OpenRouter** (plus **Multi-Model Council Consensus** via Jensen-Shannon Divergence, and a zero-key **Offline Symbolic Simulator**). Keys live strictly in browser `localStorage` and are never persisted to any database.

---

## Monorepo Architecture

```text
subtext/
├── apps/
│   └── web/                 # Next.js 14 App Router, 3D R3F Tensor Core, Framer Motion UI & API routes
├── packages/
│   ├── engine/              # Pure TS deterministic signal scanner, Bayesian updater & Shannon entropy math
│   ├── retrieval/           # Curated pragmatics/meme corpus + live OpenAlex, GitHub & Reddit/HN fetchers
│   ├── ai-router/           # Unified BYOK structured-JSON router (OpenAI, Claude, Gemini, NVIDIA, OpenRouter)
│   └── db/                  # Drizzle ORM + Neon Serverless Postgres client with automatic memory fallback
└── .github/                 # CI pipeline, issue templates & PR guidelines
```

### The Confidence Calculus (`@subtext/engine`)

Given competing hypotheses $H = \{h_1, \dots, h_4\}$ and interrogation answers $a_1, \dots, a_K$:

$$P_k(h_i) = \frac{P_{k-1}(h_i) \cdot L(a_k \mid h_i)}{\sum_{j=1}^{N} P_{k-1}(h_j) \cdot L(a_k \mid h_j)}$$

Final confidence $C \in [15\%, 98\%]$ combines:
- **Normalized Shannon Certainty**: $1 - \frac{-\sum_i P(h_i)\log_2 P(h_i)}{\log_2 N}$
- **Dominance Margin**: $P(h_{(1)}) - P(h_{(2)})$
- **Evidence Corroboration**: Coverage across academic research (`1.00`), GitHub datasets (`0.75`), articles (`0.70`), and meme lore (`0.35`)
- **Situational Awareness Penalty**: Deducts confidence when the subject selects *"I honestly didn't notice / I don't remember"*
- **Multi-Model Council Consensus**: Penalizes epistemic disagreement via Jensen-Shannon Divergence $\text{JSD}(P^{(m_1)} \parallel P^{(m_2)})$ when two AI providers cross-examine the same input

---

## Getting Started Locally

### Prerequisites
- **Node.js** `>= 20.0.0` (tested on Node 22)
- **npm** `>= 10.0.0`

### Installation & Development

```bash
git clone https://github.com/YasiruRF/subtext.git
cd subtext
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
- Click **Demo Offline Simulator** to test the full 3D workflow immediately with zero API keys, **or**
- Click **ENGINE** (top-right) to configure your BYOK key for **Gemini, OpenAI, Claude, NVIDIA NIM, or OpenRouter** (stored only in your browser's `localStorage`).

### Running Tests, Typechecks & Production Build

```bash
npm run test        # Runs deterministic Bayesian & signal unit tests
npm run typecheck   # Strict tsc --noEmit across all 5 packages
npm run build       # Production Turborepo + Next.js build
```

---

## Optional Neon Serverless Postgres Setup

S.U.B.T.E.X.T. runs out-of-the-box with zero database configuration using an automatic in-memory LRU fallback. To enable persistent shareable Case Files (`/case/[id]`), peer-review calibration voting, and persistent search caching:

1. Copy `.env.example` to `.env` and add your [Neon](https://neon.tech) connection string:
   ```bash
   cp .env.example .env
   ```
2. Push the Drizzle schema:
   ```bash
   npm run db:push
   ```

---

## Deploying to Vercel (Free / Hobby Plan Ready)

1. Import `YasiruRF/subtext` into Vercel (keep the root directory at `./` — [`vercel.json`](./vercel.json) configures Turborepo automatically).
2. *(Optional)* Add `DATABASE_URL` (Neon Postgres) and `GITHUB_TOKEN` (higher GitHub repository search rate limits) in Vercel Environment Variables.
3. Deploy. All API routes execute statelessly well inside Vercel Hobby payload and duration limits.

---

## Contributing

Direct pushes to `main` are blocked. Please open a feature branch and submit a Pull Request! Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for guidelines on adding new peer-reviewed pragmatics papers, linguistic signal detectors, AI providers, or 3D visual enhancements.

## License

Released under the [MIT License](./LICENSE).
