import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { unlink } from "fs/promises";
import path from "path";
import { collectReferencesFromPosts } from "@/lib/blog-images/references";
import { isBlogUploadPublicPath } from "@/lib/blog-images/constants";
import { isSafeUploadRelativePath, listUploadMediaFiles } from "@/lib/media-library";
import { prisma } from "@/lib/prisma";
import { httpStatusForAdminError, requireAdminApi } from "@/lib/requireAdmin";

// GET - List upload media files (root uploads + blog/ subdirectory)
export async function GET() {
  try {
    await requireAdminApi();
    const { uploads, blog } = await listUploadMediaFiles();
    return NextResponse.json({
      success: true,
      data: { uploads, blog },
      /** @deprecated Use data.uploads + data.blog */
      legacy: [...uploads, ...blog]
    });
  } catch (err) {
    const status = httpStatusForAdminError(err);
    if (status === 401 || status === 403) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status });
    }
    return NextResponse.json({ success: false, error: "Failed to read media files" }, { status: 500 });
  }
}

async function isBlogImageInUse(publicUrl: string): Promise<boolean> {
  const posts = await prisma.blogPost.findMany({
    select: { coverImage: true, coverImageAlt: true, content: true }
  });
  return collectReferencesFromPosts(posts).has(publicUrl.split("?")[0].split("#")[0]);
}

// DELETE - Delete a media file under public/uploads
export async function DELETE(request: NextRequest) {
  try {
    await requireAdminApi();
    const body = (await request.json()) as { filename?: string; relativePath?: string };
    const relativePath = (body.relativePath ?? body.filename ?? "").trim();

    if (!isSafeUploadRelativePath(relativePath)) {
      return NextResponse.json({ success: false, error: "Invalid file path" }, { status: 400 });
    }

    const publicUrl = relativePath.startsWith("blog/")
      ? `/uploads/${relativePath}`
      : `/uploads/${relativePath}`;

    if (isBlogUploadPublicPath(publicUrl)) {
      if (await isBlogImageInUse(publicUrl)) {
        return NextResponse.json(
          {
            success: false,
            error: "File is in use by a blog post. Remove references before deleting.",
            inUse: true
          },
          { status: 409 }
        );
      }
    } else {
      const rootName = path.basename(relativePath);
      const profile = await prisma.profile.findFirst({
        where: { OR: [{ profileImage: publicUrl }, { resumeUrl: publicUrl }] }
      });
      const project = await prisma.project.findFirst({ where: { imageUrl: publicUrl } });
      const testimonial = await prisma.testimonial.findFirst({ where: { imageUrl: publicUrl } });

      if (profile || project || testimonial) {
        return NextResponse.json(
          {
            success: false,
            error: "File is in use. Remove it from all places before deleting.",
            inUse: true
          },
          { status: 409 }
        );
      }
    }

    const filePath = path.join(process.cwd(), "public", "uploads", ...relativePath.split("/"));
    await unlink(filePath);

    revalidatePath("/admin/media");

    return NextResponse.json({ success: true, message: "File deleted successfully" });
  } catch (err) {
    const status = httpStatusForAdminError(err);
    if (status === 401 || status === 403) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status });
    }
    return NextResponse.json({ success: false, error: "Failed to delete file" }, { status: 500 });
  }
}