import { beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.fn();
const create = vi.fn();
const update = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        engagementRateBucket: { findUnique, create, update }
      })
  }
}));

describe("checkPersistedRateLimit", () => {
  beforeEach(() => {
    findUnique.mockReset();
    create.mockReset();
    update.mockReset();
  });

  it("allows the first hit in a window", async () => {
    const { checkPersistedRateLimit } = await import("@/lib/blog-engagement/db-rate-limit");
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue({ count: 1 });
    const result = await checkPersistedRateLimit("k", { windowMs: 60_000, max: 3 });
    expect(result.ok).toBe(true);
  });

  it("blocks when max exceeded", async () => {
    const { checkPersistedRateLimit } = await import("@/lib/blog-engagement/db-rate-limit");
    findUnique.mockResolvedValue({ count: 3 });
    const result = await checkPersistedRateLimit("k", { windowMs: 60_000, max: 3 });
    expect(result.ok).toBe(false);
  });
});