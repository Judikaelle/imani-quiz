/**
 * Les règles pures de l'écran du Battle Royale, hors React.
 *
 * Seul endroit de l'écran où le rouge est atteignable : ce dépôt n'a aucun
 * harnais de rendu React, donc tout ce qui resterait dans le composant ne
 * serait gardé par rien. Ce module extrait donc tout ce qui peut l'être — le
 * prochain délai de sondage, l'adresse à interroger, l'avancement du
 * balayage, la ligne de grille — pour que ce soit ici, et pas dans le
 * composant, que la mutation puisse mordre.
 */

import type { PlayableQuestion } from "@/lib/duel/etat";
import { lectureDe } from "@/lib/duel/lecture";
import type { EtatDePartie, JoueurVu } from "@/lib/multi/etat";
import type { ChargeDeRoyale, ReponseDeRoyale, ResolutionDeTour, SortDeJoueur } from "@/lib/multi/resolution";
import {
  CADENCE_DU_SALON_MS,
  dureeDuBalayage,
  gigueDeCharniere,
  prochainDelaiDeRoyale,
  type RangDeRoyale,
} from "@/lib/multi/royale";
import { estHorsLigne } from "@/lib/reseau/sondage";

/**
 * Dans combien de temps reparler au serveur, une fois cette charge reçue —
 * ou avant la toute première, quand il n'y en a encore aucune.
 *
 * C'est le `prochainDelaiMs` de `useSondageAuxCharnieres` (lib/reseau/
 * charnieres.ts). `delaiDeCharniere` ne l'appelle QUE quand `echecs === 0`,
 * mais peut alors le faire avec `recu === null` — au tout premier montage,
 * avant que la moindre réponse ne soit arrivée. Une fonction qui suppose une
 * charge déjà présente, ou qui lit `charge.resolution.suite.elapsedMs` sans
 * distinguer `charge.quoi`, reçoit `undefined` sur les formes qui n'ont pas
 * ce champ : `undefined - nombre` rend `NaN`, que `delaiDeCharniere`
 * convertit en `DELAI_MAX_MS` (8 s) sans un mot. RIEN NE PLANTERAIT — le
 * mode deviendrait juste trois fois plus bavard, à un rythme qui ressemble à
 * un fonctionnement normal. C'est exactement pour ça que chacune des sept
 * formes de `ChargeDeRoyale` (`null` compris) a ici sa propre réponse,
 * plutôt qu'une lecture qui suppose la forme la plus fréquente :
 *
 * - `null` : rien reçu encore, cadence du salon ;
 * - `etat` : l'état vivant, la réponse de la route SANS `?tour` — le salon,
 *   et le retour au direct que `urlDeRoyale` demande passé deux échecs. Cadence
 *   du salon, et ça ne coûte qu'UNE requête de trop même en pleine question :
 *   la suivante repart sur `?tour=n`, et le serveur y répond « pas-encore »
 *   avec la charnière visée. Viser la charnière d'ici demanderait de refaire le
 *   calcul du serveur sur un second jeu de champs, pour économiser cette
 *   requête-là ;
 * - `pas-encore` : le serveur a DÉJÀ calculé ce délai — sa propre charnière,
 *   gigue comprise (voir la docstring de `dansMs`, resolution.ts) — le
 *   redemander ici serait le recalculer en double, avec le risque de
 *   diverger de ce que le serveur a réellement visé ;
 * - `resolution` dont la suite est une `question` : la seule forme qui porte
 *   de quoi viser la PROCHAINE charnière, avec la même formule que le
 *   serveur emploie pour la charnière courante — `prochainDelaiDeRoyale`,
 *   armée de la gigue de CE lecteur pour le tour suivant ;
 * - `resolution` dont la suite est `fin`, `trop-tard`, `introuvable`,
 *   `interdit` : rien à viser, cadence du salon.
 */
export function prochainDelaiDeRoyalePourCharge(charge: ChargeDeRoyale, partieId: string, monUsername: string): number {
  if (charge === null) return CADENCE_DU_SALON_MS;
  switch (charge.quoi) {
    case "pas-encore":
      return charge.dansMs;
    case "resolution": {
      const { suite, tour, meneur } = charge.resolution;
      if (suite.quoi !== "question") return CADENCE_DU_SALON_MS;
      const prochainTour = tour + 1;
      const gigueMs = gigueDeCharniere(partieId, prochainTour, monUsername, meneur === monUsername);
      return prochainDelaiDeRoyale({ quoi: "question", elapsedMs: suite.elapsedMs, limitMs: suite.timerSeconds * 1000 }, gigueMs);
    }
    case "etat":
    case "trop-tard":
    case "introuvable":
    case "interdit":
      return CADENCE_DU_SALON_MS;
  }
}

/**
 * L'adresse à interroger : ce tour précis, ou l'état vivant.
 *
 * Seul chemin de sortie d'un 404 sur cette route : `useSondageAuxCharnieres`
 * jette tout ce qui n'est pas 2xx sans le lire (charnieres.ts), donc un
 * `?tour=n` qui ne correspond plus à rien — une course avec `trop-tard`, un
 * tour sauté — resterait un 404 muet aussi longtemps qu'on continuerait à le
 * redemander tel quel. Passé deux échecs, ce module laisse tomber `?tour` :
 * l'état vivant, lui, répond tant que la partie existe. Le seuil n'est pas
 * choisi ici : c'est celui, déjà arrêté, du bandeau hors ligne
 * (`estHorsLigne`, lib/reseau/sondage.ts) — la réutiliser plutôt que
 * recopier `2` évite qu'un futur réglage de l'un dérive de l'autre en
 * silence.
 */
export function urlDeRoyale(partieId: string, tour: number | null, echecs: number): string {
  const base = `/api/royale/${partieId}`;
  if (tour === null || estHorsLigne(echecs)) return base;
  return `${base}?tour=${tour}`;
}

/**
 * Combien d'avatars ont déjà chuté, ce nombre de millisecondes après le
 * départ du balayage.
 *
 * `balayageElapsedMs` NÉGATIF est le cas NORMAL, pas un cas limite : la
 * grille n'a pas commencé à balayer tant que la lecture de l'énoncé
 * précédent n'est pas finie (voir la docstring de `balayageElapsedMs`,
 * resolution.ts), et ce champ passe le plus clair de son temps sous zéro.
 *
 * `Math.min(aBalayer, …)` couvre l'onglet qui revient d'un long gel : un
 * écoulé énorme ne doit pas rendre plus que ce qu'il y a à balayer.
 *
 * PAS de plancher codé en dur sur `balayageElapsedMs` (pas de « au plus
 * -1000 ms ») : l'ancre serveur compte les joueurs encore `enJeu` AVANT le
 * décompte des vies, tandis qu'`ordre` (le nombre à balayer, ici
 * `aBalayer`) ne garde que les présents à la LECTURE de la résolution — un
 * joueur qui ferme son onglet PENDANT le balayage retire une tête d'`ordre`
 * sans changer l'ancre, et creuse l'écart de `cadenceMs` par départ, sans
 * plafond connaissable d'ici. La seule garantie qu'on peut écrire est que le
 * résultat ne descend jamais sous zéro, quelle que soit l'ampleur de cet
 * écart.
 */
export function avatarsTombes(balayageElapsedMs: number, aBalayer: number, cadenceMs: number): number {
  if (aBalayer <= 0) return 0;
  const tombes = Math.floor(balayageElapsedMs / cadenceMs);
  return Math.min(aBalayer, Math.max(0, tombes));
}

/**
 * La forme des tuiles de figure, pour ce nombre de personnes ENCORE EN LICE.
 *
 * Elle suit les survivants et non le plafond, et c'est tout le propos : la
 * sous-grille comptait deux ou trois colonnes FIXES quel que soit le monde
 * restant, donc à six joueurs six tuiles de 56 px flottaient dans une colonne
 * de 184 px, pour une figure de 18 px et un nom de 8 px. Ici le champ qui se
 * vide fait grandir les figures, et le palier change de FORME plutôt que de
 * seule taille — trois formes franches se dessinent et se testent, une
 * interpolation ne se teste pas.
 *
 * - `portrait` — une par rangée, la figure en grand à côté de son nom et de ses
 *   cœurs. Jusqu'à douze, c'est ce qui remplit la colonne sans vide.
 * - `carte` — trois par rangée, nom et cœurs sous la figure.
 * - `pastille` — quatre par rangée, la figure seule et trois pastilles de vie.
 *   Le nom ne se lit plus à cette taille : il reste dans `title` et
 *   `aria-label`, comme il le faisait déjà sur la bande des écrans étroits.
 *
 * Un effectif nul ou négatif rend `portrait` : zéro est un cas réel — une
 * royale peut finir sans personne debout — et l'écran se dessine quand même.
 *
 * LE PALIER SE CALCULE AU DÉPART D'UNE QUESTION et ne bouge pas pendant
 * qu'elle court : la promotion des survivantes se joue sur la grille, entre
 * deux questions, là où le mouvement est attendu.
 */
export type PalierDeRoyale = "portrait" | "carte" | "pastille";

export function palierDeRoyale(enLice: number): PalierDeRoyale {
  const n = Math.max(0, Math.trunc(enLice));
  if (n <= 12) return "portrait";
  if (n <= 28) return "carte";
  return "pastille";
}

/**
 * Où en est une question de royale — et donc ce que l'écran montre.
 *
 * Cinq temps, dans cet ordre, tous dérivés de la MÊME horloge que le chrono
 * (voir `ancreDeRoyale`) : deux temps tirés de deux horloges dériveraient, et
 * la grille finirait de balayer après le départ du chrono.
 *
 * 1. `decompte` — « 3, 2, 1 », avant la toute première question.
 * 2. `revelation` — la bonne réponse du tour qui vient de fermer.
 * 3. `grille` — le balayage, une figure après l'autre, puis son repos.
 * 4. `lecture` — l'énoncé suivant, posé, chrono pas encore parti.
 * 5. `reponse` — les propositions sont jouables.
 *
 * LA RÉVÉLATION EST LE SEUL TEMPS QUI NE VIENT PAS DE L'HORLOGE, et c'est un
 * correctif. Ancrée sur le serveur, elle tenait dans la fenêtre où
 * `balayageElapsedMs` est négatif — 1 100 ms — alors qu'un non-meneur reçoit sa
 * charge avec 700 à 2 700 ms de retard (`gigueDeCharniere`) : deux joueurs sur
 * trois arrivaient après la fenêtre et ne voyaient JAMAIS la réponse. Elle part
 * donc à l'arrivée de la charge chez chacun, et l'appelant en tient le compte à
 * rebours ; le balayage peut déjà courir dessous, et c'est le prix — mieux vaut
 * une grille rejointe en route qu'une réponse jamais montrée.
 *
 * `dureeBalayageMs` À ZÉRO COUPE LA RÉVÉLATION ET LA GRILLE, et ce n'est pas un
 * cas limite : c'est l'état vivant, sans résolution en main, donc sans tour à
 * rejouer. C'est aussi ce qui distingue la PREMIÈRE question — la seule sans
 * rien à balayer — et lui donne son décompte, sans qu'un drapeau de plus ait à
 * le dire.
 */
export type TempsDeRoyale = "decompte" | "revelation" | "grille" | "lecture" | "reponse";

export function tempsDeRoyale({
  elapsedMs,
  balayageElapsedMs,
  dureeBalayageMs,
  lectureMs,
  revelationEnCours,
}: {
  elapsedMs: number;
  balayageElapsedMs: number;
  dureeBalayageMs: number;
  /** Ce que `lectureDe` rend pour l'énoncé affiché : ce qui reste après le décompte. */
  lectureMs: number;
  /** Le client tient-il encore sa révélation ? Lui seul le sait. */
  revelationEnCours: boolean;
}): TempsDeRoyale {
  if (dureeBalayageMs > 0) {
    if (revelationEnCours) return "revelation";
    if (balayageElapsedMs < dureeBalayageMs) return "grille";
  } else if (elapsedMs < -lectureMs) {
    return "decompte";
  }
  return elapsedMs < 0 ? "lecture" : "reponse";
}

/**
 * Combien de personnes sont encore en lice À CET INSTANT du balayage.
 *
 * Le compteur d'en-tête sautait de cinquante à trente-huit sans qu'on voie la
 * différence — alors que c'est exactement l'information que le mode raconte.
 * Il suit maintenant le balayage : chaque figure qui tombe en retire une, au
 * moment où elle tombe.
 *
 * Seules comptent les sorties DE CE TOUR (`elimineIci`) et déjà révélées : qui
 * regardait déjà en entrant n'est pas dans le compte de départ, et le retirer
 * une seconde fois ferait descendre le nombre sous la vérité.
 */
export function enLiceAuFilDuBalayage(figures: FigureDeRoyale[], enLiceAvant: number): number {
  const tombees = figures.filter((f) => f.revelee && f.ligne.elimineIci).length;
  return Math.max(0, enLiceAvant - tombees);
}

/**
 * La forme des tuiles PENDANT la grille — et la promotion, enfin jouée.
 *
 * Le dépôt promettait en commentaire que « la promotion des survivantes se joue
 * sur la grille, entre deux questions, là où le mouvement est attendu », et
 * aucun mouvement n'était écrit : les figures changeaient de taille d'un seul
 * repaint, au moment où la grille apparaissait.
 *
 * La grille garde donc le palier d'AVANT tant qu'elle balaie — sans quoi les
 * figures auraient déjà grandi avant que qui que ce soit ne tombe —, et prend
 * celui d'APRÈS une fois le dernier pas passé. Le changement tombe dans le
 * repos (`REPOS_APRES_BALAYAGE_MS`), ce temps mort qui existait déjà : il porte
 * enfin quelque chose.
 */
export function palierDuBalayage(
  figures: FigureDeRoyale[],
  enLiceAvant: number,
  enLiceApres: number,
): PalierDeRoyale {
  const fini = figures.every((f) => f.revelee);
  return palierDeRoyale(fini ? enLiceApres : enLiceAvant);
}

/**
 * La moitié d'un voile : le temps qu'il met à se fermer, et celui qu'il met à
 * s'ouvrir.
 *
 * Mille quatre cents millisecondes de chaque côté, soit 2,8 s en tout. Il a
 * commencé à 700, puis 1 000, et ça allait encore trop vite : un passage se
 * mesure, et en dessous d'une seconde et demie par moitié l'œil lit une coupure
 * habillée plutôt qu'un changement de lieu.
 */
export const DEMI_VOILE_MS = 1_400;

/**
 * Où en est le voile qui couvre un passage d'écran.
 *
 * Rend −1 hors de toute fenêtre, sinon sa course de 0 (grand ouvert, avant) à
 * 1 (grand ouvert, après), en passant par 0,5 — fermé — à l'instant EXACT du
 * changement.
 *
 * DEUX PASSAGES, ET LE PREMIER N'AVAIT RIEN DU TOUT :
 *
 * 1. **La fin de la question.** Le chrono tombe, et il ne se passe plus rien
 *    pendant 300 à 2 700 ms — le temps que la charge de charnière arrive —
 *    puis le résultat apparaît d'un coup. C'était le passage le plus sec du
 *    mode, et le seul que personne ne couvrait.
 * 2. **La fin de la grille**, vers la question suivante.
 *
 * POURQUOI DES FONCTIONS DU TEMPS, ET PAS DES EFFETS SUR LE CHANGEMENT. Un
 * voile déclenché au moment où l'écran change arriverait après la coupe : il
 * couvrirait l'arrivée du nouvel écran, pas le départ de l'ancien. Les deux
 * instants sont CONNUS — la fin du chrono, la fin du balayage —, donc les deux
 * voiles partent avant et recouvrent vraiment.
 */
export function voileDeRoyale({
  elapsedMs,
  limitMs,
  balayageElapsedMs,
  dureeBalayageMs,
}: {
  elapsedMs: number;
  /** Le chrono de la question affichée. Zéro quand il n'y en a pas encore. */
  limitMs: number;
  balayageElapsedMs: number;
  dureeBalayageMs: number;
}): number {
  const course = (depuisLInstant: number) => {
    const depuis = depuisLInstant + DEMI_VOILE_MS;
    if (depuis < 0 || depuis >= DEMI_VOILE_MS * 2) return -1;
    return depuis / (DEMI_VOILE_MS * 2);
  };

  if (limitMs > 0) {
    const finDeQuestion = course(elapsedMs - limitMs);
    if (finDeQuestion >= 0) return finDeQuestion;
  }
  if (dureeBalayageMs > 0) {
    const finDeGrille = course(balayageElapsedMs - dureeBalayageMs);
    if (finDeGrille >= 0) return finDeGrille;
  }
  return -1;
}

/** Une ligne de la grille d'avatars, qu'elle vienne d'une résolution ou de l'état vivant. */
export interface LigneDeGrilleRoyale {
  username: string;
  avatar: string | null;
  /** A fermé l'onglet : ni blessé ni éliminé, absent. */
  abandonne: boolean;
  /** À zéro vie, mais toujours à table : figure grise, aucune animation. */
  spectateur: boolean;
  /**
   * Vient de tomber à zéro sur CE tour : c'est elle qu'on met en scène.
   *
   * Toujours faux pour une ligne venue de `EtatDePartie.joueurs[]` : cette
   * forme-là ne porte pas le tour de l'élimination, donc pas de quoi savoir
   * si elle vient d'arriver ou si elle date de plusieurs tours.
   */
  elimineIci: boolean;
  /** Les vies APRÈS ce tour — les cœurs à dessiner une fois le balayage passé. */
  vies: number;
  /**
   * A perdu une vie sur CE tour : c'est la blessure qu'on met en scène.
   *
   * Toujours faux pour une ligne venue de `EtatDePartie.joueurs[]`, pour la
   * même raison qu'`elimineIci` : cette forme-là ne porte qu'un compte de
   * vies, pas celui d'avant, donc rien ne dit si la vie vient d'être perdue ou
   * si elle manquait depuis dix questions. `vies + (blesse ? 1 : 0)` redonne
   * les vies d'AVANT le tour, ce que la figure montre tant que le balayage ne
   * l'a pas atteinte.
   */
  blesse: boolean;
}

/**
 * Normalise une ligne de `ResolutionDeTour.sorts[]` ou de
 * `EtatDePartie.joueurs[]` vers une ligne de grille commune.
 *
 * Les deux portent TOUT LE MONDE, dans l'ordre d'arrivée dans la salle —
 * spectateurs compris — à la différence de `ResolutionDeTour.ordre`, qui ne
 * garde que qui entrait en jeu CE tour (`!abandonne && viesAvant > 0`).
 * Construire la grille à partir d'`ordre`, ou d'un sous-ensemble de `sorts`
 * filtré pareillement, ferait disparaître les spectateurs de l'écran — et
 * regarder est la moitié de ce mode. Cette fonction ne prend donc jamais
 * `ordre` en entrée : lui donner `sorts` ou `joueurs` au complet est ce qui
 * garde ces figures grises visibles.
 *
 * Les deux formes se distinguent sur `elimineIci` : seul `SortDeJoueur` le
 * porte, `JoueurVu` ne sait pas dire QUAND une élimination a eu lieu.
 */
export function ligneDeGrilleRoyale(joueur: SortDeJoueur | JoueurVu): LigneDeGrilleRoyale {
  if ("elimineIci" in joueur) {
    return {
      username: joueur.username,
      avatar: joueur.avatar,
      abandonne: joueur.abandonne,
      spectateur: joueur.spectateur,
      elimineIci: joueur.elimineIci,
      vies: joueur.viesApres,
      blesse: joueur.viesAvant > joueur.viesApres,
    };
  }
  return {
    username: joueur.username,
    avatar: joueur.avatar,
    abandonne: joueur.abandonne,
    spectateur: joueur.elimine,
    elimineIci: false,
    vies: joueur.vies,
    blesse: false,
  };
}

/** Ce qu'une figure de la grille montre à cet instant du balayage. */
export interface FigureDeRoyale {
  ligne: LigneDeGrilleRoyale;
  /** Les cœurs à dessiner : ceux d'AVANT tant que le balayage ne l'a pas atteinte. */
  vies: number;
  /** Le balayage est passé sur elle : blessure et chute peuvent se jouer. */
  revelee: boolean;
}

/**
 * La grille à cet instant du balayage : qui a déjà été révélé, et avec combien
 * de cœurs.
 *
 * TANT QUE LE BALAYAGE N'EST PAS PASSÉ, LA FIGURE MONTRE SON ÉTAT D'AVANT. Sans
 * ça il n'y a plus de spectacle : les cinquante figures afficheraient leur
 * résultat dès l'arrivée de la charge, et le balayage ne révélerait rien qui ne
 * soit déjà à l'écran.
 *
 * QUI N'EST PAS DANS `ordre` EST RÉVÉLÉ TOUT DE SUITE, et c'est le cas qu'on
 * rate facilement : `ordre` ne liste que ceux qui entraient en jeu ce tour
 * (`!abandonne && viesAvant > 0`). Les attendre reviendrait à laisser les
 * spectateurs et les partis invisibles — ou, pire, à les révéler dans l'ordre du
 * tableau par la grâce d'un `indexOf` qui rend -1, donc tous « déjà tombés »
 * avant que le balayage ne commence.
 *
 * `tombes` vient d'`avatarsTombes`, qui le tient de l'horloge et jamais d'un
 * compteur d'intervalles.
 */
export function figuresDeRoyale(grille: LigneDeGrilleRoyale[], ordre: string[], tombes: number): FigureDeRoyale[] {
  const rangs = new Map(ordre.map((u, rang) => [u, rang]));
  return grille.map((ligne) => {
    const rang = rangs.get(ligne.username);
    const revelee = rang === undefined || rang < tombes;
    return { ligne, revelee, vies: revelee ? ligne.vies : ligne.vies + (ligne.blesse ? 1 : 0) };
  });
}

/**
 * Ce que l'écran d'une royale montre, à l'exclusion de tout le reste.
 *
 * Une union, et non cinq conditions posées le long d'un rendu : un écran qui
 * décide de sa forme au fil de ses `if` peut en afficher deux, ou aucune, et
 * ce dépôt n'a aucun harnais de rendu React pour s'en apercevoir.
 */
export type EcranDeRoyale =
  /**
   * On ne sait pas encore quoi montrer — et `fin` dit ce qu'on attend.
   *
   * La différence n'est pas cosmétique : une partie FINIE dont la résolution
   * finale n'est pas en main traverse cet écran juste avant le couronnement,
   * c'est-à-dire au moment le plus important du mode. Y montrer la roue
   * générique du cadriciel, la même qu'au chargement d'une page, était un
   * écran de non-jeu posé exactement là où il ne fallait pas.
   */
  | { quoi: "chargement"; fin: boolean }
  | { quoi: "salon"; etat: EtatDePartie }
  | {
      quoi: "question";
      /** Nulle seulement si le contenu manque — `TourDeQuestion` sait l'attendre. */
      question: PlayableQuestion | null;
      index: number;
      timerSeconds: number;
    }
  | { quoi: "fin"; vainqueurs: string[]; classement: RangDeRoyale[] }
  /** `parti` distingue « tu as quitté » de « la partie s'est arrêtée » : ce n'est pas le même texte. */
  | { quoi: "sortie"; parti: boolean };

/**
 * L'aiguillage de l'écran : salon, tour en cours, fin, ou sortie.
 *
 * DEUX SOURCES POUR UN SEUL ÉCRAN, et c'est la difficulté : une résolution de
 * tour (la charge des charnières) et l'état vivant (le salon, le retour au
 * direct). La résolution l'emporte quand les deux sont là — elle est toujours
 * la plus fraîche, puisqu'on ne redemande l'état vivant qu'après des échecs, et
 * qu'un `trop-tard` (le seul cas où le serveur nous renvoie au direct en pleine
 * partie) est appliqué en EFFAÇANT la résolution tenue (voir `effetDeLaCharge`).
 *
 * `jeSuisElimine` N'APPARAÎT PAS ICI, ET C'EST LE POINT. Éliminé et parti sont
 * presque des contraires : le parti a fermé son onglet, l'éliminé reste et
 * regarde — et regarder est la moitié de ce mode. Recoller les deux couperait
 * le sondage de quarante-cinq spectateurs et leur afficherait « Tu as quitté
 * cette partie. » au moment précis où le mode devient un spectacle. Cette
 * fonction ne reçoit pas de quoi confondre les deux : l'élimination n'entre pas
 * dans sa signature, et `sondageDeRoyaleActif` ne lit que son verdict.
 *
 * LES DEUX SEULES SORTIES VIENNENT D'UNE LECTURE RÉUSSIE DE L'ÉTAT. Aucun
 * échec de sondage n'y mène, et c'est ce qui rend la tolérance au trou de
 * contenu vraie par construction : un 404 sur `?tour=n` peut venir d'une ligne
 * disparue chez Hyphe — la base de contenu ne nous appartient pas — et il n'y a
 * aucun chemin d'ici qui transforme un échec en sortie de partie. Le crochet
 * compte l'échec, `urlDeRoyale` retombe sur l'état vivant, et l'écran garde ce
 * qu'il tenait.
 *
 * CHAQUE FORME PORTE CE QU'IL FAUT POUR LA DESSINER, et ce n'est pas du
 * confort : un verdict nu obligerait l'écran à retrouver de lui-même l'état du
 * salon ou la question du tour, donc à rajouter des `&& etat` le long de ses
 * branches et un repli pour le cas où il se serait trompé. Le repli est
 * précisément ce qu'il faut éviter — dans ce mode, c'est un écran de chargement
 * qui ne part plus. Ici le `switch` de l'écran est total, et le compilateur le
 * garde tel.
 */
export function ecranDeRoyale(
  etat: EtatDePartie | null,
  resolution: ResolutionDeTour | null,
  monUsername: string,
): EcranDeRoyale {
  if (etat?.joueurs.some((j) => j.username === monUsername && j.abandonne)) return { quoi: "sortie", parti: true };
  if (etat?.status === "abandoned") return { quoi: "sortie", parti: false };
  if (resolution) {
    const { suite } = resolution;
    if (suite.quoi === "fin") return { quoi: "fin", vainqueurs: suite.vainqueurs, classement: suite.classement };
    return { quoi: "question", question: suite.question, index: suite.index, timerSeconds: suite.timerSeconds };
  }
  if (!etat) return { quoi: "chargement", fin: false };
  switch (etat.status) {
    case "waiting":
      return { quoi: "salon", etat };
    case "playing":
      return { quoi: "question", question: etat.question, index: etat.currentIndex, timerSeconds: etat.timerSeconds };
    case "finished":
      // Une partie finie dont on n'a pas encore la résolution finale : c'est
      // elle, et elle seule, qui porte le classement des cinquante — l'état
      // vivant ne connaît pas `elimine_au_tour`. `tourDeRoyale` demande donc
      // `?tour=currentIndex`, à une cadence de salon, et la fin arrive au coup
      // suivant. Afficher un demi-classement d'ici serait un second chemin vers
      // le même écran, à tenir d'accord avec le premier pour toujours.
      return { quoi: "chargement", fin: true };
    // Pas de `case "abandoned"` : le test du dessus l'a déjà retiré du type, et
    // l'écrire quand même est une erreur de compilation. Le retirer là-haut en
    // est une aussi — ce `switch` n'a pas de `default`, donc il redeviendrait
    // non exhaustif. Les deux se tiennent.
  }
}

/**
 * Faut-il encore parler au serveur ?
 *
 * Ne lit QUE la forme de l'écran, jamais l'élimination — voir `ecranDeRoyale`.
 * Un éliminé sonde comme tout le monde : c'est ainsi qu'il voit les autres
 * tomber.
 *
 * Deux formes coupent le sondage, et pour la même raison — plus rien ne peut
 * changer : on est sorti de la partie, ou la partie est finie ET son classement
 * est en main. Le `chargement` d'une partie finie sans sa résolution, lui,
 * continue de sonder : c'est exactement le coup qui manque.
 */
export function sondageDeRoyaleActif(ecran: EcranDeRoyale): boolean {
  return ecran.quoi !== "sortie" && ecran.quoi !== "fin";
}

/**
 * La clé d'horloge du dernier balayage d'une royale.
 *
 * `useHorlogePartagee` réancre au changement de clé, et l'ancre de la fin ne
 * mesure pas la même chose que celle d'une question (voir `ancreDeRoyale`) :
 * réutiliser un index de question ferait courir la grille finale sur l'écoulé
 * de la question précédente. Un nombre qu'aucun index n'atteindra — et
 * POSITIF, parce que `useHorlogePartagee` ignore purement et simplement une
 * clé négative (`if (ancre.current.cle < 0) return`), ce qui figerait la
 * dernière élimination du mode.
 */
export const CLE_DE_FIN_DE_ROYALE = Number.MAX_SAFE_INTEGER;

export interface AncreDeRoyale {
  /** La clé de `useHorlogePartagee` : un tour, une ancre. */
  cle: number;
  /** L'écoulé servi par le serveur, à faire courir. Null : rien à faire courir. */
  ancreMs: number | null;
  /**
   * Ce qui sépare l'horloge de l'avancement du balayage, constant sur tout le
   * tour : `balayageElapsedMs = horloge + decalageMs`.
   */
  decalageMs: number;
}

/**
 * L'UNIQUE ancre d'horloge du tour, et ce qui en dérive le balayage.
 *
 * DEUX HORLOGES SERAIENT DEUX VÉRITÉS. L'écran a deux temps à faire courir —
 * l'écoulé de la question (le chrono, la barre, le verrou des propositions) et
 * l'avancement du balayage (quelle figure est déjà tombée) — et ils ne
 * diffèrent que d'une CONSTANTE, celle que `resolution.ts` ajoute pour dater le
 * balayage : la durée du balayage plus le temps de lecture de l'énoncé suivant.
 * Une seconde instance de `useHorlogePartagee` réancrerait de son côté, à son
 * propre battement, et les deux dériveraient — la grille finirait de balayer
 * après que le chrono est parti, ou l'inverse.
 *
 * LE DÉCALAGE EST CALCULÉ COMME LE SERVEUR L'A CALCULÉ, TERME POUR TERME
 * (`dureeDuBalayage(ordre.length) + lectureDe(question)`, resolution.ts), avec
 * la cadence PAR DÉFAUT et non `resolution.cadenceMs` : c'est celle que le
 * serveur emploie dans cette formule, et lire l'autre champ ici les ferait
 * diverger en silence le jour où ils ne coïncideraient plus.
 *
 * LA BRANCHE `fin` EST À PART, et c'est la seule exception. Il n'y a pas de
 * question suivante pour servir d'ancre : le serveur a daté `balayageElapsedMs`
 * sur `revealStartedAt − DEPART_DU_REVEAL_MS − dureeDuBalayage` (resolution.ts),
 * donc ce champ EST déjà l'avancement du balayage. L'horloge court dessus
 * directement, et le décalage constant ne s'applique plus — l'appliquer
 * quand même ferait sauter la grille finale de toute sa durée — jusqu'à quatre
 * secondes à cinquante —, au moment le plus important du mode.
 *
 * LA GRILLE SE JOUE SUR CETTE HORLOGE, JAMAIS SUR UN COMPTEUR D'INTERVALLES.
 * Un compteur qui incrémente « un avatar de plus » à chaque pas rattrape
 * son retard après un gel d'onglet en rejouant tout le balayage en
 * accéléré ; une horloge ancrée sur une durée servie claque sur le bon avatar,
 * parce qu'elle sait quelle heure il est et non combien de fois elle a compté.
 */
export function ancreDeRoyale(etat: EtatDePartie | null, resolution: ResolutionDeTour | null): AncreDeRoyale {
  if (resolution) {
    if (resolution.suite.quoi === "question") {
      return {
        cle: resolution.suite.index,
        ancreMs: resolution.suite.elapsedMs,
        decalageMs: dureeDuBalayage(resolution.ordre.length) + lectureDe(resolution.suite.question.question),
      };
    }
    return { cle: CLE_DE_FIN_DE_ROYALE, ancreMs: resolution.balayageElapsedMs, decalageMs: 0 };
  }
  // L'état vivant ne porte aucun balayage : il n'y a pas de résolution en main,
  // donc rien à révéler — la grille s'affiche posée, à sa place.
  if (etat?.status === "playing") return { cle: etat.currentIndex, ancreMs: etat.questionElapsedMs, decalageMs: 0 };
  // Salon, sortie, chargement : rien ne court. `ancreMs` nul empêche
  // `useHorlogePartagee` de s'ancrer, donc la clé ne sert pas — et la première
  // vraie ancre s'imposera, la clé interne du crochet valant -1 avant elle.
  return { cle: 0, ancreMs: null, decalageMs: 0 };
}

/**
 * Ce qu'une charge reçue change à l'écran — et le plus souvent, rien.
 *
 * Deux des six formes seulement portent de quoi redessiner : une résolution et
 * un état. `pas-encore` est une réponse qui ne dit QUE « redemande dans tant de
 * temps » ; la ranger comme état d'écran effacerait la question en cours, qu'elle
 * ne porte pas. `introuvable` et `interdit` non plus ne remplacent rien : le
 * premier peut n'être qu'une ligne de contenu disparue chez Hyphe, et ni l'un ni
 * l'autre n'est une sortie de partie (voir `ecranDeRoyale`).
 *
 * `trop-tard` rend un état ET efface la résolution tenue : le serveur a dépassé
 * ce tour, son balayage ne se rejoue pas, on reprend au direct. C'est ce que
 * `{ quoi: "etat" }` veut dire ici.
 *
 * LA RÉSOLUTION EST REFUSÉE SI ELLE NE PARLE PAS DE LA QUESTION TENUE. Le
 * `?tour=n` demandé et la question affichée peuvent se désaccorder — une reprise
 * du crochet en vol, un tour sauté, une charge lente arrivée après une plus
 * récente — et une résolution d'un autre tour repeindrait la grille avec le
 * balayage de quelqu'un d'autre, puis enchaînerait sur une question que le
 * joueur n'a pas vue. Dans un mode où rater un tour coûte une vie, c'est cher ;
 * et `questionId` est là pour ça, la docstring de `ResolutionDeTour` le dit.
 *
 * La comparaison se fait contre L'ÉCRAN et non contre un identifiant que
 * l'appelant retrouverait de son côté : « la question tenue » est celle qui est
 * affichée, et l'écran est la seule chose qui sache laquelle. Deux lectures de
 * cette question — une pour dessiner, une pour filtrer — finiraient par ne plus
 * désigner la même.
 *
 * Les trois formes qui n'ont pas de question à l'écran — chargement, salon,
 * sortie — acceptent donc la première résolution qui passe, et c'est juste :
 * il n'y a rien à contredire.
 */
export type EffetDeCharge =
  | { quoi: "ignorer" }
  | { quoi: "resolution"; resolution: ResolutionDeTour }
  | { quoi: "etat"; etat: EtatDePartie };

export function effetDeLaCharge(recu: ReponseDeRoyale, ecran: EcranDeRoyale): EffetDeCharge {
  const questionIdTenue = ecran.quoi === "question" ? (ecran.question?.id ?? null) : null;
  switch (recu.quoi) {
    case "resolution":
      if (questionIdTenue !== null && recu.resolution.questionId !== questionIdTenue) return { quoi: "ignorer" };
      return { quoi: "resolution", resolution: recu.resolution };
    case "etat":
    case "trop-tard":
      return { quoi: "etat", etat: recu.etat };
    case "pas-encore":
    case "introuvable":
    case "interdit":
      return { quoi: "ignorer" };
  }
}

/**
 * Quel tour demander au serveur — celui de la question tenue, ou rien.
 *
 * Passé à `urlDeRoyale`, qui le laisse tomber de lui-même après deux échecs.
 *
 * `finished` demande `currentIndex` et ce n'est pas un détail : c'est par là
 * qu'arrive le classement des cinquante, qui ne vit que sur la branche `fin`
 * d'une résolution. Sans ça, une partie rejointe après sa fin — un onglet
 * rouvert, un `trop-tard` sur une royale déjà close — resterait en chargement.
 */
export function tourDeRoyale(etat: EtatDePartie | null, resolution: ResolutionDeTour | null): number | null {
  if (resolution) return resolution.suite.quoi === "question" ? resolution.suite.index : null;
  if (etat?.status === "playing" || etat?.status === "finished") return etat.currentIndex;
  return null;
}

/** Ce que l'écran d'une royale sait de la table, quelle que soit la source de ses lignes. */
export interface TableDeRoyale {
  /** Tout le monde, dans l'ordre d'arrivée dans la salle — spectateurs et partis compris. */
  grille: LigneDeGrilleRoyale[];
  /** Combien entrent dans la question affichée. */
  enLice: number;
  /** Mes vies, telles que la source les connaît. */
  mesVies: number;
}

/**
 * La table, normalisée une fois pour les deux sources.
 *
 * `sorts` et `joueurs` portent TOUS LES DEUX tout le monde (voir
 * `ligneDeGrilleRoyale`) : c'est ce qui garde les figures grises à l'écran. Ni
 * l'un ni l'autre n'est filtré ici, et surtout pas `ordre`, qui ne liste que
 * les entrants du tour.
 *
 * `enLice` compte qui entre dans la question AFFICHÉE, donc après les
 * éliminations du tour résolu. Pendant que la grille les révèle une par une, ce
 * compteur affiche déjà le chiffre d'après : une anticipation d'une douzaine de
 * secondes au plus, assumée — c'est une jauge de l'avancement du mode, pas une
 * pièce du spectacle, et la faire suivre le balayage mettrait une seconde
 * lecture d'horloge dans l'en-tête.
 */
export function tableDeRoyale(
  etat: EtatDePartie | null,
  resolution: ResolutionDeTour | null,
  monUsername: string,
): TableDeRoyale {
  const grille = (resolution?.sorts ?? etat?.joueurs ?? []).map(ligneDeGrilleRoyale);
  const mesVies = resolution
    ? (resolution.sorts.find((s) => s.username === monUsername)?.viesApres ?? 0)
    : (etat?.mesVies ?? 0);
  return {
    grille,
    enLice: grille.filter((l) => !l.abandonne && !l.spectateur && !l.elimineIci).length,
    mesVies,
  };
}
