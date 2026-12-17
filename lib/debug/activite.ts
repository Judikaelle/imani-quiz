import { sql } from "drizzle-orm";
import { isDemoUsername } from "@/lib/auth/demo";
import { playerName } from "@/lib/duel/display";
import { getDuelDb } from "@/lib/duel/db";
import { decaler, indexDuSeau, jourAParis, jourEtHeureAParis, type Periode, periodePrecedente, seaux } from "./periode";

/**
 * Debug › Tableau de bord, sur la période choisie : qui joue, est-ce que ça
 * revient, est-ce que les parties se passent bien.
 *
 * Trois lectures bornées par la date — les parties, leurs sièges, les séances
 * d'Entraînement —, puis tout se calcule ici, en mémoire et sans base
 * (`analyserLActivite`). Les bots sont à la table mais ne comptent nulle part
 * comme des personnes, ni les séances ouvertes depuis le debug.
 *
 * On compte par PSEUDO affiché : une identité d'invité change à chaque
 * connexion (« demo:Léa|a3f21c »), et la même personne qui revient le
 * lendemain revient souvent sous une autre. Deux personnes qui portent le même
 * pseudo comptent donc pour une — l'écran le dit.
 */

export type Mode = "Multijoueur" | "Battle Royale" | "Entraînement";
export const MODES: readonly Mode[] = ["Multijoueur", "Battle Royale", "Entraînement"];

/** Une partie lancée depuis moins longtemps, et pas finie, est encore « en cours » plutôt qu'abandonnée. */
export const EN_COURS_S = 2 * 3600;
/** « Nouveau » : pas vu dans ces jours d'avant la période. */
export const JOURS_POUR_ETRE_NOUVEAU = 30;
const LIMITE_PARTIES = 5_000;

export interface Siege {
  username: string;
  /** Parti en cours de route — ou séance d'Entraînement laissée en plan. */
  parti: boolean;
  reponses: number;
}

export interface PartieLue {
  id: string;
  /** Le lancement, en millisecondes. */
  t: number;
  mode: Mode;
  etat: "finie" | "non finie" | "en cours";
  langue: string;
  questions: number;
  /** En secondes, pour une partie finie ; nulle si rien ne la date. */
  duree: number | null;
  /** Les personnes à la table, bots exclus. */
  humains: Siege[];
  bots: number;
}

type Ligne = Record<string, unknown>;
const nombre = (v: unknown) => Number(v ?? 0);
export const estBot = (u: string) => u.startsWith("bot:");

/** Les parties et séances lancées entre ces deux instants (millisecondes), les plus récentes d'abord. */
export async function lireLesParties(depuisMs: number, jusquaMs: number, maintenant: Date): Promise<PartieLue[]> {
  const db = getDuelDb();
  const a = Math.floor(depuisMs / 1000);
  const b = Math.ceil(jusquaMs / 1000);
  const recent = Math.floor(maintenant.getTime() / 1000) - EN_COURS_S;
  const lancee = `p.created_at >= ${a} and p.created_at < ${b} and p.status in ('playing','finished','abandoned')`;
  const [parties, sieges, seances] = (await Promise.all([
    db.all(
      sql.raw(
        `select p.id, p.created_at t, p.mode_de_jeu mode, p.status statut, p.langue, json_array_length(p.question_ids) nq,
                (select max(r.created_at) - min(r.created_at) from partie_reponse r where r.partie_id = p.id) duree
           from partie p where ${lancee} order by p.created_at desc limit ${LIMITE_PARTIES}`,
      ),
    ),
    db.all(
      sql.raw(
        `select j.partie_id id, j.username, j.abandonne parti,
                (select count(*) from partie_reponse r where r.partie_id = j.partie_id and r.username = j.username) n
           from partie p join partie_joueur j on j.partie_id = p.id where ${lancee} limit ${LIMITE_PARTIES * 8}`,
      ),
    ),
    db.all(
      sql.raw(
        `select s.id, s.username, s.created_at t, s.finished_at fin, s.langue, json_array_length(s.question_ids) nq,
                (select count(*) from solo_answer x where x.solo_session_id = s.id) n
           from solo_session s where s.debug = 0 and s.created_at >= ${a} and s.created_at < ${b}
          order by s.created_at desc limit ${LIMITE_PARTIES}`,
      ),
    ),
  ])) as Ligne[][];

  const parPartie = new Map<string, Ligne[]>();
  for (const s of sieges) parPartie.set(String(s.id), [...(parPartie.get(String(s.id)) ?? []), s]);

  const lues: PartieLue[] = parties.map((p) => {
    const table = parPartie.get(String(p.id)) ?? [];
    const finie = p.statut === "finished";
    return {
      id: String(p.id),
      t: nombre(p.t) * 1000,
      mode: p.mode === "royale" ? "Battle Royale" : "Multijoueur",
      etat: finie ? "finie" : p.statut === "playing" && nombre(p.t) > recent ? "en cours" : "non finie",
      langue: String(p.langue),
      questions: nombre(p.nq),
      duree: finie && p.duree != null ? nombre(p.duree) : null,
      humains: table.filter((s) => !estBot(String(s.username))).map((s) => ({ username: String(s.username), parti: nombre(s.parti) === 1, reponses: nombre(s.n) })),
      bots: table.filter((s) => estBot(String(s.username))).length,
    };
  });
  for (const s of seances) {
    const etat = s.fin != null ? "finie" : nombre(s.t) > recent ? "en cours" : "non finie";
    lues.push({
      id: String(s.id),
      t: nombre(s.t) * 1000,
      mode: "Entraînement",
      etat,
      langue: String(s.langue),
      questions: nombre(s.nq),
      duree: s.fin != null ? nombre(s.fin) - nombre(s.t) : null,
      humains: [{ username: String(s.username), parti: etat === "non finie", reponses: nombre(s.n) }],
      bots: 0,
    });
  }
  return lues.sort((x, y) => y.t - x.t);
}

export interface NouveauPseudo {
  pseudo: string;
  premiereFois: Date;
  parties: number;
}

export interface Activite {
  seaux: { libelle: string; multi: number; royale: number; seances: number; pseudos: number }[];
  pseudos: { n: number; avant: number };
  parties: { n: number; avant: number };
  /** Les pseudos d'invités vus pour la première fois dans la période, les plus récents d'abord. */
  nouveaux: NouveauPseudo[];
  retour: {
    unJour: number;
    plusieursJours: number;
    /** Les pseudos vus pour la première fois dans la période. */
    nouveaux: number;
    /** Revenus le lendemain de leur premier jour ; nul quand aucun lendemain n'est encore passé. */
    j1: { revenus: number; sur: number } | null;
    /** Revenus dans les sept jours qui suivent leur premier jour ; nul tant qu'aucune semaine n'est passée. */
    j7: { revenus: number; sur: number } | null;
    partiesParPseudo: { mediane: number; max: number; qui: string | null; medianeAvant: number };
  };
  /** La durée moyenne d'une partie finie, en secondes, par mode — et sur la période d'avant. */
  durees: { mode: Mode; moyenne: number | null; n: number; avant: number | null }[];
  /** Les parties par jour de la semaine (lundi d'abord) et par heure, à Paris. */
  carte: number[][];
  deroule: {
    mode: Mode;
    lancees: number;
    nonFinies: number;
    enCours: number;
    /** Les personnes parties en route, sur toutes celles qui se sont assises. */
    departs: number;
    sieges: number;
    /** [question où l'on part, combien], dans l'ordre des questions. */
    questions: [number, number][];
    avant: { lancees: number; nonFinies: number; departs: number; sieges: number };
  }[];
  /** Le nombre de personnes à une table de Multijoueur ou de Battle Royale. */
  tables: { taille: string; n: number }[];
  bots: { bots: number; sieges: number };
  langues: { langue: string; n: number }[];
}

export function mediane(valeurs: readonly number[]): number {
  if (valeurs.length === 0) return 0;
  const v = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

function dureeMoyenne(parties: readonly PartieLue[]): { moyenne: number | null; n: number } {
  const d = parties.filter((x) => x.duree != null).map((x) => x.duree!);
  return { moyenne: d.length ? d.reduce((a, b) => a + b, 0) / d.length : null, n: d.length };
}

/** Lancées, laissées en plan, départs en route — et à quelle question on part. */
function deroulerUnMode(ici: readonly PartieLue[]) {
  const questions = new Map<number, number>();
  let departs = 0;
  let sieges = 0;
  for (const x of ici) {
    for (const h of x.humains) {
      sieges++;
      if (!h.parti) continue;
      departs++;
      // Partie à la question qui suivait sa dernière réponse.
      const q = Math.min(h.reponses + 1, Math.max(1, x.questions));
      questions.set(q, (questions.get(q) ?? 0) + 1);
    }
  }
  return {
    lancees: ici.length,
    nonFinies: ici.filter((x) => x.etat === "non finie").length,
    enCours: ici.filter((x) => x.etat === "en cours").length,
    departs,
    sieges,
    questions: [...questions.entries()].sort((a, b) => a[0] - b[0]),
  };
}

/**
 * Tout ce que le tableau de bord dit de la période, à partir des parties
 * lues depuis `periodePrecedente(p).debut` — et au moins trente jours avant
 * la période, pour savoir qui est nouveau.
 */
export function analyserLActivite(parties: readonly PartieLue[], p: Periode): Activite {
  const avant = periodePrecedente(p);
  const dans = parties.filter((x) => x.t >= p.debut && x.t < p.fin);
  const liste = seaux(p);
  const parSeau = liste.map((s) => ({ libelle: s.libelle, multi: 0, royale: 0, seances: 0, pseudos: new Set<string>() }));
  const carte = Array.from({ length: 7 }, () => Array<number>(24).fill(0));

  for (const x of dans) {
    const i = indexDuSeau(liste, x.t);
    if (i >= 0) {
      const s = parSeau[i];
      if (x.mode === "Multijoueur") s.multi++;
      else if (x.mode === "Battle Royale") s.royale++;
      else s.seances++;
      for (const h of x.humains) s.pseudos.add(playerName(h.username));
    }
    const { jour, heure } = jourEtHeureAParis(x.t);
    carte[jour][heure]++;
  }

  // Par pseudo : ses jours de jeu (à Paris), sa première apparition, ses parties de la période.
  const vus = new Map<string, { premier: number; invite: boolean; jours: Set<string>; parties: number }>();
  for (const x of [...parties].sort((a, b) => a.t - b.t)) {
    if (x.t >= p.fin) continue;
    for (const h of x.humains) {
      const pseudo = playerName(h.username);
      const v = vus.get(pseudo) ?? { premier: x.t, invite: isDemoUsername(h.username), jours: new Set<string>(), parties: 0 };
      vus.set(pseudo, v);
      v.jours.add(jourAParis(x.t));
      if (x.t >= p.debut) v.parties++;
    }
  }
  const pseudosDeLaPeriode = [...vus.entries()].filter(([, v]) => v.parties > 0);
  const joursDans = (v: { jours: Set<string> }) => [...v.jours].filter((j) => j >= p.du && j <= p.au);

  const parPseudoAvant = new Map<string, number>();
  for (const x of parties) {
    if (x.t < avant.debut || x.t >= avant.fin) continue;
    for (const h of x.humains) parPseudoAvant.set(playerName(h.username), (parPseudoAvant.get(playerName(h.username)) ?? 0) + 1);
  }

  const nouveaux = pseudosDeLaPeriode.filter(([, v]) => v.premier >= p.debut);
  // Un jour n'est complet qu'une fois fini : celui de la fin de la période ne l'est pas encore.
  const premierJourIncomplet = jourAParis(p.fin);
  const cohorte = (k: number) => {
    const eligibles = nouveaux.filter(([, v]) => decaler(jourAParis(v.premier), k) < premierJourIncomplet);
    if (eligibles.length === 0) return null;
    const revenus = eligibles.filter(([, v]) => {
      const d = jourAParis(v.premier);
      return [...v.jours].some((j) => j > d && j <= decaler(d, k));
    }).length;
    return { revenus, sur: eligibles.length };
  };

  const parPseudo = pseudosDeLaPeriode.map(([pseudo, v]) => ({ pseudo, n: v.parties }));
  const champion = parPseudo.reduce<{ pseudo: string; n: number } | null>((m, x) => (!m || x.n > m.n ? x : m), null);

  const avantParties = parties.filter((x) => x.t >= avant.debut && x.t < avant.fin);
  const deroule = MODES.map((mode) => {
    const a = deroulerUnMode(avantParties.filter((x) => x.mode === mode));
    return { mode, ...deroulerUnMode(dans.filter((x) => x.mode === mode)), avant: { lancees: a.lancees, nonFinies: a.nonFinies, departs: a.departs, sieges: a.sieges } };
  });

  const aTable = dans.filter((x) => x.mode !== "Entraînement");
  const TAILLES = ["1", "2", "3", "4", "5 et plus"];
  const tables = TAILLES.map((taille, i) => ({ taille, n: aTable.filter((x) => Math.min(x.humains.length, 5) === i + 1).length }));

  const langues = new Map<string, number>();
  for (const x of dans) langues.set(x.langue, (langues.get(x.langue) ?? 0) + 1);

  return {
    seaux: parSeau.map((s) => ({ ...s, pseudos: s.pseudos.size })),
    pseudos: { n: pseudosDeLaPeriode.length, avant: parPseudoAvant.size },
    parties: { n: dans.length, avant: avantParties.length },
    nouveaux: nouveaux
      .filter(([, v]) => v.invite)
      .map(([pseudo, v]) => ({ pseudo, premiereFois: new Date(v.premier), parties: v.parties }))
      .sort((a, b) => b.premiereFois.getTime() - a.premiereFois.getTime()),
    retour: {
      unJour: pseudosDeLaPeriode.filter(([, v]) => joursDans(v).length === 1).length,
      plusieursJours: pseudosDeLaPeriode.filter(([, v]) => joursDans(v).length > 1).length,
      nouveaux: nouveaux.length,
      j1: cohorte(1),
      j7: cohorte(7),
      partiesParPseudo: {
        mediane: mediane(parPseudo.map((x) => x.n)),
        max: champion?.n ?? 0,
        qui: champion?.pseudo ?? null,
        medianeAvant: mediane([...parPseudoAvant.values()]),
      },
    },
    durees: MODES.map((mode) => {
      const d = dureeMoyenne(dans.filter((x) => x.mode === mode));
      return { mode, ...d, avant: dureeMoyenne(avantParties.filter((x) => x.mode === mode)).moyenne };
    }),
    carte,
    deroule,
    tables,
    bots: { bots: aTable.reduce((s, x) => s + x.bots, 0), sieges: aTable.reduce((s, x) => s + x.bots + x.humains.length, 0) },
    langues: [...langues.entries()].map(([langue, n]) => ({ langue, n })).sort((a, b) => b.n - a.n),
  };
}

/** Ce que lit le tableau de bord : depuis la période d'avant, et au moins trente jours avant la période. */
export async function chargerLActivite(p: Periode, maintenant = new Date()): Promise<Activite> {
  const depuis = Math.min(periodePrecedente(p).debut, p.debut - JOURS_POUR_ETRE_NOUVEAU * 86_400_000);
  return analyserLActivite(await lireLesParties(depuis, p.fin, maintenant), p);
}
