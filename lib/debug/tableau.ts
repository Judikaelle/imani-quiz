/**
 * Les phrases du tableau de bord de Debug (components/debug/tableau-de-bord.tsx) :
 * le verdict d'en-tête, les écarts d'une semaine à l'autre, les dates « hier à
 * 22 h 41 ». Pures, pour être vérifiées sans base ni navigateur.
 *
 * Les heures sont celles de Paris, écrites en toutes lettres : Tony lit le
 * même écran à un autre fuseau, et « 5 h » sans fuseau ne voudrait rien dire
 * pour l'un des deux. L'écran le dit à côté.
 */

import { playerName } from "@/lib/duel/display";
import type { Retour } from "@/lib/retours/retours";
import type { QuestionSignalee } from "@/lib/signalements/queries";
import { lienDeTicket } from "@/lib/signalements/regles";

const PARIS = "Europe/Paris";
const JOUR_MS = 86_400_000;
const fr = new Intl.NumberFormat("fr-FR");

/** AAAA-MM-JJ, à Paris. */
const jourAParis = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: PARIS });

/** « 5 h », « 9 h 12 », à Paris. */
export function heureAParis(d: Date): string {
  const parts = new Intl.DateTimeFormat("fr-FR", { timeZone: PARIS, hour: "numeric", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${h} h${m === "00" ? "" : ` ${m}`}`;
}

/** Le jour d'avant ou d'après un AAAA-MM-JJ. */
const decaler = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * JOUR_MS).toISOString().slice(0, 10);

/** « aujourd'hui », « hier », « demain », sinon « le 12 déc. » — par rapport au jour de Paris. */
export function jourRelatif(iso: string, maintenant: Date): string {
  const auj = jourAParis(maintenant);
  if (iso === auj) return "aujourd’hui";
  if (iso === decaler(auj, -1)) return "hier";
  if (iso === decaler(auj, 1)) return "demain";
  return `le ${new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" })}`;
}

/** « à l'instant », « il y a 12 min », « il y a 3 h », puis « hier à 22 h 41 ». */
export function quand(d: Date, maintenant: Date): string {
  const s = Math.max(0, (maintenant.getTime() - d.getTime()) / 1000);
  if (s < 60) return "à l’instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 6 * 3600) return `il y a ${Math.floor(s / 3600)} h`;
  return `${jourRelatif(jourAParis(d), maintenant)} à ${heureAParis(d)}`;
}

/** La livraison du journal : « aujourd'hui, 23 h 10 ». Le jour est celui de qui l'a poussée — on ne le convertit pas. */
export function dateDeLivraison(date: string, heure: string | undefined, maintenant: Date): string {
  if (!heure) return jourRelatif(date, maintenant);
  const [h, m] = heure.split(":");
  return `${jourRelatif(date, maintenant)}, ${Number(h)} h${m === "00" ? "" : ` ${m}`}`;
}

/**
 * Le prochain passage d'un cron quotidien de Vercel (« 0 4 * * * », en temps
 * universel), dit à l'heure de Paris : « demain à 5 h », « demain à 6 h » en
 * été. Null pour un autre rythme.
 */
export function prochainPassage(cron: string, maintenant: Date): string | null {
  const q = /^(\d{1,2}) (\d{1,2}) \* \* \*$/.exec(cron.trim());
  if (!q) return null;
  let t = Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate(), Number(q[2]), Number(q[1]));
  if (t <= maintenant.getTime()) t += JOUR_MS;
  const suivant = new Date(t);
  return `${jourRelatif(jourAParis(suivant), maintenant)} à ${heureAParis(suivant)}`;
}

const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${fr.format(n)} ${n >= 2 ? plusieurs : un}`;

/** « Tout répond. 5 choses attendent. » */
export function verdict(bases: { jeu: boolean; questions: boolean }, enAttente: number): string {
  const sante =
    bases.jeu && bases.questions
      ? "Tout répond."
      : !bases.jeu && !bases.questions
        ? "Aucune base ne répond."
        : `La base ${bases.jeu ? "de questions" : "de jeu"} ne répond plus.`;
  const attente = enAttente === 0 ? "Rien n’attend." : `${pluriel(enAttente, "chose")} ${enAttente >= 2 ? "attendent" : "attend"}.`;
  return `${sante} ${attente}`;
}

/** La ligne sous le verdict : « 3 signalements et 2 retours à traiter, et 1 panne du serveur depuis 24 h. » */
export function resume({ signalements, retours, pannes }: { signalements: number; retours: number; pannes: number }): string {
  const attente = [signalements > 0 && pluriel(signalements, "signalement"), retours > 0 && pluriel(retours, "retour")].filter(Boolean).join(" et ");
  const panne = pannes > 0 ? pluriel(pannes, "panne") + " du serveur" : "aucune panne du serveur";
  return `${attente ? `${attente} à traiter` : "Rien à traiter"}, et ${panne} depuis 24 h.`;
}

/** « +38 % », « −12 % », « stable » ; « nouveau » quand il n'y avait rien avant ; null quand rien ni avant ni maintenant. */
export function ecart(actuel: number, avant: number): { texte: string; baisse: boolean } | null {
  if (avant <= 0) return actuel > 0 ? { texte: "nouveau", baisse: false } : null;
  const p = Math.round(((actuel - avant) / avant) * 100);
  if (p === 0) return { texte: "stable", baisse: false };
  return { texte: `${p > 0 ? "+" : "−"}${Math.abs(p)} %`, baisse: p < 0 };
}

const MODES: Record<string, string> = { duel: "Duel", multi: "Multijoueur", royale: "Battle Royale", solo: "Entraînement" };

/** Un report d'une question signalée, prêt à lire. */
export interface ReportLu {
  id: number;
  qui: string;
  quand: string;
  mode: string;
  raison: string | null;
}

/** Une ligne de la file À traiter : une question signalée (tous ses reports), ou un retour. */
export type ElementDeLaFile =
  | {
      genre: "signalement";
      cle: string;
      /** Le plus récent d'abord. */
      t: number;
      questionId: string;
      enonce: string;
      reponse: string;
      meta: string;
      reports: ReportLu[];
      traite: boolean;
      ticket: string;
    }
  | { genre: "retour"; cle: string; t: number; id: number; pseudo: string; message: string; meta: string; traite: boolean };

/**
 * Signalements et retours dans une seule file, le plus récent en tête — ce
 * que le tableau de bord et l'onglet À traiter lisent. Une question signalée
 * dix fois est une ligne : on la corrige une fois.
 */
export function composerLaFile(
  questions: readonly QuestionSignalee[],
  retours: readonly Retour[],
  maintenant: Date,
): ElementDeLaFile[] {
  const file: ElementDeLaFile[] = [
    ...questions.map((q) => {
      const reports = [...q.signalements].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      const dernier = reports[0];
      const autres = reports.length - 1;
      return {
        genre: "signalement" as const,
        cle: `s-${q.questionId}`,
        t: dernier?.createdAt.getTime() ?? 0,
        questionId: q.questionId,
        enonce: q.enonce,
        reponse: q.reponse,
        meta: [
          dernier && `${playerName(dernier.username)}, ${quand(dernier.createdAt, maintenant)}, en ${MODES[dernier.mode] ?? dernier.mode}`,
          autres > 0 && `${pluriel(autres, "autre signalement", "autres signalements")} sur cette question`,
        ]
          .filter(Boolean)
          .join(" — "),
        reports: reports.map((s) => ({ id: s.id, qui: playerName(s.username), quand: quand(s.createdAt, maintenant), mode: MODES[s.mode] ?? s.mode, raison: s.raison })),
        traite: q.traitee,
        ticket: lienDeTicket({ enonce: q.enonce, reponse: q.reponse, questionId: q.questionId, raisons: reports.map((s) => s.raison) }),
      };
    }),
    ...retours.map((r) => ({
      genre: "retour" as const,
      cle: `r-${r.id}`,
      t: r.createdAt.getTime(),
      id: r.id,
      pseudo: r.pseudo,
      message: r.message,
      meta: [quand(r.createdAt, maintenant), r.page && `depuis ${r.page}`, !r.username && "sans session", r.langue, r.version && `v${r.version}`].filter(Boolean).join(" · "),
      traite: r.traiteLe !== null,
    })),
  ];
  return file.sort((a, b) => b.t - a.t);
}

/** « 45 s », « 4 min 10 s », « 12 min », « 1 h 05 » — une durée de partie. */
export function dureeLisible(secondes: number): string {
  const s = Math.round(secondes);
  if (s < 60) return `${s} s`;
  if (s < 600) return `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")}`;
}

/** « 38 % », « < 1 % » ; « — » quand il n'y a rien à diviser. */
export function taux(n: number, sur: number): string {
  if (sur <= 0) return "—";
  const p = (n / sur) * 100;
  return p > 0 && p < 1 ? "< 1 %" : `${Math.round(p)} %`;
}
