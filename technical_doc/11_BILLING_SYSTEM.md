# VideoForge AI — Billing System

## Overview

VideoForge uses a dual-payment system:
- **Stripe** for USD payments (global)
- **Razorpay** for INR payments (India)

Users are routed to the appropriate payment processor based on their `currency` preference in the `users` table (set during onboarding based on country detection).

---

## Subscription Plans

| Plan | USD/mo | INR/mo | USD/yr | INR/yr | Credits/mo | Max Duration |
|---|---|---|---|---|---|---|
| Free | — | — | — | — | 30 (one-time) | 60 sec |
| Starter | $4.99 | ₹349 | $47.88 | ₹2,999 | 100 | 3 min |
| Pro | $14.99 | ₹999 | $143.88 | ₹8,999 | 500 | 10 min |
| Business | $49.99 | ₹3,499 | $479.88 | ₹29,999 | 2,000 | 30 min |

---

## Plan Features

| Feature | Free | Starter | Pro | Business |
|---|---|---|---|---|
| Video templates | Basic only | All | All | All |
| Max resolution | 720p | 1080p | 1080p | 4K |
| Brand kit | No | No | Yes | Yes |
| Voice cloning | No | No | Yes | Yes |
| Long-to-short | No | No | Yes | Yes |
| API access | No | No | No | Yes |
| Batch generation | No | No | No | Yes |
| Direct publishing | No | No | No | Yes |
| Team seats | 1 | 1 | 3 | 10 |
| Watermark | Yes | No | No | No |

---

## Credit Packs (Ad-hoc Top-ups)

| Pack | Credits | USD | INR |
|---|---|---|---|
| Starter | 50 | $5 | ₹349 |
| Value | 250 | $19 | ₹1,299 |
| Pro | 700 | $49 | ₹3,299 |
| Bulk | 2,500 | $99 | ₹6,999 |

---

## Credit Costs

| Operation | Credits |
|---|---|
| Standard video (Free/Starter) | 10 |
| Premium video (Pro/Business) | 25 |
| Re-render existing video | 3 |
| AI image (standalone) | 1 |
| Long-to-short clip | 15 |
| Voice cloning setup | 20 |

---

## Stripe Integration

**File:** `src/lib/billing/stripe.ts`

### Checkout Flow

```
User clicks "Upgrade" → billing.createStripeCheckout mutation
  → stripe.checkout.sessions.create({
       customer: stripeCustomerId,
       line_items: [{ price: PRICE_ID }],
       mode: "subscription",
       success_url: /billing?success=true,
       cancel_url: /billing
     })
  → Returns { url } → Redirect user to Stripe hosted checkout
  → User completes payment on Stripe
  → Stripe sends webhook to /api/webhooks/stripe
```

### Webhook Events Handled

| Event | Handler |
|---|---|
| `customer.subscription.created` | Update `users.subscriptionStatus`, `planId`, `subscriptionId`, `currentPeriodEnd` |
| `customer.subscription.updated` | Sync plan status and period end |
| `customer.subscription.deleted` | Revert user to free plan, clear subscriptionId |
| `invoice.paid` | Grant monthly credits based on plan |
| `checkout.session.completed` | Handle credit pack purchase (partial — see pending work) |

### Credit Grant on Invoice Payment

```
invoice.paid webhook received
→ Identify user by stripeCustomerId
→ Look up user's current plan
→ Insert creditTransactions row:
    amount: plan.monthlyCredits
    type: "subscription_grant"
    description: "Monthly credit grant - {plan.name}"
→ Update users.creditsBalance += plan.monthlyCredits
```

---

## Razorpay Integration

**File:** `src/lib/billing/razorpay.ts`

### Order Creation Flow

```
User selects INR plan → billing.createRazorpayOrder mutation
  → razorpay.orders.create({
       amount: price_in_paise,
       currency: "INR",
       receipt: "order_{userId}_{timestamp}"
     })
  → Returns { orderId, amount, currency, keyId }
  → Client-side: Razorpay checkout widget opens with order ID
  → User completes UPI/card/netbanking payment
  → Razorpay sends webhook to /api/webhooks/razorpay
```

### Webhook Events Handled

| Event | Handler |
|---|---|
| `payment.captured` | Grant credits or activate subscription |
| `subscription.activated` | Update user plan |
| `subscription.cancelled` | Revert to free plan |

### Signature Verification

```
HMAC-SHA256(
  razorpay_order_id + "|" + razorpay_payment_id,
  RAZORPAY_KEY_SECRET
)
```

Must match `razorpay_signature` in webhook payload.

---

## Credit Ledger

**File:** `src/lib/billing/credits.ts`

The credit system is an append-only transaction ledger.

### Deducting Credits (Video Generation)

```typescript
// Inside DB transaction:
await db.transaction(async (tx) => {
  // 1. Check balance
  const user = await tx.select().from(users).where(eq(users.id, userId));
  if (user.creditsBalance < cost) {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Insufficient credits" });
  }

  // 2. Deduct
  await tx.update(users)
    .set({ creditsBalance: sql`${users.creditsBalance} - ${cost}` })
    .where(eq(users.id, userId));

  // 3. Record transaction
  await tx.insert(creditTransactions).values({
    userId,
    amount: -cost,
    type: "video_render",
    description: `Video generation: ${videoTitle}`,
    videoId
  });
});
```

### Adding Credits (Subscription Grant or Purchase)

```typescript
await db.transaction(async (tx) => {
  await tx.update(users)
    .set({ creditsBalance: sql`${users.creditsBalance} + ${amount}` })
    .where(eq(users.id, userId));

  await tx.insert(creditTransactions).values({
    userId,
    amount: +amount,
    type: transactionType,
    description,
    paymentId
  });
});
```

---

## Free Plan Onboarding

When a new user is created via Clerk webhook:

```
Clerk user.created event received
→ Insert users row (planId: "free", creditsBalance: 0)
→ Insert creditTransactions row:
    amount: +30
    type: "subscription_grant"
    description: "Welcome bonus credits"
→ Update users.creditsBalance = 30
```

---

## Invoice History

Stripe invoices are fetched via the Stripe API (not stored in DB):

```
billing.getInvoices → stripe.invoices.list({ customer: stripeCustomerId })
→ Returns: [{
    id, number, amount_paid, currency,
    status, period_start, period_end,
    invoice_pdf (URL)
  }]
```

---

## Currency Detection

During onboarding (or sign-up), user currency preference is set:

1. If `X-Country` header or IP geolocation → India → `currency: "INR"`
2. Otherwise → `currency: "USD"`
3. Stored in `users.currency`
4. All billing UI and API calls use this to select Stripe vs. Razorpay

`NEXT_PUBLIC_RAZORPAY_KEY_ID` is exposed client-side for the Razorpay widget initialization.
