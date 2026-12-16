import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import slugify from "slugify";
import FreeToolsPageClient from "./FreeToolsPageClient";
import { getApprovedToolsCatalog } from "@/lib/cached-catalog";
import { isValidSlug } from "@/lib/seo/metadata-text";
import type { ScrapedTool, ToolCategory } from "@/lib/types/scraped-tools.types";

import { getApprovedSuccessToolCount } from "@/lib/tool-count";

const pagePath = "/free-tools";

// The directory is build/data driven and refreshes daily via ISR + Data Cache.
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const toolCount = await getApprovedSuccessToolCount();
  const pageTitle = `Open-Source Tools Directory (2026)`;
  const pageDescription = `Browse ${toolCount}+ verified open-source tools and free SaaS alternatives. Filter by GitHub stars, license, Docker setup, and SaaS replaced.`;

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: {
      canonical: pagePath
    },
    openGraph: {
      title: `${pageTitle} | The Cloud Rain`,
      description: pageDescription,
      url: `${siteUrl}${pagePath}`,
      images: [
        {
          url: `${siteUrl}/og-image.png`,
          width: 1200,
          height: 630,
          alt: "Open-Source Tools Directory"
        }
      ]
    }
  };
}

function buildToolSlug(row: any) {
  const explicitSlug = String(row?.slug || "").trim();
  if (explicitSlug) return explicitSlug;

  return slugify(String(row?.name || row?.title || ""), {
    lower: true,
    strict: true,
    trim: true
  });
}

function normalizeDbCategory(value: unknown): ToolCategory {
  const raw = String(value || "").trim().toLowerCase();

  if (["ui-kit", "ui kits", "ui kit"].includes(raw)) return "ui-kit";
  if (["course", "courses"].includes(raw)) return "course";
  if (["template", "templates"].includes(raw)) return "template";
  if (["ai-tool", "ai tools", "ai tool"].includes(raw)) return "ai-tool";
  if (["ui-component", "ui components", "component", "components"].includes(raw)) return "ui-component";
  return "other";
}

function mapOpenSourceTool(row: any): ScrapedTool {
  return {
    id: String(row?.id || ""),
    slug: buildToolSlug(row) || null,
    title: String(row?.name || row?.title || "Untitled"),
    description: row?.description ?? null,
    image_url: row?.image_url ?? row?.image ?? null,
    logo_url: row?.logo_url ?? null,
    webpage_url: String(row?.url || row?.webpage_url || ""),
    category: normalizeDbCategory(row?.category),
    raw_category: row?.category ? String(row.category) : null,
    github_stars: typeof row?.github_stars === "number" ? row.github_stars : null,
    language: row?.language ? String(row.language) : null,
    license: row?.license ? String(row.license) : null,
    pricing_info: row?.pricing_info ? String(row.pricing_info) : null,
    docker_ready: Boolean(
      row?.deployment_info?.docker ||
        row?.deployment_info?.docker_compose ||
        row?.deployment_info?.self_hosted
    ),
    source_site: row?.source_site ?? null,
    status: "approved",
    scraped_at: String(row?.created_at || row?.scraped_at || row?.inserted_at || row?.updated_at || new Date(0).toISOString()),
    reviewed_at: row?.reviewed_at ?? null,
    moderation_note: row?.moderation_note ?? null
  };
}

export default async function FreeToolsPage() {
  const uniqueRows = await getApprovedToolsCatalog();
  const initialTools = uniqueRows
    .map(mapOpenSourceTool)
    .filter((tool) => isValidSlug(tool.slug));

  const rawCounts = uniqueRows.reduce<Record<string, number>>((acc, r) => {
    const key = String(r?.category || "").trim();
    if (!key) return acc;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const counts: Record<string, number> = {
    All: initialTools.length,
    "Developer Tools": rawCounts["Developer Tools"] || 0,
    "Self-Hosting & Infrastructure": rawCounts["Self-Hosting & Infrastructure"] || 0,
    "Analytics & Search": rawCounts["Analytics & Search"] || 0,
    "Media & Utilities": rawCounts["Media & Utilities"] || 0,
    Productivity: rawCounts["Productivity"] || 0,
    "Community & Events": rawCounts["Community & Events"] || 0,
    "Business Tools": rawCounts["Business Tools"] || 0,
    Security: rawCounts["Security"] || 0,
    Miscellaneous: rawCounts["Miscellaneous"] || 0
  };

  return (
    <FreeToolsPageClient
      initialTools={initialTools}
      initialCount={initialTools.length}
      categoryCounts={counts}
    />
  );
}
