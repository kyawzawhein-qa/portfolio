"use server";

import { revalidatePath } from "next/cache";
import { approveCommentByPublicId, deleteCommentByPublicId } from "@/lib/blog-engagement/comments";
import { parsePostSlug, parsePublicCommentId } from "@/lib/blog-engagement/schema";
import { requireAdminAction } from "@/lib/requireAdmin";
import { verifyAdminCsrf } from "@/lib/security/csrf";
import { assertMutationOrigin } from "@/lib/security/origin";

async function moderateComment(formData: FormData, action: "approve" | "delete") {
  assertMutationOrigin();
  const session = await requireAdminAction();
  const csrf = String(formData.get("csrf") ?? "");
  const email = session.user?.email ?? "";
  if (!verifyAdminCsrf(email, csrf)) {
    throw new Error("Invalid CSRF token.");
  }

  const idParsed = parsePublicCommentId(String(formData.get("publicId") ?? ""));
  const slugParsed = parsePostSlug(String(formData.get("postSlug") ?? ""));
  if (!idParsed.ok || !slugParsed.ok) return;

  const record =
    action === "approve"
      ? await approveCommentByPublicId(idParsed.value)
      : await deleteCommentByPublicId(idParsed.value);

  if (!record || record.postSlug !== slugParsed.value) return;

  revalidatePath(`/blog/${slugParsed.value}`);
  revalidatePath("/admin/blog/comments");
}

export async function approveBlogCommentForm(formData: FormData) {
  await moderateComment(formData, "approve");
}

export async function deleteBlogCommentForm(formData: FormData) {
  await moderateComment(formData, "delete");
}