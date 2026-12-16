import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { getIndustryPagePath } from "@/lib/industry-url";
import { getSiteUrl } from "@/lib/site-url";
import { cleanSeoDescription, cleanSeoTitle } from "@/lib/seo/metadata-text";
import { BEST_TOOL_GUIDES } from "@/lib/best-guides";
import { formatLicense } from "@/lib/utils/license";
import {
  formatCommitFreshness,
  formatCompactStars,
  getToolLogoSrc,
  getToolScreenshotSrc,
  isHttpUrl,
} from "@/lib/tool-visuals";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 86400;
export const dynamicParams = false;
const siteUrl = getSiteUrl();

function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\(\[.*?\]\(.*?\)\)/g, "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function generateStaticParams() {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("industry_pages")
      .select("slug")
      .eq("status", "published");

    if (error || !Array.isArray(data)) return [];

    return data
      .map((row) => String(row?.slug || "").trim())
      .filter(Boolean)
      .map((slug) => ({ industrySlug: slug.startsWith("best-") ? slug : `best-${slug}` }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: { industrySlug: string } }): Promise<Metadata> {
  if (!params.industrySlug.startsWith("best-")) {
    return {};
  }

  const slug = params.industrySlug;

  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("industry_pages")
      .select("h1_title, meta_title, meta_description")
      .eq("slug", slug)
      .eq("status", "published")
      .single();

    if (error || !data) return {};

    const page = data as any;
    const rawTitle = page.meta_title || page.h1_title || "Best Open-Source Developer Tools";
    return {
      title: cleanSeoTitle(rawTitle, 58),
      description: cleanSeoDescription(page.meta_description || "Discover the best open-source tools.", 155),
      alternates: {
        canonical: getIndustryPagePath(slug),
      },
    };
  } catch {
    return {};
  }
}

export default async function IndustrySlugPage({ params }: { params: { industrySlug: string } }) {
  if (!params.industrySlug.startsWith("best-")) {
    notFound();
  }

  const slug = params.industrySlug;

  const supabase = getAdmin();
  const { data, error } = await supabase
    .from("industry_pages")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (error || !data) {
    notFound();
  }

  const page = data as any;

  let tools: any[] = [];
  if (Array.isArray(page.tool_ids) && page.tool_ids.length > 0) {
    const { data: toolsData, error: toolsError } = await supabase
      .from("open_source_tools")
      .select("id, name, slug, description, category, url, logo_url, license, status, deployment_info, github_stars, language, github_last_commit, key_features, pros, cons, best_for")
      .in("id", page.tool_ids);

    if (!toolsError && Array.isArray(toolsData)) {
      const orderMap = new Map(page.tool_ids.map((id: string, idx: number) => [id, idx]));
      tools = [...toolsData].sort(
        (a, b) => Number(orderMap.get(a.id) ?? 999) - Number(orderMap.get(b.id) ?? 999)
      );
    }
  }

  const toCleanList = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    const out: string[] = [];
    for (const item of val) {
      if (typeof item === "string" && item.trim()) out.push(item.replace(/\s+/g, " ").trim());
      else if (item && typeof item === "object") {
        const text = (item as any).title || (item as any).name || (item as any).text || (item as any).description;
        if (typeof text === "string" && text.trim()) out.push(text.replace(/\s+/g, " ").trim());
      }
    }
    return out;
  };

  const pageUrl = `${siteUrl}${getIndustryPagePath(slug)}`;
  const guideTitleClean = String(page.h1_title || "Best Open-Source Tools").replace(/\s*\(\d{4}\)$/, "");
  const topToolNames = tools.slice(0, 4).map((t) => t.name).join(", ");

  const guideFaqs: Array<{ q: string; a: string }> = [
    {
      q: `What are the top open-source options for ${guideTitleClean.replace(/^Best\s+/i, "")}?`,
      a: topToolNames
        ? `The leading self-hostable open-source choices include ${topToolNames}. Each can be deployed on private servers or Docker infrastructure to replace recurring proprietary SaaS subscriptions.`
        : String(page.intro_paragraph || "All tools listed in this guide are verified open-source, self-hostable software options."),
    },
    ...(page.why_open_source
      ? [
          {
            q: `Why choose self-hosted open source over commercial SaaS here?`,
            a: String(page.why_open_source),
          },
        ]
      : []),
    ...(page.how_to_choose
      ? [
          {
            q: `How should teams pick the right open-source stack from this shortlist?`,
            a: String(page.how_to_choose),
          },
        ]
      : []),
  ];

  const industryStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": pageUrl,
        url: pageUrl,
        name: page.h1_title || "Best Developer Tools",
        description: page.intro_paragraph || page.meta_description,
        isPartOf: {
          "@type": "WebSite",
          "@id": `${siteUrl}/#website`,
          name: "The Cloud Rain",
          url: siteUrl,
        },
      },
      ...(tools.length > 0
        ? [
            {
              "@type": "ItemList",
              name: page.h1_title || "Recommended Open Source Tools",
              numberOfItems: tools.length,
              itemListElement: tools.map((tool: any, idx: number) => {
                const isApproved = String(tool.status || "").toLowerCase() === "approved";
                return {
                  "@type": "ListItem",
                  position: idx + 1,
                  name: tool.name,
                  url: isApproved && tool.slug ? `${siteUrl}/tools/${tool.slug}` : (tool.url || pageUrl),
                  description: stripMarkdown(tool.description ?? ""),
                };
              }),
            },
          ]
        : []),
      ...(guideFaqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: guideFaqs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.a,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(industryStructuredData) }}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Buyer Guides", href: "/blog" },
          { label: page.h1_title || slug },
        ]}
      />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_250px]">
        {/* ── Main Editorial Column (Zapier / PostHog Flat Article Layout) ── */}
        <article className="min-w-0 space-y-8">
          {/* Editorial Header */}
          <header className="space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#eceef2]">
              {page.h1_title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[10px] font-bold text-[#eceef2]">
                DR
              </div>
              <span>
                By{" "}
                <Link href="/about" className="font-medium text-white/85 hover:text-white underline underline-offset-2 decoration-white/25">
                  Dinesh Regar
                </Link>{" "}
                · {tools.length} Verified Open-Source Picks ·{" "}
                <Link href="/about#methodology" className="hover:text-white underline underline-offset-2 decoration-white/20">
                  Methodology
                </Link>
              </span>
            </div>
            {page.intro_paragraph && (
              <p className="text-[15px] sm:text-base leading-7 text-[#c8ccd6]">
                {page.intro_paragraph}
              </p>
            )}
            {tools.length > 0 && (
              <nav aria-label="On this page" className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <a href="#at-a-glance" className="rounded-lg border border-white/10 bg-[#18191c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                  At a Glance
                </a>
                <a href="#tradeoffs-matrix" className="rounded-lg border border-white/10 bg-[#18191c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                  Strengths &amp; Trade-Offs
                </a>
                <a href="#recommended-tools" className="rounded-lg border border-white/10 bg-[#18191c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                  Top Picks
                </a>
                {page.how_to_choose && (
                  <a href="#how-to-choose" className="rounded-lg border border-white/10 bg-[#18191c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                    How to Choose
                  </a>
                )}
                <a href="#faq" className="rounded-lg border border-white/10 bg-[#18191c] px-2.5 py-1 text-white/75 transition hover:border-white/25 hover:text-white">
                  FAQ
                </a>
              </nav>
            )}
          </header>

          {/* ── Table 1: Flat Hairline At-a-Glance Matrix ── */}
          {tools.length > 0 && (
            <section id="at-a-glance" className="scroll-mt-24 border-t border-white/10 pt-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#eceef2]">
                At a Glance
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-white/15 text-xs font-semibold text-white/55">
                      <th className="py-3 pr-4">Tool</th>
                      <th className="py-3 px-3 whitespace-nowrap">GitHub Stars</th>
                      <th className="py-3 px-3 whitespace-nowrap">License</th>
                      <th className="py-3 px-3 whitespace-nowrap">Stack</th>
                      <th className="py-3 px-3 whitespace-nowrap">Deployment</th>
                      <th className="py-3 pl-3 whitespace-nowrap">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08]">
                    {tools.map((tool: any, idx: number) => {
                      const isApproved = String(tool.status || "").toLowerCase() === "approved";
                      const href = isApproved && tool.slug ? `/tools/${tool.slug}` : (tool.url || "#");
                      const formattedLic = tool.license ? formatLicense(String(tool.license)) : "Open Source";
                      const dep = tool.deployment_info as { docker?: boolean; docker_compose?: boolean; self_hosted?: boolean } | null;
                      const deployLabel =
                        dep?.docker || dep?.docker_compose
                          ? "Docker Ready"
                          : dep?.self_hosted
                          ? "Self-Hostable"
                          : "Open Source";
                      const logoSrc = getToolLogoSrc(tool.url, tool.logo_url);
                      const starsLabel = formatCompactStars(tool.github_stars);

                      return (
                        <tr key={tool.id} className="transition-colors hover:bg-white/[0.02]">
                          <td className="py-3 pr-4 font-medium text-[#eceef2] whitespace-nowrap">
                            <a
                              href={`#tool-${tool.slug || idx}`}
                              className="inline-flex items-center gap-2 hover:text-sky-300 transition"
                            >
                              {logoSrc && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={logoSrc}
                                  alt=""
                                  width={18}
                                  height={18}
                                  loading="lazy"
                                  className="h-4.5 w-4.5 shrink-0 rounded object-contain"
                                />
                              )}
                              <span>{tool.name}</span>
                            </a>
                          </td>
                          <td className="py-3 px-3 font-mono text-amber-300 whitespace-nowrap">
                            {starsLabel ? `★ ${starsLabel}` : "—"}
                          </td>
                          <td className="py-3 px-3 font-mono text-white/80 whitespace-nowrap">{formattedLic}</td>
                          <td className="py-3 px-3 font-mono text-white/65 whitespace-nowrap">{tool.language || "—"}</td>
                          <td className="py-3 px-3 text-white/70 whitespace-nowrap">{deployLabel}</td>
                          <td className="py-3 pl-3 whitespace-nowrap">
                            <Link
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-sky-300 underline underline-offset-2 hover:text-sky-200"
                            >
                              {isApproved ? "Specs →" : "Visit ↗"}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ── Table 2: Strengths & Trade-Offs Matrix ── */}
          {tools.length > 0 && (
            <section id="tradeoffs-matrix" className="scroll-mt-24 border-t border-white/10 pt-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#eceef2]">
                Strengths &amp; Trade-Offs at a Glance
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-white/15 text-xs font-semibold text-white/55">
                      <th className="py-3 pr-3 whitespace-nowrap">Tool</th>
                      <th className="py-3 px-3 min-w-[200px]">Key Strength</th>
                      <th className="py-3 px-3 min-w-[200px]">Main Trade-Off</th>
                      <th className="py-3 pl-3 min-w-[160px]">Best For</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08]">
                    {tools.map((tool: any, idx: number) => {
                      const pros = toCleanList(tool.pros);
                      const features = toCleanList(tool.key_features);
                      const cons = toCleanList(tool.cons);
                      const bestFor = toCleanList(tool.best_for);
                      const strength = pros[0] || features[0] || stripMarkdown(tool.description ?? "").slice(0, 110);
                      const tradeoff = cons[0] || "Self-hosting maintenance & updates managed by your team.";
                      const fit = bestFor[0] || tool.category || "Developer teams";

                      return (
                        <tr key={`tf-${tool.id}`} className="align-top transition-colors hover:bg-white/[0.02]">
                          <td className="py-3.5 pr-3 font-medium text-[#eceef2] whitespace-nowrap">
                            <a href={`#tool-${tool.slug || idx}`} className="hover:text-sky-300 transition">
                              {tool.name}
                            </a>
                          </td>
                          <td className="py-3.5 px-3 leading-relaxed text-[#c8ccd6]">{strength}</td>
                          <td className="py-3.5 px-3 leading-relaxed text-white/55">{tradeoff}</td>
                          <td className="py-3.5 pl-3 leading-relaxed text-white/75">{fit}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ── Clean Inline Sponsored / Advertise Slot ── */}
          <div className="space-y-1.5">
            <Link
              href="/sponsor"
              className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#18191c] px-4 py-3.5 transition hover:border-white/25"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 font-mono text-xs font-bold text-sky-300">
                  CR
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#eceef2] group-hover:text-sky-300 transition-colors">
                      Feature your open-source tool or VPS here
                    </span>
                    <span className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/50">
                      Sponsored
                    </span>
                  </div>
                  <p className="text-xs text-white/55 truncate">
                    Reach developers actively evaluating {guideTitleClean.toLowerCase()}.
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

          {/* ── Single-Column Editorial Tool Reviews (Zero Awkward Grid Boxes) ── */}
          {tools.length > 0 && (
            <section id="recommended-tools" className="scroll-mt-24 space-y-8 border-t border-white/10 pt-6">
              <h2 className="font-display text-2xl font-bold text-white">
                Top {tools.length} Open-Source Picks
              </h2>

              <div className="space-y-8">
                {tools.map((tool: any, idx: number) => {
                  const isApproved = String(tool.status || "").toLowerCase() === "approved";
                  const toolUrl = isApproved && tool.slug ? `/tools/${tool.slug}` : (tool.url || "#");
                  const logoSrc = getToolLogoSrc(tool.url, tool.logo_url);
                  const screenshot = getToolScreenshotSrc(String(tool.slug || ""), null);
                  const starsLabel = formatCompactStars(tool.github_stars);
                  const commitLabel = formatCommitFreshness(tool.github_last_commit);
                  const formattedLic = tool.license ? formatLicense(String(tool.license)) : null;

                  return (
                    <div
                      key={tool.id}
                      id={`tool-${tool.slug || idx}`}
                      className={`scroll-mt-24 space-y-3.5 ${idx > 0 ? "border-t border-white/10 pt-8" : ""}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-sm font-semibold text-white/40">
                            {idx + 1}.
                          </span>
                          {logoSrc && (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#14171c] p-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={logoSrc}
                                alt={`${tool.name || "Tool"} logo`}
                                width={24}
                                height={24}
                                loading="lazy"
                                className="h-6 w-6 rounded object-contain"
                              />
                            </div>
                          )}
                          <h3 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                            <Link
                              href={toolUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="transition hover:text-sky-300"
                            >
                              {tool.name}
                            </Link>
                          </h3>
                        </div>

                        {starsLabel && (
                          <span className="font-mono text-xs font-semibold text-amber-300">
                            ★ {starsLabel}
                          </span>
                        )}
                      </div>

                      {/* Real Product UI Screenshot (only when captured — zero placeholder boxes) */}
                      {screenshot?.isRealUi && (
                        <Link
                          href={toolUrl}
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

                      <p className="text-sm sm:text-base leading-relaxed text-white/75">
                        {stripMarkdown(tool.description ?? "")}
                      </p>

                      {/* Clean Inline Spec Row */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/55">
                        {tool.category && (
                          <span>
                            Category: <strong className="font-medium text-white/85">{tool.category}</strong>
                          </span>
                        )}
                        {formattedLic && (
                          <span>
                            License: <strong className="font-mono font-medium text-white/85">{formattedLic}</strong>
                          </span>
                        )}
                        {tool.language && (
                          <span>
                            Language: <strong className="font-mono font-medium text-white/85">{tool.language}</strong>
                          </span>
                        )}
                        {commitLabel && (
                          <span className="text-emerald-300/90">
                            Active · {commitLabel}
                          </span>
                        )}
                      </div>

                      {/* Crisp Action Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Link
                          href={toolUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
                        >
                          {isApproved ? `View ${tool.name} Specs & Docker →` : `Visit ${tool.name} ↗`}
                        </Link>
                        {isApproved && isHttpUrl(tool.url) && (
                          <a
                            href={tool.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
                          >
                            Official Site ↗
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Flat Editorial Decision Guide (No Bulging 2-Col Boxes) ── */}
          {page.why_open_source && (
            <section id="why-open-source" className="scroll-mt-24 border-t border-white/10 pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
                Why Self-Host
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Why Choose Open Source?
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-white/70">
                {page.why_open_source}
              </p>
            </section>
          )}

          {page.how_to_choose && (
            <section id="how-to-choose" className="scroll-mt-24 border-t border-white/10 pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300/80">
                Selection Guide
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                How to Choose the Right Stack
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-white/70">
                {page.how_to_choose}
              </p>
            </section>
          )}

          {/* ── Plain-Text Hairline FAQ ── */}
          {guideFaqs.length > 0 && (
            <section id="guide-faq" className="scroll-mt-24 border-t border-white/10 pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
                Questions
              </p>
              <div className="mt-4 divide-y divide-white/[0.08]">
                {guideFaqs.map((faq, idx) => (
                  <div key={idx} className="py-4 first:pt-0">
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

          {/* ── Related Comparisons & More Buyer Guides (Flat) ── */}
          {Array.isArray(page.related_vs_slugs) && page.related_vs_slugs.length > 0 && (
            <section className="space-y-2.5 border-t border-white/10 pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                Related Head-to-Head Comparisons
              </p>
              <div className="flex flex-wrap gap-2">
                {page.related_vs_slugs.map((vsSlug: string) => (
                  <Link
                    key={vsSlug}
                    href={`/vs/${vsSlug}`}
                    className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white/80 transition hover:border-white/35 hover:text-white"
                  >
                    {vsSlug.replace(/-vs-/g, " vs ").replace(/-/g, " ")} →
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3 border-t border-white/10 pt-6">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                More Buyer Guides
              </p>
              <Link
                href="/blog"
                className="text-xs font-medium text-sky-300 transition hover:text-sky-200"
              >
                All guides →
              </Link>
            </div>
            <div className="divide-y divide-white/[0.08]">
              {BEST_TOOL_GUIDES.filter((g) => g.slug !== slug)
                .slice(0, 4)
                .map((guide) => (
                  <Link
                    key={guide.slug}
                    href={guide.href}
                    className="group flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm transition"
                  >
                    <span className="font-medium text-white/85 group-hover:text-sky-300 transition">
                      {guide.title}
                    </span>
                    <span className="text-xs text-white/45">{guide.category}</span>
                  </Link>
                ))}
            </div>
          </section>
        </article>

        {/* ── Slim Sticky Table of Contents Rail (Desktop Only) ── */}
        <aside aria-label="In this guide" className="hidden lg:block">
          <div className="sticky top-24 space-y-5 border-l border-white/10 pl-5 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
              In This Guide
            </p>
            <nav className="space-y-2">
              {tools.length > 0 && (
                <a
                  href="#at-a-glance"
                  className="block text-white/60 transition hover:text-white"
                >
                  At a Glance Table
                </a>
              )}
              {tools.map((tool: any, idx: number) => (
                <a
                  key={`toc-${tool.id}`}
                  href={`#tool-${tool.slug || idx}`}
                  className="block truncate text-white/60 transition hover:text-white"
                >
                  {idx + 1}. {tool.name}
                </a>
              ))}
              {page.why_open_source && (
                <a
                  href="#why-open-source"
                  className="block text-white/60 transition hover:text-white"
                >
                  Why Open Source?
                </a>
              )}
              {page.how_to_choose && (
                <a
                  href="#how-to-choose"
                  className="block text-white/60 transition hover:text-white"
                >
                  How to Choose
                </a>
              )}
              {guideFaqs.length > 0 && (
                <a
                  href="#guide-faq"
                  className="block text-white/60 transition hover:text-white"
                >
                  Questions
                </a>
              )}
            </nav>

            <div className="border-t border-white/10 pt-4 space-y-2">
              <Link
                href="/free-tools"
                className="block font-medium text-sky-300 hover:text-sky-200 transition"
              >
                Explore All Tools →
              </Link>
              <Link
                href="/alternatives"
                className="block text-white/60 hover:text-white transition"
              >
                SaaS Alternatives →
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
