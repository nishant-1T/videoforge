import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { users, plans } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { verifyRazorpayWebhookSignature } from "@/lib/billing/razorpay";
import { addCredits } from "@/lib/billing/credits";

interface RazorpaySubscriptionEvent {
  entity: string;
  account_id: string;
  event: string;
  contains: string[];
  payload: {
    subscription?: {
      entity: {
        id: string;
        plan_id: string;
        status: string;
        current_end: number;
        notes?: Record<string, string>;
      };
    };
    payment?: {
      entity: {
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        status: string;
        description?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

const RAZORPAY_PLAN_MAP: Record<string, string> = {
  [process.env.RAZORPAY_STARTER_PLAN_ID ?? ""]: "starter",
  [process.env.RAZORPAY_PRO_PLAN_ID ?? ""]:     "pro",
  [process.env.RAZORPAY_BUSINESS_PLAN_ID ?? ""]: "business",
};

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = await headers();
  const signature = headersList.get("x-razorpay-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing x-razorpay-signature" }, { status: 400 });
  }

  const isValid = verifyRazorpayWebhookSignature(body, signature);

  if (!isValid) {
    console.error("Razorpay webhook signature verification failed");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: RazorpaySubscriptionEvent;
  try {
    event = JSON.parse(body) as RazorpaySubscriptionEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    switch (event.event) {
      case "subscription.activated":
      case "subscription.updated": {
        const sub = event.payload.subscription?.entity;
        if (!sub) break;

        const planName = RAZORPAY_PLAN_MAP[sub.plan_id];
        if (!planName) break;

        const userId = sub.notes?.userId;
        if (!userId) break;

        const plan = await db.query.plans.findFirst({
          where: eq(plans.name, planName),
        });
        if (!plan) break;

        await db
          .update(users)
          .set({
            planId: plan.id,
            subscriptionStatus: "active",
            subscriptionId: sub.id,
            currentPeriodEnd: new Date(sub.current_end * 1000),
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));

        break;
      }

      case "subscription.charged": {
        const sub = event.payload.subscription?.entity;
        if (!sub) break;

        const userId = sub.notes?.userId;
        if (!userId) break;

        const planName = RAZORPAY_PLAN_MAP[sub.plan_id];
        if (!planName) break;

        const plan = await db.query.plans.findFirst({
          where: eq(plans.name, planName),
        });
        if (!plan) break;

        await addCredits(
          userId,
          plan.monthlyCredits ?? 0,
          "monthly_grant",
          `Monthly ${plan.name} plan credits`,
          event.payload.payment?.entity.id
        );

        await db
          .update(users)
          .set({
            currentPeriodEnd: new Date(sub.current_end * 1000),
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));

        break;
      }

      case "subscription.cancelled":
      case "subscription.expired": {
        const sub = event.payload.subscription?.entity;
        if (!sub) break;

        const userId = sub.notes?.userId;
        if (!userId) break;

        const freePlan = await db.query.plans.findFirst({
          where: eq(plans.name, "free"),
        });
        if (!freePlan) break;

        await db
          .update(users)
          .set({
            planId: freePlan.id,
            subscriptionStatus: event.event === "subscription.cancelled" ? "canceled" : "expired",
            subscriptionId: null,
            currentPeriodEnd: null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));

        break;
      }

      case "payment.captured": {
        const payment = event.payload.payment?.entity;
        if (!payment) break;

        const notes = payment.notes;
        if (notes?.type === "credit_pack" && notes.userId) {
          const credits = parseInt(notes.credits ?? "0", 10);
          if (credits > 0) {
            await addCredits(
              notes.userId,
              credits,
              "purchase",
              `Credit pack purchase (${credits} credits)`,
              payment.id
            );
          }
        }

        break;
      }

      default:
        break;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error processing Razorpay event ${event.event}:`, message);
    return NextResponse.json({ error: "Internal processing error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
