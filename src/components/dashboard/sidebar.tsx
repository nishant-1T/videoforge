"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Plus,
  Layers,
  CreditCard,
  Settings,
  Zap,
  FlaskConical,
} from "lucide-react";
import { api } from "@/lib/trpc/client";

const NAV_ITEMS = [
  { href: "/dashboard",           label: "Dashboard",  icon: LayoutDashboard },
  { href: "/create",              label: "Create",     icon: Plus },
  { href: "/templates",           label: "Templates",  icon: Layers },
  { href: "/remotion-playground", label: "Playground", icon: FlaskConical },
  { href: "/billing",             label: "Billing",    icon: CreditCard },
  { href: "/settings",            label: "Settings",   icon: Settings },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { data: usage } = api.billing.getUsage.useQuery(undefined, {
    staleTime: 60_000,
  });

  return (
    <aside className="w-60 border-r border-border flex flex-col h-full bg-background shrink-0">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg">
          <Zap className="w-5 h-5 text-primary" />
          VideoForge AI
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              pathname === href || pathname.startsWith(href + "/")
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {/* Credit balance */}
      {usage && (
        <div className="px-3 pb-4">
          <div className="bg-muted rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1.5">Credits remaining</div>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-bold">{usage.creditsBalance}</span>
              <span className="text-sm text-muted-foreground mb-0.5">/ {usage.planCredits ?? 30}</span>
            </div>
            <div className="mt-2.5 h-1.5 rounded-full bg-border overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.min(100, (usage.creditsBalance / (usage.planCredits || 30)) * 100)}%` }}
              />
            </div>
            <Link
              href="/billing"
              className="block mt-3 text-xs text-primary font-medium hover:underline"
            >
              Get more credits →
            </Link>
          </div>
        </div>
      )}

      {/* User */}
      <div className="h-16 flex items-center gap-3 px-5 border-t border-border">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
          D
        </div>
        <div className="text-sm text-muted-foreground truncate">Dev User</div>
      </div>
    </aside>
  );
}
