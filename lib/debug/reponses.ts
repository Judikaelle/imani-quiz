import { inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import type { Periode } from "./periode";

/**
 * Debug › Tableau de bord, panneau Questions : sur la période, les questions
 * les plus ratées et les mieux réussies, les plus signalées, et ce que vaut la
 * mise — à chaque niveau de certitude, combien de fois on avait raison.
 *
 * Les réponses de Multijoueur et de Battle Royale (bots exclus) et
 * d'Entraînement (hors debug), des parties lancées dans la période : on part
 * de la date de la partie, qui a son index. Les énoncés viennent de la base
 * de questions, pour les seules lignes affichées.
 */

/** Sous ce nombre de réponses, un taux de réussite ne dit rien. */
export const MIN_REPONSES = 5;
const LIGNES = 6;

export const CERTITUDES = ["low", "unsure", "medium", "high", "certain"] as const;
export type Certitude = (typeof CERTITUDES)[number];

export interface QuestionJouee {
  id: string;
  /** Nul si la question n'est plus dans la base. */
  enonce: string | null;
  n: number;
  justes: number;
}

export interface Reponses {
  /** Toutes les réponses de la période. */
  total: number;
  /** Les questions qui ont au moins MIN_REPONSES réponses. */
  qualifiees: number;
  ratees: QuestionJouee[];
  reussies: QuestionJouee[];
  signalees: { id: string; enonce: string | null; n: number; avecRaison: number }[];
  /** Par niveau de mise, du plus prudent au plus sûr ; `null` pour les réponses sans mise. */
  certitudes: { certitude: Certitude | null; n: number; justes: number }[];
}

type Ligne = Record<string, unknown>;
const nombre = (v: unknown) => Number(v ?? 0);

/** Les plus ratées d'abord, puis les mieux réussies parmi les autres — à taux égal, la plus jouée d'abord. */
export function classerLesQuestions(lignes: readonly Omit<QuestionJouee, "enonce">[], limite = LIGNES) {
  const taux = (q: { n: number; justes: number }) => q.justes / q.n;
  const ratees = [...lignes].sort((a, b) => taux(a) - taux(b) || b.n - a.n).slice(0, limite);
  const reussies = lignes
    .filter((q) => !ratees.includes(q))
    .sort((a, b) => taux(b) - taux(a) || b.n - a.n)
    .slice(0, limite);
  return { ratees, reussies };
}

export async function chargerLesReponses(p: Pick<Periode, "debut" | "fin">): Promise<Reponses> {
  const db = getDuelDb();
  const a = Math.floor(p.debut / 1000);
  const b = Math.ceil(p.fin / 1000);
  const reponses = `r(q, ok, c) as (
      select r.question_id, r.correct, r.confidence from partie p join partie_reponse r on r.partie_id = p.id
        where p.created_at >= ${a} and p.created_at < ${b} and r.username not like 'bot:%'
      union all
      select x.question_id, x.correct, x.confidence from solo_session s join solo_answer x on x.solo_session_id = s.id
        where s.debug = 0 and s.created_at >= ${a} and s.created_at < ${b}
    )`;
  const [parQuestion, parCertitude, signalees] = (await Promise.all([
    db.all(sql.raw(`with ${reponses} select q, count(*) n, sum(ok) justes from r group by q having count(*) >= ${MIN_REPONSES} limit 2000`)),
    db.all(sql.raw(`with ${reponses} select c, count(*) n, sum(ok) justes from r group by c`)),
    db.all(
      sql.raw(
        `select question_id q, count(*) n, count(raison) raisons, max(created_at) t from question_signalement
          where created_at >= ${a} and created_at < ${b} group by 1 order by 2 desc, 4 desc limit ${LIGNES}`,
      ),
    ),
  ])) as Ligne[][];

  const { ratees, reussies } = classerLesQuestions(parQuestion.map((l) => ({ id: String(l.q), n: nombre(l.n), justes: nombre(l.justes) })));
  const ids = [...new Set([...ratees, ...reussies].map((q) => q.id).concat(signalees.map((l) => String(l.q))))];
  const enonces = new Map(
    ids.length ? (await getDb().select({ id: quizQuestion.id, question: quizQuestion.question }).from(quizQuestion).where(inArray(quizQuestion.id, ids)).all()).map((q) => [q.id, q.question]) : [],
  );
  const avecEnonce = (q: Omit<QuestionJouee, "enonce">) => ({ ...q, enonce: enonces.get(q.id) ?? null });
  const rang = (c: unknown) => (c == null ? -1 : CERTITUDES.indexOf(c as Certitude));

  return {
    total: parCertitude.reduce((s, l) => s + nombre(l.n), 0),
    qualifiees: parQuestion.length,
    ratees: ratees.map(avecEnonce),
    reussies: reussies.map(avecEnonce),
    signalees: signalees.map((l) => ({ id: String(l.q), enonce: enonces.get(String(l.q)) ?? null, n: nombre(l.n), avecRaison: nombre(l.raisons) })),
    certitudes: parCertitude
      .filter((l) => l.c == null || CERTITUDES.includes(l.c as Certitude))
      .sort((x, y) => rang(x.c) - rang(y.c))
      .map((l) => ({ certitude: (l.c ?? null) as Certitude | null, n: nombre(l.n), justes: nombre(l.justes) })),
  };
}
