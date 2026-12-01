import { createHash } from "crypto";
import sharp from "sharp";
import {
  MAX_OUTPUT_WIDTH,
  MIN_WEBP_QUALITY,
  START_WEBP_QUALITY,
  TARGET_OUTPUT_BYTES
} from "@/lib/blog-images/constants";

export type ProcessedBlogImage = {
  buffer: Buffer;
  fileName: string;
  publicPath: string;
  width: number;
  height: number;
  byteSize: number;
};

export async function processBlogImage(input: Buffer, kind: "jpeg" | "png" | "webp" | "gif"): Promise<ProcessedBlogImage> {
  let pipeline = sharp(input, { animated: false, failOn: "error" })
    .rotate()
    .resize({ width: MAX_OUTPUT_WIDTH, withoutEnlargement: true });

  const encoded = await encodeWebpUnderTarget(await pipeline.webp({ quality: START_WEBP_QUALITY }).toBuffer());
  const meta = await sharp(encoded).metadata();
  const hash = createHash("sha256").update(encoded).digest("hex").slice(0, 20);
  const fileName = `${hash}.webp`;
  return buildResult(encoded, fileName, meta.width ?? MAX_OUTPUT_WIDTH, meta.height ?? 0);
}

async function encodeWebpUnderTarget(initial: Buffer): Promise<Buffer> {
  let quality = START_WEBP_QUALITY;
  let best = initial;

  while (quality >= MIN_WEBP_QUALITY) {
    const candidate = await sharp(initial).webp({ quality, effort: 4 }).toBuffer();
    best = candidate;
    if (candidate.byteLength <= TARGET_OUTPUT_BYTES) return candidate;
    quality -= 6;
  }

  if (best.byteLength > TARGET_OUTPUT_BYTES) {
    const meta = await sharp(best).metadata();
    const width = meta.width ?? MAX_OUTPUT_WIDTH;
    const smaller = await sharp(best)
      .resize({ width: Math.max(320, Math.floor(width * 0.85)), withoutEnlargement: true })
      .webp({ quality: MIN_WEBP_QUALITY, effort: 4 })
      .toBuffer();
    best = smaller;
  }

  return best;
}

function buildResult(buffer: Buffer, fileName: string, width: number, height: number): ProcessedBlogImage {
  return {
    buffer,
    fileName,
    publicPath: `/uploads/blog/${fileName}`,
    width,
    height,
    byteSize: buffer.byteLength
  };
}