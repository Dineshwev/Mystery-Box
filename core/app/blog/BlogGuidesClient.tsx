"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BestGuideItem } from "@/lib/best-guides";
import PaginationBar from "@/components/ui/PaginationBar";

const GUIDES_PER_PAGE = 8;

export type BlogGuideCard = BestGuideItem & {
  stackIcons: { name: string; src: string }[];
  isFeatured?: boolean;
};

export default function BlogGuidesClient({ guides }: { guides: BlogGuideCard[] }) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(guides.length / GUIDES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * GUIDES_PER_PAGE;
  const paginatedGuides = guides.slice(startIndex, startIndex + GUIDES_PER_PAGE);

  return (
    <div className="space-y-6 border-t border-white/10 pt-8">
      <div className="flex items-center justify-between text-xs text-white/50">
        <p>
          Showing{" "}
          <span className="font-semibold text-white">
            {guides.length === 0 ? 0 : startIndex + 1}–
            {Math.min(startIndex + GUIDES_PER_PAGE, guides.length)}
          </span>{" "}
          of {guides.length} buyer guides
        </p>
        <span>
          Page {safePage} of {totalPages}
        </span>
      </div>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {paginatedGuides.map((guide) => (
          <Link
            key={guide.slug}
            href={guide.href}
            className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14171c] p-6 transition-colors hover:border-white/25"
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300/85">
                    {guide.category}
                  </span>
                  {guide.isFeatured && (
                    <span className="rounded border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                      Featured
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-white/40">2026 Guide</span>
              </div>

              <h2 className="font-display text-xl font-bold text-white transition group-hover:text-sky-300">
                {guide.title}
              </h2>

              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-white/60">
                {guide.summary}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
              <div className="flex min-w-0 items-center gap-2.5">
                {guide.stackIcons.length > 0 && (
                  <div className="flex shrink-0 -space-x-1.5">
                    {guide.stackIcons.map((icon) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={icon.name}
                        src={icon.src}
                        alt={`${icon.name} logo`}
                        width={22}
                        height={22}
                        loading="lazy"
                        className="h-5.5 w-5.5 rounded-full border border-[#0d0f12] bg-[#0d0f12] object-contain p-0.5"
                      />
                    ))}
                  </div>
                )}
                <div className="truncate text-xs">
                  <span className="text-white/40">Stack: </span>
                  <span className="font-medium text-white/80">{guide.topTools}</span>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-sky-300 transition group-hover:text-white">
                Read <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      <PaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        ariaLabel="Buyer guides pagination"
      />
    </div>
  );
}
