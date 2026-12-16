import { getSiteUrl } from "@/lib/site-url";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { VERIFIED_SAAS_PRICING } from "@/lib/pricing-data";
import CostBenchmarkShareStrip from "@/components/weekly/CostBenchmarkShareStrip";
import NewsletterSignup from "@/components/NewsletterSignup";
import type { Metadata } from "next";
import Link from "next/link";

type WeeklyRoundupRow = {
  id: string;
  title: string;
  slug: string;
  week_date: string;
};

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Open-Source Tool Roundups",
  description:
    "Browse published roundups of open-source software and developer tools, with weekly summaries and verified SaaS-exit cost benchmarks.",
  alternates: { canonical: "/weekly-roundups" },
  openGraph: {
    title: "Open-Source Tool Roundups | The Cloud Rain",
    description:
      "Browse published roundups of open-source software, self-hosted tools, and SaaS cost benchmarks.",
    type: "website",
    url: `${siteUrl}/weekly-roundups`,
  },
  twitter: {
    card: "summary_large_image",
    title: "Open-Source Tool Roundups | The Cloud Rain",
    description:
      "Browse published roundups of open-source software, self-hosted tools, and SaaS cost benchmarks.",
  },
};

// Revalidate weekly roundups hourly via ISR
export const revalidate = 86400;

async function getWeeklyRoundups(): Promise<WeeklyRoundupRow[]> {
  const supabase = getAdmin();
  const { data, error } = await supabase
    .from("weekly_roundups")
    .select("id, title, slug, week_date")
    .eq("status", "published")
    .order("week_date", { ascending: false });
  if (error) throw new Error(`Failed to fetch weekly roundups: ${error.message}`);
  return (data || []) as WeeklyRoundupRow[];
}

function formatWeekDate(weekDate: string): string {
  return new Date(weekDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function WeeklyRoundupsPage() {
  const roundups = await getWeeklyRoundups();

  const benchmarkSlugs = ["datadog", "docusign", "notion", "jira", "airtable", "auth0"];
  const benchmarkRows = benchmarkSlugs
    .map((slug) => VERIFIED_SAAS_PRICING[slug])
    .filter(Boolean)
    .map((m) => {
      const saasAnnual = Math.round(m.unitCostMonthly * m.defaultUnits * 12);
      const vpsAnnual = Math.round((m.vpsCostHetzner + m.backupCostMonthly) * 12);
      return {
        saasName: m.saasName,
        saasSlug: m.saasSlug,
        unitsLabel: `${m.defaultUnits} ${m.unitName}`,
        saasAnnual,
        vpsAnnual,
        savingsAnnual: Math.max(0, saasAnnual - vpsAnnual),
        openSourceAlternative: m.openSourceAlternative,
        vpsSpec: m.vpsSpec,
      };
    });

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">
          Weekly Self-Hosted Digest
        </p>
        <h1 className="mt-2 font-display text-4xl text-white md:text-5xl">
          Open-Source Tool Roundups
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
          Weekly editions highlighting newly verified open-source tools, Docker Compose
          self-hosting guides, and real 1-year SaaS-exit cost benchmarks.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
          <a
            href="/feed.xml"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-4 py-2 font-semibold text-amber-200 transition hover:bg-amber-400/20"
          >
            Subscribe via RSS (/feed.xml)
          </a>
          <a
            href="https://x.com/TheCloudRain_"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-medium text-white/80 transition hover:border-white/30 hover:text-white"
          >
            Follow @TheCloudRain_ on X ↗
          </a>
          <Link
            href="/badge"
            className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 font-medium text-cyan-200 transition hover:bg-cyan-400/20"
          >
            Maintainer README Badge →
          </Link>
        </div>
      </section>

      {/* Weekly Self-Hosted Email Digest Signup */}
      <NewsletterSignup variant="card" source="weekly-roundups" />

      {/* Shareable 1-Year SaaS-Exit Cost Benchmarks (Linkable Data Asset) */}
      {benchmarkRows.length > 0 && (
        <section className="rounded-3xl border border-emerald-400/20 bg-white/[0.02] p-6 md:p-8 space-y-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300/85">
                Original Cost Benchmark Data
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                1-Year SaaS vs. Self-Hosted VPS Savings (2026)
              </h2>
              <p className="mt-1 text-xs text-white/55">
                Verified public SaaS pricing compared against dedicated Hetzner VPS + automated
                backups. Free to cite in Reddit, HN, or engineering blogs.
              </p>
            </div>
            <CostBenchmarkShareStrip rows={benchmarkRows} siteUrl={siteUrl} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-white/75">
              <thead>
                <tr className="border-b border-white/10 text-white/45 uppercase tracking-wider font-semibold">
                  <th className="py-2.5 pr-4">Commercial SaaS</th>
                  <th className="py-2.5 px-3">Baseline Scale</th>
                  <th className="py-2.5 px-3">SaaS / Year</th>
                  <th className="py-2.5 px-3">Self-Hosted Stack</th>
                  <th className="py-2.5 px-3">VPS / Year</th>
                  <th className="py-2.5 pl-3 text-right">1-Year Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {benchmarkRows.map((row) => (
                  <tr key={row.saasSlug} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 pr-4 font-semibold text-white">
                      <Link
                        href={`/alternatives/${row.saasSlug}`}
                        className="hover:text-cyan-300 transition underline underline-offset-2"
                      >
                        {row.saasName}
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-white/60">{row.unitsLabel}</td>
                    <td className="py-3 px-3 font-mono text-rose-300">
                      ${row.saasAnnual.toLocaleString("en-US")}/yr
                    </td>
                    <td className="py-3 px-3 text-cyan-200">{row.openSourceAlternative}</td>
                    <td className="py-3 px-3 font-mono text-white/80">
                      ~${row.vpsAnnual.toLocaleString("en-US")}/yr
                    </td>
                    <td className="py-3 pl-3 text-right font-mono font-bold text-emerald-300">
                      ${row.savingsAnnual.toLocaleString("en-US")}/yr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="space-y-4">
        {roundups.length > 0 ? (
          roundups.map((roundup) => (
            <article
              key={roundup.id}
              className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-white/20 hover:bg-white/[0.05]"
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-white/35">
                    Weekly Roundup
                  </p>
                  <h2 className="mt-2 text-xl text-white group-hover:text-cyan-300 transition-colors">
                    {roundup.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-white/45">
                    {formatWeekDate(roundup.week_date)}
                  </p>
                </div>
                <Link
                  href={`/weekly-roundups/${roundup.slug}`}
                  className="inline-flex shrink-0 items-center justify-center rounded-full border border-white/15 px-5 py-2.5 text-sm text-white/70 transition hover:border-white/30 hover:text-white"
                >
                  Read Roundup →
                </Link>
              </div>
            </article>
          ))
        ) : (
          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/40">
            Weekly roundups coming soon. Check back later.
          </article>
        )}
      </section>
    </div>
  );
}
