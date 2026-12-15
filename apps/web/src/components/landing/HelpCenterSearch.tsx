"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";

export type HelpArticle = {
  title: string;
  description: string;
  href: string;
  category: string;
};

export function HelpCenterSearch({ articles }: { articles: HelpArticle[] }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return articles;
    return articles.filter(
      (article) =>
        article.title.toLowerCase().includes(term) ||
        article.description.toLowerCase().includes(term) ||
        article.category.toLowerCase().includes(term),
    );
  }, [articles, query]);

  return (
    <div>
      <div className="relative">
        <label htmlFor="help-search" className="sr-only">
          Search help articles
        </label>
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id="help-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for help..."
          className="w-full rounded-full border border-slate-300 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-purple focus:outline-none focus:ring-2 focus:ring-purple/20"
        />
      </div>

      <p className="mt-4 text-sm text-slate-500" role="status">
        {query
          ? `${results.length} article${results.length === 1 ? "" : "s"} match "${query.trim()}"`
          : `${articles.length} articles`}
      </p>

      <ul className="mt-6 space-y-3">
        {results.map((article) => (
          <li key={article.href}>
            <Link
              href={article.href}
              className="group flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-purple/30 hover:shadow-md"
            >
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-purple">
                  {article.category}
                </span>
                <h3 className="mt-1 text-base font-semibold text-slate-900 font-heading">
                  {article.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 font-sans-body">
                  {article.description}
                </p>
              </div>
              <ArrowUpRight
                className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-purple"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>

      {results.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-heading font-semibold text-slate-900">No articles found</p>
          <p className="mt-1 text-sm text-slate-500 font-sans-body">
            Try a different search term, or{" "}
            <Link href="/contact" className="font-medium text-purple hover:underline">
              contact support
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
