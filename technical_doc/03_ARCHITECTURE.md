# VideoForge AI — System Architecture

## Architectural Pattern

VideoForge AI follows a **monorepo, full-stack Next.js architecture** with a clear separation between:

- **Frontend** — React pages & components in `src/app/(dashboard)/` and `src/app/(marketing)/`
- **API Layer** — tRPC routers in `src/server/trpc/routers/`
- **Background Workers** — BullMQ workers in `src/workers/`
- **Domain Libraries** — Isolated AI, billing, storage, and queue utilities in `src/lib/`
- **Video Compositions** — Remotion React components in `remotion/compositions/`

---

## Directory Structure

```
src/
├── app/                        # Next.js App Router
│   ├── (marketing)/            # Public pages (landing, blog, features)
│   ├── (auth)/                 # Clerk auth pages (sign-in, sign-up)
│   ├── (dashboard)/            # Protected pages (dashboard, create, videos, billing)
│   └── api/
│       ├── trpc/[trpc]/        # tRPC HTTP endpoint
│       └── webhooks/
│           ├── clerk/          # Clerk user sync webhook
│           ├── stripe/         # Stripe subscription/payment webhook
│           └── razorpay/       # Razorpay payment webhook
│
├── server/trpc/
│   ├── root.ts                 # Combines all routers
│   ├── context.ts              # Request context (auth + DB)
│   ├── trpc.ts                 # Base procedures (publicProcedure, protectedProcedure)
│   └── routers/
│       ├── videos.ts           # Video CRUD, generate, re-render
│       ├── templates.ts        # Template listing
│       ├── ai.ts               # Script gen, refinement, hooks
│       ├── billing.ts          # Plans, credits, checkouts
│       └── assets.ts           # User asset management
│
├── lib/
│   ├── db/schema.ts            # Drizzle ORM schema (11 tables)
│   ├── db/client.ts            # Neon DB connection
│   ├── ai/
│   │   ├── scriptGenerator.ts  # Claude: video script
│   │   ├── imageGenerator.ts   # Replicate: scene images
│   │   ├── tts.ts              # ElevenLabs + Sarvam TTS
│   │   ├── musicSelector.ts    # Music matching + volume ducking
│   │   └── animationGenerator.ts # Claude: Remotion code
│   ├── storage/r2.ts           # Cloudflare R2 operations
│   ├── queue/
│   │   ├── client.ts           # Upstash Redis connection
│   │   ├── queues.ts           # Queue definitions
│   │   └── producer.ts         # Job enqueue helpers
│   ├── billing/
│   │   ├── stripe.ts           # Stripe client & helpers
│   │   ├── razorpay.ts         # Razorpay client & helpers
│   │   └── credits.ts          # Credit debit/credit
│   ├── remotion/lambda.ts      # AWS Lambda render trigger
│   └── email/
│       ├── send.ts             # Resend email sender
│       └── templates.tsx       # React email templates
│
├── components/
│   ├── ui/                     # Shadcn UI primitives
│   ├── dashboard/              # Dashboard-specific components
│   └── providers/trpc-provider.tsx
│
└── workers/
    ├── pipelineOrchestrator.ts # Main BullMQ worker
    └── index.ts                # Worker process entrypoint

remotion/
├── Root.tsx                    # Remotion root
├── compositions/               # 10 video composition templates
└── types.ts                    # Shared Remotion types
```

---

## Request Lifecycle

### 1. API Request (tRPC)

```
Browser
  └── tRPC client (React Query)
        └── POST /api/trpc/{procedure}
              └── tRPC handler (Next.js route)
                    └── Context creation (auth check via Clerk, DB client)
                          └── Router procedure
                                ├── Zod input validation
                                ├── Business logic
                                └── Drizzle ORM → Neon PostgreSQL
```

### 2. Video Generation Request

```
User submits "Generate Video"
  └── tRPC: videos.generate
        ├── Deduct credits (DB transaction)
        ├── Create video record (status: "generating")
        └── Enqueue job → BullMQ "video-pipeline" queue

BullMQ Worker (pipelineOrchestrator.ts):
  ├── Step 1: scriptGenerator.ts → Claude API → structured JSON script
  ├── Step 2a (parallel): imageGenerator.ts → Replicate Flux → R2 upload
  ├── Step 2b (parallel): tts.ts → ElevenLabs/Sarvam → R2 upload
  ├── Step 3: musicSelector.ts → match mood → select track
  ├── Step 4: animationGenerator.ts → Claude → Remotion JSX code
  ├── Step 5: lambda.ts → Remotion Lambda render → S3 composition → AWS Lambda
  ├── Step 6: Poll render progress (every 5 sec, max 10 min)
  └── Step 7: Update video record (status: "completed", videoUrl, thumbnailUrl)
```

### 3. Webhook Processing

```
External service (Clerk/Stripe/Razorpay)
  └── POST /api/webhooks/{service}
        ├── Signature verification (Svix/Stripe SDK/Razorpay HMAC)
        └── Event handlers:
              Clerk: user.created → insert users row, assign free plan
              Stripe: customer.subscription.created → update plan
              Stripe: invoice.paid → grant monthly credits
              Razorpay: payment.captured → grant credits
```

---

## Authentication & Authorization

- **Clerk** handles all auth (sign-up, sign-in, session management, social OAuth)
- **Middleware** (`src/middleware.ts`) protects all `/dashboard/*` routes
- **tRPC context** (`context.ts`) extracts `clerkUserId` from session
- **`protectedProcedure`** in tRPC throws `UNAUTHORIZED` if no session
- User records are synced from Clerk → Neon via the `/api/webhooks/clerk` webhook

---

## Credit System Architecture

Credits are the consumption unit for video generation:

```
creditTransactions table (append-only ledger):
  - amount > 0: credits added (subscription grant, purchase, refund)
  - amount < 0: credits consumed (video render, re-render, AI image)

users.creditsBalance = SUM(creditTransactions.amount) for that user
```

**Credit deduction** happens inside a DB transaction before job enqueue, ensuring atomicity.

**Credit costs (from `credits.ts`):**
| Action | Cost |
|---|---|
| Standard video | 10 credits |
| Premium video | 25 credits |
| Long-to-short clip | 15 credits |
| Voice cloning | 20 credits |
| AI image | 1 credit |
| Re-render | 3 credits |

---

## Video Rendering Pipeline (Detail)

```
animationGenerator.ts
  └── Claude generates Remotion JSX component code from:
        - script scenes (narration, visual description, duration)
        - TTS audio URLs (per scene)
        - Image URLs (per scene)
        - Music URL + volume ducking keyframes
        - Aspect ratio + resolution

lambda.ts
  └── uploadCompositionToS3(code)     → S3 bucket
  └── renderMediaOnLambda({
        functionName, region, serveUrl,
        inputProps: { scenes, audioUrls, imageUrls, ... }
      })                              → AWS Lambda render
  └── pollRenderProgress(renderId)    → check every 5 sec
  └── Download output + upload to R2  → final.mp4
```

---

## Remotion Compositions

Each template in `remotion/compositions/` is a React component that:
1. Accepts `inputProps` (scenes, assets, config)
2. Uses `<Sequence>` to time-layer scenes
3. Renders `<Img>` (Remotion asset), `<Audio>` for TTS + music
4. Animates captions using `useCurrentFrame()` + word timestamps
5. Applies Ken Burns zoom effects via `interpolate()`

**Available templates:**

| Template | Best For |
|---|---|
| `FacelessYT` | YouTube Shorts, narration-based |
| `QuoteVideo` | Quote overlays with text animations |
| `Listicle` | Numbered list format content |
| `ProductDemo` | Product showcase, e-commerce |
| `Motivational` | Inspirational content |
| `Educational` | Explainer / tutorial |
| `RedditStory` | Story narration format |
| `News` | News-format layout |
| `BeforeAfter` | Comparison / transformation |
| `Tutorial` | Step-by-step how-to |

---

## Data Flow Diagram

```
 ┌─────────┐     tRPC     ┌──────────────┐    Drizzle    ┌──────────┐
 │ Browser │◄────────────►│  Next.js API │◄─────────────►│  Neon DB │
 └─────────┘              └──────┬───────┘               └──────────┘
                                 │ enqueue
                          ┌──────▼───────┐
                          │   BullMQ /   │
                          │ Upstash Redis│
                          └──────┬───────┘
                                 │ dequeue
                     ┌───────────▼──────────┐
                     │  Pipeline Orchestrator│
                     │      (Worker)        │
                     └──┬────────────────┬──┘
                        │                │
               ┌────────▼───┐      ┌─────▼──────┐
               │ AI Services│      │  Cloudflare│
               │ Claude     │      │     R2     │
               │ Replicate  │      │  (Storage) │
               │ ElevenLabs │      └─────▲──────┘
               │ Sarvam     │            │ upload final
               └────────────┘      ┌─────┴──────┐
                                   │ AWS Lambda  │
                                   │ (Remotion)  │
                                   └────────────┘
```
