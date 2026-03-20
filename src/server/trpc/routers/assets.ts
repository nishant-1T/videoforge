import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { userAssets } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getUploadUrl, deleteFile } from "@/lib/storage/r2";

export const assetsRouter = createTRPCRouter({
  // Get a presigned upload URL
  getUploadUrl: protectedProcedure
    .input(
      z.object({
        filename: z.string(),
        contentType: z.string(),
        assetType: z.enum(["image", "video", "audio", "logo"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const key = `assets/${ctx.user.id}/${Date.now()}-${input.filename}`;
      const { uploadUrl } = await getUploadUrl(key, input.contentType);
      return { uploadUrl, key };
    }),

  // Register an uploaded asset in DB
  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        assetType: z.enum(["image", "video", "audio", "logo"]),
        storageKey: z.string(),
        url: z.string().url(),
        fileSizeBytes: z.number().optional(),
        mimeType: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [asset] = await ctx.db
        .insert(userAssets)
        .values({
          userId: ctx.user.id,
          ...input,
        })
        .returning();

      return asset;
    }),

  // List user's assets
  list: protectedProcedure
    .input(
      z.object({
        assetType: z.enum(["image", "video", "audio", "logo"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [
        eq(userAssets.userId, ctx.user.id),
        eq(userAssets.isDeleted, false),
      ];

      if (input.assetType) {
        conditions.push(eq(userAssets.assetType, input.assetType));
      }

      return ctx.db
        .select()
        .from(userAssets)
        .where(and(...conditions));
    }),

  // Delete an asset
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [asset] = await ctx.db
        .select()
        .from(userAssets)
        .where(
          and(
            eq(userAssets.id, input.id),
            eq(userAssets.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (!asset) throw new TRPCError({ code: "NOT_FOUND" });

      // Delete from R2
      await deleteFile(asset.storageKey);

      // Soft delete in DB
      await ctx.db
        .update(userAssets)
        .set({ isDeleted: true })
        .where(eq(userAssets.id, input.id));

      return { success: true };
    }),
});
