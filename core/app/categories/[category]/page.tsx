import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";
import { getApprovedToolsCatalog } from "@/lib/cached-catalog";
import Breadcrumbs from "@/components/Breadcrumbs";
import {
  CATEGORIES_DATA,
  getAllCategorySlugs,
  getCategoryMeta,
} from "@/lib/categories";
import { findMatchingBestGuides } from "@/lib/best-guides";
import CategoryPageClient from "./CategoryPageClient";

// Category listings are fixed public catalog pages; refresh daily and 404 unknown slugs statically.
export const revalidate = 86400;
export const dynamicParams = false;

interface CategoryPageProps {
  params: {
    category: string;
  };
}

export async function generateStaticParams() {
  return getAllCategorySlugs().map((slug) => ({
    category: slug,
  }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const meta = getCategoryMeta(params.category);
  if (!meta) return {};

  const siteUrl = getSiteUrl().replace(/\/$/, "");
  const canonicalUrl = `${siteUrl}/categories/${meta.slug}`;
  const title = `Best Open-Source ${meta.label} (2026 Free & Self-Hosted Directory)`;
  const description = `${meta.description} Compare GitHub stars, SPDX licenses, Docker Compose quickstarts, and $0 self-hosted SaaS replacements.`;

  return {
    title: { absolute: `${title} | The Cloud Rain` },
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${meta.label} – Open Source Tools Directory`,
      description,
      url: canonicalUrl,
      siteName: "The Cloud Rain",
      type: "website",
      images: [
        {
          url: `${siteUrl}/api/og?title=${encodeURIComponent(`Best Open-Source ${meta.label}`)}&category=${encodeURIComponent(meta.label)}`,
          width: 1200,
          height: 630,
          alt: `Open-Source ${meta.label}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.label} – Open Source Tools Directory`,
      description,
      images: [
        `${siteUrl}/api/og?title=${encodeURIComponent(`Best Open-Source ${meta.label}`)}&category=${encodeURIComponent(meta.label)}`,
      ],
    },
  };
}

function toolMatchesCategory(
  rawCat: string,
  haystack: string,
  categoryMeta: any
): boolean {
  const labelLower = categoryMeta.label.toLowerCase();
  const rawLower = rawCat.toLowerCase();

  if (rawLower && (rawLower.includes(labelLower) || labelLower.includes(rawLower))) {
    return true;
  }

  const hayLower = haystack.toLowerCase();
  return categoryMeta.keywords.some((kw: string) => hayLower.includes(kw));
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const categoryMeta = getCategoryMeta(params.category);
  if (!categoryMeta) {
    notFound();
  }

  const siteUrl = getSiteUrl().replace(/\/$/, "");
  const allApprovedTools = await getApprovedToolsCatalog();

  // Filter tools for this category
  const matchingTools = allApprovedTools.filter((t) => {
    const cat = String(t.category || "");
    const haystack = `${String(t.name || "")} ${String(t.description || "")} ${cat} ${String(t.url || "")}`;
    return toolMatchesCategory(cat, haystack, categoryMeta);
  });

  const tools = matchingTools.map((t) => ({
    id: String(t.id || ""),
    name: String(t.name || ""),
    slug: String(t.slug || ""),
    description: String(t.description || ""),
    category: String(t.category || categoryMeta.label),
    url: String(t.url || ""),
    logo_url: t.logo_url ? String(t.logo_url) : null,
    github_stars: typeof t.github_stars === "number" ? t.github_stars : null,
  }));

  const allCategoriesNav = getAllCategorySlugs().map((slug) => {
    const m = CATEGORIES_DATA[slug];
    return {
      slug: m.slug,
      label: m.label,
      icon: m.icon,
    };
  });

  const matchingBestGuides = findMatchingBestGuides({
    category: categoryMeta.label,
    text: `${categoryMeta.description} ${categoryMeta.keywords.join(" ")}`,
    toolNames: tools.slice(0, 8).map((t) => t.name),
    limit: 3,
  });

  // Structured Data
  const breadcrumbListSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Explore Tools",
        item: `${siteUrl}/free-tools`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: categoryMeta.label,
        item: `${siteUrl}/categories/${categoryMeta.slug}`,
      },
    ],
  };

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Best Open-Source ${categoryMeta.label}`,
    description: categoryMeta.description,
    numberOfItems: tools.length,
    itemListElement: tools.slice(0, 30).map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.name,
      url: `${siteUrl}/tools/${tool.slug}`,
    })),
  };

  const faqPageSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: categoryMeta.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageSchema) }}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Explore Tools", href: "/free-tools" },
          { label: categoryMeta.label },
        ]}
      />

      <CategoryPageClient
        category={categoryMeta}
        tools={tools}
        allCategories={allCategoriesNav}
      />

      {matchingBestGuides.length > 0 && (
        <section className="border-t border-white/10 pt-6 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
            Related {categoryMeta.label} Buyer Guides
          </p>
          <div className="divide-y divide-white/[0.08]">
            {matchingBestGuides.map((guide) => (
              <Link
                key={guide.slug}
                href={guide.href}
                className="group flex flex-col gap-1 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-[#eceef2] transition-colors group-hover:text-sky-300">
                    {guide.title}
                  </span>
                  <p className="mt-0.5 text-xs text-white/55 line-clamp-1">
                    {guide.summary}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-sky-300/90 group-hover:translate-x-0.5 transition-transform">
                  Read guide →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
