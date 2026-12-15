import { notFound } from "next/navigation";

import { ContentArticle } from "@/components/landing/ContentArticle";
import { findBySlug, guides } from "@/lib/content/site-content";

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = findBySlug(guides, slug);
  return {
    title: guide ? `${guide.title} - GETVNT Guides` : "Guides - GETVNT",
    description: guide?.excerpt ?? "Step-by-step GETVNT guides.",
  };
}

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = findBySlug(guides, slug);
  if (!guide) notFound();

  return (
    <ContentArticle
      badge="Guide"
      title={guide.title}
      meta={guide.date}
      excerpt={guide.excerpt}
      body={guide.body}
      backHref="/guides"
      backLabel="Back to all guides"
    />
  );
}
