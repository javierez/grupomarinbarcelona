/**
 * Lo que la web puede publicar de la ubicación de un inmueble, según su
 * visibilidad: 1 = exacta, 2 = calle (sin número), 3 = zona. Una sola:
 * `fc_location_visibility`, la «Dirección del anuncio» que elige el agente en
 * la ficha, la misma para la web y los portales. `visibility_mode` era una
 * segunda que ninguna pantalla enseñaba y ya no se lee (15-dic-2026).
 *
 * Se aplica en el SERVIDOR, antes de que el dato llegue al navegador. Antes la
 * ficha y el mapa lo ocultaban solo al pintar: la calle completa y las
 * coordenadas exactas iban igualmente en el código de la página (props de los
 * componentes de cliente, JSON-LD, enlace a Google Maps), así que un inmueble
 * marcado "solo zona" enseñaba su portal a quien mirara el código fuente.
 *
 * Pure + client-safe.
 */

/**
 * La calle hasta su número: "Calle Mayor, 12" → "Calle Mayor"; "12B Calle
 * Mayor" → "Calle Mayor". Todo lo que va detrás del número (piso, puerta,
 * escalera, código postal, ciudad) se va con él: "Calle Juan Madrazo 7 - 3ºb"
 * enseñaba el piso entero porque solo se quitaba un número al final (#3314,
 * Ana Díaz, 15-dic-2026). Un número que es parte del nombre se queda: "Calle 2
 * de Mayo 5" → "Calle 2 de Mayo", "Carretera N-120 km 5" → "Carretera N-120".
 * Twin SQL en ~/server/queries/text-search (publicStreetSql).
 */
export function streetWithoutNumber(street: string): string {
  return street
    .replace(/^\d+(?!\d)[A-Za-z]?(?!\s+de\s)\s*,?\s*/i, "")
    .replace(
      /[\s,]*(?:(?<![A-Za-zÀ-ÿ])(?:n[º°o]|núm|num|número|km)\.?\s*)?(?<![A-Za-zÀ-ÿ0-9-])\d+(?!\d|\s+de\s)[\s\S]*$/i,
      "",
    )
    .replace(/[\s,./-]+$/, "")
    .trim();
}

/**
 * El título publicable: si lleva la calle del anuncio, con lo mismo que enseña
 * la dirección. "Local en Calle Juan Madrazo 27 1º A 24002 Leon (Centro)" con
 * «Calle» → "Local en Calle Juan Madrazo (Centro)"; con «Zona» → "Local en
 * Centro". El título va también en la URL de la ficha (buildPropertySlug). Un
 * título escrito a mano que no nombra la calle no se toca.
 */
export function publicTitle(
  title: string | null | undefined,
  street: string | null | undefined,
  visibility: number | null | undefined,
): string | null {
  if (!title) return title ?? null;
  const v = visibility ?? 1;
  if (v === 1 || !street) return title;
  const name = streetWithoutNumber(street);
  if (!name) return title;
  const at = title.toLowerCase().indexOf(name.toLowerCase());
  if (at < 0) return title;
  const before = title.slice(0, at);
  let after = title.slice(at + name.length);
  // Lo que sigue a la calle hasta el barrio entre paréntesis: número, piso, CP.
  const tail = /^[^()]*/.exec(after)?.[0] ?? "";
  if (/\d/.test(tail)) after = after.slice(tail.length).trimStart();
  if (v === 2) return `${before}${name}${after ? ` ${after}` : ""}`.trim();
  // «Zona»: sin calle. "(Centro)" pasa a ser el sitio; sin él, solo el tipo.
  const zone = /^\(([^()]+)\)\s*$/.exec(after)?.[1];
  const head = before.replace(/\s+en\s*$/i, "").trim();
  if (zone) return `${head} en ${zone}`;
  return `${head} ${after}`.trim() || title;
}

/** La calle que se puede enseñar: entera, sin número o ninguna. */
export function publicStreet(
  street: string | null | undefined,
  visibility: number | null | undefined,
): string | null {
  if (!street) return null;
  const v = visibility ?? 1;
  if (v === 1) return street;
  if (v === 2) return streetWithoutNumber(street) || null;
  return null;
}

/** El código postal, salvo en "zona": junto a la ciudad acota demasiado. */
export function publicPostalCode(
  postalCode: string | null | undefined,
  visibility: number | null | undefined,
): string | null {
  return (visibility ?? 1) === 3 ? null : (postalCode ?? null);
}

// Hash determinista [0, 1) a partir del id: el desplazamiento es estable entre
// cargas (si no, el punto se movería cada vez y promediando se encontraría).
function hashUnit(seed: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

/** Desplaza un punto hasta `meters` metros, de forma estable por `seed`. */
function offsetCoords(
  lat: number,
  lng: number,
  meters: number,
  seed: string,
): { lat: number; lng: number } {
  // Distribución uniforme en un disco: r = R·√u, θ = 2πv.
  const r = meters * Math.sqrt(hashUnit(seed, 1));
  const theta = 2 * Math.PI * hashUnit(seed, 2);
  const dLat = (r * Math.cos(theta)) / 111320;
  const dLng = (r * Math.sin(theta)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + dLat, lng: lng + dLng };
}

/**
 * Desplazamiento de la ficha: la mitad del círculo que pinta su mapa (150 m en
 * "calle", 300 m en "zona"), así el inmueble sigue dentro del círculo sin que
 * el centro lo delate. Con visibilidad exacta no se toca: la ficha pone el pin.
 */
const DETAIL_OFFSET_METERS: Record<number, number> = { 2: 75, 3: 150 };

/**
 * Desplazamiento de los pines del mapa de resultados. Ese mapa no enseña nunca
 * una dirección exacta, ni siquiera con visibilidad 1: como mínimo, a nivel de
 * calle.
 */
const MAP_PIN_OFFSET_METERS: Record<number, number> = { 1: 80, 2: 80, 3: 350 };

function blurred(
  latitude: string | number | null | undefined,
  longitude: string | number | null | undefined,
  meters: number | undefined,
  seed: string,
): { latitude: string | null; longitude: string | null } {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (latitude == null || longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { latitude: null, longitude: null };
  }
  if (!meters) return { latitude: String(latitude), longitude: String(longitude) };
  const p = offsetCoords(lat, lng, meters, seed);
  return { latitude: p.lat.toFixed(6), longitude: p.lng.toFixed(6) };
}

interface LocatedListing {
  listingId: string | number | bigint;
  title?: string | null;
  street: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  fcLocationVisibility: number | null;
}

/** La visibilidad del anuncio, 1 (exacta) si no hay. */
export function locationVisibility(listing: {
  fcLocationVisibility?: number | null;
}): number {
  return listing.fcLocationVisibility ?? 1;
}

/** Ubicación publicable para la ficha de un inmueble. */
export function toPublicDetailLocation<T extends LocatedListing>(listing: T): T {
  const v = locationVisibility(listing);
  return {
    ...listing,
    fcLocationVisibility: v,
    ...("title" in listing
      ? { title: publicTitle(listing.title, listing.street, v) }
      : {}),
    street: publicStreet(listing.street, v),
    ...blurred(
      listing.latitude,
      listing.longitude,
      DETAIL_OFFSET_METERS[v],
      String(listing.listingId),
    ),
  } as T;
}

/** Ubicación publicable para una tarjeta de resultados y su pin del mapa. */
export function toPublicCardLocation<T extends LocatedListing>(listing: T): T {
  const v = locationVisibility(listing);
  return {
    ...listing,
    fcLocationVisibility: v,
    ...("title" in listing
      ? { title: publicTitle(listing.title, listing.street, v) }
      : {}),
    street: publicStreet(listing.street, v),
    ...blurred(
      listing.latitude,
      listing.longitude,
      MAP_PIN_OFFSET_METERS[v] ?? MAP_PIN_OFFSET_METERS[2],
      String(listing.listingId),
    ),
  } as T;
}
