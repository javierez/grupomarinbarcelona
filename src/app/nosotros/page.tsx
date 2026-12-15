import type { Metadata } from "next";
import { getSiteUrl } from "~/lib/site-url";
import { NosotrosContent } from "./nosotros-content";

const baseUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Conoce nuestra historia, valores y al equipo que hace posible tu experiencia inmobiliaria.",
  alternates: { canonical: `${baseUrl}/nosotros` },
  robots: { index: true, follow: true },
};

/** El cuerpo vive en `NosotrosContent` para que la vista previa del CRM lo pinte con su cuenta. */
export default async function NosotrosPage() {
  return <NosotrosContent />;
}
