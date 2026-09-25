import { sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";

/**
 * Asseoir quelqu'un à une table, en une seule écriture.
 *
 * Le salon lisait d'abord qui était assis, puis insérait s'il restait une
 * place. Entre les deux, une autre arrivée — ou un bot ajouté par l'hôte —
 * pouvait lire la même place libre : trois personnes qui rejoignaient une
 * table à sept en même temps s'y retrouvaient à dix.
 *
 * Ici le compte et l'insertion ne font qu'une instruction, que SQLite exécute
 * d'un bloc : il n'y a plus d'intervalle où se glisser. `or ignore` garde ce
 * que faisait déjà l'index unique (salle, joueur) — un double clic n'assoit
 * personne deux fois.
 *
 * Le plafond est passé plutôt que lu ici : cette fonction sert aussi bien le
 * Multijoueur, les Playoffs et le Battle Royale, qui n'ont pas la même table.
 * Une constante en dur y enfermait la royale à huit places.
 *
 * @param plafond Le nombre de places de CETTE salle — voir plafondDe.
 * @param vies Les vies à distribuer, ou nul pour les tables qui n'en ont pas
 *   (partie_match_joueur n'a pas la colonne).
 * @returns vrai si une place a été prise par cet appel.
 */
export async function prendreUnePlace(
  db: DrizzleDb,
  salle: { table: "partie_joueur"; cle: "partie_id" } | { table: "partie_match_joueur"; cle: "match_id" },
  salleId: string,
  username: string,
  avatar: string | null,
  joinedAtMs: number,
  plafond: number,
  vies: number | null = null,
): Promise<boolean> {
  const table = sql.identifier(salle.table);
  const cle = sql.identifier(salle.cle);
  const colonneVies = vies === null ? sql`` : sql`, vies`;
  const valeurVies = vies === null ? sql`` : sql`, ${vies}`;
  const resultat = await db.run(sql`
    insert or ignore into ${table} (${cle}, username, avatar, joined_at_ms${colonneVies})
    select ${salleId}, ${username}, ${avatar}, ${joinedAtMs}${valeurVies}
    where (select count(*) from ${table} where ${cle} = ${salleId}) < ${plafond}
  `);
  return resultat.rowsAffected > 0;
}
