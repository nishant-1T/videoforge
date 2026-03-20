import axios from "axios";
import { uploadFromUrl, storageKeys } from "@/lib/storage/r2";

const REPLICATE_API = "https://api.replicate.com/v1";

export async function generateSceneImage(
  videoId: string,
  sceneIndex: number,
  userId: string,
  visualDescription: string,
  aspectRatio: "9:16" | "1:1" | "16:9" = "9:16"
): Promise<{ imageUrl: string; storageKey: string }> {
  const aspectMap = {
    "9:16": "9:16",
    "1:1": "1:1",
    "16:9": "16:9",
  };

  const enhancedPrompt = `${visualDescription}, cinematic quality, 4K, professional photography, vivid colors, sharp focus`;

  // Start prediction
  const createResponse = await axios.post(
    `${REPLICATE_API}/models/black-forest-labs/flux-schnell/predictions`,
    {
      input: {
        prompt: enhancedPrompt,
        aspect_ratio: aspectMap[aspectRatio],
        output_format: "jpg",
        output_quality: 80,
        go_fast: true,
        num_outputs: 1,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.REPLICATE_API_KEY}`,
        "Content-Type": "application/json",
        Prefer: "wait",
      },
    }
  );

  let prediction = createResponse.data;

  // Poll if not complete (Prefer: wait may return immediately)
  let attempts = 0;
  while (prediction.status !== "succeeded" && prediction.status !== "failed" && attempts < 30) {
    await new Promise((r) => setTimeout(r, 2000));
    const pollResponse = await axios.get(
      `${REPLICATE_API}/predictions/${prediction.id}`,
      {
        headers: { Authorization: `Bearer ${process.env.REPLICATE_API_KEY}` },
      }
    );
    prediction = pollResponse.data;
    attempts++;
  }

  if (prediction.status === "failed" || !prediction.output?.[0]) {
    throw new Error(`Image generation failed: ${prediction.error ?? "No output"}`);
  }

  const imageOutputUrl = prediction.output[0];
  const key = storageKeys.sceneImage(userId, videoId, sceneIndex);
  const imageUrl = await uploadFromUrl(key, imageOutputUrl);

  return { imageUrl, storageKey: key };
}

// Fetch stock video/image from Pexels as fallback
export async function fetchPexelsMedia(
  query: string,
  type: "photos" | "videos" = "photos"
): Promise<string | null> {
  try {
    const response = await axios.get(
      `https://api.pexels.com/${type === "photos" ? "v1/search" : "videos/search"}`,
      {
        params: { query, per_page: 5, orientation: "portrait" },
        headers: { Authorization: process.env.PEXELS_API_KEY },
      }
    );

    const items =
      type === "photos" ? response.data.photos : response.data.videos;
    if (!items?.length) return null;

    const random = items[Math.floor(Math.random() * items.length)];
    return type === "photos"
      ? random.src?.large2x
      : random.video_files?.find((f: { quality: string }) => f.quality === "hd")?.link;
  } catch {
    return null;
  }
}
