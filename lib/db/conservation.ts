import type { Client } from "@libsql/client";
import { TREIZE_MOIS_S } from "@/lib/arrivee/arrivee";

/**
 * Les durées de conservation promises par la page Confidentialité
 * (décision de Pierre, 11 décembre 2026), tenues chaque nuit par
 * app/api/conservation/route.ts :
 *
 * - les adresses IP des limites d'envoi : 24 heures (la plus longue fenêtre
 *   de lib/securite/limites.ts) ;
 * - les retours et les signalements traités : un an après leur traitement ;
 * - un invité sans activité depuis un an : anonymisé, pas effacé ;
 * - le tunnel d'arrivée, mesure d'audience anonyme : 13 mois (lib/arrivee/).
 *
 * ANONYMISER, PAS EFFACER. Une partie terminée n'est jamais touchée (voir
 * lib/db/purge.ts) : effacer un invité retirerait ses scores des parties des
 * autres. Son identité « demo:Pseudo|a1b2c3 » devient « demo:Anonyme|a1b2c3 »
 * partout — le suffixe, tiré au hasard, garde distincts deux anonymes d'une
 * même partie, et ne mène à personne : le cookie a expiré depuis onze mois,
 * et aucune adresse n'est gardée.
 */
export const UN_AN_S = 365 * 24 * 3600;
export const UN_JOUR_MS = 24 * 3600_000;
export const ANONYME = "demo:Anonyme|";

/** Chaque colonne qui porte l'identité d'un joueur, dans la base de jeu. */
export const COLONNES_D_IDENTITE: readonly (readonly [string, string])[] = [
  ["duel_session", "host_username"],
  ["duel_session", "guest_username"],
  ["duel_answer", "username"],
  ["duel_match", "host_username"],
  ["duel_match", "guest_username"],
  ["app_error", "username"],
  ["solo_session", "username"],
  ["partie", "host_username"],
  ["partie_joueur", "username"],
  ["partie_reponse", "username"],
  ["partie_match", "host_username"],
  ["partie_match_joueur", "username"],
  ["stats_envoyees", "username"],
  ["question_signalement", "username"],
  ["retour_joueur", "username"],
  ["question_retouche", "username"],
  ["figure_joueur", "username"],
  ["album_partie", "username"],
  ["autocollant_gagne", "username"],
  ["astuce_de_lot", "username"],
];

/** Ce qui dit qu'un joueur est encore là : une ligne datée de moins d'un an. */
const ACTIVITE: readonly (readonly [string, string, string])[] = [
  ["partie_reponse", "username", "created_at"],
  ["solo_session", "username", "created_at"],
  ["duel_answer", "username", "created_at"],
  ["album_partie", "username", "created_at"],
  ["stats_envoyees", "username", "created_at"],
  ["question_signalement", "username", "created_at"],
  ["retour_joueur", "username", "created_at"],
  ["figure_joueur", "username", "updated_at"],
  ["partie", "host_username", "created_at"],
];

const EST_INVITE = (col: string) => `${col} like 'demo:%' and ${col} not like '${ANONYME}%'`;
/** Chaque identité d'invité encore nommée, où qu'elle soit écrite. */
const TOUS_LES_INVITES = COLONNES_D_IDENTITE.map(([t, c]) => `select ${c} as u from ${t} where ${EST_INVITE(c)}`).join(" union ");

export interface Bilan {
  adresses: number;
  retours: number;
  signalements: number;
  invites: number;
  arrivees: number;
}

export async function appliquerLaConservation(db: Client, maintenantMs = Date.now()): Promise<Bilan> {
  const ilYAUnAn = Math.floor(maintenantMs / 1000) - UN_AN_S;

  const actifs = ACTIVITE.map(([t, c, quand]) => `select ${c} from ${t} where ${quand} >= ${ilYAUnAn}`).join(" union ");
  const invites = (await db.execute(`select u from (${TOUS_LES_INVITES}) where u not in (${actifs})`)).rows.map((r) => String(r.u));

  const [adresses, retours, signalements, arrivees] = await db.batch(
    [
      { sql: "delete from tentative where quand_ms < ?", args: [maintenantMs - UN_JOUR_MS] },
      { sql: "delete from retour_joueur where traite_le is not null and traite_le < ?", args: [ilYAUnAn] },
      { sql: "delete from question_signalement where traite_le is not null and traite_le < ?", args: [ilYAUnAn] },
      { sql: "delete from etape_d_arrivee where quand_ms < ?", args: [maintenantMs - TREIZE_MOIS_S * 1000] },
    ],
    "write",
  );

  await anonymiser(db, invites);

  return {
    adresses: adresses.rowsAffected,
    retours: retours.rowsAffected,
    signalements: signalements.rowsAffected,
    invites: invites.length,
    arrivees: arrivees.rowsAffected,
  };
}

/**
 * « demo:Pseudo|a1b2c3 » devient « demo:Anonyme|a1b2c3 » partout, et le
 * pseudo signé d'un retour devient « Anonyme ». Le geste de la purge d'un an,
 * et celui de Debug qui efface un pseudo — le même, pour que les deux ne
 * divergent pas.
 */
export async function anonymiser(db: Client, invites: readonly string[]): Promise<void> {
  if (invites.length === 0) return;
  const liste = JSON.stringify(invites);
  await db.batch(
    [
      { sql: "update retour_joueur set pseudo = 'Anonyme' where username in (select value from json_each(?))", args: [liste] },
      ...COLONNES_D_IDENTITE.map(([t, c]) => ({
        sql: `update ${t} set ${c} = '${ANONYME}' || substr(${c}, instr(${c}, '|') + 1) where ${c} in (select value from json_each(?))`,
        args: [liste],
      })),
    ],
    "write",
  );
}

/**
 * Efface un pseudo d'invité choisi dans Debug — injurieux, ou demandé par la
 * personne : chacune des identités qui l'ont porté (une par connexion) est
 * anonymisée comme le fait la purge d'un an. Rend combien il y en avait.
 *
 * Le cookie de qui joue encore sous ce pseudo, lui, reste valable : ses
 * prochaines parties le réécriront. Rien ne révoque une session d'invité.
 */
export async function effacerLePseudo(db: Client, pseudo: string): Promise<number> {
  const prefixe = `demo:${pseudo}|`;
  // substr plutôt que like : un « _ » ou un « % » du pseudo n'y est pas un joker.
  const rangees = await db.execute({ sql: `select u from (${TOUS_LES_INVITES}) where substr(u, 1, length(?)) = ?`, args: [prefixe, prefixe] });
  const invites = rangees.rows.map((r) => String(r.u));
  await anonymiser(db, invites);
  return invites.length;
}
