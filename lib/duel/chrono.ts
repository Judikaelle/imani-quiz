/**
 * Les horloges d'une partie de duel.
 *
 * Trois durées, un arrondi et un bornage. C'est peu, et tout le reste en
 * dépend : le chrono d'une question, la grâce accordée à la notation, le
 * départ du projecteur. Les rassembler évite qu'une quatrième naisse ailleurs
 * avec ses propres règles.
 */

export const DUEL_TIMER_SECONDS = 15;

/**
 * Un chrono réglé à zéro n'en est pas un : la question attend sa réponse.
 *
 * C'est l'Entraînement « sans limite » (lib/solo/rythme.ts) — tout le reste
 * du jeu est minuté, et une personne qui lit ou vise lentement n'avait aucun
 * moyen de jouer sans courir. Pas de saignée, pas de grâce qui referme la
 * question : seule la certitude la ferme.
 */
export const SANS_LIMITE = 0;

/** La limite d'une question en millisecondes — l'infini pour un chrono sans limite. */
export const limiteEnMs = (timerSeconds: number): number => (timerSeconds === SANS_LIMITE ? Infinity : timerSeconds * 1000);

/**
 * La version du chrono des parties créées aujourd'hui — voir
 * `questionTimerSeconds` (lib/duel/scoring.ts).
 *
 * 1 (ou rien, sur les parties d'avant le 30 septembre 2026) : le chrono
 * s'étirait avec la longueur de la question. 2 : c'est le temps réglé, ni plus
 * ni moins. Chaque partie garde la sienne, et c'est avec elle qu'on la relit :
 * aucun score n'est enregistré, tous se recalculent à la lecture.
 */
export const CHRONO_ACTUEL = 2;

/**
 * How long past the clock a player may still be rating their own certainty
 * before the duel gives up waiting and moves on without it.
 *
 * Rating is off the clock on purpose, so there is no deadline to speak of —
 * this only stops a player who closed their laptop mid-question from freezing
 * the duel for the other one, who has no way out but abandoning it.
 */
export const DUEL_STAKE_GRACE_SECONDS = 45;

/**
 * Une proposition est-elle encore recevable, à cet écoulé ?
 *
 * Jusqu'au bout de la grâce, et pas seulement du chrono : le chrono ouvre la
 * saignée, il ne ferme pas la question. Les trois modes à saignée refusaient
 * pourtant toute réponse passé le chrono, chacun par sa propre ligne
 * `elapsedMs > limitMs` — pendant que l'écran disait « la question reste
 * ouverte » et laissait cliquer. La proposition se perdait en silence, la
 * certitude posée dessus ne notait rien, et l'on attendait la fin de la grâce
 * pour être compté muet. Une seule règle, ici, pour que les trois ne puissent
 * plus diverger.
 *
 * Pas la royale : elle n'a pas de saignée et ferme au chrono (voir
 * `questionCloseRoyale`).
 */
export function propositionRecevable(elapsedMs: number, limitMs: number): boolean {
  return elapsedMs <= limitMs + DUEL_STAKE_GRACE_SECONDS * 1000;
}

/**
 * Trois, deux, un.
 *
 * Le départ est daté *en avance* : questionStartedAt est posé quelques
 * secondes dans le futur, si bien que le temps écoulé de la première question
 * est négatif pendant le décompte, et vaut exactement zéro quand il s'achève.
 * Les deux écrans comptent donc ensemble, et le chrono ne perd rien.
 */
export const DUEL_COUNTDOWN_SECONDS = 3;

/**
 * Le départ d'une partie à plusieurs (Tony, 22 décembre 2026) : « Préparez-
 * vous… ça va partir ! », puis 3, 2, 1, puis une phrase — « Ayez confiance en
 * vous… mais soyez honnêtes 😉 » —, et seulement ensuite la lecture de la
 * première question. Seuls le Multijoueur et ses Playoffs le datent
 * (lancerPartie, lib/multi/salle.ts, et la manche suivante, lib/multi/match.ts) :
 * leur départ est posé ces secondes-là plus tôt, et l'écran lit où il en est
 * dans le temps écoulé (`momentDuDepart`, lib/duel/lecture.ts).
 *
 * La phrase a SON temps, avant la lecture : posée par-dessus, elle cachait
 * l'énoncé qui commençait à s'écrire, et volait du temps pour le lire.
 */
export const ANNONCE_DU_DEPART_SECONDS = 2;
export const PHRASE_DU_DEPART_SECONDS = 2;

/** L'avance du départ d'une partie à plusieurs : l'annonce, le décompte, la phrase. */
export const AVANCE_DU_DEPART_MS = (ANNONCE_DU_DEPART_SECONDS + DUEL_COUNTDOWN_SECONDS + PHRASE_DU_DEPART_SECONDS) * 1000;


/**
 * Le moment présent, arrondi à la seconde supérieure.
 *
 * Drizzle stocke ces colonnes en secondes (`mode: "timestamp"`) : la fraction
 * est perdue à l'écriture, et perdue vers le bas — un `new Date()` écrit tel
 * quel se relit jusqu'à 999 ms dans le passé. Le départ d'une question s'en
 * trouvait antidaté d'autant, et sa fenêtre se refermait d'autant plus tôt :
 * les questions après la première duraient jusqu'à une seconde de moins que
 * le chrono réglé, soit près de 7 % sur un chrono de 15 s.
 *
 * Écrire une seconde déjà entière rend la troncature sans effet : la valeur
 * relue est exactement celle écrite. L'encodage de la colonne ne change pas,
 * donc rien à migrer et rien à coordonner avec Hyphe, qui lit la même table.
 */
export function nextWholeSecond(atMs: number = Date.now()): Date {
  return new Date(Math.ceil(atMs / 1000) * 1000);
}


/**
 * De combien une annonce peut devancer ce que le serveur a vu.
 *
 * L'écart honnête, c'est le sondage (une seconde au plus avant que la question
 * n'apparaisse) et l'aller-retour réseau. Deux secondes couvrent une connexion
 * lente ; au-delà, l'annonce ne s'explique plus que par une requête forgée.
 */
export const ECART_D_ANNONCE_MAX_MS = 2_000;

/**
 * Retient le temps annoncé par le navigateur, borné par ce que le serveur a vu.
 *
 * Le chronométrage était entièrement côté serveur : chaque joueur payait alors
 * sa latence réseau sur son temps de réponse, et deux joueurs mal connectés à
 * parts inégales ne jouaient pas la même partie. Le navigateur, lui, date le
 * clic à l'instant du clic.
 *
 * On lui fait donc confiance, mais pas les yeux fermés : le temps retenu ne
 * peut pas être postérieur à l'instant où le serveur a reçu l'appel — une
 * requête ne voyage pas dans le temps —, ni antérieur de plus de
 * ECART_D_ANNONCE_MAX_MS, ni négatif. Une annonce à zéro forgée à la main
 * passait jusqu'au 1er décembre 2026 : elle décidait le point de vitesse, la
 * saignée et le départage, pas seulement le chronomètre affiché. La justesse
 * de la réponse, elle, se juge en base et ne se déclare pas.
 */
export function tempsRetenu(annonceMs: number | undefined, serveurMs: number): number {
  if (annonceMs === undefined || !Number.isFinite(annonceMs)) return Math.max(0, serveurMs);
  return Math.max(0, serveurMs - ECART_D_ANNONCE_MAX_MS, Math.min(Math.round(annonceMs), serveurMs));
}
