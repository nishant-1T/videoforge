import { Webhook } from "svix";
import { headers } from "next/headers";
import { WebhookEvent } from "@clerk/nextjs/server";
import { db } from "@/lib/db/client";
import { users, plans } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    throw new Error("Missing CLERK_WEBHOOK_SECRET env variable");
  }

  // Get the headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Error occured -- no svix headers", { status: 400 });
  }

  // Get the body
  const payload = await req.json();
  const body = JSON.stringify(payload);

  // Create a new Svix instance with your secret
  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: WebhookEvent;

  // Verify the payload with the headers
  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("Error verifying webhook:", err);
    return new Response("Error occured", { status: 400 });
  }

  const eventType = evt.type;

  if (eventType === "user.created") {
    const { id, email_addresses, first_name, last_name, image_url, phone_numbers } = evt.data;

    const email = email_addresses[0]?.email_address ?? "";
    const name = [first_name, last_name].filter(Boolean).join(" ");
    const phone = phone_numbers?.[0]?.phone_number;

    // Determine currency based on country code (default to INR for India)
    const countryCode = "IN";
    const currency = "INR";

    // Get free plan
    const [freePlan] = await db
      .select()
      .from(plans)
      .where(eq(plans.name, "free"))
      .limit(1);

    await db.insert(users).values({
      clerkId: id,
      email,
      name: name || null,
      avatarUrl: image_url || null,
      phone: phone || null,
      countryCode,
      currency,
      planId: freePlan?.id ?? null,
      creditsBalance: freePlan ? 30 : 0, // Free plan starts with 30 credits
      subscriptionStatus: "free",
    });

    console.log(`✅ User created in DB: ${email}`);
  }

  if (eventType === "user.updated") {
    const { id, email_addresses, first_name, last_name, image_url } = evt.data;

    const email = email_addresses[0]?.email_address ?? "";
    const name = [first_name, last_name].filter(Boolean).join(" ");

    await db
      .update(users)
      .set({
        email,
        name: name || null,
        avatarUrl: image_url || null,
        updatedAt: new Date(),
      })
      .where(eq(users.clerkId, id));

    console.log(`✅ User updated in DB: ${email}`);
  }

  if (eventType === "user.deleted") {
    const { id } = evt.data;
    if (id) {
      // Soft delete — just update status rather than hard delete to preserve video records
      await db
        .update(users)
        .set({ subscriptionStatus: "cancelled", updatedAt: new Date() })
        .where(eq(users.clerkId, id));

      console.log(`✅ User soft-deleted in DB: ${id}`);
    }
  }

  return new Response("", { status: 200 });
}
