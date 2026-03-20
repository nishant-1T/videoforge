import { videoPipelineQueue, ttsQueue, imageGenQueue, renderQueue } from "./queues";

export interface VideoPipelineJobData {
  videoId: string;
  userId: string;
  prompt: string;
  templateId?: string;
  language: string;
  aspectRatio: "9:16" | "1:1" | "16:9";
  voiceId?: string;
  isRerender?: boolean;
}

export interface TTSJobData {
  videoId: string;
  sceneIndex: number;
  narrationText: string;
  language: string;
  voiceId: string;
}

export interface ImageGenJobData {
  videoId: string;
  sceneIndex: number;
  visualDescription: string;
  aspectRatio: string;
  style?: string;
}

export interface RenderJobData {
  videoId: string;
  userId: string;
  compositionId: string;
  inputProps: Record<string, unknown>;
  aspectRatio: string;
  durationInFrames: number;
}

export async function enqueueVideoPipeline(data: VideoPipelineJobData) {
  return videoPipelineQueue.add("pipeline", data, {
    jobId: `pipeline-${data.videoId}`,
  });
}

export async function enqueueTTS(data: TTSJobData) {
  return ttsQueue.add("tts", data, {
    jobId: `tts-${data.videoId}-${data.sceneIndex}`,
  });
}

export async function enqueueImageGen(data: ImageGenJobData) {
  return imageGenQueue.add("image-gen", data, {
    jobId: `img-${data.videoId}-${data.sceneIndex}`,
  });
}

export async function enqueueRender(data: RenderJobData) {
  return renderQueue.add("render", data, {
    jobId: `render-${data.videoId}`,
  });
}
