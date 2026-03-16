# Nightflow — Deployment & Testing Guide

## Architecture Overview

```
staging.nightflow.app        → Next.js Public Event Pages
dashboard-staging.nightflow.app → React Venue Dashboard
api-staging.nightflow.app    → Node.js Express API
PostgreSQL (RDS)             → Database
```

---

## 1. Deploy the Database

### Local (Docker Compose)
```bash
cd nightflow
docker compose up postgres -d       # Start PostgreSQL
cd backend
npm run db:push                      # Apply schema to DB
npm run seed                         # Seed test data
```

### Staging / Production (AWS RDS)
1. Create an RDS PostgreSQL instance (16+)
2. Set `DATABASE_URL` in your environment
3. Apply schema: `npx prisma migrate deploy`
4. Seed test data: `npm run seed`

---

## 2. Deploy the Backend API

### Local
```bash
cd nightflow/backend
cp .env.development .env
npm run dev
# API runs at http://localhost:3000
# Verify: curl http://localhost:3000/health
```

### Docker (Staging/Prod)
```bash
cd nightflow
docker compose up --build -d
# API runs at http://localhost:3000
```

### AWS ECS Fargate
1. Push Docker image to ECR: `docker build -t nightflow-api ./backend`
2. Create ECS Task Definition with env vars from `.env.staging`
3. Deploy behind an ALB at `api-staging.nightflow.app`

**Required env vars:**
| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Token signing secret (32+ chars) |
| `STRIPE_SECRET_KEY` | `sk_test_...` for staging |
| `STRIPE_WEBHOOK_SECRET` | From Stripe Dashboard → Webhooks |
| `DASHBOARD_URL` | `https://dashboard-staging.nightflow.app` |
| `PUBLIC_URL` | `https://staging.nightflow.app` |

---

## 3. Deploy the Web Dashboard

### Local
```bash
cd nightflow/web-dashboard
npm run dev
# Dashboard runs at http://localhost:5173
```

### Staging
```bash
cd nightflow/web-dashboard
VITE_API_URL=https://api-staging.nightflow.app npm run build
# Deploy `dist/` to S3 + CloudFront at dashboard-staging.nightflow.app
```

---

## 4. Deploy the Public Event Pages (Next.js)

### Local
```bash
cd nightflow/public-pages
npm run dev -- -p 3001
# Runs at http://localhost:3001
```

### Staging (AWS Amplify or Vercel)
Set env var: `NEXT_PUBLIC_API_URL=https://api-staging.nightflow.app`

---

## 5. Configure Stripe

### Test Mode Setup
1. Go to [dashboard.stripe.com](https://dashboard.stripe.com)
2. Toggle **Test Mode** (top-right)
3. Copy your **Test Secret Key** → `STRIPE_SECRET_KEY`
4. Go to **Developers → Webhooks → Add endpoint**
   - Endpoint URL: `https://api-staging.nightflow.app/webhooks`
   - Events: `checkout.session.completed`
5. Copy the **Webhook Signing Secret** → `STRIPE_WEBHOOK_SECRET`

### Test Card Numbers
| Card | Scenario |
|---|---|
| `4242 4242 4242 4242` | Success |
| `4000 0000 0000 9995` | Declined |
| `4000 0000 0000 3220` | 3D Secure required |

Use any future expiry, any CVC, any ZIP.

---

## 6. Mobile App (Staging)

```bash
cd nightflow/mobile-app
# Update API URL in the app config to point to staging:
# API_BASE_URL = "https://api-staging.nightflow.app"
npx expo start
```

---

## 7. End-to-End Test Flow

After seeding:

| Step | Action | Verify |
|---|---|---|
| 1 | Login as `venue@nightflow.app` / `nightflow123` | Dashboard loads with analytics |
| 2 | Go to Create Event, publish "Test Event" | Event appears in dashboard list |
| 3 | Open `http://localhost:3001/events/neon-nights-sf` | SSR page shows event details + tickets |
| 4 | `POST /payments/create-checkout-session` with tier + user | Returns Stripe Checkout URL |
| 5 | Complete payment with card `4242 4242 4242 4242` | Stripe webhook fires |
| 6 | Check `GET /tickets?userId=...` | Ticket with QR code exists |
| 7 | `POST /tickets/scan` with the QR code | Returns VALID, creates CheckIn |
| 8 | `POST /tickets/scan` again with same QR | Returns ERROR (duplicate) |
| 9 | Check `GET /analytics/venue/:venueId` | Revenue + ticket count updated |

### Promoter Referral Test
| Step | Action | Verify |
|---|---|---|
| 1 | `POST /promoters/links` with eventId + userId | Returns refCode `PROMO-SF-2026` |
| 2 | Purchase with `refCode: "PROMO-SF-2026"` in checkout body | PromoterSale created |
| 3 | `GET /promoters/stats/:userId` | Shows commission amount |

---

## 8. Test Accounts (After Seeding)

| Role | Email | Password |
|---|---|---|
| Venue Owner | `venue@nightflow.app` | `nightflow123` |
| Customer | `customer@nightflow.app` | `nightflow123` |

**Promoter Ref Link:** `/events/sf-test-party?ref=PROMO-SF-2026`
