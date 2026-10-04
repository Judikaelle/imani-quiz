import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DELAI_NORMAL_MS } from "@/lib/reseau/sondage";
import { AVANCE_DE_SORTIE_MAX_MS } from "./passages";
import { plafondDe } from "./regles";
import { CHUTE_LENTE_MS, gelDeSortie, instantDeResolution } from "./royale-scene";
import {
  AVANCE_DU_MENEUR_MS,
  cadenceDuBalayage,
  CADENCE_DU_BALAYAGE_MS,
  CADENCE_DU_SALON_MS,
  classementRoyale,
  dureeDuBalayage,
  estElimine,
  fautRallonger,
  gigueDeCharniere,
  GIGUE_DE_CHARNIERE_MS,
  MARGE_DE_CHARNIERE_MS,
  MARGE_ROYALE,
  BUDGET_DU_BALAYAGE_MS,
  CADENCE_MIN_DU_BALAYAGE_MS,
  perdentUneVie,
  PLAFOND_DU_BALAYAGE_MS,
  REPOS_APRES_BALAYAGE_MS,
  prochainDelaiDeRoyale,
  questionCloseRoyale,
  royaleTerminee,
  survivants,
  TOLERANCE_D_ARRIVEE_MS,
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
  it("ferme passé l'échéance et sa tolérance d'arrivée, pas une milliseconde avant", () => {
    // Une réponse arrivée dans les cent millisecondes qui suivent le chrono
    // compte encore (décidé le 4 octobre 2026) : la question ne peut pas se
    // fermer avant, sans quoi l'arbitre relirait les verdicts pendant qu'une
    // réponse acceptée s'écrit — une vie perdue sur une réponse juste.
    assert.equal(questionCloseRoyale(14_999, 15_000), false);
    assert.equal(questionCloseRoyale(15_000, 15_000), false);
    assert.equal(questionCloseRoyale(15_000 + TOLERANCE_D_ARRIVEE_MS, 15_000), false);
    assert.equal(questionCloseRoyale(15_001 + TOLERANCE_D_ARRIVEE_MS, 15_000), true);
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
    // pas. Que l'appelant lui passe bien le chrono de la question ne se voit
    // pas d'ici — la règle ne reçoit qu'un nombre. C'est gardé sur une vraie
    // partie, dans royale-tampon.test.ts.
    assert.equal(questionCloseRoyale(20_000, 37_000), false);
    assert.equal(questionCloseRoyale(37_001 + TOLERANCE_D_ARRIVEE_MS, 37_000), true);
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

describe("la cadence du balayage", () => {
  it("garde les 420 ms tant que le total tient sous la borne", () => {
    // Dix-neuf figures à 420 ms font 7,98 s : c'est le dernier effectif qui
    // n'a rien à comprimer. Le projecteur de la poursuite a besoin de ce pas
    // pour arriver sur chacune, s'y poser et geler une sortie.
    assert.equal(CADENCE_DU_BALAYAGE_MS, 420);
    assert.equal(cadenceDuBalayage(1), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(12), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(19), CADENCE_DU_BALAYAGE_MS);
  });

  it("comprime au-delà, et l'arrondi va vers le bas", () => {
    // 8000/25 = 320 ; 8000/21 = 380,95… : arrondi au-dessus, le produit
    // repasserait le budget.
    assert.equal(cadenceDuBalayage(25), 320);
    assert.equal(cadenceDuBalayage(21), 380);
  });

  it("ne descend jamais sous le plancher de lisibilité", () => {
    // À cinquante, le budget de huit secondes tombe pile sur le plancher ;
    // au-delà — un effectif qu'on ne sert pas, mais que la fonction accepte —
    // le plancher tient et le balayage déborde plutôt que de devenir illisible.
    assert.equal(cadenceDuBalayage(50), CADENCE_MIN_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(100), CADENCE_MIN_DU_BALAYAGE_MS);
    assert.ok(cadenceDuBalayage(100) > Math.floor(BUDGET_DU_BALAYAGE_MS / 100));
  });

  it("ne laisse jamais le balayage dépasser son plafond, à aucun effectif", () => {
    for (let n = 1; n <= plafondDe("royale"); n++) {
      const total = cadenceDuBalayage(n) * n;
      assert.ok(total <= PLAFOND_DU_BALAYAGE_MS, `${n} figures donnent ${total} ms`);
    }
  });

  it("rend toujours une cadence utilisable, même sur les effectifs qui n'en demandent pas", () => {
    // Zéro est un cas RÉEL : une royale peut finir sans personne debout. Une
    // division par zéro rendrait Infinity, et une cadence nulle ferait tomber
    // toutes les figures au même instant.
    assert.equal(cadenceDuBalayage(0), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(-3), CADENCE_DU_BALAYAGE_MS);
    assert.ok(cadenceDuBalayage(10_000) >= 1, "une cadence ne descend jamais sous la milliseconde");
  });

  it("tronque l'effectif au lieu de calculer la borne sur une fraction", () => {
    assert.equal(cadenceDuBalayage(22.7), cadenceDuBalayage(22));
  });
});

describe("la durée du balayage", () => {
  it("compte un pas par avatar, plus le repos qui laisse finir la dernière chute", () => {
    // LA CHUTE D'UNE FIGURE DURE PLUS LONGTEMPS QUE SA CASE. À cinquante, sa
    // case valait 80 ms pour une chute de 1 400 ms : la grille était démontée
    // au milieu du mouvement qu'elle venait de déclencher.
    assert.equal(dureeDuBalayage(50), 50 * cadenceDuBalayage(50) + REPOS_APRES_BALAYAGE_MS);
    assert.equal(dureeDuBalayage(50), 12_600);
  });

  it("garde le pas d'avant sur les effectifs qui tiennent sous le budget", () => {
    assert.equal(cadenceDuBalayage(5), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(16), CADENCE_DU_BALAYAGE_MS);
    assert.equal(dureeDuBalayage(5), 2_100 + REPOS_APRES_BALAYAGE_MS);
  });

  it("raccourcit d'elle-même à mesure que le champ se vide", () => {
    assert.ok(dureeDuBalayage(5) < dureeDuBalayage(50));
  });

  it("ne rend jamais de durée négative, ni de repos sans personne à balayer", () => {
    // Le nombre vient d'une liste : une liste vide est un cas réel, pas une
    // faute d'appel — une royale peut se finir sans personne debout. Et sans
    // figure, il n'y a aucune chute à laisser finir : pas de repos non plus.
    assert.equal(dureeDuBalayage(0), 0);
    assert.equal(dureeDuBalayage(-3), 0);
  });

  it("laisse toujours la dernière chute finir avant que le passage ne ferme la grille", () => {
    // L'invariante qui répare le défaut : la dernière figure touchée gèle,
    // puis tombe au ralenti (CHUTE_LENTE_MS) ; le passage de sortie se ferme
    // une durée entière avant la fin de la grille. La chute doit finir avant.
    //
    // Ce test comparait `dureeDuBalayage(n) - n * cadence` à
    // REPOS_APRES_BALAYAGE_MS, c'est-à-dire le repos à lui-même : il ne
    // pouvait pas échouer, et une chute allongée aurait été coupée en silence.
    for (let n = 1; n <= plafondDe("royale"); n++) {
      const c = cadenceDuBalayage(n);
      const finDeLaChute = instantDeResolution(n - 1, c) + gelDeSortie(c) + CHUTE_LENTE_MS;
      const passageFerme = dureeDuBalayage(n) - AVANCE_DE_SORTIE_MAX_MS;
      assert.ok(finDeLaChute <= passageFerme, `à ${n} figures, la dernière chute finit à ${finDeLaChute} ms, le passage ferme à ${passageFerme} ms`);
    }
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

  it("garde la charnière au-delà de la tolérance d'arrivée — sinon l'arbitre serait sollicité pendant qu'on répond", () => {
    // L'écart, pas les valeurs : 300 est posé au jugé, comme l'avance du
    // meneur, et 100 est une décision de règle. Mais une charnière dans la
    // tolérance enverrait le meneur demander une question encore ouverte, et
    // la réponse la plus tardive n'aurait pas fini d'écrire.
    assert.ok(MARGE_DE_CHARNIERE_MS > TOLERANCE_D_ARRIVEE_MS);
  });

  it("le meneur part strictement avant chaque non-meneur, et tous visent au-delà de l'échéance", () => {
    // Le second piège du brief : sans l'avance du meneur, quarante-neuf
    // clients demanderaient avant que son écriture n'ait atterri. Ce test
    // compose gigueDeCharniere et prochainDelaiDeRoyale plutôt que de les
    // éprouver séparément, pour garder cet ORDRE — pas seulement la fenêtre de
    // chacune.
    const phase = { quoi: "question" as const, elapsedMs: 0, limitMs: 15_000 };
    const delaiMeneur = prochainDelaiDeRoyale(phase, gigueDeCharniere("p1", 3, "pierre", true));
    // Après l'échéance ET sa tolérance : c'est là que la question devient
    // close (questionCloseRoyale), et pas avant.
    const close = phase.limitMs + TOLERANCE_D_ARRIVEE_MS;
    assert.ok(delaiMeneur > close, "le meneur lui-même doit viser après la tolérance d'arrivée");
    for (const u of ["a", "b", "c", "tony", "demo:Zoe|ccc333"]) {
      const delaiNonMeneur = prochainDelaiDeRoyale(phase, gigueDeCharniere("p1", 3, u, false));
      assert.ok(delaiNonMeneur > close, `${u} doit aussi viser après la tolérance d'arrivée`);
      assert.ok(delaiMeneur < delaiNonMeneur, `${u} ne doit pas devancer le meneur`);
    }
  });
});

describe("le classement de fin d'une royale", () => {
  it("départage les debout par leurs vies, et ne met ex aequo que ceux qui en ont autant", () => {
    // LA RÈGLE, DÉCIDÉE PAR PIERRE : ex aequo quand plusieurs perdent en même
    // temps, et seulement là. Des vies égales, c'est avoir perdu autant de
    // fois ; trois cœurs et un cœur ne se valent pas.
    //
    // Ce n'est pas un cas limite mais la forme de TOUTE fin par épuisement du
    // vivier : une fin par élimination laisse au plus un survivant par
    // construction, donc plusieurs debout à l'arrivée veut toujours dire que
    // les questions ont manqué.
    const joueurs = [j("entamee", 1), j("intacte", 3), j("autre-intacte", 3), j("moyenne", 2)];
    assert.deepEqual(
      classementRoyale(joueurs, new Map()).map((l) => [l.username, l.rang]),
      [
        ["intacte", 1],
        ["autre-intacte", 1],
        ["moyenne", 3],
        ["entamee", 4],
      ],
    );
  });

  it("ne couronne, parmi les debout, que celles et ceux au maximum de vies", () => {
    const joueurs = [j("entamee", 1), j("intacte", 3), j("autre-intacte", 3)];
    assert.deepEqual(vainqueursRoyale(joueurs, new Map()).sort(), ["autre-intacte", "intacte"]);
  });

  it("laisse le dernier debout seul vainqueur, quel que soit le nombre de vies qui lui reste", () => {
    // Le cas ORDINAIRE, celui d'une fin par élimination : une seule personne
    // debout est trivialement au maximum, et rien ne change pour elle.
    assert.deepEqual(vainqueursRoyale([j("seule", 1), j("tombee", 0)], new Map([["tombee", 4]])), ["seule"]);
  });

  it("garde le rang 1 et les vainqueurs d'accord même à vies inégales", () => {
    // Les deux fonctions lisent le même critère ; ce test est ce qui empêche
    // les deux lectures de dériver, et il couvre désormais aussi le départage
    // par les vies.
    const joueurs = [j("entamee", 1), j("intacte", 3), j("autre-intacte", 3)];
    const rang1 = classementRoyale(joueurs, new Map())
      .filter((l) => l.rang === 1)
      .map((l) => l.username)
      .sort();
    assert.deepEqual(rang1, vainqueursRoyale(joueurs, new Map()).sort());
  });

  it("met le survivant en tête, puis les éliminés du plus tardif au plus tôt", () => {
    const joueurs = [j("tot", 0), j("debout", 2), j("tard", 0)];
    const tours = new Map([
      ["tot", 1],
      ["tard", 9],
    ]);
    assert.deepEqual(
      classementRoyale(joueurs, tours).map((l) => [l.username, l.rang]),
      [
        ["debout", 1],
        ["tard", 2],
        ["tot", 3],
      ],
    );
  });

  it("partage un rang entre deux éliminés de la même question, et reprend le compte après", () => {
    // Le classement sportif ordinaire : 1, 2, 2, 4 — et surtout pas 1, 2, 2, 3.
    // Deux personnes tombées sur la même question ne se départagent pas : il
    // n'y a rien dans ce mode pour le faire, ni points ni temps de réponse.
    const joueurs = [j("a", 1), j("b", 0), j("c", 0), j("d", 0)];
    const tours = new Map([
      ["b", 5],
      ["c", 5],
      ["d", 2],
    ]);
    assert.deepEqual(
      classementRoyale(joueurs, tours).map((l) => l.rang),
      [1, 2, 2, 4],
    );
  });

  it("s'accorde avec vainqueursRoyale sur le rang 1, avec ou sans survivant", () => {
    // LE VRAI FILET DE CETTE FONCTION. Le critère d'ordre est le même que
    // celui dont `vainqueursRoyale` se sert pour départager, et deux lectures
    // du même critère dérivent en silence : l'écran de fin couronnerait alors
    // quelqu'un que le serveur ne dit pas vainqueur, ou l'inverse.
    const rangUn = (joueurs: Parameters<typeof classementRoyale>[0], tours: Map<string, number>) =>
      classementRoyale(joueurs, tours)
        .filter((l) => l.rang === 1)
        .map((l) => l.username);

    const avecSurvivant = [j("a", 0), j("b", 2), j("c", 0)];
    const toursAvec = new Map([
      ["a", 3],
      ["c", 7],
    ]);
    assert.deepEqual(rangUn(avecSurvivant, toursAvec), vainqueursRoyale(avecSurvivant, toursAvec));

    // Personne debout : les derniers tombés sont ex aequo, et ce sont eux.
    const sansSurvivant = [j("a", 0), j("b", 0), j("c", 0)];
    const toursSans = new Map([
      ["a", 7],
      ["b", 7],
      ["c", 3],
    ]);
    assert.deepEqual(rangUn(sansSurvivant, toursSans), vainqueursRoyale(sansSurvivant, toursSans));
    assert.deepEqual(rangUn(sansSurvivant, toursSans), ["a", "b"], "les deux derniers tombés doivent partager le rang 1");
  });

  it("renvoie en fin de classement qui a fermé son onglet, même avec toutes ses vies", () => {
    // Le cas qui décide de la forme à trois groupes : `parti` avec trois vies
    // n'est ni debout ni éliminé — `survivants` comme `estElimine` l'excluent.
    // Le ranger avec les vivants ferait gagner la royale à qui est parti à la
    // première question.
    const joueurs = [j("parti", 3, true), j("tombe", 0), j("reste", 1)];
    const classement = classementRoyale(joueurs, new Map([["tombe", 4]]));
    assert.deepEqual(
      classement.map((l) => [l.username, l.rang, l.sort]),
      [
        ["reste", 1, "debout"],
        ["tombe", 2, "elimine"],
        ["parti", 3, "parti"],
      ],
    );
  });

  it("range les partis tous ex aequo, quel que soit leur compte de vies", () => {
    const joueurs = [j("p1", 3, true), j("p2", 0, true), j("reste", 2)];
    assert.deepEqual(
      classementRoyale(joueurs, new Map([["p2", 6]])).map((l) => l.rang),
      [1, 2, 2],
    );
  });

  it("ne laisse pas un tour d'élimination inconnu prendre la tête des éliminés", () => {
    // `?? -1` aurait dit « tombé avant tout le monde », donc dernier du
    // groupe ; mais un tri décroissant sur -1 le place en queue seulement si
    // la comparaison le prévoit. Ici la colonne manque, et ce cas ne doit pas
    // se glisser devant quelqu'un dont on SAIT qu'il a tenu jusqu'au tour 2.
    const joueurs = [j("inconnu", 0), j("tour2", 0)];
    assert.deepEqual(
      classementRoyale(joueurs, new Map([["tour2", 2]])).map((l) => [l.username, l.rang]),
      [
        ["tour2", 1],
        ["inconnu", 2],
      ],
    );
  });

  it("n'oublie personne et ne double personne, à cinquante", () => {
    // La promesse de Pierre est « le classement des cinquante » : une ligne
    // par joueur, exactement.
    const joueurs = Array.from({ length: 50 }, (_, i) => j(`u${i}`, i === 0 ? 3 : 0, i % 7 === 3));
    const tours = new Map(joueurs.filter((x) => x.vies === 0).map((x, i) => [x.username, i % 11]));
    const classement = classementRoyale(joueurs, tours);
    assert.equal(classement.length, 50);
    assert.equal(new Set(classement.map((l) => l.username)).size, 50);
  });
});
