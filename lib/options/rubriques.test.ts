import { test } from "node:test";
import assert from "node:assert/strict";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { RUBRIQUE_PAR_DEFAUT, RUBRIQUES } from "./rubriques";

test("les rubriques ont des identifiants distincts", () => {
  // Deux rubriques du même identifiant s'allumeraient ensemble, et la
  // seconde serait injoignable.
  const ids = RUBRIQUES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length, ids.join(", "));
});

test("la rubrique d'arrivée existe", () => {
  // Une valeur par défaut mal orthographiée ouvrirait un écran vide, sans
  // rien signaler : aucune rubrique ne serait allumée et le panneau serait
  // muet.
  assert.ok(
    RUBRIQUES.some((r) => r.id === RUBRIQUE_PAR_DEFAUT),
    `${RUBRIQUE_PAR_DEFAUT} n'est pas une rubrique`,
  );
});

test("chaque rubrique s'annonce", () => {
  for (const langue of ["fr", "en"] as const) {
    const textes = dictionnaire(langue).options.rubriques;
    for (const r of RUBRIQUES) {
      assert.ok(textes[r.id].label.length > 0, `${langue} : ${r.id}`);
      assert.ok(textes[r.id].quoi.length > 0, `${langue} : ${r.id} doit dire ce qu'elle contient`);
    }
  }
  for (const r of RUBRIQUES) assert.ok(r.icone.length > 0, `${r.id} doit porter une figure`);
});
