import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NOMS_DANIMATION, REGLAGE_DEFAUT, variablesDuReveal } from "@/lib/reveal/reglage";

/**
 * Le profil par défaut dit-il ce que la feuille de style fait sans lui ?
 *
 * Les animations du projecteur lisent leur durée et leur courbe en propriétés
 * personnalisées, avec la valeur d'origine en repli. Deux endroits, donc, pour
 * une même vérité : `app/globals.css` quand aucun profil n'est posé, et
 * `REGLAGE_DEFAUT` dès qu'il y en a un.
 *
 * S'ils se séparent, rien ne casse et personne ne le voit — le jeu s'anime
 * simplement d'une façon dans le projecteur et d'une autre ailleurs. C'est
 * exactement le genre d'écart qu'un test attrape et qu'un œil ne rattrape pas.
 */
const CSS = readFileSync(join(import.meta.dirname, "..", "..", "app", "globals.css"), "utf8");

/** `animation: duel-rise var(--duel-rise-duree, 0.35s) var(--duel-rise-courbe, ease-out) both;` */
function repliDe(nom: string): { duree: string; courbe: string } {
  const ligne = CSS.split("\n").find((l) => l.includes(`animation: duel-${nom} var(--duel-${nom}-duree`));
  assert.ok(ligne, `aucune règle ne pilote l'animation « ${nom} » par variable`);
  const duree = /--duel-[a-z]+-duree,\s*([^)]+)\)/.exec(ligne)?.[1]?.trim();
  const courbe = /--duel-[a-z]+-courbe,\s*(.+?)\)(?:\s+(?:both|infinite))?;/.exec(ligne)?.[1]?.trim();
  assert.ok(duree && courbe, `repli illisible pour « ${nom} » : ${ligne}`);
  return { duree, courbe };
}

/** « 0.35s » et « 380ms » disent la même chose que 350 et 380. */
function enMs(duree: string): number {
  if (duree.endsWith("ms")) return Number(duree.slice(0, -2));
  if (duree.endsWith("s")) return Math.round(Number(duree.slice(0, -1)) * 1000);
  throw new Error(`durée sans unité : ${duree}`);
}

describe("les animations du projecteur", () => {
  it("ont toutes une règle qui lit sa variable", () => {
    for (const nom of NOMS_DANIMATION) repliDe(nom);
  });

  it("replient sur exactement ce que le profil par défaut annonce", () => {
    for (const nom of NOMS_DANIMATION) {
      const { duree, courbe } = repliDe(nom);
      const attendu = REGLAGE_DEFAUT.animations[nom];
      assert.equal(enMs(duree), attendu.dureeMs, `« ${nom} » : la feuille de style dit ${duree}`);
      // Les espaces d'un cubic-bezier ne comptent pas — seule la courbe compte.
      assert.equal(
        courbe.replace(/\s+/g, ""),
        attendu.courbe.replace(/\s+/g, ""),
        `« ${nom} » : la feuille de style dit ${courbe}`,
      );
    }
  });
});

describe("les variables posées sur la scène", () => {
  it("nomment chaque animation, durée et courbe", () => {
    const vars = variablesDuReveal(REGLAGE_DEFAUT);
    for (const nom of NOMS_DANIMATION) {
      assert.equal(vars[`--duel-${nom}-duree`], `${REGLAGE_DEFAUT.animations[nom].dureeMs}ms`);
      assert.equal(vars[`--duel-${nom}-courbe`], REGLAGE_DEFAUT.animations[nom].courbe);
    }
  });

  it("porte les noms que la feuille de style lit", () => {
    // Le lien entre les deux est une chaîne construite de part et d'autre :
    // une faute de frappe ne se verrait qu'à l'écran, sur une animation qui
    // refuse de bouger.
    for (const cle of Object.keys(variablesDuReveal(REGLAGE_DEFAUT))) {
      assert.ok(CSS.includes(`var(${cle},`), `${cle} n'est lue nulle part dans globals.css`);
    }
  });
});
