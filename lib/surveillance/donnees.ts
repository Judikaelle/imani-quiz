import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { getDuelDb } from "@/lib/duel/db";
import { appelsDUnePartie, appelsDUneSeance, projectionDuMois, QUOTA_GRATUIT } from "./estimation";

/**
 * Ce que montre Debug › Surveillance, et ce que répond /api/sante.
 *
 * Tout vient de nos propres tables : la fréquentation des parties et des
 * séances, et un aller-retour vers chaque base. Rien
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

export interface Consommation {
  /** Appels estimés depuis le premier du mois. */
  duMois: number;
  /** Au rythme des jours écoulés. */
  projection: number;
  quota: number;
  /** Le cumul du mois au soir de chacun des sept derniers jours (moins en début de mois), aujourd'hui en dernier. */
  cumul: number[];
}

/** Ce qu'une période a vu : personnes distinctes, identités d'invités, parties et séances. */
export interface Periode {
  jours: number;
  joueurs: number;
  /** Identités d'invités distinctes : une par connexion, donc pas des personnes. */
  invites: number;
  classique: number;
  royale: number;
  seances: number;
}

export interface Surveillance {
  sante: Sante;
  frequentation: JourDeFrequentation[];
  /** Sur 7 et sur 30 jours. */
  periodes: Periode[];
  /** Les personnes distinctes de la semaine d'avant (il y a 14 à 7 jours), pour comparer. */
  joueursSemaineDAvant: number;
  consommation: Consommation;
  /** Le webhook Discord est-il posé ? Jamais sa valeur. */
  alertesBranchees: boolean;
}

const JOURS = 30;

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

  const d7 = Math.floor(maintenant.getTime() / 1000) - 7 * 86_400;
  const d14 = Math.floor(maintenant.getTime() / 1000) - 14 * 86_400;
  const d30 = Math.floor(maintenant.getTime() / 1000) - 30 * 86_400;

  const [sante, parties, seances, joueursParJour, partiesDuMois, seancesDuMois, joueursSur, partiesSur, seancesSur] = await Promise.all([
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
        `select date(p.created_at,'unixepoch') jour, p.mode_de_jeu mode, json_array_length(p.question_ids) questions, p.timer_seconds chrono,
                (select count(*) from partie_joueur j where j.partie_id = p.id and ${humain("j.username")}) humains
           from partie p where p.created_at >= ${debutDuMois} and p.status in ('playing','finished','abandoned')`,
      ),
    ) as Promise<Ligne[]>,
    db.all(
      sql.raw(`select date(created_at,'unixepoch') jour, json_array_length(question_ids) questions from solo_session where created_at >= ${debutDuMois} and debug = 0`),
    ) as Promise<Ligne[]>,
    db.get(
      sql.raw(
        `select count(distinct case when t >= ${d7} then username end) j7, count(distinct username) j30,
                count(distinct case when t >= ${d14} and t < ${d7} then username end) jp7,
                count(distinct case when t >= ${d7} and username like 'demo:%' then username end) i7,
                count(distinct case when username like 'demo:%' then username end) i30
           from (
             select p.created_at t, j.username from partie p join partie_joueur j on j.partie_id = p.id
               where p.created_at >= ${d30} and ${humain("j.username")}
             union all
             select created_at t, username from solo_session where created_at >= ${d30} and debug = 0
           )`,
      ),
    ) as Promise<Ligne | undefined>,
    db.all(
      sql.raw(
        `select mode_de_jeu mode, sum(created_at >= ${d7}) n7, count(*) n30 from partie
           where created_at >= ${d30} and status in ('playing','finished','abandoned') group by 1`,
      ),
    ) as Promise<Ligne[]>,
    db.get(sql.raw(`select sum(created_at >= ${d7}) n7, count(*) n30 from solo_session where created_at >= ${d30} and debug = 0`)) as Promise<
      Ligne | undefined
    >,
  ]);

  const frequentation = joursRecents(JOURS, maintenant).map((jour) => ({
    jour,
    humains: nombre(joueursParJour.find((l) => l.jour === jour)?.n),
    classique: nombre(parties.find((l) => l.jour === jour && l.mode !== "royale")?.n),
    royale: nombre(parties.find((l) => l.jour === jour && l.mode === "royale")?.n),
    seances: nombre(seances.find((l) => l.jour === jour)?.n),
  }));
  const appels = [
    ...partiesDuMois.map((p) => ({
      jour: String(p.jour),
      n: appelsDUnePartie({
        mode: p.mode === "royale" ? "royale" : "classique",
        humains: nombre(p.humains),
        questions: nombre(p.questions),
        chronoSecondes: nombre(p.chrono) || 15,
      }),
    })),
    ...seancesDuMois.map((l) => ({ jour: String(l.jour), n: appelsDUneSeance(nombre(l.questions)) })),
  ];
  const duMois = appels.reduce((s, a) => s + a.n, 0);
  const premierDuMois = new Date(debutDuMois * 1000).toISOString().slice(0, 10);
  const cumul = joursRecents(7, maintenant)
    .filter((jour) => jour >= premierDuMois)
    .map((jour) => appels.reduce((s, a) => s + (a.jour <= jour ? a.n : 0), 0));
  const joursDansLeMois = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth() + 1, 0)).getUTCDate();

  const periodes = ([7, 30] as const).map((jours) => {
    const n = `n${jours}`;
    return {
      jours,
      joueurs: nombre(joueursSur?.[`j${jours}`]),
      invites: nombre(joueursSur?.[`i${jours}`]),
      classique: partiesSur.filter((l) => l.mode !== "royale").reduce((t, l) => t + nombre(l[n]), 0),
      royale: nombre(partiesSur.find((l) => l.mode === "royale")?.[n]),
      seances: nombre(seancesSur?.[n]),
    };
  });

  return {
    sante,
    frequentation,
    periodes,
    joueursSemaineDAvant: nombre(joueursSur?.jp7),
    consommation: { duMois, projection: projectionDuMois(duMois, maintenant.getUTCDate(), joursDansLeMois), quota: QUOTA_GRATUIT.appels, cumul },
    alertesBranchees: Boolean(process.env.ALERTE_DISCORD_WEBHOOK),
  };
}

/**
 * La version que sert une autre copie du site — la préproduction —, lue sur
 * son /api/sante, qui est publique. Nulle si elle ne répond pas à temps : le
 * tableau de bord ne doit pas attendre une copie endormie.
 */
export async function versionDistante(url: string, delaiMs = 2_500): Promise<string | null> {
  try {
    const reponse = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(delaiMs) });
    // 503 quand une de ses bases se tait : la version y est quand même.
    const { version } = (await reponse.json()) as { version?: unknown };
    return typeof version === "string" ? version : null;
  } catch {
    return null;
  }
}

/** « 0 4 * * * » → « chaque jour à 4 h UTC » ; tout autre rythme s'affiche tel quel. */
export function horaireDuCron(cron: string): string {
  const quotidien = /^(\d{1,2}) (\d{1,2}) \* \* \*$/.exec(cron.trim());
  if (!quotidien) return `${cron} (UTC)`;
  const [, minute, heure] = quotidien;
  return `chaque jour à ${Number(heure)} h${minute === "0" ? "" : ` ${minute.padStart(2, "0")}`} UTC`;
}
