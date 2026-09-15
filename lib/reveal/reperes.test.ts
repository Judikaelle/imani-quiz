import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BLOCS_REGLABLES } from "@/lib/reveal/reglage";

/**
 * Les repères `data-bloc` de la scène, comptés.
 *
 * Le Banc désigne un bloc par son repère : c'est lui qu'un clic cherche avec
 * `closest("[data-bloc]")`, et lui que le contour jaune vise quand on choisit
 * un bloc dans la liste. Un bloc déclaré dans `BLOCS_REGLABLES` mais jamais
 * marqué dans la scène est donc réglable sans jamais se montrer.
 *
 * C'est ce qui est arrivé aux macarons : dix blocs déclarés, neuf marqués. Les
 * choisir dans la liste ouvrait bien leur panneau, mais rien ne s'entourait à
 * l'écran — le seul des dix à ne pas répondre.
 *
 * Une lecture du source et non du DOM : rendre la scène demanderait un
 * navigateur, et ce qu'on vérifie ici — le repère existe-t-il — se lit très
 * bien dans le texte. Ce que le source ne peut pas dire, c'est combien de fois
 * un repère paraît à l'écran : un composant rendu trois fois en pose trois.
 * C'est un parcours qui le garde, voir e2e/duel.spec.ts.
 */
const RACINE = join(import.meta.dirname, "..", "..", "components", "quiz");

function sourcesDeLaScene(): string {
  const fichiers = [
    join(RACINE, "duel-reveal.tsx"),
    join(RACINE, "duel-chart.tsx"),
    ...readdirSync(join(RACINE, "reveal"))
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => join(RACINE, "reveal", f)),
  ];
  return fichiers.map((f) => readFileSync(f, "utf8")).join("\n");
}

describe("les repères de la scène", () => {
  const source = sourcesDeLaScene();

  it("marque chacun des blocs que le Banc sait régler", () => {
    for (const bloc of BLOCS_REGLABLES) {
      assert.ok(
        source.includes(`data-bloc="${bloc}"`),
        `« ${bloc} » se règle au Banc mais ne se désigne nulle part sur la scène`,
      );
    }
  });
});
