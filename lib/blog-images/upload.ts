import { processBlogImage } from "@/lib/blog-images/process";
import { saveBlogImageFile } from "@/lib/blog-images/storage";
import { validateImageUpload } from "@/lib/blog-images/validate";

export async function uploadBlogImageFromBuffer(buffer: Buffer, byteLength: number) {
  const validation = validateImageUpload(buffer, byteLength);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const processed = await processBlogImage(buffer, validation.kind);
  const publicPath = await saveBlogImageFile(processed.fileName, processed.buffer);

  return {
    url: publicPath,
    path: publicPath,
    width: processed.width,
    height: processed.height,
    bytes: processed.byteSize
  };
}