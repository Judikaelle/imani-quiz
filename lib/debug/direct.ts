import { sql } from "drizzle-orm";
import { getDuelDb } from "@/lib/duel/db";
import { playoffLabel } from "@/lib/duel/match-format";

/**
 * Debug › Tableau de bord : qui joue EN CE MOMENT.
 *
 * Aucune table ne dit qui est devant son écran — pas de battement de cœur,
 * et on n'en ajoute pas. On le déduit de ce qui laisse une trace datée : une
 * arrivée dans un salon, une emote, une question qui démarre, une réponse,
 * une séance d'Entraînement qui avance. Une personne qui a fait l'un de ces
 * gestes dans les cinq dernières minutes « joue en ce moment ». Les bots
 * n'en sont pas, ni les séances ouvertes depuis le debug.
 *
 * La même fenêtre, à la même heure, sur chacun des six jours d'avant : c'est
 * la petite courbe de la carte. Lecture seule ; chaque branche part d'une
 * partie ou d'une séance née depuis une semaine, par l'index de sa date.
 */

/** Ce qui compte comme « en ce moment ». */
export const FENETRE_DU_DIRECT_S = 5 * 60;

export interface SalonEnDirect {
  id: string;
  /** « Partie rapide », « Battle Royale », « Playoffs BO5 ». */
  mode: string;
  statut: "waiting" | "playing" | "finished" | "abandoned";
  creeLe: Date;
  /** Bots compris : ils sont à la table. */
  joueurs: string[];
}

export interface Direct {
  /** Personnes distinctes, bots exclus. */
  joueurs: number;
  /** Salons (parties, ou salon de Playoffs qui attend) où l'une d'elles a joué. */
  salons: number;
  /** Personnes en Entraînement. */
  seances: number;
  /** Le nombre de joueurs dans la même fenêtre, il y a 6 jours, 5 jours… et maintenant. */
  semaine: number[];
  enCours: SalonEnDirect[];
}

type Ligne = Record<string, unknown>;

export async function chargerLeDirect(maintenant = new Date()): Promise<Direct> {
  const db = getDuelDb();
  const s = Math.floor(maintenant.getTime() / 1000);
  // Une partie dure moins d'une heure, un salon n'attend pas plus d'une heure : deux heures avant la plus vieille fenêtre suffisent.
  const debut = s - 6 * 86_400 - FENETRE_DU_DIRECT_S - 7_200;
  // Que des entiers calculés ici : rien d'extérieur n'entre dans ce texte. Une question démarre
  // après son temps de lecture, donc parfois dans le futur : on la ramène à maintenant.
  const traces = `ev(u, t, salon) as (
      select j.username, j.joined_at_ms / 1000, p.id from partie p join partie_joueur j on j.partie_id = p.id
        where p.created_at >= ${debut} and j.abandonne = 0
      union all
      select j.username, j.emote_at_ms / 1000, p.id from partie p join partie_joueur j on j.partie_id = p.id
        where p.created_at >= ${debut} and j.emote_at_ms is not null
      union all
      select j.username, min(max(coalesce(p.question_started_at, 0), coalesce(p.reveal_started_at, 0)), ${s}), p.id
        from partie p join partie_joueur j on j.partie_id = p.id
        where p.created_at >= ${debut} and p.status = 'playing' and j.abandonne = 0
      union all
      select r.username, r.created_at, p.id from partie p join partie_reponse r on r.partie_id = p.id
        where p.created_at >= ${debut}
      union all
      select j.username, j.joined_at_ms / 1000, m.id from partie_match m join partie_match_joueur j on j.match_id = m.id
        where m.created_at >= ${debut} and j.abandonne = 0
      union all
      select username, created_at, null from solo_session where created_at >= ${debut} and debug = 0
      union all
      select username, min(question_started_at, ${s}), null from solo_session
        where created_at >= ${debut} and debug = 0 and finished_at is null and question_started_at is not null
      union all
      select so.username, a.created_at, null from solo_session so join solo_answer a on a.solo_session_id = so.id
        where so.created_at >= ${debut} and so.debug = 0
    )`;
  const fenetres = Array.from({ length: 7 }, (_, k) => `(${k}, ${s - k * 86_400})`).join(", ");
  const humain = `u not like 'bot:%'`;

  const [parJour, salons] = (await Promise.all([
    db.all(
      sql.raw(
        `with ${traces}, fen(k, fin) as (values ${fenetres})
         select f.k k, count(distinct e.u) joueurs, count(distinct e.salon) salons,
                count(distinct case when e.salon is null then e.u end) seances
           from fen f join ev e on e.t > f.fin - ${FENETRE_DU_DIRECT_S} and e.t <= f.fin
          where ${humain} group by f.k`,
      ),
    ),
    db.all(
      sql.raw(
        `with ${traces}, actifs as (
           select distinct salon from ev where salon is not null and t > ${s - FENETRE_DU_DIRECT_S} and t <= ${s} and ${humain}
         )
         select p.id, p.mode_de_jeu mode, p.status statut, p.created_at t, m.max_rounds manches,
                (select group_concat(username, char(10)) from partie_joueur j where j.partie_id = p.id and j.abandonne = 0) joueurs
           from partie p left join partie_match m on m.id = p.match_id where p.id in actifs
         union all
         select m.id, 'match', m.status, m.created_at, m.max_rounds,
                (select group_concat(username, char(10)) from partie_match_joueur j where j.match_id = m.id and j.abandonne = 0)
           from partie_match m where m.id in actifs and m.status = 'waiting'
         order by 4 desc limit 20`,
      ),
    ),
  ])) as Ligne[][];

  const du = (k: number) => parJour.find((l) => Number(l.k) === k);
  const maintenantL = du(0);
  return {
    joueurs: Number(maintenantL?.joueurs ?? 0),
    salons: Number(maintenantL?.salons ?? 0),
    seances: Number(maintenantL?.seances ?? 0),
    semaine: Array.from({ length: 7 }, (_, i) => Number(du(6 - i)?.joueurs ?? 0)),
    enCours: salons.map((l) => ({
      id: String(l.id),
      mode: l.manches != null ? playoffLabel(Number(l.manches)) : l.mode === "royale" ? "Battle Royale" : "Partie rapide",
      statut: String(l.statut) as SalonEnDirect["statut"],
      creeLe: new Date(Number(l.t) * 1000),
      joueurs: typeof l.joueurs === "string" && l.joueurs ? l.joueurs.split("\n") : [],
    })),
  };
}
