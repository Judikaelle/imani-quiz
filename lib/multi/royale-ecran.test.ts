import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PlayableQuestion } from "@/lib/duel/etat";
import { lectureDe } from "@/lib/duel/lecture";
import type { EtatDePartie, JoueurVu } from "@/lib/multi/etat";
import type { ChargeDeRoyale, ReponseDeRoyale, ResolutionDeTour, SortDeJoueur } from "@/lib/multi/resolution";
import { CADENCE_DU_SALON_MS, dureeDuBalayage, gigueDeCharniere, prochainDelaiDeRoyale } from "@/lib/multi/royale";
import { delaiDeCharniere } from "@/lib/reseau/charnieres";
import { DELAI_MAX_MS } from "@/lib/reseau/sondage";
import { consequenceDuDepart } from "@/lib/multi/regles";
import {
  ancreDeRoyale,
  CLE_DE_FIN_DE_ROYALE,
  deboutSiJePars,
  type EcranDeRoyale,
  ecranDeRoyale,
  effetDeLaCharge,
  figuresDeRoyale,
  enLiceAuFilDuBalayage,
  ligneDeGrilleRoyale,
  type LigneDeGrilleRoyale,
  palierDeRoyale,
  prochainDelaiDeRoyalePourCharge,
  sondageDeRoyaleActif,
  tableDeRoyale,
  tempsDeFinDeRoyale,
  tempsDeRoyale,
  tourDeRoyale,
  urlDeRoyale,
} from "@/lib/multi/royale-ecran";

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
    enonce: "Quelle est la capitale de la France ?",
    propositions: ["Paris", "Lyon", "Marseille", "Lille"],
    chronoMs: 15_000,
    motDeLaFin: null,
    parChoix: {},
    sorts: [],
    ordre: [],
    cadenceMs: 250,
    balayageElapsedMs: 0,
    suite: { quoi: "fin", vainqueurs: [], classement: [] },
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
      resolution: resolutionMinimale({ suite: { quoi: "fin", vainqueurs: ["pierre"], classement: [] } }),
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
      trajet: [],
    };
    const ligne = ligneDeGrilleRoyale(spectateur);
    assert.deepEqual(ligne, {
      username: "zoe",
      avatar: "chat",
      abandonne: false,
      spectateur: true,
      elimineIci: false,
      vies: 0,
      // Déjà à zéro en entrant dans le tour : il n'a rien perdu ici, donc rien
      // à mettre en scène. `blesse` n'est pas « à court de vies ».
      blesse: false,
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
      trajet: [],
    };
    const ligne = ligneDeGrilleRoyale(vientDeTomber);
    assert.equal(ligne.elimineIci, true);
    assert.equal(ligne.spectateur, false);
    // Tomber, c'est aussi perdre une vie : la dernière.
    assert.equal(ligne.blesse, true);
    assert.equal(ligne.vies, 0);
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
      // EtatDePartie ne sait pas dire QUAND l'élimination a eu lieu ni d'où
      // viennent ses vies : jamais mise en scène depuis cette forme-là.
      elimineIci: false,
      vies: 0,
      blesse: false,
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
      trajet: [],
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

/**
 * Un état de partie minimal. Seuls `status`, `joueurs`, `currentIndex`,
 * `question`, `questionElapsedMs` et `mesVies` importent aux tests d'ici.
 */
function etatMinimal(overrides: Partial<EtatDePartie> = {}): EtatDePartie {
  return {
    code: "ABCDE",
    hostUsername: "pierre",
    status: "playing",
    mode: "qcm",
    modeDeJeu: "royale",
    theme: null,
    joueurs: [],
    currentIndex: 0,
    totalQuestions: 20,
    question: null,
    questionElapsedMs: null,
    timerSeconds: 15,
    myAnswered: false,
    myStaked: false,
    mesVies: 3,
    jeSuisElimine: false,
    autresEngages: false,
    revealIndex: 0,
    revealElapsedMs: null,
    meneur: "pierre",
    classement: null,
    recap: null,
    ...overrides,
  };
}

function joueurVu(overrides: Partial<JoueurVu> & { username: string }): JoueurVu {
  return { avatar: null, abandonne: false, aRepondu: false, aMise: false, vies: 3, elimine: false, ...overrides };
}

function sort(overrides: Partial<SortDeJoueur> & { username: string }): SortDeJoueur {
  return {
    avatar: null,
    aRepondu: false,
    choix: null,
    juste: false,
    viesAvant: 3,
    viesApres: 3,
    elimineIci: false,
    spectateur: false,
    abandonne: false,
    trajet: [],
    ...overrides,
  };
}

describe("ecranDeRoyale", () => {
  it("laisse un ÉLIMINÉ sur l'écran de question — il regarde, il n'est pas sorti", () => {
    // LE défaut que ce test existe pour attraper. Éliminé et parti sont presque
    // des contraires : recoller les deux couperait le sondage de quarante-cinq
    // spectateurs et leur afficherait « Tu as quitté cette partie. » au moment
    // précis où le mode devient un spectacle.
    const etat = etatMinimal({
      status: "playing",
      jeSuisElimine: true,
      mesVies: 0,
      joueurs: [joueurVu({ username: "zoe", vies: 0, elimine: true })],
    });
    assert.equal(ecranDeRoyale(etat, null, "zoe").quoi, "question");
    assert.equal(sondageDeRoyaleActif(ecranDeRoyale(etat, null, "zoe")), true, "un éliminé doit continuer de sonder");
  });

  it("sort qui a fermé son onglet, et le distingue d'une partie arrêtée", () => {
    const parti = etatMinimal({ joueurs: [joueurVu({ username: "zoe", abandonne: true })] });
    assert.deepEqual(ecranDeRoyale(parti, null, "zoe"), { quoi: "sortie", parti: true });
    // Le même état, vu par quelqu'un d'autre : ce n'est pas SA sortie.
    assert.equal(ecranDeRoyale(parti, null, "pierre").quoi, "question");
    const arretee = etatMinimal({ status: "abandoned" });
    assert.deepEqual(ecranDeRoyale(arretee, null, "zoe"), { quoi: "sortie", parti: false });
  });

  it("aiguille le salon, la question et la fin sur la bonne forme", () => {
    assert.deepEqual(ecranDeRoyale(null, null, "zoe"), { quoi: "chargement", fin: false });
    assert.equal(ecranDeRoyale(etatMinimal({ status: "waiting" }), null, "zoe").quoi, "salon");
    const enQuestion = resolutionMinimale({
      suite: { quoi: "question", index: 4, question: questionFactice(), elapsedMs: -800, timerSeconds: 15 },
    });
    // Le verdict porte de quoi le dessiner : l'écran n'a pas à retrouver la
    // question de son côté, ni à se replier sur un chargement s'il la manque.
    assert.deepEqual(ecranDeRoyale(null, enQuestion, "zoe"), {
      quoi: "question",
      question: questionFactice(),
      index: 4,
      timerSeconds: 15,
    });
    const fin = resolutionMinimale({
      suite: { quoi: "fin", vainqueurs: ["zoe"], classement: [{ username: "zoe", rang: 1, sort: "debout", elimineAuTour: null }] },
    });
    assert.deepEqual(ecranDeRoyale(null, fin, "zoe"), {
      quoi: "fin",
      vainqueurs: ["zoe"],
      classement: [{ username: "zoe", rang: 1, sort: "debout", elimineAuTour: null }],
    });
  });

  it("attend la résolution finale plutôt que d'annoncer une fin sans classement", () => {
    // L'état vivant dit `finished` mais ne connaît pas `elimine_au_tour` : le
    // classement des cinquante n'y est pas. Annoncer la fin d'ici demanderait
    // un second chemin vers le même écran, à tenir d'accord avec le premier.
    const fini = etatMinimal({ status: "finished", currentIndex: 7 });
    assert.deepEqual(ecranDeRoyale(fini, null, "zoe"), { quoi: "chargement", fin: true });
    // Et il faut CONTINUER de sonder, sinon ce chargement est définitif.
    assert.equal(sondageDeRoyaleActif(ecranDeRoyale(fini, null, "zoe")), true);
    // Le tour à demander est celui qui porte cette résolution finale.
    assert.equal(tourDeRoyale(fini, null), 7);
  });

  it("coupe le sondage sur une sortie et sur une fin, et seulement là", () => {
    assert.equal(sondageDeRoyaleActif({ quoi: "sortie", parti: true }), false);
    assert.equal(sondageDeRoyaleActif({ quoi: "sortie", parti: false }), false);
    assert.equal(sondageDeRoyaleActif({ quoi: "fin", vainqueurs: [], classement: [] }), false);
    assert.equal(sondageDeRoyaleActif({ quoi: "salon", etat: etatMinimal({ status: "waiting" }) }), true);
    assert.equal(sondageDeRoyaleActif(ecranSurQuestion("q1")), true);
    assert.equal(sondageDeRoyaleActif({ quoi: "chargement", fin: true }), true);
  });

  it("laisse la résolution l'emporter sur un état plus ancien", () => {
    // L'état vivant n'est redemandé qu'après des échecs : quand les deux sont
    // là, la résolution est la plus fraîche. Un `trop-tard` est le seul retour
    // au direct, et il efface la résolution (voir effetDeLaCharge).
    const vieuxSalon = etatMinimal({ status: "waiting" });
    assert.equal(ecranDeRoyale(vieuxSalon, resolutionMinimale(), "zoe").quoi, "fin");
  });
});

describe("ancreDeRoyale", () => {
  it("dérive le balayage de l'horloge de la question par une constante — la formule du serveur, terme pour terme", () => {
    // LE défaut que ce test attrape : deux horloges, ou un décalage recalculé
    // autrement que ne le fait resolution.ts. `balayageElapsedMs` du serveur
    // vaut `dureeDuBalayage(ordre.length) + lectureDe(question) + elapsedMs` ;
    // l'écran doit retrouver exactement ce nombre en ajoutant son décalage à
    // l'écoulé de la question, sans quoi la grille et le chrono racontent deux
    // instants différents.
    const question = questionFactice();
    const elapsedMs = -9_000;
    const ordre = ["a", "b", "c", "d"];
    const balayageElapsedMs = dureeDuBalayage(ordre.length) + lectureDe(question.question) + elapsedMs;
    const resolution = resolutionMinimale({
      ordre,
      balayageElapsedMs,
      suite: { quoi: "question", index: 11, question, elapsedMs, timerSeconds: 15 },
    });

    const ancre = ancreDeRoyale(null, resolution);
    assert.equal(ancre.cle, 11, "la clé d'horloge doit être l'index de la question jouée");
    assert.equal(ancre.ancreMs, elapsedMs);
    assert.equal(
      ancre.ancreMs! + ancre.decalageMs,
      balayageElapsedMs,
      "l'horloge plus le décalage doit retomber sur le balayage daté par le serveur",
    );
  });

  it("ancre la FIN sur le balayage servi, sans décalage", () => {
    // La branche particulière : il n'y a pas de question suivante pour servir
    // d'ancre, et le serveur a daté ce champ sur revealStartedAt −
    // DEPART_DU_REVEAL_MS − dureeDuBalayage. Lui appliquer le décalage des
    // questions ferait sauter la grille finale de la durée du balayage — douze
    // secondes et demie à cinquante, au moment le plus important du mode.
    const resolution = resolutionMinimale({ ordre: ["a", "b"], balayageElapsedMs: -400 });
    const ancre = ancreDeRoyale(null, resolution);
    assert.equal(ancre.ancreMs, -400);
    assert.equal(ancre.decalageMs, 0);
    assert.equal(ancre.cle, CLE_DE_FIN_DE_ROYALE);
    // Positive, sinon useHorlogePartagee l'ignore purement et simplement
    // (`if (ancre.current.cle < 0) return`) et la grille finale reste figée.
    assert.ok(CLE_DE_FIN_DE_ROYALE >= 0);
  });

  it("ne confond pas la clé de la fin avec celle d'une question", () => {
    const enQuestion = resolutionMinimale({
      suite: { quoi: "question", index: 10_000, question: questionFactice(), elapsedMs: 0, timerSeconds: 15 },
    });
    assert.notEqual(ancreDeRoyale(null, enQuestion).cle, ancreDeRoyale(null, resolutionMinimale()).cle);
  });

  it("court sur l'état vivant quand aucune résolution n'est en main, sans balayage à jouer", () => {
    const etat = etatMinimal({ status: "playing", currentIndex: 5, questionElapsedMs: 2_500 });
    assert.deepEqual(ancreDeRoyale(etat, null), { cle: 5, ancreMs: 2_500, decalageMs: 0 });
  });

  it("ne fait courir rien du tout au salon", () => {
    assert.equal(ancreDeRoyale(etatMinimal({ status: "waiting" }), null).ancreMs, null);
    assert.equal(ancreDeRoyale(null, null).ancreMs, null);
  });

  it("ne partage pas sa clé avec la première question — sans quoi celle-ci s'affichait avant le décompte", () => {
    // Le salon et la question 0 avaient la même clé : au lancement, l'horloge
    // partagée rendait son dernier écoulé du salon — zéro — tant qu'elle
    // n'avait pas battu sur la nouvelle ancre. Zéro, c'est « le chrono est
    // parti » : pendant un battement, la première question s'affichait en
    // entier, propositions comprises, avant le « 3, 2, 1 ».
    const salon = ancreDeRoyale(etatMinimal({ status: "waiting" }), null);
    const premiere = ancreDeRoyale(etatMinimal({ status: "playing", currentIndex: 0, questionElapsedMs: -8_000 }), null);
    assert.notEqual(salon.cle, premiere.cle);
    assert.notEqual(ancreDeRoyale(null, null).cle, premiere.cle);
  });
});

/** Un écran de question qui tient l'énoncé d'identifiant `id`. */
function ecranSurQuestion(id: string): EcranDeRoyale {
  return { quoi: "question", question: { ...questionFactice(), id }, index: 2, timerSeconds: 15 };
}

describe("effetDeLaCharge", () => {
  it("refuse une résolution qui ne parle pas de la question tenue", () => {
    // Une charge lente arrivée après une plus récente, un tour sauté : la
    // grille se repeindrait avec le balayage d'un autre tour, puis
    // enchaînerait sur une question que le joueur n'a pas vue — et dans ce
    // mode, rater un tour coûte une vie.
    const charge: ReponseDeRoyale = { quoi: "resolution", resolution: resolutionMinimale({ questionId: "q9" }) };
    assert.deepEqual(effetDeLaCharge(charge, ecranSurQuestion("q1")), { quoi: "ignorer" });
    assert.equal(effetDeLaCharge(charge, ecranSurQuestion("q9")).quoi, "resolution");
    // Aucune question à l'écran : la toute première charge a par définition raison.
    assert.equal(effetDeLaCharge(charge, { quoi: "chargement", fin: true }).quoi, "resolution");
  });

  it("n'efface pas la question tenue avec un « pas encore », qui n'en porte aucune", () => {
    assert.deepEqual(effetDeLaCharge({ quoi: "pas-encore", dansMs: 4_000 }, ecranSurQuestion("q1")), { quoi: "ignorer" });
  });

  it("ne sort personne sur un introuvable ni sur un interdit", () => {
    // Un 404 sur `?tour=n` peut n'être qu'une ligne de contenu disparue chez
    // Hyphe — la base de contenu ne nous appartient pas et se lit seulement.
    // Ce n'est pas une sortie de partie, et il n'existe d'ici aucun chemin qui
    // en fasse une.
    assert.deepEqual(effetDeLaCharge({ quoi: "introuvable" }, ecranSurQuestion("q1")), { quoi: "ignorer" });
    assert.deepEqual(effetDeLaCharge({ quoi: "interdit" }, ecranSurQuestion("q1")), { quoi: "ignorer" });
  });

  it("reprend au direct sur un trop-tard, comme sur un état", () => {
    const etat = etatMinimal({ currentIndex: 3 });
    assert.deepEqual(effetDeLaCharge({ quoi: "trop-tard", etat }, ecranSurQuestion("q1")), { quoi: "etat", etat });
    assert.deepEqual(effetDeLaCharge({ quoi: "etat", etat }, ecranSurQuestion("q1")), { quoi: "etat", etat });
  });
});

describe("tableDeRoyale", () => {
  it("compte en lice sans les partis, les spectateurs ni ceux qui viennent de tomber", () => {
    const resolution = resolutionMinimale({
      sorts: [
        sort({ username: "debout" }),
        sort({ username: "tombe", viesAvant: 1, viesApres: 0, elimineIci: true }),
        sort({ username: "regarde", viesAvant: 0, viesApres: 0, spectateur: true }),
        sort({ username: "parti", abandonne: true }),
      ],
      suite: { quoi: "question", index: 2, question: questionFactice(), elapsedMs: -1_000, timerSeconds: 15 },
    });
    const table = tableDeRoyale(null, resolution, "debout");
    assert.equal(table.enLice, 1);
    // Mais la grille les garde TOUS : regarder est la moitié du mode.
    assert.equal(table.grille.length, 4);
    assert.equal(table.mesVies, 3);
  });

  it("lit la même table depuis l'état vivant, spectateurs compris", () => {
    const etat = etatMinimal({
      mesVies: 1,
      joueurs: [
        joueurVu({ username: "zoe", vies: 1 }),
        joueurVu({ username: "regarde", vies: 0, elimine: true }),
        joueurVu({ username: "parti", abandonne: true }),
      ],
    });
    const table = tableDeRoyale(etat, null, "zoe");
    assert.equal(table.grille.length, 3);
    assert.equal(table.enLice, 1);
    assert.equal(table.mesVies, 1);
  });
});

describe("deboutSiJePars", () => {
  it("ne compte que les survivants : une éliminée regarde, elle ne tient pas la partie", () => {
    // Le défaut que la confirmation de départ aurait montré en s'allumant : à
    // trois dont une éliminée, partir laisse UNE personne debout, et
    // quitterPartie la couronne. Compter les présents annonçait « elle continue
    // sans toi ».
    const etat = etatMinimal({
      joueurs: [
        joueurVu({ username: "zoe" }),
        joueurVu({ username: "tony", vies: 1 }),
        joueurVu({ username: "regarde", vies: 0, elimine: true }),
        joueurVu({ username: "parti", abandonne: true }),
      ],
    });
    const debout = deboutSiJePars(tableDeRoyale(etat, null, "zoe").grille, "zoe");
    assert.deepEqual(debout, ["tony"]);
    assert.match(consequenceDuDepart("playing", false, debout, "royale"), /s'arrêtera/);
  });

  it("lit les vies d'après le tour : qui vient de tomber ne tient plus debout", () => {
    const resolution = resolutionMinimale({
      sorts: [sort({ username: "zoe" }), sort({ username: "tombe", viesAvant: 1, viesApres: 0, elimineIci: true })],
    });
    assert.deepEqual(deboutSiJePars(tableDeRoyale(null, resolution, "zoe").grille, "zoe"), []);
  });
});


describe("figuresDeRoyale", () => {
  /** Une ligne de grille, seuls les champs que le balayage regarde. */
  const ligne = (username: string, o: Partial<LigneDeGrilleRoyale> = {}): LigneDeGrilleRoyale => ({
    username,
    avatar: null,
    abandonne: false,
    spectateur: false,
    elimineIci: false,
    vies: 3,
    blesse: false,
    ...o,
  });

  it("montre les vies d'AVANT tant que le balayage n'est pas passé", () => {
    // Sans ça il n'y a plus de spectacle : les cinquante figures afficheraient
    // leur résultat dès l'arrivée de la charge, et le balayage ne révélerait
    // rien qui ne soit déjà à l'écran.
    const grille = [ligne("a", { vies: 2, blesse: true }), ligne("b")];
    const avant = figuresDeRoyale(grille, ["a", "b"], 0);
    assert.deepEqual(
      avant.map((f) => [f.ligne.username, f.vies, f.revelee]),
      [
        ["a", 3, false],
        ["b", 3, false],
      ],
    );
    const apres = figuresDeRoyale(grille, ["a", "b"], 1);
    assert.deepEqual(
      apres.map((f) => [f.ligne.username, f.vies, f.revelee]),
      [
        ["a", 2, true],
        ["b", 3, false],
      ],
    );
  });

  it("révèle tout de suite qui n'est pas dans l'ordre du balayage", () => {
    // `ordre` ne liste que les entrants du tour : spectateurs et partis n'y
    // sont pas. Les attendre les laisserait invisibles — et un `indexOf` qui
    // rend -1 les dirait « déjà tombés » avant même le départ du balayage, ce
    // qui est le même défaut par l'autre bout.
    const grille = [
      ligne("enJeu"),
      ligne("regarde", { vies: 0, spectateur: true }),
      ligne("parti", { abandonne: true }),
    ];
    const figures = figuresDeRoyale(grille, ["enJeu"], 0);
    assert.deepEqual(
      figures.map((f) => [f.ligne.username, f.revelee]),
      [
        ["enJeu", false],
        ["regarde", true],
        ["parti", true],
      ],
    );
  });

  it("garde toute la grille, dans son ordre, quel que soit l'avancement", () => {
    const grille = [ligne("a"), ligne("b"), ligne("c")];
    for (const tombes of [0, 1, 3, 99]) {
      assert.deepEqual(
        figuresDeRoyale(grille, ["c", "a"], tombes).map((f) => f.ligne.username),
        ["a", "b", "c"],
        `à ${tombes} tombés, la grille ne garde plus son ordre d'arrivée`,
      );
    }
  });
});

describe("le palier d'une royale", () => {
  it("donne le portrait tant que la table tient dans une colonne", () => {
    // Le palier suit LES SURVIVANTS et non le plafond : c'est ce qui fait
    // grandir les figures à mesure que le champ se vide.
    assert.equal(palierDeRoyale(2), "portrait");
    assert.equal(palierDeRoyale(8), "portrait");
    assert.equal(palierDeRoyale(12), "portrait");
  });

  it("passe à la carte de treize à vingt-huit", () => {
    assert.equal(palierDeRoyale(13), "carte");
    assert.equal(palierDeRoyale(22), "carte");
    assert.equal(palierDeRoyale(28), "carte");
  });

  it("passe à la pastille au-delà, jusqu'au plafond", () => {
    assert.equal(palierDeRoyale(29), "pastille");
    assert.equal(palierDeRoyale(50), "pastille");
  });

  it("tient les effectifs qu'une partie finie ou vide peut rendre", () => {
    // Zéro est réel : une royale peut finir sans personne debout, et l'écran
    // se dessine quand même.
    assert.equal(palierDeRoyale(0), "portrait");
    assert.equal(palierDeRoyale(-4), "portrait");
    // Au-delà du plafond, on ne casse pas : on reste au plus dense.
    assert.equal(palierDeRoyale(500), "pastille");
  });
});

describe("le temps d'une question de royale", () => {
  const t = (p: Partial<Parameters<typeof tempsDeRoyale>[0]>) =>
    tempsDeRoyale({
      elapsedMs: -5_000,
      balayageElapsedMs: 0,
      dureeBalayageMs: 4_000,
      lectureMs: 2_200,
      revelationEnCours: false,
      ...p,
    });

  it("montre la révélation tant que le client la tient, et elle seule décide", () => {
    // LA FENÊTRE EST CÔTÉ CLIENT, et c'est le correctif : ancrée sur l'horloge
    // du serveur, elle durait 1 100 ms quand un non-meneur reçoit sa charge
    // avec 700 à 2 700 ms de retard — deux joueurs sur trois ne la voyaient
    // jamais. Le balayage peut donc déjà courir dessous : c'est le prix, et il
    // vaut mieux que de ne rien montrer du tout.
    assert.equal(t({ revelationEnCours: true }), "revelation");
    assert.equal(t({ revelationEnCours: true, balayageElapsedMs: 3_000 }), "revelation");
  });

  it("montre la grille pendant tout le balayage", () => {
    assert.equal(t({ balayageElapsedMs: 0 }), "grille");
    assert.equal(t({ balayageElapsedMs: -900 }), "grille");
    assert.equal(t({ balayageElapsedMs: 3_999 }), "grille");
  });

  it("rend l'écran à la question dès la grille finie", () => {
    assert.equal(t({ elapsedMs: -800, balayageElapsedMs: 4_000 }), "lecture");
    assert.equal(t({ elapsedMs: -1, balayageElapsedMs: 4_500 }), "lecture");
  });

  it("rend l'écran à la question SOUS le passage de sortie, avant la fin de la grille", () => {
    // Le passage se rouvre sur la question : elle doit être là dessous, posée
    // et encore muette, pour que sa lecture ne parte qu'une fois l'écran
    // découvert. La grille cède donc la place à la bascule du passage.
    assert.equal(t({ elapsedMs: -3_000, balayageElapsedMs: 3_399, grilleCedeAvantMs: 600 }), "grille");
    assert.equal(t({ elapsedMs: -2_800, balayageElapsedMs: 3_400, grilleCedeAvantMs: 600 }), "lecture");
  });

  it("ne laisse pas une révélation en retard cacher la question suivante", () => {
    // La révélation court à partir de l'arrivée de la charge CHEZ CE JOUEUR :
    // un onglet gelé, rendu pendant la question suivante, la lançait par-dessus
    // son chrono — la question restait cachée, et le silence coûte une vie.
    // Elle ne l'emporte que tant que la grille n'a pas rendu l'écran.
    assert.equal(t({ revelationEnCours: true, elapsedMs: 500, balayageElapsedMs: 6_700 }), "reponse");
    assert.equal(t({ revelationEnCours: true, elapsedMs: -900, balayageElapsedMs: 3_500, grilleCedeAvantMs: 600 }), "lecture");
  });

  it("passe à la réponse quand le chrono part", () => {
    assert.equal(t({ elapsedMs: 0, balayageElapsedMs: 5_000 }), "reponse");
    assert.equal(t({ elapsedMs: 9_000, balayageElapsedMs: 14_000 }), "reponse");
  });

  it("compte trois, deux, un avant la toute première question", () => {
    // LE DÉCOMPTE EXISTAIT DANS LA DATE ET PAS À L'ÉCRAN. Le serveur réserve
    // trois secondes devant la première question (`salle.ts`), mais la royale
    // n'avait aucune phase pour les montrer : huit secondes s'écoulaient entre
    // le clic « Lancer » et le premier geste jouable, sans rien qui compte.
    //
    // La première question est la seule sans résolution en main, donc la seule
    // où il n'y a rien à balayer : c'est ce qui la distingue, sans drapeau.
    assert.equal(t({ dureeBalayageMs: 0, elapsedMs: -5_000, lectureMs: 2_200 }), "decompte");
    assert.equal(t({ dureeBalayageMs: 0, elapsedMs: -2_201, lectureMs: 2_200 }), "decompte");
    assert.equal(t({ dureeBalayageMs: 0, elapsedMs: -2_200, lectureMs: 2_200 }), "lecture");
  });

  it("ne montre ni révélation ni grille quand il n'y a rien à balayer", () => {
    // L'état vivant : pas de résolution en main, donc aucun tour à rejouer.
    // Sans cette garde, une question s'ouvrirait sur une grille vide.
    assert.equal(t({ dureeBalayageMs: 0, elapsedMs: -4_000, balayageElapsedMs: -4_000, lectureMs: 2_200 }), "decompte");
    assert.equal(t({ dureeBalayageMs: 0, elapsedMs: 3_000, balayageElapsedMs: 3_000 }), "reponse");
    // Et une révélation sans tour à révéler n'existe pas non plus.
    assert.equal(t({ dureeBalayageMs: 0, elapsedMs: 3_000, revelationEnCours: true }), "reponse");
  });
});

describe("le chargement dit ce qu'il attend", () => {
  it("annonce la fin quand la partie est finie et que le classement arrive", () => {
    // LE MOMENT LE PLUS IMPORTANT DU MODE PASSAIT PAR UN ÉCRAN DE NON-JEU.
    // Une partie finie dont la résolution finale n'est pas encore en main rend
    // « chargement » — et l'écran y montrait la roue générique du cadriciel,
    // entre la dernière élimination et le couronnement.
    const ecran = ecranDeRoyale(etatMinimal({ status: "finished" }), null, "pierre");
    assert.deepEqual(ecran, { quoi: "chargement", fin: true });
  });

  it("reste un chargement ordinaire quand on ne sait encore rien", () => {
    assert.deepEqual(ecranDeRoyale(null, null, "pierre"), { quoi: "chargement", fin: false });
  });
});

describe("ce que la grille compte et grandit pendant qu'elle balaie", () => {
  const ligne = (username: string, o: Partial<LigneDeGrilleRoyale> = {}): LigneDeGrilleRoyale => ({
    username,
    avatar: null,
    abandonne: false,
    spectateur: false,
    elimineIci: false,
    vies: 3,
    blesse: false,
    ...o,
  });

  /** Trois en lice, dont deux qui sortent sur ce tour. */
  const grille = [
    ligne("tient"),
    ligne("sort", { vies: 0, elimineIci: true, blesse: true }),
    ligne("sort2", { vies: 0, elimineIci: true, blesse: true }),
  ];
  const ordre = ["tient", "sort", "sort2"];

  it("décompte au fil du balayage, et pas d'un seul saut", () => {
    // LE COMPTEUR SAUTAIT DE 50 À 38 SANS QU'ON VOIE LA DIFFÉRENCE, alors que
    // c'est l'information que le mode raconte. Il suit maintenant le balayage :
    // chaque figure qui tombe en retire une, au moment où elle tombe.
    assert.equal(enLiceAuFilDuBalayage(figuresDeRoyale(grille, ordre, 0), 3), 3);
    assert.equal(enLiceAuFilDuBalayage(figuresDeRoyale(grille, ordre, 1), 3), 3, "la première tient : rien à retirer");
    assert.equal(enLiceAuFilDuBalayage(figuresDeRoyale(grille, ordre, 2), 3), 2);
    assert.equal(enLiceAuFilDuBalayage(figuresDeRoyale(grille, ordre, 3), 3), 1);
  });

  it("ne compte pas deux fois qui était déjà sorti avant ce tour", () => {
    const avecSpectateur = [ligne("tient"), ligne("regarde", { vies: 0, spectateur: true })];
    // `regarde` n'est pas dans l'ordre du balayage : il est révélé d'emblée, et
    // il ne sort pas ICI — il était déjà dehors en entrant.
    assert.equal(enLiceAuFilDuBalayage(figuresDeRoyale(avecSpectateur, ["tient"], 0), 1), 1);
  });
});

describe("la fin d'une royale, à l'écran", () => {
  // Le dernier balayage — la dernière élimination et le vainqueur — était
  // préparé par le serveur et jamais joué : l'écran passait de la révélation
  // au classement.
  const duree = dureeDuBalayage(3);

  it("joue la révélation, puis le dernier balayage, puis le classement", () => {
    assert.equal(tempsDeFinDeRoyale({ balayageElapsedMs: -2_000, dureeBalayageMs: duree, revelationEnCours: true }), "revelation");
    assert.equal(tempsDeFinDeRoyale({ balayageElapsedMs: 500, dureeBalayageMs: duree, revelationEnCours: false }), "grille");
    assert.equal(tempsDeFinDeRoyale({ balayageElapsedMs: duree, dureeBalayageMs: duree, revelationEnCours: false }), "classement");
  });

  it("tient la grille entre la fin de la révélation et le départ du balayage", () => {
    // La révélation de chacun part à l'arrivée de sa charge : elle peut finir
    // un peu avant le balayage daté par le serveur. La grille attend alors,
    // figures encore debout, plutôt que de laisser passer le classement.
    assert.equal(tempsDeFinDeRoyale({ balayageElapsedMs: -300, dureeBalayageMs: duree, revelationEnCours: false }), "grille");
  });

  it("sans rien à balayer, va de la révélation au classement", () => {
    assert.equal(tempsDeFinDeRoyale({ balayageElapsedMs: 0, dureeBalayageMs: 0, revelationEnCours: false }), "classement");
  });
});
