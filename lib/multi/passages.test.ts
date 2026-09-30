import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SALUT_MS } from "@/lib/multi/royale-scene";
import { DUREE_DE_REVELATION_MS, PASSAGE_D_ENTREE_MS, REPOS_APRES_BALAYAGE_MS } from "@/lib/multi/royale";
import {
  AVANCE_DE_SORTIE_MAX_MS,
  departDeRevelation,
  type PassageId,
  passageDEntree,
  passageDeSortie,
  PROFILS_DE_PASSAGE,
  revelationEnCours,
  TENUE_MAX_MS,
} from "./passages";

const RIDEAU = PROFILS_DE_PASSAGE.rideau;
const TOUS = Object.keys(PROFILS_DE_PASSAGE) as PassageId[];

const total = (id: PassageId) => {
  const p = PROFILS_DE_PASSAGE[id];
  return p.fermeMs + p.tientMs + p.ouvreMs;
};

describe("les durées des passages", () => {
  it("raccourcit le voile de deux secondes : 1,6 s au lieu de 3,6 s", () => {
    // Demandé le 30 septembre 2026 : le voile des maquettes durait 3,6 s, et
    // il se jouait deux fois par question.
    assert.equal(total("voile"), 1_600);
  });

  it("ne laisse aucun autre passage plus long que le voile", () => {
    // La réserve du serveur est commune à la table : un seul passage plus long
    // allongerait chaque question pour tout le monde, voile compris.
    for (const id of TOUS) assert.ok(total(id) <= total("voile"), `${id} dure ${total(id)} ms`);
  });

  it("tient ENTIER dans la réserve du serveur, quel que soit le passage choisi", () => {
    // La réserve est commune à toute la table, le passage est choisi par
    // appareil. La révélation ne part qu'une fois le passage entièrement
    // rouvert : c'est donc sa durée entière — fermeture, tenue ET réouverture —
    // qui doit y tenir, sans quoi la révélation mordrait sur la grille.
    for (const id of TOUS) {
      assert.ok(total(id) <= PASSAGE_D_ENTREE_MS, `${id} ne tient pas dans la réserve`);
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
    // rideau soit fermé et ait tenu son temps.
    const bascule = RIDEAU.fermeMs + RIDEAU.tientMs;
    assert.ok(bascule > 500, "la charge doit arriver pendant la fermeture");
    const avant = passageDEntree(RIDEAU, bascule - 1, 500);
    assert.equal(avant.basculee, false);
    const apres = passageDEntree(RIDEAU, bascule, 500);
    assert.equal(apres.basculee, true);
    assert.equal(apres.phase, "ouvre");
    assert.equal(apres.basculeMs, bascule);
  });

  it("bascule à l'arrivée quand la charge arrive après la fermeture", () => {
    const e = passageDEntree(RIDEAU, 2_700, 2_700);
    assert.equal(e.basculee, true);
    assert.equal(e.phase, "ouvre");
    assert.equal(e.depuisPhaseMs, 0);
    assert.equal(e.basculeMs, 2_700);
  });

  it("disparaît une fois rouvert", () => {
    assert.equal(passageDEntree(RIDEAU, total("rideau"), 500).phase, null);
    assert.equal(passageDEntree(RIDEAU, total("rideau") - 1, 500).phase, "ouvre");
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

describe("la révélation, lancée une fois l'écran découvert", () => {
  const BASCULE = RIDEAU.fermeMs + RIDEAU.tientMs;
  const OUVERT = BASCULE + RIDEAU.ouvreMs;

  it("se montre sous le passage qui se rouvre, et pas avant", () => {
    const e = passageDEntree(RIDEAU, BASCULE - 1, 500);
    assert.equal(revelationEnCours(e, BASCULE - 1, DUREE_DE_REVELATION_MS), false, "révélée sous le rideau fermé");
    const f = passageDEntree(RIDEAU, BASCULE, 500);
    assert.equal(revelationEnCours(f, BASCULE, DUREE_DE_REVELATION_MS), true);
  });

  it("ne DÉMARRE qu'une fois le passage entièrement rouvert", () => {
    // Elle partait à la bascule, au début de la réouverture : la roulette
    // tournait déjà sous le voile qui remontait, et on en ratait le début —
    // « il commence une seconde avant la fin du voile ».
    assert.equal(departDeRevelation(passageDEntree(RIDEAU, BASCULE, 500)), OUVERT);
    assert.equal(passageDEntree(RIDEAU, OUVERT - 1, 500).phase, "ouvre", "le passage court encore");
    assert.equal(passageDEntree(RIDEAU, OUVERT, 500).phase, null, "le passage est fini au départ");
  });

  it("attend l'arrivée d'une charge en retard, puis la réouverture", () => {
    assert.equal(departDeRevelation(passageDEntree(RIDEAU, 2_700, 2_700)), 2_700 + RIDEAU.ouvreMs);
  });

  it("attend la fin de la réouverture quand la charge tombe pendant qu'il se rouvre de lui-même", () => {
    // Passé l'abandon, le passage se rouvre sur la question figée ; une charge
    // qui tombe pendant cette réouverture lançait la roue sous lui.
    const abandon = RIDEAU.fermeMs + RIDEAU.tientMs + TENUE_MAX_MS;
    assert.equal(departDeRevelation(passageDEntree(RIDEAU, abandon + 10, abandon + 10)), abandon + RIDEAU.ouvreMs);
  });

  it("part aussitôt quand il n'y a plus de passage à attendre", () => {
    const abandon = RIDEAU.fermeMs + RIDEAU.tientMs + TENUE_MAX_MS;
    const tard = abandon + RIDEAU.ouvreMs + 5_000;
    assert.equal(departDeRevelation(passageDEntree(RIDEAU, tard, tard)), tard);
  });

  it("dure DUREE_DE_REVELATION_MS après son départ", () => {
    const fin = OUVERT + DUREE_DE_REVELATION_MS;
    assert.equal(revelationEnCours(passageDEntree(RIDEAU, fin - 1, 500), fin - 1, DUREE_DE_REVELATION_MS), true);
    assert.equal(revelationEnCours(passageDEntree(RIDEAU, fin, 500), fin, DUREE_DE_REVELATION_MS), false);
  });

  it("n'a pas lieu sans charge", () => {
    assert.equal(revelationEnCours(passageDEntree(RIDEAU, 4_000, null), 4_000, DUREE_DE_REVELATION_MS), false);
  });
});

describe("le passage de sortie — de la grille vers la question suivante", () => {
  it("est ENTIÈREMENT rouvert quand la question commence", () => {
    // Il était centré sur la fin de la grille : la question arrivait sous le
    // voile, et sa lecture — l'énoncé qui s'écrit — courait pendant la
    // seconde et demie où le voile remontait encore.
    for (const id of TOUS) {
      const p = PROFILS_DE_PASSAGE[id];
      assert.equal(passageDeSortie(p, 0).phase, null, `${id} court encore quand la question commence`);
      assert.equal(passageDeSortie(p, -1).phase, "ouvre", `${id} n'est pas en train de se rouvrir juste avant`);
      assert.equal(passageDeSortie(p, 0).ouvertMs, 0);
    }
  });

  it("bascule sous le passage fermé, au début de sa réouverture", () => {
    for (const id of TOUS.filter((i) => i !== "travelling")) {
      const p = PROFILS_DE_PASSAGE[id];
      const e = passageDeSortie(p, -p.ouvreMs - 1);
      assert.equal(e.phase, "tient", `${id} n'est pas fermé à la bascule`);
      assert.equal(e.basculee, false);
      assert.equal(passageDeSortie(p, -p.ouvreMs).basculee, true);
      assert.equal(passageDeSortie(p, -p.ouvreMs).basculeMs, -p.ouvreMs);
    }
  });

  it("commence à se fermer une durée entière avant la fin de la grille", () => {
    assert.equal(passageDeSortie(RIDEAU, -total("rideau") - 1).phase, null);
    assert.equal(passageDeSortie(RIDEAU, -total("rideau")).phase, "ferme");
  });

  it("fond au travelling juste avant la question", () => {
    const t = PROFILS_DE_PASSAGE.travelling;
    assert.equal(passageDeSortie(t, -t.ouvreMs - 1).phase, null);
    assert.equal(passageDeSortie(t, -t.ouvreMs).phase, "ouvre");
    assert.equal(passageDeSortie(t, -1).phase, "ouvre");
  });

  it("laisse le salut des survivantes finir avant de fermer", () => {
    // Le repos porte le salut puis le passage entier : sans cette marge, le
    // rideau tomberait sur la promotion des figures.
    assert.ok(
      REPOS_APRES_BALAYAGE_MS >= SALUT_MS + AVANCE_DE_SORTIE_MAX_MS,
      `repos ${REPOS_APRES_BALAYAGE_MS} < salut ${SALUT_MS} + avance ${AVANCE_DE_SORTIE_MAX_MS}`,
    );
  });
});
