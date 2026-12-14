import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Eye, CheckCircle, Search, AlertCircle } from "lucide-react";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Security & Trust",
  description: "Learn about The Cloud Rain's manual review process, security standards, and commitment to safe developer tool discovery.",
  alternates: {
    canonical: "/security"
  },
  openGraph: {
    title: "Security & Trust | The Cloud Rain",
    description:
      "Learn how The Cloud Rain handles review standards, trust signals, and safer developer tool discovery.",
    url: `${siteUrl}/security`
  }
};

export default function SecurityPage() {
  const securitySchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: "Security & Trust",
        url: `${siteUrl}/security`,
        description:
          "The Cloud Rain security and trust page covering moderation standards, verification checks, and reporting guidance."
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
            name: "Security & Trust",
            item: `${siteUrl}/security`
          }
        ]
      }
    ]
  };

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(securitySchema) }} />

      <header className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-sky-300/80">Security &amp; Trust</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#eceef2] md:text-4xl">
          Security &amp; Trust
        </h1>
        <p className="max-w-2xl text-[15px] leading-7 text-[#c2c6d0]">
          How we protect the community and ensure every resource on The Cloud Rain is safe, transparent, and high-quality.
        </p>
      </header>

      <section className="grid gap-6 border-t border-white/10 pt-8 md:grid-cols-3">
        {[
          {
            icon: <Search className="h-4 w-4 text-sky-300" />,
            title: "Manual Review",
            desc: "Every submission is manually reviewed by a human moderator before it appears publicly."
          },
          {
            icon: <Lock className="h-4 w-4 text-sky-300" />,
            title: "Safe Links",
            desc: "We verify that download URLs point to trusted repositories or verified direct download mirrors."
          },
          {
            icon: <Eye className="h-4 w-4 text-emerald-300" />,
            title: "Zero Tracking",
            desc: "The platform does not inject tracking scripts into resources or harvest excessive user data."
          }
        ].map((item, i) => (
          <div key={i} className="space-y-2">
            <div className="inline-flex items-center gap-2 text-base font-semibold text-[#eceef2]">
              {item.icon}
              <h3>{item.title}</h3>
            </div>
            <p className="text-sm leading-relaxed text-[#c2c6d0]">{item.desc}</p>
          </div>
        ))}
      </section>

      <section className="space-y-6 border-t border-white/10 pt-8">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#eceef2]">Our Verification Standards</h2>
          <p className="text-[15px] leading-7 text-[#c2c6d0]">
            When a tool is submitted to The Cloud Rain, it goes through a 4-step verification flow:
          </p>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {[
            {
              step: "01",
              title: "Source Verification",
              body: "We check the origin of the tool. If it's open source, we verify the GitHub repository activity and license clarity."
            },
            {
              step: "02",
              title: "Security Scan",
              body: "External download links are checked to ensure they point to official repositories and remain free from malware."
            },
            {
              step: "03",
              title: "Quality Audit",
              body: "A moderator checks the documentation quality. We avoid tools that are broken, spammy, or require forced registrations."
            },
            {
              step: "04",
              title: "License Transparency",
              body: "We ensure the tool's license is clearly stated so you know exactly how you can use it in your projects."
            }
          ].map((item, i) => (
            <div key={i} className="flex gap-5 py-4 first:pt-0">
              <span className="font-mono text-sm font-semibold text-white/35 pt-0.5">{item.step}</span>
              <div className="space-y-1">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-[#eceef2]">
                  <CheckCircle className="h-4 w-4 text-emerald-400" />
                  {item.title}
                </h4>
                <p className="text-sm leading-relaxed text-[#c2c6d0]">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2 border-t border-white/10 pt-8">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#eceef2]">
          <AlertCircle className="h-4 w-4 text-rose-400" />
          Report a Concern
        </h3>
        <p className="text-[15px] leading-7 text-[#c2c6d0]">
          Spotted a broken link or a suspicious resource? Send a report to{" "}
          <a href="mailto:dineshwev.tcr@gmail.com" className="font-medium text-sky-300 underline underline-offset-2 hover:text-sky-200">
            dineshwev.tcr@gmail.com
          </a>{" "}
          with the URL of the listing.
        </p>
      </section>

      <section className="border-t border-white/10 pt-6">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/45">Related pages</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link href="/about" className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-xs font-medium text-[#eceef2] transition hover:border-white/30">
            About
          </Link>
          <Link href="/privacy" className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-xs font-medium text-[#eceef2] transition hover:border-white/30">
            Privacy Policy
          </Link>
          <Link href="/contact" className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-xs font-medium text-[#eceef2] transition hover:border-white/30">
            Contact
          </Link>
        </div>
      </section>
    </div>
  );
}
