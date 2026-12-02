import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "~/env";
import { getAboutProps } from "~/server/queries/about";
import { resolveTeamPhotos } from "~/server/queries/team-photos";
import { getFeaturesProps } from "~/server/queries/website-config";
import Footer from "~/components/footer";
import { OriginsSection } from "~/components/about/OriginsSection";
import { ValuesGrid } from "~/components/about/ValuesGrid";
import { TeamGrid } from "~/components/about/TeamGrid";
import { KpiSection } from "~/components/about/KpiSection";
import { PageHeroBanner } from "~/components/page-hero-banner";
import { Account129NosotrosLayout } from "~/components/about/Account129NosotrosLayout";
import { NosotrosSplitLayout } from "~/components/about/NosotrosSplitLayout";

/**
 * `accountId` solo lo pasa la vista previa del editor del CRM, que pinta esta
 * página para una agencia que no es la de este despliegue. Sin él (toda visita
 * real) cada consulta va a NEXT_PUBLIC_ACCOUNT_ID como siempre. Hasta el
 * 30-nov-2026 la vista previa no tenía Nosotros (Gemma, Vidal, #2956).
 */
export async function NosotrosContent({ accountId }: { accountId?: bigint } = {}) {
  if ((accountId ? String(accountId) : env.NEXT_PUBLIC_ACCOUNT_ID) === "129") {
    return (
      <>
        <Account129NosotrosLayout />
        <Footer accountId={accountId} />
      </>
    );
  }

  const [aboutProps, features] = await Promise.all([
    getAboutProps(accountId),
    getFeaturesProps(accountId),
  ]);

  // Availability: explicit features_props flag wins; otherwise fall back to the
  // presence of enriched data. Content must exist to render either way.
  if (!nosotrosPublicada(aboutProps, features) || !aboutProps?.originsContent) {
    notFound();
  }

  // Resolve team avatars live from each linked vesta user's profile image.
  // `nosotrosTeam: false` hides the grid without touching about_props.team.
  const team =
    features.nosotrosTeam === false ? [] : await resolveTeamPhotos(aboutProps.team);

  const kpis = [];
  if (aboutProps.kpi1Name && aboutProps.kpi1Data)
    kpis.push({ name: aboutProps.kpi1Name, data: aboutProps.kpi1Data });
  if (aboutProps.kpi2Name && aboutProps.kpi2Data)
    kpis.push({ name: aboutProps.kpi2Name, data: aboutProps.kpi2Data });
  if (aboutProps.kpi3Name && aboutProps.kpi3Data)
    kpis.push({ name: aboutProps.kpi3Name, data: aboutProps.kpi3Data });
  if (aboutProps.kpi4Name && aboutProps.kpi4Data)
    kpis.push({ name: aboutProps.kpi4Name, data: aboutProps.kpi4Data });

  const pageTitle = aboutProps.nosotrosPageTitle ?? aboutProps.title ?? "Sobre Nosotros";
  const pageSubtitle =
    aboutProps.nosotrosPageSubtitle ??
    aboutProps.subtitle ??
    "Tu socio de confianza en el viaje inmobiliario";

  const hasHero = !!(aboutProps.nosotrosHeroVideo || aboutProps.nosotrosHeroImage);
  const minimal = features.headerStyle === "minimal";

  return (
    <main className="min-h-screen bg-background" data-vesta="nosotros">
      {hasHero ? (
        <PageHeroBanner
          eyebrow="Nosotros"
          title={pageTitle}
          subtitle={pageSubtitle}
          backgroundType={aboutProps.nosotrosHeroVideo ? "video" : "image"}
          backgroundVideo={aboutProps.nosotrosHeroVideo}
          backgroundImage={aboutProps.nosotrosHeroImage}
          size={features.pageHeroSize ?? "standard"}
          vesta={{
            titulo: "nosotros.pagina-titulo",
            subtitulo: "nosotros.pagina-subtitulo",
            fondo: aboutProps.nosotrosHeroVideo ? "nosotros.pagina-video" : "nosotros.pagina-imagen",
          }}
        />
      ) : (
        <div className="container mx-auto px-4 pt-28 sm:pt-32">
          <header className="mx-auto max-w-3xl py-12 text-center sm:py-16">
            {!minimal && (
              <span className="mb-5 block text-xs font-medium uppercase tracking-eyebrow text-muted-foreground">
                Nosotros
              </span>
            )}
            <h1
              className="mb-6 text-4xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl"
              data-vesta="nosotros.pagina-titulo"
            >
              {pageTitle}
            </h1>
            {!minimal && (
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg" data-vesta="nosotros.pagina-subtitulo">
                {pageSubtitle}
              </p>
            )}
          </header>
        </div>
      )}

      {features.nosotrosLayout === "split" ? (
        <NosotrosSplitLayout
          aboutProps={{ ...aboutProps, team }}
          features={features}
        />
      ) : (
        <>
          <OriginsSection
            title={aboutProps.originsTitle ?? "De dónde venimos"}
            content={aboutProps.originsContent}
            content2={aboutProps.originsContent2}
            image={aboutProps.originsImage}
            youtubeVideoId={aboutProps.youtubeVideoId}
            youtubeTitle={aboutProps.youtubeTitle ?? "Nuestra historia"}
            accountId={accountId}
          />

          {aboutProps.values && aboutProps.values.length > 0 && (
            <ValuesGrid values={aboutProps.values} accountId={accountId} />
          )}

          {aboutProps.showKPI && kpis.length > 0 && (
            <section className="py-20 sm:py-24">
              <div className="container mx-auto">
                <KpiSection kpis={kpis} />
              </div>
            </section>
          )}

          {team && team.length > 0 && <TeamGrid team={team} />}
        </>
      )}

      <section className="bg-muted/30 py-20 sm:py-24">
        <div className="container mx-auto">
          <div className="mx-auto max-w-2xl text-center">
            {!features.contactCtaMinimal && (
              <>
                <h2 className="mb-6 text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                  ¿Hablamos?
                </h2>
                <p className="mb-8 text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {/* `respuesta24h`: the v1 promise, as on the contact form. */}
                  {features.respuesta24h === true
                    ? "Cuéntanos qué necesitas y te respondemos en menos de 24 horas."
                    : "Cuéntanos qué necesitas y entraremos en contacto contigo."}
                </p>
              </>
            )}
            <Link
              href="/contacto"
              data-vesta="boton.contacto"
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-8 py-4 text-sm font-medium uppercase tracking-eyebrow text-background transition-colors hover:bg-foreground/90"
            >
              {features.menuLabels?.contacto ?? "Contáctanos"}
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <Footer accountId={accountId} />
    </main>
  );
}

/**
 * Si la agencia tiene /nosotros: manda `features_props.pages.nosotros` y, sin
 * él, que haya historia escrita. La vista previa lo mira antes de pintarla.
 */
export function nosotrosPublicada(
  aboutProps: Awaited<ReturnType<typeof getAboutProps>>,
  features: Awaited<ReturnType<typeof getFeaturesProps>>,
): boolean {
  return (features.pages?.nosotros ?? !!aboutProps?.originsContent) && !!aboutProps?.originsContent;
}
