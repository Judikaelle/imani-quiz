import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Le vert et le rouge du jeu ne s'écrivent pas tels quels en texte.
 *
 * `--candy-win` et `--candy-lose` sont des APLATS : vifs, faits pour qu'on
 * pose quelque chose dessus. Écrits en texte sur un fond clair, ils tombent à
 * 1,84:1 et 2,68:1 — et c'était le « Juste » de la correction, la bonne
 * réponse au récapitulatif, « Merci ! C'est transmis », la saignée qui coule.
 * Leurs variantes `-texte` existent pour ça : assombries sur les fonds clairs
 * (lib/apparence.ts, TEXTE_SUR_FOND_CLAIR), identiques sur les fonds sombres.
 * Elles n'étaient employées qu'à sept endroits, contre une cinquantaine
 * d'écritures brutes. Relevé par l'audit d'accessibilité du 14 novembre 2026.
 *
 * Ce test lit la propriété `color` des styles en ligne — pas `background`, ni
 * `borderColor`, où l'aplat brut est à sa place.
 */
const RACINE = join(import.meta.dirname, "..", "..");

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return nom.endsWith(".tsx") ? [chemin] : [];
  });
}

/**
 * La valeur de chaque propriété `color:` d'un style en ligne.
 *
 * Elle court jusqu'à la première virgule ou accolade fermante de son niveau :
 * une valeur peut être un ternaire, ou contenir des parenthèses.
 */
export function valeursDeColor(source: string): { ligne: number; valeur: string }[] {
  const trouvees: { ligne: number; valeur: string }[] = [];
  for (const m of source.matchAll(/(?<![A-Za-z-])color:\s*/g)) {
    const debut = m.index! + m[0].length;
    let profondeur = 0;
    let guillemet: string | null = null;
    let fin = debut;
    for (; fin < source.length; fin++) {
      const c = source[fin];
      if (guillemet) {
        if (c === guillemet) guillemet = null;
        continue;
      }
      if (c === '"' || c === "'" || c === "`") guillemet = c;
      else if (c === "(" || c === "[" || c === "{") profondeur++;
      else if (c === ")" || c === "]" || c === "}") {
        if (profondeur === 0) break;
        profondeur--;
      } else if (c === "," && profondeur === 0) break;
    }
    trouvees.push({ ligne: source.slice(0, m.index).split("\n").length, valeur: source.slice(debut, fin) });
  }
  return trouvees;
}

const brut = (valeur: string) => /var\(--candy-(win|lose)\)/.test(valeur);

/** Une expression, depuis `debut` jusqu'à la première virgule, `;` ou fermante de son niveau. */
function expressionDepuis(source: string, debut: number): string {
  let profondeur = 0;
  let guillemet: string | null = null;
  let fin = debut;
  for (; fin < source.length; fin++) {
    const c = source[fin];
    if (guillemet) {
      if (c === guillemet) guillemet = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") guillemet = c;
    else if (c === "(" || c === "[" || c === "{") profondeur++;
    else if (c === ")" || c === "]" || c === "}") {
      if (profondeur === 0) break;
      profondeur--;
    } else if ((c === "," || c === ";") && profondeur === 0) break;
  }
  return source.slice(debut, fin);
}

const sansChaines = (expression: string) => expression.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');

/**
 * Les noms qui, dans ce fichier, portent le vert ou le rouge brut.
 *
 * Le vert et le rouge ne s'écrivent pas toujours en clair dans `color:` : une
 * ligne de bilan a son `ton`, une famille sa `teinte`, une marque sa
 * `couleur`, qui peignent la barre ET le chiffre. C'est par là que passaient
 * encore « 12 bonnes réponses », « Victoires », le ✓ du classement en direct.
 * Un nom est teinté si l'expression qu'on lui donne — `ton: …`, `const VERT =
 * …` — contient le vert ou le rouge brut, ou un autre nom teinté.
 */
export function nomsTeintes(source: string): Set<string> {
  const definitions: { nom: string; expression: string }[] = [];
  for (const m of source.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?::(?!:)|=(?![=>]))\s*/g)) {
    // `ok ? GRIS : "var(--candy-win)"` : GRIS n'y reçoit rien, c'est un ternaire.
    if (/\?\s*$/.test(source.slice(Math.max(0, m.index! - 40), m.index))) continue;
    const expression = expressionDepuis(source, m.index! + m[0].length);
    // Un objet, un tableau, un attribut JSX ou une fonction à corps : ce sont
    // leurs clés et leurs `return` qui portent la couleur, pas eux. Les suivre
    // teinterait de proche en proche tous les noms du fichier.
    if (/^[{[]/.test(expression) || /=>\s*\{/.test(expression)) continue;
    definitions.push({ nom: m[1], expression: sansChainesSaufBrut(expression) });
  }
  const teintes = new Set<string>();
  for (let change = true; change; ) {
    change = false;
    for (const { nom, expression } of definitions) {
      if (teintes.has(nom)) continue;
      if (brut(expression) || [...teintes].some((t) => new RegExp(`(?<![\\w$])${t}(?![\\w$])`).test(expression))) {
        teintes.add(nom);
        change = true;
      }
    }
  }
  return teintes;
}

/** Retire les chaînes, sauf ce qu'elles disent du vert et du rouge brut. */
const sansChainesSaufBrut = (expression: string) => (brut(expression) ? expression : sansChaines(expression));

/** La valeur passe par `enTexte(…)`, qui rend la variante -texte du vert et du rouge. */
const passeParEnTexte = (valeur: string) => /^\s*enTexte\(/.test(valeur);

/** Les valeurs de `color:` qui écrivent le vert ou le rouge brut, en clair ou par un nom. */
export function couleursBrutes(source: string): { ligne: number; valeur: string }[] {
  const teintes = nomsTeintes(source);
  return valeursDeColor(source).filter((v) => {
    if (brut(v.valeur)) return true;
    if (passeParEnTexte(v.valeur)) return false;
    const noms = sansChaines(v.valeur).match(/[A-Za-z_$][\w$]*/g) ?? [];
    return noms.some((n) => teintes.has(n));
  });
}

/** Les classes Tailwind qui écrivent le vert ou le rouge brut : `text-[var(--candy-win)]`. */
export const classesBrutes = (source: string) =>
  [...source.matchAll(/\btext-\[var\(--candy-(win|lose)\)\]/g)].map((m) => source.slice(0, m.index).split("\n").length);

describe("le vert et le rouge écrits en texte", () => {
  it("passent toujours par leur variante -texte", () => {
    const fautifs = [...sources(join(RACINE, "components")), ...sources(join(RACINE, "app"))].flatMap((f) => {
      const source = readFileSync(f, "utf8");
      const chemin = f.replace(RACINE + "/", "");
      return [
        ...couleursBrutes(source).map((v) => `${chemin}:${v.ligne}  color: ${v.valeur.trim().slice(0, 60)}`),
        ...classesBrutes(source).map((l) => `${chemin}:${l}  text-[var(--candy-…)]`),
      ];
    });
    assert.deepEqual(fautifs, []);
  });

  it("suit le vert et le rouge à travers un nom", () => {
    // La forme de bilan-panels.tsx : la même teinte peint la barre et le chiffre.
    const ligne = `const L = [{ ton: "var(--candy-win)" }]; <i style={{ background: l.ton }} /><b style={{ color: l.ton }} />`;
    assert.equal(couleursBrutes(ligne).length, 1);
    // Et à travers deux : la forme de reveal-petites-tables.tsx.
    const deux = `const VERT = "var(--candy-win)";\nconst points = (n) => (n > 0 ? VERT : "var(--muted-foreground)");\n<b style={{ color: points(3) }} />`;
    assert.equal(couleursBrutes(deux).length, 1);
  });

  it("laisse passer un nom qui passe par enTexte, ou qui ne porte ni vert ni rouge", () => {
    assert.equal(couleursBrutes(`const L = [{ ton: "var(--candy-win)" }]; <b style={{ color: enTexte(l.ton) }} />`).length, 0);
    assert.equal(couleursBrutes(`const L = [{ ton: "var(--candy-gold)" }]; <b style={{ color: l.ton }} />`).length, 0);
    assert.equal(couleursBrutes(`<b style={{ color: ok ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }} />`).length, 0);
  });

  it("reconnaît la classe Tailwind brute, pas sa variante -texte", () => {
    assert.equal(classesBrutes(`<b className="text-[var(--candy-lose)]" />`).length, 1);
    assert.equal(classesBrutes(`<b className="text-[var(--candy-lose-texte)] bg-[var(--candy-win)]" />`).length, 0);
  });

  it("lit une valeur simple et un ternaire", () => {
    assert.equal(valeursDeColor(`style={{ color: "var(--candy-win)" }}`)[0].valeur, `"var(--candy-win)" `);
    const t = valeursDeColor(`style={{ color: ok ? "var(--candy-win)" : "var(--candy-lose)", fontSize: 3 }}`)[0].valeur;
    assert.ok(brut(t));
    assert.doesNotMatch(t, /fontSize/);
  });

  it("ignore les fonds et les bordures, où l'aplat brut est à sa place", () => {
    const s = `style={{ background: "var(--candy-win)", borderColor: "var(--candy-lose)" }}`;
    assert.equal(valeursDeColor(s).filter((v) => brut(v.valeur)).length, 0);
  });

  it("laisse passer la variante -texte", () => {
    assert.equal(brut(`"var(--candy-win-texte)"`), false);
  });
});
