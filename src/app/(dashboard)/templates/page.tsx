"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/trpc/client";
import { Loader2 } from "lucide-react";

const CATEGORIES = ["All", "Shorts", "Education", "Business", "Entertainment", "Motivational"];

const TEMPLATE_PREVIEWS: Record<string, { emoji: string; color: string; desc: string }> = {
  "faceless-yt":  { emoji: "🎬", color: "from-violet-600 to-purple-700", desc: "Ken Burns images + karaoke captions" },
  "quote-video":  { emoji: "💬", color: "from-pink-500 to-rose-600",     desc: "Animated quotes on gradient backgrounds" },
  "listicle":     { emoji: "📋", color: "from-indigo-600 to-blue-700",   desc: "Numbered list with slide-in animations" },
  "product-demo": { emoji: "🛒", color: "from-emerald-500 to-teal-600",  desc: "Product showcase with feature callouts" },
  "reddit-story": { emoji: "🟠", color: "from-orange-500 to-red-600",    desc: "Reddit card UI with upvote animation" },
  "motivational": { emoji: "💪", color: "from-amber-500 to-orange-600",  desc: "Bold typography with impact pacing" },
  "educational":  { emoji: "📚", color: "from-sky-500 to-blue-600",      desc: "Split-screen with chapter progress" },
  "news":         { emoji: "📺", color: "from-red-600 to-rose-700",      desc: "News ticker + lower-third layout" },
  "before-after": { emoji: "↔️",  color: "from-slate-600 to-gray-700",    desc: "Animated wipe comparison effect" },
  "tutorial":     { emoji: "🖥️",  color: "from-purple-600 to-violet-700", desc: "Step-by-step with screen frame" },
};

export default function TemplatesPage() {
  const [activeCategory, setActiveCategory] = useState("All");

  const { data, isLoading } = api.templates.list.useQuery({});

  const templates = data ?? [];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-black mb-1">Templates</h1>
        <p className="text-muted-foreground text-sm">
          Choose a template style for your video. Each template has unique animations and layouts.
        </p>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2 mb-8">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat}
            variant={activeCategory === cat ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {(templates.length > 0 ? templates : Object.keys(TEMPLATE_PREVIEWS)).map((item) => {
            const key = typeof item === "string" ? item : (item as { name: string }).name.toLowerCase().replace(/ /g, "-");
            const preview = TEMPLATE_PREVIEWS[key] ?? { emoji: "🎬", color: "from-gray-500 to-gray-600", desc: "" };
            const name = typeof item === "string" ? key.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : (item as { name: string }).name;

            return (
              <Card key={key} className="overflow-hidden group cursor-pointer hover:shadow-lg transition-all">
                {/* Visual preview */}
                <div className={`aspect-[9/16] bg-gradient-to-br ${preview.color} flex items-center justify-center relative`}>
                  <span className="text-5xl">{preview.emoji}</span>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                  <div className="absolute bottom-3 inset-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href={`/create?template=${key}`}>
                      <Button size="sm" className="w-full text-xs">Use template</Button>
                    </Link>
                  </div>
                </div>
                <CardContent className="p-3">
                  <div className="font-semibold text-sm">{name}</div>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                    {preview.desc}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
