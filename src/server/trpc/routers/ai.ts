import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { generateVideoScript } from "@/lib/ai/scriptGenerator";
import { nimChat } from "@/lib/ai/nimClient";

export const aiRouter = createTRPCRouter({
  // Preview script generation before committing credits to render
  generateScript: protectedProcedure
    .input(
      z.object({
        prompt: z.string().min(10).max(2000),
        platform: z
          .enum(["youtube_shorts", "instagram_reels", "tiktok"])
          .default("youtube_shorts"),
        language: z.string().default("en"),
        targetDuration: z.number().min(15).max(60).default(30),
        style: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const script = await generateVideoScript({
        prompt: input.prompt,
        platform: input.platform,
        language: input.language,
        targetDuration: input.targetDuration,
        style: input.style,
      });
      return { script };
    }),

  // Refine an existing script with user instructions
  refineScript: protectedProcedure
    .input(
      z.object({
        currentScript: z.object({
          scenes: z.array(z.any()),
          metadata: z.any(),
        }),
        instructions: z.string().min(5).max(500),
      })
    )
    .mutation(async ({ input }) => {
      const refined = await generateVideoScript({
        prompt: `Refine this script: ${JSON.stringify(input.currentScript)}\n\nInstructions: ${input.instructions}`,
        platform: input.currentScript.metadata?.targetPlatform ?? "youtube_shorts",
        language: "en",
        targetDuration: 30,
        existingScript: input.currentScript,
      });
      return { script: refined };
    }),

  // Generate viral hook suggestions (uses NVIDIA NIM — no Anthropic key needed)
  suggestHooks: protectedProcedure
    .input(
      z.object({
        topic: z.string().min(5).max(200),
        count: z.number().int().min(3).max(10).default(5),
      })
    )
    .mutation(async ({ input }) => {
      const text = await nimChat({
        system: "You are a viral short-form video expert. Return only valid JSON arrays.",
        user: `Generate ${input.count} viral hook sentences for a short-form video about: "${input.topic}".

Each hook should:
- Start with a pattern interrupt (question, shocking stat, bold claim, or "How to")
- Be under 15 words
- Create immediate curiosity or urgency
- Be suitable for YouTube Shorts / Instagram Reels

Return ONLY a JSON array of strings. Example: ["Hook 1", "Hook 2"]`,
        maxTokens: 500,
      });

      try {
        const hooks = JSON.parse(text.replace(/```json\n?|\n?```/g, "").trim());
        return { hooks: Array.isArray(hooks) ? hooks : [] };
      } catch {
        return { hooks: [] };
      }
    }),
});
