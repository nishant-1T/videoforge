"use client";

import React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/trpc/client";
import { CheckCircle2, Loader2, Zap } from "lucide-react";

const PLANS = [
  { name: "Starter", priceINR: 499, priceUSD: 6, credits: 300, features: ["30 videos/month", "1080p export", "No watermark", "All templates", "Hindi + English"], highlight: false },
  { name: "Pro", priceINR: 1499, priceUSD: 18, credits: 1000, features: ["100 videos/month", "4K export", "All languages", "Brand kit", "API access"], highlight: true },
  { name: "Business", priceINR: 4999, priceUSD: 59, credits: 3000, features: ["300 videos/month", "White-label", "Custom templates", "5 team seats", "Dedicated support"], highlight: false },
];

const CREDIT_PACKS = [
  { credits: 50, priceINR: 199, priceUSD: 2 },
  { credits: 150, priceINR: 499, priceUSD: 6 },
  { credits: 500, priceINR: 1299, priceUSD: 15 },
];

export default function BillingPage() {
  const { data: usage, isLoading } = api.billing.getUsage.useQuery();

  const subscribeMutation = api.billing.createStripeCheckout.useMutation({
    onSuccess: ({ url }) => { if (url) window.location.href = url; },
    onError: (e) => toast.error(e.message),
  });

  const razorpayMutation = api.billing.createRazorpayOrder.useMutation({
    onSuccess: ({ orderId, amount, currency, key }) => {
      const RazorpayConstructor = (window as unknown as { Razorpay: new (opts: object) => { open(): void } }).Razorpay;
      const rzp = new RazorpayConstructor({ key, amount, currency, order_id: orderId, name: "VideoForge AI", description: "Subscription", handler: () => toast.success("Payment successful!") });
      rzp.open();
    },
    onError: (e) => toast.error(e.message),
  });

  function handleSubscribe(planName: string) {
    const isINR = usage?.currency === "INR";
    if (isINR) {
      razorpayMutation.mutate({ planName: planName.toLowerCase() as "starter" | "pro" | "business" });
    } else {
      subscribeMutation.mutate({ planName: planName.toLowerCase() as "starter" | "pro" | "business" });
    }
  }

  if (isLoading) return (<div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>);

  const creditsPercent = usage ? Math.round(((usage.creditsBalance ?? 0) / (usage.planCredits ?? 30)) * 100) : 0;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <div><h1 className="text-2xl font-black mb-1">Billing</h1><p className="text-muted-foreground text-sm">Manage your plan and credit balance.</p></div>
      {usage && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div><div className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Current Plan</div><div className="font-black text-2xl mt-0.5 capitalize">{usage.planName}</div></div>
              <Badge variant={usage.subscriptionStatus === "active" ? "default" : "secondary"} className="capitalize">{usage.subscriptionStatus ?? "Free"}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2"><span className="text-muted-foreground">Credits this month</span><span className="font-semibold">{usage.creditsBalance} / {usage.planCredits}</span></div>
              <Progress value={creditsPercent} className="h-2" />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><div className="text-muted-foreground mb-0.5">Videos this month</div><div className="font-semibold">{usage.videosThisMonth}</div></div>
              {usage.currentPeriodEnd && (<div><div className="text-muted-foreground mb-0.5">Renews on</div><div className="font-semibold">{new Date(usage.currentPeriodEnd).toLocaleDateString()}</div></div>)}
            </div>
          </CardContent>
        </Card>
      )}
      <Separator />
      <div>
        <h2 className="font-bold text-lg mb-4">Upgrade plan</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {PLANS.map((plan) => (
            <Card key={plan.name} className={plan.highlight ? "border-primary ring-1 ring-primary" : ""}>
              {plan.highlight && (<div className="text-center py-1.5 bg-primary text-primary-foreground text-xs font-semibold">Most Popular</div>)}
              <CardContent className="p-5 space-y-4">
                <div><div className="font-bold text-base">{plan.name}</div><div className="flex items-baseline gap-1 mt-1"><span className="text-2xl font-black">{usage?.currency === "USD" ? `$${plan.priceUSD}` : `₹${plan.priceINR}`}</span><span className="text-muted-foreground text-sm">/month</span></div><div className="text-sm text-muted-foreground">{plan.credits} credits</div></div>
                <ul className="space-y-2">{plan.features.map((f) => (<li key={f} className="flex items-center gap-2 text-xs"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />{f}</li>))}</ul>
                <Button className="w-full" variant={plan.highlight ? "default" : "outline"} onClick={() => handleSubscribe(plan.name)} disabled={subscribeMutation.isPending || razorpayMutation.isPending}>
                  {usage?.planName?.toLowerCase() === plan.name.toLowerCase() ? "Current plan" : `Upgrade to ${plan.name}`}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <Separator />
      <div>
        <h2 className="font-bold text-lg mb-1">Buy credit packs</h2>
        <p className="text-muted-foreground text-sm mb-4">One-time credit purchases, never expire.</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {CREDIT_PACKS.map((pack) => (
            <Card key={pack.credits} className="hover:border-primary/40 transition-colors cursor-pointer">
              <CardContent className="p-5 text-center">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3"><Zap className="w-5 h-5 text-primary" /></div>
                <div className="text-2xl font-black">{pack.credits}</div>
                <div className="text-sm text-muted-foreground mb-3">credits</div>
                <div className="font-bold text-lg mb-4">{usage?.currency === "USD" ? `$${pack.priceUSD}` : `₹${pack.priceINR}`}</div>
                <Button variant="outline" size="sm" className="w-full">Purchase</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
