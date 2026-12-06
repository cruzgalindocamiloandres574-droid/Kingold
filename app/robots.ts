import type { MetadataRoute } from "next";
import { isPublicProductionContext } from "@/lib/robots-policy";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://noir-vault-psi.vercel.app").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  // Never expose a preview or branch deploy to search crawlers.
  // Unknown hosting contexts fail closed; only explicit Production is indexable.
  if (!isPublicProductionContext(process.env.VERCEL_ENV, process.env.CONTEXT)) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/cuenta",
        "/mi-lista",
        "/api/",
        "/auth/",
        "/login",
        "/registro",
        "/recuperar",
        "/restablecer",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
