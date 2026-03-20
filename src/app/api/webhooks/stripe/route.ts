import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/db/client";
import { users, plans } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { addCredits } from "@/lib/billing/credits";
import { getStripe } from "@/lib/billing/stripe";

const PLAN_PRICE_MAP: Record<string, string> = {
  [process.env.STRIPE_STARTER_PRICE_ID!]:  "starter",
  [process.env.STRIPE_PRO_PRICE_ID!]:       "pro",
  [process.env.STRIPE_BUSINESS_PRICE_ID!]:  "business",
};

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = await headers();
  const sig = headersList.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Stripe webhook signature verification failed:", message);
    return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const stripeCustomerId = subscription.customer as string;
        const priceId = subscription.items.data[0]?.price.id;
        const planName = PLAN_PRICE_MAP[priceId] ?? null;

        if (!planName) break;

        const plan = await db.query.plans.findFirst({
          where: eq(plans.name, planName),
        });
        if (!plan) break;

        const sub = subscription as unknown as { current_period_end: number };
        await db
          .update(users)
          .set({
            planId: plan.id,
            subscriptionStatus: subscription.status,
            subscriptionId: subscription.id,
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
            updatedAt: new Date(),
          })
          .where(eq(users.stripeCustomerId, stripeCustomerId));

        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const stripeCustomerId = subscription.customer as string;

        const freePlan = await db.query.plans.findFirst({
          where: eq(plans.name, "free"),
        });
        if (!freePlan) break;

        await db
          .update(users)
          .set({
            planId: freePlan.id,
            subscriptionStatus: "canceled",
            subscriptionId: null,
            currentPeriodEnd: null,
            updatedAt: new Date(),
          })
          .where(eq(users.stripeCustomerId, stripeCustomerId));

        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const stripeCustomerId = invoice.customer as string;

        // Grant monthly credits on subscription renewal
        if (invoice.billing_reason === "subscription_cycle") {
          const user = await db.query.users.findFirst({
            where: eq(users.stripeCustomerId, stripeCustomerId),
          });
          if (!user) break;

          const plan = await db.query.plans.findFirst({
            where: eq(plans.id, user.planId!),
          });
          if (!plan) break;

          await addCredits(
            user.id,
            plan.monthlyCredits ?? 0,
            "monthly_grant",
            `Monthly ${plan.name} plan credits`,
            invoice.id
          );
        }

        // Handle one-time credit pack purchases
        if (invoice.billing_reason === "manual") {
          const lineItems = invoice.lines.data;
          for (const item of lineItems) {
            const price = (item as unknown as { price?: { metadata?: Record<string, string> } }).price ?? null;
            const metadata = price?.metadata;
            if (metadata?.type === "credit_pack") {
              const credits = parseInt(metadata.credits ?? "0", 10);
              const user = await db.query.users.findFirst({
                where: eq(users.stripeCustomerId, stripeCustomerId),
              });
              if (user && credits > 0) {
                await addCredits(
                  user.id,
                  credits,
                  "purchase",
                  `Credit pack purchase (${credits} credits)`,
                  invoice.id
                );
              }
            }
          }
        }

        break;
      }

      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const stripeCustomerId = session.customer as string;

        // Update stripeCustomerId if not already set
        if (stripeCustomerId && session.client_reference_id) {
          await db
            .update(users)
            .set({
              stripeCustomerId,
              updatedAt: new Date(),
            })
            .where(eq(users.id, session.client_reference_id));
        }

        break;
      }

      default:
        break;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error processing Stripe event ${event.type}:`, message);
    return NextResponse.json({ error: "Internal processing error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
