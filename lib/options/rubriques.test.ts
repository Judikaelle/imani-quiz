import { test } from "node:test";
import assert from "node:assert/strict";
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
  for (const r of RUBRIQUES) {
    assert.ok(r.label.length > 0, r.id);
    assert.ok(r.quoi.length > 0, `${r.id} doit dire ce qu'elle contient`);
    assert.ok(r.icone.length > 0, `${r.id} doit porter une figure`);
  }
});
