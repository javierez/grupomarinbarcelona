// La calle y el título que la web puede enseñar con «Calle» (sin número) y
// «Zona». Casos reales de Ana Díaz (#3314, 15-dic-2026). Sin framework:
// afirma, imprime un resumen y sale != 0.
//
//   pnpm tsx src/lib/location-privacy.test.ts
import { publicTitle, streetWithoutNumber } from "./location-privacy";

let failed = 0;

function eq(got: unknown, want: unknown, what: string): void {
  if (got === want) {
    console.log(`  ✓ ${what}`);
    return;
  }
  failed++;
  console.error(`  ✗ ${what}\n      esperaba ${JSON.stringify(want)}\n      salió    ${JSON.stringify(got)}`);
}

console.log("streetWithoutNumber");
for (const [calle, sinNumero] of [
  ["Calle Juan Madrazo 7 - 3ºb", "Calle Juan Madrazo"],
  ["Calle Juan Madrazo, 8º10", "Calle Juan Madrazo"],
  // «no» al final de una palabra no es «nº» (salía «Avenida del Lla»).
  ["Avenida del Llano 28", "Avenida del Llano"],
  ["Calle Cañadino 27", "Calle Cañadino"],
  ["Calle Juan Madrazo 27 Esc Dcha 1º D 24002 Leon", "Calle Juan Madrazo"],
  ["Calle Juan Madrazo 25 Bajo 24002 Leon", "Calle Juan Madrazo"],
  ["Calle Mariano Andres 20 24008 Leon", "Calle Mariano Andres"],
  ["Calle Juan Madrazo 24002 Leon", "Calle Juan Madrazo"],
  ["Calle Mayor, 12", "Calle Mayor"],
  ["Calle Mayor nº 5, 2º A", "Calle Mayor"],
  ["12B Calle Mayor", "Calle Mayor"],
  ["Plaza Mayor 1 24002 Leon", "Plaza Mayor"],
  ["Calle 2 de Mayo 5", "Calle 2 de Mayo"],
  ["Avenida 18 de Julio, 12 - 4º", "Avenida 18 de Julio"],
  ["18 de Julio 3", "18 de Julio"],
  ["Carretera N-120 km 5", "Carretera N-120"],
  ["Calle Ordoño II 10", "Calle Ordoño II"],
  ["Calle Mayor s/n", "Calle Mayor s/n"],
  ["Calle Mayor", "Calle Mayor"],
] as const) {
  eq(streetWithoutNumber(calle), sinNumero, `${calle} → ${sinNumero}`);
}

console.log("publicTitle");
eq(
  publicTitle("Local en Calle Juan Madrazo 27 1º A 24002 Leon (Centro)", "Calle Juan Madrazo 27 1º A 24002 Leon", 2),
  "Local en Calle Juan Madrazo (Centro)",
  "«Calle»: sin número, piso ni CP, con el barrio",
);
eq(
  publicTitle("Piso Calle Juan Madrazo 7 - 3ºB (Centro)", "Calle Juan Madrazo 7 - 3ºb", 2),
  "Piso Calle Juan Madrazo (Centro)",
  "«Calle»: mayúsculas distintas en título y calle",
);
eq(
  publicTitle("Piso en Calle Juan Madrazo, 25 - 3ºE (Centro)", "Calle Juan Madrazo, 25", 2),
  "Piso en Calle Juan Madrazo (Centro)",
  "«Calle»: el piso que el título añade a la calle también se va",
);
eq(
  publicTitle("Local en Calle Juan Madrazo 27 1º A 24002 Leon (Centro)", "Calle Juan Madrazo 27 1º A 24002 Leon", 3),
  "Local en Centro",
  "«Zona»: el barrio en vez de la calle",
);
eq(publicTitle("Piso en Calle Ancha 14", "Calle Ancha 14", 3), "Piso", "«Zona» sin barrio: solo el tipo");
eq(
  publicTitle("Impecable piso seminuevo de 3 dormitorios con garaje", "Calle Juan Madrazo 7 - 3ºb", 2),
  "Impecable piso seminuevo de 3 dormitorios con garaje",
  "un título escrito a mano sin la calle no se toca",
);
eq(
  publicTitle("Piso en Calle Juan Madrazo 7 (Centro)", "Calle Juan Madrazo 7", 1),
  "Piso en Calle Juan Madrazo 7 (Centro)",
  "«Exacta»: el título entero",
);
eq(publicTitle(null, "Calle Mayor 1", 2), null, "sin título, null");

if (failed) {
  console.error(`\n${failed} fallo(s)`);
  process.exit(1);
}
console.log("\nTodo bien");
