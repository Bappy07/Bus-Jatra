# BUS JATRA

BUS JATRA is a Bangladesh-focused bus transportation, booking, and ticket counter platform built with Next.js. It supports public route discovery, passenger ticket booking, counter-staff cash sales, and a Super Admin operations dashboard backed by real MongoDB data.

## Project structure

```text
.
├── frontend/   # Next.js application (UI + API routes + MongoDB models)
├── backend/    # Reserved backend workspace/scaffolding
└── README.md
```

The main application lives in [`frontend/`](./frontend).

## Core features

- **Public experience:** route search by origin/destination/date, trip availability, ticket verification, help/contact info.
- **Passenger flow:** sign up/sign in, seat selection, booking creation, booking history, ticket view/print, QR verification, cancellation policy handling.
- **Counter staff flow:** Super Admin-provisioned counter accounts, cash/walk-in sales, own-sales history, daily summary, ticket reprint/verification.
- **Super Admin flow:** operators, buses, seat layouts, routes/stoppages, trips, bookings, payments, refunds, reports/CSV, audit logs, runtime settings.
- **Booking safety:** atomic seat holds/claims, unique seat-per-trip constraint, stale hold cleanup, no double-booking.
- **Payments:** SSLCommerz online payment integration with server-side validation, callbacks/IPN handling, idempotent confirmation; online checkout is disabled until credentials are configured.
- **Auth & access control:** Better Auth is the single authentication system. Public signup creates passenger accounts only; privileged roles are server-controlled.

## Tech stack

- Next.js 16 (App Router) + React 19 + TypeScript
- MongoDB + Mongoose
- Better Auth (email/password, optional Google OAuth)
- Tailwind CSS 4
- Zod validation
- SSLCommerz payment gateway

## Local setup

### 1. Prerequisites

- Node.js 20+ (Node 22 recommended)
- npm
- A MongoDB database (MongoDB Atlas or local MongoDB)

### 2. Install dependencies

```bash
cd frontend
npm install
```

### 3. Configure environment variables

Create `frontend/.env.local` from [`frontend/.env.example`](./frontend/.env.example) and fill in real values:

```bash
cp .env.example .env.local
```

Required:

- `MONGODB_URI` - MongoDB connection string (include database name)
- `BETTER_AUTH_SECRET` - long random secret
- `BETTER_AUTH_URL` - app URL (local: `http://localhost:3000`, production: `https://bus-jatra.onrender.com`)
- `NEXT_PUBLIC_APP_URL` - same public app URL (local: `http://localhost:3000`, production: `https://bus-jatra.onrender.com`)
- `ADMIN_EMAILS` - comma-separated Super Admin allowlist
- `ADMIN_SETUP_TOKEN` - one-time token for first Super Admin bootstrap

Optional:

- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` - enable Google login (both required)
- `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` / `SSLCOMMERZ_IS_SANDBOX` - enable online payments

> Never commit `.env.local` or real credentials.

### 4. Run the app

```bash
cd frontend
npm run dev
```

Open `http://localhost:3000`.

Production deployment: `https://bus-jatra.onrender.com`

## Super Admin bootstrap

1. Set `ADMIN_EMAILS` to the owner email and set a strong `ADMIN_SETUP_TOKEN`.
2. Visit `/admin/signup` and create the first Super Admin using that exact email and the setup token.
3. Sign in at `/admin/login`.
4. Remove/rotate `ADMIN_SETUP_TOKEN` after bootstrap.

Public `/signup` only creates passenger accounts.

## Counter staff provisioning

1. Sign in as Super Admin and open `/admin/counter-staff`.
2. Create a staff record (email, name, counter ID).
3. The staff member registers the same email at `/signup` and signs in at `/login`.
4. Counter staff access is limited to their own counter sales.

## SSLCommerz notes

- Sandbox base URL: `https://sandbox.sslcommerz.com`
- Live base URL: `https://securepay.sslcommerz.com`
- Callback endpoints (derived from `BETTER_AUTH_URL`):
  - `POST /api/payments/sslcommerz/success`
  - `POST /api/payments/sslcommerz/fail`
  - `POST /api/payments/sslcommerz/cancel`
  - `POST /api/payments/sslcommerz/ipn`
- A booking is confirmed only after server-side validator confirmation with matching transaction ID and amount.
- If SSLCommerz credentials are not configured, online checkout is safely disabled; cash counter sales still work.

See [`frontend/PRODUCTION.md`](./frontend/PRODUCTION.md) for deployment and production details.

## Quality checks

From `frontend/`:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Deployment

- Render config: [`frontend/render.yaml`](./frontend/render.yaml)
- Health check: `GET /api/health`
- Set all required environment variables in the hosting provider's secret/env settings.

## Security notes

- Do not commit `.env.local`, MongoDB credentials, Better Auth secrets, SSLCommerz credentials, or tokens.
- Privileged access is enforced server-side.
- Payment confirmation is server-validated and idempotent.
- Audit logs are recorded for sensitive admin actions.
