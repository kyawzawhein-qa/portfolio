import { readdir, stat } from "fs/promises";
import path from "path";
import { BLOG_UPLOAD_SUBDIR, BLOG_UPLOAD_PUBLIC_PREFIX } from "@/lib/blog-images/constants";

export type MediaLibraryFile = {
  name: string;
  /** Path segment under `public/uploads` (e.g. `profile-1.jpg`, `blog/abc.webp`) */
  relativePath: string;
  url: string;
  section: "uploads" | "blog";
};

export function shouldIncludeUploadEntry(name: string, isDirectory: boolean): boolean {
  if (isDirectory) return false;
  if (name.startsWith(".")) return false;
  return true;
}

async function listFilesInDir(absoluteDir: string, section: "uploads" | "blog", relativePrefix: string): Promise<MediaLibraryFile[]> {
  let entries: string[];
  try {
    entries = await readdir(absoluteDir);
  } catch {
    return [];
  }

  const files: MediaLibraryFile[] = [];
  for (const name of entries) {
    const full = path.join(absoluteDir, name);
    const info = await stat(full);
    if (!shouldIncludeUploadEntry(name, info.isDirectory())) continue;

    const relativePath = relativePrefix ? `${relativePrefix}/${name}` : name;
    const url = section === "blog" ? `${BLOG_UPLOAD_PUBLIC_PREFIX}/${name}` : `/uploads/${name}`;
    files.push({ name, relativePath, url, section });
  }

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listUploadMediaFiles(): Promise<{ uploads: MediaLibraryFile[]; blog: MediaLibraryFile[] }> {
  const uploadsRoot = path.join(process.cwd(), "public", "uploads");
  const blogDir = path.join(uploadsRoot, BLOG_UPLOAD_SUBDIR);

  const [uploads, blog] = await Promise.all([
    listFilesInDir(uploadsRoot, "uploads", ""),
    listFilesInDir(blogDir, "blog", BLOG_UPLOAD_SUBDIR)
  ]);

  return { uploads, blog };
}

export function isSafeUploadRelativePath(relativePath: string): boolean {
  if (!relativePath || relativePath.includes("..")) return false;
  if (relativePath.startsWith("/") || relativePath.startsWith(".")) return false;
  if (relativePath === BLOG_UPLOAD_SUBDIR || relativePath.startsWith(`${BLOG_UPLOAD_SUBDIR}/`)) {
    const rest = relativePath.slice(BLOG_UPLOAD_SUBDIR.length + 1);
    return /^[a-f0-9]{20}\.webp$/.test(rest);
  }
  return !relativePath.includes("/");
}