import { db } from "@/lib/db/client";
import type { NextRequest } from "next/server";

const DEV_MODE = !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// Mock user for dev/testing — no DB or Clerk needed
const DEV_USER = {
  id: "00000000-0000-0000-0000-000000000001",
  clerkId: "dev_user",
  email: "dev@videoforge.local",
  name: "Dev User",
  avatarUrl: null as string | null,
  phone: null as string | null,
  countryCode: "IN",
  currency: "INR",
  planId: null as string | null,
  creditsBalance: 100,
  subscriptionStatus: "free",
  stripeCustomerId: null as string | null,
  razorpayCustomerId: null as string | null,
  subscriptionId: null as string | null,
  currentPeriodEnd: null as Date | null,
  onboardingCompleted: true,
  preferredLanguage: "en",
  createdAt: new Date(),
  updatedAt: new Date(),
};

export async function createTRPCContext(opts: { req: NextRequest }) {
  // Dev mode: bypass Clerk and DB entirely
  if (DEV_MODE) {
    return {
      db,
      clerkUserId: "dev_user",
      user: DEV_USER,
      req: opts.req,
    };
  }

  const { auth } = await import("@clerk/nextjs/server");
  const { eq } = await import("drizzle-orm");
  const { users } = await import("@/lib/db/schema");

  const { userId } = await auth();

  let dbUser = null;
  if (userId) {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, userId))
      .limit(1);
    dbUser = result[0] ?? null;
  }

  return {
    db,
    clerkUserId: userId,
    user: dbUser,
    req: opts.req,
  };
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;
