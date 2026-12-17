import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { getDuelDb } from "@/lib/db/client";
import { enregistrerErreur, PREFIXE_SERVEUR } from "@/lib/erreurs/journal";
import { langueDeLaRequete } from "@/lib/i18n/serveur";
import { aNePasCompter, type Appareil, appareilDe, compteLesArrivees, COOKIE_VISITE, cookieDeVisite, type Etape, estUnVisiteur } from "./arrivee";

export interface LigneDArrivee {
  visiteur: string;
  etape: Etape;
  quandMs: number;
  appareil: Appareil;
  source: string;
  langue: string;
}

/**
 * Écrit une étape, la première fois seulement (la clé unique fait le reste).
 *
 * L'appareil, la source et la langue sont ceux de la PREMIÈRE étape connue du
 * visiteur, s'il en a une : une partie lancée ne sait pas d'où l'on venait,
 * et chaque ligne doit pouvoir se lire seule au tableau de bord. Une requête,
 * un aller-retour.
 *
 * Ne lève jamais : une mesure qui casse ne doit rien casser d'autre. La panne
 * part au journal des erreurs, comme celles du serveur.
 */
export async function noterEtape(l: LigneDArrivee): Promise<void> {
  try {
    await getDuelDb().run(sql`
      insert into etape_d_arrivee (visiteur, etape, quand_ms, appareil, source, langue)
      select ${l.visiteur}, ${l.etape}, ${l.quandMs}, coalesce(p.appareil, ${l.appareil}), coalesce(p.source, ${l.source}), coalesce(p.langue, ${l.langue})
      from (select 1) left join (select appareil, source, langue from etape_d_arrivee where visiteur = ${l.visiteur} order by quand_ms limit 1) p on true
      where true
      on conflict (visiteur, etape) do nothing`);
  } catch (panne) {
    await enregistrerErreur({ username: "(sans session)", ou: `${PREFIXE_SERVEUR}tunnel d’arrivée`, message: panne instanceof Error ? panne.message : String(panne) });
  }
}

/**
 * Le pseudo choisi, depuis l'action de connexion sans compte. Pose le cookie
 * du visiteur s'il n'en a pas — qui arrive par une invitation n'a pas vu
 * l'accueil — et écrit après la réponse, sans la retarder.
 */
export async function noterLePseudo(suite: string): Promise<void> {
  try {
    const [jar, h] = await Promise.all([cookies(), headers()]);
    if (!compteLesArrivees(h.get("host")) || aNePasCompter(h)) return;
    let visiteur = jar.get(COOKIE_VISITE)?.value;
    if (!estUnVisiteur(visiteur)) {
      visiteur = randomUUID();
      jar.set(COOKIE_VISITE, visiteur, cookieDeVisite());
    }
    const ligne: LigneDArrivee = {
      visiteur,
      etape: "pseudo",
      quandMs: Date.now(),
      appareil: appareilDe(h.get("user-agent")),
      source: suite.startsWith("/rejoindre/") ? "invitation" : "direct",
      langue: await langueDeLaRequete(),
    };
    after(() => noterEtape(ligne));
  } catch {
    /* la connexion passe avant la mesure */
  }
}
