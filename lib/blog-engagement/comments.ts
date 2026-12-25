import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { parseCommentBody, parseCommentName } from "@/lib/blog-engagement/schema";

export type PublicComment = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
};

function toPublic(comment: { publicId: string; authorName: string; body: string; createdAt: Date }): PublicComment {
  return {
    id: comment.publicId,
    authorName: comment.authorName,
    body: comment.body,
    createdAt: comment.createdAt.toISOString()
  };
}

function fingerprintFor(visitorId: string, postSlug: string, body: string): string {
  return createHash("sha256").update(`${visitorId}:${postSlug}:${body}`, "utf8").digest("hex");
}

export async function listApprovedComments(postSlug: string): Promise<PublicComment[]> {
  const rows = await prisma.blogComment.findMany({
    where: { postSlug, approved: true },
    orderBy: { createdAt: "asc" },
    select: { publicId: true, authorName: true, body: true, createdAt: true }
  });
  return rows.map(toPublic);
}

export async function createPendingComment(input: {
  postSlug: string;
  authorName: string;
  body: string;
  visitorId: string | null;
}) {
  const nameParsed = parseCommentName(input.authorName);
  const bodyParsed = parseCommentBody(input.body);
  if (!nameParsed.ok) return { ok: false as const, error: nameParsed.error };
  if (!bodyParsed.ok) return { ok: false as const, error: bodyParsed.error };

  const visitorKey = input.visitorId ?? "anon";
  const fingerprint = fingerprintFor(visitorKey, input.postSlug, bodyParsed.value);

  try {
    const comment = await prisma.$transaction(async (tx) => {
      await tx.blogCommentFingerprint.create({ data: { fingerprint } });

      return tx.blogComment.create({
        data: {
          postSlug: input.postSlug,
          authorName: nameParsed.value,
          body: bodyParsed.value,
          approved: false,
          visitorId: input.visitorId
        },
        select: { publicId: true }
      });
    });

    return { ok: true as const, publicId: comment.publicId };
  } catch (error: unknown) {
    const code = typeof error === "object" && error && "code" in error ? (error as { code: string }).code : "";
    if (code === "P2002") {
      return { ok: false as const, error: "Duplicate comment." };
    }
    throw error;
  }
}

export async function listPendingComments() {
  return prisma.blogComment.findMany({
    where: { approved: false },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      publicId: true,
      postSlug: true,
      authorName: true,
      body: true,
      createdAt: true
    }
  });
}

export async function approveCommentByPublicId(publicId: string) {
  const existing = await prisma.blogComment.findUnique({
    where: { publicId },
    select: { publicId: true, postSlug: true, approved: true }
  });
  if (!existing || existing.approved) return null;
  return prisma.blogComment.update({ where: { publicId }, data: { approved: true } });
}

export async function deleteCommentByPublicId(publicId: string) {
  const existing = await prisma.blogComment.findUnique({ where: { publicId }, select: { publicId: true } });
  if (!existing) return null;
  return prisma.blogComment.delete({ where: { publicId } });
}