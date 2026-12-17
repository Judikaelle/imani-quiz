/**
 * La période du tableau de bord de Debug : 24 h, 7 j, 30 j, depuis
 * l'ouverture, ou deux dates choisies. Elle vit dans l'adresse
 * (`?periode=24h`, `?du=AAAA-MM-JJ&au=AAAA-MM-JJ`) ; tout ce qui n'y est pas
 * valide retombe sur 7 jours. Les jours sont ceux de Paris.
 *
 * Pur : ni base ni navigateur.
 */

import { OUVERTURE_AU_PUBLIC } from "@/lib/nouveautes";

const PARIS = "Europe/Paris";
const HEURE_MS = 3_600_000;
const JOUR_MS = 86_400_000;

export const PERIODES = [
  { cle: "24h", label: "24 h" },
  { cle: "7j", label: "7 j" },
  { cle: "30j", label: "30 j" },
  { cle: "ouverture", label: "Depuis l’ouverture" },
] as const;

export type CleDePeriode = (typeof PERIODES)[number]["cle"] | "dates";

export const PERIODE_PAR_DEFAUT = "7j";

/**
 * Le plus long intervalle qu'on lit : les requêtes en chargent deux fois
 * autant (la période, et celle d'avant pour comparer). Deux dates plus
 * éloignées sont rapprochées ; « depuis l'ouverture » aussi, une fois passés
 * ces jours-là.
 */
export const JOURS_MAX = 120;

export interface Periode {
  cle: CleDePeriode;
  /** En millisecondes : début inclus, fin exclue. */
  debut: number;
  fin: number;
  /** Le premier et le dernier jour, à Paris. */
  du: string;
  au: string;
  /** La largeur d'une barre du graphique. */
  pas: "heure" | "jour";
}

/** AAAA-MM-JJ, à Paris. */
export const jourAParis = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: PARIS });

/** Le jour d'avant ou d'après un AAAA-MM-JJ. */
export const decaler = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * JOUR_MS).toISOString().slice(0, 10);

const murAParis = new Intl.DateTimeFormat("en-US", {
  timeZone: PARIS,
  hourCycle: "h23",
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function partiesAParis(ms: number) {
  const p = Object.fromEntries(murAParis.formatToParts(ms).map((x) => [x.type, x.value]));
  return p as Record<"weekday" | "year" | "month" | "day" | "hour" | "minute", string>;
}

/** L'avance de Paris sur le temps universel à cet instant, en millisecondes. */
function avanceDeParis(ms: number): number {
  const p = partiesAParis(ms);
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute)) - Math.floor(ms / 60_000) * 60_000;
}

/** Minuit à Paris, ce jour-là, en millisecondes. */
export function minuitAParis(iso: string): number {
  const utc = Date.parse(`${iso}T00:00:00Z`);
  // L'avance à minuit UTC est celle de minuit à Paris : l'heure ne change qu'à 1 h UTC.
  return utc - avanceDeParis(utc);
}

const SEMAINE = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Le jour de la semaine (lundi = 0) et l'heure, à Paris. */
export function jourEtHeureAParis(ms: number): { jour: number; heure: number } {
  const p = partiesAParis(ms);
  return { jour: SEMAINE.indexOf(p.weekday), heure: Number(p.hour) };
}

// « 2026-02-30 » passe l'expression mais pas l'aller-retour ; « 2026-12-40 » ne fait même pas une date.
const estUnJour = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) && decaler(s, 0) === s;

/** La période que demande l'adresse ; tout le reste retombe sur 7 jours. */
export function periodeDemandee(params: { periode?: string; du?: string; au?: string }, maintenant: Date): Periode {
  const now = maintenant.getTime();
  const auj = jourAParis(now);
  if (estUnJour(params.du) && estUnJour(params.au) && params.du <= params.au && params.du <= auj) {
    const au = params.au > auj ? auj : params.au;
    const du = params.du < decaler(au, -(JOURS_MAX - 1)) ? decaler(au, -(JOURS_MAX - 1)) : params.du;
    return { cle: "dates", debut: minuitAParis(du), fin: Math.min(minuitAParis(decaler(au, 1)), now), du, au, pas: du === au ? "heure" : "jour" };
  }
  const cle = PERIODES.some((p) => p.cle === params.periode) ? (params.periode as CleDePeriode) : PERIODE_PAR_DEFAUT;
  if (cle === "24h") return { cle, debut: now - 24 * HEURE_MS, fin: now, du: jourAParis(now - 24 * HEURE_MS), au: auj, pas: "heure" };
  const plusTot = decaler(auj, -(JOURS_MAX - 1));
  const du = cle === "7j" ? decaler(auj, -6) : cle === "30j" ? decaler(auj, -29) : OUVERTURE_AU_PUBLIC < plusTot ? plusTot : OUVERTURE_AU_PUBLIC;
  return { cle, debut: minuitAParis(du), fin: now, du, au: auj, pas: "jour" };
}

/** La période d'avant, de même durée, pour comparer. */
export const periodePrecedente = (p: Periode) => ({ debut: p.debut - (p.fin - p.debut), fin: p.debut });

/** Les paramètres d'adresse de cette période ; vides pour celle par défaut. */
export function parametresDePeriode(p: Pick<Periode, "cle" | "du" | "au">): Record<string, string> {
  if (p.cle === "dates") return { du: p.du, au: p.au };
  return p.cle === PERIODE_PAR_DEFAUT ? {} : { periode: p.cle };
}

export interface Seau {
  debut: number;
  fin: number;
  /** « 14 h », « 12 déc. ». */
  libelle: string;
}

const jourCourt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

/** Les barres du graphique : une par heure (24 h, un seul jour), une par jour de Paris sinon. */
export function seaux(p: Periode): Seau[] {
  if (p.pas === "heure") {
    const premier = Math.floor(p.debut / HEURE_MS) * HEURE_MS;
    const n = Math.max(1, Math.ceil((p.fin - premier) / HEURE_MS));
    return Array.from({ length: n }, (_, i) => {
      const debut = premier + i * HEURE_MS;
      return { debut, fin: debut + HEURE_MS, libelle: `${jourEtHeureAParis(debut).heure} h` };
    });
  }
  const jours: string[] = [];
  for (let d = p.du; d <= p.au; d = decaler(d, 1)) jours.push(d);
  return jours.map((d) => ({ debut: minuitAParis(d), fin: minuitAParis(decaler(d, 1)), libelle: jourCourt(d) }));
}

/** Le seau d'un instant, ou -1 hors de la période. */
export function indexDuSeau(liste: readonly Seau[], ms: number): number {
  if (liste.length === 0 || ms < liste[0].debut || ms >= liste[liste.length - 1].fin) return -1;
  return liste.findIndex((s) => ms >= s.debut && ms < s.fin);
}

/** « les 7 derniers jours », « du 3 au 9 déc. » — ce que la période couvre, en mots. */
export function libelleDePeriode(p: Periode): string {
  if (p.cle === "24h") return "les 24 dernières heures";
  if (p.cle === "7j") return "les 7 derniers jours";
  if (p.cle === "30j") return "les 30 derniers jours";
  if (p.cle === "ouverture") return `depuis l’ouverture, le ${jourCourt(p.du)}`;
  return p.du === p.au ? `le ${jourCourt(p.du)}` : `du ${jourCourt(p.du)} au ${jourCourt(p.au)}`;
}
