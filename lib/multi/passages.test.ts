import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SALUT_MS } from "@/lib/multi/royale-scene";
import { DUREE_DE_REVELATION_MS, PASSAGE_D_ENTREE_MS, REPOS_APRES_BALAYAGE_MS } from "@/lib/multi/royale";
import {
  AVANCE_DE_SORTIE_MAX_MS,
  type PassageId,
  passageDEntree,
  passageDeSortie,
  PROFILS_DE_PASSAGE,
  revelationEnCours,
  TENUE_MAX_MS,
} from "./passages";

const RIDEAU = PROFILS_DE_PASSAGE.rideau;
const TOUS = Object.keys(PROFILS_DE_PASSAGE) as PassageId[];

describe("les durées des passages, reprises des maquettes", () => {
  it("donne au voile 3,6 s, au rideau 3,4 s, à l'iris 2,6 s et au travelling 1,4 s", () => {
    const total = (id: PassageId) => {
      const p = PROFILS_DE_PASSAGE[id];
      return p.fermeMs + p.tientMs + p.ouvreMs;
    };
    assert.equal(total("voile"), 3_600);
    assert.equal(total("rideau"), 3_400);
    assert.equal(total("iris"), 2_600);
    assert.equal(total("travelling"), 1_400);
  });

  it("tient dans la réserve du serveur, quel que soit le passage choisi", () => {
    // La réserve est commune à toute la table, le passage est choisi par
    // appareil : la plus longue fermeture doit y tenir, sans quoi la
    // révélation de qui l'a choisie mordrait sur la grille.
    for (const id of TOUS) {
      const p = PROFILS_DE_PASSAGE[id];
      assert.ok(p.fermeMs + p.tientMs <= PASSAGE_D_ENTREE_MS, `${id} ne tient pas dans la réserve`);
    }
  });
});

describe("le passage d'entrée — du chrono vers la bonne réponse", () => {
  it("ne montre rien tant que le chrono court", () => {
    assert.equal(passageDEntree(RIDEAU, -1, null).phase, null);
  });

  it("part AU chrono, et non avant : il ne couvre plus la fin de la question", () => {
    // Le voile d'avant était centré sur la fin du chrono et en mangeait la
    // dernière seconde et demie.
    const e = passageDEntree(RIDEAU, 0, null);
    assert.equal(e.phase, "ferme");
    assert.equal(e.depuisPhaseMs, 0);
  });

  it("tient fermé tant que la charge n'est pas arrivée", () => {
    const e = passageDEntree(RIDEAU, 3_000, null);
    assert.equal(e.phase, "tient");
    assert.equal(e.basculee, false);
    assert.equal(e.basculeMs, null);
  });

  it("bascule à la fin du temps tenu quand la charge est déjà là", () => {
    // La charge arrive à 500 ms, pendant la fermeture : on attend que le
    // rideau soit fermé et ait tenu ses 400 ms.
    const avant = passageDEntree(RIDEAU, 1_799, 500);
    assert.equal(avant.basculee, false);
    const apres = passageDEntree(RIDEAU, 1_800, 500);
    assert.equal(apres.basculee, true);
    assert.equal(apres.phase, "ouvre");
    assert.equal(apres.basculeMs, 1_800);
  });

  it("bascule à l'arrivée quand la charge arrive après la fermeture", () => {
    const e = passageDEntree(RIDEAU, 2_700, 2_700);
    assert.equal(e.basculee, true);
    assert.equal(e.phase, "ouvre");
    assert.equal(e.depuisPhaseMs, 0);
    assert.equal(e.basculeMs, 2_700);
  });

  it("disparaît une fois rouvert", () => {
    assert.equal(passageDEntree(RIDEAU, 1_800 + RIDEAU.ouvreMs, 500).phase, null);
  });

  it("se rouvre sur la question figée plutôt que de cacher l'écran pour de bon", () => {
    const abandon = RIDEAU.fermeMs + RIDEAU.tientMs + TENUE_MAX_MS;
    const e = passageDEntree(RIDEAU, abandon + 10, null);
    assert.equal(e.phase, "ouvre");
    assert.equal(e.basculee, false);
  });

  it("bascule sans passage une charge arrivée après l'abandon", () => {
    const abandon = RIDEAU.fermeMs + RIDEAU.tientMs + TENUE_MAX_MS;
    const tard = abandon + RIDEAU.ouvreMs + 5_000;
    const e = passageDEntree(RIDEAU, tard, tard);
    assert.equal(e.phase, null);
    assert.equal(e.basculee, true);
    assert.equal(e.basculeMs, tard);
  });

  it("fond au travelling dès l'arrivée, sans rien fermer", () => {
    const t = PROFILS_DE_PASSAGE.travelling;
    const e = passageDEntree(t, 900, 900);
    assert.equal(e.basculee, true);
    assert.equal(e.phase, "ouvre");
  });
});

describe("la révélation, lancée par la réouverture", () => {
  it("part à la bascule et non à l'arrivée de la charge", () => {
    const e = passageDEntree(RIDEAU, 1_000, 500);
    assert.equal(revelationEnCours(e, 1_000, DUREE_DE_REVELATION_MS), false, "révélée sous le rideau fermé");
    const f = passageDEntree(RIDEAU, 1_800, 500);
    assert.equal(revelationEnCours(f, 1_800, DUREE_DE_REVELATION_MS), true);
  });

  it("dure DUREE_DE_REVELATION_MS après la bascule", () => {
    const fin = 1_800 + DUREE_DE_REVELATION_MS;
    assert.equal(revelationEnCours(passageDEntree(RIDEAU, fin - 1, 500), fin - 1, DUREE_DE_REVELATION_MS), true);
    assert.equal(revelationEnCours(passageDEntree(RIDEAU, fin, 500), fin, DUREE_DE_REVELATION_MS), false);
  });

  it("n'a pas lieu sans charge", () => {
    assert.equal(revelationEnCours(passageDEntree(RIDEAU, 4_000, null), 4_000, DUREE_DE_REVELATION_MS), false);
  });
});

describe("le passage de sortie — de la grille vers la question suivante", () => {
  it("est fermé à l'instant exact du changement d'écran", () => {
    for (const id of TOUS.filter((i) => i !== "travelling")) {
      const e = passageDeSortie(PROFILS_DE_PASSAGE[id], 0);
      assert.equal(e.phase, "tient", `${id} n'est pas fermé au changement`);
      assert.equal(e.basculee, true);
    }
  });

  it("commence à se fermer avant la fin de la grille, et se rouvre après", () => {
    assert.equal(passageDeSortie(RIDEAU, -1_601).phase, null);
    assert.equal(passageDeSortie(RIDEAU, -1_600).phase, "ferme");
    assert.equal(passageDeSortie(RIDEAU, 200).phase, "ouvre");
    assert.equal(passageDeSortie(RIDEAU, 1_800).phase, null);
  });

  it("fond au travelling à partir du changement", () => {
    const t = PROFILS_DE_PASSAGE.travelling;
    assert.equal(passageDeSortie(t, -1).phase, null);
    assert.equal(passageDeSortie(t, 0).phase, "ouvre");
    assert.equal(passageDeSortie(t, 1_399).phase, "ouvre");
  });

  it("laisse le salut des survivantes finir avant de fermer", () => {
    // Le repos porte le salut puis l'avance du passage : sans cette marge, le
    // rideau tomberait sur la promotion des figures.
    assert.ok(
      REPOS_APRES_BALAYAGE_MS >= SALUT_MS + AVANCE_DE_SORTIE_MAX_MS,
      `repos ${REPOS_APRES_BALAYAGE_MS} < salut ${SALUT_MS} + avance ${AVANCE_DE_SORTIE_MAX_MS}`,
    );
  });
});
