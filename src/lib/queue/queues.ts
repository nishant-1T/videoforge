import { Queue } from "bullmq";
import { getRedisConnection } from "./client";

export const VIDEO_PIPELINE_QUEUE = "video-pipeline";
export const TTS_QUEUE = "tts";
export const IMAGE_GEN_QUEUE = "image-gen";
export const RENDER_QUEUE = "render";

// Lazy Queue singletons — created on first use to avoid Redis connection
// during Next.js build when UPSTASH_REDIS_URL is not set.
let _videoPipelineQueue: Queue | undefined;
let _ttsQueue: Queue | undefined;
let _imageGenQueue: Queue | undefined;
let _renderQueue: Queue | undefined;

function makeProxy(getter: () => Queue): Queue {
  return new Proxy({} as Queue, {
    get(_, prop: string | symbol) {
      const q = getter();
      const v = (q as unknown as Record<string | symbol, unknown>)[prop];
      return typeof v === "function" ? (v as Function).bind(q) : v;
    },
  });
}

export const videoPipelineQueue: Queue = makeProxy(() => {
  if (!_videoPipelineQueue) {
    _videoPipelineQueue = new Queue(VIDEO_PIPELINE_QUEUE, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 50 },
      },
    });
  }
  return _videoPipelineQueue;
});

export const ttsQueue: Queue = makeProxy(() => {
  if (!_ttsQueue) {
    _ttsQueue = new Queue(TTS_QUEUE, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: { count: 200 },
        removeOnFail: { count: 50 },
      },
    });
  }
  return _ttsQueue;
});

export const imageGenQueue: Queue = makeProxy(() => {
  if (!_imageGenQueue) {
    _imageGenQueue = new Queue(IMAGE_GEN_QUEUE, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 3000 },
        removeOnComplete: { count: 200 },
        removeOnFail: { count: 50 },
      },
    });
  }
  return _imageGenQueue;
});

export const renderQueue: Queue = makeProxy(() => {
  if (!_renderQueue) {
    _renderQueue = new Queue(RENDER_QUEUE, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 10000 },
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 25 },
      },
    });
  }
  return _renderQueue;
});
