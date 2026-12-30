"use client";

import { useRef, useState } from "react";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { uploadBlogImageFile } from "@/lib/blog-images/client-upload";
import { adminField, adminGhostBtn, adminPanel } from "@/lib/admin-ui";

type BlogCoverImageFieldProps = {
  coverImage: string | null;
  coverImageAlt: string;
  onCoverImageChange: (url: string | null) => void;
  onCoverImageAltChange: (alt: string) => void;
};

export function BlogCoverImageField({
  coverImage,
  coverImageAlt,
  onCoverImageChange,
  onCoverImageAltChange
}: BlogCoverImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const result = await uploadBlogImageFile(file);
      onCoverImageChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={`space-y-3 md:col-span-2 ${adminPanel}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground/85">Cover image (optional)</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className={`${adminGhostBtn} px-3 py-1.5 text-xs`}
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {coverImage ? "Replace" : "Upload"}
          </button>
          {coverImage ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => onCoverImageChange(null)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-700 hover:border-red-400/50 disabled:opacity-50 dark:text-red-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          ) : null}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          void handleFile(file);
          e.target.value = "";
        }}
      />

      {error ? <p className="text-xs text-red-700 dark:text-red-300">{error}</p> : null}

      {coverImage ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="overflow-hidden rounded-lg border border-border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverImage} alt={coverImageAlt || "Cover preview"} className="max-h-48 w-full max-w-sm object-cover" />
          </div>
          <label className="block flex-1 space-y-1 text-sm">
            <span className="text-muted-foreground">Alt text</span>
            <input
              value={coverImageAlt}
              onChange={(e) => onCoverImageAltChange(e.target.value)}
              className={adminField}
              placeholder="Describe the cover for accessibility and SEO"
            />
          </label>
        </div>
      ) : (
        <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <ImageIcon className="h-4 w-4" />
          JPEG, PNG, WebP, or GIF up to 5 MB — stored under <code className="text-accent/80">public/uploads/blog</code>.
        </p>
      )}
    </div>
  );
}