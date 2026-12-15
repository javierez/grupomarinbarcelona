/**
 * Los PDFs que la agencia cuelga de una promoción desde el CRM. Ya no viven en
 * el jsonb `promotions.documents`, sino como filas de `documents` colgadas de
 * `documents.promotion_id` (0340).
 *
 * Las etiquetas las fija el CRM. Si aparece una que aquí no conocemos, sale
 * como "Documento" en vez de romper la página.
 */

export interface PromotionDocument {
  /** El `document_tag` de la fila. */
  tag: string;
  url: string;
  /** `documents.filename` — el nombre real, ya no hay que sacarlo del s3Key. */
  filename: string;
}

/**
 * Las ÚNICAS etiquetas que se publican. El filtro real va en SQL (ver
 * `promotions.ts`); esta constante es su fuente.
 *
 * 🚨 Una nota simple del solar lleva nombre y DNI del propietario, y una
 * licencia de obra es papeleo interno del promotor. Que el CRM permita colgar
 * más tipos de una promoción no significa que salgan aquí.
 */
export const PUBLIC_PROMOTION_DOCUMENT_TAGS = [
  "memoria-calidades",
  "dossier-informativo",
] as const;

const LABELS: Record<string, string> = {
  "memoria-calidades": "Memoria de calidades",
  "dossier-informativo": "Dossier informativo",
};

export function promotionDocumentLabel(tag: string): string {
  return LABELS[tag] ?? "Documento";
}

/**
 * Ordena y descarta lo que no se puede pintar. La memoria primero: es la que
 * pregunta el comprador. Un documento sin `url` es una fila a medio escribir, y
 * enseñarlo daría un enlace a ninguna parte.
 */
export function sortPromotionDocuments(
  documents: PromotionDocument[] | null | undefined,
): PromotionDocument[] {
  if (!documents) return [];
  const order: readonly string[] = PUBLIC_PROMOTION_DOCUMENT_TAGS;
  return documents
    .filter((doc) => typeof doc?.url === "string" && doc.url.length > 0)
    .sort((a, b) => {
      const ia = order.indexOf(a.tag);
      const ib = order.indexOf(b.tag);
      return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib);
    });
}

/**
 * Lo que se pinta de cada documento: su tipo, no el nombre del fichero
 * («MEMORIA DE CALIDADES MARIANO ANDRES 9 CON FORMATO.pdf» es cosa interna de
 * la agencia). Si hay dos del mismo tipo, el segundo lleva número:
 * «Memoria de calidades 2». Burgo Nuevo, #3086 (3-dic-2026).
 */
export function titledPromotionDocuments(
  documents: PromotionDocument[] | null | undefined,
): (PromotionDocument & { title: string })[] {
  const docs = sortPromotionDocuments(documents);
  const seen = new Map<string, number>();
  return docs.map((doc) => {
    const label = promotionDocumentLabel(doc.tag);
    const n = (seen.get(label) ?? 0) + 1;
    seen.set(label, n);
    return { ...doc, title: n === 1 ? label : `${label} ${n}` };
  });
}
