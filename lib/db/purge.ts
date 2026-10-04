import type { Client } from "@libsql/client";

/**
 * Efface les parties qui n'ont jamais été jouées — le cœur de `npm run purger`.
 *
 * Deux sortes de déchets s'accumulent : les salons ouverts que personne n'a
 * rejoints (`waiting`), et les parties quittées en cours (`abandoned`). Ni
 * l'une ni l'autre n'a d'histoire à raconter, mais elles comptent dans la
 * fenêtre de non-répétition des questions : quelques salons abandonnés
 * suffisent à faire croire au tirage que des questions viennent d'être posées.
 *
 * Le script ne regardait que les duels. Les parties à plusieurs, les salons de
 * Playoffs à plusieurs et les Playoffs du duel s'accumulaient sans fin — et la
 * fenêtre de non-répétition lit désormais aussi les parties à plusieurs.
 *
 * UNE PARTIE TERMINÉE N'EST JAMAIS TOUCHÉE. C'est l'histoire du jeu, les
 * statistiques en dépendent. Un match abandonné en cours de route peut avoir
 * des manches jouées : il est alors gardé entier.
 *
 * Les suppressions sont explicites, table par table : la cascade ne se présume
 * pas. Un client libsql neuf applique les clés étrangères, et `partie.match_id`
 * n'a pas celle que schema.ts lui prête — la base est en NO ACTION, si bien
 * qu'un match ne s'efface qu'après ses manches (voir purge.test.ts).
 */
export interface Categorie {
  quoi: string;
  n: number;
}

const ABANDONNEE = "status in ('waiting', 'abandoned') and created_at < ?";

/** Les parties seules — ni manche de Playoffs, rangée avec son match. */
const DUELS = `select id from duel_session where match_id is null and ${ABANDONNEE}`;
const PARTIES = `select id from partie where match_id is null and ${ABANDONNEE}`;
/** Les matchs sans aucune manche jouée jusqu'au bout. */
const MATCHS_DUEL = `select id from duel_match where ${ABANDONNEE}
  and not exists (select 1 from duel_session s where s.match_id = duel_match.id and s.status = 'finished')`;
const MATCHS_MULTI = `select id from partie_match where ${ABANDONNEE}
  and not exists (select 1 from partie p where p.match_id = partie_match.id and p.status = 'finished')`;

export async function purgerVieillesParties(
  db: Client,
  seuilSecondes: number,
  vraiment: boolean,
): Promise<{ categories: Categorie[]; effacees: number }> {
  const args = [seuilSecondes];
  const compter = async (quoi: string, requete: string) => ({
    quoi,
    n: Number((await db.execute({ sql: `select count(*) as n from (${requete})`, args })).rows[0].n),
  });
  const categories = (
    await Promise.all([
      compter("duels", DUELS),
      compter("Playoffs du duel", MATCHS_DUEL),
      compter("parties à plusieurs", PARTIES),
      compter("Playoffs à plusieurs", MATCHS_MULTI),
    ])
  ).filter((c) => c.n > 0);
  const effacees = categories.reduce((n, c) => n + c.n, 0);
  if (!vraiment || effacees === 0) return { categories, effacees: 0 };

  // Des feuilles vers la racine, chaque liste relue avant de disparaître : un
  // DELETE ne peut pas relire la table qu'il vient de vider.
  const manchesDuel = `select id from duel_session where match_id in (${MATCHS_DUEL})`;
  const manchesMulti = `select id from partie where match_id in (${MATCHS_MULTI})`;
  await db.batch(
    [
      { sql: `delete from duel_answer where duel_session_id in (${DUELS})`, args },
      { sql: `delete from duel_answer where duel_session_id in (${manchesDuel})`, args },
      { sql: `delete from duel_session where id in (${manchesDuel})`, args },
      { sql: `delete from duel_session where id in (${DUELS})`, args },
      { sql: `delete from duel_match where id in (${MATCHS_DUEL})`, args },

      { sql: `delete from partie_reponse where partie_id in (${PARTIES})`, args },
      { sql: `delete from partie_joueur where partie_id in (${PARTIES})`, args },
      { sql: `delete from partie_reponse where partie_id in (${manchesMulti})`, args },
      { sql: `delete from partie_joueur where partie_id in (${manchesMulti})`, args },
      { sql: `delete from partie where id in (${manchesMulti})`, args },
      { sql: `delete from partie where id in (${PARTIES})`, args },
      { sql: `delete from partie_match_joueur where match_id in (${MATCHS_MULTI})`, args },
      { sql: `delete from partie_match where id in (${MATCHS_MULTI})`, args },
    ],
    "write",
  );
  return { categories, effacees };
}
