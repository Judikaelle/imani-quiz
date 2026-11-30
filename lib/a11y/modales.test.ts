import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";

/**
 * Les fenêtres modales tiennent ce qu'elles promettent.
 *
 * `aria-modal="true"` dit aux technologies d'assistance que rien n'existe
 * derrière. Deux fenêtres sur trois le disaient sans le tenir : la tabulation
 * ressortait vers la page du dessous — des propositions qu'on ne voit pas, un
 * « Lancer la partie » caché sous le voile. Et le tuto, rendu dans un écran en
 * `relative z-10`, laissait la barre système et les stickers passer par-dessus
 * son voile.
 *
 * Ce test lit les sources : il ne voit pas le focus bouger, seulement que le
 * piège est posé. Ce que fait le piège — faire entrer le focus, le ramener,
 * boucler — se joue dans lib/a11y/piege-a-focus.test.ts.
 */
const RACINE = join(import.meta.dirname, "..", "..");

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.tsx$/.test(nom) ? [chemin] : [];
  });
}

const MODALES = ["components", "app"]
  .flatMap((d) => sources(join(RACINE, d)))
  .filter((f) => readFileSync(f, "utf8").includes('aria-modal="true"'));
/**
 * Les fenêtres dispensées du portail, chemin exact et raison à l'appui — pas
 * de motif : chaque ajout se discute.
 *
 * La règle du portail tient à l'empilement : une modale rendue dans l'écran en
 * `relative z-10` laissait la barre système passer par-dessus son voile. Le
 * menu des langues vit dans la barre système elle-même, montée à la racine
 * (app/layout.tsx) et au-dessus des écrans ; un portail le détacherait du
 * drapeau sous lequel il s'ancre.
 */
const SANS_PORTAIL: Readonly<Record<string, string>> = {
  "components/i18n/menu-des-langues.tsx": "vit dans la barre système, montée à la racine, et s'ancre sous son drapeau",
};
const MISE_EN_PAGE = readFileSync(join(RACINE, "app", "layout.tsx"), "utf8");

describe("une fenêtre modale", () => {
  it("existe bien quelque part — sinon ce test ne regarde plus rien", () => {
    assert.ok(MODALES.length >= 3, MODALES.join(", "));
  });

  it("retient le focus et le rend en partant", () => {
    const sansPiege = MODALES.filter((f) => !readFileSync(f, "utf8").includes("usePiegeAFocus(")).map((f) => relative(RACINE, f));
    assert.deepEqual(sansPiege, []);
  });

  it("passe par un portail, sauf si elle est montée à la racine", () => {
    // Montée ailleurs, elle hérite du contexte d'empilement de son écran, et
    // son z-index ne vaut que dedans.
    const enferme = MODALES.filter((f) => {
      const chemin = relative(RACINE, f).replace(/\.tsx$/, "");
      const alaRacine = MISE_EN_PAGE.includes(`"@/${chemin}"`);
      if (`${chemin}.tsx` in SANS_PORTAIL) return false;
      return !alaRacine && !readFileSync(f, "utf8").includes("createPortal(");
    }).map((f) => relative(RACINE, f));
    assert.deepEqual(enferme, []);
  });
});

describe("la variante dark:", () => {
  it("ne vaut pas sur un fond clair", () => {
    // <html> porte `dark` en dur : la variante qui la lisait posait ses
    // couleurs pâles sur Guimauve, Papier et Ciel.
    const css = readFileSync(join(RACINE, "app", "globals.css"), "utf8");
    const variante = /@custom-variant dark \(([^;]+)\);/.exec(css)?.[1] ?? "";
    assert.match(variante, /data-ton="clair"/, `variante : ${variante}`);
    assert.doesNotMatch(variante, /\.dark\b/, `variante : ${variante}`);
  });
});

/**
 * Les balises ouvrantes d'une source, lues jusqu'au premier `>` hors
 * accolades : une balise JSX peut contenir un gestionnaire de clic.
 */
function balises(source: string): string[] {
  const trouvees: string[] = [];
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
    trouvees.push(source.slice(i, j + 1));
  }
  return trouvees;
}

describe("une fenêtre qui demande confirmation", () => {
  it("fait entrer la manette par le choix sûr, celui qui a déjà le focus", () => {
    // « Quitter la partie ? » posait autoFocus sur « Continuer à jouer », mais
    // sans data-gamepad-default : la manette, faute de cible déclarée, entrait
    // par le premier bouton — « Quitter ». Le A que la fenêtre devait
    // absorber abandonnait la partie, et fermait le salon pour un hôte. Relevé
    // par l'audit du 14 novembre 2026. L'atelier des figures faisait déjà juste.
    const fautives = MODALES.filter((f) => readFileSync(f, "utf8").includes('role="alertdialog"'))
      .filter((f) => !balises(readFileSync(f, "utf8")).some((b) => /\bautoFocus\b/.test(b) && /data-gamepad-default/.test(b)))
      .map((f) => relative(RACINE, f));
    assert.deepEqual(fautives, []);
  });

  it("précède la déconnexion", () => {
    // « Se déconnecter » partait au premier A, vers un écran de connexion que
    // la manette ne sait pas remplir. Audit d'accessibilité du 20 novembre 2026.
    const appels = ["components", "app"]
      .flatMap((d) => sources(join(RACINE, d)))
      .filter((f) => /\blogout\(\)/.test(readFileSync(f, "utf8")));
    assert.ok(appels.length >= 1, "plus aucun appel à logout() : ce test ne regarde plus rien");
    const sansConfirmation = appels.filter((f) => !readFileSync(f, "utf8").includes('role="alertdialog"')).map((f) => relative(RACINE, f));
    assert.deepEqual(sansConfirmation, []);
  });

  it("le lit dans une balise multiligne, gestionnaire de clic compris", () => {
    // Sans ce contre-exemple, le test du dessus passerait avec un lecteur de
    // balises qui ne trouve rien.
    const b = balises(`<button\n  autoFocus\n  data-gamepad-default=""\n  onClick={() => { a(); }}\n>`);
    assert.equal(b.length, 1);
    assert.ok(/\bautoFocus\b/.test(b[0]) && /data-gamepad-default/.test(b[0]));
  });
});

describe("une fenêtre déclarée", () => {
  const declarees = ["components", "app"]
    .flatMap((d) => sources(join(RACINE, d)))
    .filter((f) => /role="(alert)?dialog"/.test(readFileSync(f, "utf8")));

  it("existe bien quelque part — sinon ce test ne regarde plus rien", () => {
    assert.ok(declarees.length >= 5, declarees.join(", "));
  });

  it("se dit modale, et B la referme", () => {
    // Le menu des emotes portait role="dialog" sans aria-modal : la manette ne
    // le savait pas fenêtre. La croix en sortait, et B ouvrait « Quitter la
    // partie ? » par-dessus la bulle restée ouverte. Audit d'accessibilité du
    // 20 novembre 2026.
    const fautives = declarees
      .filter((f) => {
        const source = readFileSync(f, "utf8");
        const sansModal = balises(source).some((b) => /role="(alert)?dialog"/.test(b) && !b.includes('aria-modal="true"'));
        return sansModal || !source.includes('"duel:fermer"');
      })
      .map((f) => relative(RACINE, f));
    assert.deepEqual(fautives, []);
  });
});
