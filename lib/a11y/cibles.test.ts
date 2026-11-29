import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, it } from "node:test";

/**
 * Les cibles du son, à la souris qui tremble ou au doigt.
 *
 * L'audit du 20 novembre 2026 les a trouvées trop petites : les curseurs de
 * volume — la barre système, Musique et Bruitages dans les Options — n'avaient
 * qu'une boîte de 6 px de haut (`h-1.5`), et le clic ne prenait que dans cette
 * bande ; le bouton « Couper le son » n'était que son icône de 18 px, quand
 * ses voisins de la barre font 40 × 40. L'intitulé des curseurs des Options
 * était un <span>, qui ne transmet pas le clic.
 *
 * Un curseur natif garde sa piste fine quelle que soit la hauteur de sa
 * boîte : l'agrandir ne change rien à l'œil, et tout à la main. Ce garde lit
 * les sources, faute de navigateur dans les tests unitaires ; ce qu'il ne
 * voit pas — la piste reste-t-elle fine, en Chromium comme en Firefox —
 * se regarde.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const lire = (chemin: string) => readFileSync(join(RACINE, chemin), "utf8");

/** WCAG 2.5.8 (AA) demande 24 px ; 2.5.5 (AAA) en demande 44. */
const MINIMUM_PX = 24;

function fichiers(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fichiers(join(dossier, e.name)) : e.name.endsWith(".tsx") ? [join(dossier, e.name)] : [],
  );
}

/** Les balises ouvrantes `<input … type="range" … />` d'une source. */
function curseurs(source: string): string[] {
  const trouves: string[] = [];
  let i = source.indexOf('type="range"');
  while (i !== -1) {
    const debut = source.lastIndexOf("<input", i);
    const fin = source.indexOf("/>", i);
    trouves.push(source.slice(debut, fin + 2));
    i = source.indexOf('type="range"', i + 1);
  }
  return trouves;
}

/** La hauteur que les classes Tailwind donnent à un élément, en pixels — `h-6`, `size-10`, `h-[30px]`. */
function hauteurPx(balise: string): number | null {
  const classes = /className="([^"]*)"/.exec(balise)?.[1] ?? "";
  const crochets = /(?:^|\s)(?:h|size)-\[(\d+(?:\.\d+)?)px\]/.exec(classes);
  if (crochets) return Number(crochets[1]);
  const echelle = /(?:^|\s)(?:h|size)-(\d+(?:\.\d+)?)(?:\s|$)/.exec(classes);
  return echelle ? Number(echelle[1]) * 4 : null;
}

describe("les curseurs de volume ont une vraie cible", () => {
  // Le mode debug en est exclu : outils de mise au point, que les joueurs
  // n'ouvrent pas.
  const sources = [...fichiers(join(RACINE, "components")), ...fichiers(join(RACINE, "app"))].filter(
    (f) => !f.includes(`${sep}debug${sep}`),
  );
  const tous = sources.flatMap((f) => curseurs(readFileSync(f, "utf8")).map((balise) => ({ f: f.slice(RACINE.length + 1), balise })));

  it("trouve les curseurs du jeu — sans quoi ce garde ne garderait rien", () => {
    const ou = new Set(tous.map((c) => c.f));
    assert.ok(ou.has(join("components", "ui", "system-bar.tsx")), "le volume général de la barre système");
    assert.ok(ou.has(join("components", "quiz", "options", "controles.tsx")), "les curseurs des Options");
  });

  it(`chacun a une boîte d'au moins ${MINIMUM_PX} px de haut`, () => {
    const fautifs = tous.filter((c) => (hauteurPx(c.balise) ?? 0) < MINIMUM_PX).map((c) => `${c.f} (${hauteurPx(c.balise) ?? "?"} px)`);
    assert.deepEqual(fautifs, [], "ces curseurs ne prennent le clic que dans une bande trop fine");
  });
});

describe("l'intitulé d'un curseur des Options transmet le clic", () => {
  it("c'est un <label htmlFor> relié au curseur, et non un <span>", () => {
    const source = lire("components/quiz/options/controles.tsx");
    const debut = source.indexOf("export function Slider(");
    const corps = source.slice(debut, source.indexOf("\n}\n", debut));
    const id = /<input[\s\S]*?\sid=\{(\w+)\}/.exec(corps)?.[1];
    assert.ok(id, "le curseur doit porter un id");
    assert.match(corps, new RegExp(`<label[^>]*htmlFor=\\{${id}\\}[^>]*>[\\s\\S]*?\\{label\\}[\\s\\S]*?</label>`), "l'intitulé doit être un <label> qui vise ce curseur");
  });
});

describe("le bouton « Couper le son » a la taille de ses voisins", () => {
  it("40 × 40, comme le plein écran et les options", () => {
    const source = lire("components/ui/system-bar.tsx");
    const i = source.indexOf("t.barre.couperLeSon");
    assert.notEqual(i, -1, "le bouton est introuvable");
    const balise = source.slice(source.lastIndexOf("<button", i), source.indexOf(">", i));
    assert.equal(hauteurPx(balise), 40, "le geste le plus urgent de la barre n'a pas la cible la plus petite");
    assert.match(balise, /size-10/, "large de 40 px aussi");
  });
});
