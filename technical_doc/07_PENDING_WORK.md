# VideoForge AI — Pending Work & Known Issues

This document lists incomplete implementations, known bugs, missing integrations, and technical debt identified in the current codebase.

---

## Critical / Blocking Issues

### 1. Incomplete Lambda Render Polling (`src/lib/remotion/lambda.ts`)

**Status:** Partially implemented
**Impact:** Videos may get stuck in `rendering` status

The `pollRenderProgress` function is missing its completion/finalization logic. After the render completes on AWS Lambda, the code to:
- Download the rendered MP4
- Upload to Cloudflare R2
- Update the video record in DB

...is not fully wired up in the last ~50 lines of the file.

**Fix needed:** Complete the render finalization flow — detect `done` status, transfer file from Lambda S3 output to R2, update `videos` row with `videoUrl`, `thumbnailUrl`, `fileSizeBytes`, `status: "completed"`.

---

### 2. Stripe Webhook Credit Pack Handling (`src/app/api/webhooks/stripe/route.ts`)

**Status:** Incomplete
**Impact:** Credit pack purchases via Stripe may not credit user accounts

The `checkout.session.completed` handler for one-time credit pack purchases is not fully implemented. Subscription-related events work, but ad-hoc credit top-ups require additional logic to:
- Identify the purchased pack by `metadata.packId`
- Map pack to credit amount
- Insert `creditTransactions` row
- Update `users.creditsBalance`

---

### 3. Animation Generator Error Handling (`src/lib/ai/animationGenerator.ts`)

**Status:** Incomplete error handling
**Impact:** Silent failures — no error logged or surfaced to user

The last ~50 lines of `animationGenerator.ts` are cut off. Error conditions when Claude returns malformed code or the code fails validation are not handled. Errors should be caught, logged to Sentry, and the video status should be set to `"failed"` with an appropriate `errorMessage`.

---

## Missing Email Notifications

**Status:** Infrastructure ready, triggers missing
**Files:** `src/lib/email/send.ts`, `src/lib/email/templates.tsx`

The email system (Resend + React Email) is built but never called. The following events should trigger emails but currently don't:

| Event | Expected Email |
|---|---|
| User signs up | Welcome email with free credits info |
| Video generation completes | "Your video is ready" with download link |
| Video generation fails | Failure notification with retry prompt |
| Subscription payment succeeds | Payment receipt + credits granted |
| Subscription payment fails | Failed payment warning |
| Credits running low (< 10) | Low credits alert |
| Plan upgrade confirmed | Upgrade confirmation |

---

## Phase 2 Features (DB Exists, No API/UI)

### Long-to-Short Video Clipping

**DB table:** `clipJobs` (fully defined)
**Missing:**
- tRPC router endpoint (`ai.createClipJob`)
- Worker to process clip jobs (transcription → virality scoring → clip extraction)
- UI to upload source video and view extracted clips
- Integration with video transcription service (Whisper or similar)
- Virality scoring algorithm
- Clip assembly using ffmpeg or Remotion

**Required for:** Pro and Business plan users

---

### Brand Kit Management

**DB table:** `brandKits` (fully defined)
**Missing:**
- tRPC router (`brandKits.*` — create, update, list, delete, setDefault)
- UI pages for brand kit management
- Integration of brand kit assets into Remotion compositions (logo overlay, custom colors, intro/outro clips)
- Watermark rendering in final video

**Required for:** Pro plan feature gate

---

### Managed Service Orders

**DB table:** `serviceOrders` (fully defined)
**Missing:**
- Customer-facing order creation flow
- Internal admin panel for order management and assignment
- Revision request workflow
- tRPC routes for order CRUD
- Status notification emails
- Integration with video records

---

## Missing Platform Features

### Rate Limiting

**Status:** Not implemented
**Risk:** API abuse, runaway credit consumption, cost overruns

No rate limiting on:
- Video generation endpoint (potential abuse)
- AI endpoints (script generation, hooks)
- Asset upload endpoint

**Recommended:** Implement per-user rate limits using Upstash Redis (`@upstash/ratelimit`).

---

### Direct Social Publishing

**DB schema field:** `features.directPublishing` (exists in plan features)
**Status:** Not started
**Missing:**
- OAuth flows for YouTube, TikTok, Instagram
- Publishing API integrations
- Scheduling UI
- Published status tracking in `videos` table

---

### Batch Video Generation

**DB schema field:** `features.batchGeneration` (exists in plan features)
**Status:** Not started
**Missing:**
- Batch job API endpoint
- UI for uploading batch of prompts (CSV/JSON)
- Bulk credit deduction
- Aggregate progress tracking

---

### Developer REST API / API Keys

**DB schema field:** `features.apiAccess` (exists in plan features)
**Status:** Not started
**Missing:**
- API key generation and management
- API key DB table
- REST API routes (separate from tRPC)
- Rate limiting per API key
- Documentation
- SDK (optional)

---

### Voice Cloning

**DB schema field:** `features.voiceCloning` (exists in plan features)
**Status:** Not started
**Missing:**
- ElevenLabs voice cloning API integration
- Voice sample upload + cloning endpoint
- Cloned voice selection in create wizard
- Cloned voice storage and management

---

## Technical Debt

### No Tests

**Status:** Zero test files found in codebase
**Risk:** Regressions during feature development

Missing:
- Unit tests for `src/lib/` (billing, credits, AI helpers)
- Integration tests for tRPC routers
- End-to-end tests for the video creation flow
- Worker pipeline tests with mocked external services

---

### Logging

**Status:** Only `console.log` / `console.error` used
**Issue:** No structured logging, no searchable logs in production

Recommended:
- Structured logging with Pino or Winston
- Log levels (debug, info, warn, error)
- Request IDs for tracing requests across tRPC + workers
- Integration with a log aggregation service (Axiom, Datadog, Logtail)

---

### No Application-Level Rate Limiting

**Status:** Not implemented
**Risk:** Cost exposure from AI API abuse

Need per-user limits on:
- Videos per hour
- API calls per minute
- Asset uploads per day

---

### Missing Pages

Some routes referenced in middleware are not implemented:
- `/blog` — Marketing blog
- `/features` — Features showcase page
- `/pricing` — Standalone pricing page (currently embedded in landing)

---

### Player Integration Gap

The Remotion Player component is imported as a dependency but not integrated into the dashboard. Users cannot preview a video in-browser after generation — only download.

**Fix:** Embed `<Player>` component in video detail page or in a modal.

---

### Team Seats (Business Plan)

**DB schema field:** `features.teamSeats` (integer, exists)
**Status:** Not implemented
**Missing:**
- Team invitation flow
- Role management (owner, editor, viewer)
- Shared project/video access
- Shared billing under one subscription

---

## Environment Variables Not Validated at Startup

The app will silently fail at runtime if certain environment variables are missing (e.g., `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`).

**Fix:** Add startup validation using Zod `z.object({...}).parse(process.env)` in a `src/lib/env.ts` file and import it at app startup.
