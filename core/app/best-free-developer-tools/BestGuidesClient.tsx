"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { BestGuideItem } from "@/lib/best-guides";

const GUIDES_PER_PAGE = 8;

interface BestGuidesClientProps {
  guides: BestGuideItem[];
}

export default function BestGuidesClient({ guides }: BestGuidesClientProps) {
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guides;
    return guides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.topTools.toLowerCase().includes(q)
    );
  }, [guides, query]);

  const totalPages = Math.max(1, Math.ceil(filteredGuides.length / GUIDES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * GUIDES_PER_PAGE;
  const paginatedGuides = filteredGuides.slice(startIndex, startIndex + GUIDES_PER_PAGE);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl text-[#eceef2]">Curated Best-of Open-Source Guides</h2>
          <p className="mt-1 text-xs text-white/50">
            Showing {filteredGuides.length === 0 ? 0 : startIndex + 1}–
            {Math.min(startIndex + GUIDES_PER_PAGE, filteredGuides.length)} of {filteredGuides.length} guides
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Filter guides (e.g. CRM, Analytics, AI)..."
          aria-label="Filter buyer guides"
          className="w-full sm:w-72 rounded-xl border border-white/10 bg-[#18191c] px-3.5 py-2 text-sm text-[#eceef2] placeholder:text-white/40 focus:border-cyan-400/50 focus:outline-none"
        />
      </div>

      {paginatedGuides.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {paginatedGuides.map((guide) => (
              <Link
                key={guide.slug}
                href={guide.href}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#18191c] p-5 transition-all hover:border-cyan-400/35 hover:bg-white/[0.04]"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200">
                      {guide.category}
                    </span>
                    <span className="text-xs font-semibold text-cyan-300 transition group-hover:translate-x-0.5">
                      Read Guide →
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#eceef2] transition group-hover:text-cyan-300">
                    {guide.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
                    {guide.summary}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                  <span className="shrink-0 text-white/45">Recommended Stack:</span>
                  <span className="truncate font-medium text-cyan-200">{guide.topTools}</span>
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Buyer guides pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-xs"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => goToPage(Math.max(1, safePage - 1))}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Previous
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - safePage) <= 1
                  )
                  .reduce<(number | "ellipsis")[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - arr[idx - 1] > 1) acc.push("ellipsis");
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    item === "ellipsis" ? (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-white/40">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => goToPage(item)}
                        aria-current={item === safePage ? "page" : undefined}
                        className={`min-w-[32px] rounded-lg px-2.5 py-1.5 font-semibold transition ${
                          item === safePage
                            ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100"
                            : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
              </div>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next →
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-6 py-12 text-center">
          <p className="text-sm text-white/70">No buyer guides matched &ldquo;{query}&rdquo;.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCurrentPage(1);
            }}
            className="mt-3 rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white"
          >
            Clear filter
          </button>
        </div>
      )}
    </section>
  );
}
