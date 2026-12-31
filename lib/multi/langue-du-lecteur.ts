import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { langueDeLaPartie, type Langue } from "@/lib/i18n/langues";
import type { LigneDeRecap } from "@/lib/multi/etat";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * Chacun lit la partie dans sa langue (demande de Pierre, 31 décembre 2026).
 *
 * Toute la table jouait dans celle de qui avait ouvert le salon : des amis
 * anglophones, invités par quelqu'un qui joue en français, recevaient des
 * questions en français. La partie garde SA langue — celle où ses réponses
 * s'écrivent en base, se corrigent et se chronomètrent —, et le texte se
 * traduit au bord : en partant vers l'écran, et au retour du clic.
 */

/**
 * La traduction d'une question, ses propositions rangées comme dans la langue
 * de la partie : la n° 2 y est la n° 2 ici. C'est ce qui permet de passer de
 * l'une à l'autre, et ce qui garde le même ordre sur la télé et les téléphones.
 *
 * Le corpus ne garantit pas ce rangement : la traduction met toujours la bonne
 * en tête, le français non (169 questions). Les mauvaises, elles, se suivent.
 * Une traduction qui ne tombe pas juste est laissée : la question se lit alors
 * dans la langue de la partie.
 */
export function alignee(q: SessionQuestion, traduite: SessionQuestion | undefined): SessionQuestion {
  if (!traduite || !q.choices || !traduite.choices) return q;
  const mauvaises = traduite.choices.filter((c) => c !== traduite.answer);
  if (mauvaises.length !== q.choices.filter((c) => c !== q.answer).length || traduite.choices.length !== q.choices.length) return q;
  let k = 0;
  return { ...traduite, choices: q.choices.map((c) => (c === q.answer ? traduite.answer : mauvaises[k++])) };
}

/** Un choix de l'une dit dans l'autre ; tel quel s'il n'en est pas un. */
export function choixTraduit(choix: string, de: SessionQuestion, vers: SessionQuestion): string {
  const rang = de.choices?.indexOf(choix) ?? -1;
  return vers.choices?.[rang] ?? choix;
}

/** Les questions d'une partie, telles que les lit cette personne. Les siennes, si elle lit la langue de la partie. */
export async function questionsDuLecteur(
  partie: { langue?: string | null },
  questions: ReadonlyMap<string, SessionQuestion>,
  langue: Langue | undefined,
): Promise<ReadonlyMap<string, SessionQuestion>> {
  if (!langue || langue === langueDeLaPartie(partie) || questions.size === 0) return questions;
  const traduites = await getQuestionsByIds([...questions.keys()], langue);
  return new Map([...questions].map(([id, q]) => [id, alignee(q, traduites.get(id))]));
}

/** Une ligne du récapitulatif, énoncé, propositions et réponses de chacun compris. */
export function ligneDuLecteur(ligne: LigneDeRecap, vers: SessionQuestion | undefined): LigneDeRecap {
  if (!vers || vers === ligne.question) return ligne;
  return {
    ...ligne,
    question: vers,
    answer: vers.answer,
    choices: vers.choices,
    reponses: Object.fromEntries(
      Object.entries(ligne.reponses).map(([u, r]) => [u, r && r.choice !== null ? { ...r, choice: choixTraduit(r.choice, ligne.question, vers) } : r]),
    ),
  };
}
