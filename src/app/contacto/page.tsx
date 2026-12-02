import type { Metadata } from "next";
import { getSiteUrl } from "~/lib/site-url";
import { ContactoContent } from "./contacto-content";

const baseUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Póngase en contacto con nuestro equipo de expertos inmobiliarios. Le ayudamos en todo el proceso, de principio a fin.",
  alternates: {
    canonical: `${baseUrl}/contacto`,
  },
  robots: {
    index: true,
    follow: true,
  },
};

/** El cuerpo vive en `ContactoContent` para que la vista previa del CRM lo pinte con su cuenta. */
export default async function ContactoPage() {
  return <ContactoContent />;
}
