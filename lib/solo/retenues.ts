import { and, desc, eq } from "drizzle-orm";
import { duelAnswer, duelSession, soloAnswer, soloSession } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";

/**
 * Ce qui tient, et ce qui ne tient pas encore.
 *
 * L'écran d'entraînement disait combien de questions on avait justes dans
 * chaque séance. C'est un score, pas un apprentissage : dix sur dix sur des
 * questions qu'on connaissait déjà n'apprend rien, et quatre sur dix dont
 * trois qu'on ratait la semaine dernière en apprend beaucoup.
 *
 * LA SEULE MESURE HONNÊTE DE CE QU'ON RETIENT EST LA SECONDE RENCONTRE. Une
 * question vue une fois et réussie ne prouve rien — on la savait, peut-être
 * l'a-t-on devinée. Une question ratée puis retrouvée, si : c'est la
 * définition même de retenir. D'où trois familles, et une quatrième ligne qui
 * dit combien de questions n'ont pas encore été revues, parce que ce qu'on
 * ignore fait partie de ce qu'on montre.
 *
 * Le duel et l'entraînement comptent pareil. Une question ratée en duel puis
 * retrouvée à l'entraînement est retenue : c'est la personne qui apprend, pas
 * le mode de jeu.
 */

/** Une rencontre avec une question : ce qu'elle a donné, et quand. */
export interface Rencontre {
  questionId: string;
  correct: boolean;
  quand: Date;
}

export interface Retenues {
  /** Questions distinctes rencontrées au moins une fois. */
  vues: number;
  /** Rencontrées au moins deux fois : les seules dont on puisse dire quelque chose. */
  revues: number;
  /** Ratées un jour, justes à la dernière rencontre. C'est ce qu'on a appris. */
  acquises: number;
  /** Dernière rencontre fausse : le travail qui reste. */
  resistent: number;
  /** Justes à chaque rencontre. On les savait — ce n'est pas la même chose. */
  sues: number;
}

export const RETENUES_VIDES: Retenues = { vues: 0, revues: 0, acquises: 0, resistent: 0, sues: 0 };

/**
 * Le compte, à partir des rencontres.
 *
 * Les deux listes arrivent **la plus récente en tête**, chacune dans son
 * ordre. Elles viennent de deux tables dont les clés auto-incrémentées ne se
 * comparent pas entre elles, et Drizzle stocke les horodatages à la seconde :
 * deux réponses de la même seconde ne s'ordonnent donc pas par la date. Le tri
 * de fusion est stable, ce qui préserve l'ordre reçu à l'intérieur de chaque
 * source — la seule chose qui ne pourrait pas se départager serait un duel et
 * une séance joués dans la même seconde.
 *
 * Pure, et c'est voulu : ce qui décide de ce qu'on annonce à quelqu'un sur son
 * apprentissage doit pouvoir se relire et se vérifier sans base de données.
 */
export function compterRetenues(enDuel: readonly Rencontre[], enSolo: readonly Rencontre[]): Retenues {
  const lignes = [...enDuel, ...enSolo].sort((a, b) => b.quand.getTime() - a.quand.getTime());

  interface Suivi {
    rencontres: number;
    /** L'issue de la rencontre la plus récente — la première vue, l'ordre étant décroissant. */
    derniereJuste: boolean;
    rateeUnJour: boolean;
  }
  const parQuestion = new Map<string, Suivi>();
  for (const l of lignes) {
    const suivi = parQuestion.get(l.questionId);
    if (!suivi) {
      parQuestion.set(l.questionId, { rencontres: 1, derniereJuste: l.correct, rateeUnJour: !l.correct });
      continue;
    }
    suivi.rencontres += 1;
    if (!l.correct) suivi.rateeUnJour = true;
  }

  const compte = { ...RETENUES_VIDES, vues: parQuestion.size };
  for (const s of parQuestion.values()) {
    if (s.rencontres > 1) compte.revues += 1;
    if (!s.derniereJuste) compte.resistent += 1;
    else if (s.rateeUnJour) compte.acquises += 1;
    else compte.sues += 1;
  }
  return compte;
}

/** Ce que ce joueur retient, duel et entraînement confondus. */
export async function lireRetenues(username: string): Promise<Retenues> {
  const db = getDuelDb();

  // Trié sur la clé auto-incrémentée et non sur createdAt, pour la raison
  // dite plus haut : à la seconde près, la date ne départage rien.
  //
  // Sans les parties du debug, comme « Mes erreurs » (lib/duel/history.ts) :
  // ce sont des essais, pas des souvenirs. Sans la jointure, chaque question
  // jouée au debug comptait comme vue, et une erreur fabriquée « résistait ».
  const enDuel = await db
    .select({ questionId: duelAnswer.questionId, correct: duelAnswer.correct, quand: duelAnswer.createdAt })
    .from(duelAnswer)
    .innerJoin(duelSession, eq(duelSession.id, duelAnswer.duelSessionId))
    .where(and(eq(duelAnswer.username, username), eq(duelSession.debug, false)))
    .orderBy(desc(duelAnswer.id))
    .all();

  // La table des réponses d'entraînement ne porte pas le nom du joueur — il
  // est sur la séance — d'où la jointure.
  const enSolo = await db
    .select({ questionId: soloAnswer.questionId, correct: soloAnswer.correct, quand: soloAnswer.createdAt })
    .from(soloAnswer)
    .innerJoin(soloSession, eq(soloSession.id, soloAnswer.soloSessionId))
    .where(eq(soloSession.username, username))
    .orderBy(desc(soloAnswer.id))
    .all();

  return compterRetenues(enDuel, enSolo);
}
