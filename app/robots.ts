import type { MetadataRoute } from "next";
import { isPublicProductionContext } from "@/lib/robots-policy";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://noir-vault-psi.vercel.app").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  const isPublicProduction = isPublicProductionContext(process.env.VERCEL_ENV, process.env.CONTEXT);
  const restrictedPaths = [
    "/admin",
    "/cuenta",
    "/mi-lista",
    "/api/",
    "/auth/",
    "/login",
    "/registro",
    "/recuperar",
    "/restablecer",
  ];

  // Preview pages remain crawlable so search engines can read their noindex
  // metadata, but they are never added to a sitemap or declared indexable.
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: restrictedPaths,
    },
    ...(isPublicProduction
      ? { sitemap: `${siteUrl}/sitemap.xml`, host: siteUrl }
      : {}),
  };
}
