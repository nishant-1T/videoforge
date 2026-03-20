/**
 * Seed script: populates plans, templates, and music tracks.
 * Run with: DATABASE_URL=... pnpm tsx src/lib/db/seed.ts
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

async function seed() {
  console.log("🌱 Seeding database...");

  // ── Plans ──────────────────────────────────────────────────────────────────
  await db.delete(schema.plans);

  await db.insert(schema.plans).values([
    {
      name: "free",
      priceUsd: "0",
      priceInr: "0",
      monthlyVideoLimit: 3,
      monthlyCredits: 30,
      maxVideoDurationSec: 60,
      maxResolution: "720p",
      features: {
        voiceCloning: false,
        brandKit: false,
        longToShort: false,
        apiAccess: false,
        teamSeats: 1,
      },
    },
    {
      name: "starter",
      priceUsd: "12",
      priceInr: "499",
      monthlyVideoLimit: 30,
      monthlyCredits: 300,
      maxVideoDurationSec: 180,
      maxResolution: "1080p",
      features: {
        voiceCloning: false,
        brandKit: true,
        longToShort: true,
        apiAccess: false,
        teamSeats: 1,
      },
    },
    {
      name: "pro",
      priceUsd: "29",
      priceInr: "1499",
      monthlyVideoLimit: 100,
      monthlyCredits: 1000,
      maxVideoDurationSec: 600,
      maxResolution: "1080p",
      features: {
        voiceCloning: true,
        brandKit: true,
        longToShort: true,
        apiAccess: false,
        teamSeats: 1,
      },
    },
    {
      name: "business",
      priceUsd: "79",
      priceInr: "4999",
      monthlyVideoLimit: 300,
      monthlyCredits: 3000,
      maxVideoDurationSec: 1800,
      maxResolution: "4K",
      features: {
        voiceCloning: true,
        brandKit: true,
        longToShort: true,
        apiAccess: true,
        teamSeats: 5,
      },
    },
  ]);
  console.log("✅ Plans seeded");

  // ── Templates ──────────────────────────────────────────────────────────────
  await db.delete(schema.templates);

  await db.insert(schema.templates).values([
    {
      name: "Faceless YouTube Short",
      description:
        "Background video/image with narration and animated captions — perfect for faceless channels.",
      category: "faceless_yt",
      remotionComponentName: "FacelessYT",
      supportedAspectRatios: ["9:16"],
      defaultProps: {
        backgroundColor: "#000000",
        captionStyle: "bold_karaoke",
        showProgressBar: true,
      },
    },
    {
      name: "Quote Video",
      description:
        "Animated typography with gradient background. Great for motivation and wisdom content.",
      category: "quote",
      remotionComponentName: "QuoteVideo",
      supportedAspectRatios: ["9:16", "1:1"],
      defaultProps: {
        primaryColor: "#6366f1",
        secondaryColor: "#8b5cf6",
        fontStyle: "bold",
      },
    },
    {
      name: "Listicle",
      description:
        "Numbered list with animated entry for each point. Great for \"Top 5\" style videos.",
      category: "listicle",
      remotionComponentName: "Listicle",
      supportedAspectRatios: ["9:16"],
      defaultProps: {
        accentColor: "#f59e0b",
        showProgressBar: true,
        itemAnimationType: "slide_in",
      },
    },
    {
      name: "Product Demo",
      description:
        "Showcase a product with animated feature callouts and a clear CTA.",
      category: "product_demo",
      remotionComponentName: "ProductDemo",
      supportedAspectRatios: ["9:16", "1:1", "16:9"],
      defaultProps: {
        ctaText: "Shop Now",
        brandColor: "#ef4444",
        showPriceTag: false,
      },
    },
    {
      name: "Reddit Story",
      description:
        "Reddit-style UI overlay with scrolling story text. Viral format for storytelling.",
      category: "reddit_story",
      remotionComponentName: "RedditStory",
      supportedAspectRatios: ["9:16"],
      defaultProps: {
        subreddit: "r/tifu",
        upvoteCount: "12.4k",
        awardCount: 3,
      },
    },
    {
      name: "Motivational",
      description:
        "Bold typography with particle effects synced to music. High-energy content.",
      category: "motivational",
      remotionComponentName: "Motivational",
      supportedAspectRatios: ["9:16"],
      defaultProps: {
        primaryColor: "#f97316",
        backgroundStyle: "gradient_dark",
        showParticles: true,
      },
    },
    {
      name: "Educational Explainer",
      description:
        "Clean split-screen layout with diagrams and chapter markers for teaching content.",
      category: "educational",
      remotionComponentName: "Educational",
      supportedAspectRatios: ["9:16", "16:9"],
      defaultProps: {
        accentColor: "#3b82f6",
        showChapterMarkers: true,
        backgroundStyle: "white",
      },
    },
    {
      name: "News Flash",
      description:
        "Breaking news style with ticker, headlines and urgent visual treatment.",
      category: "news",
      remotionComponentName: "News",
      supportedAspectRatios: ["9:16", "16:9"],
      defaultProps: {
        networkColor: "#dc2626",
        tickerSpeed: "medium",
        showBreakingBanner: true,
      },
    },
    {
      name: "Before & After",
      description:
        "Split-wipe transition showing transformation. Perfect for results-driven content.",
      category: "before_after",
      remotionComponentName: "BeforeAfter",
      supportedAspectRatios: ["9:16", "1:1"],
      defaultProps: {
        wipeDirection: "horizontal",
        labelStyle: "badge",
        transitionDuration: 1.5,
      },
    },
    {
      name: "Tutorial / How-To",
      description:
        "Step-by-step tutorial format with numbered steps and screen capture framing.",
      category: "tutorial",
      remotionComponentName: "Tutorial",
      supportedAspectRatios: ["9:16", "16:9"],
      defaultProps: {
        stepColor: "#10b981",
        showProgressDots: true,
        backgroundStyle: "dark",
      },
    },
  ]);
  console.log("✅ Templates seeded");

  // ── Music Tracks (sample — supplement with real royalty-free tracks) ────────
  await db.delete(schema.musicTracks);

  await db.insert(schema.musicTracks).values([
    {
      title: "Energetic Drive",
      artist: "Pixabay Music",
      mood: "upbeat",
      genre: "electronic",
      durationSec: 120,
      bpm: 128,
      url: "https://cdn.pixabay.com/audio/2024/01/01/energetic-drive.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Calm Reflection",
      artist: "Pixabay Music",
      mood: "calm",
      genre: "ambient",
      durationSec: 180,
      bpm: 70,
      url: "https://cdn.pixabay.com/audio/2024/01/01/calm-reflection.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Epic Cinematic",
      artist: "Pixabay Music",
      mood: "dramatic",
      genre: "orchestral",
      durationSec: 150,
      bpm: 90,
      url: "https://cdn.pixabay.com/audio/2024/01/01/epic-cinematic.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Rise and Shine",
      artist: "Pixabay Music",
      mood: "motivational",
      genre: "pop",
      durationSec: 130,
      bpm: 120,
      url: "https://cdn.pixabay.com/audio/2024/01/01/rise-and-shine.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Corporate Clean",
      artist: "Pixabay Music",
      mood: "corporate",
      genre: "corporate",
      durationSec: 90,
      bpm: 100,
      url: "https://cdn.pixabay.com/audio/2024/01/01/corporate-clean.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Playful Bounce",
      artist: "Pixabay Music",
      mood: "playful",
      genre: "pop",
      durationSec: 100,
      bpm: 115,
      url: "https://cdn.pixabay.com/audio/2024/01/01/playful-bounce.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Deep Focus",
      artist: "Pixabay Music",
      mood: "calm",
      genre: "lofi",
      durationSec: 200,
      bpm: 75,
      url: "https://cdn.pixabay.com/audio/2024/01/01/deep-focus.mp3",
      licenseType: "royalty_free",
    },
    {
      title: "Triumph",
      artist: "Pixabay Music",
      mood: "motivational",
      genre: "orchestral",
      durationSec: 160,
      bpm: 105,
      url: "https://cdn.pixabay.com/audio/2024/01/01/triumph.mp3",
      licenseType: "royalty_free",
    },
  ]);
  console.log("✅ Music tracks seeded");

  console.log("🎉 Seeding complete!");
  process.exit(0);
}

seed().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
