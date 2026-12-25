import { NextResponse } from "next/server";
import { requireBlogUploadAdmin } from "@/lib/blog-images/admin-auth";
import { isBlogUploadPublicPath } from "@/lib/blog-images/constants";
import { checkUploadRateLimit } from "@/lib/blog-images/rate-limit";
import { deleteBlogImageFile } from "@/lib/blog-images/storage";
import { uploadBlogImageFromBuffer } from "@/lib/blog-images/upload";
import { prisma } from "@/lib/prisma";
import { collectReferencesFromPosts } from "@/lib/blog-images/references";
import { httpStatusForAdminError } from "@/lib/requireAdmin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const admin = await requireBlogUploadAdmin();
    const rate = checkUploadRateLimit(admin.email);
    if (!rate.ok) {
      return NextResponse.json({ error: rate.error }, { status: 429 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing image file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadBlogImageFromBuffer(buffer, file.size);
    return NextResponse.json(result);
  } catch (err) {
    const authStatus = httpStatusForAdminError(err);
    if (authStatus === 401 || authStatus === 403) {
      return NextResponse.json({ error: "Unauthorized" }, { status: authStatus });
    }
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireBlogUploadAdmin();

    const { searchParams } = new URL(request.url);
    const path = searchParams.get("path") ?? "";
    if (!isBlogUploadPublicPath(path)) {
      return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
    }

    const normalized = path.split("?")[0].split("#")[0];
    const posts = await prisma.blogPost.findMany({
      select: { coverImage: true, coverImageAlt: true, content: true }
    });
    const refs = collectReferencesFromPosts(posts);
    if (refs.has(normalized)) {
      return NextResponse.json({ error: "Image is still referenced by a blog post." }, { status: 409 });
    }

    const removed = await deleteBlogImageFile(normalized);
    if (!removed) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, path: normalized });
  } catch (err) {
    const authStatus = httpStatusForAdminError(err);
    if (authStatus === 401 || authStatus === 403) {
      return NextResponse.json({ error: "Unauthorized" }, { status: authStatus });
    }
    const message = err instanceof Error ? err.message : "Delete failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}