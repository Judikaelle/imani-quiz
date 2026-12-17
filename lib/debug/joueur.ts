import { inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import type { Mode } from "./activite";

/**
 * Debug › Joueurs › une fiche : tout ce qu'un pseudo a laissé — ses
 * identités, ses parties, ses signalements et ses retours.
 *
 * Un pseudo d'invité recouvre toutes les identités « demo:Pseudo|… » (une par
 * connexion) ; un compte nommé, son nom en minuscules (« Pierre » → pierre).
 * Le pseudo vient de l'adresse : il n'entre dans les requêtes que lié, jamais
 * collé au texte. Lecture seule, et bornée.
 */

const LIMITE = 100;

export interface PartieDuJoueur {
  id: string;
  t: Date;
  mode: Mode | "Playoffs";
  etat: "finie" | "non finie" | "en cours";
  identite: string;
  questions: number;
  reponses: number;
  justes: number;
  /** Partie en route, ou séance laissée en plan. */
  parti: boolean;
  /** Battle Royale : la question où ses vies sont tombées à zéro, comptée de 1. */
  elimineeA: number | null;
  humains: number;
  bots: number;
}

export interface FicheDuJoueur {
  pseudo: string;
  /** Porté par au moins une identité d'invité : c'est ce que « Effacer » anonymise. */
  invite: boolean;
  /** Chaque identité, avec sa première et sa dernière partie, et combien. */
  identites: { username: string; premiere: Date; derniere: Date; parties: number }[];
  parties: PartieDuJoueur[];
  signalements: { id: number; questionId: string; enonce: string | null; raison: string | null; mode: string; t: Date; traite: boolean }[];
  retours: { id: number; message: string; page: string | null; t: Date; traite: boolean }[];
}

/** Un pseudo qu'on peut chercher : pas vide, pas plus long qu'une identité, sans le « | » qui sépare l'identité. */
export function pseudoDemande(p: unknown): string | null {
  if (typeof p !== "string") return null;
  const s = p.trim();
  return s && s.length <= 80 && !s.includes("|") ? s : null;
}

type Ligne = Record<string, unknown>;
const nombre = (v: unknown) => Number(v ?? 0);
const date = (s: unknown) => new Date(nombre(s) * 1000);

export async function chargerLeJoueur(pseudo: string, maintenant = new Date()): Promise<FicheDuJoueur> {
  const db = getDuelDb();
  // « demo:Léa| » ≤ identité < « demo:Léa} » : toutes celles du pseudo, par l'index, sans joker de LIKE.
  const de = `demo:${pseudo}|`;
  const a = `demo:${pseudo}}`;
  const compte = pseudo.toLowerCase().includes(":") ? "" : pseudo.toLowerCase();
  const sien = (col: string) => sql`(${sql.raw(col)} = ${compte} or (${sql.raw(col)} >= ${de} and ${sql.raw(col)} < ${a}))`;
  const recent = Math.floor(maintenant.getTime() / 1000) - 2 * 3600;

  const [identites, sieges, seances, signalements, retours] = (await Promise.all([
    db.all(sql`select u, min(t) premiere, max(t) derniere, count(*) n from (
        select j.username u, p.created_at t from partie_joueur j join partie p on p.id = j.partie_id
          where ${sien("j.username")} and p.status <> 'waiting'
        union all
        select username, created_at from solo_session where ${sien("username")} and debug = 0
      ) group by u order by derniere desc limit ${LIMITE}`),
    db.all(sql`select p.id, p.created_at t, p.mode_de_jeu mode, p.status statut, p.match_id, json_array_length(p.question_ids) nq,
              j.username u, j.abandonne, j.elimine_au_tour,
              (select count(*) from partie_reponse r where r.partie_id = p.id and r.username = j.username) n,
              (select coalesce(sum(r.correct), 0) from partie_reponse r where r.partie_id = p.id and r.username = j.username) justes,
              (select count(*) from partie_joueur k where k.partie_id = p.id and k.username not like 'bot:%') humains,
              (select count(*) from partie_joueur k where k.partie_id = p.id and k.username like 'bot:%') bots
         from partie_joueur j join partie p on p.id = j.partie_id
        where ${sien("j.username")} and p.status <> 'waiting' order by p.created_at desc limit ${LIMITE}`),
    db.all(sql`select s.id, s.created_at t, s.finished_at fin, s.username u, json_array_length(s.question_ids) nq,
              (select count(*) from solo_answer x where x.solo_session_id = s.id) n,
              (select coalesce(sum(x.correct), 0) from solo_answer x where x.solo_session_id = s.id) justes
         from solo_session s where ${sien("s.username")} and s.debug = 0 order by s.created_at desc limit ${LIMITE}`),
    db.all(sql`select id, question_id q, raison, mode, created_at t, traite_le from question_signalement
        where ${sien("username")} order by created_at desc limit ${LIMITE}`),
    db.all(sql`select id, message, page, created_at t, traite_le from retour_joueur
        where pseudo = ${pseudo} or ${sien("username")} order by created_at desc limit ${LIMITE}`),
  ])) as Ligne[][];

  const ids = [...new Set(signalements.map((s) => String(s.q)))];
  const enonces = new Map(
    ids.length ? (await getDb().select({ id: quizQuestion.id, q: quizQuestion.question }).from(quizQuestion).where(inArray(quizQuestion.id, ids)).all()).map((x) => [x.id, x.q]) : [],
  );

  const parties: PartieDuJoueur[] = [
    ...sieges.map((l) => ({
      id: String(l.id),
      t: date(l.t),
      mode: (l.match_id ? "Playoffs" : l.mode === "royale" ? "Battle Royale" : "Multijoueur") as PartieDuJoueur["mode"],
      etat: (l.statut === "finished" ? "finie" : l.statut === "playing" && nombre(l.t) > recent ? "en cours" : "non finie") as PartieDuJoueur["etat"],
      identite: String(l.u),
      questions: nombre(l.nq),
      reponses: nombre(l.n),
      justes: nombre(l.justes),
      parti: nombre(l.abandonne) === 1,
      elimineeA: l.elimine_au_tour == null ? null : nombre(l.elimine_au_tour) + 1,
      humains: nombre(l.humains),
      bots: nombre(l.bots),
    })),
    ...seances.map((l) => {
      const etat: PartieDuJoueur["etat"] = l.fin != null ? "finie" : nombre(l.t) > recent ? "en cours" : "non finie";
      return {
        id: String(l.id),
        t: date(l.t),
        mode: "Entraînement" as const,
        etat,
        identite: String(l.u),
        questions: nombre(l.nq),
        reponses: nombre(l.n),
        justes: nombre(l.justes),
        parti: etat === "non finie",
        elimineeA: null,
        humains: 1,
        bots: 0,
      };
    }),
  ]
    .sort((x, y) => y.t.getTime() - x.t.getTime())
    .slice(0, LIMITE);

  return {
    pseudo,
    invite: identites.some((l) => String(l.u).startsWith("demo:")),
    identites: identites.map((l) => ({ username: String(l.u), premiere: date(l.premiere), derniere: date(l.derniere), parties: nombre(l.n) })),
    parties,
    signalements: signalements.map((l) => ({
      id: nombre(l.id),
      questionId: String(l.q),
      enonce: enonces.get(String(l.q)) ?? null,
      raison: l.raison == null ? null : String(l.raison),
      mode: String(l.mode),
      t: date(l.t),
      traite: l.traite_le != null,
    })),
    retours: retours.map((l) => ({ id: nombre(l.id), message: String(l.message), page: l.page == null ? null : String(l.page), t: date(l.t), traite: l.traite_le != null })),
  };
}
