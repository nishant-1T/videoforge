import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  Zap,
  Globe,
  Video,
  Mic,
  Music,
  Wand2,
  BarChart3,
  ChevronDown,
} from "lucide-react";

// ─── Pricing Data ────────────────────────────────────────────────────────────
const PLANS = [
  {
    name: "Free",
    priceINR: 0,
    priceUSD: 0,
    credits: 30,
    videos: 3,
    features: ["3 videos/month", "720p export", "Watermark", "5 templates", "Email support"],
    cta: "Start free",
    href: "/sign-up",
    highlight: false,
  },
  {
    name: "Starter",
    priceINR: 499,
    priceUSD: 6,
    credits: 300,
    videos: 30,
    features: ["30 videos/month", "1080p export", "No watermark", "All templates", "Hindi + English", "Priority support"],
    cta: "Start Starter",
    href: "/sign-up?plan=starter",
    highlight: false,
  },
  {
    name: "Pro",
    priceINR: 1499,
    priceUSD: 18,
    credits: 1000,
    videos: 100,
    features: [
      "100 videos/month",
      "4K export",
      "No watermark",
      "All templates",
      "10 Indian languages",
      "Brand kit",
      "API access",
      "Priority support",
    ],
    cta: "Go Pro",
    href: "/sign-up?plan=pro",
    highlight: true,
  },
  {
    name: "Business",
    priceINR: 4999,
    priceUSD: 59,
    credits: 3000,
    videos: 300,
    features: [
      "300 videos/month",
      "4K export",
      "White-label",
      "Custom templates",
      "All languages",
      "Team seats (5)",
      "Dedicated support",
    ],
    cta: "Contact sales",
    href: "/sign-up?plan=business",
    highlight: false,
  },
];

// ─── Feature Data ─────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: <Wand2 className="w-6 h-6" />,
    title: "AI Script Generation",
    desc: "Claude AI writes viral hooks, engaging narration, and scene descriptions tuned for your platform.",
  },
  {
    icon: <Video className="w-6 h-6" />,
    title: "FLUX Image Generation",
    desc: "Every scene gets a stunning AI-generated image from Replicate FLUX Schnell — no stock photos needed.",
  },
  {
    icon: <Mic className="w-6 h-6" />,
    title: "Natural Voice Narration",
    desc: "20+ ElevenLabs voices for English, plus Sarvam AI for Hindi, Tamil, Telugu and 8 more Indian languages.",
  },
  {
    icon: <Music className="w-6 h-6" />,
    title: "Auto Background Music",
    desc: "Mood-matched royalty-free music with intelligent volume ducking during narration.",
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: "Remotion-Powered Render",
    desc: "Professional-grade video compositing with animations, transitions, and captions rendered on AWS Lambda.",
  },
  {
    icon: <Globe className="w-6 h-6" />,
    title: "Multi-Language Support",
    desc: "Create videos in 11 Indian languages. Reach audiences across Hindi, Tamil, Telugu, Bengali, and more.",
  },
];

const FAQ = [
  {
    q: "How many videos can I generate on the free plan?",
    a: "The free plan includes 30 credits, which is enough for 3 videos (10 credits each). Credits reset monthly.",
  },
  {
    q: "What video formats and aspect ratios are supported?",
    a: "We support 9:16 (YouTube Shorts/Instagram Reels), 1:1 (Instagram Feed), and 16:9 (YouTube). All exports are MP4 H.264.",
  },
  {
    q: "Which Indian languages are supported?",
    a: "Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Odia, Punjabi, and English.",
  },
  {
    q: "Can I edit the AI-generated script before rendering?",
    a: "Yes. After the AI generates your script, you can review and edit every scene's narration and visual description before the video is rendered.",
  },
  {
    q: "Do you offer a white-label solution?",
    a: "Yes, our Business plan includes white-label exports with your own branding. For custom enterprise solutions, contact our sales team.",
  },
];

// ─── Page ────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden py-24 md:py-36 px-6">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-50 via-background to-background -z-10" />
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="outline" className="mb-6 px-4 py-1.5 text-sm font-medium">
            <Zap className="w-3.5 h-3.5 mr-1.5 text-violet-500" />
            Built for India's Creator Economy
          </Badge>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-[1.05]">
            Turn any idea into a{" "}
            <span className="bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">
              viral video
            </span>{" "}
            in seconds
          </h1>

          <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            AI writes the script, generates images, records narration in your language, adds music, and
            delivers a professional MP4 — fully automated.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up">
              <Button size="lg" className="text-base px-8 h-14 rounded-full">
                Create your first video free
                <Zap className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="#features">
              <Button size="lg" variant="outline" className="text-base px-8 h-14 rounded-full">
                See how it works
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            No credit card required · 3 free videos · Cancel anytime
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-border">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: "30s", label: "Avg generation time" },
            { value: "11", label: "Indian languages" },
            { value: "10+", label: "Video templates" },
            { value: "₹499", label: "Starting price/month" },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-3xl font-black text-foreground">{stat.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black mb-4">Everything you need to go viral</h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              A complete AI video pipeline — from idea to published video — in one click.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <Card key={f.title} className="border-border/60 hover:border-primary/40 transition-colors">
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                    {f.icon}
                  </div>
                  <h3 className="font-bold text-lg">{f.title}</h3>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black mb-4">Simple, transparent pricing</h2>
            <p className="text-lg text-muted-foreground">
              Priced for Indian creators. Pay in INR. Cancel anytime.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLANS.map((plan) => (
              <Card
                key={plan.name}
                className={`relative flex flex-col ${
                  plan.highlight
                    ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary"
                    : "border-border"
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-3">Most Popular</Badge>
                  </div>
                )}
                <CardHeader className="pb-4">
                  <h3 className="font-bold text-lg">{plan.name}</h3>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl font-black">
                      {plan.priceINR === 0 ? "Free" : `₹${plan.priceINR}`}
                    </span>
                    {plan.priceINR > 0 && (
                      <span className="text-muted-foreground text-sm">/month</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{plan.credits} credits · {plan.videos} videos</p>
                </CardHeader>
                <CardContent className="flex flex-col flex-1 gap-5">
                  <ul className="space-y-2.5 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link href={plan.href}>
                    <Button
                      className="w-full"
                      variant={plan.highlight ? "default" : "outline"}
                    >
                      {plan.cta}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black mb-4">Frequently asked questions</h2>
          </div>

          <div className="space-y-6">
            {FAQ.map((item, i) => (
              <div key={i}>
                <h3 className="font-semibold text-lg mb-2">{item.q}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.a}</p>
                {i < FAQ.length - 1 && <Separator className="mt-6" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-gradient-to-br from-violet-600 to-pink-600">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-6">
            Your next viral video is one prompt away
          </h2>
          <p className="text-violet-100 text-lg mb-10">
            Join thousands of creators making professional videos in minutes, not hours.
          </p>
          <Link href="/sign-up">
            <Button size="lg" className="bg-white text-violet-600 hover:bg-white/90 text-base px-10 h-14 rounded-full font-bold">
              Start creating for free
              <Zap className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}
