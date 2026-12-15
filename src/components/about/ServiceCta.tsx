import { cn } from "~/lib/utils";

/**
 * The button a service carries when it has both `ctaLabel` and `ctaHref`
 * (`about_props.extendedServices`), styled like the page's «Contáctanos».
 * Until #3060 (Vidal, 2-dic-2026) the fields were saved but never painted,
 * so the chat wrote the link inside the description, where it can't be tapped.
 * A plain component (no hooks) so the CRM preview can render it too.
 */
export function ServiceCta({
  label,
  href,
  className,
}: {
  label?: string;
  href?: string;
  className?: string;
}) {
  if (!label?.trim() || !href?.trim()) return null;
  const fuera = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      {...(fuera ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      data-vesta="servicio.boton"
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-eyebrow text-background transition-colors hover:bg-foreground/90",
        className,
      )}
    >
      {label}
      <span aria-hidden>→</span>
    </a>
  );
}
