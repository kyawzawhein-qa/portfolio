"use client";

import { useState, useEffect, useCallback } from "react";
import { Trash2, AlertCircle } from "lucide-react";

type MediaFile = {
  name: string;
  relativePath: string;
  url: string;
  section: "uploads" | "blog";
};

type MediaListResponse = {
  success: boolean;
  data?: { uploads: MediaFile[]; blog: MediaFile[] };
  error?: string;
};

function isImageFile(name: string) {
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(name);
}

export function MediaLibrary() {
  const [uploadFiles, setUploadFiles] = useState<MediaFile[]>([]);
  const [blogFiles, setBlogFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fetchMediaFiles = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/media");
      const data: MediaListResponse = await response.json();

      if (data.success && data.data) {
        setUploadFiles(data.data.uploads);
        setBlogFiles(data.data.blog);
        setError(null);
      } else {
        setError("Failed to load media files");
      }
    } catch {
      setError("Error fetching media files");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMediaFiles();
  }, [fetchMediaFiles]);

  const handleDelete = async (file: MediaFile) => {
    if (!confirm(`Delete ${file.relativePath}?`)) return;

    try {
      setDeleting(file.relativePath);
      const response = await fetch("/api/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ relativePath: file.relativePath })
      });

      const data = await response.json();

      if (data.success) {
        setUploadFiles((prev) => prev.filter((f) => f.relativePath !== file.relativePath));
        setBlogFiles((prev) => prev.filter((f) => f.relativePath !== file.relativePath));
        showToast("File deleted successfully", "success");
        await fetch("/api/revalidate?path=/admin/media");
      } else {
        showToast(data.error || "Failed to delete file", "error");
      }
    } catch {
      showToast("Error deleting file", "error");
    } finally {
      setDeleting(null);
    }
  };

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const totalCount = uploadFiles.length + blogFiles.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading media files...</div>
      </div>
    );
  }

  function renderGrid(files: MediaFile[], emptyHint: string) {
    if (files.length === 0) {
      return <p className="text-sm text-muted-foreground">{emptyHint}</p>;
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {files.map((file) => (
          <div
            key={file.relativePath}
            className="group relative overflow-hidden rounded-lg border border-border bg-muted hover:border-border"
          >
            <div className="relative aspect-square bg-muted">
              {isImageFile(file.name) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={file.url} alt={file.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-muted">
                  <div className="text-center">
                    <div className="text-2xl">📄</div>
                    <div className="mt-2 max-w-full truncate px-2 text-xs text-muted-foreground">{file.name}</div>
                  </div>
                </div>
              )}

              <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => void handleDelete(file)}
                  disabled={deleting === file.relativePath}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-2 text-sm font-medium text-foreground hover:bg-rose-600 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deleting === file.relativePath ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>

            <div className="border-t border-border p-3">
              <p className="max-w-full truncate text-xs font-medium text-foreground/85" title={file.name}>
                {file.name}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{file.url}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast ? (
        <div
          className={`rounded-lg p-4 ${
            toast.type === "success"
              ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-500/15 text-rose-800 dark:text-rose-300"
          }`}
        >
          {toast.message}
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2 rounded-lg bg-rose-500/15 p-4 text-rose-800 dark:text-rose-300">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      ) : null}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Media gallery</h3>
          <p className="text-sm text-muted-foreground">{totalCount} files</p>
        </div>
        <button
          type="button"
          onClick={() => void fetchMediaFiles()}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground/85 hover:bg-muted"
        >
          Refresh
        </button>
      </div>

      {totalCount === 0 ? (
        <div className="rounded-lg border border-border bg-muted/50 py-12 text-center">
          <p className="text-muted-foreground">No media files uploaded yet.</p>
          <p className="text-sm text-muted-foreground">Use profile/project fields or the blog editor to upload images.</p>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">General uploads</h4>
            {renderGrid(uploadFiles, "No files in public/uploads yet.")}
          </section>

          <section className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Blog images</h4>
            {renderGrid(blogFiles, "No files in public/uploads/blog yet.")}
          </section>
        </>
      )}
    </div>
  );
}