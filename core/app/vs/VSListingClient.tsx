"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import PaginationBar from "@/components/ui/PaginationBar";

const COMPARISONS_PER_PAGE = 18;

type Comparison = {
  id: string;
  slug: string;
  tool_a: string;
  tool_b: string;
  created_at: string;
  logo_a?: string | null;
  logo_b?: string | null;
};

function MiniLogo({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 p-1">
      {!failed && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={`${name} logo`}
          width={22}
          height={22}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-5 w-5 rounded object-contain"
        />
      ) : (
        <span className="text-[10px] font-bold text-cyan-200">
          {(name || "?").slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

interface VSListingClientProps {
  comparisons: Comparison[];
}

type SortOption = "latest" | "oldest" | "az";

export default function VSListingClient({ comparisons }: VSListingClientProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("latest");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, sortBy]);

  const filteredAndSorted = useMemo(() => {
    let result = comparisons;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.tool_a.toLowerCase().includes(q) ||
          c.tool_b.toLowerCase().includes(q)
      );
    }

    result = [...result].sort((a, b) => {
      if (sortBy === "latest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === "oldest") {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === "az") {
        return a.tool_a.localeCompare(b.tool_a);
      }
      return 0;
    });

    return result;
  }, [comparisons, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / COMPARISONS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * COMPARISONS_PER_PAGE;
  const paginatedComparisons = filteredAndSorted.slice(startIndex, startIndex + COMPARISONS_PER_PAGE);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <input
              type="text"
              placeholder="Search comparisons (e.g. Jira, Firebase, Notion)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder-white/30 outline-none focus:border-cyan-400/40 transition-colors"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-white/50 mr-2">Sort by:</span>
            {(
              [
                { id: "latest", label: "Latest First" },
                { id: "oldest", label: "Oldest First" },
                { id: "az", label: "A→Z" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSortBy(opt.id)}
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                  sortBy === opt.id
                    ? "border-cyan-300 bg-cyan-300 text-slate-950 font-semibold"
                    : "border-white/20 text-white/70 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Jump Popular Comparisons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/40 mr-1">
            Top Matches:
          </span>
          {["Jira", "Firebase", "Notion", "Google Analytics", "Heroku", "Algolia"].map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setSearch(search === term ? "" : term)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                search === term
                  ? "bg-cyan-400 text-slate-950 font-bold"
                  : "border border-white/10 bg-white/5 text-white/70 hover:border-cyan-400/30 hover:bg-white/10 hover:text-white"
              }`}
            >
              vs {term}
            </button>
          ))}
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="text-xs text-white/40 hover:text-white underline ml-1"
            >
              Clear filter
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-white/40">
        <p>
          Showing {filteredAndSorted.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + COMPARISONS_PER_PAGE, filteredAndSorted.length)} of {filteredAndSorted.length} comparisons
        </p>
        {totalPages > 1 && (
          <span className="text-xs">
            Page {safePage} of {totalPages}
          </span>
        )}
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
          <p className="text-white/50">No comparisons found matching your search.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedComparisons.map((c) => (
            <Link
              key={c.id}
              href={`/vs/${c.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:bg-white/[0.05]"
            >
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <MiniLogo src={c.logo_a} name={c.tool_a} />
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
                    vs
                  </span>
                  <MiniLogo src={c.logo_b} name={c.tool_b} />
                </div>
                <h3 className="font-semibold text-white group-hover:text-cyan-300 transition-colors">
                  {c.tool_a} vs {c.tool_b}
                </h3>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-white/40">
                  {new Date(c.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                  })}
                </span>
                <span className="text-xs font-medium text-white/30 group-hover:text-cyan-300 transition-colors">
                  View →
                </span>
              </div>
            </Link>
            ))}
          </div>

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            ariaLabel="Comparisons pagination"
          />
        </div>
      )}
    </div>
  );
}
