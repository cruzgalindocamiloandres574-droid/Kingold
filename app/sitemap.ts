import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { FORMATS } from "@/components/format-catalog-page";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://noir-vault-psi.vercel.app").replace(/\/+$/, "");

const STATIC_ENTRIES: MetadataRoute.Sitemap = [
  {
    url: `${siteUrl}/`,
    changeFrequency: "daily",
    priority: 1,
  },
  {
    url: `${siteUrl}/planes`,
    changeFrequency: "weekly",
    priority: 0.5,
  },
  ...FORMATS.map((format) => ({
    url: `${siteUrl}/${format.slug}`,
    changeFrequency: "daily" as const,
    priority: 0.8,
  })),
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = STATIC_ENTRIES.map((entry) => ({ ...entry, lastModified: new Date() }));
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("movies")
      .select("id,created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(50000);
    const titleEntries = (data || [])
      .filter((movie) => typeof movie.id === "string" && Boolean(movie.created_at))
      .map((movie) => ({
        url: `${siteUrl}/titulo/${movie.id}`,
        lastModified: new Date(String(movie.created_at)),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }));
    return [...staticEntries, ...titleEntries];
  } catch {
    return staticEntries;
  }
}
