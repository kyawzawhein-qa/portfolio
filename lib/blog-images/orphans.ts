import { readdir } from "fs/promises";
import path from "path";
import {
  BLOG_UPLOAD_PUBLIC_PREFIX,
  getBlogUploadDir,
  isBlogUploadPublicPath
} from "@/lib/blog-images/constants";
import {
  collectReferencesFromPosts,
  extractBlogImagePathsFromMarkdown,
  type BlogPostImageRefs
} from "@/lib/blog-images/references";
import { deleteBlogImageFile } from "@/lib/blog-images/storage";

export type OrphanScanResult = {
  referenced: string[];
  onDisk: string[];
  orphans: string[];
};

export async function scanBlogImageOrphans(posts: BlogPostImageRefs[]): Promise<OrphanScanResult> {
  const referenced = [...collectReferencesFromPosts(posts)].sort();
  const referencedSet = new Set(referenced);
  const onDisk = await listBlogImagePublicPaths();
  const orphans = onDisk.filter((p) => !referencedSet.has(p)).sort();
  return { referenced, onDisk, orphans };
}

export async function listBlogImagePublicPaths(): Promise<string[]> {
  const dir = getBlogUploadDir();
  try {
    const entries = await readdir(dir);
    return entries
      .filter((name) => /^[a-f0-9]{20}\.webp$/.test(name))
      .map((name) => `${BLOG_UPLOAD_PUBLIC_PREFIX}/${name}`)
      .sort();
  } catch {
    return [];
  }
}

export async function cleanupBlogOrphans(
  posts: BlogPostImageRefs[],
  options?: { dryRun?: boolean }
): Promise<{ deleted: string[]; orphans: string[] }> {
  const dryRun = options?.dryRun !== false;
  const { orphans } = await scanBlogImageOrphans(posts);
  const deleted: string[] = [];

  if (!dryRun) {
    for (const publicPath of orphans) {
      if (!isBlogUploadPublicPath(publicPath)) continue;
      const ok = await deleteBlogImageFile(publicPath);
      if (ok) deleted.push(publicPath);
    }
  }

  return { deleted, orphans };
}

export async function deletePathsIfUnreferenced(paths: string[], posts: BlogPostImageRefs[]): Promise<string[]> {
  const refs = collectReferencesFromPosts(posts);
  const removed: string[] = [];
  for (const publicPath of paths) {
    if (!isBlogUploadPublicPath(publicPath)) continue;
    if (refs.has(publicPath.split("?")[0].split("#")[0])) continue;
    const ok = await deleteBlogImageFile(publicPath);
    if (ok) removed.push(publicPath);
  }
  return removed;
}

export function diffUnreferencedImagePaths(
  beforeContent: string,
  afterContent: string,
  beforeCover: string | null,
  afterCover: string | null
): string[] {
  const before = new Set<string>();
  const after = new Set<string>();

  for (const p of extractBlogImagePathsFromMarkdown(beforeContent)) before.add(p);
  for (const p of extractBlogImagePathsFromMarkdown(afterContent)) after.add(p);

  if (beforeCover && isBlogUploadPublicPath(beforeCover)) before.add(beforeCover.split("?")[0]);
  if (afterCover && isBlogUploadPublicPath(afterCover)) after.add(afterCover.split("?")[0]);

  return [...before].filter((p) => !after.has(p));
}