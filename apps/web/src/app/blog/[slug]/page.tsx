import { notFound } from "next/navigation";

import { ContentArticle } from "@/components/landing/ContentArticle";
import { blogPosts, findBySlug } from "@/lib/content/site-content";

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = findBySlug(blogPosts, slug);
  return {
    title: post ? `${post.title} - GETVNT Blog` : "Blog - GETVNT",
    description: post?.excerpt ?? "Insights from the GETVNT team.",
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = findBySlug(blogPosts, slug);
  if (!post) notFound();

  return (
    <ContentArticle
      badge="Blog"
      title={post.title}
      meta={post.date}
      excerpt={post.excerpt}
      body={post.body}
      backHref="/blog"
      backLabel="Back to all posts"
    />
  );
}
