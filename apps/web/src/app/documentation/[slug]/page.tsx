import { notFound } from "next/navigation";

import { ContentArticle } from "@/components/landing/ContentArticle";
import { docs, findBySlug } from "@/lib/content/site-content";

export function generateStaticParams() {
  return docs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = findBySlug(docs, slug);
  return {
    title: doc ? `${doc.title} - GETVNT Documentation` : "Documentation - GETVNT",
    description: doc?.excerpt ?? "GETVNT developer documentation.",
  };
}

export default async function DocumentationArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = findBySlug(docs, slug);
  if (!doc) notFound();

  return (
    <ContentArticle
      badge="Documentation"
      title={doc.title}
      meta={doc.date}
      excerpt={doc.excerpt}
      body={doc.body}
      backHref="/documentation"
      backLabel="Back to documentation"
    />
  );
}
