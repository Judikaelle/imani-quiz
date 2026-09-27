import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PlayableQuestion } from "@/lib/duel/etat";
import type { EtatDePartie, JoueurVu } from "@/lib/multi/etat";
import type { ChargeDeRoyale, ResolutionDeTour, SortDeJoueur } from "@/lib/multi/resolution";
import { CADENCE_DU_SALON_MS, gigueDeCharniere, prochainDelaiDeRoyale } from "@/lib/multi/royale";
import { delaiDeCharniere } from "@/lib/reseau/charnieres";
import { DELAI_MAX_MS } from "@/lib/reseau/sondage";
import { avatarsTombes, ligneDeGrilleRoyale, prochainDelaiDeRoyalePourCharge, urlDeRoyale } from "@/lib/multi/royale-ecran";

/** Une question jouable minimale : son contenu n'importe à aucun test d'ici. */
function questionFactice(): PlayableQuestion {
  return {
    id: "q1",
    mode: "qcm",
    question: "?",
    choices: [],
    image: null,
    documentId: "d1",
    documentTitle: "Doc",
    documentSlug: "doc",
  };
}

/**
 * Une résolution minimale, valide, pour ne faire varier que ce que le test
 * regarde — `sorts`, `ordre`, `parChoix` n'importent à aucun des tests d'ici,
 * seuls `tour`, `meneur` et `suite` comptent pour `prochainDelaiDeRoyalePourCharge`.
 */
function resolutionMinimale(overrides: Partial<ResolutionDeTour> = {}): ResolutionDeTour {
  return {
    tour: 3,
    questionId: "q1",
    meneur: "pierre",
    solution: "Paris",
    parChoix: {},
    sorts: [],
    ordre: [],
    cadenceMs: 250,
    balayageElapsedMs: 0,
    suite: { quoi: "fin", vainqueurs: [] },
    ...overrides,
  };
}

describe("prochainDelaiDeRoyalePourCharge", () => {
  it("rend le dansMs du serveur pour un pas-encore, pas un NaN converti en DELAI_MAX_MS", () => {
    // Le défaut que ce test attrape : une fonction qui lirait
    // `charge.resolution.suite.elapsedMs` sans distinguer `charge.quoi`
    // recevrait ici `undefined`, `undefined - nombre` rend NaN, et
    // `delaiDeCharniere` convertit tout délai non fini en DELAI_MAX_MS (8 s)
    // — silencieusement. Rien ne plante ; le mode devient juste trois fois
    // plus bavard, à un rythme qui ressemble à un fonctionnement normal.
    const charge: ChargeDeRoyale = { quoi: "pas-encore", dansMs: 4_321 };
    assert.equal(prochainDelaiDeRoyalePourCharge(charge, "p1", "pierre"), 4_321);

    // Rejoué à travers delaiDeCharniere, comme le fait réellement
    // useSondageAuxCharnieres : la valeur ne doit surtout pas atterrir sur
    // DELAI_MAX_MS, la valeur délibérément distinctive d'un appelant cassé.
    const delai = delaiDeCharniere(0, charge, (recu) => prochainDelaiDeRoyalePourCharge(recu, "p1", "pierre"));
    assert.notEqual(delai, DELAI_MAX_MS);
    assert.equal(delai, 4_321);
  });

  it("rend la cadence du salon avant la première charge — recu === null, echecs === 0", () => {
    assert.equal(prochainDelaiDeRoyalePourCharge(null, "p1", "pierre"), CADENCE_DU_SALON_MS);
  });

  it("rend la cadence du salon sur trop-tard, introuvable et interdit — rien à viser", () => {
    const trosTard: ChargeDeRoyale = { quoi: "trop-tard", etat: {} as unknown as EtatDePartie };
    assert.equal(prochainDelaiDeRoyalePourCharge(trosTard, "p1", "pierre"), CADENCE_DU_SALON_MS);
    assert.equal(prochainDelaiDeRoyalePourCharge({ quoi: "introuvable" }, "p1", "pierre"), CADENCE_DU_SALON_MS);
    assert.equal(prochainDelaiDeRoyalePourCharge({ quoi: "interdit" }, "p1", "pierre"), CADENCE_DU_SALON_MS);
  });

  it("rend la cadence du salon sur une résolution dont la suite est la fin — plus de charnière à viser", () => {
    const charge: ChargeDeRoyale = {
      quoi: "resolution",
      resolution: resolutionMinimale({ suite: { quoi: "fin", vainqueurs: ["pierre"] } }),
    };
    assert.equal(prochainDelaiDeRoyalePourCharge(charge, "p1", "pierre"), CADENCE_DU_SALON_MS);
  });

  it("vise la prochaine charnière avec la gigue DU MENEUR quand ce lecteur est le meneur de cette résolution", () => {
    const resolution = resolutionMinimale({
      tour: 3,
      meneur: "pierre",
      suite: { quoi: "question", index: 4, question: questionFactice(), elapsedMs: -12_000, timerSeconds: 15 },
    });
    const charge: ChargeDeRoyale = { quoi: "resolution", resolution };
    const attendu = prochainDelaiDeRoyale(
      { quoi: "question", elapsedMs: -12_000, limitMs: 15_000 },
      gigueDeCharniere("p1", 4, "pierre", true),
    );
    assert.equal(prochainDelaiDeRoyalePourCharge(charge, "p1", "pierre"), attendu);
  });

  it("vise la prochaine charnière avec la gigue d'un NON-meneur — pas la même que celle du meneur", () => {
    const resolution = resolutionMinimale({
      tour: 7,
      meneur: "pierre",
      suite: { quoi: "question", index: 8, question: questionFactice(), elapsedMs: 2_000, timerSeconds: 15 },
    });
    const charge: ChargeDeRoyale = { quoi: "resolution", resolution };
    const attendu = prochainDelaiDeRoyale(
      { quoi: "question", elapsedMs: 2_000, limitMs: 15_000 },
      gigueDeCharniere("p1", 8, "tony", false),
    );
    const attenduMeneur = prochainDelaiDeRoyale(
      { quoi: "question", elapsedMs: 2_000, limitMs: 15_000 },
      gigueDeCharniere("p1", 8, "pierre", true),
    );
    assert.equal(prochainDelaiDeRoyalePourCharge(charge, "p1", "tony"), attendu);
    assert.notEqual(attendu, attenduMeneur, "la gigue d'un non-meneur ne doit pas coïncider avec celle du meneur");
  });
});

describe("urlDeRoyale", () => {
  it("demande le tour tant qu'il n'y a pas eu deux échecs", () => {
    assert.equal(urlDeRoyale("p1", 4, 0), "/api/royale/p1?tour=4");
    assert.equal(urlDeRoyale("p1", 4, 1), "/api/royale/p1?tour=4");
  });

  it("laisse tomber ?tour pour l'état vivant après DEUX échecs — le seuil du bandeau hors ligne", () => {
    // Le crochet des charnières jette tout ce qui n'est pas 2xx sans le
    // lire : un ?tour=n périmé (course avec trop-tard, tour sauté) resterait
    // un 404 muet indéfiniment si on continuait à le redemander tel quel.
    assert.equal(urlDeRoyale("p1", 4, 2), "/api/royale/p1");
    assert.equal(urlDeRoyale("p1", 4, 9), "/api/royale/p1");
  });

  it("demande l'état vivant quand il n'y a pas encore de tour connu", () => {
    assert.equal(urlDeRoyale("p1", null, 0), "/api/royale/p1");
  });
});

describe("avatarsTombes", () => {
  it("ne fait tomber personne tant que l'écoulé est négatif — le cas NORMAL, pas un cas limite", () => {
    // balayageElapsedMs passe le plus clair de son temps sous zéro : la
    // grille n'a pas commencé à balayer tant que la lecture de l'énoncé
    // précédent n'est pas finie.
    assert.equal(avatarsTombes(-5_000, 12, 250), 0);
    assert.equal(avatarsTombes(-1, 12, 250), 0);
  });

  it("ne fait pas tomber le DERNIER avatar avant que son tour n'arrive", () => {
    // À cinq avatars et 250 ms de cadence, à 1 000 ms (4 * 250) les quatre
    // premiers sont tombés et le cinquième chute EN CE MOMENT — pas avant.
    assert.equal(avatarsTombes(1_000, 5, 250), 4);
    assert.equal(avatarsTombes(1_249, 5, 250), 4);
    assert.equal(avatarsTombes(1_250, 5, 250), 5);
  });

  it("ne rend jamais plus que ce qu'il y a à balayer — un onglet gelé revient avec un écoulé énorme", () => {
    assert.equal(avatarsTombes(999_999_999, 12, 250), 12);
  });

  it("ne descend jamais sous zéro — pas d'hypothèse sur le plancher de l'écoulé", () => {
    // Un joueur qui ferme son onglet PENDANT le balayage retire une tête
    // d'`ordre` (les présents à la lecture) sans changer l'ancre serveur
    // (`enJeu`, comptée avant le décompte des vies) : l'écart entre les deux
    // peut donc creuser de `cadenceMs` par départ, bien au-delà d'un seul
    // avatar. La seule garantie qu'on peut écrire est celle-ci, pas un « au
    // plus -1000 ms ».
    assert.equal(avatarsTombes(-999_999, 12, 250), 0);
  });
});

describe("ligneDeGrilleRoyale", () => {
  it("garde un spectateur venu de sorts[] même s'il n'entrait pas en jeu ce tour — regarder est la moitié du mode", () => {
    // Le piège que ce test attrape : construire la grille à partir d'`ordre`
    // (ou d'un sous-ensemble de `sorts` filtré pareillement, !abandonne &&
    // viesAvant > 0) ferait disparaître ce spectateur de l'écran, puisque
    // `ordre` ne garde justement QUE les présents en jeu ce tour.
    const spectateur: SortDeJoueur = {
      username: "zoe",
      avatar: "chat",
      aRepondu: false,
      choix: null,
      juste: false,
      viesAvant: 0,
      viesApres: 0,
      elimineIci: false,
      spectateur: true,
      abandonne: false,
    };
    const ligne = ligneDeGrilleRoyale(spectateur);
    assert.deepEqual(ligne, {
      username: "zoe",
      avatar: "chat",
      abandonne: false,
      spectateur: true,
      elimineIci: false,
    });
  });

  it("distingue elimineIci d'un simple spectateur, sur une ligne venue de sorts[]", () => {
    const vientDeTomber: SortDeJoueur = {
      username: "tony",
      avatar: null,
      aRepondu: true,
      choix: "b",
      juste: false,
      viesAvant: 1,
      viesApres: 0,
      elimineIci: true,
      spectateur: false,
      abandonne: false,
    };
    const ligne = ligneDeGrilleRoyale(vientDeTomber);
    assert.equal(ligne.elimineIci, true);
    assert.equal(ligne.spectateur, false);
  });

  it("normalise aussi une ligne venue de EtatDePartie.joueurs[] — l'écran du salon ou du retour au direct", () => {
    const joueurVu: JoueurVu = {
      username: "pierre",
      avatar: "dromadaire",
      abandonne: false,
      aRepondu: false,
      aMise: false,
      vies: 0,
      elimine: true,
    };
    const ligne = ligneDeGrilleRoyale(joueurVu);
    assert.deepEqual(ligne, {
      username: "pierre",
      avatar: "dromadaire",
      abandonne: false,
      spectateur: true,
      // EtatDePartie ne sait pas dire QUAND l'élimination a eu lieu : jamais
      // mise en scène depuis cette forme-là.
      elimineIci: false,
    });
  });

  it("ne confond pas les deux formes : une ligne active de chaque source reste active", () => {
    const sortActif: SortDeJoueur = {
      username: "a",
      avatar: null,
      aRepondu: true,
      choix: "a",
      juste: true,
      viesAvant: 2,
      viesApres: 2,
      elimineIci: false,
      spectateur: false,
      abandonne: false,
    };
    const joueurActif: JoueurVu = {
      username: "b",
      avatar: null,
      abandonne: false,
      aRepondu: true,
      aMise: true,
      vies: 2,
      elimine: false,
    };
    assert.equal(ligneDeGrilleRoyale(sortActif).spectateur, false);
    assert.equal(ligneDeGrilleRoyale(joueurActif).spectateur, false);
  });
});
