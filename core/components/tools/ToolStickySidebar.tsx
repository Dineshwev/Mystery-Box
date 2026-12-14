"use client";

import Link from "next/link";
import {
  Star,
  GitFork,
  Code2,
  Scale,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { SIDEBAR_SPONSOR_CARD } from "@/lib/sponsors";

export interface SidebarFeaturedTool {
  name: string;
  slug: string;
  logoSrc: string | null;
}

interface ToolStickySidebarProps {
  toolName: string;
  slug: string;
  url: string;
  githubUrl?: string | null;
  category: string;
  categorySlug?: string | null;
  stars?: number | null;
  forks?: number | null;
  language?: string | null;
  licenseFormatted?: string | null;
  lastCommitLabel?: string | null;
  checkedAtLabel?: string | null;
  isSelfHostable: boolean;
  replacedSaas?: { saas: string; slug: string } | null;
  hasProsCons: boolean;
  hasComparisons: boolean;
  featuredTools?: SidebarFeaturedTool[];
}

function estimateBaselineVps(slug: string, language?: string | null) {
  const s = slug.toLowerCase();
  const lang = (language || "").toLowerCase();
  if (
    /ollama|vllm|localai|open-?webui|llama|lm-?studio|kobold|comfyui|stable-?diffusion|whisper|ragflow|anythingllm|text-generation|invokeai|gpt4all/.test(
      s
    )
  ) {
    return { spec: "4 vCPU · 16 GB RAM (+ GPU)", cost: "$14.90+/mo", tier: "AI / LLM" };
  }
  if (
    /posthog|signoz|openobserve|gitlab|keycloak|supabase|appwrite|sentry|immich|nextcloud/.test(
      s
    )
  ) {
    return { spec: "4 vCPU · 8 GB RAM", cost: "$14.90/mo", tier: "Heavy Stack" };
  }
  if (
    lang === "go" ||
    lang === "rust" ||
    lang === "c" ||
    /pocketbase|uptime-kuma|vaultwarden|docuseal|beszel|gitea|memos|listmonk|umami/.test(
      s
    )
  ) {
    return { spec: "1 vCPU · 1–2 GB RAM", cost: "$4.35/mo", tier: "Lightweight" };
  }
  return { spec: "2 vCPU · 4 GB RAM", cost: "$7.05/mo", tier: "Standard Stack" };
}

export default function ToolStickySidebar({
  toolName,
  slug,
  category,
  categorySlug,
  stars,
  forks,
  language,
  licenseFormatted,
  lastCommitLabel,
  checkedAtLabel,
  isSelfHostable,
  replacedSaas,
  featuredTools = [],
}: ToolStickySidebarProps) {
  const vps = estimateBaselineVps(slug, language);

  return (
    <aside
      aria-label={`${toolName} quick facts and navigation`}
      className="hidden lg:block"
    >
      <div className="sticky top-20 space-y-3">
        {/* 1. Compact Verified Telemetry Card (keeps Ad card fully visible above the fold) */}
        <div className="rounded-2xl border border-white/10 bg-[#14171c] p-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
              Verified Telemetry
            </span>
            {checkedAtLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                <span>{checkedAtLabel}</span>
              </span>
            )}
          </div>

          <dl className="mt-1 divide-y divide-white/[0.06] text-xs">
            <div className="flex items-center justify-between gap-2 py-1.5">
              <dt className="text-white/50">Category</dt>
              <dd className="font-medium text-white">
                <Link
                  href={categorySlug ? `/categories/${categorySlug}` : "/free-tools"}
                  className="text-white/90 hover:text-white underline underline-offset-2 decoration-white/25 transition"
                >
                  {category}
                </Link>
              </dd>
            </div>

            {replacedSaas && (
              <div className="flex items-center justify-between gap-2 py-1.5">
                <dt className="text-white/50">Replaces</dt>
                <dd>
                  <Link
                    href={`/alternatives/${replacedSaas.slug}`}
                    className="font-medium text-emerald-300 hover:text-emerald-200 transition"
                  >
                    {replacedSaas.saas} →
                  </Link>
                </dd>
              </div>
            )}

            {stars != null && (
              <div className="flex items-center justify-between gap-2 py-1.5">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Star className="h-3.5 w-3.5 text-amber-300" />
                  <span>Stars</span>
                </dt>
                <dd className="font-mono font-semibold text-white">
                  {stars.toLocaleString("en-US")}
                </dd>
              </div>
            )}

            {forks != null && (
              <div className="flex items-center justify-between gap-2 py-1.5">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <GitFork className="h-3.5 w-3.5 text-white/40" />
                  <span>Forks</span>
                </dt>
                <dd className="font-mono text-white/85">{forks.toLocaleString("en-US")}</dd>
              </div>
            )}

            {language && (
              <div className="flex items-center justify-between gap-2 py-1.5">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Code2 className="h-3.5 w-3.5 text-white/45" />
                  <span>Language</span>
                </dt>
                <dd>
                  <Link
                    href={`/free-tools?language=${encodeURIComponent(language)}`}
                    className="font-mono font-medium text-white/90 hover:text-white transition"
                  >
                    {language}
                  </Link>
                </dd>
              </div>
            )}

            {licenseFormatted && (
              <div className="flex items-center justify-between gap-2 py-1.5">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Scale className="h-3.5 w-3.5 text-white/40" />
                  <span>License</span>
                </dt>
                <dd className="max-w-[155px] truncate text-right" title={licenseFormatted}>
                  <Link
                    href={`/free-tools?license=${encodeURIComponent(licenseFormatted)}`}
                    className="font-mono text-white/90 hover:text-white transition"
                  >
                    {licenseFormatted}
                  </Link>
                </dd>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 py-1.5">
              <dt className="text-white/50">Self-Hosted</dt>
              <dd className="font-medium text-emerald-300">
                {isSelfHostable ? "Yes (Docker)" : "Local / CLI"}
              </dd>
            </div>

            {lastCommitLabel && (
              <div className="flex items-center justify-between gap-2 py-1.5">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Clock className="h-3.5 w-3.5 text-white/40" />
                  <span>Last Commit</span>
                </dt>
                <dd className="text-white/85">{lastCommitLabel}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* 2. Native Sidebar Sponsor / Partner Card (only shown when a real sponsor is active) */}
        {SIDEBAR_SPONSOR_CARD.active && (
          <div className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-white">
                {SIDEBAR_SPONSOR_CARD.name}
              </span>
              <span className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-white/55">
                {SIDEBAR_SPONSOR_CARD.badge || "Ad"}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-white/60">
              {SIDEBAR_SPONSOR_CARD.tagline}
            </p>
            {SIDEBAR_SPONSOR_CARD.external ? (
              <a
                href={SIDEBAR_SPONSOR_CARD.href}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex w-full items-center justify-center rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200"
              >
                {SIDEBAR_SPONSOR_CARD.ctaLabel} ↗
              </a>
            ) : (
              <Link
                href={SIDEBAR_SPONSOR_CARD.href}
                className="flex w-full items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10"
              >
                {SIDEBAR_SPONSOR_CARD.ctaLabel} →
              </Link>
            )}
          </div>
        )}

        {/* 3. Self-Host in 3 Steps Card */}
        {isSelfHostable && (
          <div className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
                Deployment Playbook
              </p>
              <h3 className="mt-0.5 font-display text-sm font-semibold text-white">
                Self-host {toolName} in 3 steps
              </h3>
            </div>
            <ol className="space-y-2 text-xs text-white/70">
              <li className="flex gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[10px] font-semibold text-white">
                  1
                </span>
                <span>
                  Start a <strong className="text-white">{vps.spec}</strong> VPS ({vps.cost})
                </span>
              </li>
              <li className="flex gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[10px] font-semibold text-white">
                  2
                </span>
                <span>
                  Copy the{" "}
                  <a href="#docker-quickstart" className="text-white underline underline-offset-2 hover:text-sky-300">
                    docker-compose.yml
                  </a>{" "}
                  template
                </span>
              </li>
              <li className="flex gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[10px] font-semibold text-white">
                  3
                </span>
                <span>
                  Run <code className="rounded bg-white/10 px-1 py-0.5 text-[11px] text-white">docker compose up -d</code>
                </span>
              </li>
            </ol>
            <a
              href="#vps-sizing"
              className="flex w-full items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10"
            >
              Compare VPS Sizing &amp; Costs →
            </a>
          </div>
        )}

        {/* 4. Featured Projects Compact Icon Grid */}
        {featuredTools.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/85">
                Featured projects:
              </span>
              <Link
                href="/free-tools"
                className="text-[11px] text-white/45 transition hover:text-white"
              >
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {featuredTools.slice(0, 18).map((ft) => (
                <Link
                  key={ft.slug}
                  href={`/tools/${ft.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={ft.name}
                  aria-label={ft.name}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0d0f12] p-1.5 transition hover:scale-105 hover:border-white/30"
                >
                  {ft.logoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={ft.logoSrc}
                      alt={ft.name}
                      width={20}
                      height={20}
                      loading="lazy"
                      className="h-5 w-5 rounded object-contain"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-white/75">
                      {ft.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
