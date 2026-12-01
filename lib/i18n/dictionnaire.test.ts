import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dictionnaire, dictionnaireAvec, feuillesManquantes, feuillesOrphelines, fusionner } from "./dictionnaire";
import { en } from "./en";
import { type Dictionnaire, fr } from "./fr";

describe("dictionnaire", () => {
  it("rend la langue demandée", () => {
    assert.equal(dictionnaire("en").langue.titre, "Language");
    assert.equal(dictionnaire("fr").langue.titre, "Langue");
  });

  it("rend le français pour une feuille absente", () => {
    assert.equal(fusionner(fr, { langue: {} }).langue.titre, "Langue");
  });

  it("ne prend pour branche libre que `matieres` à la racine : plus bas, c'est une feuille comme une autre", () => {
    // Une feuille `matieres` rangée plus bas dans le dictionnaire devenait
    // un objet de lettres (« M », « a », « t »…), et l'écran refusait de la
    // rendre.
    const ref = { ...fr, solo: { ...fr.solo, matieres: "Matières" } } as unknown as Dictionnaire;
    const fondu = fusionner(ref, { solo: { matieres: "Subjects" } } as never) as unknown as { solo: { matieres: unknown } };
    assert.equal(fondu.solo.matieres, "Subjects");
    assert.equal((fusionner(ref, {}) as unknown as { solo: { matieres: unknown } }).solo.matieres, "Matières");
  });

  it("rend le français pour une langue sans traduction inscrite", () => {
    assert.equal(dictionnaireAvec("en", {}), fr);
    assert.equal(dictionnaireAvec("en", { en: { langue: { titre: "Language" } } }).langue.titre, "Language");
  });

  it("garde chaque tableau du français en tableau dans l'anglais fusionné", () => {
    // Un tableau devenait un objet `{0:…,1:…}` à la fusion : la trappe de la
    // Royale plantait sur `.replace`, et le tuto des points sur `choix.map`.
    const fusionne = dictionnaire("en") as unknown as Record<string, unknown>;
    const nonTableaux: string[] = [];
    const parcourir = (ref: unknown, cible: unknown, chemin: string) => {
      if (Array.isArray(ref)) {
        if (!Array.isArray(cible)) nonTableaux.push(chemin);
        return;
      }
      if (typeof ref !== "object" || ref === null) return;
      for (const cle of Object.keys(ref)) parcourir((ref as Record<string, unknown>)[cle], (cible as Record<string, unknown>)?.[cle], `${chemin}.${cle}`);
    };
    parcourir(fr, fusionne, "fr");
    assert.deepEqual(nonTableaux, []);
  });

  it("repère les feuilles manquantes et orphelines", () => {
    assert.deepEqual(feuillesOrphelines({ langue: { inexistante: "x" } } as never), ["langue.inexistante"]);
    assert.ok(feuillesManquantes({}).includes("langue.titre"));
    assert.deepEqual(feuillesOrphelines(en), []);
  });
});
