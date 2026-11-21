import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Une règle ou une identité se lit sans plisser les yeux.
 *
 * Le tuto chiffrait le rythme de la saignée en 0,6 rem, en capitales
 * espacées ; le badge de l'écran de question disait « Question ouverte » de
 * même ; et le salon écrivait les noms en 0,6 rem et « Hôte » en 0,5 rem.
 * Illisible en basse vision, de loin, ou sur Steam Deck. Relevé par l'audit
 * d'accessibilité du 20 novembre 2026 : au moins 0,75 rem, en casse normale.
 *
 * Le test vise ces textes-là, par ce qu'ils disent : la classe qui les
 * habille est sur la ligne de leur balise, juste au-dessus.
 */
const RACINE = join(import.meta.dirname, "..", "..");

const TEXTES: readonly { fichier: string; repere: string }[] = [
  { fichier: "components/quiz/tuto-des-points.tsx", repere: "Ce que coûte le retard" },
  { fichier: "components/quiz/tuto-des-points.tsx", repere: "Si juste" },
  { fichier: "components/quiz/tuto-des-points.tsx", repere: "Si faux" },
  { fichier: "components/quiz/tuto-des-points.tsx", repere: "Comment on marque des points" },
  { fichier: "components/quiz/saignee.tsx", repere: "Question ouverte" },
  { fichier: "components/multi/salon-de-partie.tsx", repere: "{playerName(j.username)}</span>" },
  { fichier: "components/multi/salon-de-partie.tsx", repere: "{caractereDe(j.username)?.role}" },
  { fichier: "components/multi/salon-de-partie.tsx", repere: "Hôte" },
];

/** La balise qui porte le texte : sur sa ligne, ou la dernière `className` au-dessus. */
function classesDe(lignes: string[], i: number): string {
  for (let j = i; j >= Math.max(0, i - 3); j--) {
    const m = lignes[j].match(/className="([^"]*)"/);
    if (m) return m[1];
  }
  return "";
}

describe("les textes de règle et d'identité", () => {
  for (const { fichier, repere } of TEXTES) {
    it(`${fichier} — « ${repere} » : 0,75 rem au moins, en casse normale`, () => {
      // Les commentaires effacés, lignes gardées : ils citent ces textes.
      const lignes = readFileSync(join(RACINE, fichier), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
        .replace(/^\s*\/\/.*$/gm, "")
        .split("\n");
      const indices = lignes.flatMap((l, i) => (l.includes(repere) ? [i] : []));
      assert.ok(indices.length > 0, `« ${repere} » introuvable : le test ne regarde plus rien`);
      for (const i of indices) {
        const classes = classesDe(lignes, i);
        const taille = classes.match(/text-\[(\d*\.?\d+)rem\]/);
        if (taille) assert.ok(Number(taille[1]) >= 0.75, `ligne ${i + 1} : ${taille[0]}`);
        assert.doesNotMatch(classes, /\buppercase\b/, `ligne ${i + 1} : en capitales`);
      }
    });
  }
});
