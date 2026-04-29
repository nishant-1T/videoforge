# VideoForge AI — API Reference

All API access is via **tRPC** at `/api/trpc/{router}.{procedure}`.

- `query` procedures: HTTP GET (or POST for tRPC batch)
- `mutation` procedures: HTTP POST
- All protected procedures require a valid Clerk session cookie

---

## Videos Router (`videos.*`)

### `videos.generate` — mutation (protected)

Creates a new video and enqueues the generation pipeline.

**Input:**
```ts
{
  prompt: string,           // User's video description
  templateId: string,       // Template to use
  aspectRatio: "9:16" | "1:1" | "16:9",
  language: string,         // e.g., "en", "hi", "ta"
  voiceId?: string,         // ElevenLabs voice ID (English only)
  musicTrackId?: string,    // Background music selection
  title?: string            // Optional custom title
}
```

**Returns:** `{ videoId: string }`

**Side effects:**
- Deducts credits from user balance (DB transaction)
- Creates `videos` row with `status: "generating"`
- Creates `creditTransactions` row
- Enqueues job to `video-pipeline` BullMQ queue

---

### `videos.list` — query (protected)

Returns paginated list of user's videos.

**Input:**
```ts
{
  page?: number,             // Default: 1
  limit?: number,            // Default: 10, max: 50
  status?: "draft" | "generating" | "rendering" | "completed" | "failed"
}
```

**Returns:**
```ts
{
  videos: Video[],
  totalCount: number,
  hasMore: boolean
}
```

---

### `videos.get` — query (protected)

Fetch a single video with all its assets.

**Input:** `{ id: string }`

**Returns:** `Video & { assets: VideoAsset[] }`

---

### `videos.update` — mutation (protected)

Update video title or Remotion input props.

**Input:**
```ts
{
  id: string,
  title?: string,
  remotionInputProps?: Record<string, unknown>
}
```

---

### `videos.rerender` — mutation (protected)

Re-render a completed or failed video.

**Input:** `{ id: string }`

**Side effects:**
- Deducts 3 re-render credits
- Sets status back to `"rendering"`
- Enqueues new render job

---

### `videos.delete` — mutation (protected)

Soft-delete a video (sets `isDeleted: true`).

**Input:** `{ id: string }`

---

### `videos.getDownloadUrl` — query (protected)

Generate a pre-signed download URL for the final video.

**Input:** `{ id: string }`

**Returns:** `{ url: string, expiresAt: Date }`

---

## Templates Router (`templates.*`)

### `templates.list` — query (public)

List available video templates with optional filtering.

**Input:**
```ts
{
  category?: string,
  aspectRatio?: string,
  isPremium?: boolean
}
```

**Returns:** `Template[]`

---

### `templates.get` — query (public)

Get a single template by ID.

**Input:** `{ id: string }`

**Returns:** `Template`

---

## AI Router (`ai.*`)

### `ai.generateScript` — mutation (protected)

Generate a structured video script from a prompt using Claude.

**Input:**
```ts
{
  prompt: string,
  templateId: string,
  aspectRatio: string,
  language: string,
  durationSec?: number     // Target duration
}
```

**Returns:**
```ts
{
  script: {
    title: string,
    hook: string,
    scenes: Array<{
      index: number,
      narration: string,
      visualDescription: string,
      durationSec: number,
      textOverlay?: string
    }>,
    cta: string,
    mood: string
  }
}
```

---

### `ai.refineScript` — mutation (protected)

Refine an existing script based on user instructions.

**Input:**
```ts
{
  script: Script,           // Existing script object
  instruction: string       // User's refinement instruction
}
```

**Returns:** `{ script: Script }`

---

### `ai.suggestHooks` — mutation (protected)

Generate 5 viral hook options for a video topic.

**Input:**
```ts
{
  prompt: string,
  templateCategory: string
}
```

**Returns:** `{ hooks: string[] }`

---

## Billing Router (`billing.*`)

### `billing.getPlans` — query (public)

List all active subscription plans.

**Returns:** `Plan[]`

---

### `billing.getUsage` — query (protected)

Get user's credit balance and recent transactions.

**Returns:**
```ts
{
  creditsBalance: number,
  plan: Plan,
  transactions: CreditTransaction[],  // Last 20
  videosThisMonth: number,
  subscriptionStatus: string,
  currentPeriodEnd: Date | null
}
```

---

### `billing.createStripeCheckout` — mutation (protected)

Create a Stripe checkout session for a subscription.

**Input:**
```ts
{
  planId: string,
  billingCycle: "monthly" | "annual"
}
```

**Returns:** `{ url: string }` — Stripe checkout URL

---

### `billing.createRazorpayOrder` — mutation (protected)

Create a Razorpay order for INR payment.

**Input:**
```ts
{
  planId: string,
  billingCycle: "monthly" | "annual"
}
```

**Returns:**
```ts
{
  orderId: string,
  amount: number,
  currency: "INR",
  keyId: string
}
```

---

### `billing.purchaseCredits` — mutation (protected)

Buy a credit pack add-on.

**Input:**
```ts
{
  packId: "starter" | "value" | "pro" | "bulk",
  paymentMethod: "stripe" | "razorpay"
}
```

**Returns:** `{ url: string }` (Stripe) or `{ orderId: string, ... }` (Razorpay)

---

### `billing.getInvoices` — query (protected)

List Stripe invoices for the user.

**Returns:** `Invoice[]`

---

## Assets Router (`assets.*`)

### `assets.getUploadUrl` — mutation (protected)

Get a pre-signed URL to upload a file directly to Cloudflare R2.

**Input:**
```ts
{
  filename: string,
  mimeType: string,
  fileSize: number
}
```

**Returns:**
```ts
{
  uploadUrl: string,       // PUT to this URL
  storageKey: string,      // R2 key
  publicUrl: string        // CDN URL after upload
}
```

---

### `assets.create` — mutation (protected)

Register an uploaded asset in the database.

**Input:**
```ts
{
  name: string,
  assetType: "image" | "video" | "audio" | "logo",
  storageKey: string,
  url: string,
  fileSizeBytes: number,
  mimeType: string
}
```

**Returns:** `UserAsset`

---

### `assets.list` — query (protected)

List user's uploaded assets.

**Input:**
```ts
{
  assetType?: string
}
```

**Returns:** `UserAsset[]`

---

### `assets.delete` — mutation (protected)

Soft-delete a user asset.

**Input:** `{ id: string }`

---

## Webhook Endpoints (HTTP, not tRPC)

### `POST /api/webhooks/clerk`

Handles Clerk user lifecycle events. Verified via Svix signature.

| Event | Action |
|---|---|
| `user.created` | Insert `users` row, assign free plan, grant 30 credits |
| `user.updated` | Update name, email, avatarUrl |
| `user.deleted` | Soft-delete user, cancel subscriptions |

---

### `POST /api/webhooks/stripe`

Handles Stripe payment events. Verified via Stripe webhook signature.

| Event | Action |
|---|---|
| `customer.subscription.created` | Update user plan, set subscriptionId |
| `customer.subscription.updated` | Sync plan status & period end |
| `customer.subscription.deleted` | Revert user to free plan |
| `invoice.paid` | Grant monthly credits |
| `checkout.session.completed` | Handle credit pack purchase |

---

### `POST /api/webhooks/razorpay`

Handles Razorpay payment events. Verified via HMAC signature.

| Event | Action |
|---|---|
| `payment.captured` | Grant credits or activate subscription |
| `subscription.activated` | Update user plan |
| `subscription.cancelled` | Revert to free plan |

---

## Error Codes

All tRPC errors follow standard tRPC error codes:

| Code | HTTP | When |
|---|---|---|
| `UNAUTHORIZED` | 401 | No valid session |
| `FORBIDDEN` | 403 | Not resource owner / insufficient plan |
| `NOT_FOUND` | 404 | Resource doesn't exist or soft-deleted |
| `BAD_REQUEST` | 400 | Invalid input (Zod validation failure) |
| `PRECONDITION_FAILED` | 412 | Insufficient credits |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected server error |
