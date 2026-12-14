import type { Metadata } from "next";
import Link from "next/link";
import { getSiteUrl } from "@/lib/site-url";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Sponsor & Featured Listings",
  description:
    "Reach developers, DevOps engineers, and CTOs evaluating open-source tools and self-hosted SaaS alternatives on The Cloud Rain.",
  alternates: { canonical: "/sponsor" },
  openGraph: {
    title: "Sponsor & Featured Listings | The Cloud Rain",
    description:
      "Partner with The Cloud Rain to reach developers and self-hosters actively comparing open-source software and cloud infrastructure.",
    url: `${siteUrl}/sponsor`,
    type: "website",
  },
};

export default function SponsorPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-10">
      <header className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-sky-300/80">
          Partnerships &amp; Sponsorships
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#eceef2] md:text-4xl">
          Reach Developers Evaluating Open-Source &amp; Self-Hosted Stacks
        </h1>
        <p className="max-w-2xl text-[15px] leading-7 text-[#c2c6d0]">
          The Cloud Rain connects engineering teams, indie builders, and DevOps leaders comparing
          open-source alternatives to commercial SaaS, Docker deployments, and VPS hosting. Every
          sponsorship is clearly labeled and never alters organic rankings or factual benchmarks.
        </p>
      </header>

      <section className="grid gap-5 border-t border-white/10 pt-8 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#18191c] p-5">
          <div>
            <p className="text-xs font-medium text-sky-300">
              For Open-Source Projects
            </p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#eceef2]">
              Expedited Review &amp; Featured Card
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c2c6d0]">
              Skip the community queue with priority listing verification, custom Docker Compose
              quickstart, and a clearly labeled Featured placement on relevant category and
              alternatives hubs.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-6 inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[#eceef2] transition hover:border-white/30"
          >
            Request Featured Listing →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-sky-400/30 bg-[#18191c] p-5">
          <div>
            <p className="text-xs font-medium text-emerald-300">
              For VPS, Cloud &amp; DevTools
            </p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#eceef2]">
              Category &amp; Cost-Table Sponsor
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c2c6d0]">
              High-intent placement alongside our SaaS vs. Self-Hosted VPS cost tables
              and Docker deployment guides across 85+ commercial SaaS replacement hubs.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
          >
            Inquire About Sponsorship →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#18191c] p-5">
          <div>
            <p className="text-xs font-medium text-amber-300">
              Weekly Digest
            </p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#eceef2]">
              Weekly Roundup Spotlight
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c2c6d0]">
              Sponsor an edition of our Weekly Self-Hosted Roundup featuring newly audited
              open-source releases and infrastructure cost benchmarks.
            </p>
          </div>
          <Link
            href="/weekly-roundups"
            className="mt-6 inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[#eceef2] transition hover:border-white/30"
          >
            View Weekly Roundups →
          </Link>
        </div>
      </section>

      <section className="border-t border-white/10 pt-8 space-y-3">
        <h2 className="font-display text-xl font-bold text-[#eceef2]">
          Editorial Independence Guarantee
        </h2>
        <p className="text-[15px] leading-7 text-[#c2c6d0]">
          Sponsorships never buy higher GitHub star counts, altered license audits, or biased VS
          verdicts. All sponsored placements carry an explicit disclosure badge in line with our{" "}
          <Link href="/about#methodology" className="text-sky-300 underline underline-offset-2 hover:text-sky-200">
            published ranking methodology
          </Link>
          .
        </p>
        <p className="text-xs text-white/50">
          Direct partnerships email:{" "}
          <a
            href="mailto:dineshwev.tcr@gmail.com"
            className="text-sky-300 hover:text-sky-200 underline underline-offset-2"
          >
            dineshwev.tcr@gmail.com
          </a>
        </p>
      </section>
    </div>
  );
}
