import type { MetadataRoute } from "next";
import { isPublicProductionContext } from "@/lib/robots-policy";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://noir-vault-psi.vercel.app").replace(/\/+$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isPublicProductionContext(process.env.VERCEL_ENV, process.env.CONTEXT)) {
    return [];
  }

  const now = new Date();
  return [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/planes`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.5,
    },
  ];
}
