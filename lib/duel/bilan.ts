import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds, scoreDuel } from "@/lib/duel/scoring";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { slugsDeMatieres } from "@/lib/quiz/matieres";
import { lirePartiesJouees } from "@/lib/stats/parties-jouees";

/**
 * Le bilan d'un joueur, celui que la page de statistiques ne montrait pas.
 *
 * Elle comptait des victoires, des défaites et des nuls. Or le barème mesure
 * six choses par question — la base, la bonne réponse, ce que l'annonce ajoute
 * ou retire, la vitesse, la série, le temps perdu — et aucune n'apparaissait.
 * On avait un moteur qui pèse et un écran qui compte les parties.
 *
 * Trois croisements, ici, qu'aucun chiffre isolé ne donne :
 *
 * - **d'où viennent les points**, terme à terme, sur toutes les parties ;
 * - **la calibration par matière**, qui dit où l'on s'avance trop et où l'on
 *   se sous-estime — la calibration globale, elle, mélange tout ;
 * - **ce que chaque matière rapporte par question**, qui n'est pas la même
 *   chose que d'y gagner ses duels.
 *
 * Tout est calculé à partir des parties terminées, en une seule traversée :
 * la page en faisait déjà deux (l'historique et la calibration), celle-ci les
 * remplace toutes les deux.
 */

export interface VentilationPoints {
  base: number;
  bonneReponse: number;
  annonce: number;
  vitesse: number;
  serie: number;
  /** Compté positivement, affiché en retrait : c'est ce que le temps a repris. */
  saignee: number;
  total: number;
}

export interface BilanMatiere {
  theme: string;
  questions: number;
  justes: number;
  points: number;
  /** Points par question — la seule façon de comparer une matière jouée deux fois à une jouée trente fois. */
  parQuestion: number;
  /** Ce que les annonces y ont coûté ou rapporté : négatif, on s'y avance trop. */
  annonce: number;
}

export interface CalibrationMatiere {
  theme: string;
  /** Par niveau de certitude : ce qu'on a annoncé, et ce qu'on a fait. */
  niveaux: { confidence: Confidence; total: number; justes: number }[];
}

export interface Bilan {
  questions: number;
  /** Points par question, toutes parties confondues. */
  parQuestion: number;
  /** Les dix dernières parties contre les dix précédentes — null s'il n'y a pas de quoi comparer. */
  tendance: { recentes: number; avant: number } | null;
  ventilation: VentilationPoints;
  matieres: BilanMatiere[];
  calibration: CalibrationMatiere[];
}

/** Assez pour lisser une soirée, assez court pour que la tendance bouge. */
const FENETRE = 10;

function ventilationVide(): VentilationPoints {
  return { base: 0, bonneReponse: 0, annonce: 0, vitesse: 0, serie: 0, saignee: 0, total: 0 };
}

/**
 * La matière d'une partie, ramenée à une seule étiquette.
 *
 * Une partie peut porter plusieurs matières depuis qu'on les coche ; celles-là
 * comptent pour « plusieurs matières » plutôt que d'être réparties au hasard
 * entre elles — on ne sait pas de quelle matière venait chaque question.
 */
export function matiereDe(theme: string | null): string {
  const slugs = slugsDeMatieres(theme);
  if (slugs.length === 0) return "culture-generale";
  return slugs.length === 1 ? slugs[0] : "plusieurs";
}

export async function getDuelBilan(username: string): Promise<Bilan> {
  const db = getDuelDb();
  const sessions = await db
    .select()
    .from(duelSession)
    .where(
      and(
        eq(duelSession.status, "finished"),
        isNull(duelSession.matchId),
        // Les parties fabriquées par le mode debug ne sont pas jouées.
        eq(duelSession.debug, false),
        or(eq(duelSession.hostUsername, username), eq(duelSession.guestUsername, username)),
      ),
    )
    .orderBy(desc(duelSession.createdAt))
    .all();

  const vide: Bilan = {
    questions: 0,
    parQuestion: 0,
    tendance: null,
    ventilation: ventilationVide(),
    matieres: [],
    calibration: [],
  };
  // Les parties classiques à plusieurs comptent aussi : leur barème est celui
  // du duel, et le duel est sorti du menu — sans elles, le rendement par
  // question ne disait rien des parties qu'on joue. Les manches de Playoffs
  // aussi, au même barème. Pas la royale, qui ne se joue pas aux points.
  const aPlusieurs = (await lirePartiesJouees(username)).filter((p) => p.genre === "partie");
  if (sessions.length === 0 && aPlusieurs.length === 0) return vide;

  const answers = sessions.length
    ? await db
        .select()
        .from(duelAnswer)
        .where(
          inArray(
            duelAnswer.duelSessionId,
            sessions.map((s) => s.id),
          ),
        )
        .all()
    : [];
  const byId = await getQuestionsByIds([...new Set(sessions.flatMap((s) => s.questionIds))]);

  /** Chaque partie, ce qu'elle a donné à cette personne — la plus récente en tête. */
  const jouees = [
    ...sessions.map((s) => {
      const scored = scoreDuel(
        s.questionIds,
        s.hostUsername,
        s.guestUsername,
        answers.filter((a) => a.duelSessionId === s.id),
        (qid) => questionTimerSeconds(byId.get(qid) ?? null, s) * 1000,
      );
      return {
        quand: s.createdAt,
        theme: s.theme,
        questionIds: s.questionIds,
        mien: s.hostUsername === username ? scored.host : scored.guest,
      };
    }),
    ...aPlusieurs.map((p) => ({ quand: p.quand, theme: p.theme, questionIds: p.questionIds, mien: p.mien })),
  ].sort((a, b) => b.quand.getTime() - a.quand.getTime());

  const ventilation = ventilationVide();
  const parMatiere = new Map<string, BilanMatiere>();
  const parCalibration = new Map<string, Map<Confidence, { total: number; justes: number }>>();
  /** Points marqués par partie, dans l'ordre où elles ont été jouées (la plus récente d'abord). */
  const pointsParPartie: { points: number; questions: number }[] = [];
  let questions = 0;

  for (const s of jouees) {
    const { mien } = s;
    const matiere = matiereDe(s.theme);
    const stat = parMatiere.get(matiere) ?? {
      theme: matiere,
      questions: 0,
      justes: 0,
      points: 0,
      parQuestion: 0,
      annonce: 0,
    };
    const niveaux = parCalibration.get(matiere) ?? new Map<Confidence, { total: number; justes: number }>();

    for (const qid of s.questionIds) {
      const detail = mien.perQuestion.get(qid);
      if (!detail) continue;
      questions++;
      ventilation.base += detail.base;
      ventilation.bonneReponse += detail.correctBonus;
      ventilation.annonce += detail.confidenceBonus;
      ventilation.vitesse += detail.speedBonus;
      ventilation.serie += detail.comboBonus;
      ventilation.saignee += detail.saignee;

      stat.questions++;
      if (detail.correct) stat.justes++;
      stat.points += detail.points - detail.saignee;
      stat.annonce += detail.confidenceBonus;

      if (detail.confidence) {
        const niveau = niveaux.get(detail.confidence) ?? { total: 0, justes: 0 };
        niveau.total++;
        if (detail.correct) niveau.justes++;
        niveaux.set(detail.confidence, niveau);
      }
    }

    parMatiere.set(matiere, stat);
    parCalibration.set(matiere, niveaux);
    pointsParPartie.push({ points: mien.points, questions: s.questionIds.length });
  }

  ventilation.total =
    ventilation.base +
    ventilation.bonneReponse +
    ventilation.annonce +
    ventilation.vitesse +
    ventilation.serie -
    ventilation.saignee;

  const moyenne = (parties: { points: number; questions: number }[]) => {
    const q = parties.reduce((n, p) => n + p.questions, 0);
    return q === 0 ? 0 : parties.reduce((n, p) => n + p.points, 0) / q;
  };
  const recentes = pointsParPartie.slice(0, FENETRE);
  const avant = pointsParPartie.slice(FENETRE, FENETRE * 2);

  return {
    questions,
    parQuestion: questions === 0 ? 0 : ventilation.total / questions,
    // Sans une fenêtre pleine de chaque côté, la comparaison dirait n'importe
    // quoi : deux parties contre vingt ne se comparent pas.
    tendance:
      recentes.length === FENETRE && avant.length === FENETRE
        ? { recentes: moyenne(recentes), avant: moyenne(avant) }
        : null,
    ventilation,
    matieres: [...parMatiere.values()]
      .map((m) => ({ ...m, parQuestion: m.questions === 0 ? 0 : m.points / m.questions }))
      .sort((a, b) => b.questions - a.questions),
    calibration: [...parCalibration.entries()]
      .map(([theme, niveaux]) => ({
        theme,
        niveaux: CONFIDENCE_OPTIONS.map(({ value }) => ({
          confidence: value,
          ...(niveaux.get(value) ?? { total: 0, justes: 0 }),
        })).filter((n) => n.total > 0),
      }))
      .filter((c) => c.niveaux.length > 0)
      .sort((a, b) => b.niveaux.reduce((n, x) => n + x.total, 0) - a.niveaux.reduce((n, x) => n + x.total, 0)),
  };
}
