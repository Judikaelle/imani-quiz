/**
 * Efface les parties qui n'ont jamais été jouées.
 *
 * Deux sortes de déchets s'accumulent : les salons ouverts que personne n'a
 * rejoints (`waiting`), et les parties quittées en cours (`abandoned`). Ni
 * l'une ni l'autre n'a d'histoire à raconter — elles n'apparaissent dans
 * aucune statistique — mais elles comptent dans la fenêtre de non-répétition
 * des questions, qui regarde les derniers duels créés : quelques salons
 * abandonnés suffisent à faire croire au tirage que des questions viennent
 * d'être posées.
 *
 * Les parties `finished` ne sont jamais touchées. C'est l'histoire du jeu,
 * les statistiques en dépendent, et le volume est dérisoire à deux joueurs.
 *
 * Usage :
 *   set -a; . ./.env.secrets.local; set +a
 *   npm run purger              # annonce ce qu'il ferait
 *   npm run purger -- --vraiment
 */
import { createClient } from "@libsql/client";

/** Assez pour qu'un salon oublié un soir soit encore là le lendemain. */
const JOURS = 30;

async function main() {
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  if (!url) throw new Error("TURSO_DUEL_DATABASE_URL manquante");
  const db = createClient({ url, authToken: process.env.TURSO_DUEL_AUTH_TOKEN });
  const vraiment = process.argv.includes("--vraiment");
  const seuil = Math.floor(Date.now() / 1000) - JOURS * 24 * 3600;

  const condition = "status in ('waiting', 'abandoned') and created_at < ?";
  const aEffacer = (
    await db.execute({ sql: `select status, count(*) as n from duel_session where ${condition} group by status`, args: [seuil] })
  ).rows;

  if (aEffacer.length === 0) {
    console.log(`Rien à effacer : aucun salon ni abandon de plus de ${JOURS} jours.`);
    return;
  }
  for (const l of aEffacer) console.log(`${l.status} : ${l.n} partie(s) de plus de ${JOURS} jours`);

  const gardees = (await db.execute("select count(*) as n from duel_session where status = 'finished'")).rows[0].n;
  console.log(`(${gardees} partie(s) terminée(s) conservées — elles ne sont jamais touchées.)`);

  if (!vraiment) {
    console.log("\nRien n'a été effacé. Relancer avec --vraiment.");
    return;
  }

  // Les réponses partent avec, par la clé étrangère en cascade — sauf si le
  // moteur ne l'applique pas, d'où le nettoyage explicite d'abord.
  await db.execute({
    sql: `delete from duel_answer where duel_session_id in (select id from duel_session where ${condition})`,
    args: [seuil],
  });
  const efface = await db.execute({ sql: `delete from duel_session where ${condition}`, args: [seuil] });
  console.log(`\n${efface.rowsAffected} partie(s) effacée(s).`);
}

main();
