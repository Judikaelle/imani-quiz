import { cookies, headers } from "next/headers";
import { dictionnaire } from "./dictionnaire";
import type { Dictionnaire } from "./fr";
import { choisirLangue, COOKIE_LANGUE, type Langue } from "./langues";

/** La langue de la requête : le cookie, sinon `Accept-Language`, sinon le repli. */
export async function langueDeLaRequete(): Promise<Langue> {
  const [jar, entetes] = await Promise.all([cookies(), headers()]);
  return choisirLangue(jar.get(COOKIE_LANGUE)?.value, entetes.get("accept-language"));
}

/** Le dictionnaire de la requête, pour les composants serveur et les actions. */
export async function traductions(): Promise<Dictionnaire> {
  return dictionnaire(await langueDeLaRequete());
}
