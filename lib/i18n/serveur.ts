import { cookies, headers } from "next/headers";
import { dictionnaire } from "./dictionnaire";
import type { Dictionnaire } from "./fr";
import { choisirLangue, COOKIE_LANGUE, estLangue, type Langue } from "./langues";
import { ENTETE_LANGUE } from "@/lib/seo/public";

/**
 * La langue de la requête : celle qu'impose l'adresse d'une page publique
 * visitée sans session (posée par le proxy, voir lib/seo/public.ts), sinon le
 * cookie, sinon `Accept-Language`, sinon le repli.
 */
export async function langueDeLaRequete(): Promise<Langue> {
  const [jar, entetes] = await Promise.all([cookies(), headers()]);
  const imposee = entetes.get(ENTETE_LANGUE);
  if (estLangue(imposee)) return imposee;
  return choisirLangue(jar.get(COOKIE_LANGUE)?.value, entetes.get("accept-language"));
}

/** Le dictionnaire de la requête, pour les composants serveur et les actions. */
export async function traductions(): Promise<Dictionnaire> {
  return dictionnaire(await langueDeLaRequete());
}
