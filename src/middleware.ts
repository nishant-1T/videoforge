// DEV MODE: if no Clerk key is set, skip all auth checks entirely.
// To enable Clerk for production, add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to your env.

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const CLERK_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

let middlewareHandler: (req: NextRequest) => Promise<NextResponse> | NextResponse;

if (CLERK_KEY) {
  const { clerkMiddleware, createRouteMatcher } = await import("@clerk/nextjs/server");

  const isPublicRoute = createRouteMatcher([
    "/",
    "/sign-in(.*)",
    "/sign-up(.*)",
    "/api/webhooks(.*)",
    "/pricing",
    "/features",
    "/blog(.*)",
  ]);

  // @ts-expect-error clerk handler type mismatch in conditional init
  middlewareHandler = clerkMiddleware(async (auth, req) => {
    if (!isPublicRoute(req)) {
      await auth.protect();
    }
  });
} else {
  // Dev bypass — no auth required
  middlewareHandler = () => NextResponse.next();
}

export default middlewareHandler;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
