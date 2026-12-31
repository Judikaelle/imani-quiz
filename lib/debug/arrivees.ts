import { sql } from "drizzle-orm";
import { ETAPES, type Etape } from "@/lib/arrivee/arrivee";
import { getDuelDb } from "@/lib/duel/db";
import { LANGUES } from "@/lib/i18n/langues";
import { type Periode, periodePrecedente } from "./periode";

/**
 * Debug › Tableau de bord, panneau « Tunnel d'arrivée » (lib/arrivee/) : sur
 * la période, combien de navigateurs ont passé chaque étape, comparé à la
 * période d'avant ; puis la même chose par appareil, par source et par langue.
 *
 * Une étape compte le jour où elle a eu lieu : qui voit l'accueil un soir et
 * joue le lendemain compte à l'accueil la veille. Sur une période d'un jour,
 * ça se voit ; au-delà, presque plus.
 * shortcut: compté par date d'étape et non par cohorte d'arrivée ; à revoir si les arrivées étalées sur plusieurs jours deviennent la règle.
 *
 * Une lecture bornée par la date (index sur `quand_ms`), regroupée en base :
 * une ligne par combinaison, pas par visite.
 */

const LIMITE = 5_000;
/** Au-delà, les sources se regroupent en « autres ». */
export const SOURCES_MONTREES = 6;

export interface LigneDuTunnel {
  etape: Etape;
  appareil: string;
  source: string;
  langue: string;
  /** Dans la période choisie (sinon, celle d'avant). */
  actuelle: boolean;
  n: number;
}

export interface Repartition {
  titre: string;
  /** Une ligne par valeur : le compte de chacune des cinq étapes, dans l'ordre d'ETAPES. */
  lignes: { cle: string; n: number[] }[];
}

export interface Tunnel {
  /** Le premier relevé, en millisecondes ; null tant que rien n'est mesuré. */
  depuis: number | null;
  etapes: { etape: Etape; n: number; avant: number }[];
  repartitions: Repartition[];
}

const rang = (etape: Etape) => ETAPES.indexOf(etape);

function repartir(lignes: LigneDuTunnel[], cle: "appareil" | "source" | "langue", ordre: readonly string[] = []): Repartition["lignes"] {
  const par = new Map<string, number[]>();
  for (const l of lignes) {
    const n = par.get(l[cle]) ?? ETAPES.map(() => 0);
    n[rang(l.etape)] += l.n;
    par.set(l[cle], n);
  }
  const poids = (n: number[]) => n.reduce((s, x) => s + x, 0);
  return [...par]
    .map(([c, n]) => ({ cle: c, n }))
    .sort((a, b) => {
      const ia = ordre.indexOf(a.cle);
      const ib = ordre.indexOf(b.cle);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      return poids(b.n) - poids(a.n) || a.cle.localeCompare(b.cle);
    });
}

/** Pur : les lignes regroupées en base, mises en tunnel. */
export function analyserLeTunnel(lignes: LigneDuTunnel[], depuis: number | null): Tunnel {
  const actuelles = lignes.filter((l) => l.actuelle);
  const etapes = ETAPES.map((etape) => ({
    etape,
    n: actuelles.filter((l) => l.etape === etape).reduce((s, l) => s + l.n, 0),
    avant: lignes.filter((l) => !l.actuelle && l.etape === etape).reduce((s, l) => s + l.n, 0),
  }));
  const sources = repartir(actuelles, "source");
  const autres = sources.slice(SOURCES_MONTREES);
  return {
    depuis,
    etapes,
    repartitions: [
      { titre: "Appareil", lignes: repartir(actuelles, "appareil", ["mobile", "ordinateur", "tablette"]) },
      {
        titre: "Source",
        lignes: autres.length
          ? [...sources.slice(0, SOURCES_MONTREES), { cle: `${autres.length} autres`, n: ETAPES.map((_, i) => autres.reduce((s, a) => s + a.n[i], 0)) }]
          : sources,
      },
      { titre: "Langue", lignes: repartir(actuelles, "langue", LANGUES) },
    ],
  };
}

export async function chargerLeTunnel(p: Periode): Promise<Tunnel> {
  const db = getDuelDb();
  const avant = periodePrecedente(p);
  const [lignes, premier] = await Promise.all([
    db.all<{ etape: Etape; appareil: string; source: string; langue: string; actuelle: number; n: number }>(sql`
      select etape, appareil, source, langue, quand_ms >= ${p.debut} as actuelle, count(*) as n
      from etape_d_arrivee
      where quand_ms >= ${avant.debut} and quand_ms < ${p.fin}
      group by etape, appareil, source, langue, actuelle
      limit ${LIMITE}`),
    db.get<{ t: number | null }>(sql`select min(quand_ms) as t from etape_d_arrivee`),
  ]);
  return analyserLeTunnel(
    lignes.map((l) => ({ ...l, actuelle: !!Number(l.actuelle), n: Number(l.n) })),
    premier?.t == null ? null : Number(premier.t),
  );
}
