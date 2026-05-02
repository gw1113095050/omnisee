import Redis from "ioredis";

const globalForRedis = globalThis as unknown as { _redis: Redis | undefined };

function createRedis(): Redis {
  return new Redis(process.env.REDIS_URL!, {
    keyPrefix: "omnisee:",
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 200, 2000);
    },
  });
}

const redis = globalForRedis._redis ?? createRedis();

if (process.env.NODE_ENV !== "production") {
  globalForRedis._redis = redis;
}

export default redis;
