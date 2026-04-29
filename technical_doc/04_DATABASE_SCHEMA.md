# VideoForge AI — Database Schema

**ORM:** Drizzle ORM
**Database:** Neon Serverless PostgreSQL
**Config:** `drizzle.config.ts`
**Schema file:** `src/lib/db/schema.ts`

---

## Tables Overview

| Table | Rows Est. | Purpose |
|---|---|---|
| `plans` | ~4 | Subscription plan definitions |
| `users` | many | Application users (synced from Clerk) |
| `creditTransactions` | many | Append-only credit ledger |
| `templates` | ~10 | Video template metadata |
| `musicTracks` | ~50+ | Background music library |
| `videos` | many | Generated video records |
| `videoAssets` | many | Per-scene assets (images, audio) |
| `brandKits` | many | User brand customization |
| `serviceOrders` | many | Managed service orders |
| `clipJobs` | many | Long-to-short clipping jobs |
| `userAssets` | many | User-uploaded files |

---

## Table Definitions

### `plans`

Subscription tier definitions.

| Column | Type | Notes |
|---|---|---|
| `id` | varchar PK | e.g., `free`, `starter`, `pro`, `business` |
| `name` | varchar | Display name |
| `priceUsd` | integer | Price in USD cents |
| `priceInr` | integer | Price in INR paise |
| `monthlyVideoLimit` | integer | Max videos/month |
| `monthlyCredits` | integer | Credits granted monthly |
| `maxVideoDurationSec` | integer | Max render duration |
| `maxResolution` | varchar | e.g., `1080p`, `4k` |
| `features` | jsonb | Feature flags (see below) |
| `isActive` | boolean | Whether plan is available |

**Features JSON shape:**
```json
{
  "voiceCloning": false,
  "brandKit": false,
  "longToShort": false,
  "apiAccess": false,
  "batchGeneration": false,
  "directPublishing": false,
  "teamSeats": 1
}
```

---

### `users`

One row per registered user. Synced from Clerk via webhook.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | Internal ID |
| `clerkId` | varchar UNIQUE | Clerk user ID |
| `email` | varchar UNIQUE | User email |
| `name` | varchar | Display name |
| `avatarUrl` | varchar | Profile picture URL |
| `phone` | varchar | Phone number |
| `countryCode` | varchar | ISO country code |
| `currency` | enum | `USD` or `INR` |
| `planId` | varchar FK → plans | Current subscription plan |
| `creditsBalance` | integer | Current credit balance |
| `subscriptionStatus` | enum | `active`, `canceled`, `past_due`, `trialing` |
| `stripeCustomerId` | varchar | Stripe customer ID |
| `razorpayCustomerId` | varchar | Razorpay customer ID |
| `subscriptionId` | varchar | Active subscription ID |
| `currentPeriodEnd` | timestamp | Subscription renewal date |
| `onboardingCompleted` | boolean | Whether onboarding was completed |
| `preferredLanguage` | varchar | Default TTS language |

**Indexes:** `clerkId` (unique), `email` (unique), `planId`

---

### `creditTransactions`

Append-only ledger. Every credit change is a row. Balance = SUM of amounts.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `userId` | uuid FK → users | |
| `amount` | integer | Positive = add, negative = consume |
| `type` | enum | `subscription_grant`, `purchase`, `video_render`, `refund` |
| `description` | varchar | Human-readable reason |
| `videoId` | uuid FK → videos nullable | Associated video if applicable |
| `paymentId` | varchar | Stripe/Razorpay payment ID |
| `createdAt` | timestamp | |

**Index:** `userId`

---

### `templates`

Pre-built Remotion composition templates.

| Column | Type | Notes |
|---|---|---|
| `id` | varchar PK | e.g., `faceless-yt`, `quote-video` |
| `name` | varchar | Display name |
| `description` | text | Template description |
| `category` | enum | `faceless_yt`, `product_demo`, `motivational`, `educational`, `listicle`, `quote`, `reddit_story`, `news`, `before_after`, `tutorial` |
| `thumbnailUrl` | varchar | Preview thumbnail |
| `previewVideoUrl` | varchar | Short preview clip |
| `remotionComponentName` | varchar | Matches component in `remotion/compositions/` |
| `defaultProps` | jsonb | Default configuration values |
| `supportedAspectRatios` | jsonb | Array: `["9:16", "1:1", "16:9"]` |
| `isPremium` | boolean | Requires paid plan |
| `usageCount` | integer | Usage analytics counter |
| `isActive` | boolean | Visible to users |

---

### `musicTracks`

Background music library.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `title` | varchar | Track title |
| `artist` | varchar | Artist name |
| `mood` | enum | `upbeat`, `calm`, `dramatic`, `motivational`, `sad`, `energetic`, `ambient` |
| `genre` | varchar | Music genre |
| `durationSec` | integer | Track length |
| `bpm` | integer | Beats per minute |
| `url` | varchar | Audio file URL |
| `isPremium` | boolean | Requires paid plan |
| `licenseType` | varchar | `royalty_free` |
| `isActive` | boolean | Available for selection |

---

### `videos`

Core record for each generated video.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `userId` | uuid FK → users | Owner |
| `title` | varchar | Video title |
| `prompt` | text | Original user prompt |
| `script` | jsonb | Structured script (scenes array) |
| `templateId` | varchar FK → templates | Selected template |
| `status` | enum | `draft`, `generating`, `rendering`, `completed`, `failed` |
| `aspectRatio` | enum | `9:16`, `1:1`, `16:9` |
| `resolution` | varchar | `720p`, `1080p`, `4k` |
| `durationSec` | integer | Final video duration |
| `voiceId` | varchar | ElevenLabs voice ID |
| `language` | varchar | TTS language code |
| `musicTrackId` | uuid FK → musicTracks | Selected music |
| `remotionCompositionId` | varchar | Remotion composition name |
| `remotionInputProps` | jsonb | Props passed to Remotion render |
| `renderId` | varchar | Remotion Lambda render job ID |
| `videoUrl` | varchar | Final MP4 URL (Cloudflare R2) |
| `thumbnailUrl` | varchar | Thumbnail URL |
| `storageKey` | varchar | R2 object key |
| `fileSizeBytes` | integer | Final file size |
| `creditsUsed` | integer | Credits consumed |
| `errorMessage` | text | Failure reason (if failed) |
| `metadata` | jsonb | Additional metadata |
| `isDeleted` | boolean | Soft delete flag |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |

**Indexes:** `userId`, `status`

---

### `videoAssets`

Per-scene generated assets linked to a video.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `videoId` | uuid FK → videos | |
| `sceneIndex` | integer | Scene position (0-based) |
| `assetType` | enum | `image`, `audio`, `music`, `stock_video` |
| `source` | enum | `flux`, `elevenlabs`, `sarvam`, `pexels`, `uploaded` |
| `storageKey` | varchar | R2 object key |
| `url` | varchar | Public CDN URL |
| `durationMs` | integer | Audio duration in milliseconds |
| `metadata` | jsonb | Word timestamps, prompt used, model version |

**Index:** `videoId`

---

### `brandKits`

User-defined branding customization (Phase 2).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `userId` | uuid FK → users | |
| `name` | varchar | Kit name |
| `primaryColor` | varchar | Hex color |
| `secondaryColor` | varchar | Hex color |
| `fontFamily` | varchar | Google Font name |
| `logoUrl` | varchar | Logo image URL |
| `introVideoUrl` | varchar | Intro clip URL |
| `outroVideoUrl` | varchar | Outro clip URL |
| `watermarkUrl` | varchar | Watermark image URL |
| `isDefault` | boolean | Default kit for this user |

---

### `serviceOrders`

Managed video creation service orders (Phase 2 feature).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `userId` | uuid FK → users | Customer |
| `brief` | text | Video brief/requirements |
| `status` | enum | `pending`, `in_progress`, `review`, `revision`, `completed`, `cancelled` |
| `assignedTo` | uuid FK → users | Internal team member |
| `videoIds` | jsonb | Array of video IDs in this order |
| `packageType` | enum | `single`, `monthly_10`, `monthly_30` |
| `priceUsd` | integer | Price in USD cents |
| `priceInr` | integer | Price in INR paise |
| `revisionCount` | integer | Revisions used |
| `maxRevisions` | integer | Revision limit |
| `dueDate` | timestamp | Delivery deadline |
| `completedAt` | timestamp | |

**Indexes:** `userId`, `status`

---

### `clipJobs`

Long-form to short-form clip extraction (Phase 2 feature).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `userId` | uuid FK → users | |
| `sourceVideoUrl` | varchar | Input video URL |
| `sourceVideoKey` | varchar | R2 key of source |
| `sourceDurationSec` | integer | Source video length |
| `transcript` | jsonb | Full transcript with timestamps |
| `status` | enum | `processing`, `completed`, `failed` |
| `clips` | jsonb | Array of extracted clips with `startTime`, `endTime`, `viralityScore`, `title` |
| `creditsUsed` | integer | |
| `errorMessage` | text | |

---

### `userAssets`

User-uploaded files (logos, images, audio, video).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `userId` | uuid FK → users | |
| `name` | varchar | Filename |
| `assetType` | enum | `image`, `video`, `audio`, `logo` |
| `storageKey` | varchar | R2 object key |
| `url` | varchar | Public URL |
| `fileSizeBytes` | integer | |
| `mimeType` | varchar | MIME type |
| `isDeleted` | boolean | Soft delete |

---

## Entity Relationship Summary

```
plans ──< users ──< videos ──< videoAssets
              ├──< creditTransactions
              ├──< brandKits
              ├──< serviceOrders
              ├──< clipJobs
              └──< userAssets

templates ──< videos
musicTracks ──< videos
```
