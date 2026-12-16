import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { cleanSeoDescription, cleanSeoTitle, isValidSlug } from "@/lib/seo/metadata-text";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareButton from "@/components/ShareButton";
import AlternativesStackAction from "@/components/alternatives/AlternativesStackAction";
import { VERIFIED_SAAS_PRICING, type SaasPricingModel } from "@/lib/pricing-data";
import { formatCommitFreshness, formatCompactStars, getSaasLogoSrc, getToolLogoSrc, getToolScreenshotSrc, isHttpUrl } from "@/lib/tool-visuals";
import { formatLicense } from "@/lib/utils/license";

export const revalidate = 86400;
const siteUrl = getSiteUrl();

type AlternativePageProps = {
  params: { slug: string };
};

type AlternativeTool = {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  best_for: string;
  github_stars: string;
  license: string;
  similarity_score: number;
  url?: string;
};

type AlternativeContent = {
  meta_title: string;
  meta_description: string;
  intro: string;
  why_alternatives: string;
  alternatives: AlternativeTool[];
  comparison_table_note: string;
  migration_tips: string;
  faq: Array<{ q: string; a: string }>;
  conclusion: string;
};

type Alternative = {
  id: string;
  saas_name: string;
  saas_slug: string;
  saas_description: string;
  content: AlternativeContent;
  status: string;
};

async function getAlternativeBySlug(slug: string): Promise<Alternative | null> {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("alternatives")
      .select("*")
      .eq("saas_slug", slug)
      .eq("status", "approved")
      .single();
    if (error || !data) return null;
    return data as Alternative;
  } catch {
    return null;
  }
}

export async function generateStaticParams() {
  try {
    const supabase = getAdmin();
    const { data } = await supabase
      .from("alternatives")
      .select("saas_slug")
      .eq("status", "approved");
    if (!data) return [];
    return data.map((row) => ({ slug: row.saas_slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: AlternativePageProps): Promise<Metadata> {
  const alt = await getAlternativeBySlug(params.slug);
  if (!alt) return {};
  const c = alt.content;
  const preferred = `Best Open-Source ${alt.saas_name} Alternatives (2026)`;
  const compact = `Open-Source ${alt.saas_name} Alternatives (2026)`;
  const title =
    preferred.length <= 43
      ? preferred
      : compact.length <= 43
      ? compact
      : cleanSeoTitle(c.meta_title || compact, 43);
  const description = cleanSeoDescription(c.meta_description, 155);
  const ogImageUrl = `${siteUrl}/api/og?title=${encodeURIComponent(`Best Open Source ${alt.saas_name} Alternatives`)}&subtitle=${encodeURIComponent(`Curated privacy-first, self-hostable replacements for ${alt.saas_name}`)}&badge=${encodeURIComponent("Open Source Alternative")}&category=${encodeURIComponent("SaaS Alternative")}`;

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/alternatives/${alt.saas_slug}` },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/alternatives/${alt.saas_slug}`,
      siteName: "The Cloud Rain",
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `Open Source ${alt.saas_name} Alternatives – The Cloud Rain`,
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

export default async function AlternativePage({ params }: AlternativePageProps) {
  const alt = await getAlternativeBySlug(params.slug);
  if (!alt) notFound();

  const supabase = getAdmin();
  const saasName = alt.saas_name.trim();
  const topAltNames = (alt.content?.alternatives || [])
    .slice(0, 5)
    .map((t) => String(t?.name || "").replace(/[,()%*]/g, "").trim())
    .filter((n) => n.length >= 2);
  const comparisonOrFilter = [
    `tool_a.ilike.%${saasName.replace(/[,()%*]/g, "")}%`,
    `tool_b.ilike.%${saasName.replace(/[,()%*]/g, "")}%`,
    ...topAltNames.flatMap((n) => [`tool_a.ilike.%${n}%`, `tool_b.ilike.%${n}%`]),
  ].join(",");

  const [approvedToolsRes, relatedVsRes, relatedArtsRes] = await Promise.all([
    supabase
      .from("open_source_tools")
      .select("slug, name, url, logo_url, github_stars, license, language, github_last_commit, deployment_info, key_features, pros, cons, not_for")
      .or("status.eq.approved,status.eq.APPROVED"),
    supabase
      .from("comparisons")
      .select("slug, tool_a, tool_b")
      .eq("status", "published")
      .or(comparisonOrFilter)
      .limit(10),
    supabase
      .from("articles")
      .select("slug, tool_name, title")
      .eq("is_published", true)
      .ilike("title", `%${saasName}%`)
      .limit(3),
  ]);

  const approvedToolsData = approvedToolsRes.data;
  const saasLower = saasName.toLowerCase();
  const relatedComparisons = (relatedVsRes.data || [])
    .filter((c: any) => isValidSlug(c?.slug))
    .map((c: any) => ({
      slug: String(c.slug).trim(),
      tool_a: String(c.tool_a || ""),
      tool_b: String(c.tool_b || ""),
    }))
    .sort((a, b) => {
      const aDirect = a.tool_a.toLowerCase().includes(saasLower) || a.tool_b.toLowerCase().includes(saasLower) ? 0 : 1;
      const bDirect = b.tool_a.toLowerCase().includes(saasLower) || b.tool_b.toLowerCase().includes(saasLower) ? 0 : 1;
      return aDirect - bDirect;
    })
    .slice(0, 8);
  const relatedArticles = (relatedArtsRes.data || [])
    .filter((a: any) => isValidSlug(a?.slug))
    .map((a: any) => ({
      slug: String(a.slug).trim(),
      tool_name: String(a.tool_name || ""),
      title: String(a.title || ""),
    }));

  const approvedSlugs = new Set(
    (approvedToolsData || [])
      .map((t: any) => String(t?.slug || "").toLowerCase().trim())
      .filter(Boolean)
  );

  const toCleanStringList = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    const out: string[] = [];
    for (const item of val) {
      if (typeof item === "string") {
        const s = item.replace(/\s+/g, " ").trim();
        if (s) out.push(s);
      } else if (item && typeof item === "object") {
        const text = (item as any).title || (item as any).name || (item as any).text || (item as any).description;
        if (typeof text === "string" && text.trim()) out.push(text.replace(/\s+/g, " ").trim());
      }
    }
    return out;
  };

  const getDeployLabel = (info: any): string => {
    if (!info || typeof info !== "object") return "Self-Hosted";
    const hasDocker = Boolean(info.docker || info.docker_compose);
    const hasCloud = Boolean(info.cloud_version);
    if (hasDocker && hasCloud) return "Docker · Cloud";
    if (hasDocker) return "Docker";
    if (info.kubernetes || info.helm) return "K8s / Self-Hosted";
    if (hasCloud && info.self_hosted === false) return "Cloud";
    return "Self-Hosted";
  };

  const formatUsd = (amount: number): string => {
    if (amount >= 100) return `$${Math.round(amount).toLocaleString("en-US")}`;
    return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
  };

  const buildCostRows = (pricing: SaasPricingModel) => {
    const scaleUnits = Math.min(
      pricing.maxUnits,
      Math.max(pricing.defaultUnits * 3, pricing.defaultUnits + pricing.step * 2)
    );
    const tiers = [
      { label: "Small", units: pricing.minUnits },
      { label: "Growing", units: pricing.defaultUnits },
      { label: "Scale", units: scaleUnits },
    ];
    const seen = new Set<number>();
    const rows: Array<{
      label: string;
      units: number;
      saasMonthly: number;
      hetznerMonthly: number;
      doMonthly: number;
      annualSavings: number;
    }> = [];
    for (const tier of tiers) {
      if (seen.has(tier.units)) continue;
      seen.add(tier.units);
      const saasMonthly = tier.units * pricing.unitCostMonthly;
      const hetznerMonthly = pricing.vpsCostHetzner + pricing.backupCostMonthly;
      const doMonthly = pricing.vpsCostDigitalOcean + pricing.backupCostMonthly;
      const annualSavings = Math.max(0, (saasMonthly - hetznerMonthly) * 12);
      rows.push({
        label: tier.label,
        units: tier.units,
        saasMonthly,
        hetznerMonthly,
        doMonthly,
        annualSavings,
      });
    }
    return rows;
  };

  type DbToolMeta = {
    slug: string;
    name: string;
    url: string | null;
    logo_url: string | null;
    github_stars: number | null;
    license: string | null;
    language: string | null;
    github_last_commit: string | null;
    deployment_info: any;
    key_features: string[];
    pros: string[];
    cons: string[];
    not_for: string[];
  };

  const toolMetaBySlug = new Map<string, DbToolMeta>();
  const toolMetaByName = new Map<string, DbToolMeta>();
  for (const row of approvedToolsData || []) {
    const slugKey = String((row as any)?.slug || "").toLowerCase().trim();
    const nameKey = String((row as any)?.name || "").toLowerCase().trim();
    const meta: DbToolMeta = {
      slug: slugKey,
      name: String((row as any)?.name || ""),
      url: (row as any)?.url ? String((row as any).url) : null,
      logo_url: (row as any)?.logo_url ? String((row as any).logo_url) : null,
      github_stars: typeof (row as any)?.github_stars === "number" ? (row as any).github_stars : null,
      license: (row as any)?.license ? String((row as any).license) : null,
      language: (row as any)?.language ? String((row as any).language) : null,
      github_last_commit: (row as any)?.github_last_commit ? String((row as any).github_last_commit) : null,
      deployment_info: (row as any)?.deployment_info || null,
      key_features: toCleanStringList((row as any)?.key_features),
      pros: toCleanStringList((row as any)?.pros),
      cons: toCleanStringList((row as any)?.cons),
      not_for: toCleanStringList((row as any)?.not_for),
    };
    if (slugKey) toolMetaBySlug.set(slugKey, meta);
    if (nameKey) toolMetaByName.set(nameKey, meta);
  }

  const getToolMeta = (slugVal?: string, nameVal?: string): DbToolMeta | null => {
    const s = String(slugVal || "").toLowerCase().trim();
    if (s && toolMetaBySlug.has(s)) return toolMetaBySlug.get(s) || null;
    const n = String(nameVal || "").toLowerCase().trim();
    if (n && toolMetaByName.has(n)) return toolMetaByName.get(n) || null;
    return null;
  };

  const c = alt.content;
  const pageUrl = `${siteUrl}/alternatives/${alt.saas_slug}`;
  const verifiedPricing = VERIFIED_SAAS_PRICING[alt.saas_slug] || null;
  const saasHomeUrl = (() => {
    const raw = verifiedPricing?.saasPricingUrl;
    if (!raw) return null;
    try {
      return new URL(raw).origin;
    } catch {
      return raw;
    }
  })();

  const extractGithubRepoPath = (urlVal?: string | null): string | null => {
    if (!urlVal || !urlVal.includes("github.com")) return null;
    try {
      const parts = new URL(urlVal).pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0]}/${parts[1].replace(/\.git$/i, "")}`;
      }
    } catch {
      return null;
    }
    return null;
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        name: `Best Open Source Alternatives to ${alt.saas_name}`,
        url: pageUrl,
        description: c.meta_description || c.intro,
        isPartOf: {
          "@type": "WebSite",
          "@id": `${siteUrl}/#website`,
          name: "The Cloud Rain",
          url: siteUrl,
        },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Alternatives", item: `${siteUrl}/alternatives` },
          { "@type": "ListItem", position: 3, name: `${alt.saas_name} Alternatives`, item: pageUrl },
        ],
      },
      ...(Array.isArray(c.alternatives) && c.alternatives.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Top Open Source Alternatives to ${alt.saas_name}`,
              itemListElement: c.alternatives.map((tool, idx) => {
                const candidateSlug = isValidSlug(tool?.slug) ? tool.slug.trim() : null;
                const itemUrl =
                  candidateSlug && approvedSlugs.has(candidateSlug.toLowerCase())
                    ? `${siteUrl}/tools/${candidateSlug}`
                    : tool.url || pageUrl;
                return {
                  "@type": "ListItem",
                  position: idx + 1,
                  item: {
                    "@type": "SoftwareApplication",
                    name: tool.name,
                    url: itemUrl,
                    description: tool.description || tool.tagline,
                    operatingSystem: "Cross-Platform",
                    offers: {
                      "@type": "Offer",
                      price: "0",
                      priceCurrency: "USD",
                    },
                  },
                };
              }),
            },
          ]
        : []),
      ...(Array.isArray(c.faq) && c.faq.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: c.faq.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: item.a,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Breadcrumbs items={[
        { label: "Home", href: "/" },
        { label: "Alternatives", href: "/alternatives" },
        { label: `${alt.saas_name} Alternatives` },
      ]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0 space-y-8">
      {/* ── Flat Editorial Hero (No Bulging Box, No Pricing Calculator) ── */}
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#14171c] p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) as string}
                  alt={`${alt.saas_name} logo`}
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-lg object-contain"
                />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-300/80">
                Open Source Alternatives
              </p>
              <h1 className="mt-0.5 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                Best Open Source Alternatives to {alt.saas_name}
              </h1>
            </div>
          </div>
          <div className="shrink-0 pt-1">
            <ShareButton
              title={`Best Open Source Alternatives to ${alt.saas_name} | The Cloud Rain`}
              url={`${siteUrl}/alternatives/${alt.saas_slug}`}
            />
          </div>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-white/70">{c.intro}</p>

        {/* Human Author & Editorial Audit Byline */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
          <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[10px] font-bold text-white">
            DR
          </div>
          <span>
            Curated by{" "}
            <Link href="/about" className="font-medium text-white/85 hover:text-white underline underline-offset-2 decoration-white/25">
              Dinesh Regar
            </Link>{" "}
            · {c.alternatives?.length || 0} Verified Open-Source Tools ·{" "}
            <Link href="/about#methodology" className="hover:text-white underline underline-offset-2 decoration-white/20">
              Methodology
            </Link>
          </span>
        </div>

        {/* Compact Section Jump Pills */}
        {Array.isArray(c.alternatives) && c.alternatives.length > 0 && (
          <nav aria-label="On this page" className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <a href="#comparison-matrix" className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
              Quick Matrix
            </a>
            <a href="#feature-coverage" className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
              Feature Coverage
            </a>
            {verifiedPricing && (
              <a href="#cost-comparison" className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                Cost vs Self-Hosting
              </a>
            )}
            <a href="#top-alternatives" className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
              Top Picks
            </a>
            {relatedComparisons.length > 0 && (
              <a href="#comparisons" className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                Comparisons
              </a>
            )}
            {Array.isArray(c.faq) && c.faq.length > 0 && (
              <a href="#faq" className="rounded-lg border border-white/10 bg-[#14171c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                FAQ
              </a>
            )}
          </nav>
        )}
      </section>

      {/* ── Table 1: Which Alternative to Choose (Above the Fold) ── */}
      {Array.isArray(c.alternatives) && c.alternatives.length > 0 && (
        <section id="comparison-matrix" className="border-t border-white/10 pt-6 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Which {alt.saas_name} Alternative to Choose
              </h2>
              <p className="mt-1 text-xs text-white/50">
                Ranked by feature parity, active GitHub maintenance, and self-hosting readiness.
              </p>
            </div>
            <AlternativesStackAction saasName={alt.saas_name} tools={c.alternatives} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-[13px] text-white/75">
              <thead>
                <tr className="border-b border-white/15 text-xs text-white/55 font-semibold">
                  <th className="py-3 pr-2 w-8">#</th>
                  <th className="py-3 px-3">App</th>
                  <th className="py-3 px-3 min-w-[180px]">Best For</th>
                  <th className="py-3 px-3 whitespace-nowrap">GitHub Stars</th>
                  <th className="py-3 px-3 whitespace-nowrap">License</th>
                  <th className="py-3 px-3 whitespace-nowrap">Stack</th>
                  <th className="py-3 px-3 whitespace-nowrap">Deploy</th>
                  <th className="py-3 pl-3 pr-4 whitespace-nowrap">Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {c.alternatives.map((t, idx) => {
                  const tSlug = String(t.slug || "").toLowerCase().trim();
                  const dbMeta = getToolMeta(tSlug, t.name);
                  const isInternal = approvedSlugs.has(tSlug);
                  const specHref = isInternal ? `/tools/${tSlug}` : (dbMeta?.url || t.url || `#alt-${tSlug || idx}`);
                  const logoSrc = getToolLogoSrc(dbMeta?.url || t.url, dbMeta?.logo_url);
                  const starsLabel = formatCompactStars(dbMeta?.github_stars ?? t.github_stars);
                  const licenseLabel = dbMeta?.license ? formatLicense(dbMeta.license) : t.license;
                  const commitLabel = formatCommitFreshness(dbMeta?.github_last_commit);
                  const deployLabel = getDeployLabel(dbMeta?.deployment_info);

                  return (
                    <tr key={`matrix-${t.slug || t.name}`} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 pl-4 pr-2 font-mono text-white/40">{idx + 1}</td>
                      <td className="py-3 px-3 font-semibold text-white whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {logoSrc && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logoSrc}
                              alt={`${t.name} logo`}
                              width={18}
                              height={18}
                              loading="lazy"
                              className="h-4.5 w-4.5 shrink-0 rounded object-contain bg-white/5 p-0.5"
                            />
                          )}
                          <a href={`#alt-${tSlug || idx}`} className="hover:text-sky-300 transition-colors">
                            {t.name}
                          </a>
                          {isInternal && (
                            <Link
                              href={specHref}
                              title={`View ${t.name} specs`}
                              className="text-[11px] font-normal text-sky-400/80 hover:text-sky-300"
                            >
                              ↗
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-white/65 leading-snug">{t.best_for || t.tagline}</td>
                      <td className="py-3 px-3 font-mono text-amber-300 whitespace-nowrap">
                        {starsLabel ? `★ ${starsLabel}` : "—"}
                      </td>
                      <td className="py-3 px-3 font-mono text-white/80 whitespace-nowrap">
                        {licenseLabel || "Open Source"}
                      </td>
                      <td className="py-3 px-3 font-mono text-white/65 whitespace-nowrap">
                        {dbMeta?.language || "—"}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/75">
                          {deployLabel}
                        </span>
                      </td>
                      <td className="py-3 pl-3 pr-4 whitespace-nowrap text-emerald-300/90">
                        {commitLabel || "Active"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── Table 2: Feature Coverage & Trade-Offs Matrix ── */}
      {Array.isArray(c.alternatives) && c.alternatives.length > 0 && (
        <section id="feature-coverage" className="border-t border-white/10 pt-6 scroll-mt-20">
          <div className="mb-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              How Each Alternative Replaces {alt.saas_name}
            </h2>
            <p className="mt-1 text-xs text-white/50">
              Side-by-side strengths and honest trade-offs before you migrate.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-[13px] text-white/75">
              <thead>
                <tr className="border-b border-white/15 text-xs text-white/55 font-semibold">
                  <th className="py-3 pr-3 whitespace-nowrap">App</th>
                  <th className="py-3 px-3 min-w-[230px]">What It Covers</th>
                  <th className="py-3 px-3 min-w-[210px]">Main Trade-Off / Not Included</th>
                  <th className="py-3 pl-3 pr-4 whitespace-nowrap text-right">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {c.alternatives.map((t, idx) => {
                  const tSlug = String(t.slug || "").toLowerCase().trim();
                  const dbMeta = getToolMeta(tSlug, t.name);
                  const coversList = dbMeta?.key_features?.length
                    ? dbMeta.key_features.slice(0, 2)
                    : dbMeta?.pros?.length
                    ? dbMeta.pros.slice(0, 2)
                    : [];
                  const coversText = coversList.length > 0 ? coversList.join(" · ") : t.tagline;
                  const tradeoffList = dbMeta?.cons?.length
                    ? dbMeta.cons.slice(0, 2)
                    : dbMeta?.not_for?.length
                    ? dbMeta.not_for.slice(0, 1)
                    : [];
                  const tradeoffText =
                    tradeoffList.length > 0
                      ? tradeoffList.join(" · ")
                      : "Requires self-hosting setup, updates, and backups.";

                  return (
                    <tr key={`cov-${t.slug || t.name}`} className="hover:bg-white/[0.03] transition-colors align-top">
                      <td className="py-3.5 pl-4 pr-3 font-semibold text-white whitespace-nowrap">
                        <a href={`#alt-${tSlug || idx}`} className="hover:text-sky-300 transition-colors">
                          {t.name}
                        </a>
                      </td>
                      <td className="py-3.5 px-3 text-white/75 leading-relaxed">{coversText}</td>
                      <td className="py-3.5 px-3 text-white/55 leading-relaxed">{tradeoffText}</td>
                      <td className="py-3.5 pl-3 pr-4 text-right font-mono font-semibold text-emerald-300 whitespace-nowrap">
                        {t.similarity_score}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── Table 3: What You'd Pay — SaaS vs Self-Hosting Cost Table ── */}
      {verifiedPricing && (
        <section id="cost-comparison" className="border-t border-white/10 pt-6 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                What You&apos;d Pay: {alt.saas_name} vs Self-Hosting
              </h2>
              <p className="mt-1 text-xs text-white/50">
                {verifiedPricing.saasPricingTier} ({formatUsd(verifiedPricing.unitCostMonthly)}/mo per {verifiedPricing.unitName.toLowerCase().replace(/s$/, "")}) vs {verifiedPricing.openSourceAlternative} on a dedicated VPS.
              </p>
            </div>
            {verifiedPricing.saasPricingUrl && (
              <a
                href={verifiedPricing.saasPricingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-white/45 hover:text-sky-300 underline underline-offset-2"
              >
                Pricing source ↗
              </a>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-[13px] text-white/75">
              <thead>
                <tr className="border-b border-white/15 text-xs text-white/55 font-semibold">
                  <th className="py-3 pr-3 whitespace-nowrap">Scale ({verifiedPricing.unitName})</th>
                  <th className="py-3 px-3 whitespace-nowrap">{alt.saas_name} (Est. Monthly)</th>
                  <th className="py-3 px-3 whitespace-nowrap">Self-Hosted VPS (Hetzner / DO)</th>
                  <th className="py-3 pl-3 pr-4 whitespace-nowrap text-right">Est. Annual Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {buildCostRows(verifiedPricing).map((row) => (
                  <tr key={row.label} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 pl-4 pr-3 font-medium text-white whitespace-nowrap">
                      {row.label} <span className="font-mono text-white/50">({row.units})</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-rose-300/90 whitespace-nowrap">
                      {formatUsd(row.saasMonthly)}/mo
                    </td>
                    <td className="py-3 px-3 font-mono text-white/80 whitespace-nowrap">
                      {formatUsd(row.hetznerMonthly)} – {formatUsd(row.doMonthly)}/mo
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right font-mono font-semibold text-emerald-300 whitespace-nowrap">
                      {row.annualSavings > 0 ? `Save ${formatUsd(row.annualSavings)}/yr` : "Comparable"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-white/45">
            Recommended spec: <span className="text-white/65">{verifiedPricing.vpsSpec}</span> (includes ~{formatUsd(verifiedPricing.backupCostMonthly)}/mo automated backups). {verifiedPricing.methodology}
          </p>
        </section>
      )}

      {/* ── Clean Inline Sponsored / Advertise Slot ── */}
      <div className="space-y-1.5">
        <Link
          href="/sponsor"
          className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#14171c] px-4 py-3.5 transition hover:border-white/25"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 font-mono text-xs font-bold text-sky-300">
              CR
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white group-hover:text-sky-300 transition-colors">
                  Feature your open-source tool or VPS here
                </span>
                <span className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/50">
                  Sponsored
                </span>
              </div>
              <p className="text-xs text-white/55 truncate">
                Reach developers actively comparing {alt.saas_name} alternatives and self-hosted stacks.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-sky-300 group-hover:translate-x-0.5 transition-transform">
            View Sponsorships →
          </span>
        </Link>
        <div className="flex justify-end">
          <Link href="/sponsor" className="text-[11px] text-white/40 hover:text-white/70 transition-colors">
            Advertise on The Cloud Rain
          </Link>
        </div>
      </div>

      {/* ── Top Alternatives (With Live Screenshots & Flat Editorial Layout) ── */}
      <section id="top-alternatives" className="space-y-8 border-t border-white/10 pt-6 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-white">
            Top {alt.saas_name} Alternatives in Detail
          </h2>
        </div>

        {c.alternatives?.map((tool, i) => {
          const toolSlug = String(tool.slug || "").toLowerCase().trim();
          const dbMeta = getToolMeta(toolSlug, tool.name);
          const isInternal = approvedSlugs.has(toolSlug);
          const externalUrl = isHttpUrl(dbMeta?.url)
            ? dbMeta.url
            : isHttpUrl(tool.url)
            ? tool.url
            : null;
          const href = isInternal
            ? `/tools/${toolSlug}`
            : externalUrl || `https://github.com/search?q=${encodeURIComponent(tool.name)}`;
          const logoSrc = getToolLogoSrc(externalUrl, dbMeta?.logo_url);
          const repoPath = extractGithubRepoPath(externalUrl);
          const screenshot = getToolScreenshotSrc(toolSlug, repoPath);
          const starsLabel = formatCompactStars(dbMeta?.github_stars ?? tool.github_stars);
          const commitLabel = formatCommitFreshness(dbMeta?.github_last_commit);
          const licenseLabel = dbMeta?.license ? formatLicense(dbMeta.license) : tool.license;

          return (
            <article
              key={tool.slug || tool.name}
              id={`alt-${toolSlug || i}`}
              className={`scroll-mt-24 space-y-4 ${i > 0 ? "border-t border-white/10 pt-8" : ""}`}
            >
              {/* Header Row: #Rank + Logo + Name + Stars + Match */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm font-semibold text-white/40">#{i + 1}</span>
                  {logoSrc && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#14171c] p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoSrc}
                        alt={`${tool.name} logo`}
                        width={24}
                        height={24}
                        loading="lazy"
                        className="h-6 w-6 rounded object-contain"
                      />
                    </div>
                  )}
                  <Link
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-xl font-bold text-white transition hover:text-sky-300 truncate"
                  >
                    {tool.name}
                  </Link>
                  {starsLabel && (
                    <span className="font-mono text-xs text-amber-300">
                      ★ {starsLabel}
                    </span>
                  )}
                </div>

                <span className="font-mono text-xs font-semibold text-emerald-300">
                  {tool.similarity_score}% match
                </span>
              </div>

              <p className="text-sm text-white/80">{tool.tagline}</p>

              {/* Real Product UI Screenshot (only rendered when a real capture exists — no placeholder boxes) */}
              {screenshot?.isRealUi && (
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-2xl border border-white/10 bg-[#111318]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshot.src}
                    alt={`${tool.name} live interface screenshot`}
                    width={1280}
                    height={720}
                    loading="lazy"
                    className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01]"
                  />
                </Link>
              )}

              <p className="text-sm leading-relaxed text-white/65">{tool.description}</p>

              {/* Compact Inline Metadata Specs */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/55">
                {licenseLabel && (
                  <span>
                    License: <strong className="font-mono font-medium text-white/85">{licenseLabel}</strong>
                  </span>
                )}
                {dbMeta?.language && (
                  <span>
                    Language: <strong className="font-mono font-medium text-white/85">{dbMeta.language}</strong>
                  </span>
                )}
                {commitLabel && (
                  <span className="text-emerald-300/90">
                    Active · {commitLabel}
                  </span>
                )}
                {tool.best_for && (
                  <span>
                    Best for: <span className="text-white/75">{tool.best_for}</span>
                  </span>
                )}
              </div>

              {/* Clean CTA Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
                >
                  {isInternal ? `View ${tool.name} Specs & Docker →` : `Visit ${tool.name} ↗`}
                </Link>
                {isInternal && externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
                  >
                    Official Site ↗
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* ── Flat Editorial Sections (Why Switch, Migration Tips, FAQs, Conclusion) ── */}
      {c.why_alternatives && (
        <section id="why-switch" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">
            Why look for {alt.saas_name} alternatives?
          </h2>
          <p className="mt-2.5 text-sm leading-7 text-white/65">{c.why_alternatives}</p>
        </section>
      )}

      {c.migration_tips && (
        <section id="migration-tips" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">Migration Tips</h2>
          <p className="mt-2.5 text-sm leading-7 text-white/65">{c.migration_tips}</p>
        </section>
      )}

      {c.faq && c.faq.length > 0 && (
        <section id="faq" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4">
            {c.faq.map((item, i) => (
              <div key={i} className="border-b border-white/[0.08] pb-4 last:border-0">
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-6 text-white/65">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {c.conclusion && (
        <section className="border-t border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-white">Conclusion</h2>
          <p className="mt-2.5 text-sm leading-7 text-white/65">{c.conclusion}</p>
        </section>
      )}

      {relatedComparisons.length > 0 && (
        <section id="comparisons" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">
            {alt.saas_name} Head-to-Head Comparisons
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {relatedComparisons.map((comp) => (
              <Link
                key={comp.slug}
                href={`/vs/${comp.slug}`}
                className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#14171c] px-4 py-3 text-sm font-medium text-white/85 transition hover:border-white/25 hover:text-white"
              >
                <span>{comp.tool_a} vs {comp.tool_b}</span>
                <span className="text-sky-300 group-hover:translate-x-0.5 transition-transform">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="border-t border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-white">
            Related {alt.saas_name} Deep Dives
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedArticles.map((art) => (
              <Link
                key={art.slug}
                href={`/article-museum/${art.slug}`}
                className="group rounded-xl border border-white/10 bg-[#14171c] p-4 transition hover:border-white/25"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {art.tool_name}
                </span>
                <p className="mt-1 text-xs font-semibold leading-snug text-white group-hover:text-sky-200 line-clamp-2">
                  {art.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-white/10 pt-6">
        <div className="flex flex-wrap gap-2.5">
          <Link href="/alternatives" className="rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 hover:border-white/30 hover:text-white transition">
            All SaaS Alternatives →
          </Link>
          <Link href="/vs" className="rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 hover:border-white/30 hover:text-white transition">
            Tool Comparisons →
          </Link>
          <Link href="/free-tools" className="rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 hover:border-white/30 hover:text-white transition">
            Browse All Tools →
          </Link>
        </div>
      </section>
        </div>

        {/* Sticky Editorial Right Rail */}
        <aside aria-label={`${alt.saas_name} overview and jump list`} className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            {/* Commercial SaaS Summary Card */}
            <div className="rounded-2xl border border-white/10 bg-[#14171c] p-5 space-y-3.5">
              <div className="flex items-center gap-3">
                {getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) && (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 p-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) as string}
                      alt={`${alt.saas_name} logo`}
                      width={26}
                      height={26}
                      className="h-6 w-6 rounded object-contain"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                    Replacing SaaS
                  </p>
                  <p className="truncate font-display text-base font-bold text-white">
                    {alt.saas_name}
                  </p>
                </div>
              </div>
              {alt.saas_description && (
                <p className="text-xs leading-relaxed text-white/60 line-clamp-3">
                  {alt.saas_description}
                </p>
              )}
              {saasHomeUrl && (
                <a
                  href={saasHomeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200"
                >
                  Visit {alt.saas_name} ↗
                </a>
              )}
            </div>

            {/* Quick-Jump Alternatives List */}
            {Array.isArray(c.alternatives) && c.alternatives.length > 0 && (
              <nav
                aria-label="Alternatives quick jump"
                className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-2"
              >
                <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                  Top {c.alternatives.length} Alternatives
                </p>
                <ul className="space-y-1">
                  {c.alternatives.map((tool, i) => {
                    const slugKey = String(tool.slug || "").toLowerCase().trim();
                    const dbMeta = getToolMeta(slugKey, tool.name);
                    const iconSrc = getToolLogoSrc(dbMeta?.url || tool.url, dbMeta?.logo_url);
                    return (
                      <li key={`rail-${tool.slug || i}`}>
                        <a
                          href={`#alt-${slugKey || i}`}
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-white/75 transition hover:bg-white/[0.06] hover:text-white"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {iconSrc && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={iconSrc}
                                alt=""
                                width={18}
                                height={18}
                                className="h-4.5 w-4.5 shrink-0 rounded object-contain"
                              />
                            )}
                            <span className="truncate font-medium">{tool.name}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-emerald-300/90">
                            {tool.similarity_score}%
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}

            {/* Partner / Sponsor Slot */}
            <div className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                Building an Alternative?
              </p>
              <p className="text-xs leading-relaxed text-white/60">
                Get listed in our {alt.saas_name} alternatives matrix or sponsor this hub.
              </p>
              <div className="flex items-center gap-3 pt-1 text-xs">
                <Link href="/upload" className="font-medium text-white hover:text-sky-300 underline underline-offset-2">
                  Submit Tool
                </Link>
                <Link href="/sponsor" className="text-white/55 hover:text-white transition">
                  Sponsor →
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
