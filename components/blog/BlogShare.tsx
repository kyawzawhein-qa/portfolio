"use client";

import { Check, Link2, Share2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

type BlogShareProps = {
  url: string;
  title: string;
};

function isSafeShareUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export default function BlogShare({ url, title }: BlogShareProps) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const safeUrl = isSafeShareUrl(url) ? url : "";

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const encoded = useMemo(
    () => ({
      url: encodeURIComponent(safeUrl),
      title: encodeURIComponent(title)
    }),
    [safeUrl, title]
  );

  const shareLinks = useMemo(
    () => [
      {
        id: "x",
        label: "Share on X",
        href: `https://twitter.com/intent/tweet?url=${encoded.url}&text=${encoded.title}`
      },
      {
        id: "linkedin",
        label: "Share on LinkedIn",
        href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded.url}`
      },
      {
        id: "facebook",
        label: "Share on Facebook",
        href: `https://www.facebook.com/sharer/sharer.php?u=${encoded.url}`
      }
    ],
    [encoded]
  );

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", safeUrl);
    }
  }, [safeUrl]);

  const nativeShare = useCallback(async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({ title, url: safeUrl });
    } catch {
      /* user dismissed */
    }
  }, [title, safeUrl]);

  if (!safeUrl) return null;

  return (
    <section aria-label="Share this post" className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Share</h2>
      <div className="flex flex-wrap items-center gap-2">
        {canNativeShare ? (
          <button
            type="button"
            onClick={() => void nativeShare()}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-foreground transition hover:border-accent/40 hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Share2 className="h-4 w-4" aria-hidden />
            Share
          </button>
        ) : null}
        {shareLinks.map((link) => (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-foreground transition hover:border-accent/40 hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {link.label}
          </a>
        ))}
        <button
          type="button"
          onClick={() => void copyLink()}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-foreground transition hover:border-accent/40 hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-live="polite"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </section>
  );
}