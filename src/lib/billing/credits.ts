import { db } from "@/lib/db/client";
import { users, creditTransactions, plans } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const CREDIT_COSTS = {
  STANDARD_VIDEO: 10,
  PREMIUM_VIDEO: 25,
  LONG_TO_SHORT: 15,
  VOICE_CLONING: 20,
  AI_IMAGE: 1,
  RERENDER: 3,
} as const;

export async function deductCredits(
  userId: string,
  amount: number,
  type: string,
  description: string,
  videoId?: string
): Promise<boolean> {
  const [user] = await db
    .select({ creditsBalance: users.creditsBalance })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || (user.creditsBalance ?? 0) < amount) return false;

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ creditsBalance: (user.creditsBalance ?? 0) - amount, updatedAt: new Date() })
      .where(eq(users.id, userId));

    await tx.insert(creditTransactions).values({
      userId,
      amount: -amount,
      type,
      description,
      videoId: videoId ?? null,
    });
  });

  return true;
}

export async function addCredits(
  userId: string,
  amount: number,
  type: string,
  description: string,
  paymentId?: string
): Promise<void> {
  const [user] = await db
    .select({ creditsBalance: users.creditsBalance })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) throw new Error(`User ${userId} not found`);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ creditsBalance: (user.creditsBalance ?? 0) + amount, updatedAt: new Date() })
      .where(eq(users.id, userId));

    await tx.insert(creditTransactions).values({
      userId,
      amount,
      type,
      description,
      paymentId: paymentId ?? null,
    });
  });
}

export async function grantMonthlyCredits(userId: string): Promise<void> {
  const [user] = await db
    .select({ planId: users.planId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user?.planId) return;

  const [plan] = await db
    .select({ monthlyCredits: plans.monthlyCredits })
    .from(plans)
    .where(eq(plans.id, user.planId))
    .limit(1);

  if (!plan?.monthlyCredits) return;

  await addCredits(userId, plan.monthlyCredits, "subscription_grant", "Monthly credit grant");
}
