"use client";

import { useCallback, useEffect, useState } from "react";
import { BLOG_REACTION_EMOJIS, type BlogReactionKey } from "@/lib/blog-engagement/constants";
import { readEngagementCsrfFromDocument } from "@/lib/blog-engagement/csrf-client";
import { ENGAGEMENT_CSRF_HEADER } from "@/lib/security/csrf-constants";

type ReactionCounts = Record<BlogReactionKey, number>;

type Summary = {
  counts: ReactionCounts;
  mine: BlogReactionKey | null;
  csrfToken?: string;
};

type BlogReactionsProps = {
  postSlug: string;
};

export default function BlogReactions({ postSlug }: BlogReactionsProps) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pending, setPending] = useState<BlogReactionKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/blog/${encodeURIComponent(postSlug)}/reactions`, { credentials: "same-origin" });
    if (!res.ok) return;
    const data = (await res.json()) as Summary;
    setSummary(data);
    if (data.csrfToken) setCsrfToken(data.csrfToken);
  }, [postSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const react = async (emoji: BlogReactionKey) => {
    setError(null);
    setPending(emoji);
    try {
      const res = await fetch(`/api/blog/${encodeURIComponent(postSlug)}/reactions`, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          [ENGAGEMENT_CSRF_HEADER]: readEngagementCsrfFromDocument() || csrfToken
        },
        body: JSON.stringify({ emoji })
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(payload?.error ?? "Could not save reaction.");
        return;
      }
      const data = (await res.json()) as Summary;
      setSummary(data);
      if (data.csrfToken) setCsrfToken(data.csrfToken);
    } finally {
      setPending(null);
    }
  };

  return (
    <section aria-label="Post reactions" className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">React</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose one reaction">
        {BLOG_REACTION_EMOJIS.map((item) => {
          const count = summary?.counts[item.key] ?? 0;
          const selected = summary?.mine === item.key;
          const isBusy = pending === item.key;
          return (
            <button
              key={item.key}
              type="button"
              disabled={Boolean(pending)}
              aria-pressed={selected}
              aria-label={`${item.label}, ${count} reactions`}
              onClick={() => void react(item.key)}
              className={`inline-flex min-w-[3.25rem] items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 ${
                selected
                  ? "border-accent bg-accent/15 text-foreground"
                  : "border-border bg-muted/30 text-foreground hover:border-accent/40"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {item.glyph}
              </span>
              <span className="tabular-nums text-xs text-muted-foreground">{count}</span>
              {isBusy ? <span className="sr-only">Saving</span> : null}
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}