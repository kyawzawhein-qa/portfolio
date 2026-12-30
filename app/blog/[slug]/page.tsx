import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogEngagement from "@/components/blog/BlogEngagement";
import BlogMarkdown from "@/components/BlogMarkdown";
import { getPostBySlug, getSiteUrl } from "@/lib/blog";

export const dynamic = "force-dynamic";

type PageProps = {
  params: { slug: string };
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPostBySlug(params.slug);
  if (!post) return { title: "Post not found" };

  const siteUrl = getSiteUrl();
  const ogImage = post.coverImage ? `${siteUrl}${post.coverImage}` : undefined;
  return {
    title: `${post.title} | Kyaw Zaw Hein`,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      url: `${siteUrl}/blog/${post.slug}`,
      ...(ogImage ? { images: [{ url: ogImage, alt: post.coverImageAlt || post.title }] } : {})
    },
    twitter: ogImage
      ? {
          card: "summary_large_image",
          title: post.title,
          description: post.description,
          images: [ogImage]
        }
      : undefined,
    alternates: {
      canonical: `/blog/${post.slug}`
    }
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const post = await getPostBySlug(params.slug);
  if (!post) notFound();

  return (
    <article className="space-y-6">
      {post.coverImage ? (
        <div className="glass-card overflow-hidden p-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverImage}
            alt={post.coverImageAlt || post.title}
            className="max-h-[420px] w-full object-cover"
            fetchPriority="high"
          />
        </div>
      ) : null}
      <div className="glass-card p-8">
        <Link href="/blog" className="text-sm text-accent hover:text-accent/80">
          ← Back to blog
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-foreground md:text-4xl">{post.title}</h1>
        {post.description ? <p className="mt-3 text-muted-foreground">{post.description}</p> : null}
        {post.date ? <p className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">{post.date}</p> : null}
      </div>
      <div className="glass-card p-8">
        <BlogMarkdown content={post.content} />
      </div>
      <BlogEngagement postSlug={post.slug} title={post.title} />
    </article>
  );
}