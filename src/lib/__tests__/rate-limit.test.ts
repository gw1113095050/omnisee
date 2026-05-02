import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../redis", () => ({
  default: {
    multi: vi.fn(),
  },
}));

import { checkRateLimit } from "../rate-limit";
import redis from "../redis";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows requests within rate limit", async () => {
    const mockMulti = {
      zremrangebyscore: vi.fn().mockReturnThis(),
      zcard: vi.fn().mockReturnThis(),
      zadd: vi.fn().mockReturnThis(),
      expire: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([
        [null, 1],
        [null, 1],
        [null, 2],
        [null, 1],
      ]),
    };
    vi.mocked(redis.multi).mockReturnValue(mockMulti as never);

    const result = await checkRateLimit("test", 5, 60);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
  });

  it("blocks requests over rate limit", async () => {
    const mockMulti = {
      zremrangebyscore: vi.fn().mockReturnThis(),
      zcard: vi.fn().mockReturnThis(),
      zadd: vi.fn().mockReturnThis(),
      expire: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([
        [null, 1],
        [null, 1],
        [null, 5],
        [null, 1],
      ]),
    };
    vi.mocked(redis.multi).mockReturnValue(mockMulti as never);

    const result = await checkRateLimit("test", 5, 60);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });
});
