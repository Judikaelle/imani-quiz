import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { LECTURE_MAX_MS } from "@/lib/duel/lecture";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { useTestDb } from "@/lib/test-support/db";
import { DEPART_DU_REVEAL_MS, plafondDe } from "./regles";
import { lireResolution, tourDemande } from "./resolution";
import {
  AVANCE_DU_MENEUR_MS,
  DUREE_MAX_DE_REVELATION_MS,
  dureeDeRevelation,
  dureeDuBalayage,
  GIGUE_DE_CHARNIERE_MS,
  gigueDeCharniere,
  MARGE_DE_CHARNIERE_MS,
  PASSAGE_D_ENTREE_MS,
  REPLI_D_ARBITRAGE_ROYALE_MS,
  TOLERANCE_D_ARRIVEE_MS,
} from "./royale";
import { creerPartie, lancerPartie, quitterPartie, rejoindrePartie } from "./salle";
import { motDeLaFin } from "./trappe";

const HOTE = "demo:Pierre|aaa111";
const INVITE = "demo:Tony|bbb222";
const TIERS = "demo:Zoe|ccc333";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const lirePartie = async (id: string) => (await db.select().from(partie).where(eq(partie.id, id)).get())!;

async function limiteDe(id: string) {
  const p = await lirePartie(id);
  const qid = p.questionIds[p.currentIndex];
  return questionTimerSeconds((await getQuestionsByIds([qid])).get(qid) ?? null, p) * 1000;
}

const reculer = (id: string, ms: number) =>
  db.update(partie).set({ questionStartedAt: new Date(Date.now() - ms) }).where(eq(partie.id, id)).run();

/** Une royale à trois, lancée, première question ouverte depuis une seconde. */
async function royale(vies = 3) {
  const { id, code } = await creerPartie(HOTE, { count: 6, mode: "royale", viesInitiales: vies });
  await rejoindrePartie(code, INVITE);
  await rejoindrePartie(code, TIERS);
  await lancerPartie(id, HOTE);
  await reculer(id, 1_000);
  return { id, questionId: (await lirePartie(id)).questionIds[0] };
}

const repondre = (id: string, questionId: string, username: string, correct: boolean, choice: string) =>
  db
    .insert(partieReponse)
    .values({ partieId: id, username, questionId, correct, choice, answeredAtMs: 500, confidence: null })
    .run();

/**
 * Deux questions de démonstration choisies pour leur longueur, et c'est tout
 * leur intérêt : l'ancien `questionTimerSeconds` étirait le chrono au-delà de
 * quatre-vingt-dix caractères — `LONGUE` valait 17 s pour une base de 15. Le
 * chrono ne s'étire plus, et c'est sur `LONGUE` qu'on le vérifie : une
 * question courte garderait la base de toute façon.
 */
const LONGUE = "demo-21";
const COURTE = "demo-1";

/** Fixe les deux premières questions, sans toucher à la queue tirée au hasard. */
async function fixerLesDeuxPremieres(id: string) {
  const queue = (await lirePartie(id)).questionIds.filter((q) => q !== COURTE && q !== LONGUE);
  await db
    .update(partie)
    .set({ questionIds: [COURTE, LONGUE, ...queue] })
    .where(eq(partie.id, id))
    .run();
}

describe("la résolution d'un tour", () => {
  it("sert à une royale d'avant le chrono étiré qu'elle a toujours eu", async () => {
    // Une royale lancée avant le déploiement se joue jusqu'au bout avec son
    // chrono étiré : la servir au chrono réglé la ferait tourner, en pleine
    // partie, plus tôt que ce que l'écran annonçait. Toutes les parties
    // présentes au déploiement ont `chrono_version` à NULL — et c'est ici un
    // vrai chemin du serveur qui la lit, pas la fonction du barème seule.
    const { id } = await royale(3);
    await fixerLesDeuxPremieres(id);
    await db.update(partie).set({ chronoVersion: null }).where(eq(partie.id, id)).run();
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    const r = lu.resolution;
    assert.ok(r.suite.quoi === "question" && r.suite.question.id === LONGUE, "la question suivante n'est pas la longue");
    if (r.suite.quoi === "question") {
      assert.equal(r.suite.timerSeconds, 17, "une royale d'avant a perdu son chrono étiré en pleine partie");
    }
  });

  it("rend le sort de tout le monde, l'ordre du balayage et la question suivante", async () => {
    const { id } = await royale(3);
    await fixerLesDeuxPremieres(id);
    const questionId = COURTE;
    await repondre(id, questionId, HOTE, true, "A");
    await repondre(id, questionId, INVITE, false, "B");
    // Zoé se tait : le silence coûte la même chose qu'une erreur.
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    const r = lu.resolution;

    assert.equal(r.tour, 0);
    assert.equal(r.questionId, questionId);
    assert.equal(r.meneur, HOTE, "la charge ne dit pas qui arbitrera la prochaine charnière");
    assert.ok(r.solution.length > 0, "la solution n'est pas dite");
    assert.deepEqual(r.parChoix, { A: 1, B: 1 });

    const sort = (u: string) => r.sorts.find((s) => s.username === u)!;
    assert.deepEqual(
      { aRepondu: sort(HOTE).aRepondu, juste: sort(HOTE).juste, viesAvant: sort(HOTE).viesAvant, viesApres: sort(HOTE).viesApres },
      { aRepondu: true, juste: true, viesAvant: 3, viesApres: 3 },
    );
    assert.deepEqual(
      { aRepondu: sort(INVITE).aRepondu, juste: sort(INVITE).juste, viesAvant: sort(INVITE).viesAvant, viesApres: sort(INVITE).viesApres },
      { aRepondu: true, juste: false, viesAvant: 3, viesApres: 2 },
    );
    assert.equal(sort(TIERS).aRepondu, false, "le silence doit se distinguer d'une erreur");
    assert.equal(sort(TIERS).viesApres, 2);

    assert.deepEqual(r.ordre, [HOTE, INVITE, TIERS], "l'ordre du balayage n'est pas celui de la salle");
    assert.ok(r.suite.quoi === "question" && r.suite.index === 1, "la question suivante ne voyage pas avec la résolution");
    if (r.suite.quoi === "question") {
      assert.ok(r.suite.elapsedMs < 0, "le chrono de la question suivante a déjà commencé");
      assert.ok(!("answer" in r.suite.question), "la question suivante voyage avec sa solution");
      // Le chrono servi est celui du salon, même sur LONGUE : il s'étirait
      // jusqu'à deux fois et demie sur les questions longues, et 10 s réglées
      // en duraient 25 en jeu. C'est LONGUE qui fait mordre cette assertion —
      // une question courte aurait gardé la base de toute façon.
      const apres = await lirePartie(id);
      assert.equal(r.suite.question.id, LONGUE, "la question suivante n'est pas la longue");
      assert.equal(
        r.suite.timerSeconds,
        apres.timerSeconds,
        `le chrono servi (${r.suite.timerSeconds} s) n'est pas celui réglé au salon (${apres.timerSeconds} s)`,
      );
    }
    // NÉGATIF D'UN PASSAGE ET D'UNE RÉVÉLATION : le départ de la question
    // suivante réserve PASSAGE_D_ENTREE_MS puis la révélation de la question
    // — `dureeDeRevelation`, la première a sa feinte — avant le
    // balayage (jeu.ts), tandis que l'ancre du balayage est ce départ moins la
    // lecture et le balayage seulement. Ce champ part donc à -(passage +
    // révélation) et franchit zéro quand la grille commence. Sans la réserve du
    // passage, la révélation — qui ne part qu'à la réouverture du rideau —
    // mordait d'autant sur la grille.
    //
    // La seconde de marge en dessous est le reliquat d'arrondi de
    // nextWholeSecond : le client attend ce souffle immobile au lieu de
    // rattraper, plutôt qu'une grille qui démarre en cours de route.
    const avantLaGrille = PASSAGE_D_ENTREE_MS + dureeDeRevelation(0);
    assert.ok(
      r.balayageElapsedMs > -(avantLaGrille + 1_000) && r.balayageElapsedMs <= -avantLaGrille + 1,
      `le balayage est daté à ${r.balayageElapsedMs} ms, hors de la fenêtre de révélation attendue`,
    );
  });

  it("porte de quoi jouer la trappe : les trajets, les propositions, l'énoncé et son image, le chrono et le mot de la fin", async () => {
    // La scène rejoue la sélection de chacun puis fait dire le mot de la fin :
    // sans ces champs, elle ne saurait que la réponse finale, et ni le texte
    // des cases ni l'astuce ne seraient à l'écran d'un joueur arrivé en route.
    const { id } = await royale(3);
    await fixerLesDeuxPremieres(id);
    const q = (await getQuestionsByIds([COURTE])).get(COURTE)!;
    // Un trajet écrit par repondreMulti : deux pas à la manette.
    await db
      .insert(partieReponse)
      .values({
        partieId: id,
        username: HOTE,
        questionId: COURTE,
        correct: false,
        choice: "Sydney",
        answeredAtMs: 2_000,
        confidence: null,
        trajet: [
          { choix: "Melbourne", ms: 800, entree: "manette" },
          { choix: "Sydney", ms: 2_000, entree: "manette" },
        ],
      })
      .run();
    // Une ligne sans trajet — un bot, une réponse d'avant la colonne.
    await repondre(id, COURTE, INVITE, true, "Canberra");
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    const r = lu.resolution;
    const sort = (u: string) => r.sorts.find((s) => s.username === u)!;
    assert.deepEqual(sort(HOTE).trajet, [
      { choix: "Melbourne", ms: 800, entree: "manette" },
      { choix: "Sydney", ms: 2_000, entree: "manette" },
    ]);
    assert.deepEqual(sort(INVITE).trajet, [{ choix: "Canberra", ms: 500, entree: "souris" }]);
    assert.deepEqual(sort(TIERS).trajet, [], "le silence a un trajet");
    assert.deepEqual(r.propositions, q.choices);
    assert.equal(r.enonce, q.question);
    assert.equal(r.image, q.image);
    assert.equal(r.chronoMs, (await lirePartie(id)).timerSeconds * 1000);
    assert.ok(r.motDeLaFin, "la question de démonstration a une explication : le mot de la fin manque");
    assert.deepEqual(r.motDeLaFin, motDeLaFin(q));
  });

  it("met en scène qui vient de tomber, et laisse gris qui était déjà tombé", async () => {
    const { id, questionId } = await royale(1);
    await db
      .update(partieJoueur)
      .set({ vies: 0, elimineAuTour: -1 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, TIERS)))
      .run();
    await repondre(id, questionId, HOTE, true, "A");
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    const sort = (u: string) => lu.resolution.sorts.find((s) => s.username === u)!;
    assert.equal(sort(INVITE).elimineIci, true, "celui qui vient de tomber n'est pas signalé");
    assert.equal(sort(TIERS).spectateur, true, "celui qui regardait déjà est remis en scène");
    assert.ok(!lu.resolution.ordre.includes(TIERS), "un éliminé d'avant est encore dans le balayage");
    // INVITE tombe ici et TIERS était déjà tombé : Pierre reste seul debout, et
    // la partie se termine sur cette question. C'est la fin du mode, et elle
    // n'est asserie nulle part ailleurs.
    assert.equal(lu.resolution.suite.quoi, "fin", "une royale close par élimination annonce encore une question");
    if (lu.resolution.suite.quoi === "fin") {
      assert.deepEqual(lu.resolution.suite.vainqueurs, [HOTE], "le dernier debout n'est pas dit vainqueur");
      // Le classement des cinquante, décision de Pierre : la fin d'une royale
      // le montre, et c'est la branche `fin` qui le porte — l'état vivant ne
      // connaît pas `elimine_au_tour`, donc l'écran ne peut pas le recomposer.
      // TIERS est tombé au tour -1 (posé plus haut), INVITE à ce tour-ci : le
      // plus tardif passe devant.
      assert.deepEqual(
        lu.resolution.suite.classement.map((l) => [l.username, l.rang, l.sort, l.elimineAuTour]),
        [
          [HOTE, 1, "debout", null],
          [INVITE, 2, "elimine", 0],
          [TIERS, 3, "elimine", -1],
        ],
        "le classement de fin ne sort pas dans l'ordre des survivants puis des éliminés",
      );
    }
  });

  it("dit « pas encore » tant que la question n'est pas fermée, et renvoie à l'échéance", async () => {
    const { id } = await royale(3);
    const limite = await limiteDe(id);
    const depart = (await lirePartie(id)).questionStartedAt!.getTime();

    // L'écoulé qui sert le calcul est pris PENDANT l'appel : le délai rendu
    // tient donc entre ces deux instants, et l'encadrement est exact plutôt
    // qu'approché à la tolérance près.
    const avant = Date.now();
    const lu = await lireResolution(id, HOTE, 0);
    const apres = Date.now();
    if (lu.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${lu.quoi}`);

    // LA CHARNIÈRE, ET NON LE REPLI, et c'est le fond de ce test. La question
    // n'est pas encore due : le délai rendu doit viser son échéance — la
    // valeur même que prochainDelaiDeRoyale calcule côté client — et non le
    // repli d'arbitrage. Épingler le repli ici, ce qu'une version de ce test
    // faisait, laissait passer un serveur qui répond « dans 4 s » à un client
    // revenu d'un onglet caché avec douze secondes de question restante : il
    // redemandait alors toutes les quatre secondes jusqu'à la fin de la
    // question, et le silence acheté par les charnières tombait.
    const viseLaCharniere = (gigueMs: number, elapsedMs: number) => limite + MARGE_DE_CHARNIERE_MS + gigueMs - elapsedMs;
    // Le meneur n'a pas de gigue : c'est lui qui part en tête.
    assert.ok(
      lu.dansMs <= viseLaCharniere(0, avant - depart) && lu.dansMs >= viseLaCharniere(0, apres - depart),
      `le meneur est renvoyé dans ${lu.dansMs} ms au lieu de viser l'échéance (environ ${viseLaCharniere(0, avant - depart)} ms)`,
    );

    // La gigue du DEMANDEUR est dans le délai rendu, et c'est elle qui évite
    // quarante-neuf demandes dans la même milliseconde. Vue sans tirage : au
    // même instant, un non-meneur reçoit strictement plus que le meneur, sa
    // gigue valant au moins AVANCE_DU_MENEUR_MS. Comparer deux non-meneurs
    // entre eux serait capricieux : le `partieId` est tiré à chaque exécution,
    // et deux gigues peuvent coïncider.
    const suiveur = await lireResolution(id, INVITE, 0);
    if (suiveur.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${suiveur.quoi}`);
    assert.ok(
      suiveur.dansMs > lu.dansMs,
      `un non-meneur revient en même temps que le meneur (${suiveur.dansMs} ms contre ${lu.dansMs} ms)`,
    );
    assert.ok(
      suiveur.dansMs <= viseLaCharniere(AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS, avant - depart),
      `la gigue d'un non-meneur dépasse sa fenêtre (${suiveur.dansMs} ms)`,
    );
  });

  it("renvoie au repli d'arbitrage, et non à l'échéance, sur une question déjà dépassée", async () => {
    // Le pendant du test précédent, et il ne s'en déduit pas : l'échéance
    // passée, la viser rendrait un délai négatif que le plancher du client
    // remonterait à cent millisecondes — cinquante clients qui martèlent le
    // temps qu'un arbitrage atterrisse. C'est le repli qui vaut de ce côté, et
    // c'est le `max` qui le rend. Sans ce cas-là, un correctif qui viserait
    // TOUJOURS la charnière passerait aussi, et les deux branches ne seraient
    // pas distinguées.
    const { id } = await royale(3);
    const limite = await limiteDe(id);
    await reculer(id, limite + 1_000);
    const depart = (await lirePartie(id)).questionStartedAt!.getTime();

    // Un non-meneur : le meneur, lui, arbitrerait et fermerait la question.
    // Avant le repli, celui-ci n'arbitre pas — d'où le « pas encore ».
    const avant = Date.now();
    const lu = await lireResolution(id, INVITE, 0);
    const apres = Date.now();
    if (lu.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${lu.quoi}`);

    const gigue = gigueDeCharniere(id, 0, INVITE, false);
    const auRepli = (elapsedMs: number) => limite + REPLI_D_ARBITRAGE_ROYALE_MS + gigue - elapsedMs;
    assert.ok(
      lu.dansMs <= auRepli(avant - depart) && lu.dansMs >= auRepli(apres - depart),
      `dansMs vaut ${lu.dansMs} au lieu du repli d'arbitrage (environ ${auRepli(avant - depart)} ms)`,
    );
  });

  it("renvoie à la charnière, et non au repli, un demandeur arrivé pendant la tolérance d'arrivée", async (t) => {
    // La question n'est close qu'une fois la tolérance passée : arrivé
    // dedans, le meneur n'a encore rien à arbitrer, et la branche « échéance
    // dépassée » le renvoyait au repli — quatre secondes d'écran figé pour
    // toute la salle, au lieu de deux cents millisecondes.
    const { id } = await royale(3);
    const limite = await limiteDe(id);
    const depart = (await lirePartie(id)).questionStartedAt!.getTime();
    t.mock.method(Date, "now", () => depart + limite + TOLERANCE_D_ARRIVEE_MS / 2);
    const lu = await lireResolution(id, HOTE, 0);
    t.mock.restoreAll();
    if (lu.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${lu.quoi}`);
    assert.equal(lu.dansMs, MARGE_DE_CHARNIERE_MS - TOLERANCE_D_ARRIVEE_MS / 2);
  });

  it("n'arbitre pas pour un non-meneur avant le repli", async () => {
    // Le meneur arbitre à la charnière, les quarante-neuf autres lisent :
    // c'est tout le gain du mécanisme.
    const { id } = await royale(3);
    await reculer(id, (await limiteDe(id)) + 1_000);
    const lu = await lireResolution(id, INVITE, 0);
    assert.equal(lu.quoi, "pas-encore", "un non-meneur a arbitré à la charnière");
    assert.equal((await lirePartie(id)).currentIndex, 0);
  });

  it("plafonne dansMs même si questionStartedAt est corrompu, plutôt que de laisser un client attendre sans borne", async () => {
    // Le cas même que cite la docstring de PLAFOND_DE_CHARNIERE_MS côté
    // client (lib/reseau/charnieres.ts) : une confusion secondes/millisecondes,
    // un champ écrit par erreur — daté ici dans le futur, ce qui rend
    // `elapsedMs` très négatif côté serveur. SANS BORNE, la branche « en
    // avance » (`limitMs + MARGE + gigue - elapsedMs`) grandirait d'autant :
    // avec dix millions de millisecondes d'avance, dansMs vaudrait plus de dix
    // mille secondes. Avec la borne, il retombe sur le plus long délai qu'un
    // client puisse légitimement attendre, quel que soit l'`elapsedMs` reçu.
    const { id } = await royale(3);
    const limite = await limiteDe(id);
    await db
      .update(partie)
      .set({ questionStartedAt: new Date(Date.now() + 10_000_000) })
      .where(eq(partie.id, id))
      .run();

    // Un non-meneur : le meneur arbitrerait à chaque appel (voir
    // doitArbitrerMulti), ce qui ajouterait un mécanisme à ce test sans rien
    // changer à ce qu'il vérifie.
    const lu = await lireResolution(id, INVITE, 0);
    if (lu.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${lu.quoi}`);

    const gigue = gigueDeCharniere(id, 0, INVITE, false);
    const plafond =
      limite +
      MARGE_DE_CHARNIERE_MS +
      gigue +
      PASSAGE_D_ENTREE_MS +
      DUREE_MAX_DE_REVELATION_MS +
      dureeDuBalayage(plafondDe("royale")) +
      LECTURE_MAX_MS;
    assert.equal(
      lu.dansMs,
      plafond,
      `dansMs vaut ${lu.dansMs} au lieu du plafond ${plafond} — un questionStartedAt corrompu n'est plus rattrapé`,
    );
  });

  it("renvoie au direct un client trop en retard, sans balayage à rejouer", async () => {
    // dernier_tour_perdu ne porte qu'un tour : un balayage manqué ne se
    // reconstruit pas, et il ne doit pas s'essayer.
    const { id, questionId } = await royale(3);
    await repondre(id, questionId, HOTE, true, "A");
    await reculer(id, (await limiteDe(id)) + 1_000);
    await lireResolution(id, HOTE, 0);
    await reculer(id, (await limiteDe(id)) + 1_000);
    await lireResolution(id, HOTE, 1);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "trop-tard") return assert.fail(`attendu « trop tard », reçu ${lu.quoi}`);
    assert.equal(lu.etat.currentIndex, 2, "l'état rendu n'est pas le direct");
  });

  it("refuse qui n'est pas de la salle, et ignore une partie classique", async () => {
    const { id } = await royale(3);
    assert.equal((await lireResolution(id, "demo:Inconnu|zzz999", 0)).quoi, "interdit");

    const { id: classique, code } = await creerPartie(HOTE, { count: 3 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(classique, HOTE);
    assert.equal((await lireResolution(classique, HOTE, 0)).quoi, "introuvable", "la route de la royale sert une partie classique");
  });

  it("refuse un tour qui n'est pas un rang de question", async () => {
    // Sur une partie fraîche, `dernierFerme` vaut -1 : un tour de -1 tombait
    // pile sur l'égalité, et `questionIds[-1]` menait `undefined` jusqu'à
    // getQuestionsByIds, qui jette sur un startsWith — une 500 sur l'adresse
    // qui appellera ça.
    const { id } = await royale(3);
    for (const tour of [-1, -2, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal((await lireResolution(id, HOTE, tour)).quoi, "introuvable", `le tour ${tour} n'est pas refusé`);
    }
  });

  it("ne termine pas une partie en cours dont la question suivante est introuvable", async () => {
    // La base de contenu appartient à Hyphe et se lit seulement : une ligne
    // peut disparaître sous nos pieds. Le discriminant de `suite` étant la
    // présence de l'énoncé suivant et non le statut, la charge annonçait alors
    // une fin de partie — vainqueurs nommés — sur une partie encore en cours,
    // et l'écran l'aurait terminée pour tout le monde.
    const { id, questionId } = await royale(3);
    await db
      .update(partie)
      .set({ questionIds: [questionId, "demo-jamais-ecrite"] })
      .where(eq(partie.id, id))
      .run();
    await repondre(id, questionId, HOTE, true, "A");
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    assert.equal((await lirePartie(id)).status, "playing", "la partie s'est arrêtée : ce n'est plus le cas visé");
    assert.equal(lu.quoi, "introuvable", "une question suivante introuvable passe pour une fin de partie");
  });
});

describe("le dernier balayage d'une royale", () => {
  it("reçoit sa piste : le projecteur attend la grille, et l'ancre du balayage suit", async () => {
    // NEUF COMPTES, ET PAS DEUX. À deux, le balayage vaut cinq cents
    // millisecondes que l'arrondi de nextWholeSecond absorbe : le test ne
    // pourrait structurellement pas échouer, et c'est le piège qui a déjà
    // obligé une tâche précédente à mettre huit joueurs à table. À neuf il
    // vaut 2 250 ms, au-delà de l'arrondi. Des comptes de démonstration et non
    // des bots : ce sont eux qu'on balaie, et leurs réponses se posent à la
    // main — un bot en écrit une que son caractère décide, donc qui tombe et
    // combien restent debout ne serait plus à nous.
    const { id, code } = await creerPartie(HOTE, { count: 6, mode: "royale", viesInitiales: 1 });
    await Promise.all(Array.from({ length: 8 }, (_, i) => rejoindrePartie(code, `demo:B${i}|b${i}${i}${i}`)));
    await lancerPartie(id, HOTE);
    const aBalayer = (await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all()).length;
    assert.equal(aBalayer, 9, "la table n'a pas le monde attendu");

    const questionId = (await lirePartie(id)).questionIds[0];
    // L'hôte a juste, les huit autres se taisent : à une vie, huit tombent
    // ensemble et la royale s'arrête sur cette question. C'est le balayage le
    // plus important du mode — la dernière élimination et le vainqueur.
    await repondre(id, questionId, HOTE, true, "A");
    await reculer(id, (await limiteDe(id)) + 1_000);

    const cloture = Date.now();
    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    assert.equal(lu.resolution.suite.quoi, "fin", "la royale ne s'est pas arrêtée sur cette question");
    assert.equal(lu.resolution.ordre.length, 9, "le balayage ne porte pas les neuf");

    // Le passage d'entrée et la révélation se jouent AVANT le dernier balayage,
    // comme avant tous les autres : sans leur réserve, la grille finale était
    // finie quand la révélation s'achevait, et l'écran sautait au classement.
    const avantGrille = PASSAGE_D_ENTREE_MS + dureeDeRevelation(0);
    const p = await lirePartie(id);
    assert.ok(
      p.revealStartedAt!.getTime() >= cloture + avantGrille + dureeDuBalayage(aBalayer) + DEPART_DU_REVEAL_MS,
      `le projecteur part ${p.revealStartedAt!.getTime() - cloture} ms après la clôture, il en faut au moins ${avantGrille + dureeDuBalayage(aBalayer) + DEPART_DU_REVEAL_MS}`,
    );

    // Et l'ancre du balayage suit cette date, sinon elle rend son contraire :
    // `revealStartedAt - DEPART_DU_REVEAL_MS` défait littéralement la formule
    // de jeu.ts, donc la date repoussée sans l'ancre ferait attendre la durée
    // d'un balayage immobile avant de balayer — 2 250 ms ici, quatre secondes à
    // cinquante depuis la borne. Cette assertion-ci est verte aujourd'hui, et c'est
    // elle qui rougit si l'un des deux part sans l'autre.
    assert.ok(
      Math.abs(lu.resolution.balayageElapsedMs + avantGrille) < 1_000,
      `le dernier balayage est daté à ${lu.resolution.balayageElapsedMs} ms, il devait partir à ${-avantGrille}`,
    );
  });

  it("réserve aussi le passage et la révélation quand le dernier adversaire s'en va", async () => {
    // L'autre chemin vers la fin, par quitterPartie. resolution.ts date les
    // deux d'une même formule, qui ne peut pas les distinguer : ils bougent
    // ensemble, sinon ce chemin-ci balaierait sous la révélation.
    const { id } = await royale(3);
    await quitterPartie(id, INVITE);
    await quitterPartie(id, TIERS);
    assert.equal((await lirePartie(id)).status, "finished", "la royale ne s'est pas terminée au dernier debout");

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    assert.equal(lu.resolution.suite.quoi, "fin");
    const avantGrille = PASSAGE_D_ENTREE_MS + dureeDeRevelation(0);
    assert.ok(
      Math.abs(lu.resolution.balayageElapsedMs + avantGrille) < 1_000,
      `le dernier balayage est daté à ${lu.resolution.balayageElapsedMs} ms, il devait partir à ${-avantGrille}`,
    );
  });
});

describe("ce que l'adresse demande", () => {
  it("sans `tour`, c'est l'état vivant — le salon, une reconnexion", () => {
    assert.deepEqual(tourDemande(null), { quoi: "etat" });
  });

  it("avec un tour, c'est la résolution de ce tour", () => {
    assert.deepEqual(tourDemande("0"), { quoi: "tour", tour: 0 });
    assert.deepEqual(tourDemande("17"), { quoi: "tour", tour: 17 });
  });

  it("refuse ce qui n'est pas un index de question", () => {
    // Une route est une adresse qu'on peut appeler à la main : ces quatre-là
    // indexeraient questionIds n'importe où, ou pas du tout.
    for (const brut of ["", " ", "-1", "1.5", "abc", "1e9"]) {
      assert.deepEqual(tourDemande(brut), { quoi: "invalide" }, `« ${brut} » est passé`);
    }
  });
});
