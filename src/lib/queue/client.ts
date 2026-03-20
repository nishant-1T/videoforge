import { Redis } from "ioredis";

// Upstash Redis for BullMQ - lazy singleton to avoid issues during Next.js build
let _redisConnection: Redis | undefined;

export function getRedisConnection(): Redis {
  if (!_redisConnection) {
    const redisUrl = process.env.UPSTASH_REDIS_URL;
    if (!redisUrl) {
      throw new Error("UPSTASH_REDIS_URL environment variable is not set");
    }
    _redisConnection = new Redis(redisUrl, {
      maxRetriesPerRequest: null, // Required by BullMQ
      enableReadyCheck: false,
      lazyConnect: true,
    });
    _redisConnection.on("error", (err) => {
      if (process.env.NODE_ENV !== "test") {
        console.error("Redis connection error:", err);
      }
    });
  }
  return _redisConnection;
}

// Proxy for backwards compatibility with existing code using redisConnection directly
export const redisConnection = new Proxy({} as Redis, {
  get(_, prop: string | symbol) {
    const client = getRedisConnection();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? (value as Function).bind(client) : value;
  },
});
