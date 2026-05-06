# Nightflow Deployment Guide

## Recommended Staging Path

The cleanest staging setup for the current repo is:

```text
mobile beta (Expo / TestFlight)
        |
        v
api-staging.<your-domain>  -> backend/api/index.ts on Vercel
        |
        v
managed Postgres           -> Neon, Supabase, Railway Postgres, or RDS

dashboard-staging.<your-domain> -> web-dashboard static build
staging.<your-domain>           -> public-pages app
```

Why this is the best fit right now:

- The backend already has a serverless entrypoint in [backend/api/index.ts](/Users/pk/Documents/New%20project/nightflow/backend/api/index.ts).
- The backend already has a Vercel routing config in [backend/vercel.json](/Users/pk/Documents/New%20project/nightflow/backend/vercel.json).
- Local Node boot and serverless boot both reuse the same shared app factory in [backend/src/lib/app.ts](/Users/pk/Documents/New%20project/nightflow/backend/src/lib/app.ts).
- The environment contract is already centralized in [backend/src/lib/env.ts](/Users/pk/Documents/New%20project/nightflow/backend/src/lib/env.ts).

That means Vercel is the lowest-friction staging host for the API. It avoids introducing Docker, ECS, or ALB work before the private beta loop is validated.

## Runtime Contract

### Backend

Set these explicitly in staging and production:

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | yes | `staging` or `production` |
| `PORT` | host-managed | optional on serverless, defaults to `3000` locally |
| `DATABASE_URL` | yes | managed Postgres connection string |
| `JWT_SECRET` | yes | no fallback outside local development |
| `AUTH_TOKEN_TTL` | optional | defaults to `7d` |
| `ADMIN_KEY` | yes | required outside local development |
| `STRIPE_SECRET_KEY` | yes | use Stripe test key in staging |
| `STRIPE_WEBHOOK_SECRET` | yes | webhook secret for the staging endpoint |
| `DASHBOARD_URL` | yes | full origin, e.g. `https://dashboard-staging.<your-domain>` |
| `PUBLIC_URL` | yes | full origin, e.g. `https://staging.<your-domain>` |
| `CORS_ORIGINS` | optional | comma-separated extra origins such as Expo device URLs |

### Mobile

For private beta builds, set:

| Variable | Required | Notes |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | yes | should point at `https://api-staging.<your-domain>` |

### Web Surfaces

| App | Variable | Example |
| --- | --- | --- |
| `web-dashboard` | `VITE_API_URL` | `https://api-staging.<your-domain>` |
| `public-pages` | `NEXT_PUBLIC_API_URL` | `https://api-staging.<your-domain>` |

## Staging Deployment Steps

### 1. Database

Use any managed Postgres that gives you a stable connection string and SSL support.

Recommended order:

1. Create a staging database.
2. Set `DATABASE_URL`.
3. Apply schema:

```bash
cd "/Users/pk/Documents/New project/nightflow/backend"
npx prisma migrate deploy
```

4. Seed beta data:

```bash
npm run seed
```

### 2. Backend API

Current best path: Vercel serverless deployment from the `backend` directory.

Entrypoints already in place:

- [backend/api/index.ts](/Users/pk/Documents/New%20project/nightflow/backend/api/index.ts)
- [backend/vercel.json](/Users/pk/Documents/New%20project/nightflow/backend/vercel.json)

Recommended Vercel project shape:

- import or connect the repo as a separate backend project
- set the project root directory to `backend`
- keep the serverless entrypoint at `api/index.ts`
- assign the staging custom domain to that backend project, for example `api-staging.<your-domain>`

Why this matters:

- it matches the existing `vercel.json` routing without extra rewrites
- it keeps backend env vars isolated from the static dashboard/public projects
- it lets local `src/index.ts` and serverless `api/index.ts` continue sharing the same boot path

Health check after deploy:

```text
https://api-staging.<your-domain>/health
```

Expected response includes:

- `status: "ok"`
- `server: "nightflow-api"`
- `environment: "staging"`

### 3. Public Pages

`public-pages` should point at the same staging API via `NEXT_PUBLIC_API_URL`.

Recommended staging origin:

```text
https://staging.<your-domain>
```

Important:

- `PUBLIC_URL` should be the origin only, not a path
- the public app needs to serve `/pass/:sessionId` and `/skip?eventId=...` on that host

### 4. Web Dashboard

`web-dashboard` is currently a static Vite-style build and should point at the same staging API via `VITE_API_URL`.

Recommended staging origin:

```text
https://dashboard-staging.<your-domain>
```

Important:

- `DASHBOARD_URL` should be the origin only, not a path
- the dashboard needs to serve `/success` and `/cancel` on that host

### 5. Mobile Beta

For simulator or Expo dev against staging:

```bash
cd "/Users/pk/Documents/New project/nightflow/mobile-app"
EXPO_PUBLIC_API_URL=https://api-staging.<your-domain> npx expo start
```

For TestFlight, the same API origin should be baked into the build-time environment.

## Stripe Staging Notes

Use Stripe test mode only in staging.

Webhook target:

```text
https://api-staging.<your-domain>/webhooks
```

The Fast Lane beta loop depends on:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

Webhook/body parsing note:

- the current serverless setup is compatible with Stripe webhooks because [backend/src/lib/app.ts](/Users/pk/Documents/New%20project/nightflow/backend/src/lib/app.ts) mounts `/webhooks` with `express.raw(...)` before the JSON parser
- keep the webhook target on the same backend project/domain as the rest of the API

## CORS And Origin Notes

- `DASHBOARD_URL` and `PUBLIC_URL` are normalized as origins by the backend, so use values like `https://dashboard-staging.example.com`, not `https://dashboard-staging.example.com/app`
- `CORS_ORIGINS` should contain exact extra origins only
- Vercel preview URLs are not auto-whitelisted; if you want preview deployments for the dashboard or public pages to hit staging API directly, add those exact preview origins to `CORS_ORIGINS`
- Expo local development remains allowed separately in local development mode

## Private Beta Smoke Test

1. Register or log in as a customer.
2. Open Discover and confirm event search/filter works.
3. Start a Fast Lane checkout.
4. Confirm a completed payment creates one pass.
5. Open Wallet and verify the pass appears once.
6. Open the QR/pass detail screen and confirm status is active.
7. Sign in as a `VENUE_OWNER` or `ADMIN`.
8. Open Scanner and validate the same pass.
9. Re-scan and confirm the pass returns `already used`.

## Seeded Local Beta Accounts

After running `npm run seed`, local testing accounts are:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `demo-user@nightflow.app` | `nightflow123` |
| Venue Owner | `owner@thegrandsf.com` | `nightflow123` |
| Admin | `admin@nightflow.app` | `nightflow123` |

## Input Still Needed From You

To finish staging-host prep, these host/domain choices still need to come from you:

1. Root domain for staging, for example `nightflow.app` or another domain you control.
2. The exact staging API host, for example `api-staging.<your-domain>`.
3. The exact public-pages host, for example `staging.<your-domain>`.
4. The exact web-dashboard host, for example `dashboard-staging.<your-domain>`.
5. Your managed Postgres provider choice.
6. Your Stripe staging secrets and webhook setup.

If you want the shortest path, I recommend:

- backend API on Vercel
- managed Postgres on Neon or Supabase
- public pages on Vercel
- dashboard on Vercel or any static host
