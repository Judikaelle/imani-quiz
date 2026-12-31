import { and, eq } from "drizzle-orm";
import { partie, partieReponse } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { type PlayableQuestion, withoutSolution } from "@/lib/duel/etat";
import { LECTURE_MAX_MS, lectureDe } from "@/lib/duel/lecture";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import { choixTraduit, questionsDuLecteur } from "@/lib/multi/langue-du-lecteur";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds, type ReglageDuChrono } from "@/lib/duel/scoring";
import { emoteVive } from "@/lib/figure/emotes";
import { type EtatDePartie, lireEtatDePartie } from "@/lib/multi/etat";
import { arbitrerPartie } from "@/lib/multi/jeu";
import { DEPART_DU_REVEAL_MS, doitArbitrerMulti, meneurDe, plafondDe } from "@/lib/multi/regles";
import {
  classementRoyale,
  DUREE_MAX_DE_REVELATION_MS,
  dureeDuBalayage,
  estElimine,
  gigueDeCharniere,
  MARGE_DE_CHARNIERE_MS,
  PASSAGE_D_ENTREE_MS,
  questionCloseRoyale,
  type RangDeRoyale,
  REPLI_D_ARBITRAGE_ROYALE_MS,
  vainqueursRoyale,
} from "@/lib/multi/royale";
import { joueursDe } from "@/lib/multi/salle";
import { type PasDeTrajet, trajetDeSort } from "@/lib/multi/trajet";
import { type MotDeLaFin, motDeLaFin } from "@/lib/multi/trappe";

/**
 * Ce qu'un joueur de Battle Royale demande à son serveur : une fois par
 * question, à l'échéance, et rien entre-temps.
 *
 * La charge porte le balayage entier — qui a répondu, qui avait juste, les
 * vies d'avant et d'après, qui tombe, dans quel ordre les figures se
 * révèlent — ET la question suivante. C'est cette seconde moitié qui fait
 * tomber le compte de quatre requêtes par question à deux : les « deux
 * charnières » du spec n'en font qu'une.
 *
 * Ce qu'elle ne porte pas, délibérément : pas de score, pas de certitude, pas
 * de classement — le mode n'en a pas — et pas de pastilles « untel a
 * répondu » en direct. Les montrer coûterait exactement le sondage à une
 * requête par seconde qu'on est venu supprimer.
 */

export interface SortDeJoueur {
  username: string;
  avatar: string | null;
  /** Le silence n'est pas une erreur ; il coûte la même chose. La grille les distingue. */
  aRepondu: boolean;
  choix: string | null;
  juste: boolean;
  viesAvant: number;
  viesApres: number;
  /** Vient de tomber à zéro sur CE tour : c'est lui qu'on met en scène. */
  elimineIci: boolean;
  /** Était déjà éliminé en entrant dans ce tour : figure grise, aucune animation. */
  spectateur: boolean;
  /**
   * L'emote qu'il joue en ce moment — l'emoji, tel quel. Vide s'il n'en joue
   * aucune ; l'écran le montre, puis l'ignore.
   */
  emote: string | null;
  /** A fermé l'onglet : ni blessé ni éliminé, absent. */
  abandonne: boolean;
  /**
   * Les cases choisies l'une après l'autre, que la trappe rejoue
   * (lib/multi/trajet.ts) ; vide pour le silence. Finit toujours sur `choix`.
   */
  trajet: PasDeTrajet[];
}

export type SuiteDeRoyale =
  | {
      quoi: "question";
      index: number;
      /** Sans la solution — withoutSolution, comme EtatDePartie.question. */
      question: PlayableQuestion;
      /** Une durée, négative pendant le balayage puis la lecture. La convention de questionElapsedMs. */
      elapsedMs: number;
      /** Le chrono de CETTE question, selon la version de la partie — voir questionTimerSeconds. */
      timerSeconds: number;
    }
  | {
      quoi: "fin";
      vainqueurs: string[];
      /**
       * Le classement des cinquante — la décision de Pierre sur la fin d'une
       * royale : l'écran des vainqueurs AVEC le classement, mais sans le
       * projecteur.
       *
       * Ici et non dans `EtatDePartie` : le critère d'ordre est
       * `elimine_au_tour`, une colonne que `JoueurVu` ne porte pas et qui n'a
       * de sens que dans ce mode. Le classement par points de `lireEtatDePartie`
       * ne répondrait pas — une royale ne compte pas de points — et le
       * recomposer côté navigateur demanderait d'exposer cette colonne à tous
       * les écrans pour un seul.
       *
       * Une charge calculée UNE fois, et c'est ce qui sépare ce classement du
       * projecteur : le projecteur remettrait cinquante onglets à une requête
       * par seconde pendant des dizaines de questions.
       */
      classement: RangDeRoyale[];
    };

export interface ResolutionDeTour {
  /** La question résolue. Le client refuse une charge qui n'est pas celle qu'il tient. */
  tour: number;
  questionId: string;
  /**
   * Qui arbitre la prochaine charnière.
   *
   * Dit ici parce qu'un client aux charnières ne relit plus l'état vivant : il
   * n'apprendrait pas qu'il vient d'hériter du rôle. Or c'est le meneur qui
   * part en tête (voir gigueDeCharniere) ; sans ce champ, un meneur qui s'en
   * va laisse une table où personne ne prend l'avance, et les cinquante
   * reçoivent « pas encore » à chaque question jusqu'à la fin.
   */
  meneur: string | null;
  /** La solution, enfin dite. */
  solution: string;
  /**
   * L'énoncé et les propositions de la question résolue. Le client les a eus
   * à l'écran — mais pas celui qui arrive en route, et la trappe dessine une
   * case par proposition, choisie ou non.
   */
  enonce: string;
  propositions: string[];
  /**
   * Son illustration, s'il y en a une : la trappe se joue sur l'écran même de
   * la question, et sa carte d'énoncé doit avoir la hauteur qu'elle avait.
   */
  image: string | null;
  /** Le chrono de la question résolue : la trappe y ramène chaque trajet. */
  chronoMs: number;
  /**
   * Ce qu'une personne qui a eu juste dit à la fin de la trappe : l'astuce de
   * la question, ou à défaut son information complémentaire (lib/multi/trappe.ts).
   */
  motDeLaFin: MotDeLaFin | null;
  /** Combien ont choisi quoi — le seul agrégat du mode, et il fait la moitié du spectacle. */
  parChoix: Record<string, number>;
  /** Le sort de TOUT LE MONDE : la grille montre aussi les éliminés et les partis. */
  sorts: SortDeJoueur[];
  /** Ceux qui entraient en jeu sur ce tour, dans l'ordre d'arrivée dans la salle : la trappe les met en scène. */
  ordre: string[];
  /**
   * Depuis quand le balayage court, vu du serveur. Une durée, pas une date.
   *
   * **Négative jusqu'à une seconde**, et c'est voulu : nextWholeSecond arrondit
   * le départ de la question suivante à la seconde pleine, et l'ancre est ce
   * départ moins la lecture et le balayage. Le client attend ce reliquat —
   * même convention que questionElapsedMs, qui est négatif pendant le décompte.
   *
   * Ce qu'elle NE PORTE PAS : le départ du projecteur lui-même. Un écran qui
   * voudra l'afficher — le futur écran de royale — devra le recomposer :
   * `balayageElapsedMs + dureeDuBalayage(ordre.length) + DEPART_DU_REVEAL_MS`
   * (lib/multi/regles.ts), l'exact inverse de la formule qui date
   * `revealStartedAt` dans jeu.ts et salle.ts. Ce n'est pas un défaut à
   * corriger ici : c'est ce que cet écran devra faire, et rien d'autre ne le
   * dit — sans cette ligne, il aurait fallu redécouvrir la formule en lisant
   * jeu.ts plutôt qu'en la lisant sur la charge qu'on reçoit déjà.
   */
  balayageElapsedMs: number;
  suite: SuiteDeRoyale;
}

export type LectureDeResolution =
  | { quoi: "resolution"; resolution: ResolutionDeTour }
  /** Pas encore arbitré : le client redemande dans `dansMs`. */
  | { quoi: "pas-encore"; dansMs: number }
  /** Le serveur a dépassé ce tour : on saute le balayage et on reprend au direct. */
  | { quoi: "trop-tard"; etat: EtatDePartie }
  | { quoi: "introuvable" }
  | { quoi: "interdit" };

/**
 * Ce que la route `/api/royale/[id]` rend, TOUTES ses formes.
 *
 * `LectureDeResolution` n'en décrivait que cinq ; il en manquait une, et elle
 * est celle du salon. Sans `?tour`, la route ne répond pas une lecture de
 * résolution du tout — elle répond l'état vivant, sous la forme
 * `{ quoi: "etat", etat }`, que `lireResolution` n'a aucune raison de
 * connaître : il n'existe que sur l'autre branche de la route. Un écran typé
 * sur `LectureDeResolution` seule aurait donc reçu, au tout premier montage et
 * à chaque retour au direct (`urlDeRoyale` retombe sur l'état vivant passé deux
 * échecs), une charge dont son `switch` n'a pas la branche — la forme même du
 * défaut que la docstring de `prochainDelaiDeRoyalePourCharge` décrit.
 *
 * La route ANNOTE sa réponse avec ce type, et c'est le seul filet possible
 * ici : une route ne se teste pas sans monter un serveur, donc c'est le
 * compilateur, pas `npm test`, qui garde ces deux formes d'accord.
 */
export type ReponseDeRoyale = LectureDeResolution | { quoi: "etat"; etat: EtatDePartie };

/**
 * Ce que l'écran du Battle Royale garde en mémoire entre deux réponses du
 * serveur — la dernière réponse reçue, ou rien avant la première.
 *
 * Un simple alias, posé ici pour que l'écran (lib/multi/royale-ecran.ts)
 * n'ait pas à redire la forme de `ReponseDeRoyale` plus `null`. Aucun
 * test ne peut le voir échouer : seul le typage de sa construction le tient
 * droit — c'est le compilateur, pas `npm test`, qui gardera qu'un `null` non
 * traité reste un cas de figure et non un oubli.
 */
export type ChargeDeRoyale = ReponseDeRoyale | null;

/** Ce que l'adresse demande : l'état vivant, ou la résolution d'un tour. */
export type DemandeDeRoyale = { quoi: "etat" } | { quoi: "tour"; tour: number } | { quoi: "invalide" };

/**
 * Lit le paramètre `tour` d'une adresse de royale.
 *
 * Pur, donc testable sans monter de serveur — et il faut le tester : une
 * route est une adresse qu'on peut appeler à la main, et un tour négatif, à
 * virgule ou démesuré indexerait `questionIds` n'importe où.
 */
export function tourDemande(brut: string | null): DemandeDeRoyale {
  if (brut === null) return { quoi: "etat" };
  if (brut.trim() === "") return { quoi: "invalide" };
  const tour = Number(brut);
  if (!Number.isInteger(tour) || tour < 0 || tour > 10_000) return { quoi: "invalide" };
  return { quoi: "tour", tour };
}

/**
 * La branche de fin, vainqueurs et classement tirés du MÊME relevé.
 *
 * Écrite une fois plutôt qu'aux deux appels : les deux valeurs se calculent sur
 * la même carte de `elimine_au_tour`, et `classementRoyale` s'accorde avec
 * `vainqueursRoyale` sur le rang 1 (un test de royale.test.ts le tient). Les
 * composer séparément, à partir de deux cartes reconstruites, laisserait cette
 * concordance à la vigilance de l'appelant.
 */
function finDeRoyale(joueurs: { username: string; vies: number; abandonne: boolean; elimineAuTour: number | null }[]) {
  const tours = new Map(
    joueurs.flatMap((j) => (j.elimineAuTour === null ? [] : [[j.username, j.elimineAuTour] as const])),
  );
  return {
    quoi: "fin" as const,
    vainqueurs: vainqueursRoyale(joueurs, tours),
    classement: classementRoyale(joueurs, tours),
  };
}

/** Le chrono effectif d'une question — celui de la version de la partie, voir questionTimerSeconds. */
async function limiteDe(questionId: string, partie: ReglageDuChrono & { langue?: string | null }): Promise<number> {
  // Dans la langue de la partie : le chrono des parties anciennes dépend de la
  // longueur de l'énoncé, celui qu'ont lu les joueurs.
  const q = (await getQuestionsByIds([questionId], langueDeLaPartie(partie))).get(questionId) ?? null;
  return questionTimerSeconds(q, partie) * 1000;
}

/**
 * Arbitre puis lit, comme etatDePartiePourLecteur — à une différence près, et
 * c'est tout le gain du mode : on ne demande l'arbitrage que si CE lecteur y a
 * droit à cet instant. Le meneur toujours, les autres passé le repli.
 * etatDePartiePourLecteur appelle arbitrerPartie pour tout le monde, ce qui
 * relirait la partie et ses cinquante joueurs une seconde fois pour
 * quarante-neuf personnes qui n'arbitreront pas.
 */
export async function lireResolution(
  partieId: string,
  lecteur: string,
  tour: number,
  /** Celle où ce lecteur lit les questions ; celle de la partie sans elle (lib/multi/langue-du-lecteur.ts). */
  langue?: Langue,
): Promise<LectureDeResolution> {
  // Un tour qui n'est pas un rang de question. Sur une partie fraîche
  // `dernierFerme` vaut -1, si bien qu'un tour de -1 tombait pile sur
  // l'égalité, menait `questionIds[-1]` — donc `undefined` — jusqu'à
  // getQuestionsByIds, et jetait : une 500 sur l'adresse qui appelle ça.
  //
  // Gardé ici et pas seulement à l'entrée de la route : cette fonction est
  // exportée, l'écran l'appellera par d'autres chemins, et dans ce dépôt la
  // garde vit là où le dégât se produit.
  if (!Number.isInteger(tour) || tour < 0) return { quoi: "introuvable" };
  const db = getDuelDb();
  let p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  // Cette adresse ne sert que la royale : donner une résolution à une partie
  // classique lui ouvrirait un second chemin d'arbitrage.
  if (!p || p.modeDeJeu !== "royale") return { quoi: "introuvable" };
  let joueurs = await joueursDe(db, partieId);
  if (!joueurs.some((j) => j.username === lecteur)) return { quoi: "interdit" };

  const limitMs = await limiteDe(p.questionIds[p.currentIndex], p);
  if (
    p.status === "playing" &&
    doitArbitrerMulti(p, joueurs, lecteur, Date.now(), { limitMs, repliMs: REPLI_D_ARBITRAGE_ROYALE_MS })
  ) {
    await arbitrerPartie(partieId, lecteur);
    p = (await db.select().from(partie).where(eq(partie.id, partieId)).get()) ?? p;
    joueurs = await joueursDe(db, partieId);
  }

  if (p.status !== "playing" && p.status !== "finished") {
    const etat = await lireEtatDePartie(partieId, lecteur, { langue });
    return etat ? { quoi: "trop-tard", etat } : { quoi: "introuvable" };
  }

  // Le dernier tour fermé. Deux fins possibles, et elles ne se ressemblent
  // pas : une royale close par arbitrerPartie s'est arrêtée SUR sa question
  // courante (la liste y est même ramenée quand c'est une élimination qui
  // l'a close), tandis qu'une royale que `quitterPartie` termine — le dernier
  // debout parce que les autres sont partis — n'a fermé AUCUNE question. Ce
  // tour-là rend donc une résolution où personne ne perd de vie ; c'est
  // exact, et `suite.quoi === "fin"` est ce que l'écran doit regarder.
  const dernierFerme = p.status === "playing" ? p.currentIndex - 1 : p.currentIndex;

  if (tour > dernierFerme) {
    // Le meneur n'a pas encore écrit — ou son onglet est fermé et le repli
    // n'est pas atteint. On dit quand redemander plutôt que de laisser le
    // client deviner : sans ça, quarante-neuf replis exponentiels.
    const elapsedMs = p.questionStartedAt ? Date.now() - p.questionStartedAt.getTime() : 0;
    // La gigue du DEMANDEUR, remise ici : sans elle, « revenez dans
    // limitMs + REPLI − elapsedMs » vise un instant ABSOLU, le même pour
    // les cinquante — la gigue s'annulerait exactement au rattrapage, et le
    // repli d'arbitrage recevrait quarante-neuf demandes dans la même
    // milliseconde.
    const gigue = gigueDeCharniere(partieId, tour, lecteur, lecteur === meneurDe(p.hostUsername, joueurs));
    // La borne haute qui manquait ENTIÈREMENT à cette réponse. Un
    // `questionStartedAt` absurde — corrompu, daté dans le futur — rend
    // `elapsedMs` très négatif, et la branche du dessous ferait alors
    // patienter CE client d'autant : c'est exactement le cas que cite la
    // docstring de PLAFOND_DE_CHARNIERE_MS (lib/reseau/charnieres.ts), et le
    // filet qui l'attrapait jusqu'ici vivait tout entier côté navigateur — dix
    // fois plus large (240 000 ms) parce qu'il doit aussi couvrir une
    // confusion secondes/millisecondes, et muet pour l'appelant : la requête
    // réussit, elle répond juste tard, donc aucun bandeau hors ligne ne le
    // dirait. La garde doit vivre là où le dégât se produit ; le filet client
    // ne suffit pas, il est dix fois trop large pour servir de première ligne.
    //
    // Le plus long délai qu'un client puisse LÉGITIMEMENT attendre : le
    // chrono de cette question, la marge, la gigue de CE demandeur, plus le
    // pire balayage possible (cinquante joueurs) et la plus longue lecture
    // qu'un énoncé puisse jamais imposer — le temps que la charnière suivante
    // peut mettre à s'ouvrir avant que quiconque ne reparle au serveur.
    const plafondDansMs =
      limitMs +
      MARGE_DE_CHARNIERE_MS +
      gigue +
      PASSAGE_D_ENTREE_MS +
      DUREE_MAX_DE_REVELATION_MS +
      dureeDuBalayage(plafondDe("royale")) +
      LECTURE_MAX_MS;
    return {
      quoi: "pas-encore",
      // DEUX BRANCHES, ET ELLES NE VISENT PAS LA MÊME CHOSE.
      //
      // Tant que la question n'est pas due, ce n'est pas un arbitrage qui
      // manque : il n'y a rien à arbitrer, et le demandeur est simplement en
      // avance. On lui rend sa charnière — le calcul même de
      // prochainDelaiDeRoyale, côté client — pour qu'il reparle une fois et
      // pas trois. Le repli d'arbitrage ici répondait « dans quatre secondes »
      // à qui avait douze secondes de question devant lui, et il redemandait
      // toutes les quatre secondes jusqu'à la fin de la question : le crochet
      // des charnières sonde immédiatement à chaque retour d'onglet visible et
      // à chaque retour de réseau, donc le cas est ordinaire, pas théorique.
      //
      // « Due » se lit sur la règle qui ferme la question, tolérance d'arrivée
      // comprise : un demandeur arrivé dans ce dixième de seconde n'a rien à
      // arbitrer non plus, et le repli l'aurait renvoyé quatre secondes plus
      // tard au lieu de deux cents millisecondes.
      //
      // Passé l'échéance, viser la charnière rendrait un délai négatif, que le
      // plancher du client remonterait à cent millisecondes. C'est le repli
      // qu'on rend alors, décroissant à mesure qu'il approche — le `max` en
      // garde la marge comme plancher, et il n'y a pas de plafond à poser :
      // sur cette branche, `limitMs - elapsedMs` est négatif ou nul, et
      // `plafondDansMs` ci-dessus — une garde différente, qui mord seulement
      // si `elapsedMs` ou `limitMs` sont eux-mêmes corrompus — ne fait rien de
      // plus ici.
      dansMs: Math.min(
        plafondDansMs,
        !questionCloseRoyale(elapsedMs, limitMs)
          ? limitMs + MARGE_DE_CHARNIERE_MS + gigue - elapsedMs
          : Math.max(MARGE_DE_CHARNIERE_MS, limitMs + REPLI_D_ARBITRAGE_ROYALE_MS + gigue - elapsedMs),
      ),
    };
  }

  if (tour < dernierFerme) {
    // Seul le DERNIER tour fermé est reconstructible : `dernier_tour_perdu`
    // n'en porte qu'un, et c'est lui qui donne les vies d'avant. Un client
    // très en retard ne rejoue pas les balayages manqués — il reprend au
    // direct, qui est la seule chose qui l'intéresse encore.
    const etat = await lireEtatDePartie(partieId, lecteur, { langue });
    return etat ? { quoi: "trop-tard", etat } : { quoi: "introuvable" };
  }

  const questionId = p.questionIds[tour];
  const idSuivante = p.status === "playing" ? p.questionIds[p.currentIndex] : null;
  const parId = await getQuestionsByIds([questionId, ...(idSuivante ? [idSuivante] : [])], langueDeLaPartie(p));
  const question = parId.get(questionId);
  if (!question) return { quoi: "introuvable" };
  const lues = await questionsDuLecteur(p, parId, langue);
  const lue = lues.get(questionId)!;
  const dit = (choix: string) => choixTraduit(choix, question, lue);

  const reponses = await db
    .select({
      username: partieReponse.username,
      choice: partieReponse.choice,
      correct: partieReponse.correct,
      answeredAtMs: partieReponse.answeredAtMs,
      trajet: partieReponse.trajet,
    })
    .from(partieReponse)
    .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.questionId, questionId)))
    .all();

  const parChoix: Record<string, number> = {};
  for (const r of reponses) if (r.choice !== null) parChoix[dit(r.choice)] = (parChoix[dit(r.choice)] ?? 0) + 1;

  const sorts: SortDeJoueur[] = joueurs.map((j) => {
    const r = reponses.find((x) => x.username === j.username);
    // Les vies D'AVANT se reconstruisent : dernier_tour_perdu dit si cette
    // ligne a payé CE tour-ci. C'est ce qui rend la charge relisible à
    // l'identique — et aussi pourquoi seul le dernier tour l'est.
    const viesApres = j.vies;
    return {
      username: j.username,
      avatar: j.avatar,
      aRepondu: !!r,
      choix: r?.choice != null ? dit(r.choice) : null,
      juste: r?.correct ?? false,
      viesAvant: viesApres + (j.dernierTourPerdu === tour ? 1 : 0),
      viesApres,
      elimineIci: j.elimineAuTour === tour,
      spectateur: estElimine(j) && j.elimineAuTour !== null && j.elimineAuTour < tour,
      emote: emoteVive(j),
      abandonne: j.abandonne,
      trajet: trajetDeSort(r?.trajet ?? null, r?.choice != null ? { choix: r.choice, ms: r.answeredAtMs } : null).map((pas) => ({ ...pas, choix: dit(pas.choix) })),
    };
  });

  // Qui entrait en jeu sur ce tour, dans l'ordre d'arrivée dans la salle,
  // décidé par le SERVEUR : la trappe met ceux-là en scène, dans les mêmes
  // colonnes sur les cinquante écrans.
  const ordre = sorts.filter((s) => !s.abandonne && s.viesAvant > 0).map((s) => s.username);

  const suivante = idSuivante ? parId.get(idSuivante) : null;
  // Une partie ENCORE EN COURS dont la suite ne se compose pas n'est pas une
  // fin de partie. Le discriminant de `suite`, juste en dessous, est la
  // présence de l'énoncé suivant et non le statut : une ligne de contenu
  // disparue — la base de contenu appartient à Hyphe et se lit seulement, donc
  // elle change sous nos pieds — faisait annoncer une fin, vainqueurs nommés,
  // sur une partie `playing`, et l'écran l'aurait terminée pour tout le monde.
  //
  // On répond ce que cette fonction répond déjà quand le contenu de la question
  // RÉSOLUE manque, quelques lignes plus haut. Les voisins traitent le même cas
  // autrement — `lireEtatDePartie` rend `question: null`, `arbitrerPartie` un
  // énoncé vide — mais chacun dans sa propre convention, et celle-ci est la
  // nôtre.
  if (p.status === "playing" && !(suivante && p.questionStartedAt)) return { quoi: "introuvable" };
  const suite: SuiteDeRoyale =
    suivante && p.questionStartedAt
      ? {
          quoi: "question",
          index: p.currentIndex,
          question: withoutSolution(lues.get(suivante.id)!, p.id),
          elapsedMs: Date.now() - p.questionStartedAt.getTime(),
          timerSeconds: Math.round(questionTimerSeconds(suivante, p)),
        }
      : finDeRoyale(joueurs);

  // Depuis quand le balayage court. Le départ de la question suivante a été
  // daté en réservant le balayage PUIS la lecture : ce qui reste avant ce
  // départ, moins la lecture, est ce qui reste de balayage. À la fin d'une
  // partie il n'y a pas de question suivante pour servir d'ancre — mais la
  // colonne qui date le projecteur donne l'instant de clôture, ce qui évite
  // une colonne de plus.
  //
  // CETTE SECONDE BRANCHE DÉFAIT LA FORMULE DE `jeu.ts`, TERME POUR TERME :
  // le projecteur d'une royale est daté de la clôture plus le balayage plus
  // DEPART_DU_REVEAL_MS, donc les deux se retranchent ici. Les retirer d'un
  // seul côté fait basculer ce champ à ≈ -dureeDuBalayage — le client
  // attendrait la durée du balayage immobile, puis balaierait, pour finir
  // au-delà du départ du projecteur. `salle.ts` date le même projecteur de la
  // même façon quand le dernier debout termine : une constante unique ne peut
  // pas distinguer les deux chemins, donc les trois bougent ensemble.
  const balayageElapsedMs =
    suite.quoi === "question"
      ? // L'énoncé que CE lecteur reçoit : l'écran retranche la même lecture (royale-ecran.ts).
        dureeDuBalayage(ordre.length) + lectureDe(suite.question.question) + suite.elapsedMs
      : p.revealStartedAt
        ? Date.now() - (p.revealStartedAt.getTime() - DEPART_DU_REVEAL_MS - dureeDuBalayage(ordre.length))
        : 0;

  return {
    quoi: "resolution",
    resolution: {
      tour,
      questionId,
      meneur: meneurDe(p.hostUsername, joueurs),
      solution: lue.answer,
      enonce: lue.question,
      propositions: lue.choices ?? [],
      image: question.image ?? null,
      chronoMs: questionTimerSeconds(question, p) * 1000,
      motDeLaFin: motDeLaFin(lue),
      parChoix,
      sorts,
      ordre,
      balayageElapsedMs,
      suite,
    },
  };
}
