import type { Metadata } from "next";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = { title: "Aviso legal | NOIR VAULT", robots: { index: false, follow: false } };

export default function LegalNoticePage() { return <LegalPage kind="aviso-legal" />; }
