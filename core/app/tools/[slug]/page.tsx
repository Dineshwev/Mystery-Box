import { cache } from "react";
import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { getAlternativesLookupIndex } from "@/lib/cached-catalog";
import { dedupeToolRowsBySlug } from "@/lib/tool-records";
import { cleanSeoDescription, cleanSeoTitle, isValidSlug } from "@/lib/seo/metadata-text";
import { cleanToolMarkdownContent } from "@/lib/clean-tool-content";
import { buildToolStructuredData } from "@/lib/seo/toolStructuredData";
import { getReplacedSaaS } from "@/lib/saas-replacements-map";
import { isNonContainerizedTool } from "@/lib/docker-specs";
import { resolveCategorySlug } from "@/lib/categories";
import { findMatchingBestGuides } from "@/lib/best-guides";
import DockerQuickstart from "@/components/tools/DockerQuickstart";
import ToolDetailActions from "@/components/tools/ToolDetailActions";
import ToolStickyHeader from "@/components/tools/ToolStickyHeader";
import ToolShareStrip from "@/components/tools/ToolShareStrip";
import ToolScreenshotPreview from "@/components/tools/ToolScreenshotPreview";
import SimilarToolCard from "@/components/tools/SimilarToolCard";
import ToolHealthCard from "@/components/tools/ToolHealthCard";
import VpsSizingEstimator from "@/components/tools/VpsSizingEstimator";
import ScannableToolOverview from "@/components/tools/ScannableToolOverview";
import ToolStickySidebar from "@/components/tools/ToolStickySidebar";
import { marked } from "marked";
import { formatLicense } from "@/lib/utils/license";
import {
  formatCommitFreshness,
  getSaasLogoSrc,
  getToolLogoSrc,
  getToolScreenshotSrc,
} from "@/lib/tool-visuals";
import SponsorBanner from "@/components/SponsorBanner";
import { BadgeCheck, ExternalLink, ChevronDown, CheckCircle2, XCircle, ThumbsUp, Ban } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";

// Tool details change infrequently; refresh daily via ISR.
export const revalidate = 86400;
const siteUrl = getSiteUrl();

type ToolRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  url: string;
  github_stars?: number | null;
  github_forks?: number | null;
  language?: string | null;
  license?: string | null;
  ai_content?: string | null;
  structured_content_status?: string | null;
};

type GitHubStats = {
  stars: number;
  forks: number;
  language: string | null;
  license: string | null;
};

type ToolPageProps = {
  params: {
    slug: string;
  };
};

function normalizeTool(row: any): ToolRow {
  return {
    id: String(row?.id || ""),
    slug: String(row?.slug || ""),
    name: String(row?.name || row?.title || "Untitled tool"),
    description: String(row?.description || "No description available yet."),
    category: String(row?.category || "Developer Resource"),
    url: String(row?.url || row?.webpage_url || ""),
    github_stars: typeof row?.github_stars === "number" ? row.github_stars : (row?.github_stars ? Number(row.github_stars) : null),
    github_forks: typeof row?.github_forks === "number" ? row.github_forks : (row?.github_forks ? Number(row.github_forks) : null),
    language: row?.language ? String(row.language) : null,
    license: row?.license ? String(row.license) : null,
    ai_content: row?.ai_content || null,
    structured_content_status: row?.structured_content_status || null,
  };
}

function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function getFaviconUrl(url: string, logoUrl?: string | null) {
  return getToolLogoSrc(url, logoUrl) || "";
}

function cleanDescription(description: string) {
  return description
    .replace(/\(\[.*?\]\(.*?\)\)/g, "")
    .replace(/\(\[.*?\](?:,\s*\[.*?\])*\)/g, "")
    .replace(/\(https?:\/\/[^\)]+\)/g, "")
    .replace(/\(\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/[\s,]+$/g, "")
    .trim();
}

/** Returns only the first complete sentence without chopping words mid-sentence. */
function firstSentence(description: string): string {
  const trimmed = description.trim();
  const match = trimmed.match(/^[^.!?]+[.!?]/);
  if (match && match[0].trim().length <= 240) {
    return match[0].trim();
  }
  if (trimmed.length <= 220) {
    return trimmed;
  }
  const sliced = trimmed.slice(0, 217);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 120 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}...`;
}

/** Extracts bullet points under matching Markdown headings (e.g. Pros/Cons) as a fallback for older tool rows. */
function extractSectionBullets(markdown: string | null | undefined, headingPattern: RegExp): string[] {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  let capturing = false;
  const items: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^#{2,4}\s+(.+)$/);
    if (headingMatch) {
      if (capturing && items.length > 0) break;
      capturing = headingPattern.test(headingMatch[1]);
      continue;
    }
    if (!capturing) continue;
    const bulletMatch = line.match(/^[-*+]\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = bulletMatch[1]
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();
      if (cleaned.length > 6) items.push(cleaned);
      if (items.length >= 6) break;
    }
  }
  return items;
}

function getSeoDescriptionSnippet(description: string) {
  const cleaned = cleanDescription(cleanToolMarkdownContent(description));
  return cleaned.length > 160 ? `${cleaned.slice(0, 157).trimEnd()}...` : cleaned;
}

function extractGithubUrl(description: string) {
  const match = description.match(
    /https:\/\/github\.com\/[a-zA-Z0-9\-_.]+\/[a-zA-Z0-9\-_.]+/
  );
  return match?.[0] || null;
}

function extractGithubOwnerRepo(githubUrl: string) {
  try {
    const parsedUrl = new URL(githubUrl);
    const [owner, repo] = parsedUrl.pathname.split("/").filter(Boolean);
    if (!owner || !repo) return null;
    return { owner, repo: repo.replace(/\.git$/i, "") };
  } catch {
    return null;
  }
}

const getToolRecordBySlug = cache(async (slug: string): Promise<{ tool: ToolRow; rawRow: any } | null> => {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("open_source_tools")
      .select("*")
      .eq("slug", slug)
      .or("status.eq.approved,status.eq.APPROVED")
      .order("created_at", { ascending: true })
      .limit(20);

    if (!error && Array.isArray(data) && data.length > 0) {
      const [preferred] = dedupeToolRowsBySlug(data);
      if (preferred) {
        return { tool: normalizeTool(preferred), rawRow: preferred };
      }
    }
    return null;
  } catch {
    return null;
  }
});

export async function generateStaticParams() {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("open_source_tools")
      .select("slug")
      .not("slug", "is", null)
      .neq("slug", "")
      .or("status.eq.approved,status.eq.APPROVED");

    if (error || !Array.isArray(data)) return [];
    return [...new Set(data
      .map((row) => String(row?.slug || "").trim())
      .filter(Boolean))]
      .map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const record = await getToolRecordBySlug(params.slug);
  if (!record) return {};
  const { tool } = record;

  const cleanCat = tool.category && !["other", "Developer Resource"].includes(tool.category)
    ? tool.category
    : "Developer";

  let saasTarget: string | null = getReplacedSaaS(params.slug)?.saas || null;
  if (!saasTarget) {
    try {
      const altIndex = await getAlternativesLookupIndex();
      const slugLower = params.slug.toLowerCase();
      const nameLower = tool.name.toLowerCase();
      const matched = altIndex.find(
        (alt) => alt.toolSlugs.includes(slugLower) || alt.toolNames.includes(nameLower)
      );
      if (matched?.saas_name) {
        saasTarget = matched.saas_name;
      }
    } catch {
      // Non-blocking fallback
    }
  }

  const rawTitle = saasTarget
    ? `${tool.name}: Open-Source ${saasTarget} Alternative`
    : `${tool.name}: Open-Source ${cleanCat} Tool`;
  const compactTitle = saasTarget
    ? `${tool.name}: ${saasTarget} Alternative (2026)`
    : `${tool.name} (2026): Open-Source Tool`;
  const title =
    rawTitle.length <= 43
      ? cleanSeoTitle(rawTitle)
      : compactTitle.length <= 43
      ? cleanSeoTitle(compactTitle)
      : cleanSeoTitle(rawTitle, 43);

  const starBadge =
    tool.github_stars && tool.github_stars > 0
      ? `★ ${tool.github_stars >= 1000 ? `${(tool.github_stars / 1000).toFixed(1)}k` : tool.github_stars} GitHub Stars`
      : null;
  const licenseBadge = tool.license ? `${formatLicense(tool.license)} License` : null;
  const proofPrefix = [starBadge, licenseBadge].filter(Boolean).join(" · ");

  const rawSnippet = cleanDescription(cleanToolMarkdownContent(tool.description));
  const basePitch = saasTarget
    ? `Self-host ${tool.name} as a free open-source alternative to ${saasTarget}. ${rawSnippet}`
    : `${rawSnippet} Compare Docker Compose setup, VPS RAM requirements, pros, cons, and alternatives.`;
  const fullDesc = proofPrefix ? `${proofPrefix} — ${basePitch}` : basePitch;
  const truncatedDesc =
    fullDesc.length > 158 ? `${fullDesc.slice(0, 155).trimEnd()}...` : fullDesc;
  const description = cleanSeoDescription(truncatedDesc);
  const canonicalUrl = `${siteUrl}/tools/${tool.slug}`;
  const hasSubstantiveContent =
    tool.structured_content_status === "success" ||
    Boolean(tool.ai_content && tool.ai_content.length > 100) ||
    tool.description.length > 60;
  const ogImageUrl = `${siteUrl}/api/og?title=${encodeURIComponent(tool.name)}&subtitle=${encodeURIComponent(description.slice(0, 100))}&badge=${encodeURIComponent(saasTarget ? `Replaces ${saasTarget}` : "VERIFIED OPEN SOURCE")}&category=${encodeURIComponent(cleanCat)}`;

  return {
    title,
    description,
    ...(!hasSubstantiveContent ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${tool.name} – The Cloud Rain`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ToolSlugPage({ params }: ToolPageProps) {
  const supabaseAdmin = getAdmin();

  const record = await getToolRecordBySlug(params.slug);
  if (!record) notFound();
  const { tool, rawRow } = record;

  const dbLicense: string | null = rawRow?.license != null ? String(rawRow.license) : null;
  const dbLastCommit: string | null = rawRow?.github_last_commit != null ? String(rawRow.github_last_commit) : null;
  const dbCheckedAt: string | null = rawRow?.github_checked_at != null ? String(rawRow.github_checked_at) : null;
  const isArchived: boolean = rawRow?.github_archived === true;

  const toStringList = (val: unknown): string[] =>
    Array.isArray(val)
      ? val.map((item) => String(item || "").trim()).filter(Boolean)
      : [];

  const rawProsList = toStringList(rawRow?.pros);
  const rawConsList = toStringList(rawRow?.cons);
  const rawBestForList = toStringList(rawRow?.best_for);
  const prosList =
    rawProsList.length > 0
      ? rawProsList
      : extractSectionBullets(tool.ai_content, /\b(pros|strengths|advantages|why choose)\b/i);
  const consList =
    rawConsList.length > 0
      ? rawConsList
      : extractSectionBullets(tool.ai_content, /\b(cons|limitations|trade-?offs|drawbacks)\b/i);
  const bestForList =
    rawBestForList.length > 0
      ? rawBestForList
      : extractSectionBullets(tool.ai_content, /\b(best for|ideal for|use cases)\b/i);
  const notForList = toStringList(rawRow?.not_for);
  const keyFeaturesList = toStringList(rawRow?.key_features);
  const integrationsList = toStringList(rawRow?.integrations);
  const pricingInfo: string | null =
    rawRow?.pricing_info && String(rawRow.pricing_info).trim()
      ? String(rawRow.pricing_info).trim()
      : null;

  // Deployment metadata
  const deploymentInfo = rawRow?.deployment_info as {
    docker?: boolean | null;
    docker_compose?: boolean | null;
    self_hosted?: boolean | null;
  } | null;
  const nonContainerTool = isNonContainerizedTool(
    tool.slug,
    tool.description,
    tool.category
  );
  const isSelfHostable =
    !nonContainerTool &&
    Boolean(
      deploymentInfo?.self_hosted ||
        deploymentInfo?.docker ||
        deploymentInfo?.docker_compose ||
        tool.category.toLowerCase().includes("self-host") ||
        tool.description.toLowerCase().includes("docker") ||
        tool.description.toLowerCase().includes("self-host")
    );
  const categorySlug = resolveCategorySlug(tool.category);
  const mappedSaasReplacement = getReplacedSaaS(tool.slug);
  const matchingBestGuides = findMatchingBestGuides({
    toolNames: [tool.name, tool.slug],
    category: tool.category,
    text: `${tool.description} ${mappedSaasReplacement?.saas || ""}`,
    limit: 2,
  });

  // Related vs comparisons, alternatives index, featured article, and sidebar queries in parallel
  const cleanToolName = tool.name.replace(/community edition|server|ce/gi, "").trim();
  const baseSlug = tool.slug.replace(/-community-edition|-server/gi, "").trim();
  const slugNoHyphens = baseSlug.replace(/-/g, "");

  const [
    { data: rawRelatedVs },
    altIndex,
    { data: featuredArticle },
    { data: categoryToolsCandidates },
    { data: featuredSidebarRows },
  ] = await Promise.all([
    supabaseAdmin
      .from("comparisons")
      .select("slug, tool_a, tool_b")
      .or(
        `slug.ilike.%${baseSlug}%,slug.ilike.%${slugNoHyphens}%,tool_a.ilike.%${cleanToolName}%,tool_b.ilike.%${cleanToolName}%`
      )
      .eq("status", "published")
      .limit(10),
    getAlternativesLookupIndex(),
    supabaseAdmin
      .from("articles")
      .select("slug, title, mystery_intro, read_time")
      .or(`tool_name.ilike.%${tool.name}%,slug.ilike.%${params.slug}%`)
      .eq("is_published", true)
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from("open_source_tools")
      .select("slug, name, description, url, logo_url, github_stars, license, github_last_commit")
      .eq("category", tool.category)
      .eq("structured_content_status", "success")
      .or("status.eq.approved,status.eq.APPROVED")
      .ilike("url", "%github.com%")
      .neq("slug", tool.slug)
      .order("github_stars", { ascending: false, nullsFirst: false })
      .limit(10),
    supabaseAdmin
      .from("open_source_tools")
      .select("slug, name, url, logo_url")
      .or("status.eq.approved,status.eq.APPROVED")
      .neq("slug", tool.slug)
      .order("github_stars", { ascending: false, nullsFirst: false })
      .limit(24),
  ]);

  type RelatedComparison = {
    slug: string;
    tool_a: string;
    tool_b: string;
  };

  const relatedVs: RelatedComparison[] = (rawRelatedVs ?? [])
    .filter((comp: any) => {
      if (!isValidSlug(comp?.slug)) return false;
      const slug = String(comp.slug).toLowerCase();
      const a = String(comp?.tool_a || "").toLowerCase();
      const b = String(comp?.tool_b || "").toLowerCase();
      const targetSlug = baseSlug.toLowerCase();
      const targetSlugNoHyphens = slugNoHyphens.toLowerCase();
      const targetName = cleanToolName.toLowerCase();

      return (
        slug.includes(targetSlug) ||
        slug.includes(targetSlugNoHyphens) ||
        a.includes(targetName) ||
        b.includes(targetName)
      );
    })
    .map((comp: any) => ({
      slug: String(comp?.slug || ""),
      tool_a: String(comp?.tool_a || ""),
      tool_b: String(comp?.tool_b || ""),
    }))
    .slice(0, 6);

  const slugLower = params.slug.toLowerCase();
  const toolNameLower = tool.name.toLowerCase();
  const matchingAlternatives = altIndex
    .filter(
      (alt) =>
        isValidSlug(alt.saas_slug) &&
        (alt.toolSlugs.includes(slugLower) || alt.toolNames.includes(toolNameLower))
    )
    .map((alt) => ({
      saas_slug: alt.saas_slug,
      saas_name: alt.saas_name,
    }))
    .slice(0, 3);

  const featuredSidebarTools = dedupeToolRowsBySlug(featuredSidebarRows ?? [])
    .filter((row: any) => isValidSlug(row?.slug))
    .slice(0, 18)
    .map((row: any) => ({
      slug: String(row.slug),
      name: String(row.name || row.slug),
      logoSrc: getToolLogoSrc(row.url, row.logo_url),
    }));

  // Extract current tool's GitHub owner to detect same-vendor products
  const currentGithubOwner = (() => {
    const url = tool.url?.includes("github.com") ? tool.url : null;
    if (!url) return null;
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      return parts[0]?.toLowerCase() ?? null;
    } catch {
      return null;
    }
  })();

  const categoryTools = (categoryToolsCandidates ?? [])
    .filter((ct) => {
      if (!isValidSlug(ct?.slug)) return false;
      if (!currentGithubOwner) return true;
      try {
        const parts = new URL(String(ct.url ?? "")).pathname.split("/").filter(Boolean);
        const owner = parts[0]?.toLowerCase() ?? "";
        return owner !== currentGithubOwner;
      } catch {
        return true;
      }
    })
    .slice(0, 6);

  const faviconUrl = getFaviconUrl(tool.url, rawRow?.logo_url ? String(rawRow.logo_url) : null);
  const cleanedDescription = cleanDescription(cleanToolMarkdownContent(tool.description));
  const heroTagline = firstSentence(cleanedDescription);
  const hasStructuredCards =
    prosList.length > 0 ||
    consList.length > 0 ||
    bestForList.length > 0 ||
    notForList.length > 0 ||
    keyFeaturesList.length > 0;
  const cleanedAiContent = tool.ai_content
    ? cleanToolMarkdownContent(tool.ai_content, {
        stripStructuredDuplicates: hasStructuredCards,
        toolName: tool.name,
      })
    : null;
  const renderedAiHtml =
    cleanedAiContent && cleanedAiContent.trim().length > 0
      ? (marked(cleanedAiContent, { async: false, breaks: true }) as string)
      : null;
  const isLongOverview = Boolean(cleanedAiContent && cleanedAiContent.length > 650);

  const githubUrl =
    (tool.url?.includes("github.com") ? tool.url : null) ??
    extractGithubUrl(tool.description) ??
    (tool.ai_content ? extractGithubUrl(tool.ai_content) : null);
  const githubRepoRef = githubUrl ? extractGithubOwnerRepo(githubUrl) : null;
  const hasDockerSupport = Boolean(
    deploymentInfo?.docker ||
    deploymentInfo?.docker_compose ||
    tool.description.toLowerCase().includes("docker")
  );

  const starsCount = tool.github_stars && tool.github_stars > 0 ? tool.github_stars : null;
  const forksCount = tool.github_forks && tool.github_forks > 0 ? tool.github_forks : null;
  const displayLanguage = tool.language;
  const displayLicense = dbLicense ?? tool.license;

  function fmtMonthYear(iso: string | null): string | null {
    if (!iso) return null;
    try {
      return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
    } catch {
      return null;
    }
  }

  const lastCommitLabel = fmtMonthYear(dbLastCommit);
  const checkedAtLabel = fmtMonthYear(dbCheckedAt);

  const primarySaas = matchingAlternatives[0]?.saas_name || null;
  const licenseLabel = displayLicense ? formatLicense(displayLicense) : null;
  const toolCategory = tool.category || "developer software";

  const toolFaqs: Array<{ q: string; a: string }> = [
    {
      q: `Is ${tool.name} free and open source?`,
      a: `Yes, ${tool.name} is free, open-source software${licenseLabel ? ` distributed under the ${licenseLabel} license` : ""}. Anyone can inspect, audit, or contribute to its public codebase.`,
    },
  ];

  if (isSelfHostable) {
    toolFaqs.push({
      q: `Can I self-host ${tool.name}?`,
      a: `Yes, ${tool.name} is designed for self-hosting on private clouds, VPS, or on-premise hardware. You can deploy it using Docker or containers to maintain complete control over your data.`,
    });
  }

  if (primarySaas) {
    toolFaqs.push({
      q: `What proprietary SaaS does ${tool.name} replace?`,
      a: `${tool.name} provides a transparent, self-hosted open-source alternative to commercial platforms like ${primarySaas}, preventing vendor lock-in and eliminating per-seat subscription costs.`,
    });
  } else {
    toolFaqs.push({
      q: `What are the best open-source alternatives to ${tool.name}?`,
      a: `Explore top alternatives in the ${toolCategory} category on The Cloud Rain, where projects are verified for active maintenance, license integrity, and developer usability.`,
    });
  }

  toolFaqs.push({
    q: `How is ${tool.name} verified on The Cloud Rain?`,
    a: `Our curation pipeline verifies ${tool.name} for license authenticity, repository commit cadence, and deployment viability according to our transparent audit methodology.`,
  });

  const structuredData = buildToolStructuredData(
    {
      name: tool.name,
      slug: tool.slug,
      category: tool.category,
      description: cleanedDescription,
      url: tool.url,
      stars: starsCount ?? undefined,
      license: displayLicense,
    },
    siteUrl,
    faviconUrl,
    toolFaqs
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Sleek Top Partner / Sponsor Slot */}
      <SponsorBanner />

      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: "Home", href: "/" },
        { label: "Explore Tools", href: "/free-tools" },
        { label: tool.name },
      ]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-7">
      {/* Sticky Mini-Header (appears cleanly beneath navbar after scrolling past hero) */}
      <ToolStickyHeader
        toolName={tool.name}
        slug={tool.slug}
        url={tool.url}
        canonicalUrl={`${siteUrl}/tools/${tool.slug}`}
        logoSrc={faviconUrl}
      />

      {/* ── Clean, Borderless Editorial Hero (Screenshot Visible Above the Fold) ── */}
      <section className="space-y-4">
        {/* Title Row: Logo + Name on left, Compact Save/Share on right */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#14171c] p-1.5">
              {faviconUrl ? (
                <Image
                  src={faviconUrl}
                  alt={`${tool.name} logo`}
                  width={36}
                  height={36}
                  className="h-8 w-8 rounded-lg object-contain"
                  unoptimized
                />
              ) : (
                <span className="font-display text-lg font-bold text-white">
                  {tool.name[0]?.toUpperCase() || "?"}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white truncate">
                {tool.name}
              </h1>
              <span
                className="inline-flex shrink-0 items-center text-sky-400"
                title="Verified Open-Source Listing"
              >
                <BadgeCheck className="h-5 w-5" />
              </span>
            </div>
          </div>

          <ToolDetailActions
            toolName={tool.name}
            slug={tool.slug}
            canonicalUrl={`${siteUrl}/tools/${tool.slug}`}
          />
        </div>

        {/* Crisp Tagline */}
        <p className="text-sm sm:text-base leading-relaxed text-white/70 max-w-2xl">
          {heroTagline}
        </p>

        {/* Inline "Open Source Alternative to:" with Real SaaS Icons */}
        {(matchingAlternatives.length > 0 || mappedSaasReplacement) && (
          <div className="space-y-1.5">
            <p className="text-xs text-white/45">Open Source Alternative to:</p>
            <div className="flex flex-wrap items-center gap-3">
              {(matchingAlternatives.length > 0
                ? matchingAlternatives
                : mappedSaasReplacement
                ? [{ saas_slug: mappedSaasReplacement.slug, saas_name: mappedSaasReplacement.saas }]
                : []
              ).map((alt) => {
                const saasIcon = getSaasLogoSrc(alt.saas_slug);
                return (
                  <Link
                    key={alt.saas_slug}
                    href={`/alternatives/${alt.saas_slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 transition hover:text-white"
                  >
                    {saasIcon && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={saasIcon}
                        alt=""
                        width={16}
                        height={16}
                        className="h-4 w-4 rounded object-contain"
                      />
                    )}
                    <span>{alt.saas_name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact Primary CTA Row (Cloud Rain sky-blue brand accent) */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <a
            href={tool.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
          >
            <span>Visit {tool.name}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {isSelfHostable && (
            <a
              href="#docker-quickstart"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-950/25 px-3.5 py-2 text-xs font-medium text-sky-200 transition hover:border-sky-400/45 hover:text-white"
            >
              <span>Self-Host with Docker</span>
            </a>
          )}

          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3 text-white/55" />
            </a>
          )}
        </div>

        {/* Cloud Rain Signature: Above-the-Fold Self-Hosting & Cost Spec Strip */}
        {(() => {
          const s = tool.slug.toLowerCase();
          const lang = (displayLanguage || "").toLowerCase();
          const vpsCost = /posthog|signoz|openobserve|gitlab|keycloak|supabase|appwrite|sentry|immich|nextcloud/.test(s)
            ? "~$14.90/mo (4 vCPU · 8 GB)"
            : lang === "go" || lang === "rust" || lang === "c" || /pocketbase|uptime-kuma|vaultwarden|docuseal|beszel|gitea|memos|listmonk|umami/.test(s)
            ? "~$4.35/mo (1 vCPU · 2 GB)"
            : "~$7.05/mo (2 vCPU · 4 GB)";

          return (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-sky-400/15 bg-sky-950/15 px-3.5 py-2 text-xs">
              {isSelfHostable ? (
                <>
                  <a href="#vps-sizing" className="inline-flex items-center gap-1.5 text-white/60 transition hover:text-white">
                    <span>Est. VPS:</span>
                    <span className="font-mono font-semibold text-sky-300">{vpsCost}</span>
                  </a>
                  <span className="hidden sm:inline text-white/15">|</span>
                  <a href="#docker-quickstart" className="inline-flex items-center gap-1.5 text-white/60 transition hover:text-white">
                    <span>Deploy:</span>
                    <span className="font-mono font-medium text-emerald-300">Docker Compose</span>
                  </a>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 text-white/60">
                    <span>Runtime:</span>
                    <span className="font-mono font-semibold text-sky-300">Local CLI / Binary</span>
                  </span>
                  {displayLanguage && (
                    <>
                      <span className="hidden sm:inline text-white/15">|</span>
                      <span className="inline-flex items-center gap-1.5 text-white/60">
                        <span>Built with:</span>
                        <span className="font-mono font-medium text-white/90">{displayLanguage}</span>
                      </span>
                    </>
                  )}
                </>
              )}
              {displayLicense && (
                <>
                  <span className="hidden sm:inline text-white/15">|</span>
                  <span className="inline-flex items-center gap-1.5 text-white/60">
                    <span>License:</span>
                    <span className="font-mono font-medium text-white/90">
                      {formatLicense(displayLicense)}
                    </span>
                  </span>
                </>
              )}
            </div>
          );
        })()}

        {/* Sentinel for Sticky Mini-Header */}
        <div id="tool-hero-sentinel" className="h-px w-full" aria-hidden="true" />

        {/* Visual Product UI Screenshot (or graceful Terminal/Repo Preview fallback) */}
        {(() => {
          const preview = getToolScreenshotSrc(
            tool.slug,
            githubRepoRef ? `${githubRepoRef.owner}/${githubRepoRef.repo}` : null
          );
          return (
            <div className="space-y-2.5">
              <ToolScreenshotPreview
                toolName={tool.name}
                slug={tool.slug}
                src={preview?.src ?? null}
                isRealUi={Boolean(preview?.isRealUi)}
                href={preview?.isRealUi ? tool.url : githubUrl || tool.url}
                repoPath={githubRepoRef ? `${githubRepoRef.owner}/${githubRepoRef.repo}` : null}
                language={displayLanguage}
                license={displayLicense ? formatLicense(displayLicense) : null}
                stars={starsCount}
                isSelfHostable={isSelfHostable}
              />
              <ToolShareStrip
                toolName={tool.name}
                canonicalUrl={`${siteUrl}/tools/${tool.slug}`}
                enableShortcut
              />
            </div>
          );
        })()}
      </section>

      {/* ── Flat Editorial Pros & Cons (No Bulging Card Boxes) ── */}
      {(prosList.length > 0 || consList.length > 0) && (
        <section id="verdict-pros-cons" className="scroll-mt-24 grid grid-cols-1 gap-6 border-t border-white/10 pt-6 md:grid-cols-2">
          {prosList.length > 0 && (
            <div>
              <div className="flex items-center gap-2 text-emerald-300">
                <ThumbsUp className="h-4 w-4" />
                <h2 className="font-display text-base font-semibold text-white">
                  Key Strengths (Pros)
                </h2>
              </div>
              <ul className="mt-3 space-y-2">
                {prosList.slice(0, 6).map((pro, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm leading-relaxed text-white/75">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/90" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {consList.length > 0 && (
            <div>
              <div className="flex items-center gap-2 text-amber-300">
                <Ban className="h-4 w-4" />
                <h2 className="font-display text-base font-semibold text-white">
                  Limitations &amp; Trade-Offs (Cons)
                </h2>
              </div>
              <ul className="mt-3 space-y-2">
                {consList.slice(0, 6).map((con, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm leading-relaxed text-white/75">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/90" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {(bestForList.length > 0 || notForList.length > 0) && (
        <section className="grid grid-cols-1 gap-6 border-t border-white/10 pt-5 md:grid-cols-2">
          {bestForList.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
                Choose {tool.name} If
              </p>
              <ul className="mt-2.5 space-y-1.5 text-sm text-white/75">
                {bestForList.slice(0, 4).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 text-emerald-400">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {notForList.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
                Skip {tool.name} If
              </p>
              <ul className="mt-2.5 space-y-1.5 text-sm text-white/65">
                {notForList.slice(0, 4).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 text-white/40">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── Scannable Summary, Key Features, Integrations & Collapsible Long Deep-Dive ── */}
      <ScannableToolOverview
        toolName={tool.name}
        description={cleanedDescription}
        heroTagline={heroTagline}
        renderedHtml={renderedAiHtml}
        isLongOverview={isLongOverview}
        keyFeatures={keyFeaturesList}
        integrations={integrationsList}
        pricingInfo={pricingInfo}
      />

      {/* ── 1-Click Docker / Self-Hosting Quickstart (or CLI / Package Install for non-Docker tools) ── */}
      {isSelfHostable ? (
        <div id="docker-quickstart" className="scroll-mt-24">
          <DockerQuickstart
            toolName={tool.name}
            slug={tool.slug}
            repoOwner={currentGithubOwner}
            githubUrl={githubUrl}
          />
        </div>
      ) : (
        githubUrl && (
          <section
            id="quick-install"
            className="scroll-mt-24 rounded-3xl border border-cyan-400/20 bg-white/[0.02] p-6 sm:p-8 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/85">
                  Local / CLI Quickstart
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-white">
                  Install {tool.name} Locally
                </h2>
              </div>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 hover:border-cyan-400/40 hover:text-cyan-200 transition"
              >
                <span>View Install Docs on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/50 p-4 font-mono text-xs text-cyan-200">
              <code>
                {(() => {
                  const lang = (displayLanguage || "").toLowerCase();
                  const pkg = (githubRepoRef?.repo || tool.slug).toLowerCase();
                  if (lang === "python") return `pip install ${pkg}\n# Or clone from source:\ngit clone ${githubUrl}.git`;
                  if (lang === "javascript" || lang === "typescript") return `npx ${pkg}\n# Or install globally:\nnpm install -g ${pkg}`;
                  if (lang === "rust") return `cargo install ${pkg}\n# Or clone from source:\ngit clone ${githubUrl}.git`;
                  if (lang === "go" && githubRepoRef) return `go install github.com/${githubRepoRef.owner}/${githubRepoRef.repo}@latest`;
                  return `git clone ${githubUrl}.git\ncd ${pkg}`;
                })()}
              </code>
            </pre>
          </section>
        )
      )}

      {/* ── Interactive VPS Hardware Estimator (Unique Moat) ── */}
      {isSelfHostable && (
        <div id="vps-sizing" className="scroll-mt-24">
          <VpsSizingEstimator
            toolName={tool.name}
            slug={tool.slug}
            language={displayLanguage}
            saasSlug={matchingAlternatives[0]?.saas_slug || null}
          />
        </div>
      )}

      {/* ── At-a-Glance Open-Source Health & Readiness Score ── */}
      <div id="health-audit" className="scroll-mt-24">
        <ToolHealthCard
          toolName={tool.name}
          stars={starsCount}
          forks={forksCount}
          license={displayLicense ?? null}
          lastCommitIso={dbLastCommit}
          isSelfHostable={isSelfHostable}
          hasDocker={hasDockerSupport}
          isArchived={isArchived}
        />
      </div>

      {/* ── Featured Editorial Museum Article (if published) ── */}
      {featuredArticle && (
        <section className="rounded-3xl border border-purple-500/30 bg-gradient-to-r from-purple-950/40 via-purple-900/20 to-slate-900/40 p-6 sm:p-8 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-purple-300/80 font-semibold">The Article Museum</p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">{String(featuredArticle.title)}</h2>
              <p className="mt-2 text-xs sm:text-sm text-white/70 max-w-2xl line-clamp-2">
                {String(featuredArticle.mystery_intro || "")}
              </p>
            </div>
            <Link
              href={`/article-museum/${featuredArticle.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-400/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-purple-200 hover:bg-purple-400/20 hover:text-white transition sm:shrink-0"
            >
              <span>Read Museum Deep Dive</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      )}

      {/* ── Plain-Text Hairline FAQ (Zero Bulging Cards) ── */}
      {toolFaqs.length > 0 && (
        <section id="tool-faq" className="scroll-mt-24 border-t border-white/10 pt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
            Questions
          </p>
          <div className="mt-4 divide-y divide-white/[0.08]">
            {toolFaqs.map((faq, i) => (
              <div key={i} className="py-4 first:pt-0">
                <h3 className="font-display text-sm sm:text-base font-semibold text-white">
                  {faq.q}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-white/65">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Clean Categories, #Tags & Bottom Share Strip ── */}
      {(() => {
        const tagSet = new Set<string>();
        tagSet.add("open-source");
        if (isSelfHostable) tagSet.add("self-hosted");
        if (hasDockerSupport) tagSet.add("docker");
        if (displayLanguage) {
          tagSet.add(displayLanguage.toLowerCase().replace(/[^a-z0-9+.#-]/g, "-"));
        }
        if (displayLicense) {
          const lic = formatLicense(displayLicense).toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^-|-$/g, "");
          if (lic && lic.length <= 24) tagSet.add(lic);
        }
        for (const alt of matchingAlternatives) {
          tagSet.add(`${alt.saas_slug}-alternative`);
        }
        for (const integ of integrationsList.slice(0, 4)) {
          const cleanTag = integ.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          if (cleanTag && cleanTag.length >= 2 && cleanTag.length <= 24) tagSet.add(cleanTag);
        }
        const tags = Array.from(tagSet).slice(0, 12);

        return (
          <section className="space-y-4 border-t border-white/10 pt-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-white/55">Categories:</p>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={categorySlug ? `/categories/${categorySlug}` : "/free-tools"}
                  className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-xs font-medium text-white/85 transition hover:border-white/25 hover:text-white"
                >
                  {tool.category}
                </Link>
              </div>
            </div>

            {tags.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-white/55">Tags:</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-white/55">
                  {tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/free-tools?search=${encodeURIComponent(tag.replace(/-alternative$/, ""))}`}
                      className="transition hover:text-white"
                    >
                      <span className="text-white/30">#</span>
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-1">
              <ToolShareStrip
                toolName={tool.name}
                canonicalUrl={`${siteUrl}/tools/${tool.slug}`}
              />
            </div>
          </section>
        );
      })()}

      {/* ── Contextual Buyer Guides (Internal Linking) ── */}
      {matchingBestGuides.length > 0 && (
        <section className="border-t border-white/10 pt-6 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
            Related Buyer Guides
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

      {/* ── Single Clean Bottom Discovery Section: Similar Open-Source Projects ── */}
      {(categoryTools.length > 0 || relatedVs.length > 0) && (
        <section id="tool-comparisons" className="scroll-mt-24 border-t border-white/10 pt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-white">
              Similar open-source projects
            </h2>
            <Link
              href={matchingAlternatives[0] ? `/alternatives/${matchingAlternatives[0].saas_slug}` : "/free-tools"}
              className="rounded-lg border border-white/15 bg-[#14171c] px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
            >
              {matchingAlternatives[0]
                ? `All ${matchingAlternatives[0].saas_name} alternatives →`
                : "Browse all tools →"}
            </Link>
          </div>

          {relatedVs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-white/45">Compare {tool.name}:</span>
              {relatedVs.slice(0, 5).map((vs: any) => {
                const otherSide = vs.tool_a.toLowerCase().includes(cleanToolName.toLowerCase())
                  ? vs.tool_b
                  : vs.tool_a;
                return (
                  <Link
                    key={vs.slug}
                    href={`/vs/${vs.slug}`}
                    className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/80 transition hover:border-white/25 hover:text-white"
                  >
                    vs {otherSide} →
                  </Link>
                );
              })}
            </div>
          )}

          {categoryTools.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoryTools.map((ct: any) => {
                const ctDesc = cleanDescription(String(ct.description || ""));
                const ctLogo = getToolLogoSrc(ct.url, ct.logo_url);
                const ctStars =
                  typeof ct.github_stars === "number" && ct.github_stars > 0
                    ? ct.github_stars.toLocaleString("en-US")
                    : null;
                const ctLic = ct.license ? formatLicense(String(ct.license)) : null;
                const ctCommit = ct.github_last_commit
                  ? formatCommitFreshness(String(ct.github_last_commit))
                  : null;

                // Match direct /vs comparison if available
                const ctNameLower = String(ct.name || "").toLowerCase();
                const ctSlugLower = String(ct.slug || "").toLowerCase();
                const directVs = relatedVs.find((vs: any) => {
                  const s = String(vs.slug || "").toLowerCase();
                  const a = String(vs.tool_a || "").toLowerCase();
                  const b = String(vs.tool_b || "").toLowerCase();
                  return (
                    s.includes(ctSlugLower) ||
                    a.includes(ctNameLower) ||
                    b.includes(ctNameLower)
                  );
                });
                const compareHref = directVs
                  ? `/vs/${directVs.slug}`
                  : matchingAlternatives[0]
                  ? `/alternatives/${matchingAlternatives[0].saas_slug}`
                  : null;

                return (
                  <SimilarToolCard
                    key={ct.slug}
                    slug={String(ct.slug)}
                    name={String(ct.name)}
                    logoSrc={ctLogo}
                    shortDesc={firstSentence(ctDesc)}
                    fullDesc={ctDesc}
                    starsLabel={ctStars}
                    lastCommitLabel={ctCommit}
                    licenseLabel={ctLic}
                    currentToolName={tool.name}
                    currentToolLogoSrc={faviconUrl}
                    compareHref={compareHref}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}
        </div>

        {/* Sticky Right Sidebar (OpenAlternative-style Specs, VPS Slot, TOC & Sponsor Card) */}
        <ToolStickySidebar
          toolName={tool.name}
          slug={tool.slug}
          url={tool.url}
          githubUrl={githubUrl}
          category={tool.category}
          categorySlug={categorySlug}
          stars={starsCount}
          forks={forksCount}
          language={displayLanguage}
          licenseFormatted={displayLicense ? formatLicense(displayLicense) : null}
          lastCommitLabel={lastCommitLabel}
          checkedAtLabel={checkedAtLabel}
          isSelfHostable={isSelfHostable}
          replacedSaas={
            mappedSaasReplacement ||
            (matchingAlternatives[0]
              ? {
                  saas: matchingAlternatives[0].saas_name,
                  slug: matchingAlternatives[0].saas_slug,
                }
              : null)
          }
          hasProsCons={
            prosList.length > 0 || consList.length > 0 || bestForList.length > 0
          }
          hasComparisons={
            relatedVs.length > 0 || matchingAlternatives.length > 0
          }
          featuredTools={featuredSidebarTools}
        />
      </div>
    </div>
  );
}
