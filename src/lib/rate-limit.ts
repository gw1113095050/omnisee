import redis from "./redis";

const PREFIX = "ratelimit:";

export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const windowStart = now - windowSeconds * 1000;
  const redisKey = `${PREFIX}${key}`;

  const multi = redis.multi();
  multi.zremrangebyscore(redisKey, 0, windowStart);
  multi.zcard(redisKey);
  multi.zadd(redisKey, now, `${now}-${Math.random()}`);
  multi.expire(redisKey, windowSeconds);

  const results = await multi.exec();
  if (!results) return { allowed: true, remaining: maxRequests };

  const [, , countResult] = results;
  const currentCount = (countResult?.[1] as number) ?? 0;

  const allowed = currentCount < maxRequests;
  const remaining = Math.max(0, maxRequests - currentCount - (allowed ? 1 : 0));

  return { allowed, remaining };
}
