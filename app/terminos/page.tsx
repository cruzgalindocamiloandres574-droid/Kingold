import type { Metadata } from "next";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = { title: "Términos | NOIR VAULT", robots: { index: false, follow: false } };

export default function TermsPage() { return <LegalPage kind="terminos" />; }
