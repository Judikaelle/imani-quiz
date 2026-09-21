import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DuelResultRow } from "@/lib/duel/queries";
import type { MacaronDef } from "@/lib/reveal/reglage";
import { REGLAGE_DEFAUT } from "@/lib/reveal/reglage";
import { CAHIER_MIN_PX, grappeDeGommettes, lignesDuCahier } from "./cahier";

/** Une question jouée, réduite à ce que le cahier lit. */
const question = (n: number, opts: Partial<DuelResultRow> = {}): DuelResultRow =>
  ({
    question: { id: `q${n}`, question: `Question ${n}`, answer: "oui", choices: [] },
    hostCorrect: true,
    guestCorrect: false,
    hostMs: 3000,
    guestMs: 4000,
    hostPoints: 10,
    guestPoints: 0,
    hostTotal: n * 10,
    guestTotal: 0,
    hostBreakdown: null,
    guestBreakdown: null,
    hostConfidence: "high",
    guestConfidence: "low",
    hostChoice: "oui",
    guestChoice: "non",
    ...opts,
  }) as unknown as DuelResultRow;

const faits = (index: number, opts: { ecrite?: boolean; results?: DuelResultRow[]; defs?: MacaronDef[] } = {}) => ({
  results: opts.results ?? [question(1), question(2), question(3), question(4), question(5)],
  index,
  isHost: true,
  cote: "mien" as const,
  ligneEnCoursEcrite: opts.ecrite ?? false,
  defs: opts.defs ?? REGLAGE_DEFAUT.macarons,
  zonePx: 96,
  gommettePx: 24,
});

describe("le cahier du joueur — ce qu'il a le droit de lire", () => {
  it("ne dit rien des questions qui n'ont pas encore été jouées", () => {
    // L'invariant de tout le fichier. Une ligne d'après qui porterait déjà sa
    // mise ou sa coche annoncerait le duel avant qu'il ne se joue.
    const lignes = lignesDuCahier(faits(2));
    for (const ligne of lignes.slice(3)) {
      assert.equal(ligne.ecrite, false, `la ligne ${ligne.rang} s'écrit trop tôt`);
      assert.equal(ligne.mise, null);
      assert.equal(ligne.juste, null);
      assert.deepEqual(ligne.gommettes, []);
    }
  });

  it("garde la ligne en cours vierge tant que la question n'est pas réglée", () => {
    // Le choix de Pierre : la feuille écrit APRÈS, pour que le regard reste au
    // milieu. Pendant la question, la ligne ne porte que son numéro.
    const pendant = lignesDuCahier(faits(2))[2];
    assert.equal(pendant.enCours, true);
    assert.equal(pendant.ecrite, false);
    assert.equal(pendant.mise, null);

    const apres = lignesDuCahier(faits(2, { ecrite: true }))[2];
    assert.equal(apres.enCours, true);
    assert.equal(apres.ecrite, true);
    assert.equal(apres.mise, "😎", "la certitude annoncée doit paraître une fois la question réglée");
    assert.equal(apres.juste, true);
  });

  it("écrit les questions passées, mise et verdict", () => {
    const lignes = lignesDuCahier(faits(3));
    assert.deepEqual(
      lignes.slice(0, 3).map((l) => [l.rang, l.ecrite, l.mise, l.juste]),
      [
        [1, true, "😎", true],
        [2, true, "😎", true],
        [3, true, "😎", true],
      ],
    );
  });

  it("écrit une question muette sans lui inventer de mise", () => {
    const results = [question(1), question(2, { hostCorrect: null, hostConfidence: null, hostMs: null })];
    const ligne = lignesDuCahier(faits(1, { ecrite: true, results }))[1];
    assert.equal(ligne.ecrite, true, "la question a bien été posée");
    assert.equal(ligne.mise, null);
    assert.equal(ligne.juste, null);
  });

  it("lit le bon côté", () => {
    const sien = lignesDuCahier({ ...faits(2), cote: "sien" })[0];
    assert.equal(sien.mise, "🎲", "la feuille d'en face porte la mise d'en face");
    assert.equal(sien.juste, false);
  });
});

describe("l'empilement des gommettes", () => {
  it("pose la dernière à fleur du bord, les autres décalées vers le haut-gauche", () => {
    const grappe = grappeDeGommettes(3, 96, 24);
    assert.deepEqual(grappe.map((g) => g.dy), [-8, -4, 0]);
    assert.ok(grappe[0].dx < grappe[1].dx && grappe[1].dx < grappe[2].dx);
    assert.equal(grappe[2].dx, 0, "la dernière posée est entière et au bord");
  });

  it("ne tire jamais au hasard : deux appels donnent la même image", () => {
    // Le projecteur se rejoue, se met en pause, revient en arrière — une
    // inclinaison tirée donnerait une grappe différente à chaque image.
    assert.deepEqual(grappeDeGommettes(4, 96, 24), grappeDeGommettes(4, 96, 24));
  });

  it("resserre l'empilement plutôt que de déborder de la zone", () => {
    const large = grappeDeGommettes(5, 200, 24);
    const etroite = grappeDeGommettes(5, 60, 24);
    assert.ok(Math.abs(etroite[0].dx) < Math.abs(large[0].dx));
    assert.ok(Math.abs(etroite[0].dx) <= 60 - 24, "la grappe déborde de sa zone");
  });

  it("gère une gommette seule, et aucune", () => {
    assert.deepEqual(grappeDeGommettes(1, 96, 24), [{ dx: 0, dy: 0, rotation: 5 }]);
    assert.deepEqual(grappeDeGommettes(0, 96, 24), []);
  });
});

describe("le seuil de la feuille", () => {
  it("laisse les petits écrans tranquilles", () => {
    // À 1280 la bande fait 128 px, à 1366 elle en fait 171 : une feuille qui y
    // tiendrait ne se lirait plus. Le compte des justes, lui, est au tableau
    // des scores et vaut à toutes les largeurs.
    assert.ok(CAHIER_MIN_PX > 1280);
  });
});
