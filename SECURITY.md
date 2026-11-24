# Security policy

## Reporting a vulnerability

Email **security@kilowattx.com** (or open a private GitHub security advisory).
Please do not open a public issue for exploitable problems.

We aim to acknowledge within 48 hours and ship a fix within 7 days for critical
issues.

## Supported versions

Only the `main` branch and the current production deployment are supported.

## Known remediation history (2026-11)

This repository previously contained injected malware and committed secrets.
If you cloned it before commit `f47f98b`, treat your machine as compromised:

1. The `.vscode/tasks.json` `folderOpen` task executed `.vscode/cancel`, an
   obfuscated loader that ran `npm install` in `~/.npm` and executed remote
   JavaScript from an external paste service. It also ran on `next build`
   (via `web/postcss.config.js`) and `npm start` in `ussd/`.
2. `web/.env.local` was committed with the Supabase URL/anon key, a
   WalletConnect project id and the admin password.

Rotate: Supabase anon + service keys and JWT secret, WalletConnect project,
Render/Vercel tokens, M-Pesa credentials, and the oracle wallet private key.
Purge history with `git filter-repo` before publishing.

## Operational hygiene

- Secrets are server-only. `NEXT_PUBLIC_*` values are inlined into the client
  bundle — never put credentials there.
- The admin dashboard is gated by a signed httpOnly cookie verified in edge
  middleware (`web/src/middleware.ts`).
- Backend write paths require a JWT (`auth`), a service key (`oracle`) or an
  HMAC signature (`iot`).
- Database access from the browser is constrained by RLS
  (`supabase/migrations/006_rls_hardening.sql`).
