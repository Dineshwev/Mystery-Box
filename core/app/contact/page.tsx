import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import ContactPageClient from "@/components/contact/ContactPageClient";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Reach Dinesh with identified or anonymous messages. Private replies for identified messages and public community answers for anonymous queries.",
  alternates: {
    canonical: "/contact"
  }
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      name: "Contact The Cloud Rain",
      url: `${siteUrl}/contact`
    },
    {
      "@type": "Person",
      name: "Dinesh",
      url: siteUrl,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        url: `${siteUrl}/contact`
      },
      sameAs: ["https://github.com/dineshwev", "https://x.com/Dineshwev"]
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
          name: "Contact",
          item: `${siteUrl}/contact`
        }
      ]
    }
  ]
};

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <ContactPageClient />

      <section className="mx-auto mt-10 max-w-5xl border-t border-white/10 pt-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/45">Public contact routes</p>
        <h2 className="mt-2 font-display text-xl font-bold text-[#eceef2]">Reach The Cloud Rain outside the form</h2>
        <p className="mt-3 max-w-3xl text-[15px] leading-7 text-[#c2c6d0]">
          If you prefer public profile-based contact, you can also reach the project through GitHub and X. These links help users, collaborators, and search engines connect the platform to its active public identity.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href="https://github.com/dineshwev"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-sm text-[#eceef2] transition hover:border-white/30"
          >
            GitHub: @dineshwev
          </a>
          <a
            href="https://x.com/Dineshwev"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-sm text-[#eceef2] transition hover:border-white/30"
          >
            X: @Dineshwev
          </a>
          <a
            href="mailto:dineshwev.tcr@gmail.com"
            className="rounded-lg border border-sky-400/25 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-300 transition hover:bg-sky-400/15"
          >
            Email: dineshwev.tcr@gmail.com
          </a>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-5xl border-t border-white/10 pt-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/45">Explore</p>
        <h2 className="mt-2 font-display text-xl font-bold text-[#eceef2]">Popular developer search pages</h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link href="/vs" className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300">
            Developer Tool Comparisons
          </Link>
          <Link href="/alternatives" className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-xs font-medium text-[#eceef2] transition hover:border-white/30">
            Open Source Alternatives
          </Link>
          <Link href="/hidden-tools" className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-xs font-medium text-[#eceef2] transition hover:border-white/30">
            Developer Utilities
          </Link>
          <Link href="/free-tools" className="rounded-lg border border-white/15 bg-[#18191c] px-4 py-2 text-xs font-medium text-[#eceef2] transition hover:border-white/30">
            Browse All Tools
          </Link>
        </div>
      </section>
    </>
  );
}


