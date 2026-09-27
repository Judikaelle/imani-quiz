import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DELAI_NORMAL_MS } from "@/lib/reseau/sondage";
import {
  AVANCE_DU_MENEUR_MS,
  CADENCE_DU_BALAYAGE_MS,
  CADENCE_DU_SALON_MS,
  dureeDuBalayage,
  estElimine,
  fautRallonger,
  gigueDeCharniere,
  GIGUE_DE_CHARNIERE_MS,
  MARGE_DE_CHARNIERE_MS,
  MARGE_ROYALE,
  perdentUneVie,
  prochainDelaiDeRoyale,
  questionCloseRoyale,
  royaleTerminee,
  survivants,
  vainqueursRoyale,
} from "./royale";

describe("qui perd une vie", () => {
  it("épargne qui a répondu juste", () => {
    assert.deepEqual(perdentUneVie(["a"], [{ username: "a", correct: true }]), []);
  });

  it("prend une vie à qui a répondu faux", () => {
    assert.deepEqual(perdentUneVie(["a"], [{ username: "a", correct: false }]), ["a"]);
  });

  it("prend une vie à qui n'a pas répondu du tout", () => {
    // Le muet, c'est l'absence de ligne : rien à inventer côté détection.
    assert.deepEqual(perdentUneVie(["a"], []), ["a"]);
  });

  it("ne regarde que les actifs — un joueur parti ne perd rien", () => {
    // `actifs` est construit par l'appelant et exclut déjà les partis et les
    // éliminés ; la règle ne doit pas les rattraper par la liste des réponses.
    assert.deepEqual(perdentUneVie(["a"], [{ username: "parti", correct: false }]), ["a"]);
    assert.deepEqual(perdentUneVie([], [{ username: "parti", correct: false }]), []);
  });

  it("rend les perdants dans l'ordre des actifs, sans doublon", () => {
    const perdants = perdentUneVie(["a", "b", "c"], [{ username: "b", correct: true }]);
    assert.deepEqual(perdants, ["a", "c"]);
  });
});

const j = (username: string, vies: number, abandonne = false) => ({ username, vies, abandonne });

describe("qui est encore en lice", () => {
  it("garde qui a au moins une vie", () => {
    assert.deepEqual(survivants([j("a", 3), j("b", 1)]), ["a", "b"]);
  });

  it("écarte qui n'a plus de vie", () => {
    assert.deepEqual(survivants([j("a", 3), j("b", 0)]), ["a"]);
  });

  it("écarte aussi qui est parti, même avec des vies en réserve", () => {
    // Partir et être éliminé sont deux choses ; ni l'un ni l'autre ne survit.
    assert.deepEqual(survivants([j("a", 3), j("b", 2, true)]), ["a"]);
  });

  it("distingue l'éliminé du parti", () => {
    assert.equal(estElimine(j("b", 0)), true);
    assert.equal(estElimine(j("b", 2, true)), false, "parti n'est pas éliminé — il ne regardera pas");
  });
});

describe("la fin d'un Battle Royale", () => {
  it("continue tant qu'il reste au moins deux personnes", () => {
    assert.equal(royaleTerminee([j("a", 1), j("b", 2), j("c", 0)]), false);
  });

  it("s'arrête au dernier debout", () => {
    assert.equal(royaleTerminee([j("a", 1), j("b", 0), j("c", 0)]), true);
    assert.deepEqual(vainqueursRoyale([j("a", 1), j("b", 0)], new Map([["b", 4]])), ["a"]);
  });

  it("s'arrête aussi quand plus personne ne tient, et couronne les derniers tombés", () => {
    // Deux survivants qui se trompent sur la MÊME question : zéro survivant.
    // Sans cette règle, la partie finirait sans vainqueur.
    const joueurs = [j("a", 0), j("b", 0), j("c", 0)];
    const tours = new Map([
      ["a", 7],
      ["b", 7],
      ["c", 3],
    ]);
    assert.equal(royaleTerminee(joueurs), true);
    assert.deepEqual(vainqueursRoyale(joueurs, tours), ["a", "b"], "ex aequo au dernier tour");
  });

  it("finit à la première élimination quand la partie était à deux", () => {
    // Le minimum d'effectif : rien ne doit boucler.
    assert.equal(royaleTerminee([j("a", 3), j("b", 3)]), false);
    assert.equal(royaleTerminee([j("a", 3), j("b", 0)]), true);
  });

  it("compte un départ comme une sortie, pas comme une élimination", () => {
    assert.equal(royaleTerminee([j("a", 3), j("b", 3, true)]), true);
    assert.deepEqual(vainqueursRoyale([j("a", 3), j("b", 3, true)], new Map()), ["a"]);
  });
});

describe("la fermeture d'une question de royale", () => {
  it("ferme à l'échéance, pas une milliseconde avant", () => {
    assert.equal(questionCloseRoyale(14_999, 15_000), false);
    assert.equal(questionCloseRoyale(15_000, 15_000), true);
    assert.equal(questionCloseRoyale(15_001, 15_000), true);
  });

  it("ne regarde ni les réponses ni les certitudes", () => {
    // Elle ne les prend même pas en paramètre, et c'est le point : l'instant
    // de résolution doit être connu d'avance pour que le client puisse le
    // viser sans rien demander.
    assert.equal(questionCloseRoyale(1_000, 15_000), false);
  });

  it("compare à la limite qu'on lui passe, sans supposer un chrono de quinze secondes", () => {
    // Le titre d'avant annonçait qu'elle « tient sur un chrono allongé », et
    // n'appelait jamais questionTimerSeconds : c'était le premier test avec
    // d'autres nombres, et il laissait croire à une couverture qui n'existait
    // pas. Que l'appelant lui passe bien le chrono ÉTIRÉ ne se voit pas
    // d'ici — la règle ne reçoit qu'un nombre. C'est gardé sur une vraie
    // partie, dans royale-tampon.test.ts.
    assert.equal(questionCloseRoyale(20_000, 37_000), false);
    assert.equal(questionCloseRoyale(37_000, 37_000), true);
  });
});

describe("quand aller chercher d'autres questions", () => {
  it("ne bouge pas tant qu'on est loin du bout", () => {
    assert.equal(fautRallonger(30, 10), false);
  });

  it("part dès qu'on entre dans la marge", () => {
    assert.equal(fautRallonger(30, 30 - MARGE_ROYALE), true);
    assert.equal(fautRallonger(30, 30 - MARGE_ROYALE - 1), false);
  });

  it("part aussi quand on a dépassé le bout", () => {
    // Le cas d'une partie déjà arrivée au bout de sa liste : c'est le seul
    // moment où le rallongement décide de la fin de la partie.
    assert.equal(fautRallonger(30, 30), true);
    assert.equal(fautRallonger(3, 7), true);
  });
});

describe("la durée du balayage", () => {
  it("compte un pas par avatar", () => {
    assert.equal(dureeDuBalayage(50), 50 * CADENCE_DU_BALAYAGE_MS);
    assert.equal(dureeDuBalayage(50), 12_500, "douze secondes et demie à cinquante, comme au spec");
  });

  it("raccourcit d'elle-même à mesure que le champ se vide", () => {
    assert.ok(dureeDuBalayage(5) < dureeDuBalayage(50));
    assert.equal(dureeDuBalayage(5), 1_250);
  });

  it("ne rend jamais de durée négative", () => {
    // Le nombre vient d'une liste : une liste vide est un cas réel, pas une
    // faute d'appel — une royale peut se finir sans personne debout.
    assert.equal(dureeDuBalayage(0), 0);
    assert.equal(dureeDuBalayage(-3), 0);
  });
});

describe("la gigue de charnière", () => {
  it("part à zéro pour le meneur — c'est lui qui arbitre, il prend une avance", () => {
    assert.equal(gigueDeCharniere("p1", 3, "pierre", true), 0);
  });

  it("étale les autres après l'avance du meneur, sans dépasser la fenêtre", () => {
    for (const u of ["a", "b", "c", "tony", "demo:Zoe|ccc333"]) {
      const g = gigueDeCharniere("p1", 3, u, false);
      assert.ok(g >= AVANCE_DU_MENEUR_MS && g < AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS, `${u} tombe à ${g}`);
    }
  });

  it("rend toujours la même chose pour la même charnière", () => {
    // Deux tentatives du même client ne doivent pas se déplacer, et un
    // parcours ne doit pas devenir capricieux.
    assert.equal(gigueDeCharniere("p1", 3, "tony", false), gigueDeCharniere("p1", 3, "tony", false));
  });

  it("déplace le monde d'un tour à l'autre, et d'une personne à l'autre", () => {
    assert.notEqual(gigueDeCharniere("p1", 3, "tony", false), gigueDeCharniere("p1", 4, "tony", false));
    assert.notEqual(gigueDeCharniere("p1", 3, "tony", false), gigueDeCharniere("p1", 3, "pierre", false));
  });

  it("garde une avance strictement positive — sans elle, un non-meneur chanceux pourrait devancer le meneur", () => {
    // Le signe, pas la valeur : 700 est posé au jugé et attendra une latence
    // mesurée. Mais à zéro, la bande des non-meneurs redevient [0, GIGUE) et
    // peut chevaucher les zéro du meneur — exactement ce que cette constante
    // existe pour empêcher.
    assert.ok(AVANCE_DU_MENEUR_MS > 0);
  });
});

describe("dans combien de temps reparler au serveur", () => {
  it("garde la cadence ordinaire au salon — les gens arrivent, il faut les voir", () => {
    assert.equal(prochainDelaiDeRoyale({ quoi: "salon" }, 0), CADENCE_DU_SALON_MS);
  });

  it("vise l'échéance de la question, plus la marge et la gigue", () => {
    assert.equal(
      prochainDelaiDeRoyale({ quoi: "question", elapsedMs: 5_000, limitMs: 15_000 }, 400),
      10_000 + MARGE_DE_CHARNIERE_MS + 400,
    );
  });

  it("compte aussi pendant le balayage, où le temps écoulé est négatif", () => {
    // La convention de questionElapsedMs : le départ est daté en avance, donc
    // l'écoulé est négatif tant que la grille tourne et que l'énoncé se lit.
    assert.equal(
      prochainDelaiDeRoyale({ quoi: "question", elapsedMs: -12_000, limitMs: 15_000 }, 0),
      27_000 + MARGE_DE_CHARNIERE_MS,
    );
  });

  it("ne rend jamais zéro ni de négatif, même sur une charnière déjà passée", () => {
    // Un onglet gelé revient longtemps après : un délai nul ferait marteler.
    assert.ok(prochainDelaiDeRoyale({ quoi: "question", elapsedMs: 900_000, limitMs: 15_000 }, 0) >= 1);
  });

  it("n'a plus rien d'urgent à demander une fois la partie finie", () => {
    assert.equal(prochainDelaiDeRoyale({ quoi: "fin" }, 0), CADENCE_DU_SALON_MS);
  });

  it("garde la cadence du salon d'accord avec celle du sondage ordinaire", () => {
    // Deux constantes, parce que lib/reseau/sondage.ts est un module client et
    // que ce fichier-ci est lu par le serveur. Ce test est le seul lien entre
    // elles : sans lui, elles dériveraient en silence.
    assert.equal(CADENCE_DU_SALON_MS, DELAI_NORMAL_MS);
  });

  it("garde une marge strictement positive — sinon l'arbitre serait sollicité pile sur l'échéance", () => {
    // Le signe, pas la valeur : 300 est posé au jugé, comme l'avance du
    // meneur. Mais à zéro, un client viserait l'échéance elle-même, et
    // `arbitrerPartie` (elapsedMs >= limitMs) pourrait trancher avant que la
    // réponse la plus tardive n'ait fini d'écrire.
    assert.ok(MARGE_DE_CHARNIERE_MS > 0);
  });

  it("le meneur part strictement avant chaque non-meneur, et tous visent au-delà de l'échéance", () => {
    // Le second piège du brief : sans l'avance du meneur, quarante-neuf
    // clients demanderaient avant que son écriture n'ait atterri. Ce test
    // compose gigueDeCharniere et prochainDelaiDeRoyale plutôt que de les
    // éprouver séparément, pour garder cet ORDRE — pas seulement la fenêtre de
    // chacune.
    const phase = { quoi: "question" as const, elapsedMs: 0, limitMs: 15_000 };
    const delaiMeneur = prochainDelaiDeRoyale(phase, gigueDeCharniere("p1", 3, "pierre", true));
    assert.ok(delaiMeneur > phase.limitMs, "le meneur lui-même doit viser après l'échéance");
    for (const u of ["a", "b", "c", "tony", "demo:Zoe|ccc333"]) {
      const delaiNonMeneur = prochainDelaiDeRoyale(phase, gigueDeCharniere("p1", 3, u, false));
      assert.ok(delaiNonMeneur > phase.limitMs, `${u} doit aussi viser après l'échéance`);
      assert.ok(delaiMeneur < delaiNonMeneur, `${u} ne doit pas devancer le meneur`);
    }
  });
});
