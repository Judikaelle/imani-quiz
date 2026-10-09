/**
 * Les règles du Battle Royale, sans base ni horloge.
 *
 * Même convention que lib/multi/regles.ts, dont ce fichier est le voisin : ce
 * qui décide se teste sans monter une partie. Le mode ne change rien au
 * déroulé d'une question — c'est ce qui se passe ENTRE deux questions qui lui
 * appartient : une vie en moins, une élimination, et la fin quand il ne reste
 * qu'une personne.
 */

import { tirage } from "@/lib/reveal/rarete";

export interface ReponseDeTour {
  username: string;
  correct: boolean;
}

/**
 * Qui perd une vie à la fin de cette question.
 *
 * Une mauvaise réponse ou le silence coûtent la même chose — c'est la règle
 * annoncée aux joueurs, et elle n'a pas de demi-mesure.
 *
 * `actifs` est construit par l'appelant : il en a déjà retiré les partis et
 * les éliminés, qui n'ont plus de vie à perdre.
 */
export function perdentUneVie(actifs: string[], reponses: ReponseDeTour[]): string[] {
  return actifs.filter((u) => {
    const sienne = reponses.find((r) => r.username === u);
    return !sienne || !sienne.correct;
  });
}

export interface JoueurRoyale {
  username: string;
  vies: number;
  abandonne: boolean;
}

/**
 * Éliminé, c'est-à-dire : plus de vie, mais toujours là.
 *
 * À ne pas confondre avec parti (`abandonne`), qui est presque l'inverse :
 * l'éliminé continue de regarder la partie, le parti a fermé l'onglet. C'est
 * la distinction qui rend le mode jouable à cinquante — on tombe tôt, et on
 * reste.
 */
export function estElimine(j: JoueurRoyale): boolean {
  return !j.abandonne && j.vies <= 0;
}

/** Qui est encore en lice : ni parti, ni à court de vies. */
export function survivants(joueurs: JoueurRoyale[]): string[] {
  return joueurs.filter((j) => !j.abandonne && j.vies > 0).map((j) => j.username);
}

/**
 * La partie est-elle finie ?
 *
 * Au dernier debout — ou quand il ne reste personne, ce qui arrive dès que les
 * derniers survivants se trompent tous sur la même question. Les deux cas
 * tiennent dans la même comparaison, et c'est voulu : une partie qui
 * continuerait à zéro survivant ne finirait jamais.
 */
export function royaleTerminee(joueurs: JoueurRoyale[]): boolean {
  return survivants(joueurs).length <= 1;
}

/**
 * Qui a gagné.
 *
 * La dernière personne debout, normalement. Mais si tout le monde est tombé
 * sur la même question, ce sont celles et ceux tombés au dernier tour : un
 * Battle Royale sans vainqueur serait une fin ratée, et l'ex aequo décrit le
 * mieux ce qui s'est passé.
 *
 * `elimineAuTour` porte, pour chaque éliminé, l'index de la question qui l'a
 * emporté — la colonne `partie_joueur.elimine_au_tour`.
 */
export function vainqueursRoyale(joueurs: JoueurRoyale[], elimineAuTour: Map<string, number>): string[] {
  const debout = joueurs.filter((j) => !j.abandonne && j.vies > 0);
  if (debout.length > 0) {
    // PLUSIEURS DEBOUT, C'EST UNE FIN PAR ÉPUISEMENT DU VIVIER, et il faut les
    // départager : une fin par élimination laisse au plus un survivant par
    // construction (`royaleTerminee`), donc dès qu'il y en a deux, les
    // questions ont manqué. Les couronner tous, sans regarder leurs vies,
    // faisait finir trois cœurs à hauteur d'un.
    const maximum = Math.max(...debout.map((j) => j.vies));
    return debout.filter((j) => j.vies === maximum).map((j) => j.username);
  }
  const elimines = joueurs.filter(estElimine).map((j) => j.username);
  if (elimines.length === 0) return [];
  const dernier = Math.max(...elimines.map((u) => elimineAuTour.get(u) ?? -1));
  return elimines.filter((u) => (elimineAuTour.get(u) ?? -1) === dernier);
}

/** Comment une royale s'est terminée pour quelqu'un. Trois issues, et pas deux. */
export type SortFinalDeRoyale = "debout" | "elimine" | "parti";

export interface RangDeRoyale {
  username: string;
  /**
   * Le rang, à partir de 1, ex aequo partagés : deux éliminés de la même
   * question portent le même rang, et le suivant reprend le compte là où
   * l'effectif l'a laissé (1, 2, 2, 4). C'est le classement sportif ordinaire,
   * et c'est ce que la fin d'une royale raconte — on ne départage pas deux
   * personnes tombées sur la même question, il n'y a rien pour le faire.
   */
  rang: number;
  sort: SortFinalDeRoyale;
  /** L'index de la question qui l'a emporté. Null pour qui est debout, et pour qui est parti sans tomber. */
  elimineAuTour: number | null;
}

/** L'ordre des trois groupes, et il n'est pas discutable : c'est le classement. */
const ORDRE_DES_SORTS: Record<SortFinalDeRoyale, number> = { debout: 0, elimine: 1, parti: 2 };

/**
 * Le classement des cinquante, à la fin d'une royale.
 *
 * Un mode sans points a besoin d'un critère d'ordre, et il en existe un seul :
 * **les survivants d'abord, puis les éliminés du plus tardif au plus tôt**
 * (`elimineAuTour`) — exactement ce que `vainqueursRoyale` utilise déjà pour
 * départager quand personne ne reste debout. Les deux fonctions doivent donc
 * s'accorder sur le rang 1, dans les deux cas de figure : un test le vérifie
 * plutôt que de laisser deux lectures du même critère dériver.
 *
 * TROIS GROUPES, ET LE TROISIÈME N'EST PAS UN OUBLI. Qui a fermé son onglet
 * (`abandonne`) n'est ni debout ni éliminé : il est sorti de l'histoire.
 * `survivants` comme `estElimine` l'excluent déjà tous les deux, donc le
 * ranger avec l'un ou l'autre demanderait de contredire l'une de ces deux
 * fonctions. Il passe en fin de classement, tous ex aequo : ce que ce
 * classement mesure est le temps passé à table, et partir n'est pas un
 * résultat. Le lire autrement ferait gagner une royale à qui a fermé son
 * onglet à la première question avec ses trois vies intactes.
 *
 * `elimineAuTour` inconnu au sein des éliminés (une colonne restée nulle sur
 * quelqu'un qui n'a plus de vie — la base porte l'historique, et ce cas ne
 * devrait pas exister) se range en fin de groupe plutôt que de prendre la tête
 * par la grâce d'un `?? -1` qui vaudrait « tombé avant tout le monde ». Le
 * tri reste stable sur l'ordre d'arrivée dans la salle, celui de `joueurs`.
 */
export function classementRoyale(joueurs: JoueurRoyale[], elimineAuTour: Map<string, number>): RangDeRoyale[] {
  const sortDe = (j: JoueurRoyale): SortFinalDeRoyale => (j.abandonne ? "parti" : estElimine(j) ? "elimine" : "debout");
  const lignes = joueurs.map((j, arrivee) => {
    const sort = sortDe(j);
    return {
      username: j.username,
      sort,
      // Debout, il n'y a pas de tour d'élimination à lire — et une colonne
      // laissée derrière par une vie reprise puis rendue ne doit pas s'inviter.
      elimineAuTour: sort === "debout" ? null : (elimineAuTour.get(j.username) ?? null),
      vies: j.vies,
      arrivee,
    };
  });

  lignes.sort((a, b) => {
    if (a.sort !== b.sort) return ORDRE_DES_SORTS[a.sort] - ORDRE_DES_SORTS[b.sort];
    if (a.sort === "elimine" && a.elimineAuTour !== b.elimineAuTour) {
      if (a.elimineAuTour === null) return 1;
      if (b.elimineAuTour === null) return -1;
      return b.elimineAuTour - a.elimineAuTour;
    }
    // Debout, ce sont les VIES qui départagent, de la plus fournie à la plus
    // entamée : des vies égales veulent dire avoir perdu autant de fois.
    if (a.sort === "debout" && a.vies !== b.vies) return b.vies - a.vies;
    return a.arrivee - b.arrivee;
  });

  /*
   * Les ex aequo, et la règle qui les gouverne : PLUSIEURS QUI PERDENT EN MÊME
   * TEMPS, ET LÀ SEULEMENT (décidé par Pierre le 2026-09-27).
   *
   * - `elimine` : même tour d'élimination. On ne départage pas deux personnes
   *   tombées sur la même question, il n'y a rien dans ce mode pour le faire.
   * - `debout` : mêmes vies. C'est la même règle étendue — des vies égales,
   *   c'est avoir perdu autant de fois. Ce groupe n'avait AUCUN critère, et
   *   toute fin par épuisement du vivier y mettait donc tout le monde à
   *   égalité.
   * - `parti` : tous ensemble, et c'est délibéré (voir plus haut) — ce
   *   classement mesure le temps passé à table, et partir n'est pas un
   *   résultat.
   *
   * La clé est construite plutôt que comparée champ par champ pour qu'un
   * quatrième sort ajouté un jour y entre sans rien casser.
   */
  const cleDExAequo = (l: (typeof lignes)[number]) =>
    `${l.sort}:${l.sort === "elimine" ? l.elimineAuTour : l.sort === "debout" ? l.vies : ""}`;
  let rang = 1;
  let precedente: string | null = null;
  return lignes.map((l, place) => {
    const cle = cleDExAequo(l);
    if (cle !== precedente) {
      rang = place + 1;
      precedente = cle;
    }
    return { username: l.username, rang, sort: l.sort, elimineAuTour: l.elimineAuTour };
  });
}

/**
 * Ce qu'une réponse de royale peut arriver en retard sur le chrono, et
 * compter encore.
 *
 * Le chrono est celui du serveur, et l'écran le suit en retard de la latence
 * descendante : il ancre l'écoulé servi sur l'heure où la charge lui arrive.
 * Un clic donné dans les temps, à l'écran, voyage ensuite jusqu'au serveur —
 * et la fin de ce trajet suffisait à le faire refuser. En royale, ce refus
 * coûte une vie.
 *
 * Cent millisecondes, et pas davantage : la question ne se ferme qu'une fois
 * cette fenêtre passée (questionCloseRoyale), et le meneur ne vient la fermer
 * qu'à sa charnière, MARGE_DE_CHARNIERE_MS après l'échéance. Il reste donc
 * deux cents millisecondes, plus son propre trajet et ses lectures, pour
 * qu'une réponse acceptée au bord de la fenêtre finisse de s'écrire avant le
 * décompte des vies. Élargir rognerait cette marge-là — et ferait perdre une
 * vie à quelqu'un qui se voit répondre juste.
 *
 * Décidé le 4 octobre 2026. Le temps retenu, lui, ne dépasse jamais le
 * chrono : la tolérance rattrape le trajet, elle n'allonge pas la question.
 */
export const TOLERANCE_D_ARRIVEE_MS = 100;

/**
 * Une question de royale est-elle close ?
 *
 * Quand plus aucune réponse ne peut y être acceptée : passé le chrono et la
 * tolérance d'arrivée. `repondreMulti` refuse sur cette même règle, si bien
 * qu'aucune réponse n'est acceptée sur une question close, et qu'aucune
 * question ne se ferme pendant qu'une réponse peut encore y entrer.
 *
 * Au chrono, et à rien d'autre. Ni la grâce de quarante-cinq secondes — elle
 * est faite pour laisser poser une certitude, et la royale n'en mise pas — ni
 * la fermeture anticipée quand tout le monde s'est engagé, même si les
 * cinquante ont répondu en quatre secondes.
 *
 * Ce n'est pas une paresse : c'est la précondition du transport. Le client ne
 * peut viser sa charnière — et donc se taire pendant quinze secondes — que si
 * l'instant de résolution est connu d'avance. Une question qui pourrait se
 * fermer plus tôt devrait être guettée, donc sondée, et il n'y aurait plus de
 * silence à acheter.
 *
 * Le prix est l'air mort d'une question facile. Il se comble à l'écran, pas
 * au réseau.
 */
export function questionCloseRoyale(elapsedMs: number, limitMs: number): boolean {
  return elapsedMs > limitMs + TOLERANCE_D_ARRIVEE_MS;
}

/**
 * Au bout de combien de temps, en royale, n'importe qui reprend l'arbitrage.
 *
 * Quarante-cinq secondes en classique, et personne ne les voit passer : la
 * question s'y ferme au dernier engagement, donc le filet ne sert jamais. En
 * royale, le meneur est le seul à arbitrer à la charnière — c'est tout
 * l'intérêt du mécanisme — donc son onglet fermé fige la salle entière.
 *
 * Quatre secondes : assez pour qu'un arbitrage normal (lire cinquante joueurs,
 * cinquante réponses, deux écritures) ait atterri, assez peu pour qu'un écran
 * figé ne se remarque pas. Combiné à la gigue, c'est UN client qui reprend la
 * main, pas quarante-neuf.
 *
 * QUATRE ET NON TROIS, et c'est arithmétique : le non-meneur le plus
 * malchanceux demande à MARGE_DE_CHARNIERE_MS (300) + AVANCE_DU_MENEUR_MS
 * (700) + GIGUE_DE_CHARNIERE_MS (2 000) = 3 000 ms. À trois secondes il
 * tombait pile sur l'ouverture du repli et arbitrait lui aussi — exactement ce
 * que la gigue cherche à éviter. Quatre laisse une seconde pleine entre le
 * dernier demandeur normal et le premier repreneur.
 *
 * Ce n'est pas une question de justesse : depuis que le décompte des vies
 * porte sa propre garde (`dernier_tour_perdu`, étape 1), deux arbitrages
 * concurrents ne comptent qu'une fois. C'est une question de gâchis — un
 * arbitrage coûte 6N + 7 lignes lues.
 *
 * Chiffres posés au jugé : le bon repère serait la latence réelle d'un
 * arbitrage à cinquante sur Turso depuis Vercel, qui ne se mesure pas d'ici.
 */
export const REPLI_D_ARBITRAGE_ROYALE_MS = 4_000;

/**
 * La taille d'un lot de rallongement.
 *
 * Vingt : assez gros pour qu'une partie médiane n'en tire qu'un seul, assez
 * petit pour que la colonne question_ids reste sous deux kilo-octets dans
 * presque toutes les parties. Sa taille n'est d'ailleurs pas le risque —
 * deux cents questions font sept kilo-octets, trois ordres de grandeur sous
 * les limites de SQLite ; ce qu'elle coûte, c'est d'être relue en entier à
 * chaque lecture de la partie, et à trois requêtes par seconde c'est de
 * l'ordre du rien.
 */
export const LOT_ROYALE = 20;

/** Combien de questions d'avance on garde devant soi. */
export const MARGE_ROYALE = 5;

/**
 * Faut-il aller chercher d'autres questions ?
 *
 * Un lot D'AVANCE, jamais à l'épuisement. À l'épuisement, le tirage se paie
 * dans la requête de charnière — celle que quarante-neuf personnes attendent
 * pour voir la question suivante, et qui a besoin de l'énoncé tout de suite
 * pour dater son départ. Cinq questions d'avance, c'est soixante-quinze
 * secondes à quinze secondes la question : de quoi absorber un tirage lent,
 * et assez court pour qu'une partie qui s'arrête tôt n'ait pas tiré pour rien.
 */
export function fautRallonger(nbQuestions: number, suivante: number, marge = MARGE_ROYALE): boolean {
  return nbQuestions - suivante <= marge;
}

/**
 * Le pas du balayage : un avatar toutes les 420 ms.
 *
 * Il valait 250 ms, et le moment fort du mode passait comme une vague : on
 * voyait des figures tomber, pas des gens. À 420 ms, le projecteur de la
 * poursuite a le temps d'arriver sur chacune (170 ms), de s'y poser, et de
 * geler l'image sur une sortie (250 ms) avant de repartir à l'heure.
 *
 * Ici, et à un seul endroit. Le serveur s'en sert pour dater la question
 * suivante, le client pour jouer la grille : deux valeurs qui divergeraient
 * feraient partir le chrono pendant que les figures tombent encore.
 */
export const CADENCE_DU_BALAYAGE_MS = 420;
/**
 * Le pas le plus court auquel une figure reste SUIVABLE.
 *
 * Sans plancher, un budget serré donnait 120 ms à cinquante : huit figures par
 * seconde, où l'œil ne lit plus une suite mais une vague. Au budget de huit
 * secondes, cinquante figures tombent pile sur ce plancher : le balayage le
 * plus chargé reste suivable sans déborder.
 */
export const CADENCE_MIN_DU_BALAYAGE_MS = 160;

/**
 * Ce que le balayage VISE, avant que le plancher ne s'en mêle.
 *
 * C'est la durée qu'on cherche à tenir en comprimant le pas : jusqu'à
 * dix-neuf figures, le pas plein y tient ; au-delà, il se comprime — 400 ms à
 * vingt, 160 ms à cinquante, où il touche le plancher.
 */
export const BUDGET_DU_BALAYAGE_MS = 8_000;

/**
 * Ce que le balayage lui-même ne dépasse jamais, plancher compris.
 *
 * C'est le produit au pire effectif — cinquante figures au plancher de 160 ms,
 * qui tombe juste sur le budget. Un test l'épingle pour tous les effectifs de
 * 1 à 50.
 */
export const PLAFOND_DU_BALAYAGE_MS = 8_000;

/**
 * Le temps qu'on laisse APRÈS le dernier pas du balayage.
 *
 * TROIS RAISONS, ET LA PREMIÈRE EST UN DÉFAUT RÉPARÉ. La chute d'une figure qui
 * sort dure bien plus longtemps que sa case dans le balayage — 2 550 ms, gel
 * compris, contre 160 à cinquante : la grille était démontée au milieu du
 * mouvement qu'elle venait elle-même de déclencher, et la dernière figure
 * éliminée partait sans finir de tomber.
 *
 * La deuxième : le salut des survivantes (`SALUT_MS`, royale-ecran.ts) — un
 * saut en cascade, le compte en grand, puis la promotion. Le repos d'avant
 * était un temps mort de deux secondes ; il salue maintenant celles qui
 * restent.
 *
 * La troisième : le passage vers la question suivante se joue entier AVANT la
 * fin de la grille, pour avoir fini de se rouvrir quand la question commence
 * (voir `passageDeSortie`). Il lui faut 1,6 s après le salut, sans quoi il
 * couvrirait la promotion — d'où 3 000 + 1 600, sans temps mort entre les deux.
 */
export const REPOS_APRES_BALAYAGE_MS = 4_600;

/**
 * Le temps que la bonne réponse reste à l'écran, entre la fin d'une question et
 * la grille.
 *
 * QUINZE SECONDES, CELLES DE LA TRAPPE (lib/multi/trappe.ts, octobre 2026) :
 * chaque figure sort de sa colonne et rejoue sa sélection (3,6 s pour la
 * question entière), l'annonce, les trappes des mauvaises réponses qui
 * s'ouvrent l'une après l'autre et les chutes, le vert, puis le mot de la fin
 * dit par une personne qui a eu juste (4,6 s pour le lire), et le retour dans
 * les colonnes. Un test de trappe.test.ts garde que la plus longue des scènes —
 * cinquante figures, quatre propositions, toutes les cases pleines, un mot —
 * tient dans cette durée.
 *
 * Elle remplace la roulette du 29 septembre 2026 (4,6 s) : les tuiles qui
 * s'allumaient tour à tour, la vague verte, les barres.
 *
 * LA ROYALE ÉTAIT LE SEUL MODE SANS RÉVÉLATION : l'Entraînement corrige sur
 * place, le Duel et le Multijoueur ont leur projecteur, et ici le seul verdict
 * était un cœur en moins. `solution` et `parChoix` voyageaient dans chaque
 * charge de charnière sans qu'aucun composant ne les lise.
 *
 * ELLE PART CÔTÉ CLIENT, à l'arrivée de la charge chez chacun, et non sur
 * l'horloge du serveur : à 1 100 ms, la fenêtre d'alors était plus courte que
 * le décalage avec lequel un non-meneur reçoit sa charge — 700 à 2 700 ms, voir
 * `gigueDeCharniere` —, et deux joueurs sur trois ne la voyaient JAMAIS. Ce que
 * le serveur réserve ici n'est donc pas une fenêtre mais un BUDGET — la place
 * pour qu'elle tienne sans mordre sur la grille de qui la reçoit à l'heure.
 */
export const DUREE_DE_REVELATION_MS = 15_000;

/**
 * Ce que le serveur réserve, EN PLUS de la révélation, pour le passage qui
 * mène de la question à la réponse.
 *
 * Le passage part au chrono et tient fermé jusqu'à l'arrivée de la charge
 * (`passageDEntree`, passages.ts) : la révélation ne commence qu'une fois le
 * passage entièrement rouvert. Sans cette réserve, elle mordrait d'autant sur
 * la grille, qui part à l'heure du serveur — et c'est le balayage qu'on
 * rejoindrait en route, soit précisément le moment qu'on ralentit pour qu'il
 * se voie.
 *
 * C'est la durée ENTIÈRE du plus long des quatre passages — fermeture, tenue
 * et réouverture, 1,6 s —, et non plus sa seule fermeture : la révélation
 * partait au début de la réouverture et tournait sous le voile. Réservée
 * entière, elle coûte pourtant 600 ms de moins qu'avant, le voile ayant perdu
 * deux secondes.
 */
export const PASSAGE_D_ENTREE_MS = 1_600;

/**
 * Le pas du balayage pour cet effectif.
 *
 * 420 ms tant que le budget le permet — soit jusqu'à dix-neuf figures, donc
 * la plupart des parties. Au-delà, le pas se comprime pour tenir le budget,
 * jusqu'au plancher de lisibilité qu'il ne franchit pas : 400 ms à vingt,
 * 160 ms à cinquante.
 *
 * L'ARRONDI VA VERS LE BAS, et ce n'est pas une préférence : au-dessus, le
 * produit repasserait le budget qu'on vient de poser.
 *
 * Un effectif nul ou négatif rend la cadence pleine plutôt qu'une division par
 * zéro : zéro est un cas réel — une royale peut finir sans personne debout — et
 * `dureeDuBalayage` rendra de toute façon zéro.
 */
export function cadenceDuBalayage(aBalayer: number): number {
  const n = Math.trunc(aBalayer);
  if (n <= 0) return CADENCE_DU_BALAYAGE_MS;
  const vise = Math.floor(BUDGET_DU_BALAYAGE_MS / n);
  return Math.min(CADENCE_DU_BALAYAGE_MS, Math.max(CADENCE_MIN_DU_BALAYAGE_MS, vise));
}

/**
 * Combien de temps la grille occupe l'écran, pour ce nombre d'avatars.
 *
 * Le balayage lui-même, PLUS le repos qui laisse la dernière chute finir (voir
 * `REPOS_APRES_BALAYAGE_MS`). Sans figure à balayer, il n'y a ni l'un ni
 * l'autre : rien à montrer, rien à laisser finir.
 *
 * Même contrat que lectureDe : pure, appelée des deux côtés, les deux tombent
 * sur le même instant sans avoir à se parler.
 *
 * ELLE NE PREND PAS DE CADENCE, ET C'EST LE POINT. Elle appelle
 * `cadenceDuBalayage` elle-même, de sorte qu'aucun appelant ne puisse en
 * fournir une autre : le décalage d'horloge est recalculé de part et d'autre
 * par cette fonction, terme pour terme (voir `ancreDeRoyale`), et une cadence
 * passée d'un seul côté ferait partir le chrono pendant que les figures tombent
 * encore.
 */
export function dureeDuBalayage(aBalayer: number): number {
  const n = Math.max(0, Math.trunc(aBalayer));
  if (n === 0) return 0;
  return n * cadenceDuBalayage(n) + REPOS_APRES_BALAYAGE_MS;
}

/**
 * Ce qu'on attend après l'échéance avant de demander la résolution.
 *
 * Le client est en retard de la latence descendante — il ancre l'écoulé servi
 * sur son propre Date.now() à la réception — donc il demande déjà un peu trop
 * tard, ce qui est le bon côté : le serveur a fermé. Ces trois cents
 * millisecondes couvrent l'écriture du meneur, pas le voyage.
 *
 * Elles font aussi tenir les deux frontières à distance l'une de l'autre.
 * `repondreMulti` accepte et `arbitrerPartie` ferme sur la même règle,
 * questionCloseRoyale — l'échéance plus TOLERANCE_D_ARRIVEE_MS : sans écart
 * entre cette frontière et la charnière, un client qui la viserait pile
 * atterrirait sur le bord où l'arbitre tranche. La charnière tombe donc
 * deux cents millisecondes après la fin de la tolérance — une réponse
 * acceptée au bord de la fenêtre, dont l'écriture est encore en cours au
 * moment où le serveur a dit oui, garde cette marge, plus le retard propre du
 * meneur, pour se terminer avant que quiconque n'arbitre. Un test garde la
 * charnière au-delà de la tolérance.
 *
 * Ce que ça ne referme pas : l'insert qui atterrit après que l'arbitre a relu
 * les verdicts. Aucune marge côté serveur ne le comble entièrement — c'est
 * pourquoi la tolérance reste courte, et pourquoi l'écran ferme aussi les
 * propositions un souffle avant l'heure.
 */
export const MARGE_DE_CHARNIERE_MS = 300;

/** La fenêtre sur laquelle on étale les demandes des non-meneurs. */
export const GIGUE_DE_CHARNIERE_MS = 2_000;

/**
 * L'avance que prend le meneur sur le premier des autres.
 *
 * Sans elle, la gigue ne protège de rien : étalée sur [0, GIGUE), elle place
 * le premier des quarante-neuf à une quarantaine de millisecondes du meneur
 * (espérance du minimum de 49 tirages), quand un arbitrage à cinquante sur
 * Turso depuis Vercel en demande plusieurs centaines. Tout le monde repartait
 * donc avec « pas encore ».
 *
 * Posée au jugé, comme le repli : le bon repère est la latence réelle d'un
 * arbitrage à cinquante, qui ne se mesure pas d'ici.
 */
export const AVANCE_DU_MENEUR_MS = 700;

/**
 * La cadence du salon, où il n'y a pas de charnière à viser : rien ne date
 * l'arrivée du trente-septième joueur ni le clic « Lancer » de l'hôte.
 *
 * Même valeur que DELAI_NORMAL_MS de lib/reseau/sondage.ts, redite ici parce
 * que ce fichier est lu par le serveur et que celui-là est un module client.
 * Un test les garde d'accord.
 */
export const CADENCE_DU_SALON_MS = 1_000;

/**
 * De combien ce client décale sa demande de résolution.
 *
 * Les cinquante partagent `questionStartedAt` à la milliseconde : sans gigue,
 * ils tapent dans la même milliseconde et quarante-neuf repartent bredouilles.
 * À 1 Hz, l'instant de montage de chaque onglet les étalait gratuitement sur
 * la seconde — les charnières suppriment un étalement qu'on ne remarque que
 * quand il n'est plus là.
 *
 * Zéro pour le meneur : c'est lui qui arbitre, il part premier et prend
 * AVANCE_DU_MENEUR_MS sur le premier des autres. Déterministe pour tous les
 * autres, pour que deux tentatives du même client ne se déplacent pas et qu'un
 * test n'ait pas besoin d'horloge.
 */
export function gigueDeCharniere(partieId: string, tour: number, username: string, estMeneur: boolean): number {
  if (estMeneur) return 0;
  return AVANCE_DU_MENEUR_MS + Math.floor(tirage(`${partieId}:${tour}:${username}`) * GIGUE_DE_CHARNIERE_MS);
}

/**
 * Où en est ce client, du seul point de vue du transport.
 *
 * Le balayage n'est pas une phase à part : la charge de résolution porte déjà
 * la question suivante, dont l'écoulé est simplement négatif tant que la
 * grille tourne et que l'énoncé se lit. C'est la convention de
 * questionElapsedMs, et c'est ce qui ramène deux charnières à une.
 */
export type PhaseDeRoyale =
  | { quoi: "salon" }
  | { quoi: "question"; elapsedMs: number; limitMs: number }
  | { quoi: "fin" };

/**
 * Dans combien de temps ce client doit-il reparler au serveur ?
 *
 * Jamais zéro, jamais négatif : un onglet qui revient d'un long gel
 * martèlerait. Ne sait rien des échecs de réseau — ils relèvent du repli de
 * lib/reseau/sondage.ts, et une charnière ratée n'est pas une panne : c'est
 * une réponse qui dit elle-même quand redemander.
 */
export function prochainDelaiDeRoyale(phase: PhaseDeRoyale, gigueMs: number): number {
  if (phase.quoi !== "question") return CADENCE_DU_SALON_MS;
  return Math.max(1, phase.limitMs + MARGE_DE_CHARNIERE_MS + gigueMs - phase.elapsedMs);
}
