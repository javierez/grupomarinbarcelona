// Los PDFs de una promoción en la web: se enseña su tipo, no el nombre del
// fichero, y dos del mismo tipo van numerados. Sin framework: afirma, imprime
// un resumen y sale != 0.
//
//   pnpm tsx src/lib/promotion-documents.test.ts
import { titledPromotionDocuments } from "./promotion-documents";

let failed = 0;

function ok(actual: unknown, expected: unknown, what: string): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`  ✓ ${what}`);
    return;
  }
  failed++;
  console.log(`  ✗ ${what}: esperado ${e}, recibido ${a}`);
}

const titles = (docs: Parameters<typeof titledPromotionDocuments>[0]) =>
  titledPromotionDocuments(docs).map((d) => d.title);

console.log("\ntitledPromotionDocuments");
// Promoción 185 de Burgo Nuevo (#3086), con sus nombres de fichero reales.
ok(
  titles([
    { tag: "dossier-informativo", url: "https://s3/d.pdf", filename: "DOSSIER INFORMATIVO MARIANO ANDRES 9.pdf" },
    { tag: "memoria-calidades", url: "https://s3/m.pdf", filename: "MEMORIA DE CALIDADES MARIANO ANDRES 9 CON FORMATO.pdf" },
  ]),
  ["Memoria de calidades", "Dossier informativo"],
  "el tipo, no el fichero, y la memoria primero",
);
ok(
  titles([
    { tag: "memoria-calidades", url: "https://s3/a.pdf", filename: "Memoria de calidades 2.pdf" },
    { tag: "memoria-calidades", url: "https://s3/b.pdf", filename: "otra.pdf" },
    { tag: "dossier-informativo", url: "https://s3/c.pdf", filename: "x.pdf" },
  ]),
  ["Memoria de calidades", "Memoria de calidades 2", "Dossier informativo"],
  "dos del mismo tipo, numerados",
);
ok(
  titles([{ tag: "raro", url: "https://s3/r.pdf", filename: "r.pdf" }]),
  ["Documento"],
  "etiqueta desconocida: «Documento»",
);
ok(
  titles([{ tag: "memoria-calidades", url: "", filename: "sin-url.pdf" }]),
  [],
  "sin url no se pinta",
);
ok(titles(null), [], "sin documentos, nada");

console.log(failed === 0 ? "\nOK\n" : `\n${failed} fallo(s)\n`);
process.exit(failed === 0 ? 0 : 1);
