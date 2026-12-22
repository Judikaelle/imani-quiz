import { fr } from "@/lib/i18n/fr";
import { BORNES } from "@/lib/duel/bornes";
import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { tempsDeReponse } from "@/lib/duel/scoring";
import { estBot, NOMBRE_MAX_DE_BOTS } from "@/lib/multi/bots";
import { chefDeTable, estLaTele } from "@/lib/multi/ecran-tele";

/**
 * Les règles d'une partie à plusieurs, sans base ni horloge : ce qui décide
 * qui entre, qui arbitre, quand une question se ferme et qui prend le point
 * de vitesse.
 *
 * Le duel avait les siennes, écrites pour deux — il est retiré depuis le
 * 4 octobre 2026. Ici tout se compte sur une liste de joueurs, et c'est la
 * seule différence de fond : le reste du déroulé est celui du duel.
 */

/** Les modes qu'une partie peut prendre. `classique` couvre aussi les Playoffs, qui n'en changent pas les règles d'effectif. */
export type ModeDePartie = "classique" | "royale";

/**
 * Le plafond de joueurs, par mode.
 *
 * Huit en classique parce qu'au-delà le bandeau des joueurs ne tient plus sur
 * une ligne et que la partie ne se lit plus. Le Battle Royale ne montre pas ce
 * bandeau — il a ses colonnes latérales — et n'a donc pas cette limite-là.
 */
const PLAFONDS: Record<ModeDePartie, number> = { classique: 8, royale: 50 };

/**
 * Le plafond de joueurs, par mode — et le mode vient d'une action serveur,
 * donc d'une valeur qu'on ne contrôle pas (voir le commentaire de `BORNES`
 * dans lib/duel/bornes.ts).
 *
 * `PLAFONDS[mode]` seul rend `undefined` pour un mode qu'il ne connaît pas —
 * et c'est LE dégât : `joueurs.length >= plafondDe(mode)` devient
 * `joueurs.length >= undefined`, qui est faux quel que soit l'effectif. La
 * garde de `deciderEntreeMulti` (et celles d'`ajouterBot`, de
 * `bornesDesBots`, qui lisent toutes ce plafond) ne garde alors plus rien :
 * un salon créé avec un mode inventé s'ouvre à un nombre illimité de joueurs.
 *
 * Le filet est posé ICI plutôt que dans l'action de création
 * (`creerPartie`/`creerPartieAction`) : ce plafond est lu par plusieurs
 * fonctions, à plusieurs moments de la vie d'un salon (sa création, chaque
 * entrée, chaque bot ajouté), et un mode qu'on ne reconnaît pas peut en
 * théorie atteindre n'importe laquelle sans repasser par la création — une
 * ligne modifiée à la main, un import qui a changé la valeur par défaut. Une
 * garde à l'action ne couvrirait que ce seul chemin ; celle-ci couvre la
 * comparaison elle-même, là où `undefined` a fait le dégât, pour tous les
 * appelants présents et à venir — même principe que `borner()`, qui ne fait
 * confiance à aucun appelant plutôt que de vérifier chacun d'eux.
 *
 * Le classique en repli, jamais le royale : le pire qu'un mode inconnu
 * puisse faire est de se comporter comme le mode le plus contraint.
 */
export function plafondDe(mode: ModeDePartie): number {
  return PLAFONDS[mode] ?? PLAFONDS.classique;
}

/** Les modes du jeu, tirés de PLAFONDS : un mode sans plafond n'en est pas un. */
const MODES = Object.keys(PLAFONDS) as ModeDePartie[];

/**
 * Ce mot est-il un mode que le jeu sait jouer ?
 *
 * La création d'une partie est une action serveur : `mode` arrive du dehors
 * comme `count` et `timerSeconds`, que lib/duel/bornes.ts borne pour cette
 * raison.
 *
 * `plafondDe` a son repli juste au-dessus, et c'est lui qui tient la
 * COMPARAISON. Celui-ci tient la VALEUR, qui est un autre problème : sans
 * lui, un mot inventé passé à la création s'inscrit tel quel dans
 * `partie.modeDeJeu` et y reste pour la vie de la partie. Chaque lecture
 * ultérieure doit alors se rattraper seule, et celles qui comparent
 * `=== "royale"` — jeu.ts, etat.ts, resolution.ts — n'ont pas même de quoi
 * s'apercevoir qu'elles lisent autre chose qu'un mode.
 *
 * `includes` sur les clés, et non `valeur in PLAFONDS` : `in` remonte la
 * chaîne des prototypes et aurait reconnu « constructor » comme un mode.
 */
export function estUnMode(valeur: unknown): valeur is ModeDePartie {
  return MODES.includes(valeur as ModeDePartie);
}

/**
 * Le mode d'une partie, et le seul endroit où on le lit.
 *
 * Trois lectures faisaient `(p.modeDeJeu ?? "classique") as ModeDePartie` :
 * une assertion affirme, elle ne vérifie rien — la colonne est un `text`, et
 * ce qu'on y a écrit en ressort tel quel. Pour une ligne écrite avant que la
 * création ne borne le mode, ou retouchée à la main, c'est la seule barrière
 * qui reste.
 *
 * Un repli plutôt qu'une levée, ici comme à la création : une partie qui
 * existe se lit, et on ne peut pas refuser son mode à ceux qui y sont déjà
 * assis.
 */
export function modeDeLaPartie(partie: { modeDeJeu?: string | null } | null | undefined): ModeDePartie {
  const mode = partie?.modeDeJeu;
  return estUnMode(mode) ? mode : "classique";
}

/** Le plafond du mode classique, conservé pour la douzaine d'appels qui le lisent encore. */
export const MULTI_MAX_JOUEURS = PLAFONDS.classique;
/** Seul, ce serait l'entraînement. */
export const MULTI_MIN_JOUEURS = 2;

/**
 * Combien de bots ce mode accepte à la création : sa table pleine, moins
 * l'hôte — et jamais plus d'exemplaires qu'on sait distinguer à l'écran.
 *
 * Par mode, et non plus sept pour tout le monde : le Battle Royale est
 * intestable sans quarante-neuf bots, on ne réunira pas cinquante personnes
 * pour vérifier un correctif. Le classique y reste à sept, côté serveur comme
 * côté écran : c'est le mode où le bandeau des joueurs tient sur une ligne.
 */
export function bornesDesBots(mode: ModeDePartie) {
  return { ...BORNES.bots, max: Math.min(plafondDe(mode) - 1, NOMBRE_MAX_DE_BOTS) };
}

/**
 * Le temps mort avant que le projecteur ne démarre de lui-même.
 *
 * Ici plutôt que dans jeu.ts depuis que salle.ts en a besoin aussi : une
 * royale qu'un départ termine allume le projecteur comme une partie finie, et
 * salle.ts ne peut pas importer jeu.ts, qui l'importe déjà.
 */
export const DEPART_DU_REVEAL_MS = 1_500;

export interface JoueurDePartie {
  username: string;
  abandonne: boolean;
}

export type EntreeMulti =
  | { quoi: "dedans" }
  | { quoi: "prendre-une-place" }
  | { quoi: "complet" }
  | { quoi: "introuvable" };

/**
 * Peut-on entrer dans cette salle ?
 *
 * Qui en fait déjà partie y retourne quel que soit l'état — c'est ainsi qu'on
 * retrouve une partie après avoir fermé l'onglet. Les autres n'entrent que
 * dans un salon qui attend encore, et qui a de la place.
 */
export function deciderEntreeMulti(
  salle: { status: string } | null | undefined,
  joueurs: { username: string }[],
  arrivant: string,
  mode: ModeDePartie = "classique",
): EntreeMulti {
  if (!salle) return { quoi: "introuvable" };
  if (joueurs.some((j) => j.username === arrivant)) return { quoi: "dedans" };
  if (salle.status !== "waiting") return { quoi: "introuvable" };
  if (joueurs.length >= plafondDe(mode)) return { quoi: "complet" };
  return { quoi: "prendre-une-place" };
}

/** Ceux qu'on attend encore : les partis ne ferment plus rien. */
export function joueursActifs(joueurs: JoueurDePartie[]): string[] {
  return joueurs.filter((j) => !j.abandonne).map((j) => j.username);
}

/**
 * La question est-elle close ?
 *
 * Quand chaque joueur encore là a engagé sa réponse — c'est la certitude qui
 * engage, comme en duel —, ou quand le chrono et sa grâce sont passés. Un
 * joueur parti ne retient personne : sans ça, un seul onglet fermé figerait
 * la partie des sept autres jusqu'à la grâce, à chaque question.
 */
export function questionCloseMulti(
  actifs: string[],
  reponses: { username: string; confidence: string | null }[],
  elapsedMs: number,
  limitMs: number,
): boolean {
  if (elapsedMs >= limitMs + DUEL_STAKE_GRACE_SECONDS * 1000) return true;
  return actifs.every((u) => reponses.some((r) => r.username === u && r.confidence !== null));
}

/**
 * Qui fait tourner l'arbitre, sur son propre sondage.
 *
 * À huit, laisser chacun arbitrer ferait huit fois le même travail chaque
 * seconde. L'hôte suffit tant qu'il est là ; s'il a quitté la partie, c'est le
 * premier arrivé parmi ceux qui restent. Et comme en duel, passé le chrono et
 * son repli, n'importe quel joueur actif reprend la main : un hôte qui ferme
 * son onglet sans quitter ne doit pas figer la salle.
 *
 * `repli` laisse l'appelant dire deux choses que cette fonction ne peut pas
 * savoir : le chrono EFFECTIF de la question — questionTimerSeconds l'allonge
 * sur les longues dans les parties d'avant le 30 septembre 2026, et
 * `partie.timerSeconds` n'est que le réglage du salon — et
 * le temps d'attente avant que le filet ne s'ouvre, qui n'est pas le même
 * selon le mode. Sans rien, c'est le comportement d'hier, au caractère près.
 */
export function doitArbitrerMulti(
  partie: { hostUsername: string; questionStartedAt: Date | null; timerSeconds: number; ecranTele?: boolean | null },
  joueurs: JoueurDePartie[],
  arbitre: string,
  maintenantMs: number,
  repli: { limitMs?: number; repliMs?: number } = {},
): boolean {
  // La télé n'est pas assise, mais c'est l'écran qui reste allumé : elle arbitre.
  if (estLaTele(partie, arbitre)) return true;
  if (!joueursActifs(joueurs).includes(arbitre)) return false;
  if (arbitre === meneurDe(partie.hostUsername, joueurs, !!partie.ecranTele)) return true;
  if (!partie.questionStartedAt) return false;
  const limitMs = repli.limitMs ?? partie.timerSeconds * 1000;
  const repliMs = repli.repliMs ?? DUEL_STAKE_GRACE_SECONDS * 1000;
  return maintenantMs - partie.questionStartedAt.getTime() > limitMs + repliMs;
}

/**
 * Le point de vitesse d'une question, à plusieurs.
 *
 * La règle du duel, généralisée : il DÉPARTAGE des bonnes réponses, il ne
 * paie pas la course. Il faut donc au moins deux joueurs justes — seul à
 * avoir trouvé, on n'a battu personne de vitesse, et en duel on n'était pas
 * payé pour s'être précipité face à quelqu'un qui se trompait. Il va alors
 * au plus rapide d'entre eux, s'il est seul à ce temps : deux premiers ex
 * æquo, personne ne l'a.
 */
export function vainqueurDeVitesse(
  reponses: { username: string; correct: boolean; answeredAtMs: number; stakedAtMs?: number | null }[],
): string | null {
  const justes = reponses.filter((r) => r.correct);
  if (justes.length < 2) return null;
  const meilleur = Math.min(...justes.map(tempsDeReponse));
  const premiers = justes.filter((r) => tempsDeReponse(r) === meilleur);
  return premiers.length === 1 ? premiers[0].username : null;
}

/**
 * Au-delà, n'importe quel joueur encore là peut faire avancer le projecteur :
 * un meneur qui a fermé son onglet ne doit pas figer l'écran des autres.
 */
export const REPLI_DU_REVEAL_MS = 30_000;

/**
 * Qui mène — l'arbitre pendant la partie, le projecteur ensuite : l'hôte s'il
 * est encore là, sinon le premier humain arrivé qui reste.
 *
 * Jamais un bot : il ne sonde pas, il n'a pas d'écran. Le désigner, ce serait
 * confier la partie à quelqu'un qui ne la regarde pas — plus rien n'avancerait
 * avant le repli.
 */
export function meneurDe(hostUsername: string, joueurs: JoueurDePartie[], ecranTele = false): string | null {
  // La télé mène toujours : c'est elle que tout le monde regarde (lib/multi/ecran-tele.ts).
  if (ecranTele) return hostUsername;
  const humains = joueursActifs(joueurs).filter((u) => !estBot(u));
  return humains.includes(hostUsername) ? hostUsername : (humains[0] ?? null);
}

/**
 * Ce joueur peut-il faire passer le projecteur à la question suivante ?
 *
 * Le meneur, toujours. Les autres joueurs encore là, seulement quand la
 * question est affichée depuis plus de REPLI_DU_REVEAL_MS — même filet que
 * l'arbitre pendant la partie.
 *
 * Le filet se compte depuis `revealStartedAt`, donc depuis le départ RÉEL du
 * projecteur. En royale cette date réserve désormais le dernier balayage (voir
 * DEPART_DU_REVEAL_MS et son usage dans jeu.ts) : la fenêtre s'ouvre donc
 * jusqu'à vingt-trois secondes plus tard à l'horloge du mur (le passage, la
 * trappe et sa feinte, le temps de sortie), ce qui est
 * exactement ce que « affichée depuis plus de trente secondes » veut dire.
 * Rien à corriger ici ; c'est dit parce que la lecture surprend.
 */
export function peutMenerLeReveal(
  partie: { hostUsername: string; revealStartedAt: Date | null; ecranTele?: boolean | null },
  joueurs: JoueurDePartie[],
  qui: string,
  maintenantMs: number,
): boolean {
  if (estLaTele(partie, qui)) return true;
  if (!joueursActifs(joueurs).includes(qui)) return false;
  // La télécommande : le chef de table passe le projecteur depuis son téléphone.
  if (chefDeTable(partie, joueurs) === qui) return true;
  if (meneurDe(partie.hostUsername, joueurs, !!partie.ecranTele) === qui) return true;
  if (!partie.revealStartedAt) return false;
  return maintenantMs - partie.revealStartedAt.getTime() > REPLI_DU_REVEAL_MS;
}

/**
 * Ce joueur peut-il lancer la manche suivante d'un Playoffs ?
 *
 * La manche suivante ne naît plus d'elle-même à la dernière réponse : elle
 * naissait déjà en cours, chrono lancé, pendant que tout le monde regardait
 * encore le projecteur de la précédente — et la première question expirait
 * avant que quiconque l'ait vue. Elle se lance donc, depuis le classement.
 *
 * Le meneur la lance dès que la manche est jouée : c'est lui qui donne le
 * rythme, comme au projecteur, et « Passer au classement » ne saute le
 * projecteur que sur son écran — lui refuser le lancement tant que celui des
 * autres tourne encore rendait son bouton muet. Les autres joueurs encore là
 * ne prennent la main qu'une fois le projecteur fini pour tous, et le
 * classement affiché depuis plus de REPLI_DU_REVEAL_MS — même filet que pour
 * le projecteur.
 */
export function peutLancerMancheSuivante(
  manche: { status: string; revealIndex: number; questionCount: number; revealStartedAt: Date | null },
  hostUsername: string,
  joueurs: JoueurDePartie[],
  qui: string,
  maintenantMs: number,
): boolean {
  if (manche.status !== "finished") return false;
  if (!joueursActifs(joueurs).includes(qui)) return false;
  if (meneurDe(hostUsername, joueurs) === qui) return true;
  if (manche.revealIndex < manche.questionCount || !manche.revealStartedAt) return false;
  return maintenantMs - manche.revealStartedAt.getTime() > REPLI_DU_REVEAL_MS;
}

/** Ce que le classement d'une manche propose en pied. */
export type PiedDuClassement = "resume" | "suite" | "attente";

/**
 * Le pied du classement d'une manche de Playoffs : le résumé du match, le
 * lancement de la manche suivante, ou ni l'un ni l'autre.
 *
 * Le troisième cas est toute la raison de cette fonction. Le classement
 * s'affiche dès que LA MANCHE est finie — elle a son propre sondage —, tandis
 * que « le match est-il joué » vient du sondage DU MATCH, jusqu'à une seconde
 * plus tard. Dans cet intervalle le pied proposait « Manche suivante » sur un
 * match déjà décidé : le serveur refuse sans un mot (voir lancerMancheSuivante,
 * qui s'arrête sur l'issue du match), le bouton se grise trois secondes, et
 * rien n'arrive. Le BO3 à trois du parcours cliquait dans cette fenêtre quatre
 * fois sur dix — mesuré, dix exécutions seules —, puis attendait quarante
 * secondes une manche qui ne viendrait jamais.
 *
 * Le même intervalle emportait la barre système : le match passé à `finished`,
 * elle ne demande plus « Quitter la partie ? », si bien qu'« Aller au menu
 * principal » quittait sans confirmation à côté d'un « Manche suivante » encore
 * affiché. Une seule fenêtre, deux façons d'en tomber.
 *
 * `statutDeLaManche` est celui que porte l'état DU MATCH, pas celui de l'écran
 * de la manche : tant que le match n'a pas vu la manche finir, il ne l'a pas
 * comptée dans ses manches gagnées, et `vainqueurs` ne vaut donc rien. Les deux
 * venant du même relevé, les lire ensemble suffit — aucun délai à régler, et
 * aucun geste proposé qui soit déjà périmé.
 *
 * Les Playoffs du duel avaient leurs trois branches depuis toujours (le pied
 * de leur écran attendait « Préparation de la manche suivante… ») : là-bas
 * l'arbitre crée la manche d'avance et le bouton ne change que de vue, si bien
 * que la question ne s'est jamais posée. Le mode à plusieurs, où la manche se
 * lance, avait perdu la troisième.
 */
export function piedDuClassement(vainqueurs: string[] | null, statutDeLaManche: string | null): PiedDuClassement {
  if (vainqueurs !== null) return "resume";
  if (statutDeLaManche === "finished" || statutDeLaManche === "abandoned") return "suite";
  return "attente";
}

/**
 * Le temps entre deux relevés DU MATCH pendant qu'une de ses manches se joue.
 *
 * L'écran de la manche sonde déjà sa partie chaque seconde, et l'état du
 * match ne change qu'aux bornes d'une manche : le sonder au même rythme
 * doublait les requêtes de chaque joueur pour rien — sept allers-retours en
 * série par relevé du match. On le garde, plus lent, pour ce que lui seul voit
 * en pleine manche : un match qui s'arrête parce que les autres sont partis.
 * La fin de la manche, elle, se rattrape au bout du projecteur, qui relance un
 * relevé (voir MultiMatchPlay).
 */
export const CADENCE_DU_MATCH_PENDANT_LA_MANCHE_MS = 5_000;

/** null : la cadence ordinaire du sondage. */
export function cadenceDuMatch(
  etat: { status: string; activeRound: number; rounds: readonly { status: string | null }[] } | null,
): number | null {
  if (etat?.status !== "playing") return null;
  return etat.rounds[etat.activeRound - 1]?.status === "playing" ? CADENCE_DU_MATCH_PENDANT_LA_MANCHE_MS : null;
}

/**
 * Le salon où « Rejoindre » sans code fait entrer : le plus récent où l'on a
 * sa place — qu'on y soit déjà, ou qu'il y reste une chaise.
 *
 * Ne regarder que le tout dernier refusait l'entrée dès qu'il était plein,
 * alors qu'un autre salon attendait juste derrière. Et préférer, quel que soit
 * son âge, celui dont on fait déjà partie renvoyait dans un vieux salon quitté
 * en fermant l'onglet, au lieu de celui que des amis venaient d'ouvrir : c'est
 * la règle qu'avait le duel, et elle vaut ici aussi.
 *
 * `salles` va du plus récent au plus ancien. `mode` par défaut à `classique`
 * pour les Playoffs (lib/multi/match.ts), qui n'ont pas d'autre mode — le
 * salon d'une partie rapide passe le sien, depuis que `rejoindreDernierePartie`
 * ne mélange plus royale et classique (voir son appel dans lib/multi/salle.ts).
 */
export function salleOuverte(
  salles: { id: string; joueurs: string[] }[],
  arrivant: string,
  mode: ModeDePartie = "classique",
): string | null {
  return salles.find((s) => s.joueurs.includes(arrivant) || s.joueurs.length < plafondDe(mode))?.id ?? null;
}

/**
 * Après un départ, la partie s'arrête-t-elle ?
 *
 * Oui s'il ne reste qu'une personne, qui n'aurait plus personne à affronter —
 * ou s'il ne reste que des bots, qui ne jouent pas pour une salle vide.
 *
 * En royale, `restants` sont les SURVIVANTS — un éliminé reste à table pour
 * regarder, sans tenir la partie — et seul leur nombre compte, bots compris :
 * des bots encore debout ne l'arrêtent pas. Une seule personne debout, c'est
 * une victoire, que quitterPartie prononce. La règle est écrite ici une fois,
 * pour le serveur et pour la confirmation de départ, qui doit dire ce que le
 * serveur fera.
 */
export function partieSArreteApresDepart(restants: string[], mode: ModeDePartie = "classique"): boolean {
  if (mode === "royale") return restants.length <= 1;
  return restants.length < MULTI_MIN_JOUEURS || restants.every(estBot);
}

/**
 * Ce que coûte de partir, dit dans la confirmation « Quitter la partie ? ».
 *
 * La barre système annonçait « elle continue sans toi » à tout le monde, y
 * compris à l'hôte d'un salon — alors que son départ le ferme pour tous — et
 * au dernier adversaire d'une partie, qui s'arrête avec lui. Une confirmation
 * qui décrit mal ce qu'elle confirme ne protège de rien.
 *
 * `restants` : les joueurs encore là une fois qu'on serait parti — en royale,
 * ceux encore debout (voir partieSArreteApresDepart).
 */
export function consequenceDuDepart(
  statut: string,
  hote: boolean,
  restants: string[],
  mode: ModeDePartie = "classique",
  m: (typeof fr)["multi"]["depart"] = fr.multi.depart,
): string {
  if (statut === "waiting") {
    return hote ? m.salonFerme : m.salonQuitte;
  }
  if (mode === "royale") {
    // En royale, ce que partir coûte n'est pas la suite de la partie — elle
    // continue, ou un dernier debout la gagne —, c'est le rang : qui part
    // passe derrière tous les éliminés (classementRoyale, lib/multi/royale.ts),
    // alors que rester à table, même sans vie, garde le sien.
    if (partieSArreteApresDepart(restants, mode)) {
      return restants.length === 1
        ? m.royaleDernier
        : m.royaleAucun;
    }
    return m.royaleRang;
  }
  if (partieSArreteApresDepart(restants, mode)) return m.partieArret;
  return m.continue;
}
