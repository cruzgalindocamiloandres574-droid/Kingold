import type { Metadata, Viewport } from "next";
import "./globals.css";
import { isPublicProductionContext } from "@/lib/robots-policy";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://noir-vault-psi.vercel.app").replace(/\/+$/, "");
const isPublicProduction = isPublicProductionContext(process.env.VERCEL_ENV, process.env.CONTEXT);

export const metadata: Metadata = {
  title: "NOIR VAULT — The Cinema Club",
  description: "Una selección de cine independiente, animación de autor y obras abiertas para descubrir.",
  applicationName: "NOIR VAULT",
  metadataBase: new URL(siteUrl),
  robots: isPublicProduction ? { index: true, follow: true } : { index: false, follow: false },
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    title: "NOIR VAULT — The Cinema Club",
    description: "Una nueva forma de descubrir historias extraordinarias.",
    siteName: "NOIR VAULT",
    type: "website",
    locale: "es_CO",
  },
  icons: { icon: "/noir-mark.svg", shortcut: "/noir-mark.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080909",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
