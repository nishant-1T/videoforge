import { Worker } from "bullmq";
import { redisConnection } from "@/lib/queue/client";
import { VIDEO_PIPELINE_QUEUE } from "@/lib/queue/queues";
import type { VideoPipelineJobData } from "@/lib/queue/producer";
import { db } from "@/lib/db/client";
import { videos, videoAssets } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { generateVideoScript } from "@/lib/ai/scriptGenerator";
import { generateTTS } from "@/lib/ai/tts";
import { generateSceneImage } from "@/lib/ai/imageGenerator";
import { selectBackgroundMusic, generateVolumeDucking } from "@/lib/ai/musicSelector";
import { generateAnimationCode } from "@/lib/ai/animationGenerator";
import { triggerRemotionRender } from "@/lib/remotion/lambda";

export function startPipelineWorker() {
  const worker = new Worker<VideoPipelineJobData>(
    VIDEO_PIPELINE_QUEUE,
    async (job) => {
      const { videoId, userId, prompt, language, aspectRatio, voiceId } = job.data;
      console.log(`🎬 Starting pipeline for video ${videoId}`);

      try {
        // Step 1: Generate Script
        await job.updateProgress(5);
        console.log(`📝 Generating script for video ${videoId}`);

        const script = await generateVideoScript({
          prompt,
          platform: "youtube_shorts",
          language,
          targetDuration: 30,
        });

        await db
          .update(videos)
          .set({ script, status: "generating", updatedAt: new Date() })
          .where(eq(videos.id, videoId));

        // Step 2: Generate all assets in parallel
        await job.updateProgress(15);
        console.log(`🎨 Generating assets for ${script.scenes.length} scenes`);

        const assetResults = await Promise.all(
          script.scenes.map(async (scene, index) => {
            const [ttsResult, imageResult] = await Promise.all([
              generateTTS(videoId, index, userId, scene.narration, language, voiceId),
              generateSceneImage(videoId, index, userId, scene.visualDescription, aspectRatio as "9:16" | "1:1" | "16:9"),
            ]);

            // Store assets in DB
            await db.insert(videoAssets).values([
              {
                videoId,
                sceneIndex: index,
                assetType: "audio",
                source: language === "en" ? "elevenlabs" : "sarvam",
                storageKey: ttsResult.storageKey,
                url: ttsResult.audioUrl,
                durationMs: ttsResult.durationMs,
                metadata: { wordTimestamps: ttsResult.wordTimestamps },
              },
              {
                videoId,
                sceneIndex: index,
                assetType: "image",
                source: "flux",
                storageKey: imageResult.storageKey,
                url: imageResult.imageUrl,
              },
            ]);

            return {
              sceneIndex: index,
              narration: scene.narration,
              visualDescription: scene.visualDescription,
              duration: scene.duration,
              imageUrl: imageResult.imageUrl,
              audioUrl: ttsResult.audioUrl,
              durationMs: ttsResult.durationMs,
              wordTimestamps: ttsResult.wordTimestamps,
            };
          })
        );

        // Step 3: Select background music
        await job.updateProgress(60);
        const musicTrack = await selectBackgroundMusic(script.metadata.mood);

        const totalDurationMs = assetResults.reduce((s, r) => s + r.durationMs, 0);
        const speechSegments = assetResults.map((r) => ({
          start: assetResults
            .slice(0, r.sceneIndex)
            .reduce((s, prev) => s + prev.durationMs, 0),
          end:
            assetResults
              .slice(0, r.sceneIndex)
              .reduce((s, prev) => s + prev.durationMs, 0) + r.durationMs,
        }));
        const duckingKeyframes = generateVolumeDucking(totalDurationMs, speechSegments);

        // Step 4: Generate animation code
        await job.updateProgress(70);
        console.log(`🎭 Generating animation code for video ${videoId}`);

        const compositionName = `VideoComp_${videoId.replace(/-/g, "")}`;
        const animationCode = await generateAnimationCode(compositionName, assetResults, {
          mood: script.metadata.mood,
          pacing: script.metadata.pacing,
          aspectRatio,
          musicUrl: musicTrack?.url,
          musicDuckingKeyframes: duckingKeyframes,
        });

        // Step 5: Trigger Remotion Lambda render
        await job.updateProgress(80);
        console.log(`🚀 Triggering render for video ${videoId}`);

        await db
          .update(videos)
          .set({
            status: "rendering",
            remotionCompositionId: compositionName,
            remotionInputProps: {
              scenes: assetResults,
              musicUrl: musicTrack?.url,
              musicDuckingKeyframes: duckingKeyframes,
            },
            musicTrackId: musicTrack?.id ?? null,
            updatedAt: new Date(),
          })
          .where(eq(videos.id, videoId));

        const renderResult = await triggerRemotionRender({
          videoId,
          userId,
          compositionCode: animationCode,
          compositionName,
          inputProps: {
            scenes: assetResults,
            musicUrl: musicTrack?.url,
            musicDuckingKeyframes: duckingKeyframes,
          },
          aspectRatio: aspectRatio as "9:16" | "1:1" | "16:9",
          durationInFrames: Math.ceil((totalDurationMs / 1000) * 30),
        });

        // Step 6: Update video with final URLs
        await job.updateProgress(100);
        await db
          .update(videos)
          .set({
            status: "completed",
            videoUrl: renderResult.videoUrl,
            thumbnailUrl: renderResult.thumbnailUrl,
            storageKey: renderResult.storageKey,
            fileSizeBytes: renderResult.fileSizeBytes,
            durationSec: Math.ceil(totalDurationMs / 1000),
            renderId: renderResult.renderId,
            title: script.metadata.title ?? prompt.slice(0, 100),
            updatedAt: new Date(),
          })
          .where(eq(videos.id, videoId));

        console.log(`✅ Pipeline complete for video ${videoId}`);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`❌ Pipeline failed for video ${videoId}:`, message);

        await db
          .update(videos)
          .set({
            status: "failed",
            errorMessage: message,
            updatedAt: new Date(),
          })
          .where(eq(videos.id, videoId));

        throw err;
      }
    },
    {
      connection: redisConnection,
      concurrency: 3,
    }
  );

  worker.on("completed", (job) => {
    console.log(`✅ Job ${job.id} completed`);
  });

  worker.on("failed", (job, err) => {
    console.error(`❌ Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
