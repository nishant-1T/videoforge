import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  bigint,
  boolean,
  decimal,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Plans ───────────────────────────────────────────────────────────────────

export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 50 }).notNull(), // free | starter | pro | business
  priceUsd: decimal("price_usd", { precision: 10, scale: 2 }),
  priceInr: decimal("price_inr", { precision: 10, scale: 2 }),
  monthlyVideoLimit: integer("monthly_video_limit"),
  monthlyCredits: integer("monthly_credits"),
  maxVideoDurationSec: integer("max_video_duration_sec"),
  maxResolution: varchar("max_resolution", { length: 10 }), // '720p' | '1080p' | '4K'
  features: jsonb("features").$type<{
    voiceCloning?: boolean;
    brandKit?: boolean;
    longToShort?: boolean;
    apiAccess?: boolean;
    batchGeneration?: boolean;
    directPublishing?: boolean;
    teamSeats?: number;
  }>(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// ─── Users ───────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: varchar("clerk_id", { length: 255 }).unique().notNull(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  name: varchar("name", { length: 255 }),
  avatarUrl: text("avatar_url"),
  phone: varchar("phone", { length: 20 }),
  countryCode: varchar("country_code", { length: 5 }).default("IN"),
  currency: varchar("currency", { length: 3 }).default("INR"), // 'INR' | 'USD'
  planId: uuid("plan_id").references(() => plans.id),
  creditsBalance: integer("credits_balance").default(0),
  subscriptionStatus: varchar("subscription_status", { length: 20 }).default(
    "free"
  ), // free | active | cancelled | past_due
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  razorpayCustomerId: varchar("razorpay_customer_id", { length: 255 }),
  subscriptionId: varchar("subscription_id", { length: 255 }),
  currentPeriodEnd: timestamp("current_period_end"),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  preferredLanguage: varchar("preferred_language", { length: 10 }).default(
    "en"
  ),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ─── Credit Transactions ─────────────────────────────────────────────────────

export const creditTransactions = pgTable(
  "credit_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    amount: integer("amount").notNull(), // positive = credit, negative = debit
    type: varchar("type", { length: 30 }).notNull(), // subscription_grant | purchase | video_render | refund
    description: text("description"),
    videoId: uuid("video_id"), // references videos.id (nullable forward ref)
    paymentId: varchar("payment_id", { length: 255 }), // Stripe/Razorpay payment ID
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => [index("idx_credit_transactions_user").on(t.userId)]
);

// ─── Templates ───────────────────────────────────────────────────────────────

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }), // faceless_yt | product_demo | motivational | educational | listicle | reddit_story | news | before_after | tutorial | quote
  thumbnailUrl: text("thumbnail_url"),
  previewVideoUrl: text("preview_video_url"),
  remotionComponentName: varchar("remotion_component_name", {
    length: 255,
  }).notNull(),
  defaultProps: jsonb("default_props"),
  supportedAspectRatios: jsonb("supported_aspect_ratios")
    .$type<string[]>()
    .default(["9:16"]),
  isPremium: boolean("is_premium").default(false),
  usageCount: integer("usage_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// ─── Music Tracks ─────────────────────────────────────────────────────────────

export const musicTracks = pgTable("music_tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 255 }),
  artist: varchar("artist", { length: 255 }),
  mood: varchar("mood", { length: 50 }), // upbeat | calm | dramatic | motivational | inspirational | corporate | playful
  genre: varchar("genre", { length: 50 }),
  durationSec: integer("duration_sec"),
  bpm: integer("bpm"),
  url: text("url").notNull(),
  isPremium: boolean("is_premium").default(false),
  licenseType: varchar("license_type", { length: 30 }).default("royalty_free"),
  isActive: boolean("is_active").default(true),
});

// ─── Videos ──────────────────────────────────────────────────────────────────

export const videos = pgTable(
  "videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    title: varchar("title", { length: 500 }),
    prompt: text("prompt"),
    script: jsonb("script").$type<{
      scenes: Array<{
        narration: string;
        visualDescription: string;
        duration: number;
        transitionType: "cut" | "fade" | "slide";
      }>;
      metadata: {
        mood: string;
        pacing: string;
        targetPlatform: string;
        hookSentence?: string;
      };
    }>(),
    templateId: uuid("template_id").references(() => templates.id),
    status: varchar("status", { length: 20 }).default("draft"), // draft | generating | rendering | completed | failed
    aspectRatio: varchar("aspect_ratio", { length: 10 }).default("9:16"), // 9:16 | 1:1 | 16:9
    resolution: varchar("resolution", { length: 10 }).default("1080p"),
    durationSec: integer("duration_sec"),
    voiceId: varchar("voice_id", { length: 100 }),
    language: varchar("language", { length: 10 }).default("en"),
    musicTrackId: uuid("music_track_id").references(() => musicTracks.id),
    remotionCompositionId: varchar("remotion_composition_id", { length: 255 }),
    remotionInputProps: jsonb("remotion_input_props"),
    renderId: varchar("render_id", { length: 255 }), // Remotion Lambda render ID
    videoUrl: text("video_url"), // Final video URL on Bunny Stream / R2
    thumbnailUrl: text("thumbnail_url"),
    storageKey: text("storage_key"), // R2 object key
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }),
    creditsUsed: integer("credits_used").default(0),
    errorMessage: text("error_message"),
    isDeleted: boolean("is_deleted").default(false),
    metadata: jsonb("metadata").$type<{
      platform?: string;
      style?: string;
      hasWatermark?: boolean;
      sourceUrl?: string; // for URL-to-video
    }>(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (t) => [
    index("idx_videos_user_id").on(t.userId),
    index("idx_videos_status").on(t.status),
  ]
);

// ─── Video Assets ─────────────────────────────────────────────────────────────

export const videoAssets = pgTable(
  "video_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .references(() => videos.id)
      .notNull(),
    sceneIndex: integer("scene_index").notNull(),
    assetType: varchar("asset_type", { length: 20 }).notNull(), // image | audio | music | stock_video
    source: varchar("source", { length: 30 }), // flux | elevenlabs | sarvam | pexels | uploaded
    storageKey: text("storage_key").notNull(),
    url: text("url").notNull(),
    durationMs: integer("duration_ms"),
    metadata: jsonb("metadata").$type<{
      prompt?: string;
      model?: string;
      wordTimestamps?: Array<{ word: string; start: number; end: number }>;
    }>(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => [index("idx_video_assets_video").on(t.videoId)]
);

// ─── Brand Kits ───────────────────────────────────────────────────────────────

export const brandKits = pgTable("brand_kits", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  name: varchar("name", { length: 255 }),
  primaryColor: varchar("primary_color", { length: 7 }),
  secondaryColor: varchar("secondary_color", { length: 7 }),
  fontFamily: varchar("font_family", { length: 100 }),
  logoUrl: text("logo_url"),
  introVideoUrl: text("intro_video_url"),
  outroVideoUrl: text("outro_video_url"),
  watermarkUrl: text("watermark_url"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ─── Service Orders (SaS Managed Service) ─────────────────────────────────────

export const serviceOrders = pgTable(
  "service_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    brief: text("brief").notNull(),
    status: varchar("status", { length: 20 }).default("pending"), // pending | in_progress | review | revision | completed | cancelled
    assignedTo: uuid("assigned_to").references(() => users.id),
    videoIds: jsonb("video_ids").$type<string[]>().default([]),
    packageType: varchar("package_type", { length: 30 }), // single | monthly_10 | monthly_30
    priceUsd: decimal("price_usd", { precision: 10, scale: 2 }),
    priceInr: decimal("price_inr", { precision: 10, scale: 2 }),
    revisionCount: integer("revision_count").default(0),
    maxRevisions: integer("max_revisions").default(3),
    dueDate: timestamp("due_date"),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (t) => [
    index("idx_service_orders_user").on(t.userId),
    index("idx_service_orders_status").on(t.status),
  ]
);

// ─── Clip Jobs (Long-to-Short, Phase 2) ──────────────────────────────────────

export const clipJobs = pgTable("clip_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  sourceVideoUrl: text("source_video_url").notNull(),
  sourceVideoKey: text("source_video_key"), // R2 key
  sourceDurationSec: integer("source_duration_sec"),
  transcript: jsonb("transcript"), // Whisper output with timestamps
  status: varchar("status", { length: 20 }).default("processing"), // processing | completed | failed
  clips: jsonb("clips").$type<
    Array<{
      start: number;
      end: number;
      viralityScore: number;
      title: string;
      videoId?: string;
    }>
  >(),
  creditsUsed: integer("credits_used").default(0),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ─── Uploaded Assets ──────────────────────────────────────────────────────────

export const userAssets = pgTable("user_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  name: varchar("name", { length: 255 }),
  assetType: varchar("asset_type", { length: 20 }).notNull(), // image | video | audio | logo
  storageKey: text("storage_key").notNull(),
  url: text("url").notNull(),
  fileSizeBytes: bigint("file_size_bytes", { mode: "number" }),
  mimeType: varchar("mime_type", { length: 100 }),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ one, many }) => ({
  plan: one(plans, { fields: [users.planId], references: [plans.id] }),
  videos: many(videos),
  creditTransactions: many(creditTransactions),
  brandKits: many(brandKits),
  serviceOrders: many(serviceOrders),
  clipJobs: many(clipJobs),
  userAssets: many(userAssets),
}));

export const videosRelations = relations(videos, ({ one, many }) => ({
  user: one(users, { fields: [videos.userId], references: [users.id] }),
  template: one(templates, {
    fields: [videos.templateId],
    references: [templates.id],
  }),
  musicTrack: one(musicTracks, {
    fields: [videos.musicTrackId],
    references: [musicTracks.id],
  }),
  assets: many(videoAssets),
}));

export const videoAssetsRelations = relations(videoAssets, ({ one }) => ({
  video: one(videos, {
    fields: [videoAssets.videoId],
    references: [videos.id],
  }),
}));

export const creditTransactionsRelations = relations(
  creditTransactions,
  ({ one }) => ({
    user: one(users, {
      fields: [creditTransactions.userId],
      references: [users.id],
    }),
  })
);

export const brandKitsRelations = relations(brandKits, ({ one }) => ({
  user: one(users, { fields: [brandKits.userId], references: [users.id] }),
}));

export const serviceOrdersRelations = relations(serviceOrders, ({ one }) => ({
  user: one(users, { fields: [serviceOrders.userId], references: [users.id] }),
}));

// ─── Type exports ─────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Plan = typeof plans.$inferSelect;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
export type VideoAsset = typeof videoAssets.$inferSelect;
export type Template = typeof templates.$inferSelect;
export type MusicTrack = typeof musicTracks.$inferSelect;
export type BrandKit = typeof brandKits.$inferSelect;
export type ServiceOrder = typeof serviceOrders.$inferSelect;
export type ClipJob = typeof clipJobs.$inferSelect;
export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type UserAsset = typeof userAssets.$inferSelect;
