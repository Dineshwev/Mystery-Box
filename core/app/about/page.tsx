import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn how The Cloud Rain curates open-source developer tools, self-hosted software, and lightweight SaaS alternatives with moderation-first quality control.",
  alternates: {
    canonical: "/about"
  },
  openGraph: {
    title: "About The Cloud Rain",
    description:
      "The Cloud Rain is a moderation-first platform for discovering open-source developer tools and lightweight SaaS alternatives.",
    url: `${siteUrl}/about`
  }
};

const aboutSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      name: "About The Cloud Rain",
      url: `${siteUrl}/about`,
      description:
        "About The Cloud Rain and its moderation-first approach to open-source software, developer utilities, and SaaS alternatives."
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: siteUrl
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "About",
          item: `${siteUrl}/about`
        }
      ]
    },
    {
      "@type": "Organization",
      name: "The Cloud Rain",
      url: siteUrl,
      sameAs: ["https://github.com/dineshwev", "https://x.com/TheCloudRain_"]
    }
  ]
};

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Dinesh Regar",
  jobTitle: "Founder & Maintainer",
  worksFor: {
    "@type": "Organization",
    name: "The Cloud Rain",
    url: "https://www.thecloudrain.org"
  },
  alumniOf: "IIITDM Jabalpur",
  sameAs: [
    "https://github.com/Dineshwev",
    "https://www.linkedin.com/in/dinesh-regar-038643331"
  ]
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />

      <div className="space-y-4">
        <p className="text-xs uppercase tracking-[0.35em] text-sky-300/80">About</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-[#eceef2] md:text-4xl">Built like a real product team, not a hobby project</h1>
        <p className="max-w-3xl text-[#c2c6d0] leading-relaxed">
          The Cloud Rain is a moderated resource platform for creators, developers, and learners. Our goal is simple: make discovery fast, keep rules clear, and avoid wasting user attention.
        </p>
        <p className="max-w-3xl text-[#c2c6d0] leading-relaxed text-sm">
          This About page explains how The Cloud Rain reviews open-source developer tools, self-hosted software, and related workflow resources. We publish clear moderation and policy standards so users, contributors, and search engines can understand how platform decisions are made.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <article className="border-t border-white/10 pt-6">
          <h2 className="text-xl font-semibold text-[#eceef2]">What we do</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            We curate and audit open-source software, present tools through structured SaaS-alternative hubs, head-to-head comparisons, and Docker self-hosting guides, and support the site with clearly labeled sponsor placements.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            We try to add enough context around each discovery route that users can understand what a page is for, what kind of resource they are looking at, and how platform rules shape the experience. That includes clearer navigation, readable support pages, and moderation language that explains why a listing is visible.
          </p>
        </article>
        <article className="border-t border-white/10 pt-6">
          <h2 className="text-xl font-semibold text-[#eceef2]">What we avoid</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            We avoid hidden redirects, popup-heavy ad flows, and UI that blocks the user from completing the task they came to do.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            We also avoid vague platform language that leaves users guessing about ownership, licensing, moderation, or reporting. Support pages should explain how the site operates in enough detail that visitors, contributors, and search engines can understand the product without reverse-engineering it.
          </p>
        </article>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <article className="border-t border-white/10 pt-6">
          <h2 className="text-xl font-semibold text-[#eceef2]">Who this is for</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            The platform is built for solo developers, early-stage teams, and learners who need practical tools fast. We focus on resources that are usable today, not just trendy links that go stale after a week.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            That means the site should still feel useful whether you are replacing expensive SaaS subscriptions, comparing Docker self-hosting requirements, auditing SPDX licenses, or estimating 1-year VPS infrastructure costs.
          </p>
        </article>
        <article className="border-t border-white/10 pt-6">
          <h2 className="text-xl font-semibold text-[#eceef2]">How moderation works</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            Submissions go through a review queue before they appear in discovery pages. We check for abuse signals, category quality, and license clarity so users can browse with confidence.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
            Review does not mean we guarantee a resource is perfect for every use case. It means we apply current platform checks for clarity, basic trust signals, and fit with the purpose of the directory before content is surfaced more broadly.
          </p>
        </article>
      </div>

      <section className="border-t border-white/10 pt-6">
        <p className="text-xs uppercase tracking-[0.26em] text-white/45">Why this exists</p>
        <h2 className="mt-2 text-xl text-white">A clearer layer between browsing and trust</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          The web already has plenty of tool lists and resource collections. What is often missing is a useful layer of structure between a raw link and a real decision. The Cloud Rain is built to add that structure through moderation, disclosure, support pages, and product framing that helps people evaluate what they are seeing.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          We are not trying to replace original authors, licenses, or source repositories. We are trying to make discovery cleaner and more understandable so a visitor can move from curiosity to decision with less noise and less risk.
        </p>
      </section>

      <section className="border-t border-white/10 pt-6">
        <h2 className="font-display text-xl font-bold text-[#eceef2]">Product principles</h2>
        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#c2c6d0]">
          <li>1. Clear disclosure for ads and sponsor placements.</li>
          <li>2. Moderation first for tool submissions and community deployment notes.</li>
          <li>3. Legal pages that explain ownership, licensing, and privacy in plain language.</li>
          <li>4. A layout that works on desktop and mobile without forcing extra steps.</li>
          <li>5. Fast browsing with progressive loading and clear fallbacks when services fail.</li>
          <li>6. Practical copywriting that helps users decide quickly and safely.</li>
        </ul>
      </section>

      {/* ── Auditable Listing & Ranking Methodology ── */}
      <section id="methodology" className="scroll-mt-24 border-t border-white/10 pt-6">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-300/80">
          E-E-A-T &amp; Transparency
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-[#eceef2]">
          Listing &amp; Ranking Methodology
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
          To ensure every recommendation is defensible, trustworthy, and safe for engineering teams, The Cloud Rain follows a strict, published evaluation framework:
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="border-t border-white/[0.08] pt-4">
            <h3 className="font-semibold text-[#eceef2] text-base">1. Data Sources &amp; Verification</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
              Repository metadata—including GitHub stars, forks, primary programming language, and last commit dates—is fetched directly from the official GitHub API. Every project must have a verifiable public repository and accessible source code.
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-4">
            <h3 className="font-semibold text-[#eceef2] text-base">2. SPDX License Integrity</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
              We audit each tool&apos;s license against official SPDX and OSI registries. We distinguish between permissive licenses (MIT, Apache-2.0, BSD) and copyleft licenses (GPL-3.0, AGPL-3.0) so engineering leaders understand legal obligations before deploying.
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-4">
            <h3 className="font-semibold text-[#eceef2] text-base">3. Directory Ranking Signals</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
              Default tool rankings are calculated using objective signals: total GitHub star momentum, community adoption, active maintenance (commits within the last 90–180 days), and completion of structured evaluation data.
            </p>
          </div>

          <div className="border-t border-white/[0.08] pt-4">
            <h3 className="font-semibold text-[#eceef2] text-base">4. Editorial Independence &amp; Sponsored Policy</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
              No tool can purchase a higher organic star rating or alter factual review metrics. If a placement is sponsored or featured, it is explicitly labeled as such in accordance with our advertising disclosure.
            </p>
          </div>
        </div>

        <div id="readiness-score" className="scroll-mt-24 mt-8 border-t border-white/[0.08] pt-6">
          <h3 className="font-display text-lg font-semibold text-[#eceef2]">
            Open-Source Readiness Score Formula
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
            Every tool profile shows a 0–100 Readiness Score computed deterministically from four weighted signals—no manual overrides or paid boosts:
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/15 text-[#eceef2]">
                  <th className="py-2.5 pr-4 font-semibold">Signal</th>
                  <th className="py-2.5 pr-4 font-semibold">Weight</th>
                  <th className="py-2.5 font-semibold">How It Is Scored</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08] text-[#c2c6d0]">
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-[#eceef2]">Community Adoption</td>
                  <td className="py-2.5 pr-4 font-mono">30%</td>
                  <td className="py-2.5">GitHub star &amp; fork tiers: 25k+ stars (98), 10k+ (90), 3k+ (80), 1k+ (70), 250+ stars or 50+ forks (58), under 250 (45), unverified (35).</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-[#eceef2]">Maintenance Freshness</td>
                  <td className="py-2.5 pr-4 font-mono">30%</td>
                  <td className="py-2.5">Days since last commit: &le;30 days (96), &le;90 days (84), &le;180 days (68), &le;365 days (48), &gt;1 year (25), archived repository (15).</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-[#eceef2]">Self-Host Readiness</td>
                  <td className="py-2.5 pr-4 font-mono">20%</td>
                  <td className="py-2.5">Official Docker / Compose support (95), self-hostable binary or source build (80), manual or cloud-only setup (45).</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-[#eceef2]">License Freedom</td>
                  <td className="py-2.5 pr-4 font-mono">20%</td>
                  <td className="py-2.5">Permissive OSI licenses such as MIT, Apache-2.0, BSD (96), Copyleft OSS such as GPL/AGPL/MPL (82), Source-Available such as BSL/SSPL/ELv2 (58), unverified (45).</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-white/60">
            Score tiers: <strong className="font-medium text-emerald-300">82–100 Production Ready</strong> · <strong className="font-medium text-cyan-200">65–81 Solid Choice</strong> · <strong className="font-medium text-amber-300">Under 65 Evaluate Carefully</strong> · Repositories archived on GitHub are flagged <strong className="font-medium text-rose-300">Archived</strong> regardless of past star count.
          </p>
        </div>

        <div id="corrections" className="scroll-mt-24 mt-6 border-t border-white/[0.08] pt-6">
          <h3 className="font-display text-lg font-semibold text-[#eceef2]">
            Verification Dates &amp; Error Corrections
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
            Tool pages show the exact date GitHub metadata (stars, forks, license, and latest commit) was last synced. Every listing links directly to the project&apos;s public source repository so you can verify license files and release history yourself.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#c2c6d0]">
            Spot an outdated license, archived fork, or inaccurate trade-off? Send the page URL and source link via our{" "}
            <Link href="/contact" className="text-sky-300 underline decoration-sky-300/40 underline-offset-4 hover:text-sky-200">
              contact page
            </Link>{" "}
            or email{" "}
            <a href="mailto:dineshwev.tcr@gmail.com" className="text-sky-300 underline decoration-sky-300/40 underline-offset-4 hover:text-sky-200">
              dineshwev.tcr@gmail.com
            </a>
            —verified corrections are applied directly to the listing.
          </p>
        </div>
      </section>

      <section className="border-t border-white/10 pt-6">
        <p className="text-xs uppercase tracking-[0.26em] text-white/45">Trust and safety</p>
        <h2 className="mt-2 text-xl text-white">How we handle risk</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          We treat moderation, ownership, and transparency as core product features. That means clear policy pages, simple reporting routes, and checks before content appears in key discovery areas.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          If you spot suspicious content, broken links, misleading claims, or licensing issues, report it through our contact channel with the exact page URL. Reports with clear evidence are handled faster and help protect the broader community.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          We also try to design for edge cases. If an external provider fails, if a listing becomes outdated, or if a policy question comes up, the surrounding product should still remain understandable. Good support content reduces confusion even when something goes wrong.
        </p>
      </section>

      <section className="border-t border-white/10 pt-6">
        <p className="text-xs uppercase tracking-[0.26em] text-white/45">Roadmap direction</p>
        <h2 className="mt-2 text-xl text-white">What we are improving next</h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[#c2c6d0]">
          <li>1. Better non-technical onboarding for first-time visitors.</li>
          <li>2. Stronger queue insights for moderation and quality control.</li>
          <li>3. Easier mobile actions for browsing, reporting, and discovery.</li>
          <li>4. More trustworthy metadata around licensing and usage rights.</li>
          <li>5. Stronger supporting pages that document how the platform works.</li>
          <li>6. More meaningful internal links between policy, editorial, and discovery pages.</li>
        </ul>
      </section>

      <section className="border-t border-white/10 pt-6">
        <p className="text-xs uppercase tracking-[0.26em] text-white/45">Operational standards</p>
        <h2 className="mt-2 text-xl text-white">Why supporting pages matter</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          About pages, copyright pages, privacy documents, license explanations, and ad disclosures are not filler content to us. They are part of the product architecture. They help users understand how the platform behaves, how disputes are handled, and what standards shape the experience.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#c2c6d0]">
          They also create a stronger trust layer for search engines and returning visitors by showing that the site is maintained with clear documentation rather than only marketing copy.
        </p>
      </section>
      <section className="rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-8 md:p-12">
        <div className="flex flex-col items-center gap-8 md:flex-row">
          <div className="relative h-24 w-24 flex-shrink-0">
             <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 blur-lg opacity-40" />
             <div className="relative flex h-full w-full items-center justify-center rounded-full border-2 border-white/20 bg-[#0a0a0a] text-3xl font-bold text-white shadow-2xl">
               D
             </div>
          </div>
          <div className="space-y-4 text-center md:text-left">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-sky-300/80">Founder &amp; Maintainer</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-white">Dinesh Regar</h2>
            </div>
            <div className="max-w-xl space-y-3 text-sm leading-relaxed text-white/60">
              <p>
                I&apos;m Dinesh, a B.Tech Electronics &amp; Communication Engineering student at IIITDM Jabalpur (graduating 2027) and a solo developer from Rajasthan, India.
              </p>
              <p>
                I started The Cloud Rain because I kept struggling to find free, open-source alternatives to paid tools, and most lists I found were outdated or copied from each other. So I built the directory the way I wanted to use it: project data pulled from GitHub (stars, last commit, contributors, open issues), every tool approved or rejected by me before it goes live, and plain &ldquo;best for / not ideal for&rdquo; notes instead of hype.
              </p>
              <p>
                I build with Next.js, TypeScript and Supabase. I also run{" "}
                <a
                  href="https://qinsio.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 underline underline-offset-2 hover:text-sky-200"
                >
                  Qinsio
                </a>
                , a free typing-practice platform. Found a wrong or outdated listing? Email me and I&apos;ll fix it.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 md:justify-start">
              <a href="https://github.com/Dineshwev" target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-[#eceef2]/80 transition hover:bg-white/10">GitHub</a>
              <a href="https://github.com/Dineshwev/hidden-open-source-tools" target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-[#eceef2]/80 transition hover:bg-white/10">Project Repo</a>
              <a href="https://www.linkedin.com/in/dinesh-regar-038643331" target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-[#eceef2]/80 transition hover:bg-white/10">LinkedIn</a>
              <a href="mailto:dineshwev.tcr@gmail.com" className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-xs font-semibold text-sky-300 transition hover:bg-cyan-400/20">Email Me</a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 pt-6">
        <p className="text-xs uppercase tracking-[0.26em] text-white/45">Explore resources</p>
        <h2 className="mt-2 text-xl text-white">Developer discovery routes</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/best-free-developer-tools" className="rounded-full bg-emerald-300 px-4 py-2 text-sm font-semibold text-slate-900">
            Developer Tool Comparisons
          </Link>
          <Link href="/open-source-software" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/90">
            Open Source Alternatives
          </Link>
          <Link href="/hidden-tools" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/90">
            Developer Utilities
          </Link>
          <Link href="/free-tools" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/90">
            No-Cost Resources
          </Link>
        </div>
      </section>
    </div>
  );
}
