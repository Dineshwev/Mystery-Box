import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";

type ToolLink = {
  name: string;
  slug: string;
  type: "tool" | "alternative";
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanLine(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/^[-*•]\s*/, "")
    .trim();
}

function extractVerdict(markdown: string, toolName: string): string | null {
  if (!markdown || !toolName) return null;
  const escaped = escapeRegExp(toolName.trim());

  // Prefer searching inside "## Quick Verdict" if present
  const qvMatch = markdown.match(/##\s+Quick Verdict[^\n]*\n([\s\S]*?)(?=\n##\s+|$)/i);
  const scope = qvMatch?.[1] || markdown;

  // 1. Bullet-list block format: "**Choose Tool if...**\n- item 1\n- item 2"
  const blockRegex = new RegExp(
    `(?:^|\\n)\\s*(?:\\*\\*|#{3,4}\\s+)?(?:choose|pick|go with|use)\\s+${escaped}[^\\n]*\\n((?:\\s*[-*•]\\s+[^\\n]+\\n?){1,3})`,
    "i"
  );
  const blockMatch = scope.match(blockRegex);
  if (blockMatch?.[1]) {
    const bullets = blockMatch[1]
      .split(/\r?\n/)
      .map((l) => cleanLine(l))
      .filter((l) => l.length >= 12);
    if (bullets.length > 0) {
      return bullets.slice(0, 2).join(" ");
    }
  }

  // 2. Inline colon format: "Choose Tool if: ..."
  const colonRegex = new RegExp(
    `(?:choose|pick|go with|use)\\s+${escaped}[^:\\n]*:\\s*([^\\n]+)`,
    "i"
  );
  const colonMatch = scope.match(colonRegex);
  if (colonMatch?.[1]) {
    const cleaned = cleanLine(colonMatch[1]);
    if (cleaned.length >= 20) return cleaned;
  }

  // 3. Inline "Choose Tool if you ..." sentence format
  const sentenceRegex = new RegExp(
    `(?:^|\\n)\\s*[-*•]?\\s*(?:\\*\\*)?(?:choose|pick)\\s+${escaped}\\s+if\\s+([^\\n]+)`,
    "i"
  );
  const sentenceMatch = scope.match(sentenceRegex);
  if (sentenceMatch?.[1]) {
    const cleaned = cleanLine(sentenceMatch[1]);
    if (cleaned.length >= 20) return cleaned;
  }

  return null;
}

export default function QuickVerdictCard({
  toolA,
  toolB,
  markdown,
  toolLinks = [],
}: {
  toolA: string;
  toolB: string;
  markdown: string;
  toolLinks?: ToolLink[];
}) {
  const verdictA = extractVerdict(markdown, toolA);
  const verdictB = extractVerdict(markdown, toolB);

  if (!verdictA && !verdictB) return null;

  const linkA = toolLinks.find(
    (l) =>
      l.name.toLowerCase() === toolA.toLowerCase() ||
      l.slug.toLowerCase() === toolA.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  );
  const linkB = toolLinks.find(
    (l) =>
      l.name.toLowerCase() === toolB.toLowerCase() ||
      l.slug.toLowerCase() === toolB.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  );

  return (
    <section
      aria-label={`Quick verdict: ${toolA} vs ${toolB}`}
      className="border-t border-white/10 pt-6"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
        Quick Verdict
      </p>
      <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-2">
        {verdictA && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sky-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <h2 className="font-display text-base font-bold text-white">
                Choose {toolA} if…
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-white/75">{verdictA}</p>
            {linkA && (
              <Link
                href={linkA.type === "tool" ? `/tools/${linkA.slug}` : `/alternatives/${linkA.slug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 transition"
              >
                <span>
                  {linkA.type === "tool" ? `View ${linkA.name} specs` : `All ${linkA.name} alternatives`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}

        {verdictB && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <h2 className="font-display text-base font-bold text-white">
                Choose {toolB} if…
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-white/75">{verdictB}</p>
            {linkB && (
              <Link
                href={linkB.type === "tool" ? `/tools/${linkB.slug}` : `/alternatives/${linkB.slug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200 transition"
              >
                <span>
                  {linkB.type === "tool" ? `View ${linkB.name} specs` : `All ${linkB.name} alternatives`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
