import Stripe from "stripe";

let _stripe: Stripe | undefined;

export function getStripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

// Lazy proxy so `stripe.webhooks.constructEvent(...)` works without eager init
export const stripe = new Proxy({} as Stripe, {
  get(_, prop: string | symbol) {
    const client = getStripe();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? (value as Function).bind(client) : value;
  },
});

const PLAN_PRICE_IDS: Record<string, { monthly: string; annual: string }> = {
  starter: {
    monthly: process.env.STRIPE_STARTER_MONTHLY_PRICE_ID ?? "",
    annual: process.env.STRIPE_STARTER_ANNUAL_PRICE_ID ?? "",
  },
  pro: {
    monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID ?? "",
    annual: process.env.STRIPE_PRO_ANNUAL_PRICE_ID ?? "",
  },
  business: {
    monthly: process.env.STRIPE_BUSINESS_MONTHLY_PRICE_ID ?? "",
    annual: process.env.STRIPE_BUSINESS_ANNUAL_PRICE_ID ?? "",
  },
};

export async function createStripeCheckoutSession({
  userId,
  userEmail,
  planName,
  isAnnual,
}: {
  userId: string;
  userEmail: string;
  planName: string;
  isAnnual: boolean;
}) {
  const priceId = PLAN_PRICE_IDS[planName]?.[isAnnual ? "annual" : "monthly"];

  if (!priceId) {
    throw new Error(`No Stripe price ID configured for plan: ${planName}`);
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    customer_email: userEmail,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?cancelled=true`,
    metadata: { userId, planName },
    subscription_data: { metadata: { userId, planName } },
  });

  return session;
}

export async function createCreditPackCheckout({
  userId,
  userEmail,
  packName,
  credits,
  amountCents,
}: {
  userId: string;
  userEmail: string;
  packName: string;
  credits: number;
  amountCents: number;
}) {
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: userEmail,
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `VideoForge AI Credits — ${packName} Pack`,
            description: `${credits} video generation credits`,
          },
          unit_amount: amountCents,
        },
        quantity: 1,
      },
    ],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?credits_success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
    metadata: { userId, type: "credit_pack", packName, credits: String(credits) },
  });

  return session;
}

export async function getCustomerInvoices(customerId: string) {
  const invoices = await getStripe().invoices.list({
    customer: customerId,
    limit: 12,
  });

  return invoices.data.map((inv) => ({
    id: inv.id,
    amount: inv.amount_paid / 100,
    currency: inv.currency.toUpperCase(),
    status: inv.status,
    date: new Date(inv.created * 1000).toISOString(),
    url: inv.hosted_invoice_url,
  }));
}

export async function cancelSubscription(subscriptionId: string) {
  return getStripe().subscriptions.cancel(subscriptionId);
}
