import type { Metadata } from "next";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = { title: "Contacto | NOIR VAULT", robots: { index: false, follow: false } };

export default function ContactPage() { return <LegalPage kind="contacto" />; }
