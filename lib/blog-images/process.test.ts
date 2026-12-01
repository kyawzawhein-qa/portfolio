import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { processBlogImage } from "@/lib/blog-images/process";

describe("processBlogImage", () => {
  it("outputs content-hashed webp under size and width limits", async () => {
    const source = await sharp({
      create: { width: 2400, height: 600, channels: 3, background: { r: 20, g: 80, b: 140 } }
    })
      .png()
      .toBuffer();

    const result = await processBlogImage(source, "png");
    expect(result.publicPath).toMatch(/^\/uploads\/blog\/[a-f0-9]{20}\.webp$/);
    expect(result.width).toBeLessThanOrEqual(1600);
    expect(result.byteSize).toBeLessThanOrEqual(200 * 1024);
    expect(result.fileName).toMatch(/^[a-f0-9]{20}\.webp$/);
  });
});