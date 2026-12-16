import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { getSiteUrl } from "@/lib/site-url";
import { isValidSlug } from "@/lib/seo/metadata-text";
import { getToolLogoSrc } from "@/lib/tool-visuals";
import { formatLicense } from "@/lib/utils/license";
import type { Metadata } from "next";
import ArticleMuseumClient, { type ArticleCardItem } from "./ArticleMuseumClient";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Open-Source Deep Dives & Guides (2026)",
  description:
    "Hands-on technical deep dives into underrated open-source tools and self-hosted SaaS alternatives. Architecture breakdowns, real use cases, and Docker setup guides.",
  alternates: {
    canonical: "/article-museum",
  },
  openGraph: {
    title: "Open-Source Deep Dives & Guides (2026) | The Cloud Rain",
    description:
      "Hands-on technical deep dives into underrated open-source tools and self-hosted SaaS alternatives, with architecture breakdowns and Docker quickstarts.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Open-Source Deep Dives & Guides (2026) | The Cloud Rain",
    description:
      "Hands-on technical deep dives into underrated open-source tools and self-hosted SaaS alternatives.",
  },
};

export const revalidate = 86400;

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default async function ArticleMuseumPage() {
  const supabase = getAdmin();

  const [articlesRes, toolsRes] = await Promise.all([
    supabase
      .from("articles")
      .select("id, slug, tool_name, published_at, read_time, title, mystery_intro, tags")
      .eq("is_published", true)
      .order("published_at", { ascending: false }),
    supabase
      .from("open_source_tools")
      .select("name, slug, url, logo_url, github_stars, license, language")
      .or("status.eq.approved,status.eq.APPROVED"),
  ]);

  const error = articlesRes.error;

  type ToolMeta = {
    slug: string;
    logoSrc: string | null;
    stars: number | null;
    license: string | null;
    language: string | null;
    githubRepo: string | null;
  };

  const toolByKey = new Map<string, ToolMeta>();
  for (const t of toolsRes.data || []) {
    const slug = String((t as any)?.slug || "").toLowerCase().trim();
    const nameKey = normalizeKey(String((t as any)?.name || ""));
    const rawUrl = String((t as any)?.url || "");
    let githubRepo: string | null = null;
    const ghMatch = rawUrl.match(/github\.com\/([a-zA-Z0-9\-_.]+\/[a-zA-Z0-9\-_.]+)/i);
    if (ghMatch?.[1]) {
      githubRepo = ghMatch[1].replace(/\.git$/i, "");
    }
    const meta: ToolMeta = {
      slug,
      logoSrc: getToolLogoSrc((t as any)?.url, (t as any)?.logo_url),
      stars: typeof (t as any)?.github_stars === "number" ? (t as any).github_stars : null,
      license: (t as any)?.license ? formatLicense(String((t as any).license)) : null,
      language: (t as any)?.language ? String((t as any).language) : null,
      githubRepo,
    };
    if (slug) toolByKey.set(slug, meta);
    if (nameKey) toolByKey.set(nameKey, meta);
    const compact = nameKey.replace(/-/g, "");
    if (compact) toolByKey.set(compact, meta);
  }

  const articleRows: ArticleCardItem[] = (articlesRes.data || [])
    .filter((art: any) => isValidSlug(art?.slug))
    .map((art: any) => {
      const toolName = String(art.tool_name || "").trim();
      const key = normalizeKey(toolName);
      const matched = toolByKey.get(key) || toolByKey.get(key.replace(/-/g, "")) || null;
      return {
        id: String(art.id),
        slug: String(art.slug).trim(),
        tool_name: toolName || null,
        published_at: art.published_at ? String(art.published_at) : null,
        read_time: art.read_time ? String(art.read_time) : null,
        title: art.title ? String(art.title) : null,
        mystery_intro: art.mystery_intro ? String(art.mystery_intro) : null,
        tags: Array.isArray(art.tags) ? art.tags.map(String) : null,
        image_url: art.image_url ? String(art.image_url) : null,
        tool_logo: matched?.logoSrc || null,
        tool_stars: matched?.stars ?? null,
        tool_license: matched?.license || null,
        tool_github_repo: matched?.githubRepo || null,
      };
    });

  const collectionSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${siteUrl}/article-museum`,
        url: `${siteUrl}/article-museum`,
        name: "Open-Source Tool Deep Dives & Self-Hosting Guides",
        description:
          "Hands-on technical deep dives into underrated open-source tools and self-hosted SaaS alternatives.",
      },
      {
        "@type": "ItemList",
        name: "Open-Source Tool Deep Dives",
        numberOfItems: articleRows.length,
        itemListElement: articleRows.slice(0, 50).map((art, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: art.title || art.tool_name || art.slug,
          url: `${siteUrl}/article-museum/${art.slug}`,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Deep Dives", item: `${siteUrl}/article-museum` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      {error ? (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">
          Error loading articles: {error.message}
        </div>
      ) : null}
      <ArticleMuseumClient articles={articleRows} />
    </>
  );
}
