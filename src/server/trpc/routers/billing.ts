import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { plans, users, creditTransactions } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export const billingRouter = createTRPCRouter({
  getPlans: publicProcedure.query(async ({ ctx }) => {
    const currency = ctx.user?.currency ?? "INR";
    const allPlans = await ctx.db.select().from(plans).where(eq(plans.isActive, true));
    return allPlans.map((plan) => ({
      ...plan,
      displayPrice: currency === "INR" ? `₹${plan.priceInr}/mo` : `$${plan.priceUsd}/mo`,
      currency,
    }));
  }),

  getUsage: protectedProcedure.query(async ({ ctx }) => {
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

  createStripeCheckout: protectedProcedure
    .input(z.object({ planName: z.enum(["starter", "pro", "business"]), isAnnual: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      const { createStripeCheckoutSession } = await import("@/lib/billing/stripe");
      const session = await createStripeCheckoutSession({ userId: ctx.user.id, userEmail: ctx.user.email, planName: input.planName, isAnnual: input.isAnnual });
      return { url: session.url };
    }),

  createRazorpayOrder: protectedProcedure
    .input(z.object({ planName: z.enum(["starter", "pro", "business"]), isAnnual: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      const { createRazorpayOrder } = await import("@/lib/billing/razorpay");
      const order = await createRazorpayOrder({ userId: ctx.user.id, planName: input.planName, isAnnual: input.isAnnual });
      return { orderId: order.id, amount: order.amount, currency: order.currency, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID };
    }),

  purchaseCredits: protectedProcedure
    .input(z.object({ packName: z.enum(["starter", "value", "pro", "bulk"]), paymentMethod: z.enum(["stripe", "razorpay"]) }))
    .mutation(async ({ ctx, input }) => {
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
    if (!ctx.user.stripeCustomerId) return { invoices: [] };
    try {
      const { getCustomerInvoices } = await import("@/lib/billing/stripe");
      const invoices = await getCustomerInvoices(ctx.user.stripeCustomerId);
      return { invoices };
    } catch { return { invoices: [] }; }
  }),
});
