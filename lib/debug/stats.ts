import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { CULTURE_GENERALE } from "./questions";
import { duelAnswer, duelMatch, duelSession, partie, partieReponse } from "@/lib/db/schema";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { PREFIXE_BOT } from "@/lib/multi/bots";

/**
 * L'état du corpus et du jeu, en chiffres.
 *
 * Ce sont les nombres qu'on redemande à chaque fois qu'une question se pose :
 * combien de questions, combien de vérifiées, combien portent leur astuce.
 * Les avoir sous les yeux évite d'ouvrir une console pour les recompter.
 */
export interface CorpusStats {
  /** La culture générale seulement : le seul corpus que le jeu tire. */
  questions: number;
  verifiees: number;
  /** Celles qui ont reçu un niveau — ce dont la Royale aura besoin. */
  avecNiveau: number;
  avecAstuce: number;
  avecExplication: number;
  /** Questions vérifiées auxquelles il manque encore une astuce — le travail restant. */
  verifieesSansAstuce: number;
}

export interface JeuStats {
  /** Duels seuls, joués par de vrais comptes — ni manches de Playoffs, ni démonstration, ni debug. */
  duels: number;
  duelsTermines: number;
  /** Playoffs du duel, comptés par match et non par manche. */
  playoffs: number;
  /** Parties à plusieurs (hors manches de Playoffs), de vrais comptes. */
  multi: number;
  /** Réponses des joueurs humains seulement — celles des bots ne disent rien du jeu. */
  reponses: number;
  bonnesReponses: number;
}

const compte = (condition?: ReturnType<typeof sql>) =>
  condition
    ? sql<number>`sum(case when ${condition} then 1 else 0 end)`
    : sql<number>`count(*)`;

export async function getCorpusStats(): Promise<CorpusStats> {
  const db = getDb();
  const [row] = await db
    .select({
      questions: compte(),
      verifiees: compte(sql`${quizQuestion.factCheck} = 'verified'`),
      avecNiveau: compte(sql`${quizQuestion.difficulty} is not null`),
      avecAstuce: compte(sql`${quizQuestion.mnemonic} is not null and trim(${quizQuestion.mnemonic}) <> ''`),
      avecExplication: compte(sql`${quizQuestion.explanation} is not null and trim(${quizQuestion.explanation}) <> ''`),
      verifieesSansAstuce: compte(
        sql`${quizQuestion.factCheck} = 'verified' and (${quizQuestion.mnemonic} is null or trim(${quizQuestion.mnemonic}) = '')`,
      ),
    })
    .from(quizQuestion)
    .where(CULTURE_GENERALE)
    .all();
  return row ?? { questions: 0, verifiees: 0, avecNiveau: 0, avecAstuce: 0, avecExplication: 0, verifieesSansAstuce: 0 };
}

/**
 * Les questions de culture générale que Hyphe a signalées « à relire ».
 *
 * Ce ne sont pas des signalements de joueurs : la relecture automatique de
 * Hyphe marque ainsi une question dont la réponse ne se retrouve pas dans
 * l'article cité — un synonyme, un tableau, ou une vraie erreur. Elles se
 * relisent dans l'onglet Signalements, à côté de celles des joueurs.
 */
export async function compterARelire(): Promise<number> {
  const [row] = await getDb()
    .select({ n: compte(sql`${quizQuestion.factCheck} = 'flagged'`) })
    .from(quizQuestion)
    .where(CULTURE_GENERALE)
    .all();
  return row?.n ?? 0;
}

/**
 * Les chiffres du jeu, tels que l'onglet Corpus les annonce.
 *
 * Ils comptaient toutes les lignes de duel_session et de duel_answer : chaque
 * manche de Playoffs passait pour un duel, les comptes de démonstration et
 * les parties fabriquées par le debug gonflaient le total, et « de réussite »
 * mêlait les réponses du bot à celles des joueurs. Le multijoueur, lui, n'y
 * était pas du tout.
 */
export async function getJeuStats(): Promise<JeuStats> {
  const db = getDuelDb();
  const demo = (col: unknown) => sql`${col} like 'demo:%'`;
  const [duels] = await db
    .select({
      duels: compte(sql`${duelSession.matchId} is null`),
      duelsTermines: compte(sql`${duelSession.matchId} is null and ${duelSession.status} = 'finished'`),
    })
    .from(duelSession)
    .where(sql`not ${demo(duelSession.hostUsername)} and ${duelSession.debug} = 0`)
    .all();
  const [playoffs] = await db
    .select({ playoffs: compte() })
    .from(duelMatch)
    .where(sql`not ${demo(duelMatch.hostUsername)}`)
    .all();
  const [multi] = await db
    .select({ multi: compte() })
    .from(partie)
    .where(sql`${partie.matchId} is null and not ${demo(partie.hostUsername)}`)
    .all();
  const humain = (col: unknown) => sql`${col} <> ${DUEL_BOT_USERNAME} and ${col} not like ${`${PREFIXE_BOT}%`} and not ${demo(col)}`;
  const [enDuel] = await db
    .select({ reponses: compte(), bonnesReponses: compte(sql`${duelAnswer.correct} = 1`) })
    .from(duelAnswer)
    .innerJoin(duelSession, eq(duelSession.id, duelAnswer.duelSessionId))
    .where(sql`${humain(duelAnswer.username)} and ${duelSession.debug} = 0`)
    .all();
  const [aPlusieurs] = await db
    .select({ reponses: compte(), bonnesReponses: compte(sql`${partieReponse.correct} = 1`) })
    .from(partieReponse)
    .where(humain(partieReponse.username))
    .all();
  // `sum` rend null sur une table vide.
  const n = (v: number | null | undefined) => Number(v ?? 0);
  return {
    duels: n(duels?.duels),
    duelsTermines: n(duels?.duelsTermines),
    playoffs: n(playoffs?.playoffs),
    multi: n(multi?.multi),
    reponses: n(enDuel?.reponses) + n(aPlusieurs?.reponses),
    bonnesReponses: n(enDuel?.bonnesReponses) + n(aPlusieurs?.bonnesReponses),
  };
}
