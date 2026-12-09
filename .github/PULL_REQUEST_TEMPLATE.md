## Summary

<!-- Briefly describe what this PR changes and why -->

## Affected Workspace Packages

- [ ] `@subtext/web` (Next.js App Router, 3D WebGL Tensor Core, Motion UI, API routes)
- [ ] `@subtext/engine` (Bayesian scoring, Shannon entropy, signal detection)
- [ ] `@subtext/retrieval` (Curated pragmatics/meme corpus, OpenAlex/GitHub/Reddit fetchers)
- [ ] `@subtext/ai-router` (BYOK multi-provider adapters & prompts)
- [ ] `@subtext/db` (Drizzle ORM & Neon Serverless Postgres)

## Verification Checklist

- [ ] `npm run test` passes locally
- [ ] `npm run typecheck` passes with zero TypeScript errors
- [ ] `npm run build` completes cleanly
- [ ] BYOK privacy invariant preserved (no API keys logged or persisted server-side)
- [ ] Mandatory `isLiteralBaseline` hypothesis guarantee preserved
