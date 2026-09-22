import type { AvatarId } from "@/lib/duel/avatars";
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
 * Comme le bot du duel, rien n'est tiré au hasard : l'arbitre les rejoue à
 * chaque sondage, et un tirage changerait d'avis toutes les secondes. Tout se
 * déduit de la partie, de la question et du bot (voir `tirage`).
 *
 * Ce ne sont pas des comptes : `bot:<id>` n'existe que dans partie_joueur et
 * partie_reponse, jamais dans AUTH_USERS.
 */

export const PREFIXE_BOT = "bot:";

export type CaractereId = "bip" | "boulon" | "pixel" | "watt" | "octet" | "circuit" | "rouille";

export interface Caractere {
  id: CaractereId;
  nom: string;
  /** Ce qu'on en dit dans le salon, pour savoir qui provoque quoi. */
  role: string;
  avatar: AvatarId;
}

/** Dans l'ordre où ils arrivent au salon : les premiers suffisent à faire vivre une petite table. */
export const CARACTERES: readonly Caractere[] = [
  { id: "bip", nom: "Bip", role: "rapide, et ne doute de rien", avatar: "tigre" },
  { id: "boulon", nom: "Boulon", role: "suit le troupeau", avatar: "panda" },
  { id: "pixel", nom: "Pixel", role: "talonne Bip", avatar: "renard" },
  { id: "watt", nom: "Watt", role: "parie toujours à fond", avatar: "lion" },
  { id: "octet", nom: "Octet", role: "suit le troupeau aussi", avatar: "koala" },
  { id: "circuit", nom: "Circuit", role: "lent, mais trouve souvent", avatar: "hibou" },
  { id: "rouille", nom: "Rouille", role: "oublie parfois de répondre", avatar: "poulpe" },
];

export function estBot(username: string): boolean {
  return username.startsWith(PREFIXE_BOT);
}

export function usernameDuBot(id: CaractereId): string {
  return `${PREFIXE_BOT}${id}`;
}

export function caractereDe(username: string): Caractere | null {
  if (!estBot(username)) return null;
  return CARACTERES.find((c) => usernameDuBot(c.id) === username) ?? null;
}

/** Le prochain bot à faire entrer : le premier caractère qui n'est pas déjà à la table. */
export function prochainBot(presents: string[]): Caractere | null {
  return CARACTERES.find((c) => !presents.includes(usernameDuBot(c.id))) ?? null;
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

function parmi<T>(options: readonly T[], x: number): T {
  return options[Math.min(options.length - 1, Math.floor(x * options.length))];
}

/**
 * Ce que ce bot fait sur cette question.
 *
 * Les temps sont bornés sous la fin du chrono : un bot ne paie jamais de
 * saignée — ce serait un défaut de réglage, pas un caractère.
 */
export function planDuBot(id: CaractereId, partieId: string, questionId: string, limitMs: number): PlanDuBot {
  const x = (cle: string) => tirage(`${partieId}:${questionId}:${id}:${cle}`);
  const piege = tirage(`${partieId}:${questionId}:piege`) < PART_DE_PIEGES;
  const borne = (ms: number) => Math.round(Math.max(800, Math.min(ms, limitMs * 0.85, limitMs - 300)));

  switch (id) {
    case "bip": {
      const correct = !piege && x("juste") < 0.8;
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
      const bip = planDuBot("bip", partieId, questionId, limitMs);
      const correct = !piege && x("juste") < 0.75;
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
        correct: !piege && x("juste") < 0.3,
        erreur: "troupeau",
        answeredAtMs: borne(4_000 + x("temps") * 4_000),
        confidence: parmi(["unsure", "medium"] as const, x("certitude")),
      };
    case "watt": {
      // Toujours « certain » : quand il se trompe, c'est un pari perdu.
      const correct = !piege && x("juste") < 0.45;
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
        correct: piege || x("juste") < 0.85,
        erreur: "sienne",
        answeredAtMs: borne(7_000 + x("temps") * 4_000),
        confidence: parmi(["low", "unsure", "medium"] as const, x("certitude")),
      };
    case "rouille":
      return {
        repond: x("silence") >= 0.3,
        correct: !piege && x("juste") < 0.5,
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
 * question seule, pas du bot. Une erreur « à soi » se tire du bot.
 */
export function choixDuBot(
  plan: PlanDuBot,
  id: CaractereId,
  partieId: string,
  question: { id: string; answer: string; choices: string[] | null },
): string {
  if (plan.correct) return question.answer;
  const fausses = (question.choices ?? []).filter((c) => c !== question.answer);
  if (fausses.length === 0) return "";
  const graine = plan.erreur === "troupeau" ? `${partieId}:${question.id}:troupeau` : `${partieId}:${question.id}:${id}:erreur-choix`;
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
