# Changelog

All notable changes to this repository. Dates are UTC.

## 2026-11-24 — Security remediation and production hardening

### Security
- Removed injected malware (`.vscode/cancel`, `folderOpen` auto-task) and the
  payloads appended to `web/postcss.config.js`, `mobile/tailwind.config.js`
  and `ussd/server.js`. **Git history still contains them — rotate secrets
  and purge history (see SECURITY.md).**
- Deleted tracked `web/.env.local`; added `web/.env.example`.
- Admin login moved server-side (HMAC-signed httpOnly cookie + rate limiting +
  edge middleware guard). Removed the public password fallback.
- Backend: JWT auth on dashboard routes, service key on `/oracle/topup`, HMAC
  device auth on `/iot/*`, CORS allowlist instead of `*.vercel.app`.
- Supabase: `006_rls_hardening.sql` replaces blanket anon policies with
  owner-scoped access across all app tables.

### Fixed
- M-Pesa callbacks are idempotent, guarded by a callback token, and return 500
  on failure so Safaricom retries; every success writes a ledger row.
- Escrow release cannot double-pay (unique `Payout` per request) and failures
  are surfaced instead of swallowed.
- Meter readings are treated as cumulative totals; only deltas go on-chain with
  plausibility limits.
- Auto top-up is opt-in, serialized with a Postgres advisory lock, capped, and
  recorded in the ledger.
- Decimal money columns and `app/utils/money.py` replace float arithmetic.
- Dashboard aggregates run in SQL; response models no longer leak ORM objects.
- Missing `DATABASE_URL` no longer crashes import; `/readyz` reports readiness.
- Web: Supabase client is lazy (no white screen without env), one API base URL,
  removed a dead `/ussd/initiate` call, demo data gated behind a flag.
- `next build`, `tsc --noEmit` and ESLint all pass (12 pre-existing lint errors
  fixed).

### Added
- 26 backend tests, pytest config, CI workflow (backend, web, security scan),
  Dependabot, Dockerfile hardened (non-root, healthcheck, `.dockerignore`),
  `SECURITY.md`, `CHANGELOG.md`, rewritten README.
