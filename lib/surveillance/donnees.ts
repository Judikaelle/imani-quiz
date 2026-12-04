import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { getDuelDb } from "@/lib/duel/db";
import { PREFIXE_SERVEUR } from "@/lib/erreurs/journal";
import { appelsDUnePartie, appelsDUneSeance, projectionDuMois, QUOTA_GRATUIT } from "./estimation";

/**
 * Ce que montre Debug › Surveillance, et ce que répond /api/sante.
 *
 * Tout vient de nos propres tables : la fréquentation des parties et des
 * séances, le journal des erreurs, et un aller-retour vers chaque base. Rien
 * n'est envoyé à un service de mesure d'audience — donc aucun bandeau de
 * cookies à prévoir.
 */

export interface SanteDUneBase {
  ok: boolean;
  /** L'aller-retour, en millisecondes. */
  ms: number;
}

export interface Sante {
  ok: boolean;
  jeu: SanteDUneBase;
  questions: SanteDUneBase;
  /** La région où tourne la fonction (VERCEL_REGION), ou « locale ». */
  region: string;
}

async function sonder(requete: () => Promise<unknown>): Promise<SanteDUneBase> {
  const debut = performance.now();
  try {
    await Promise.race([
      requete(),
      new Promise((_, rejeter) => setTimeout(() => rejeter(new Error("délai dépassé")), 4_000)),
    ]);
    return { ok: true, ms: Math.round(performance.now() - debut) };
  } catch {
    return { ok: false, ms: Math.round(performance.now() - debut) };
  }
}

/** Un aller-retour vers chacune des deux bases, en même temps. */
export async function santeDesBases(): Promise<Sante> {
  const [jeu, questions] = await Promise.all([
    sonder(() => getDuelDb().run(sql`select 1`)),
    sonder(() => getDb().run(sql`select 1`)),
  ]);
  return { ok: jeu.ok && questions.ok, jeu, questions, region: process.env.VERCEL_REGION ?? "locale" };
}

export interface JourDeFrequentation {
  /** AAAA-MM-JJ, en temps universel. */
  jour: string;
  /** Les personnes distinctes qui ont joué ce jour-là, bots exclus. */
  humains: number;
  classique: number;
  royale: number;
  seances: number;
}

export interface JourDErreurs {
  jour: string;
  serveur: number;
  navigateur: number;
}

export interface Consommation {
  /** Appels estimés depuis le premier du mois. */
  duMois: number;
  /** Au rythme des jours écoulés. */
  projection: number;
  quota: number;
}

export interface Surveillance {
  sante: Sante;
  frequentation: JourDeFrequentation[];
  erreurs: JourDErreurs[];
  consommation: Consommation;
  /** Le webhook Discord est-il posé ? Jamais sa valeur. */
  alertesBranchees: boolean;
}

const JOURS = 14;

/** Les jours, du plus ancien à aujourd'hui, même vides — un trou se voit mieux qu'une barre absente. */
function joursRecents(n: number, maintenant: Date): string[] {
  return Array.from({ length: n }, (_, k) => new Date(maintenant.getTime() - (n - 1 - k) * 86_400_000).toISOString().slice(0, 10));
}

type Ligne = Record<string, unknown>;
const nombre = (v: unknown) => Number(v ?? 0);

export async function chargerLaSurveillance(maintenant = new Date()): Promise<Surveillance> {
  const db = getDuelDb();
  const depuis = Math.floor(maintenant.getTime() / 1000) - JOURS * 86_400;
  const debutDuMois = Math.floor(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), 1) / 1000);
  const humain = (col: string) => `${col} not like 'bot:%'`;

  const [sante, parties, seances, joueursParJour, erreurs, partiesDuMois, seancesDuMois] = await Promise.all([
    santeDesBases(),
    db.all(sql.raw(`select date(created_at,'unixepoch') jour, mode_de_jeu mode, count(*) n from partie where created_at >= ${depuis} and status in ('playing','finished','abandoned') group by 1,2`)) as Promise<Ligne[]>,
    db.all(sql.raw(`select date(created_at,'unixepoch') jour, count(*) n from solo_session where created_at >= ${depuis} and debug = 0 group by 1`)) as Promise<Ligne[]>,
    db.all(
      sql.raw(
        `select jour, count(distinct username) n from (
           select date(p.created_at,'unixepoch') jour, j.username from partie p join partie_joueur j on j.partie_id = p.id
             where p.created_at >= ${depuis} and ${humain("j.username")}
           union all
           select date(created_at,'unixepoch') jour, username from solo_session where created_at >= ${depuis} and debug = 0
         ) group by 1`,
      ),
    ) as Promise<Ligne[]>,
    db.all(
      sql.raw(
        `select date(created_at,'unixepoch') jour, sum(case when ou like '${PREFIXE_SERVEUR}%' then 1 else 0 end) serveur,
                sum(case when ou like '${PREFIXE_SERVEUR}%' then 0 else 1 end) navigateur
           from app_error where created_at >= ${depuis} group by 1`,
      ),
    ) as Promise<Ligne[]>,
    db.all(
      sql.raw(
        `select p.mode_de_jeu mode, json_array_length(p.question_ids) questions, p.timer_seconds chrono,
                (select count(*) from partie_joueur j where j.partie_id = p.id and ${humain("j.username")}) humains
           from partie p where p.created_at >= ${debutDuMois} and p.status in ('playing','finished','abandoned')`,
      ),
    ) as Promise<Ligne[]>,
    db.all(sql.raw(`select json_array_length(question_ids) questions from solo_session where created_at >= ${debutDuMois} and debug = 0`)) as Promise<Ligne[]>,
  ]);

  const frequentation = joursRecents(JOURS, maintenant).map((jour) => ({
    jour,
    humains: nombre(joueursParJour.find((l) => l.jour === jour)?.n),
    classique: nombre(parties.find((l) => l.jour === jour && l.mode !== "royale")?.n),
    royale: nombre(parties.find((l) => l.jour === jour && l.mode === "royale")?.n),
    seances: nombre(seances.find((l) => l.jour === jour)?.n),
  }));
  const parJour = joursRecents(JOURS, maintenant).map((jour) => {
    const l = erreurs.find((e) => e.jour === jour);
    return { jour, serveur: nombre(l?.serveur), navigateur: nombre(l?.navigateur) };
  });

  const duMois =
    partiesDuMois.reduce(
      (s, p) =>
        s +
        appelsDUnePartie({
          mode: p.mode === "royale" ? "royale" : "classique",
          humains: nombre(p.humains),
          questions: nombre(p.questions),
          chronoSecondes: nombre(p.chrono) || 15,
        }),
      0,
    ) + seancesDuMois.reduce((s, l) => s + appelsDUneSeance(nombre(l.questions)), 0);
  const joursDansLeMois = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth() + 1, 0)).getUTCDate();

  return {
    sante,
    frequentation,
    erreurs: parJour,
    consommation: { duMois, projection: projectionDuMois(duMois, maintenant.getUTCDate(), joursDansLeMois), quota: QUOTA_GRATUIT.appels },
    alertesBranchees: Boolean(process.env.ALERTE_DISCORD_WEBHOOK),
  };
}
