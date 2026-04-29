# VideoForge AI — Technology Stack

## Framework & Runtime

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Framework | Next.js | 16.1.6 | App Router, SSR, API routes |
| Language | TypeScript | 5.x | Full-stack type safety |
| Runtime | Node.js | 18+ | Server runtime |
| React | React | 19.2.3 | UI rendering |

---

## Backend & API

| Technology | Version | Purpose |
|---|---|---|
| tRPC | 11.10.0 | Type-safe RPC API layer (replaces REST) |
| Drizzle ORM | 0.45.1 | Type-safe database query builder |
| Neon Serverless | latest | Serverless PostgreSQL (branching, scale-to-zero) |
| Clerk | 6.38.3 | Authentication, user management, social login |
| Zod | 4.3.6 | Schema validation on all API inputs |

---

## AI & Content Generation

| Technology | Purpose | Notes |
|---|---|---|
| Anthropic Claude (`claude-opus-4-5`) | Script generation, animation code generation, hook suggestions | Main intelligence layer |
| Replicate (Flux model) | Scene image generation | Cinematic 4K quality |
| ElevenLabs (`eleven_flash_v2_5`) | English TTS with word-level timestamps | Karaoke captions |
| Sarvam AI | Indian language TTS (10 languages) | Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia |

---

## Video Rendering

| Technology | Version | Purpose |
|---|---|---|
| Remotion | 4.0.429 | React-based video composition |
| Remotion Lambda | 4.0.429 | Serverless rendering on AWS Lambda |
| Remotion Player | 4.0.429 | In-browser video preview |
| AWS Lambda | — | Render execution environment |
| AWS S3 | — | Remotion composition hosting during render |

---

## Job Queue & Background Processing

| Technology | Version | Purpose |
|---|---|---|
| BullMQ | 5.70.1 | Durable job queue framework |
| Upstash Redis | 5.9.3 | Serverless Redis backing BullMQ |

**Queues:**
- `video-pipeline` — Main orchestration (concurrency: 3)
- `tts` — TTS generation jobs (concurrency: 3, 3 retries)
- `image-gen` — Image generation jobs (concurrency: 3, 3 retries)
- `render` — Lambda render jobs (concurrency: 2, 2 retries)

---

## Storage

| Technology | Purpose |
|---|---|
| Cloudflare R2 | Object storage (S3-compatible) for all generated assets and final videos |
| AWS S3 SDK | Used to access R2 (compatible API) |

**R2 Path Structure:**
```
videos/{userId}/{videoId}/scene-{n}.jpg     # Scene images
videos/{userId}/{videoId}/audio-{n}.mp3     # Scene audio
videos/{userId}/{videoId}/final.mp4         # Final rendered video
videos/{userId}/{videoId}/thumbnail.jpg     # Thumbnail
assets/{userId}/{timestamp}-{filename}       # User-uploaded assets
```

---

## Payments & Billing

| Technology | Version | Purpose |
|---|---|---|
| Stripe SDK | 20.4.0 | Global payments (USD subscriptions + credit packs) |
| Razorpay SDK | 2.9.6 | India payments (INR subscriptions + credit packs) |

---

## UI & Styling

| Technology | Version | Purpose |
|---|---|---|
| Tailwind CSS | 4 | Utility-first CSS |
| Shadcn/ui | latest | Accessible component library (Radix UI primitives) |
| Lucide React | 0.575.0 | Icon set |
| Sonner | 2.0.7 | Toast notifications |

---

## Email

| Technology | Version | Purpose |
|---|---|---|
| Resend | 6.9.2 | Transactional email sending |
| @react-email/components | 1.0.8 | React-based email templates |

---

## Monitoring & Error Tracking

| Technology | Version | Purpose |
|---|---|---|
| Sentry | 10.40.0 | Error tracking and performance monitoring |
| Svix | 1.86.0 | Webhook delivery & signature verification |

---

## State Management

| Approach | Used For |
|---|---|
| TanStack React Query (via tRPC) | Server state, caching, background refetching |
| React `useState` / `useReducer` | Local UI state (form wizard steps, modals) |
| SuperJSON | Serialization of complex types (Date, Map, etc.) through tRPC |

---

## Developer Tooling

| Tool | Purpose |
|---|---|
| `drizzle-kit` | Database migrations & schema push |
| `drizzle-kit studio` | Visual DB browser |
| `@remotion/cli` | Local Remotion preview & testing |
| ESLint | Code linting |
| TypeScript compiler | Type checking |

---

## Infrastructure Overview

```
┌──────────────────────────────────────────────┐
│                 Vercel (Next.js)             │
│   Frontend + tRPC API + Webhook handlers     │
└──────┬───────────────────────────────────────┘
       │
       ├── Neon PostgreSQL (primary database)
       ├── Upstash Redis (job queue / BullMQ)
       ├── Cloudflare R2 (object storage)
       │
       ├── Clerk (auth)
       ├── Stripe / Razorpay (billing)
       ├── Anthropic Claude (AI scripts)
       ├── Replicate Flux (AI images)
       ├── ElevenLabs / Sarvam (TTS)
       ├── Resend (email)
       └── Sentry (monitoring)

BullMQ Workers (long-running Node.js process):
       └── AWS Lambda + S3 (Remotion rendering)
```
