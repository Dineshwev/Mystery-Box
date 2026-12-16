import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { dedupeToolRowsBySlug } from "@/lib/tool-records";

export type CachedApprovedToolRow = {
  id: string;
  slug: string | null;
  name: string | null;
  description: string | null;
  logo_url: string | null;
  url: string | null;
  category: string | null;
  github_stars: number | null;
  language: string | null;
  license: string | null;
  pricing_info: string | null;
  deployment_info: any;
  status: string | null;
  created_at: string | null;
};

export type CachedAlternativeIndexEntry = {
  saas_slug: string;
  saas_name: string;
  toolSlugs: string[];
  toolNames: string[];
};

const fetchApprovedToolsCatalogCached = unstable_cache(
  async (): Promise<CachedApprovedToolRow[]> => {
    try {
      const supabase = getAdmin();
      const { data, error } = await supabase
        .from("open_source_tools")
        .select(
          "id, slug, name, description, logo_url, url, category, github_stars, language, license, pricing_info, deployment_info, status, created_at"
        )
        .or("status.eq.approved,status.eq.APPROVED")
        .order("github_stars", { ascending: false, nullsFirst: false });

      if (error || !Array.isArray(data)) {
        if (error) {
          console.error("Supabase error in getApprovedToolsCatalog:", JSON.stringify(error));
        }
        return [];
      }

      return dedupeToolRowsBySlug(data).map((row: any) => ({
        id: String(row?.id || ""),
        slug: row?.slug ? String(row.slug) : null,
        name: row?.name ? String(row.name) : null,
        description: row?.description ?? null,
        logo_url: row?.logo_url ?? null,
        url: row?.url ?? null,
        category: row?.category ? String(row.category) : null,
        github_stars: typeof row?.github_stars === "number" ? row.github_stars : null,
        language: row?.language ? String(row.language) : null,
        license: row?.license ? String(row.license) : null,
        pricing_info: row?.pricing_info ? String(row.pricing_info) : null,
        deployment_info: row?.deployment_info ?? null,
        status: row?.status ? String(row.status) : null,
        created_at: row?.created_at ? String(row.created_at) : null,
      }));
    } catch (err) {
      console.error("Failed to fetch approved tools catalog:", err);
      return [];
    }
  },
  ["approved-tools-catalog-v1"],
  { revalidate: 86400 }
);

export const getApprovedToolsCatalog = cache(async (): Promise<CachedApprovedToolRow[]> => {
  return fetchApprovedToolsCatalogCached();
});

const fetchAlternativesIndexCached = unstable_cache(
  async (): Promise<CachedAlternativeIndexEntry[]> => {
    try {
      const supabase = getAdmin();
      const { data, error } = await supabase
        .from("alternatives")
        .select("saas_slug, saas_name, content")
        .or("status.eq.approved,status.eq.published");

      if (error || !Array.isArray(data)) return [];

      return data
        .map((alt: any) => {
          const list = Array.isArray(alt?.content?.alternatives)
            ? alt.content.alternatives
            : [];
          const toolSlugs = list
            .map((item: any) => String(item?.slug || "").trim().toLowerCase())
            .filter(Boolean);
          const toolNames = list
            .map((item: any) => String(item?.name || "").trim().toLowerCase())
            .filter(Boolean);

          return {
            saas_slug: String(alt?.saas_slug || "").trim(),
            saas_name: String(alt?.saas_name || "").trim(),
            toolSlugs,
            toolNames,
          };
        })
        .filter((entry) => entry.saas_slug && entry.saas_name);
    } catch {
      return [];
    }
  },
  ["alternatives-lookup-index-v1"],
  { revalidate: 86400 }
);

export const getAlternativesLookupIndex = cache(
  async (): Promise<CachedAlternativeIndexEntry[]> => {
    return fetchAlternativesIndexCached();
  }
);

const fetchToolSlugByIdCached = unstable_cache(
  async (id: string): Promise<string | null> => {
    try {
      const supabase = getAdmin();
      const { data } = await supabase
        .from("open_source_tools")
        .select("slug")
        .eq("id", id)
        .maybeSingle();
      return data?.slug ? String(data.slug).trim() : null;
    } catch {
      return null;
    }
  },
  ["tool-slug-by-id-v1"],
  { revalidate: 86400 }
);

export const getToolSlugById = cache(async (id: string): Promise<string | null> => {
  return fetchToolSlugByIdCached(id);
});
