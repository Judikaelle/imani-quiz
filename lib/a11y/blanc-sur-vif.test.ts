import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Du texte blanc sur une couleur vive : illisible, et sur tous les fonds.
 *
 * Le vert, le bleu et le rouge du jeu ne suivent pas l'apparence : ce sont
 * les mêmes en Bonbon qu'en Papier. Le blanc posé dessus fait 2,09:1 sur le
 * vert, 2,34:1 sur le bleu, 3,05:1 sur le rouge — sous les 4,5:1 du texte
 * courant, et même sous les 3:1 du grand texte pour les deux premiers. C'était
 * le libellé de « Valider », de « Rejouer », de « Quitter », la proposition
 * qu'on vient de choisir et, en Entraînement, la correction elle-même. Relevé
 * par l'audit d'accessibilité du 14 novembre 2026, le seul groupe classé fort
 * dans les contrastes.
 *
 * `--candy-ink` est l'encre qui tient : sombre dans les deux thèmes, entre
 * 5,33:1 et 9,60:1 sur les trois couleurs. Les portes de mode l'avaient déjà
 * compris, avec leur encre propre.
 *
 * Le rose du second joueur (`--candy-p2`) s'y ajoute depuis l'audit du
 * 20 novembre 2026, qui relevait qu'aucune couleur des joueurs n'était
 * mesurée : le blanc y fait 2,82:1, l'encre 5,77:1 et plus.
 *
 * lib/a11y/blanc-sur-carte.test.ts garde le blanc sur la carte ; celui-ci,
 * le blanc sur les aplats vifs.
 */
const RACINE = join(import.meta.dirname, "..", "..");

/** Les aplats vifs, et la valeur qu'ils ont dans app/globals.css. */
const VIFS = { "--candy-win": "#2ecc7e", "--candy-p1": "#1fb8de", "--candy-p2": "#ff5fa8", "--candy-lose": "#ff5a63" } as const;
/** Les deux valeurs de --candy-ink : thème clair, puis `.dark`. */
const ENCRES = ["#2b0f52", "#0d0418"] as const;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return nom.endsWith(".tsx") ? [chemin] : [];
  });
}

/**
 * Les balises ouvrantes qui écrivent en blanc là où un aplat vif est posé.
 *
 * Une balise JSX peut contenir des accolades — un style conditionnel, une
 * fonction de clic — et le premier `>` n'est pas forcément sa fin : on la lit
 * jusqu'au premier `>` hors accolades. Les variantes `-deep` et `-texte` ne
 * comptent pas : ce sont des bordures et des encres, pas des aplats.
 */
export function blancSurVif(source: string): string[] {
  const fautives: string[] = [];
  for (let i = source.indexOf("<"); i !== -1; i = source.indexOf("<", i + 1)) {
    if (!/[A-Za-z]/.test(source[i + 1] ?? "")) continue;
    let profondeur = 0;
    let j = i + 1;
    for (; j < source.length; j++) {
      const c = source[j];
      if (c === "{") profondeur++;
      else if (c === "}") profondeur--;
      else if (c === ">" && profondeur === 0) break;
    }
    const balise = source.slice(i, j + 1);
    if (/\btext-white\b/.test(balise) && /--candy-(win|p1|p2|lose)\b(?!-)/.test(balise)) {
      fautives.push(`l. ${source.slice(0, i).split("\n").length}`);
    }
  }
  return fautives;
}

describe("le texte posé sur un aplat vif", () => {
  it("n'est jamais blanc", () => {
    const fautifs = [...sources(join(RACINE, "components")), ...sources(join(RACINE, "app"))].flatMap((f) =>
      blancSurVif(readFileSync(f, "utf8")).map((l) => `${f.replace(RACINE + "/", "")} ${l}`),
    );
    assert.deepEqual(fautifs, []);
  });

  it("reconnaît le blanc posé en dur, et celui d'une branche conditionnelle", () => {
    // Sans ces contre-exemples, le test du dessus passerait aussi avec un
    // motif qui ne trouve rien.
    assert.equal(blancSurVif(`<button className="text-white" style={{ background: "var(--candy-win)" }}>`).length, 1);
    assert.equal(
      blancSurVif(`<button className={choisi ? "text-white" : "bg-card"} style={{ ...(choisi ? { background: "var(--candy-p1)" } : {}) }}>`)
        .length,
      1,
    );
    // Le rose du second joueur, comme les trois autres.
    assert.equal(blancSurVif(`<span className="text-white" style={{ background: "var(--candy-p2)" }}>`).length, 1);
  });

  it("laisse passer l'encre, et les variantes qui ne sont pas des aplats", () => {
    assert.equal(blancSurVif(`<button className="text-[var(--candy-ink)]" style={{ background: "var(--candy-win)" }}>`).length, 0);
    assert.equal(blancSurVif(`<span className="text-white" style={{ borderColor: "var(--candy-win-deep)" }}>`).length, 0);
  });
});

describe("pourquoi l'encre, et pas le blanc", () => {
  it("les aplats vifs du test sont bien ceux de la feuille de style", () => {
    // Si une couleur change dans globals.css sans changer ici, les calculs du
    // dessous ne diraient plus rien du jeu.
    const css = readFileSync(join(RACINE, "app", "globals.css"), "utf8");
    for (const [nom, hex] of Object.entries(VIFS)) {
      assert.match(css, new RegExp(`${nom}:\\s*${hex};`, "i"), `${nom} n'a plus la valeur ${hex}`);
    }
    for (const hex of ENCRES) assert.match(css, new RegExp(`--candy-ink:\\s*${hex};`, "i"));
  });

  it("le blanc échoue sur chaque aplat vif, l'encre y tient dans les deux thèmes", () => {
    for (const [nom, fond] of Object.entries(VIFS)) {
      assert.ok(contraste("#ffffff", fond) < 4.5, `le blanc sur ${nom} passerait : le test serait à revoir`);
      for (const encre of ENCRES) {
        assert.ok(contraste(encre, fond) >= 4.5, `l'encre ${encre} sur ${nom} : ${contraste(encre, fond).toFixed(2)}:1`);
      }
    }
  });
});
