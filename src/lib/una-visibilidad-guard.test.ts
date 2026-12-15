// La dirección de un piso se publica según UNA visibilidad:
// `fc_location_visibility` («Dirección del anuncio» en la ficha del CRM). La
// segunda, `visibility_mode`, ninguna pantalla la enseñaba y la web la
// mezclaba con la buena (15-dic-2026, #3314). Falla si vuelve a leerse.
//
//   pnpm tsx src/lib/una-visibilidad-guard.test.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
// La columna sigue en la tabla hasta que se borre; su definición, nada más.
const PERMITIDOS = new Set(["server/db/schema.ts", "lib/una-visibilidad-guard.test.ts"]);

function ficheros(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return ficheros(p);
    return /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
}

const malos = ficheros(RAIZ)
  .map((p) => p.slice(RAIZ.length + 1))
  .filter((r) => !PERMITIDOS.has(r))
  .filter((r) => /visibilityMode/.test(readFileSync(join(RAIZ, r), "utf8")));

if (malos.length) {
  console.error("✗ Leen visibilityMode (usa fcLocationVisibility):");
  for (const m of malos) console.error(`  ${m}`);
  process.exit(1);
}
console.log("✓ una sola visibilidad: fcLocationVisibility");
