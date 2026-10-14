import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DUREE_DE_REVELATION_MS, PASSAGE_D_ENTREE_MS, TEMPS_DE_SORTIE_MS } from "@/lib/multi/royale";
import {
  AVANCE_DE_SORTIE_MAX_MS,
  departDeRevelation,
  departDuVoletDEntree,
  passageDEntree,
  passageDeSortie,
  type ProfilDePassage,
  revelationEnCours,
  TENUE_MAX_MS,
  VOLET_D_ENTREE,
  VOLET_DE_SORTIE,
} from "./passages";

/**
 * Un volet d'entrée, pour éprouver la mécanique du passage : celui de l'écran
 * est réduit à zéro depuis le 14 octobre 2026 (`VOLET_D_ENTREE`), mais la
 * mécanique — partir juste à temps, tenir jusqu'à la charge, renoncer — reste
 * celle de tout passage, et se vérifie sur un volet qui a de la durée. Ce
 * sont les temps du volet vertical d'avant.
 */
const ENTREE: ProfilDePassage = { fermeMs: 380, tientMs: 200, ouvreMs: 420 };
const SORTIE = VOLET_DE_SORTIE;
const total = (p: ProfilDePassage) => p.fermeMs + p.tientMs + p.ouvreMs;

describe("les durées des volets", () => {
  it("le volet de sortie tient en une seconde : Pierre trouvait la transition trop longue", () => {
    // 3,6 s dans les maquettes du 29 septembre 2026, 1,6 s ensuite, une
    // seconde depuis le 10 octobre.
    assert.equal(total(SORTIE), 1_000);
  });

  it("l'entrée n'a plus de volet, et ce qui en reste tient dans la réserve du serveur", () => {
    // Pierre, le 14 octobre 2026 : plus de volet jaune entre la question et
    // la trappe. La révélation ne part qu'une fois le passage rouvert, donc
    // sa durée entière doit tenir dans la réserve — elle tient à zéro.
    assert.equal(total(VOLET_D_ENTREE), 0);
    assert.ok(total(VOLET_D_ENTREE) <= PASSAGE_D_ENTREE_MS);
  });

  it("sans volet, la révélation part à l'arrivée de la charge, et rien ne se peint", () => {
    const depart = departDuVoletDEntree(VOLET_D_ENTREE, 2_700);
    // En attendant la charge : la question figée, aucun volet à l'écran
    // n'est demandé — l'écran ne peint plus que le volet de sortie.
    const attente = passageDEntree(VOLET_D_ENTREE, 2_000, null, depart);
    assert.equal(attente.basculee, false);
    // À l'arrivée : bascule, et départ de la révélation, au même instant.
    const arrivee = passageDEntree(VOLET_D_ENTREE, 2_750, 2_750, depart);
    assert.equal(arrivee.basculee, true);
    assert.equal(arrivee.basculeMs, 2_750);
    assert.equal(departDeRevelation(arrivee), 2_750);
  });
});

describe("le départ du volet d'entrée — juste à temps", () => {
  it("part au chrono chez qui demande la charge tout de suite", () => {
    assert.equal(departDuVoletDEntree(ENTREE, 0), 0);
    assert.equal(departDuVoletDEntree(ENTREE, 300), 0);
  });

  it("part plus tard chez qui la demande plus tard, pour être fermé à cet instant", () => {
    // Il partait au chrono et tenait fermé jusqu'à 2,7 s chez qui demandait
    // en dernier : la transition semblait ne jamais finir.
    const depart = departDuVoletDEntree(ENTREE, 2_700);
    assert.equal(depart + ENTREE.fermeMs + ENTREE.tientMs, 2_700);
    assert.equal(passageDEntree(ENTREE, depart - 1, null, depart).phase, null, "le volet couvre déjà la question figée");
    assert.equal(passageDEntree(ENTREE, depart, null, depart).phase, "ferme");
  });

  it("ne tient plus fermé que le temps du réseau", () => {
    const depart = departDuVoletDEntree(ENTREE, 2_700);
    const e = passageDEntree(ENTREE, 2_750, 2_750, depart);
    assert.equal(e.basculee, true);
    assert.equal(e.basculeMs, 2_750);
    assert.equal(e.ouvertMs, 2_750 + ENTREE.ouvreMs);
  });

  it("part aussitôt quand la charge arrive plus tôt que prévu", () => {
    const depart = departDuVoletDEntree(ENTREE, 2_700);
    const e = passageDEntree(ENTREE, 900, 900, depart);
    assert.equal(e.phase, "ferme");
    assert.equal(e.depuisPhaseMs, 0);
    assert.equal(passageDEntree(ENTREE, 900 + ENTREE.fermeMs + ENTREE.tientMs, 900, depart).basculeMs, 900 + ENTREE.fermeMs + ENTREE.tientMs);
  });
});

describe("le passage d'entrée — du chrono vers la bonne réponse", () => {
  it("ne montre rien tant que le chrono court", () => {
    assert.equal(passageDEntree(ENTREE, -1, null).phase, null);
  });

  it("part AU chrono, et non avant : il ne couvre plus la fin de la question", () => {
    // Le voile d'avant était centré sur la fin du chrono et en mangeait la
    // dernière seconde et demie.
    const e = passageDEntree(ENTREE, 0, null);
    assert.equal(e.phase, "ferme");
    assert.equal(e.depuisPhaseMs, 0);
  });

  it("tient fermé tant que la charge n'est pas arrivée", () => {
    const e = passageDEntree(ENTREE, 3_000, null);
    assert.equal(e.phase, "tient");
    assert.equal(e.basculee, false);
    assert.equal(e.basculeMs, null);
  });

  it("bascule à la fin du temps tenu quand la charge est déjà là", () => {
    // La charge arrive à 500 ms, pendant la fermeture : on attend que le
    // rideau soit fermé et ait tenu son temps.
    const bascule = ENTREE.fermeMs + ENTREE.tientMs;
    assert.ok(bascule > 500, "la charge doit arriver pendant la fermeture");
    const avant = passageDEntree(ENTREE, bascule - 1, 500);
    assert.equal(avant.basculee, false);
    const apres = passageDEntree(ENTREE, bascule, 500);
    assert.equal(apres.basculee, true);
    assert.equal(apres.phase, "ouvre");
    assert.equal(apres.basculeMs, bascule);
  });

  it("bascule à l'arrivée quand la charge arrive après la fermeture", () => {
    const e = passageDEntree(ENTREE, 2_700, 2_700);
    assert.equal(e.basculee, true);
    assert.equal(e.phase, "ouvre");
    assert.equal(e.depuisPhaseMs, 0);
    assert.equal(e.basculeMs, 2_700);
  });

  it("disparaît une fois rouvert", () => {
    assert.equal(passageDEntree(ENTREE, total(ENTREE), 500).phase, null);
    assert.equal(passageDEntree(ENTREE, total(ENTREE) - 1, 500).phase, "ouvre");
  });

  it("se rouvre sur la question figée plutôt que de cacher l'écran pour de bon", () => {
    const abandon = ENTREE.fermeMs + ENTREE.tientMs + TENUE_MAX_MS;
    const e = passageDEntree(ENTREE, abandon + 10, null);
    assert.equal(e.phase, "ouvre");
    assert.equal(e.basculee, false);
  });

  it("bascule sans passage une charge arrivée après l'abandon", () => {
    const abandon = ENTREE.fermeMs + ENTREE.tientMs + TENUE_MAX_MS;
    const tard = abandon + ENTREE.ouvreMs + 5_000;
    const e = passageDEntree(ENTREE, tard, tard);
    assert.equal(e.phase, null);
    assert.equal(e.basculee, true);
    assert.equal(e.basculeMs, tard);
  });

});

describe("la révélation, lancée une fois l'écran découvert", () => {
  const BASCULE = ENTREE.fermeMs + ENTREE.tientMs;
  const OUVERT = BASCULE + ENTREE.ouvreMs;

  it("se montre sous le passage qui se rouvre, et pas avant", () => {
    const e = passageDEntree(ENTREE, BASCULE - 1, 500);
    assert.equal(revelationEnCours(e, BASCULE - 1, DUREE_DE_REVELATION_MS), false, "révélée sous le rideau fermé");
    const f = passageDEntree(ENTREE, BASCULE, 500);
    assert.equal(revelationEnCours(f, BASCULE, DUREE_DE_REVELATION_MS), true);
  });

  it("ne DÉMARRE qu'une fois le passage entièrement rouvert", () => {
    // Elle partait à la bascule, au début de la réouverture : la roulette
    // tournait déjà sous le voile qui remontait, et on en ratait le début —
    // « il commence une seconde avant la fin du voile ».
    assert.equal(departDeRevelation(passageDEntree(ENTREE, BASCULE, 500)), OUVERT);
    assert.equal(passageDEntree(ENTREE, OUVERT - 1, 500).phase, "ouvre", "le passage court encore");
    assert.equal(passageDEntree(ENTREE, OUVERT, 500).phase, null, "le passage est fini au départ");
  });

  it("attend l'arrivée d'une charge en retard, puis la réouverture", () => {
    assert.equal(departDeRevelation(passageDEntree(ENTREE, 2_700, 2_700)), 2_700 + ENTREE.ouvreMs);
  });

  it("attend la fin de la réouverture quand la charge tombe pendant qu'il se rouvre de lui-même", () => {
    // Passé l'abandon, le passage se rouvre sur la question figée ; une charge
    // qui tombe pendant cette réouverture lançait la roue sous lui.
    const abandon = ENTREE.fermeMs + ENTREE.tientMs + TENUE_MAX_MS;
    assert.equal(departDeRevelation(passageDEntree(ENTREE, abandon + 10, abandon + 10)), abandon + ENTREE.ouvreMs);
  });

  it("part aussitôt quand il n'y a plus de passage à attendre", () => {
    const abandon = ENTREE.fermeMs + ENTREE.tientMs + TENUE_MAX_MS;
    const tard = abandon + ENTREE.ouvreMs + 5_000;
    assert.equal(departDeRevelation(passageDEntree(ENTREE, tard, tard)), tard);
  });

  it("dure DUREE_DE_REVELATION_MS après son départ", () => {
    const fin = OUVERT + DUREE_DE_REVELATION_MS;
    assert.equal(revelationEnCours(passageDEntree(ENTREE, fin - 1, 500), fin - 1, DUREE_DE_REVELATION_MS), true);
    assert.equal(revelationEnCours(passageDEntree(ENTREE, fin, 500), fin, DUREE_DE_REVELATION_MS), false);
  });

  it("n'a pas lieu sans charge", () => {
    assert.equal(revelationEnCours(passageDEntree(ENTREE, 4_000, null), 4_000, DUREE_DE_REVELATION_MS), false);
  });
});

describe("le passage de sortie — de la trappe vers la question suivante", () => {
  it("est ENTIÈREMENT rouvert quand la question commence", () => {
    // Il était centré sur la fin de la grille d'alors : la question arrivait sous le
    // voile, et sa lecture — l'énoncé qui s'écrit — courait pendant la
    // seconde et demie où le voile remontait encore.
    assert.equal(passageDeSortie(SORTIE, 0).phase, null, "le volet court encore quand la question commence");
    assert.equal(passageDeSortie(SORTIE, -1).phase, "ouvre", "le volet n'est pas en train de se rouvrir juste avant");
    assert.equal(passageDeSortie(SORTIE, 0).ouvertMs, 0);
  });

  it("bascule sous le passage fermé, au début de sa réouverture", () => {
    const e = passageDeSortie(SORTIE, -SORTIE.ouvreMs - 1);
    assert.equal(e.phase, "tient", "le volet n'est pas fermé à la bascule");
    assert.equal(e.basculee, false);
    assert.equal(passageDeSortie(SORTIE, -SORTIE.ouvreMs).basculee, true);
    assert.equal(passageDeSortie(SORTIE, -SORTIE.ouvreMs).basculeMs, -SORTIE.ouvreMs);
  });

  it("commence à se fermer une durée entière avant la question", () => {
    assert.equal(passageDeSortie(SORTIE, -total(SORTIE) - 1).phase, null);
    assert.equal(passageDeSortie(SORTIE, -total(SORTIE)).phase, "ferme");
  });

  it("tient entier dans le temps que le serveur laisse après la trappe", () => {
    // Sans cette marge, le passage partirait avant la fin de la trappe chez
    // qui la reçoit à l'heure.
    assert.ok(
      TEMPS_DE_SORTIE_MS >= AVANCE_DE_SORTIE_MAX_MS,
      `sortie ${TEMPS_DE_SORTIE_MS} < avance ${AVANCE_DE_SORTIE_MAX_MS}`,
    );
  });
});
