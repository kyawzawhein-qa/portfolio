import Link from "next/link";
import { PlainText } from "@/components/PlainText";
import { approveBlogCommentForm, deleteBlogCommentForm } from "@/app/api/actions/blog/comments";
import { listPendingComments } from "@/lib/blog-engagement/comments";
import { requireAdmin } from "@/lib/requireAdmin";
import { createAdminCsrfToken } from "@/lib/security/csrf";

export const dynamic = "force-dynamic";

export default async function AdminBlogCommentsPage() {
  const session = await requireAdmin();
  const adminCsrf = createAdminCsrfToken(session.user?.email ?? "");
  const pending = await listPendingComments();

  return (
    <div className="space-y-6">
      <div className="glass-card p-6">
        <h1 className="text-2xl font-bold text-foreground">Comment moderation</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          New comments stay hidden until you approve them.{" "}
          <Link href="/admin/blog" className="text-accent hover:underline">
            Back to blog
          </Link>
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="glass-card p-6 text-sm text-muted-foreground">No comments waiting for review.</div>
      ) : (
        <ul className="space-y-4">
          {pending.map((item) => (
            <li key={item.publicId} className="glass-card space-y-3 p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <PlainText text={item.authorName} className="font-semibold text-foreground block" />
                <p className="text-xs text-muted-foreground">{item.createdAt.toLocaleString()}</p>
              </div>
              <p className="text-sm">
                Post:{" "}
                <Link href={`/blog/${item.postSlug}`} className="text-accent hover:underline">
                  {item.postSlug}
                </Link>
              </p>
              <PlainText text={item.body} className="text-sm text-foreground block" />
              <div className="flex flex-wrap gap-2 pt-2">
                <form action={approveBlogCommentForm}>
                  <input type="hidden" name="publicId" value={item.publicId} />
                  <input type="hidden" name="postSlug" value={item.postSlug} />
                  <input type="hidden" name="csrf" value={adminCsrf} />
                  <button
                    type="submit"
                    className="rounded-lg border border-accent/40 bg-accent/15 px-4 py-2 text-sm font-medium text-accent hover:bg-accent/25"
                  >
                    Approve
                  </button>
                </form>
                <form action={deleteBlogCommentForm}>
                  <input type="hidden" name="publicId" value={item.publicId} />
                  <input type="hidden" name="postSlug" value={item.postSlug} />
                  <input type="hidden" name="csrf" value={adminCsrf} />
                  <button
                    type="submit"
                    className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-500/20 dark:text-red-400"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}