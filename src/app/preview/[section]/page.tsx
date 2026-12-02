import { verifyPreviewToken } from "~/lib/preview-token";
import { getFeaturesProps, getLinksProps } from "~/server/queries/website-config";
import { getAboutProps } from "~/server/queries/about";
import { getBlogPosts, getBlogProps } from "~/server/queries/blog";
import { FaqsContent } from "~/app/faqs/faqs-content";
import { ServiciosContent } from "~/app/servicios/servicios-content";
import {
  NosotrosContent,
  nosotrosPublicada,
} from "~/app/nosotros/nosotros-content";
import { ContactoContent } from "~/app/contacto/contacto-content";
import Footer from "~/components/footer";
import { PreviewBlogClient } from "./preview-blog-client";
import { PreviewHome } from "./preview-home";
import { isInPageSection } from "./preview-sections";
import { PreviewLinksClient } from "./preview-links-client";
import { PreviewEnlaces } from "./preview-enlaces-client";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface Props {
  params: Promise<{ section: string }>;
  searchParams: Promise<{
    accountId?: string;
    token?: string;
    exp?: string;
    /** Section to scroll to on first paint, for /preview/home. */
    at?: string;
  }>;
}

export default async function PreviewSectionPage(props: Props) {
  // Con la firma buena, cada enlace se queda en la vista previa de su agencia.
  const pagina = await paginaDeLaPrevia(props);
  return (
    <>
      <PreviewEnlaces />
      {pagina}
    </>
  );
}

async function paginaDeLaPrevia({ params, searchParams }: Props) {
  const { section } = await params;
  const sp = await searchParams;
  const accountIdRaw = sp.accountId;
  const token = sp.token;
  const expRaw = sp.exp;

  if (!accountIdRaw || !token || !expRaw) {
    return (
      <PreviewError message="Faltan parámetros (accountId, token, exp)." />
    );
  }

  const exp = Number(expRaw);
  const ok = verifyPreviewToken({ token, accountId: accountIdRaw, exp });
  if (!ok) {
    return <PreviewError message="Token inválido o expirado." />;
  }

  let accountId: bigint;
  try {
    accountId = BigInt(accountIdRaw);
  } catch {
    return <PreviewError message="accountId inválido." />;
  }

  // "home" is the URL the editor actually uses for every homepage section —
  // one iframe, scrolled between sections. The individual section paths stay
  // valid as aliases so "abrir en nueva pestaña" deep-links still work.
  if (section === "home" || isInPageSection(section)) {
    const initial = section === "home" ? (sp.at ?? "hero") : section;
    return <PreviewHome accountId={accountId} section={initial} />;
  }

  switch (section) {
    // Pages of their own on the site. Rendered by calling the real page
    // component with the previewed account, so the preview can't drift from
    // what ships — the alternative was a second copy of each page here.
    case "faqs":
      return <FaqsContent accountId={accountId} live />;
    case "servicios": {
      // The live page 404s when the account has no extended services. Inside a
      // 300px iframe a 404 reads as "the preview is broken", so say what is
      // actually going on instead.
      const about = await getAboutProps(accountId);
      if (!about?.extendedServices?.length) {
        return (
          <PreviewError message="Esta cuenta todavía no tiene servicios configurados, así que la página /servicios no se publica." />
        );
      }
      return <ServiciosContent accountId={accountId} live />;
    }
    case "nosotros": {
      // Igual que /servicios: sin historia escrita la página no se publica, y
      // un 404 en el marco parece la vista previa rota.
      const [about, features] = await Promise.all([
        getAboutProps(accountId),
        getFeaturesProps(accountId),
      ]);
      if (!nosotrosPublicada(about, features)) {
        return (
          <PreviewError message="Esta cuenta todavía no tiene la página Nosotros escrita, así que no se publica." />
        );
      }
      return <NosotrosContent accountId={accountId} />;
    }
    case "contacto":
      return <ContactoContent accountId={accountId} />;
    case "links": {
      const categories = await getLinksProps(accountId);
      return <PreviewLinksClient initialCategories={categories} />;
    }
    case "blog": {
      const [blogProps, posts] = await Promise.all([
        getBlogProps(accountId),
        getBlogPosts(accountId),
      ]);
      return (
        <PreviewBlogClient
          initialProps={blogProps}
          initialPosts={posts}
          footerSlot={<Footer accountId={accountId} />}
        />
      );
    }
    default:
      // Una página que la vista previa no pinta no es un
      // 404: el de la raíz pintaba el pie de la cuenta por defecto (30-nov-2026).
      return (
        <PreviewError message="Esta página no se puede ver en la vista previa del editor. Mírala en tu web publicada." />
      );
  }
}

function PreviewError({ message }: { message: string }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center bg-gray-50 p-6 text-center text-sm text-gray-500">
      {message}
    </div>
  );
}
