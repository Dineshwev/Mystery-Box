/**
 * Utility to strip volatile, fast-changing GitHub stats from markdown descriptions.
 * Metrics like Stars, Forks, Open Issues, Contributors, Last Commit date, and Releases
 * fluctuate daily and are instead displayed dynamically via live API badges and stats strips.
 */

const VOLATILE_STAT_LINE_REGEX =
  /^\s*[-*•]?\s*(?:(?:⭐|🍴|🐛|👥|🕐|🏷️|👁️|💻|📄)\s*)?(?:Stars|Forks|Open\s*Issues|Issues|Contributors|Last\s*Commit|Latest\s*Release|Watchers)\s*:\s*.+$/iu;

const REDUNDANT_GITHUB_SECTION_LINE_REGEX =
  /^\s*[-*•]?\s*(?:(?:💻|📄)\s*)?(?:Language|License)\s*:\s*.+$/iu;

const GITHUB_STATS_HEADING_REGEX =
  /^#{1,6}\s+(?:GitHub\s+Stats|GitHub\s+Statistics|Repository\s+Stats)\s*$/i;

const DUPLICATE_STRUCTURED_HEADING_REGEX =
  /^#{1,6}\s+(?:Pros|Cons|Strengths(?:\s*&\s*Pros)?|Honest\s+Trade-?Offs|Trade-?offs(?:\s*&\s*Limitations)?|Limitations(?:\s*&\s*Trade-?Offs)?(?:\s*\(Cons\))?|Best\s+For|Not\s+Ideal\s+For|Not\s+For|Skip\s+If|Deployment|Self-?Hosting(?:\s*&\s*Stack)?|Key\s+Features|Key\s+Capabilities|Integrations|Pricing)\s*$/i;

const ANY_MARKDOWN_HEADING_REGEX = /^#{1,6}\s+.+$/;

export type CleanToolMarkdownOptions = {
  stripStructuredDuplicates?: boolean;
  toolName?: string;
};

/**
 * Cleans tool markdown content by:
 * 1. Removing volatile lines: Stars, Forks, Open Issues, Contributors, Last Commit, Latest Release, Watchers.
 * 2. Removing empty "## GitHub Stats" headings when no content remains in that section.
 * 3. Optionally removing duplicate sections ("## Pros", "## Cons", "## Best For", "## Not Ideal For", "## Deployment")
 *    that are already rendered as dedicated visual cards on the tool page.
 * 4. Cleaning up excessive blank lines.
 */
export function cleanToolMarkdownContent(
  markdown: string | null | undefined,
  options?: { stripStructuredDuplicates?: boolean; toolName?: string }
): string {
  if (!markdown || typeof markdown !== "string") return "";

  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const output: string[] = [];

  let inGitHubStatsSection = false;
  let gitHubStatsHeaderIndex = -1;
  let statsSectionHasContent = false;
  let inSkippedDuplicateSection = false;

  const escapedName = options?.toolName
    ? options.toolName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    : null;
  const redundantTitleHeadingRegex = escapedName
    ? new RegExp(`^#{1,3}\\s+${escapedName}\\s*$`, "i")
    : null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isHeading = ANY_MARKDOWN_HEADING_REGEX.test(line);

    if (isHeading) {
      inSkippedDuplicateSection = false;

      if (inGitHubStatsSection) {
        if (!statsSectionHasContent && gitHubStatsHeaderIndex >= 0) {
          output.splice(gitHubStatsHeaderIndex, 1);
        }
        inGitHubStatsSection = false;
        gitHubStatsHeaderIndex = -1;
        statsSectionHasContent = false;
      }

      if (redundantTitleHeadingRegex && redundantTitleHeadingRegex.test(line.trim())) {
        continue;
      }

      if (options?.stripStructuredDuplicates && DUPLICATE_STRUCTURED_HEADING_REGEX.test(line.trim())) {
        inSkippedDuplicateSection = true;
        continue;
      }

      if (GITHUB_STATS_HEADING_REGEX.test(line)) {
        inGitHubStatsSection = true;
        gitHubStatsHeaderIndex = output.length;
        output.push(line);
        continue;
      }
    }

    if (inSkippedDuplicateSection) {
      continue;
    }

    // Check if this line is a volatile stat or an empty "Not available" stub row
    if (
      VOLATILE_STAT_LINE_REGEX.test(line) ||
      /^\|\s*[^|]+\|\s*Not available(?:\s+for\s+SaaS|\s+in\s+verified\s+data)?\s*\|$/i.test(line.trim()) ||
      /^[-*]\s*GitHub Repository:\s*Not available/i.test(line.trim())
    ) {
      continue;
    }

    if (inGitHubStatsSection) {
      if (REDUNDANT_GITHUB_SECTION_LINE_REGEX.test(line)) {
        continue;
      }
      const trimmed = line.trim();
      if (trimmed.length > 0) {
        statsSectionHasContent = true;
        output.push(line);
      } else if (statsSectionHasContent) {
        // Keep spacing only after valid content within the section
        output.push(line);
      }
      continue;
    }

    output.push(line);
  }

  // Handle case where GitHub Stats was the last section
  if (inGitHubStatsSection && !statsSectionHasContent && gitHubStatsHeaderIndex >= 0) {
    output.splice(gitHubStatsHeaderIndex, 1);
  }

  // Normalize line breaks: max 2 consecutive newlines, trim trailing whitespace
  return output
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
