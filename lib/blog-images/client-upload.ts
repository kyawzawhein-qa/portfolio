export type BlogImageUploadResult = {
  url: string;
  path: string;
  width: number;
  height: number;
  bytes: number;
};

export async function uploadBlogImageFile(file: File): Promise<BlogImageUploadResult> {
  const formData = new FormData();
  formData.set("file", file);
  const response = await fetch("/api/blog/images", { method: "POST", body: formData });
  const payload = (await response.json()) as BlogImageUploadResult & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || "Image upload failed.");
  }
  return payload;
}