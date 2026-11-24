# KilowattX

**Decentralizing energy access across Africa.**

KilowattX connects underserved communities with verified solar providers: real-time
energy metering, prepaid payments over M-Pesa, an escrow-backed maintenance
marketplace, and aggregated carbon credits.

🌐 Live platform: [kilowatx-1-nine.vercel.app](https://kilowatx-1-nine.vercel.app)

---

## Repository layout

```text
kilowatx-1/
├── web/            Next.js 14 app (App Router, TypeScript, Tailwind)
├── backend/        FastAPI service (Python 3.11, async SQLAlchemy, web3)
├── supabase/       SQL migrations — the source of truth for app tables
├── mobile/         Expo (React Native) companion app
├── ussd/           Minimal USSD gateway (Express)
└── .github/        CI, Dependabot, funding
```

| Service | Stack | Deploy |
| --- | --- | --- |
| Web | Next.js 14, wagmi/viem (Base Sepolia), Tailwind | Vercel |
| API | FastAPI, SQLAlchemy 2 (async), APScheduler, web3.py | Render (`backend/render.yaml`) |
| Data | Supabase Postgres + RLS, migrations in `supabase/` | Supabase |
| Mobile | Expo Router + NativeWind | Vercel (web export) |

---

## Quick start

### Web

```bash
cd web
cp .env.example .env.local       # fill in Supabase + WalletConnect + API URL
npm install
npm run dev                      # http://localhost:3000
```

Admin dashboard: `/admin` — credentials are `ADMIN_USERNAME` / `ADMIN_PASSWORD`
from `.env.local`, verified **server-side** by `/api/admin/login`. Set
`ADMIN_SESSION_SECRET` (32+ chars) or login returns 503.

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env             # DATABASE_URL etc.
uvicorn app.main:app --reload    # http://localhost:8000/docs
pytest                           # test suite
```

### Database

Run `supabase/migrations/*.sql` in order — see [supabase/README.md](supabase/README.md).
`006_rls_hardening.sql` is **required**; without it the anon key can read and
write every table.

---

## Configuration

### Web (`web/.env.example`)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Backend origin (defaults to the Render deployment) |
| `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` | Supabase project; data access is protected by RLS |
| `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` | WalletConnect Cloud project id |
| `NEXT_PUBLIC_ENERGY_TOKEN_ADDRESS` / `_METER_MANAGER_ADDRESS` | Contract addresses (Base Sepolia) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key |
| `NEXT_PUBLIC_DEMO_MODE` | `true` renders simulated data with a visible badge |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Server-only admin login (never `NEXT_PUBLIC_`) |
| `ADMIN_SESSION_SECRET` | HMAC key for the admin session cookie |

### Backend (`backend/.env.example`)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres URL (`postgres://` is normalized to asyncpg) |
| `SECRET_KEY` | JWT signing key — token issuance is disabled without it |
| `ORACLE_API_KEY` | `X-API-Key` required by `/oracle/topup` |
| `METER_AUTH_REQUIRED` / `METER_HMAC_SECRET` | HMAC device auth for `/iot/*` |
| `MPESA_ENVIRONMENT` | `sandbox` or `production` (selects the Daraja host) |
| `MPESA_CALLBACK_TOKEN` | Secret path segment for the M-Pesa callback |
| `KES_PER_KWH` | Tariff used for every kWh conversion (single source of truth) |
| `AUTO_TOPUP_ENABLED` / `KEEPER_ENABLED` | Background keeper switches |
| `CORS_ORIGINS` | Comma-separated allowed origins |

---

## API overview

| Group | Endpoints |
| --- | --- |
| Auth | `POST /api/v1/auth/token` |
| Dashboard (JWT) | `/balance/{wallet}`, `/meters/{user}`, `/transactions/{user}`, `/carbon/{user}`, `/meter-readings/{meter}` |
| IoT (HMAC) | `POST /readings`, `POST /readings/batch` |
| Oracle (service key) | `GET /status`, `POST /topup`, `GET /balance/{meter}` |
| M-Pesa | `POST /stk-push`, `POST /callback/{token}`, `GET /status/{id}` |
| Care | `/request`, `/requests/available`, `/{id}/quote`, `/{id}/complete`, `/{id}/approve` |
| Utility | `POST /purchase`, `GET /providers` |
| Ops | `GET /health` (liveness), `GET /readyz` (readiness) |

Interactive docs at `/docs`.

---

## Development

```bash
cd web && npm run typecheck && npm run lint && npm run build
cd backend && pytest
```

CI runs both suites plus a secret/malware scan (`.github/workflows/ci.yml`).

---

## Security notes

- The wallet/energy flow is on **Base Sepolia (testnet)**; no real funds move.
- Payments are idempotent: callbacks only credit `INITIATED` transactions and
  escrow payouts are keyed by a unique `Payout` row.
- Money is `Numeric(12,2)` and computed with `Decimal`; never float.
- Report vulnerabilities per [SECURITY.md](SECURITY.md).
- See [CHANGELOG.md](CHANGELOG.md) for the security remediation history.

## License

© 2026 KilowattX. All rights reserved.
