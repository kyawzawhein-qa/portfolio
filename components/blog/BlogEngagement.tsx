import BlogComments from "@/components/blog/BlogComments";
import BlogReactions from "@/components/blog/BlogReactions";
import BlogShare from "@/components/blog/BlogShare";
import { buildCanonicalPostShareUrl } from "@/lib/blog-engagement/share-url";
import { getSiteUrl } from "@/lib/blog";
import { getTurnstileSiteKey } from "@/lib/blog-engagement/turnstile";

type BlogEngagementProps = {
  postSlug: string;
  title: string;
};

export default function BlogEngagement({ postSlug, title }: BlogEngagementProps) {
  const siteKey = getTurnstileSiteKey();
  const shareUrl = buildCanonicalPostShareUrl(getSiteUrl(), postSlug);
  if (!shareUrl) return null;

  return (
    <div className="glass-card space-y-8 p-8">
      <BlogReactions postSlug={postSlug} />
      <BlogShare url={shareUrl} title={title} />
      <BlogComments postSlug={postSlug} siteKey={siteKey} />
    </div>
  );
}