import { inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { matieresDuSalon } from "@/lib/quiz/matieres-du-salon";
import { collectQuestionIdsWithTypes } from "@/lib/quiz/queries";
import type { Periode } from "./periode";

/**
 * Debug › Tableau de bord, panneau Questions : sur la période, les questions
 * les plus ratées et les mieux réussies, les plus signalées, ce qui sort et ce
 * qui se réussit dans chaque matière, et ce que vaut la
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

export interface MatiereJouee {
  slug: string;
  nom: string;
  /** Combien de questions la base en porte. */
  corpus: number;
  /** Combien de fois une de ses questions a été posée. */
  tirages: number;
  /** Combien de réponses, et combien de justes. */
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
  /** Toutes les matières, la plus tirée d'abord — celles qui ne sortent jamais comprises. */
  matieres: MatiereJouee[];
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

/** Les tirages et les réponses, question par question, rangés par matière. Une question de deux matières compte dans les deux. */
async function parMatiere(tirages: readonly Ligne[], reponses: readonly Ligne[]): Promise<MatiereJouee[]> {
  const [matieres, corpus] = await Promise.all([matieresDuSalon(), collectQuestionIdsWithTypes(getDb())]);
  const slugsDe = new Map(corpus.map((q) => [q.id, q.types]));
  const lignes = new Map(matieres.map((m) => [m.slug, { slug: m.slug, nom: m.name, corpus: m.count, tirages: 0, n: 0, justes: 0 }]));
  const pour = (id: unknown, noter: (m: MatiereJouee) => void) => {
    for (const slug of slugsDe.get(String(id)) ?? []) {
      const m = lignes.get(slug);
      if (m) noter(m);
    }
  };
  for (const l of tirages) pour(l.q, (m) => void (m.tirages += nombre(l.n)));
  for (const l of reponses)
    pour(l.q, (m) => {
      m.n += nombre(l.n);
      m.justes += nombre(l.justes);
    });
  return [...lignes.values()].sort((x, y) => y.tirages - x.tirages || y.n - x.n || x.nom.localeCompare(y.nom, "fr"));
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
  // Les questions posées, et non celles prévues : une royale en tire d'avance, une partie quittée n'a pas tout montré.
  const poses = (table: string, ou: string) =>
    `select j.value q from ${table} t, json_each(t.question_ids) j where t.created_at >= ${a} and t.created_at < ${b} and j.key <= t.current_index and ${ou}`;
  const [toutes, tirages, parCertitude, signalees] = (await Promise.all([
    db.all(sql.raw(`with ${reponses} select q, count(*) n, sum(ok) justes from r group by q`)),
    db.all(sql.raw(`select q, count(*) n from (${poses("partie", "t.status <> 'waiting'")} union all ${poses("solo_session", "t.debug = 0")}) group by q`)),
    db.all(sql.raw(`with ${reponses} select c, count(*) n, sum(ok) justes from r group by c`)),
    db.all(
      sql.raw(
        `select question_id q, count(*) n, count(raison) raisons, max(created_at) t from question_signalement
          where created_at >= ${a} and created_at < ${b} group by 1 order by 2 desc, 4 desc limit ${LIGNES}`,
      ),
    ),
  ])) as Ligne[][];

  const parQuestion = toutes.filter((l) => nombre(l.n) >= MIN_REPONSES);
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
    matieres: await parMatiere(tirages, toutes),
    certitudes: parCertitude
      .filter((l) => l.c == null || CERTITUDES.includes(l.c as Certitude))
      .sort((x, y) => rang(x.c) - rang(y.c))
      .map((l) => ({ certitude: (l.c ?? null) as Certitude | null, n: nombre(l.n), justes: nombre(l.justes) })),
  };
}
