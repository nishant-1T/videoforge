import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { templates } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";

export const templatesRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        category: z.string().optional(),
        aspectRatio: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(templates.isActive, true)];

      if (input.category) {
        conditions.push(eq(templates.category, input.category));
      }
      if (input.aspectRatio) {
        conditions.push(
          sql`${templates.supportedAspectRatios}::jsonb @> ${JSON.stringify([input.aspectRatio])}::jsonb`
        );
      }

      return ctx.db
        .select()
        .from(templates)
        .where(and(...conditions))
        .orderBy(templates.usageCount);
    }),

  get: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [template] = await ctx.db
        .select()
        .from(templates)
        .where(and(eq(templates.id, input.id), eq(templates.isActive, true)))
        .limit(1);

      return template ?? null;
    }),
});
