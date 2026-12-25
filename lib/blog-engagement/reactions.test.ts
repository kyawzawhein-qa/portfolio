import { beforeEach, describe, expect, it, vi } from "vitest";

const upsert = vi.fn();
const groupBy = vi.fn();
const findUnique = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: (fn: (tx: { blogReaction: { upsert: typeof upsert } }) => Promise<unknown>) =>
      fn({ blogReaction: { upsert } }),
    blogReaction: {
      upsert,
      groupBy,
      findUnique
    }
  }
}));

describe("one reaction per visitor", () => {
  beforeEach(() => {
    upsert.mockReset();
    groupBy.mockReset().mockResolvedValue([]);
    findUnique.mockReset().mockResolvedValue(null);
  });

  it("upserts on the unique postSlug+visitorId key", async () => {
    const { upsertReaction } = await import("@/lib/blog-engagement/reactions");
    upsert.mockResolvedValue({ id: 1 });
    await upsertReaction("my-slug", "visitor-abc", "heart");
    expect(upsert).toHaveBeenCalledWith({
      where: { postSlug_visitorId: { postSlug: "my-slug", visitorId: "visitor-abc" } },
      create: { postSlug: "my-slug", visitorId: "visitor-abc", emoji: "heart" },
      update: { emoji: "heart" }
    });
  });
});