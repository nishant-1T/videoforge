import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";

const DEV_MODE = !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// ─── Dev mock data ────────────────────────────────────────────────────────────
const DEV_PLANS = [
  { id: "00000000-0000-0000-0000-000000000010", name: "free", priceUsd: "0", priceInr: "0", monthlyVideoLimit: 3, monthlyCredits: 30, maxVideoDurationSec: 30, maxResolution: "720p", features: {}, isActive: true, createdAt: new Date(), displayPrice: "Free", currency: "INR" },
  { id: "00000000-0000-0000-0000-000000000011", name: "starter", priceUsd: "5.99", priceInr: "499", monthlyVideoLimit: 30, monthlyCredits: 300, maxVideoDurationSec: 60, maxResolution: "1080p", features: {}, isActive: true, createdAt: new Date(), displayPrice: "₹499/mo", currency: "INR" },
  { id: "00000000-0000-0000-0000-000000000012", name: "pro", priceUsd: "17.99", priceInr: "1499", monthlyVideoLimit: 100, monthlyCredits: 1000, maxVideoDurationSec: 90, maxResolution: "4K", features: { brandKit: true, apiAccess: true }, isActive: true, createdAt: new Date(), displayPrice: "₹1499/mo", currency: "INR" },
];

const DEV_USAGE = {
  creditsBalance: 100,
  planCredits: 30,
  planName: "free",
  subscriptionStatus: "free",
  currentPeriodEnd: null,
  videosThisMonth: 0,
  currentPlan: null,
  recentTransactions: [],
  currency: "INR",
};

// ─── Router ───────────────────────────────────────────────────────────────────
export const billingRouter = createTRPCRouter({
  getPlans: publicProcedure.query(async ({ ctx }) => {
    if (DEV_MODE) return DEV_PLANS;

    const { plans } = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const currency = ctx.user?.currency ?? "INR";
    const allPlans = await ctx.db.select().from(plans).where(eq(plans.isActive, true));
    return allPlans.map((plan) => ({
      ...plan,
      displayPrice: currency === "INR" ? `₹${plan.priceInr}/mo` : `$${plan.priceUsd}/mo`,
      currency,
    }));
  }),

  getUsage: protectedProcedure.query(async ({ ctx }) => {
    if (DEV_MODE) return DEV_USAGE;

    const { plans, creditTransactions } = await import("@/lib/db/schema");
    const { eq, desc } = await import("drizzle-orm");
    const { user, db } = ctx;

    const recentTransactions = await db
      .select().from(creditTransactions)
      .where(eq(creditTransactions.userId, user.id))
      .orderBy(desc(creditTransactions.createdAt)).limit(20);

    const [currentPlan] = user.planId
      ? await db.select().from(plans).where(eq(plans.id, user.planId)).limit(1)
      : [null];

    return {
      creditsBalance: user.creditsBalance ?? 0,
      planCredits: currentPlan?.monthlyCredits ?? 30,
      planName: currentPlan?.name ?? "free",
      subscriptionStatus: user.subscriptionStatus,
      currentPeriodEnd: user.currentPeriodEnd,
      videosThisMonth: recentTransactions.filter((t) => t.type === "video_render" && t.amount < 0).length,
      currentPlan,
      recentTransactions,
      currency: user.currency,
    };
  }),

  // ── Payment mutations disabled in dev ──────────────────────────────────────
  createStripeCheckout: protectedProcedure
    .input(z.object({ planName: z.enum(["starter", "pro", "business"]), isAnnual: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      if (DEV_MODE) throw new TRPCError({ code: "BAD_REQUEST", message: "Stripe payments disabled in dev mode." });

      const { createStripeCheckoutSession } = await import("@/lib/billing/stripe");
      const session = await createStripeCheckoutSession({ userId: ctx.user.id, userEmail: ctx.user.email, planName: input.planName, isAnnual: input.isAnnual });
      return { url: session.url };
    }),

  createRazorpayOrder: protectedProcedure
    .input(z.object({ planName: z.enum(["starter", "pro", "business"]), isAnnual: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      if (DEV_MODE) throw new TRPCError({ code: "BAD_REQUEST", message: "Razorpay payments disabled in dev mode." });

      const { createRazorpayOrder } = await import("@/lib/billing/razorpay");
      const order = await createRazorpayOrder({ userId: ctx.user.id, planName: input.planName, isAnnual: input.isAnnual });
      return { orderId: order.id, amount: order.amount, currency: order.currency, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID };
    }),

  purchaseCredits: protectedProcedure
    .input(z.object({ packName: z.enum(["starter", "value", "pro", "bulk"]), paymentMethod: z.enum(["stripe", "razorpay"]) }))
    .mutation(async ({ ctx, input }) => {
      if (DEV_MODE) throw new TRPCError({ code: "BAD_REQUEST", message: "Credit purchases disabled in dev mode." });

      const creditPacks = {
        starter: { credits: 50, priceUsd: 500, priceInr: 19900 },
        value: { credits: 250, priceUsd: 1900, priceInr: 79900 },
        pro: { credits: 750, priceUsd: 4900, priceInr: 199900 },
        bulk: { credits: 1800, priceUsd: 9900, priceInr: 399900 },
      };
      const pack = creditPacks[input.packName];
      if (input.paymentMethod === "stripe") {
        const { createCreditPackCheckout } = await import("@/lib/billing/stripe");
        const session = await createCreditPackCheckout({ userId: ctx.user.id, userEmail: ctx.user.email, packName: input.packName, credits: pack.credits, amountCents: pack.priceUsd });
        return { type: "stripe", url: session.url };
      } else {
        const { createRazorpayOrder } = await import("@/lib/billing/razorpay");
        const order = await createRazorpayOrder({ userId: ctx.user.id, planName: input.packName as "starter", isAnnual: false, amountPaise: pack.priceInr, metadata: { type: "credit_pack", credits: pack.credits } });
        return { type: "razorpay", orderId: order.id, amount: order.amount, currency: order.currency, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID };
      }
    }),

  getInvoices: protectedProcedure.query(async ({ ctx }) => {
    if (DEV_MODE) return { invoices: [] };
    if (!ctx.user.stripeCustomerId) return { invoices: [] };
    try {
      const { getCustomerInvoices } = await import("@/lib/billing/stripe");
      const invoices = await getCustomerInvoices(ctx.user.stripeCustomerId);
      return { invoices };
    } catch { return { invoices: [] }; }
  }),
});
