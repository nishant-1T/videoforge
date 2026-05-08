export const dynamic = "force-dynamic";

import React from "react";
import { DashboardSidebar } from "@/components/dashboard/sidebar";

const DEV_MODE = !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

async function getAuthUserId(): Promise<string | null> {
  if (DEV_MODE) return "dev_user";
  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  return userId;
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await getAuthUserId();
  if (!userId && !DEV_MODE) {
    const { redirect } = await import("next/navigation");
    redirect("/sign-in");
  }

  return (
    <div className="flex h-screen bg-background">
      <DashboardSidebar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
