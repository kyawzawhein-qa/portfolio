export type AllowedImageKind = "jpeg" | "png" | "webp" | "gif";

const SVG_MARKERS = ["<svg", "<?xml", "image/svg"];

export function detectImageKind(buffer: Buffer): AllowedImageKind | null {
  if (buffer.length < 3) return null;

  const head = buffer.subarray(0, 12);
  const textStart = buffer.subarray(0, Math.min(buffer.length, 256)).toString("utf8").toLowerCase();
  if (SVG_MARKERS.some((marker) => textStart.includes(marker))) {
    return null;
  }

  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpeg";
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "png";
  if (head[0] === 0x47 && head[1] === 0x49 && head[2] === 0x46) return "gif";
  if (
    buffer.length >= 12 &&
    head[0] === 0x52 &&
    head[1] === 0x49 &&
    head[2] === 0x46 &&
    head[3] === 0x46 &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export function validateImageUpload(buffer: Buffer, byteLength: number): { ok: true; kind: AllowedImageKind } | { ok: false; error: string } {
  if (byteLength <= 0) return { ok: false, error: "Empty file." };
  if (byteLength > 5 * 1024 * 1024) return { ok: false, error: "File too large (max 5 MB)." };

  const kind = detectImageKind(buffer);
  if (!kind) {
    return { ok: false, error: "Only JPEG, PNG, WebP, or GIF images are allowed (SVG is not permitted)." };
  }
  return { ok: true, kind };
}