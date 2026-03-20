import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SceneSchema = z.object({
  narration: z.string(),
  visualDescription: z.string(),
  duration: z.number().min(1).max(15),
  transitionType: z.enum(["cut", "fade", "slide"]),
});

const ScriptSchema = z.object({
  scenes: z.array(SceneSchema).min(1).max(10),
  metadata: z.object({
    mood: z.string(),
    pacing: z.string(),
    targetPlatform: z.string(),
    hookSentence: z.string().optional(),
    title: z.string().optional(),
  }),
});

export type VideoScript = z.infer<typeof ScriptSchema>;

const PLATFORM_GUIDELINES: Record<string, string> = {
  youtube_shorts:
    "YouTube Shorts (9:16, 60s max). Hook in first 2s. Vertical video. Clear value in title.",
  instagram_reels:
    "Instagram Reels (9:16, 90s max). Trending audio use. Visual appeal first.",
  tiktok: "TikTok (9:16, 60s). Trend-aware, fast pacing, Gen-Z friendly tone.",
};

const SYSTEM_PROMPT = `You are an expert short-form video scriptwriter.
Your job is to create compelling, viral-worthy video scripts that follow proven content patterns.

Key principles:
1. HOOK: First 2 seconds must grab attention immediately
2. VALUE: Deliver clear, actionable value quickly
3. RETENTION: Use pattern interrupts, curiosity gaps, and pace changes
4. CTA: End with clear next action (like/follow/comment)

Return ONLY valid JSON matching the schema. No markdown. No explanations.`;

export async function generateVideoScript({
  prompt,
  platform = "youtube_shorts",
  language = "en",
  targetDuration = 30,
  style,
  existingScript,
}: {
  prompt: string;
  platform?: string;
  language?: string;
  targetDuration?: number;
  style?: string;
  existingScript?: unknown;
}): Promise<VideoScript> {
  const platformGuide = PLATFORM_GUIDELINES[platform] ?? PLATFORM_GUIDELINES.youtube_shorts;
  const langNote = language !== "en" ? `Write narration in ${language}. Visual descriptions in English.` : "";
  const styleNote = style ? `Style: ${style}.` : "";
  const refineNote = existingScript
    ? `You are REFINING this existing script: ${JSON.stringify(existingScript)}\n\nApply the user's instruction below.\n\n`
    : "";

  const userMessage = `${refineNote}Create a ${targetDuration}-second short-form video script about:
"${prompt}"

Platform: ${platformGuide}
${langNote}
${styleNote}

Requirements:
- Generate ${Math.ceil(targetDuration / 8)}-${Math.ceil(targetDuration / 5)} scenes
- Total duration should be ~${targetDuration} seconds
- Each scene: 3-8 seconds
- First scene narration must be a hook (surprising fact, question, or bold claim)
- Visual descriptions should be cinematic and specific for AI image generation

Return this JSON structure:
{
  "scenes": [
    {
      "narration": "text to speak",
      "visualDescription": "detailed scene description for image generation",
      "duration": 5,
      "transitionType": "cut"
    }
  ],
  "metadata": {
    "mood": "energetic",
    "pacing": "fast",
    "targetPlatform": "${platform}",
    "hookSentence": "first line of narration",
    "title": "suggested video title"
  }
}`;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await client.messages.create({
        model: "claude-opus-4-5",
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage }],
      });

      const text =
        response.content[0].type === "text" ? response.content[0].text : "";
      const cleaned = text.replace(/```json\n?|\n?```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      const validated = ScriptSchema.parse(parsed);
      return validated;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`Script generation attempt ${attempt + 1} failed:`, lastError.message);

      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }

  throw new Error(`Script generation failed after 3 attempts: ${lastError?.message}`);
}
