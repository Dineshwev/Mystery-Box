"use client";

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel?: string;
}

export default function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  ariaLabel = "Pagination",
}: PaginationBarProps) {
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const handleSelect = (page: number) => {
    const next = Math.min(Math.max(1, page), totalPages);
    onPageChange(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const pageItems = Array.from({ length: totalPages }, (_, i) => i + 1)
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
    }, []);

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-xs"
    >
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => handleSelect(safePage - 1)}
        className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        ← Previous
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        {pageItems.map((item, idx) =>
          item === "ellipsis" ? (
            <span key={`ellipsis-${idx}`} className="px-1.5 text-white/40">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => handleSelect(item)}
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
        onClick={() => handleSelect(safePage + 1)}
        className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next →
      </button>
    </nav>
  );
}
