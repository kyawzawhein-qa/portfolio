import { mkdir, readdir, stat, unlink, writeFile } from "fs/promises";
import path from "path";
import {
  BLOG_UPLOAD_PUBLIC_PREFIX,
  getBlogUploadDir,
  getBlogUploadQuotaBytes,
  isBlogUploadPublicPath
} from "@/lib/blog-images/constants";

export async function ensureBlogUploadDir(): Promise<string> {
  const dir = getBlogUploadDir();
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function getBlogUploadDirSizeBytes(): Promise<number> {
  const dir = getBlogUploadDir();
  try {
    const entries = await readdir(dir);
    let total = 0;
    for (const name of entries) {
      const full = path.join(dir, name);
      const info = await stat(full);
      if (info.isFile()) total += info.size;
    }
    return total;
  } catch {
    return 0;
  }
}

export async function assertQuotaAllows(bytesToAdd: number): Promise<void> {
  const quota = getBlogUploadQuotaBytes();
  const current = await getBlogUploadDirSizeBytes();
  if (current + bytesToAdd > quota) {
    const quotaMb = Math.round(quota / (1024 * 1024));
    throw new Error(
      `Blog image storage is full (${quotaMb} MB quota). Remove unused images or run orphan cleanup before uploading.`
    );
  }
}

export async function saveBlogImageFile(fileName: string, buffer: Buffer): Promise<string> {
  const safeName = path.basename(fileName);
  if (!/^[a-f0-9]{20}\.webp$/.test(safeName)) {
    throw new Error("Invalid image filename.");
  }
  await assertQuotaAllows(buffer.byteLength);
  const dir = await ensureBlogUploadDir();
  const fullPath = path.join(dir, safeName);
  await writeFile(fullPath, buffer);
  return `${BLOG_UPLOAD_PUBLIC_PREFIX}/${safeName}`;
}

export function publicPathToDiskPath(publicPath: string): string | null {
  if (!isBlogUploadPublicPath(publicPath)) return null;
  const name = path.basename(publicPath);
  return path.join(getBlogUploadDir(), name);
}

export async function deleteBlogImageFile(publicPath: string): Promise<boolean> {
  const disk = publicPathToDiskPath(publicPath);
  if (!disk) return false;
  try {
    await unlink(disk);
    return true;
  } catch {
    return false;
  }
}