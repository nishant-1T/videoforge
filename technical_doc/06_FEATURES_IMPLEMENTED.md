# VideoForge AI — Implemented Features

This document describes all features that are fully or substantially implemented and functional in the current codebase.

---

## 1. User Authentication & Onboarding

**Files:** `src/app/(auth)/`, `src/middleware.ts`, `src/app/api/webhooks/clerk/route.ts`

- Clerk-powered sign-up and sign-in (email + social OAuth: Google, GitHub, Discord, etc.)
- Protected dashboard routes via Next.js middleware
- New user webhook automatically:
  - Creates a `users` DB row
  - Assigns the Free plan
  - Grants 30 starter credits
- First-time onboarding page at `/onboarding`
- User preferences (preferred language, currency) stored in DB

---

## 2. Video Creation Wizard

**Files:** `src/app/(dashboard)/create/page.tsx`, `src/server/trpc/routers/videos.ts`

Multi-step wizard:
1. **Prompt** — enter video topic
2. **Script review** — view/edit AI-generated script
3. **Settings** — select template, aspect ratio, voice, language, music
4. **Generate** — confirm and enqueue

Supports:
- 9:16 (Shorts/Reels), 1:1 (Square), 16:9 (YouTube landscape)
- Language selection (EN + 10 Indian languages)
- Voice selection (ElevenLabs voices for English)
- Template selection (10+ templates)

---

## 3. AI Script Generation

**Files:** `src/lib/ai/scriptGenerator.ts`, `src/server/trpc/routers/ai.ts`

- Uses **Claude (`claude-opus-4-5`)** to generate structured JSON scripts
- Script includes: title, hook, scenes (narration + visual description + duration), CTA, mood
- Script refinement endpoint — users can provide natural language instructions to revise the script
- Hook suggestion endpoint — generates 5 viral hooks for a given topic

---

## 4. Image Generation (Per Scene)

**Files:** `src/lib/ai/imageGenerator.ts`

- Uses **Replicate Flux** model for each scene's visual
- Prompt construction: scene visual description + "cinematic, 4K" suffix
- Images uploaded to Cloudflare R2 under `videos/{userId}/{videoId}/scene-{n}.jpg`
- Runs in parallel across all scenes during pipeline execution

---

## 5. Text-to-Speech (Multi-language)

**Files:** `src/lib/ai/tts.ts`

**English (ElevenLabs):**
- Model: `eleven_flash_v2_5`
- Word-level timestamp extraction
- Multiple voice selections

**Indian Languages (Sarvam AI):**
- Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia
- Language auto-detected from user preference or explicit selection

Audio files uploaded to R2 under `videos/{userId}/{videoId}/audio-{n}.mp3`

---

## 6. Background Music Selection

**Files:** `src/lib/ai/musicSelector.ts`

- Mood-based matching: script mood → music catalog query
- Supports free and premium tracks
- **Volume ducking**: generates keyframe timeline for automatic music fade during speech
- Volume dips to ~20% when narration is active, returns to ~80% in gaps

---

## 7. Remotion Animation Code Generation

**Files:** `src/lib/ai/animationGenerator.ts`, `remotion/compositions/`

- Claude generates custom Remotion JSX code for each video
- Animation code incorporates:
  - Scene timing (from TTS audio durations)
  - Image URLs (from Replicate)
  - Audio URLs (from TTS)
  - Music URL + volume ducking keyframes
  - Aspect ratio & resolution
- 10 pre-built template compositions in `remotion/compositions/`

**Karaoke captions:** Word-by-word animated captions using ElevenLabs word timestamps + `useCurrentFrame()`

**Visual effects:** Ken Burns zoom/pan via `interpolate()`, fade transitions between scenes

---

## 8. Video Rendering (AWS Lambda)

**Files:** `src/lib/remotion/lambda.ts`

- Remotion Lambda renders final MP4 on AWS Lambda
- Composition uploaded to S3 before render
- Progress polling every 5 seconds (up to 10-minute timeout)
- Final MP4 downloaded and uploaded to Cloudflare R2 (`videos/{userId}/{videoId}/final.mp4`)

---

## 9. BullMQ Job Queue

**Files:** `src/lib/queue/`, `src/workers/pipelineOrchestrator.ts`

4 queues with retry logic:
| Queue | Concurrency | Retries | Backoff |
|---|---|---|---|
| `video-pipeline` | 3 | 3 | 2s |
| `tts` | 3 | 3 | 2s |
| `image-gen` | 3 | 3 | 3s |
| `render` | 2 | 2 | 10s |

Pipeline orchestration steps:
1. Generate script (Claude)
2. Generate TTS + images **in parallel** per scene
3. Select background music
4. Generate animation code (Claude)
5. Trigger Remotion Lambda render
6. Poll until complete
7. Update video record with final URLs and status

---

## 10. Video Dashboard

**Files:** `src/app/(dashboard)/dashboard/page.tsx`, `src/components/dashboard/`

- Paginated video listing with status filters
- Video cards showing thumbnail, title, status, creation date
- Sidebar navigation
- Quick actions: download, re-render, delete
- Status badge showing `generating`, `rendering`, `completed`, `failed`

---

## 11. Template Browser

**Files:** `src/app/(dashboard)/templates/page.tsx`

- Grid view of all templates
- Filter by category and aspect ratio
- Template cards with thumbnail, description, premium badge
- Preview links

---

## 12. Video Editor / Re-render

**Files:** `src/app/(dashboard)/videos/[id]/edit/page.tsx`

- Edit video title
- Modify `remotionInputProps` (advanced)
- Trigger re-render (costs 3 credits)

---

## 13. Billing & Subscription Management

**Files:** `src/app/(dashboard)/billing/page.tsx`, `src/lib/billing/`, `src/server/trpc/routers/billing.ts`

**Stripe (USD):**
- Subscription plans with monthly and annual billing
- Credit pack add-ons ($5, $19, $49, $99)
- Invoice history
- Checkout sessions

**Razorpay (INR):**
- INR-priced subscriptions
- Paise-based calculations
- Signature verification for security

**Plan management:**
- Upgrade/downgrade flows
- Subscription status display (active, canceled, past_due)
- Current period end date
- Monthly credits auto-grant on invoice payment

---

## 14. Credit System

**Files:** `src/lib/billing/credits.ts`, `src/lib/db/schema.ts`

- Append-only ledger in `creditTransactions`
- DB transactions for atomicity (deduct before enqueue)
- Credit balance displayed in UI
- Full transaction history available

**Credit costs:**
| Operation | Cost |
|---|---|
| Standard video | 10 credits |
| Premium video | 25 credits |
| Re-render | 3 credits |
| AI image (standalone) | 1 credit |
| Long-to-short clip | 15 credits |
| Voice cloning | 20 credits |

---

## 15. Cloud Storage (Cloudflare R2)

**Files:** `src/lib/storage/r2.ts`

- Upload, download, delete, existence check
- Pre-signed upload URLs (for client-side uploads)
- Pre-signed download URLs (for secure downloads)
- All AI-generated assets and final videos stored in R2

---

## 16. User Asset Manager

**Files:** `src/server/trpc/routers/assets.ts`

- Upload custom images, logos, audio, video via pre-signed URLs
- Asset library management
- Soft-delete (preserve storage)
- Assets available for use in video creation

---

## 17. Webhook Handlers

**Files:** `src/app/api/webhooks/`

- **Clerk** — user create/update/delete sync
- **Stripe** — subscription lifecycle + invoice-based credit grants
- **Razorpay** — payment capture → credit grants

All verified via cryptographic signatures.

---

## 18. Settings Page

**Files:** `src/app/(dashboard)/settings/page.tsx`

- Update preferred language
- Manage notification preferences
- Account information display

---

## 19. Email Infrastructure (Ready, Not Triggered)

**Files:** `src/lib/email/`

- Resend integration configured
- React email templates built
- `send.ts` helper ready for use
- **Not yet connected** to events (no emails currently sent)
