import { encoderFigure, figureDe, figureDeBot, paireDe } from "@/lib/figure/figure";
import type { Confidence } from "@/lib/quiz/confidence";
import { tirage } from "@/lib/reveal/rarete";

/**
 * Les bots d'une partie à plusieurs — de quoi remplir une table seul, et voir
 * le projecteur raconter quelque chose.
 *
 * Un bot unique, celui du duel, répond « correctement la plupart du temps » :
 * à huit, sept copies de lui ne feraient jamais de troupeau, jamais de
 * photo-finish, jamais de pari perdu. Chacun a donc un caractère, choisi pour
 * provoquer une des histoires que lib/multi/reveal.ts sait raconter.
 *
 * SEPT CARACTÈRES, MAIS PLUS DE SEPT BOTS. Un Battle Royale se joue à
 * cinquante, et personne ne réunira cinquante personnes pour vérifier un
 * correctif : il faut donc quarante-neuf bots, soit sept EXEMPLAIRES de chaque
 * caractère. Un exemplaire est un joueur à part entière — son nom, sa figure,
 * son plan —, et deux exemplaires d'un caractère ne décident jamais la même
 * chose : la graine porte l'exemplaire, pas le caractère. Sans ça, cinquante
 * bots donnaient sept blocs qui répondaient à la même milliseconde avec le
 * même verdict et la même erreur.
 *
 * Deux graines, en revanche, n'en portent AUCUN, et c'est voulu : celle du
 * piège, qui attrape tout le monde d'un coup, et celle du troupeau, qui pose
 * tous les moutons sur la même mauvaise réponse. Les instancier « par
 * cohérence » casserait les deux mécaniques — `bots.test.ts` les garde.
 *
 * Comme le bot du duel, rien n'est tiré au hasard : l'arbitre les rejoue à
 * chaque sondage, et un tirage changerait d'avis toutes les secondes. Tout se
 * déduit de la partie, de la question et de l'exemplaire (voir `tirage`).
 *
 * Ce ne sont pas des comptes : `bot:<id>` et `bot:<id>#<n>` n'existent que
 * dans partie_joueur et partie_reponse, jamais dans AUTH_USERS.
 */

export const PREFIXE_BOT = "bot:";

export type CaractereId = "bip" | "boulon" | "pixel" | "watt" | "octet" | "circuit" | "rouille";

export interface Caractere {
  id: CaractereId;
  nom: string;
  /** Ce qu'on en dit dans le salon, pour savoir qui provoque quoi. */
  role: string;
}

/**
 * Dans l'ordre où ils arrivent au salon : les premiers suffisent à faire vivre
 * une petite table.
 *
 * Un caractère n'a plus de figure à lui : chaque exemplaire tire la sienne de
 * son nom (`figureDeBot`), depuis que les figures dessinées ont remplacé les
 * emoji, le 11 octobre 2026.
 */
export const CARACTERES: readonly Caractere[] = [
  { id: "bip", nom: "Bip", role: "rapide, et ne doute de rien" },
  { id: "boulon", nom: "Boulon", role: "suit le troupeau" },
  { id: "pixel", nom: "Pixel", role: "talonne Bip" },
  { id: "watt", nom: "Watt", role: "parie toujours à fond" },
  { id: "octet", nom: "Octet", role: "suit le troupeau aussi" },
  { id: "circuit", nom: "Circuit", role: "lent, mais trouve souvent" },
  { id: "rouille", nom: "Rouille", role: "oublie parfois de répondre" },
];

export function estBot(username: string): boolean {
  return username.startsWith(PREFIXE_BOT);
}

/**
 * Ce qui sépare un caractère du numéro de son exemplaire — `bot:bip#12`.
 *
 * Le premier exemplaire n'en porte pas : il s'écrit `bot:bip`, comme avant les
 * exemplaires. Ce n'est pas une élégance, c'est ce qui évite une migration —
 * la base de jeu porte l'historique des parties déjà jouées, où les bots
 * s'appellent `bot:bip`, et rien ne migre au déploiement.
 */
const MARQUE_D_EXEMPLAIRE = "#";

/** Un exemplaire d'un caractère : qui il est, et le combientième il est. */
export interface ExemplaireDeBot extends Caractere {
  /** 1 pour le premier, celui dont le nom ne porte pas de numéro. */
  numero: number;
  /** Son nom dans partie_joueur : `bot:bip`, puis `bot:bip#2`. */
  username: string;
}

export function usernameDuBot(id: CaractereId, numero = 1): string {
  return numero <= 1 ? `${PREFIXE_BOT}${id}` : `${PREFIXE_BOT}${id}${MARQUE_D_EXEMPLAIRE}${numero}`;
}

/**
 * Qui est ce bot, et le combientième exemplaire il est.
 *
 * Une seule écriture par exemplaire, et c'est la raison des refus ci-dessous :
 * `bot:bip#1` et `bot:bip#01` désignent tous deux celui qui s'écrit `bot:bip`.
 * Les accepter mettrait deux lignes de partie_joueur sur un seul bot, chacune
 * avec ses vies et sa figure, et l'écran en montrerait deux.
 *
 * Un nom que cette fonction refuse est écarté en SILENCE par jeu.ts — il ne
 * joue pas et on ne l'attend pas (`undefined?.repond` est faux). En royale il
 * perdrait une vie par question et s'éliminerait en trois tours sans que rien
 * ne le dise. D'où la sévérité ici : mieux vaut qu'aucun nom ambigu ne
 * s'écrive que d'avoir à chercher ce silence dans le client.
 */
export function caractereDe(username: string): ExemplaireDeBot | null {
  if (!estBot(username)) return null;
  const reste = username.slice(PREFIXE_BOT.length);
  const marque = reste.indexOf(MARQUE_D_EXEMPLAIRE);
  const caractere = CARACTERES.find((c) => c.id === (marque === -1 ? reste : reste.slice(0, marque)));
  if (!caractere) return null;
  if (marque === -1) return { ...caractere, numero: 1, username };
  const chiffres = reste.slice(marque + MARQUE_D_EXEMPLAIRE.length);
  // Ni zéro en tête, ni signe, ni second `#` : une seule écriture par numéro.
  if (!/^[1-9][0-9]*$/.test(chiffres)) return null;
  const numero = Number(chiffres);
  if (!Number.isSafeInteger(numero) || numero < 2) return null;
  return { ...caractere, numero, username };
}

/**
 * Combien d'exemplaires au plus, tous caractères confondus : sept de chacun,
 * soit exactement une royale pleine moins l'hôte.
 *
 * C'est un choix et non une dérivation. Le compte était borné par les
 * cinquante emoji, une figure par exemplaire ; les figures dessinées offrent
 * cent douze silhouettes, assez pour tout le monde. `lib/multi/bots.test.ts`
 * rougit le jour où ce compte passe sous le plafond du mode, sans quoi une
 * royale asseoirait en silence moins de bots qu'on lui en demande.
 */
export const NOMBRE_MAX_DE_BOTS = 7 * CARACTERES.length;

/** Une place de bot au salon : ce qu'on écrit dans partie_joueur, et rien de plus. */
export interface PlaceDeBot {
  id: CaractereId;
  numero: number;
  username: string;
  /** Sa figure, encodée — voir `figureDeBot`. */
  avatar: string;
}

/**
 * Les `combien` premières places de bots, dans l'ordre d'arrivée.
 *
 * Les sept caractères, puis leurs seconds exemplaires, et ainsi de suite :
 * une royale à douze bots a ainsi cinq caractères en double plutôt que cinq
 * Bip d'affilée, et le projecteur garde de quoi raconter chaque histoire.
 *
 * Chacun sous une silhouette — couleur et forme — que personne d'autre ne
 * porte : ni les personnes déjà assises (`prises`), ni les bots assis avant
 * lui.
 */
export function placesDeBots(combien: number, prises: ReadonlySet<string> = new Set()): PlaceDeBot[] {
  const places: PlaceDeBot[] = [];
  const dejaPrises = new Set(prises);
  for (let rang = 0; rang < Math.min(combien, NOMBRE_MAX_DE_BOTS); rang++) {
    const caractere = CARACTERES[rang % CARACTERES.length];
    const numero = Math.floor(rang / CARACTERES.length) + 1;
    const username = usernameDuBot(caractere.id, numero);
    const figure = figureDeBot(username, dejaPrises);
    dejaPrises.add(paireDe(figure));
    places.push({ id: caractere.id, numero, username, avatar: encoderFigure(figure) });
  }
  return places;
}

/**
 * Le prochain bot à faire entrer : la première place qui n'est pas déjà prise.
 *
 * `combien` est le nombre d'exemplaires que le mode admet — les sept
 * caractères en classique, quarante-neuf en royale. Sans ce paramètre la
 * fonction rendait `null` au huitième, et c'était l'un des trois verrous
 * indépendants qui tenaient le Multijoueur à sept bots.
 *
 * Sa figure évite les silhouettes déjà assises (`prises`) : celles des
 * personnes, et celles des autres bots.
 */
export function prochainBot(presents: string[], combien = CARACTERES.length, prises: ReadonlySet<string> = new Set()): PlaceDeBot | null {
  const place = placesDeBots(combien).find((p) => !presents.includes(p.username));
  return place ? { ...place, avatar: encoderFigure(figureDeBot(place.username, prises)) } : null;
}

/**
 * Les bots à rhabiller, quand une personne arrive ou change de figure au
 * salon : ceux dont la silhouette — couleur et forme — est désormais la sienne,
 * ou celle d'un bot assis avant eux. Chacun garde ses yeux, sa bouche et sa
 * coiffe ; seule sa paire change.
 *
 * Les personnes passent toujours d'abord : deux personnes peuvent se
 * ressembler, un bot ne ressemble jamais à personne.
 */
export function figuresDesBotsAReprendre(joueurs: readonly { username: string; avatar: string | null }[]): { username: string; avatar: string }[] {
  const prises = new Set(joueurs.filter((j) => !estBot(j.username)).map((j) => paireDe(figureDe(j.avatar, j.username))));
  // D'abord, tout ce qui reste en place : un bot rhabillé ne doit pas prendre
  // la silhouette d'un bot assis plus loin, qui devrait alors se rhabiller à
  // son tour.
  const aReprendre: string[] = [];
  for (const j of joueurs.filter((x) => estBot(x.username))) {
    const paire = paireDe(figureDe(j.avatar, j.username));
    if (prises.has(paire)) aReprendre.push(j.username);
    else prises.add(paire);
  }
  return aReprendre.map((username) => {
    const figure = figureDeBot(username, prises);
    prises.add(paireDe(figure));
    return { username, avatar: encoderFigure(figure) };
  });
}

export interface PlanDuBot {
  /** Faux : il laisse passer la question, comme un joueur distrait. */
  repond: boolean;
  correct: boolean;
  /** Quelle mauvaise réponse, s'il se trompe : celle du troupeau, ou une à lui. */
  erreur: "troupeau" | "sienne";
  answeredAtMs: number;
  confidence: Confidence;
}

/** Une question sur cinq est un piège : tous les bots tombent dans le panneau, sauf le prudent. */
const PART_DE_PIEGES = 0.2;

/** Ce que l'usure ne dépasse jamais : à ce point, un bot se trompe deux fois sur trois. */
export const USURE_MIN_DES_BOTS = 0.45;

/** Au-dessus de cet effectif, l'usure ne joue pas : la royale se joue comme avant. */
const EFFECTIF_SANS_USURE = 12;

/**
 * Ce qui reste de l'assurance d'un bot quand il ne reste plus grand monde.
 *
 * LA FIN DE PARTIE TRAÎNAIT, et c'est de l'arithmétique plutôt qu'un défaut :
 * trois bots avec jusqu'à trois vies font neuf vies à brûler, et les
 * caractères réussissent de 30 % (Boulon) à 88 % (Circuit, que les pièges
 * AIDENT). À une vie et demie perdue par question, il fallait six questions
 * pour finir — six questions qu'on regarde sans pouvoir rien y faire quand on
 * est soi-même sorti.
 *
 * L'usure abaisse la barre de réussite de chacun à mesure que le champ se
 * vide : pleine au-dessus de douze en lice, elle descend jusqu'à
 * `USURE_MIN_DES_BOTS` à deux. Ce n'est pas un rééquilibrage des caractères —
 * une royale à cinquante se joue exactement comme avant — c'est une pression
 * de fin de partie, celle que le cercle qui se referme joue ailleurs.
 *
 * ELLE NE PEUT QUE RENDRE UNE RÉPONSE FAUSSE, JAMAIS JUSTE : elle multiplie un
 * seuil, elle ne redistribue pas un tirage. Un test l'épingle sur les sept
 * caractères.
 */
export function usureDesBots(enLice: number): number {
  const n = Math.max(0, Math.trunc(enLice));
  if (n >= EFFECTIF_SANS_USURE) return 1;
  const part = Math.max(0, n - 2) / (EFFECTIF_SANS_USURE - 2);
  return USURE_MIN_DES_BOTS + part * (1 - USURE_MIN_DES_BOTS);
}

function parmi<T>(options: readonly T[], x: number): T {
  return options[Math.min(options.length - 1, Math.floor(x * options.length))];
}

/**
 * Ce que ce bot fait sur cette question.
 *
 * Les temps sont bornés sous la fin du chrono : un bot ne paie jamais de
 * saignée — ce serait un défaut de réglage, pas un caractère.
 */
export function planDuBot(
  id: CaractereId,
  numero: number,
  partieId: string,
  questionId: string,
  limitMs: number,
  /** Combien sont encore en lice : c'est ce qui use les bots en fin de partie. */
  enLice: number,
): PlanDuBot {
  // De l'EXEMPLAIRE, pas du caractère. Sur la graine du caractère seul, les
  // sept Bip d'une royale répondaient à la même milliseconde, avec le même
  // verdict et la même certitude : cinquante joueurs pour sept comportements.
  const x = (cle: string) => tirage(`${partieId}:${questionId}:${usernameDuBot(id, numero)}:${cle}`);
  // Le piège, lui, ne porte AUCUN identifiant de bot, et c'est ce qui fait
  // qu'il attrape tout le monde d'un coup. L'instancier « par cohérence »
  // casserait la mécanique.
  const piege = tirage(`${partieId}:${questionId}:piege`) < PART_DE_PIEGES;
  const borne = (ms: number) => Math.round(Math.max(800, Math.min(ms, limitMs * 0.85, limitMs - 300)));
  // La barre de réussite, abaissée par l'usure de fin de partie.
  const barre = (seuil: number) => seuil * usureDesBots(enLice);

  switch (id) {
    case "bip": {
      const correct = !piege && x("juste") < barre(0.8);
      return {
        repond: true,
        correct,
        erreur: "sienne",
        answeredAtMs: borne(1_800 + x("temps") * 1_700),
        confidence: parmi(correct ? (["high", "certain"] as const) : (["medium", "high"] as const), x("certitude")),
      };
    }
    case "pixel": {
      // Il suit Bip de moins d'une seconde : quand les deux ont juste, c'est
      // un photo-finish, et le point de vitesse se joue à la course.
      // Le Bip du MÊME exemplaire : Pixel 3 talonne Bip 3, et non le premier
      // Bip — sinon les sept Pixel se collent tous au même instant.
      const bip = planDuBot("bip", numero, partieId, questionId, limitMs, enLice);
      const correct = !piege && x("juste") < barre(0.75);
      return {
        repond: true,
        correct,
        erreur: "sienne",
        answeredAtMs: borne(bip.answeredAtMs + 150 + x("temps") * 700),
        confidence: parmi(["medium", "high"] as const, x("certitude")),
      };
    }
    case "boulon":
    case "octet":
      return {
        repond: true,
        correct: !piege && x("juste") < barre(0.3),
        erreur: "troupeau",
        answeredAtMs: borne(4_000 + x("temps") * 4_000),
        confidence: parmi(["unsure", "medium"] as const, x("certitude")),
      };
    case "watt": {
      // Toujours « certain » : quand il se trompe, c'est un pari perdu.
      const correct = !piege && x("juste") < barre(0.45);
      return {
        repond: true,
        correct,
        erreur: x("erreur") < 0.6 ? "troupeau" : "sienne",
        answeredAtMs: borne(2_500 + x("temps") * 2_500),
        confidence: "certain",
      };
    }
    case "circuit":
      // Le seul qui ne tombe pas dans les pièges : quand tout le monde s'est
      // trompé autour de lui, il est envers et contre tous.
      return {
        repond: true,
        correct: piege || x("juste") < barre(0.85),
        erreur: "sienne",
        answeredAtMs: borne(7_000 + x("temps") * 4_000),
        confidence: parmi(["low", "unsure", "medium"] as const, x("certitude")),
      };
    case "rouille":
      return {
        repond: x("silence") >= 0.3,
        correct: !piege && x("juste") < barre(0.5),
        erreur: x("erreur") < 0.5 ? "troupeau" : "sienne",
        answeredAtMs: borne(8_000 + x("temps") * 5_000),
        confidence: parmi(["low", "unsure", "medium", "high", "certain"] as const, x("certitude")),
      };
  }
}

/**
 * La proposition que le bot donne, d'après son plan.
 *
 * Le troupeau se retrouve sur la MÊME mauvaise réponse : elle se tire de la
 * question seule, sans aucun identifiant de bot, et c'est ce qui les groupe.
 *
 * Une erreur « à soi » se tire de l'EXEMPLAIRE, et non du caractère : sur la
 * graine du caractère seul, deux Bip qui se trompaient chacun de leur côté
 * choisissaient la même mauvaise proposition — un troupeau qu'on n'avait pas
 * demandé, au milieu de ceux qui sont censés se tromper séparément.
 */
export function choixDuBot(
  plan: PlanDuBot,
  id: CaractereId,
  numero: number,
  partieId: string,
  question: { id: string; answer: string; choices: string[] | null },
): string {
  if (plan.correct) return question.answer;
  const fausses = (question.choices ?? []).filter((c) => c !== question.answer);
  if (fausses.length === 0) return "";
  const graine =
    plan.erreur === "troupeau"
      ? `${partieId}:${question.id}:troupeau`
      : `${partieId}:${question.id}:${usernameDuBot(id, numero)}:erreur-choix`;
  return parmi(fausses, tirage(graine));
}

/**
 * Les bots qui répondent MAINTENANT : leur heure est venue, ils comptent
 * répondre, et ils ne l'ont pas encore fait.
 *
 * Le dernier critère n'est pas un détail. L'arbitre tourne à chaque sondage
 * de l'hôte, une fois par seconde, et réinsérait à chaque passage la réponse
 * de tous les bots déjà passés — `onConflictDoNothing` l'effaçait sans bruit,
 * mais l'écriture avait lieu : sept par seconde à huit joueurs, de quoi
 * verrouiller la base SQLite des parcours, et autant de lignes facturées par
 * Turso pour rien.
 */
export function botsQuiRepondent<T extends { username: string; plan: PlanDuBot }>(
  bots: T[],
  dejaRepondu: ReadonlySet<string>,
  elapsedMs: number,
): T[] {
  return bots.filter((b) => b.plan.repond && elapsedMs >= b.plan.answeredAtMs && !dejaRepondu.has(b.username));
}
