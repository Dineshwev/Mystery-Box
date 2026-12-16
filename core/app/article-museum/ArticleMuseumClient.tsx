"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Scale, Search, ShieldCheck, Star, X } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import NewsletterSignup from "@/components/NewsletterSignup";
import PaginationBar from "@/components/ui/PaginationBar";

const ARTICLES_PER_PAGE = 10;

type SortOption = "latest" | "oldest" | "a-z" | "z-a";

export type ArticleCardItem = {
  id: string;
  slug: string;
  tool_name?: string | null;
  published_at?: string | null;
  read_time?: string | null;
  title?: string | null;
  mystery_intro?: string | null;
  tags?: string[] | null;
  image_url?: string | null;
  tool_logo?: string | null;
  tool_stars?: number | null;
  tool_license?: string | null;
  tool_github_repo?: string | null;
};

function stripMarkdown(text: string | null | undefined): string {
  return (text || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatStars(stars?: number | null): string | null {
  if (!stars || stars <= 0) return null;
  return stars >= 1000 ? `${(stars / 1000).toFixed(1)}k` : stars.toLocaleString("en-US");
}

function formatDate(iso?: string | null): string {
  if (!iso) return "Recently";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function ArticleLogo({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 p-1.5">
      {!failed && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={`${name} logo`}
          width={24}
          height={24}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-6 w-6 rounded object-contain"
        />
      ) : (
        <span className="text-xs font-bold text-cyan-200">
          {(name || "OS").slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export default function ArticleMuseumClient({
  articles = [],
}: {
  articles: ArticleCardItem[];
}) {
  const [sortOption, setSortOption] = useState<SortOption>("latest");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  // Support /article-museum?search=... client-side so the Server Component stays Static/ISR
  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search).get("search")?.trim();
    if (q) setSearchQuery(q);
  }, []);

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const art of articles) {
      for (const rawTag of art.tags || []) {
        const tag = String(rawTag).trim().toLowerCase();
        if (!tag) continue;
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [articles]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = articles.filter((article) => {
      if (selectedTag !== "all") {
        const tagsLower = (article.tags || []).map((t) => String(t).trim().toLowerCase());
        if (!tagsLower.includes(selectedTag)) return false;
      }
      if (!q) return true;
      const haystack = `${article.title || ""} ${article.tool_name || ""} ${(article.tags || []).join(" ")} ${article.mystery_intro || ""}`.toLowerCase();
      return haystack.includes(q);
    });

    if (sortOption === "latest") {
      list.sort(
        (a, b) =>
          new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime()
      );
    } else if (sortOption === "oldest") {
      list.sort(
        (a, b) =>
          new Date(a.published_at || 0).getTime() - new Date(b.published_at || 0).getTime()
      );
    } else if (sortOption === "a-z") {
      list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    } else if (sortOption === "z-a") {
      list.sort((a, b) => (b.title || "").localeCompare(a.title || ""));
    }

    return list;
  }, [articles, searchQuery, selectedTag, sortOption]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTag, sortOption]);

  const isFiltered = Boolean(searchQuery.trim()) || selectedTag !== "all" || sortOption !== "latest";
  const featuredArticle = !isFiltered && currentPage === 1 && filteredAndSorted.length > 0 ? filteredAndSorted[0] : null;
  const gridPool = !isFiltered && filteredAndSorted.length > 0 ? filteredAndSorted.slice(1) : filteredAndSorted;
  const totalPages = Math.max(1, Math.ceil(gridPool.length / ARTICLES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ARTICLES_PER_PAGE;
  const gridArticles = gridPool.slice(startIndex, startIndex + ARTICLES_PER_PAGE);

  return (
    <div className="space-y-8 pb-16">
      <div className="pt-2">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Deep Dives" },
          ]}
        />
      </div>

      {/* Editorial Publication Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-cyan-300">
            The Cloud Rain Engineering Journal
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-0.5 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {filteredAndSorted.length} of {articles.length} technical deep dives
          </span>
          <Link
            href="/about#methodology"
            className="inline-flex items-center gap-1 text-xs text-white/50 hover:text-cyan-200 transition"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
            <span>Audit &amp; Editorial Standards →</span>
          </Link>
        </div>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl md:text-5xl">
          Open-Source Tool Deep Dives &amp; Self-Hosting Guides
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-slate-300">
          Hands-on engineering breakdowns of self-hostable open-source software, architecture trade-offs, SPDX licensing, and production Docker quickstarts.
        </p>
      </section>

      {/* Featured Lead Deep Dive (Magazine Hero) */}
      {featuredArticle && (
        <section className="overflow-hidden rounded-3xl border border-cyan-400/25 bg-gradient-to-br from-cyan-950/30 via-white/[0.03] to-slate-950/60">
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <Link
              href={`/article-museum/${featuredArticle.slug}`}
              className="group relative block p-4 sm:p-6 lg:col-span-5"
            >
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#050811] aspect-[1200/630]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    featuredArticle.tool_github_repo
                      ? `https://opengraph.githubassets.com/1/${featuredArticle.tool_github_repo}`
                      : `/api/og?title=${encodeURIComponent(featuredArticle.tool_name || featuredArticle.title || "Deep Dive")}&subtitle=${encodeURIComponent(stripMarkdown(featuredArticle.mystery_intro).slice(0, 90))}&badge=${encodeURIComponent("FEATURED DEEP DIVE")}&category=${encodeURIComponent("Open Source")}`
                  }
                  alt={`${featuredArticle.title || featuredArticle.tool_name} cover`}
                  width={1200}
                  height={630}
                  className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.02]"
                />
              </div>
            </Link>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                    Latest Featured Deep Dive
                  </span>
                  {featuredArticle.tool_name && (
                    <span className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                      {featuredArticle.tool_name}
                    </span>
                  )}
                  {formatStars(featuredArticle.tool_stars) && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                      <Star className="h-3 w-3 fill-amber-300/30" />
                      {formatStars(featuredArticle.tool_stars)}
                    </span>
                  )}
                  {featuredArticle.tool_license && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-mono text-white/70">
                      <Scale className="h-3 w-3 text-white/40" />
                      {featuredArticle.tool_license}
                    </span>
                  )}
                </div>

                <h2 className="mt-4 font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
                  <Link
                    href={`/article-museum/${featuredArticle.slug}`}
                    className="transition hover:text-cyan-200"
                  >
                    {featuredArticle.title}
                  </Link>
                </h2>

                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-300">
                  {stripMarkdown(featuredArticle.mystery_intro)}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2.5 text-xs text-slate-400">
                  <ArticleLogo
                    src={featuredArticle.tool_logo}
                    name={featuredArticle.tool_name || featuredArticle.title || "OS"}
                  />
                  <div>
                    <p className="font-medium text-white/85">By Dinesh Regar</p>
                    <p className="text-[11px] text-slate-400">
                      {formatDate(featuredArticle.published_at)} · {featuredArticle.read_time || "6 min read"}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/article-museum/${featuredArticle.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-cyan-300 px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200"
                >
                  <span>Read Full Deep Dive</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search, Topic Filter & Sort Toolbar */}
      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search deep dives by tool name, SaaS replaced, or topic..."
              className="w-full rounded-xl border border-white/15 bg-black/60 py-2.5 pl-10 pr-9 text-sm text-white placeholder-white/40 focus:border-cyan-400/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "latest", label: "Latest" },
              { id: "oldest", label: "Oldest" },
              { id: "a-z", label: "A → Z" },
              { id: "z-a", label: "Z → A" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortOption(opt.id as SortOption)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  sortOption === opt.id
                    ? "bg-cyan-300 font-semibold text-slate-950"
                    : "border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {topTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedTag("all")}
              className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-wider transition ${
                selectedTag === "all"
                  ? "border border-cyan-400/40 bg-cyan-400/15 font-semibold text-cyan-200"
                  : "border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200"
              }`}
            >
              All Topics
            </button>
            {topTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? "all" : tag)}
                className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-wider transition ${
                  selectedTag === tag
                    ? "border border-cyan-400/40 bg-cyan-400/15 font-semibold text-cyan-200"
                    : "border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Articles Grid */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {!filteredAndSorted.length ? (
          <div className="col-span-1 md:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center space-y-3">
            <h2 className="font-display text-xl text-white">No matching deep dives found</h2>
            <p className="text-sm text-slate-400">Try clearing your search query or topic filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedTag("all");
              }}
              className="rounded-full bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-200 transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          gridArticles.map((article) => {
            const stars = formatStars(article.tool_stars);
            return (
              <article
                key={article.id}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-cyan-400/35 hover:bg-white/[0.05]"
              >
                <div>
                  <div className="mb-3.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ArticleLogo
                        src={article.tool_logo}
                        name={article.tool_name || article.title || "OS"}
                      />
                      <div className="min-w-0">
                        <span className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
                          {article.tool_name || "Deep Dive"}
                        </span>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatDate(article.published_at)} · {article.read_time || "5 min read"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {stars && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300/30" />
                          {stars}
                        </span>
                      )}
                      {article.tool_license && (
                        <span className="hidden sm:inline-flex rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-mono text-white/65">
                          {article.tool_license}
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="mb-2.5 font-display text-xl font-semibold leading-snug text-white group-hover:text-cyan-200 transition-colors">
                    <Link href={`/article-museum/${article.slug}`}>
                      {article.title}
                    </Link>
                  </h2>

                  <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-300">
                    {stripMarkdown(article.mystery_intro)}
                  </p>

                  <div className="mb-5 flex flex-wrap gap-1.5">
                    {(article.tags || []).slice(0, 4).map((tag: string) => (
                      <span
                        key={tag}
                        className="rounded-md border border-slate-800 bg-slate-950/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-[11px] text-slate-400">By Dinesh Regar</span>
                  <Link
                    href={`/article-museum/${article.slug}`}
                    className="inline-flex w-fit items-center gap-1.5 rounded-full bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200"
                  >
                    <span>Read Deep Dive</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </section>

      <PaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        ariaLabel="Deep dives pagination"
      />

      {/* Weekly Self-Hosted Email Digest Signup */}
      <NewsletterSignup variant="card" source="article-museum" />
    </div>
  );
}
