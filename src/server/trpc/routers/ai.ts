import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { generateVideoScript } from "@/lib/ai/scriptGenerator";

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
      const { generateVideoScript } = await import(
        "@/lib/ai/scriptGenerator"
      );
      const refined = await generateVideoScript({
        prompt: `Refine this script: ${JSON.stringify(input.currentScript)}\n\nInstructions: ${input.instructions}`,
        platform: input.currentScript.metadata?.targetPlatform ?? "youtube_shorts",
        language: "en",
        targetDuration: 30,
        existingScript: input.currentScript,
      });

      return { script: refined };
    }),

  // Generate viral hook suggestions
  suggestHooks: protectedProcedure
    .input(
      z.object({
        topic: z.string().min(5).max(200),
        count: z.number().int().min(3).max(10).default(5),
      })
    )
    .mutation(async ({ input }) => {
      const Anthropic = (await import("@anthropic-ai/sdk")).default;
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

      const response = await client.messages.create({
        model: "claude-opus-4-5",
        max_tokens: 500,
        messages: [
          {
            role: "user",
            content: `Generate ${input.count} viral hook sentences for a short-form video about: "${input.topic}".

Each hook should:
- Start with a pattern interrupt (question, shocking stat, bold claim, or "How to")
- Be under 15 words
- Create immediate curiosity or urgency
- Be suitable for YouTube Shorts / Instagram Reels

Return ONLY a JSON array of strings. Example: ["Hook 1", "Hook 2"]`,
          },
        ],
      });

      const text =
        response.content[0].type === "text" ? response.content[0].text : "[]";

      try {
        const hooks = JSON.parse(text.replace(/```json\n?|\n?```/g, "").trim());
        return { hooks: Array.isArray(hooks) ? hooks : [] };
      } catch {
        return { hooks: [] };
      }
    }),
});
