# VideoForge AI — Environment Variables & Setup Guide

## Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Node.js | 18+ | Runtime |
| pnpm | 8+ | Package manager |
| Git | any | Source control |

---

## Installation

```bash
# Clone the repo
git clone <repo-url>
cd videoforge

# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env.local
```

---

## Environment Variables Reference

### Database

| Variable | Required | Example | Notes |
|---|---|---|---|
| `DATABASE_URL` | Yes | `postgresql://...@neon.tech/...` | Neon serverless PostgreSQL connection string |

### Authentication (Clerk)

| Variable | Required | Source |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk Dashboard → API Keys |
| `CLERK_SECRET_KEY` | Yes | Clerk Dashboard → API Keys |
| `CLERK_WEBHOOK_SECRET` | Yes | Clerk Dashboard → Webhooks → Signing Secret |

**Clerk webhook setup:**
- URL: `https://your-domain.com/api/webhooks/clerk`
- Events: `user.created`, `user.updated`, `user.deleted`

---

### AI Services

| Variable | Required | Source |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | console.anthropic.com → API Keys |
| `REPLICATE_API_KEY` | Yes | replicate.com → Account Settings |
| `ELEVENLABS_API_KEY` | Yes | elevenlabs.io → Profile → API Key |
| `SARVAM_API_KEY` | Yes | sarvam.ai → Dashboard |
| `PEXELS_API_KEY` | No | pexels.com/api (stock photo fallback) |

---

### Cloud Storage (Cloudflare R2)

| Variable | Required | Notes |
|---|---|---|
| `R2_ACCOUNT_ID` | Yes | Cloudflare Dashboard → R2 → Account ID |
| `R2_ACCESS_KEY_ID` | Yes | R2 → Manage R2 API Tokens |
| `R2_SECRET_ACCESS_KEY` | Yes | R2 → Manage R2 API Tokens |
| `R2_BUCKET_NAME` | Yes | R2 bucket name (e.g., `videoforge-assets`) |
| `R2_PUBLIC_URL` | Yes | R2 bucket public URL (e.g., `https://assets.videoforge.com`) |

**R2 bucket setup:**
1. Create bucket in Cloudflare R2
2. Enable public access (or configure custom domain)
3. Create R2 API token with Object Read & Write permissions
4. Set CORS policy to allow uploads from your domain

---

### Payments

#### Stripe

| Variable | Required | Notes |
|---|---|---|
| `STRIPE_SECRET_KEY` | Yes | Stripe Dashboard → Developers → API Keys |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe Dashboard → Webhooks → Signing Secret |
| `STRIPE_STARTER_MONTHLY_PRICE_ID` | Yes | Create in Stripe Products |
| `STRIPE_STARTER_ANNUAL_PRICE_ID` | Yes | |
| `STRIPE_PRO_MONTHLY_PRICE_ID` | Yes | |
| `STRIPE_PRO_ANNUAL_PRICE_ID` | Yes | |
| `STRIPE_BUSINESS_MONTHLY_PRICE_ID` | Yes | |
| `STRIPE_BUSINESS_ANNUAL_PRICE_ID` | Yes | |

**Stripe webhook setup:**
- URL: `https://your-domain.com/api/webhooks/stripe`
- Events: `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `checkout.session.completed`

#### Razorpay (India)

| Variable | Required | Notes |
|---|---|---|
| `RAZORPAY_KEY_ID` | Yes | Razorpay Dashboard → Settings → API Keys |
| `RAZORPAY_KEY_SECRET` | Yes | Razorpay Dashboard |
| `RAZORPAY_WEBHOOK_SECRET` | Yes | Razorpay Dashboard → Webhooks |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Yes | Same as RAZORPAY_KEY_ID (client-side) |

**Razorpay webhook setup:**
- URL: `https://your-domain.com/api/webhooks/razorpay`
- Events: `payment.captured`, `subscription.activated`, `subscription.cancelled`

---

### Video Rendering (AWS + Remotion)

| Variable | Required | Notes |
|---|---|---|
| `AWS_REGION` | Yes | e.g., `us-east-1` |
| `AWS_ACCESS_KEY_ID` | Yes | IAM user with Lambda + S3 permissions |
| `AWS_SECRET_ACCESS_KEY` | Yes | IAM user secret |
| `REMOTION_LAMBDA_FUNCTION_NAME` | Yes | Name of deployed Lambda function |
| `REMOTION_LAMBDA_S3_BUCKET` | Yes | S3 bucket for Remotion compositions |
| `REMOTION_SERVE_URL` | Yes | URL to deployed Remotion bundle |

**AWS setup for Remotion Lambda:**
```bash
# Install Remotion Lambda CLI
npx remotion lambda policies validate

# Deploy the Lambda function
npx remotion lambda functions deploy --memory=3009 --timeout=120

# Deploy the Remotion bundle to S3
npx remotion lambda sites create --site-name=videoforge remotion/index.ts
```

---

### Job Queue (Upstash Redis)

| Variable | Required | Notes |
|---|---|---|
| `UPSTASH_REDIS_URL` | Yes | Upstash Console → Redis → REST URL |
| `UPSTASH_REDIS_TOKEN` | Yes | Upstash Console → Redis → REST Token |

---

### Email (Resend)

| Variable | Required | Notes |
|---|---|---|
| `RESEND_API_KEY` | Yes | Resend Dashboard → API Keys |

---

### App Configuration

| Variable | Required | Example |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | `https://videoforge.com` |

---

### Error Monitoring (Sentry)

| Variable | Optional | Notes |
|---|---|---|
| `SENTRY_DSN` | Optional | Sentry Dashboard → Project Settings → DSN |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional | Same value (client-side) |

---

## Database Setup

```bash
# Push schema to database
pnpm drizzle-kit push

# Seed initial data (plans, templates, music tracks)
pnpm tsx src/lib/db/seed.ts

# Open Drizzle Studio (visual DB browser)
pnpm drizzle-kit studio
```

---

## Running Locally

```bash
# Start Next.js development server
pnpm dev

# Start BullMQ worker (separate terminal)
pnpm worker

# Both together (if configured in package.json)
pnpm dev:all
```

---

## Production Deployment

### Next.js App (Vercel)

1. Connect GitHub repo to Vercel
2. Set all environment variables in Vercel Dashboard
3. Set build command: `pnpm build`
4. Set output directory: `.next`

### Workers

BullMQ workers require a long-running Node.js process. Deploy on:
- **Railway** (recommended) — `railway up`
- **Fly.io** — `fly deploy`
- **EC2/VM** — PM2 for process management

Worker start command: `node dist/workers/index.js` or `pnpm worker`

### Vercel config (`vercel.json`):

```json
{
  "functions": {
    "src/app/api/trpc/[trpc]/route.ts": {
      "maxDuration": 60
    },
    "src/app/api/webhooks/stripe/route.ts": {
      "maxDuration": 30
    }
  }
}
```

---

## Local Development Tips

- Use Stripe CLI to forward webhooks locally: `stripe listen --forward-to localhost:8010/api/webhooks/stripe`
- Use Clerk's local dev mode (no webhook needed in local env)
- Use Cloudflare R2 in development mode or switch to local MinIO
- Remotion Lambda can be tested locally via `renderMedia()` without Lambda
