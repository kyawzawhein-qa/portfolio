import { getPostBySlug } from "@/lib/blog";

export async function isPublishedPostSlug(slug: string): Promise<boolean> {
  const post = await getPostBySlug(slug, { includeDrafts: false });
  return Boolean(post);
}