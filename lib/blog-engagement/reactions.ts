import { prisma } from "@/lib/prisma";
import { isBlogReactionKey, type BlogReactionKey } from "@/lib/blog-engagement/constants";

export type ReactionCounts = Record<BlogReactionKey, number>;

export function emptyReactionCounts(): ReactionCounts {
  return {
    heart: 0,
    clap: 0,
    lightbulb: 0,
    fire: 0,
    think: 0
  };
}

export async function getReactionSummary(postSlug: string, visitorId: string | null) {
  const rows = await prisma.blogReaction.groupBy({
    by: ["emoji"],
    where: { postSlug },
    _count: { emoji: true }
  });

  const counts = emptyReactionCounts();
  for (const row of rows) {
    if (isBlogReactionKey(row.emoji)) {
      const value = Math.min(Math.max(row._count.emoji, 0), 2_147_483_647);
      counts[row.emoji] = value;
    }
  }

  let mine: BlogReactionKey | null = null;
  if (visitorId) {
    const existing = await prisma.blogReaction.findUnique({
      where: { postSlug_visitorId: { postSlug, visitorId } }
    });
    if (existing && isBlogReactionKey(existing.emoji)) {
      mine = existing.emoji;
    }
  }

  return { counts, mine };
}

/** One reaction per visitor per post — updates emoji if they change their pick. */
export async function upsertReaction(postSlug: string, visitorId: string, emoji: BlogReactionKey) {
  return prisma.$transaction(async (tx) => {
    return tx.blogReaction.upsert({
      where: { postSlug_visitorId: { postSlug, visitorId } },
      create: { postSlug, visitorId, emoji },
      update: { emoji }
    });
  });
}