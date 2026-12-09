# Security Policy

## BYOK Key Isolation Guarantee

S.U.B.T.E.X.T. uses a **Zero-Database Bring-Your-Own-Key (BYOK)** architecture:
- User API keys (OpenAI, Anthropic Claude, Google Gemini, NVIDIA NIM, OpenRouter) are stored exclusively in the user's browser `localStorage`.
- Serverless API routes (`/api/analyze/intake` and `/api/analyze/verdict`) forward credentials in-memory over HTTPS directly to the selected upstream AI provider and **never** log, cache, or write API keys to Neon Postgres or persistent storage.

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| `0.1.x` | :white_check_mark: |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, use [GitHub Private Vulnerability Reporting](https://github.com/YasiruRF/subtext/security/advisories/new) on this repository to disclose security issues privately. We aim to acknowledge reports within 48 hours and ship a verified fix promptly.
