import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";

const DEV_MODE = !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// ─── Dev mock data ────────────────────────────────────────────────────────────
const DEV_VIDEO_ID = "00000000-0000-0000-0000-000000000002";

const DEV_VIDEO = {
  id: DEV_VIDEO_ID,
  userId: "00000000-0000-0000-0000-000000000001",
  prompt: "Dev test video",
  title: "Dev Test Video",
  status: "completed" as const,
  templateId: null,
  language: "en",
  aspectRatio: "9:16",
  voiceId: null,
  creditsUsed: 10,
  storageKey: null,
  outputUrl: null,
  thumbnailUrl: null,
  duration: 30,
  remotionCompositionId: null,
  remotionInputProps: null,
  renderJobId: null,
  errorMessage: null,
  isDeleted: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// ─── Router ───────────────────────────────────────────────────────────────────
export const videosRouter = createTRPCRouter({
  generate: protectedProcedure
    .input(z.object({
      prompt: z.string().min(10).max(2000),
      // DEV: accept any string slug, not just UUID — templates not in DB yet
      templateId: z.string().optional(),
      language: z.string().default("en"),
      aspectRatio: z.enum(["9:16", "1:1", "16:9"]).default("9:16"),
      voiceId: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (DEV_MODE) {
        // Skip DB insert, credits check, and queue enqueue in dev
        console.log("[DEV] generate video:", input.prompt);
        return { videoId: DEV_VIDEO_ID, status: "generating" };
      }

      const { videos, videoAssets: _va, creditTransactions, users } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");
      const { enqueueVideoPipeline } = await import("@/lib/queue/producer");
      const { user, db } = ctx;

      const CREDITS_REQUIRED = 10;
      const balance = user.creditsBalance ?? 0;
      if (balance < CREDITS_REQUIRED) {
        throw new TRPCError({ code: "FORBIDDEN", message: `Insufficient credits. You need ${CREDITS_REQUIRED} credits but have ${balance}.` });
      }

      const [video] = await db.insert(videos).values({
        userId: user.id, prompt: input.prompt,
        // Only store templateId if it looks like a valid UUID (ignore slugs)
        templateId: input.templateId?.match(/^[0-9a-f-]{36}$/) ? input.templateId : null,
        language: input.language, aspectRatio: input.aspectRatio, voiceId: input.voiceId ?? null,
        status: "generating", creditsUsed: CREDITS_REQUIRED,
      }).returning();

      await db.update(users).set({ creditsBalance: balance - CREDITS_REQUIRED, updatedAt: new Date() }).where(eq(users.id, user.id));
      await db.insert(creditTransactions).values({ userId: user.id, amount: -CREDITS_REQUIRED, type: "video_render", description: `Video generation: ${input.prompt.slice(0, 100)}`, videoId: video.id });
      await enqueueVideoPipeline({ videoId: video.id, userId: user.id, prompt: input.prompt, templateId: input.templateId, language: input.language, aspectRatio: input.aspectRatio, voiceId: input.voiceId });
      return { videoId: video.id, status: "generating" };
    }),

  list: protectedProcedure
    .input(z.object({
      page: z.number().int().positive().default(1),
      limit: z.number().int().positive().max(50).default(12),
      status: z.enum(["draft", "generating", "rendering", "completed", "failed"]).optional(),
    }))
    .query(async ({ ctx, input }) => {
      if (DEV_MODE) {
        return { videos: [], page: input.page, limit: input.limit };
      }

      const { videos } = await import("@/lib/db/schema");
      const { eq, and, desc, isNull, or } = await import("drizzle-orm");
      const { user, db } = ctx;
      const offset = (input.page - 1) * input.limit;

      const conditions: Parameters<typeof and>[0][] = [
        eq(videos.userId, user.id),
        or(isNull(videos.isDeleted), eq(videos.isDeleted, false)),
      ];
      if (input.status) conditions.push(eq(videos.status, input.status));

      const userVideos = await db.select().from(videos)
        .where(and(...conditions as [typeof conditions[0], ...typeof conditions[]]))
        .orderBy(desc(videos.createdAt)).limit(input.limit).offset(offset);

      return { videos: userVideos, page: input.page, limit: input.limit };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      if (DEV_MODE) {
        return { ...DEV_VIDEO, id: input.id, assets: [] };
      }

      const { videos, videoAssets } = await import("@/lib/db/schema");
      const { eq, and } = await import("drizzle-orm");
      const { user, db } = ctx;

      const [video] = await db.select().from(videos).where(and(eq(videos.id, input.id), eq(videos.userId, user.id))).limit(1);
      if (!video) throw new TRPCError({ code: "NOT_FOUND" });
      const assets = await db.select().from(videoAssets).where(eq(videoAssets.videoId, input.id));
      return { ...video, assets };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      remotionInputProps: z.record(z.string(), z.unknown()).optional(),
      title: z.string().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (DEV_MODE) {
        return { ...DEV_VIDEO, id: input.id, title: input.title ?? DEV_VIDEO.title };
      }

      const { videos } = await import("@/lib/db/schema");
      const { eq, and } = await import("drizzle-orm");
      const { user, db } = ctx;

      const [video] = await db.select().from(videos).where(and(eq(videos.id, input.id), eq(videos.userId, user.id))).limit(1);
      if (!video) throw new TRPCError({ code: "NOT_FOUND" });

      const [updated] = await db.update(videos).set({
        ...(input.remotionInputProps && { remotionInputProps: input.remotionInputProps }),
        ...(input.title && { title: input.title }),
        updatedAt: new Date(),
      }).where(eq(videos.id, input.id)).returning();
      return updated;
    }),

  rerender: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx: _ctx, input }) => {
      if (DEV_MODE) {
        console.log("[DEV] rerender video:", input.id);
        return { status: "rendering" };
      }

      const { videos, creditTransactions, users } = await import("@/lib/db/schema");
      const { eq, and } = await import("drizzle-orm");
      const { enqueueVideoPipeline } = await import("@/lib/queue/producer");
      const { user, db } = _ctx;

      const RERENDER_CREDITS = 3;
      const balance = user.creditsBalance ?? 0;
      if (balance < RERENDER_CREDITS) throw new TRPCError({ code: "FORBIDDEN", message: "Insufficient credits for re-render." });

      const [video] = await db.select().from(videos).where(and(eq(videos.id, input.id), eq(videos.userId, user.id))).limit(1);
      if (!video) throw new TRPCError({ code: "NOT_FOUND" });

      await db.update(videos).set({ status: "rendering", updatedAt: new Date() }).where(eq(videos.id, input.id));
      await db.update(users).set({ creditsBalance: balance - RERENDER_CREDITS, updatedAt: new Date() }).where(eq(users.id, user.id));
      await db.insert(creditTransactions).values({ userId: user.id, amount: -RERENDER_CREDITS, type: "video_render", description: `Re-render video ${input.id}`, videoId: input.id });
      await enqueueVideoPipeline({ videoId: video.id, userId: user.id, prompt: video.prompt ?? "", templateId: video.templateId ?? undefined, language: video.language ?? "en", aspectRatio: (video.aspectRatio as "9:16" | "1:1" | "16:9") ?? "9:16", voiceId: video.voiceId ?? undefined, isRerender: true });
      return { status: "rendering" };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      if (DEV_MODE) return { success: true };

      const { videos } = await import("@/lib/db/schema");
      const { eq, and } = await import("drizzle-orm");
      const { user, db } = ctx;

      await db.update(videos).set({ isDeleted: true, updatedAt: new Date() }).where(and(eq(videos.id, input.id), eq(videos.userId, user.id)));
      return { success: true };
    }),

  getDownloadUrl: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      if (DEV_MODE) throw new TRPCError({ code: "NOT_FOUND", message: "Download not available in dev mode." });

      const { videos } = await import("@/lib/db/schema");
      const { eq, and } = await import("drizzle-orm");
      const { user, db } = ctx;

      const [video] = await db.select().from(videos).where(and(eq(videos.id, input.id), eq(videos.userId, user.id), eq(videos.status, "completed"))).limit(1);
      if (!video?.storageKey) throw new TRPCError({ code: "NOT_FOUND" });

      const { getSignedDownloadUrl } = await import("@/lib/storage/r2");
      const url = await getSignedDownloadUrl(video.storageKey);
      return { url };
    }),
});
