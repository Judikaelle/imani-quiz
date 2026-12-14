import { sql } from "drizzle-orm";
import { demoDisplayName, isDemoUsername } from "@/lib/auth/demo";
import { getDuelDb } from "@/lib/duel/db";

/**
 * Debug › Joueurs : les dernières parties, les salons ouverts, et les pseudos
 * des invités — pour qu'on repère un pseudo injurieux sans attendre qu'un
 * joueur le signale.
 *
 * Lecture seule, et bornée : chaque requête a sa limite, et ne part que
 * quand l'onglet est ouvert.
 */

const LIMITE = 50;
/** Un salon plus vieux n'est plus proposé par « Rejoindre » (AGE_MAX_D_UN_SALON_MS, lib/multi/salle.ts). */
const AGE_MAX_D_UN_SALON_S = 3600;
/** La fenêtre où l'on cherche les pseudos : une identité d'invité naît à la connexion. */
const FENETRE_DES_PSEUDOS_S = 30 * 86_400;

export type ModeAffiche = "Multijoueur" | "Battle Royale" | "Entraînement";

export interface PartieRecente {
  id: string;
  mode: ModeAffiche;
  /** playing, finished, abandoned — ou « en cours » / « finie » pour une séance. */
  statut: string;
  creeLe: Date;
  joueurs: string[];
  abandons: number;
}

export interface SalonOuvert {
  code: string;
  mode: ModeAffiche | "Playoffs";
  creeLe: Date;
  joueurs: string[];
}

export interface PseudoDInvite {
  pseudo: string;
  /** La première apparition de ce pseudo dans la fenêtre lue. */
  premiereFois: Date;
  /** Combien d'identités (de connexions) l'ont porté. */
  identites: number;
}

type Ligne = Record<string, unknown>;
const date = (s: unknown) => new Date(Number(s) * 1000);
const liste = (s: unknown) => (typeof s === "string" && s ? s.split("\n") : []);
const mode = (m: unknown): ModeAffiche => (m === "royale" ? "Battle Royale" : "Multijoueur");

/**
 * Les pseudos d'invités, distincts, les plus récents d'abord.
 *
 * Une identité d'invité est « demo:Pseudo|suffixe » : le suffixe change à
 * chaque connexion, donc un même pseudo revient sous plusieurs identités. On
 * les regroupe sous le pseudo affiché — c'est lui qu'on relit.
 */
export function pseudosDInvites(lignes: readonly { username: string; vu: Date }[], limite = LIMITE): PseudoDInvite[] {
  const parPseudo = new Map<string, PseudoDInvite>();
  for (const { username, vu } of lignes) {
    if (!isDemoUsername(username)) continue;
    const pseudo = demoDisplayName(username) ?? "";
    const deja = parPseudo.get(pseudo);
    if (!deja) parPseudo.set(pseudo, { pseudo, premiereFois: vu, identites: 1 });
    else {
      deja.identites++;
      if (vu < deja.premiereFois) deja.premiereFois = vu;
    }
  }
  return [...parPseudo.values()].sort((a, b) => b.premiereFois.getTime() - a.premiereFois.getTime()).slice(0, limite);
}

export async function chargerLesJoueurs(maintenant = new Date()) {
  const db = getDuelDb();
  const s = Math.floor(maintenant.getTime() / 1000);
  const [parties, seances, salons, matchs, invites] = (await Promise.all([
    db.all(
      sql`select p.id, p.mode_de_jeu mode, p.status statut, p.created_at t,
                 (select group_concat(username, char(10)) from partie_joueur j where j.partie_id = p.id) joueurs,
                 (select count(*) from partie_joueur j where j.partie_id = p.id and j.abandonne = 1) abandons
            from partie p where p.status <> 'waiting' order by p.created_at desc limit ${LIMITE}`,
    ),
    db.all(sql`select id, username, created_at t, finished_at fin from solo_session where debug = 0 order by created_at desc limit ${LIMITE}`),
    db.all(
      sql`select p.code, p.mode_de_jeu mode, p.created_at t,
                 (select group_concat(username, char(10)) from partie_joueur j where j.partie_id = p.id) joueurs
            from partie p where p.status = 'waiting' and p.created_at > ${s - AGE_MAX_D_UN_SALON_S}
            order by p.created_at desc limit ${LIMITE}`,
    ),
    db.all(
      sql`select m.code, m.created_at t,
                 (select group_concat(username, char(10)) from partie_match_joueur j where j.match_id = m.id) joueurs
            from partie_match m where m.status = 'waiting' and m.created_at > ${s - AGE_MAX_D_UN_SALON_S}
            order by m.created_at desc limit ${LIMITE}`,
    ),
    db.all(
      sql`select username, min(t) vu from (
            select j.username, p.created_at t from partie p join partie_joueur j on j.partie_id = p.id
              where p.created_at >= ${s - FENETRE_DES_PSEUDOS_S} and j.username like 'demo:%'
            union all
            select username, created_at t from solo_session where created_at >= ${s - FENETRE_DES_PSEUDOS_S} and username like 'demo:%'
          ) group by username order by vu desc limit 500`,
    ),
  ])) as Ligne[][];

  const recentes: PartieRecente[] = [
    ...parties.map((p) => ({
      id: String(p.id),
      mode: mode(p.mode),
      statut: String(p.statut),
      creeLe: date(p.t),
      joueurs: liste(p.joueurs),
      abandons: Number(p.abandons ?? 0),
    })),
    ...seances.map((l) => ({
      id: String(l.id),
      mode: "Entraînement" as const,
      statut: l.fin ? "finished" : "playing",
      creeLe: date(l.t),
      joueurs: [String(l.username)],
      abandons: 0,
    })),
  ]
    .sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime())
    .slice(0, LIMITE);

  const ouverts: SalonOuvert[] = [
    ...salons.map((l) => ({ code: String(l.code), mode: mode(l.mode), creeLe: date(l.t), joueurs: liste(l.joueurs) })),
    ...matchs.map((l) => ({ code: String(l.code), mode: "Playoffs" as const, creeLe: date(l.t), joueurs: liste(l.joueurs) })),
  ].sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime());

  return {
    parties: recentes,
    salons: ouverts,
    pseudos: pseudosDInvites(invites.map((l) => ({ username: String(l.username), vu: date(l.vu) }))),
  };
}

export type Joueurs = Awaited<ReturnType<typeof chargerLesJoueurs>>;
