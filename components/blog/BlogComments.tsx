"use client";

import Script from "next/script";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { PlainText } from "@/components/PlainText";
import { BLOG_COMMENT_BODY_MAX, BLOG_COMMENT_NAME_MAX } from "@/lib/blog-engagement/constants";
import { TURNSTILE_COMMENT_ACTION } from "@/lib/blog-engagement/turnstile";
import { readEngagementCsrfFromDocument } from "@/lib/blog-engagement/csrf-client";
import { ENGAGEMENT_CSRF_HEADER } from "@/lib/security/csrf-constants";

type PublicComment = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
};

type BlogCommentsProps = {
  postSlug: string;
  siteKey: string;
};

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
      reset: (widgetId: string) => void;
    };
  }
}

export default function BlogComments({ postSlug, siteKey }: BlogCommentsProps) {
  const [comments, setComments] = useState<PublicComment[]>([]);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "pending" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [csrfToken, setCsrfToken] = useState("");
  const formStartedAt = useRef(Date.now());

  const loadComments = useCallback(async () => {
    const res = await fetch(`/api/blog/${encodeURIComponent(postSlug)}/comments`);
    if (!res.ok) return;
    const data = (await res.json()) as { comments: PublicComment[]; csrfToken?: string };
    setComments(data.comments);
    if (data.csrfToken) setCsrfToken(data.csrfToken);
  }, [postSlug]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  useEffect(() => {
    if (!scriptReady || !widgetRef.current || !window.turnstile || widgetIdRef.current) return;
    widgetIdRef.current = window.turnstile.render(widgetRef.current, {
      sitekey: siteKey,
      action: TURNSTILE_COMMENT_ACTION,
      theme: "auto",
      callback: (token) => setTurnstileToken(token),
      "expired-callback": () => setTurnstileToken("")
    });
  }, [scriptReady, siteKey]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setStatus("submitting");

    try {
      const res = await fetch(`/api/blog/${encodeURIComponent(postSlug)}/comments`, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          [ENGAGEMENT_CSRF_HEADER]: readEngagementCsrfFromDocument() || csrfToken
        },
        body: JSON.stringify({
          name,
          comment,
          turnstileToken,
          formStartedAt: formStartedAt.current,
          website: honeypotRef.current?.value ?? ""
        })
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string; pending?: boolean };
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Could not submit comment.");
        return;
      }

      setStatus("pending");
      setMessage("Thanks — your comment is awaiting moderation.");
      setName("");
      setComment("");
      setTurnstileToken("");
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  };

  return (
    <section aria-label="Comments" className="space-y-6">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
      />

      <CommentList comments={comments} />

      <form onSubmit={(e) => void onSubmit(e)} className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
        <h2 className="text-lg font-semibold text-foreground">Leave a comment</h2>
        <p className="text-sm text-muted-foreground">Comments appear after review. Please be kind and concise.</p>

        <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden>
          <label htmlFor="blog-comment-website">Website</label>
          <input ref={honeypotRef} id="blog-comment-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <CommentField
          id="blog-comment-name"
          label="Name"
          value={name}
          onChange={setName}
          maxLength={BLOG_COMMENT_NAME_MAX}
        />
        <CommentTextarea
          id="blog-comment-body"
          label="Comment"
          value={comment}
          onChange={setComment}
          maxLength={BLOG_COMMENT_BODY_MAX}
        />

        <div ref={widgetRef} className="min-h-[65px]" />

        <button
          type="submit"
          disabled={status === "submitting" || !turnstileToken.trim()}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-950"
        >
          {status === "submitting" ? "Sending…" : "Post comment"}
        </button>

        {message ? (
          <p
            className={`text-sm ${status === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}
            role="status"
          >
            {message}
          </p>
        ) : null}
      </form>
    </section>
  );
}

function CommentList({ comments }: { comments: PublicComment[] }) {
  if (comments.length === 0) {
    return <p className="text-sm text-muted-foreground">No comments yet — be the first after moderation opens.</p>;
  }

  return (
    <ul className="space-y-4">
      {comments.map((item) => (
        <li key={item.id} className="rounded-xl border border-border bg-card/50 p-4">
          <PlainText text={item.authorName} className="text-sm font-semibold text-foreground block" />
          <p className="mt-1 text-xs text-muted-foreground">
            {new Date(item.createdAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric"
            })}
          </p>
          <PlainText text={item.body} className="mt-2 block text-sm text-foreground" />
        </li>
      ))}
    </ul>
  );
}

function CommentField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium text-foreground">
        {props.label}
      </label>
      <input
        id={props.id}
        name={props.id}
        type="text"
        required
        maxLength={props.maxLength}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
      />
    </div>
  );
}

function CommentTextarea(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium text-foreground">
        {props.label}
      </label>
      <textarea
        id={props.id}
        name={props.id}
        required
        rows={4}
        maxLength={props.maxLength}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
      />
    </div>
  );
}
