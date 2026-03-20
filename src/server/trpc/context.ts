import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";

export async function createTRPCContext(opts: { req: NextRequest }) {
  const { userId } = await auth();

  // Fetch DB user record if authenticated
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
