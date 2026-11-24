/**
 * Lot 05 des dessins — le premier pour les questions du CORPUS (24 novembre
 * 2026).
 *
 * Les lots 01 à 04 portaient chacun sa question, écrite pour lui. Celui-ci
 * n'en porte aucune : ses dessins illustrent des questions qui existent déjà
 * dans la base de questions, et s'y relient par leur identifiant, dans
 * lib/dessins/corpus.ts. Ce sont des questions faciles que la relecture des
 * astuces a jugées « utiles » à dessiner, choisies parmi celles qu'on compte :
 * 30 sur 200, les 25 points de l'hypoténuse, les 18 marins sur 237.
 *
 * Un dessin par fichier, sous lot-05/ : chacun commence par l'identifiant et
 * l'énoncé de sa question, et ce qu'il montre. Ils ont été dessinés par des
 * agents, regardés un à un sur une planche, et attendent l'œil de Tony.
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as cotes12 from "./lot-05/cotes12";
import * as demivie64 from "./lot-05/demivie64";
import * as diviseur from "./lot-05/diviseur";
import * as fibocolonnes from "./lot-05/fibocolonnes";
import * as huitplanetes from "./lot-05/huitplanetes";
import * as hydrogene74 from "./lot-05/hydrogene74";
import * as mediane from "./lot-05/mediane";
import * as nombrepremier from "./lot-05/nombrepremier";
import * as pideroule from "./lot-05/pideroule";
import * as pourcent15 from "./lot-05/pourcent15";
import * as pythagore from "./lot-05/pythagore";
import * as son340 from "./lot-05/son340";
import * as tempsfort from "./lot-05/tempsfort";
import * as trisomie21 from "./lot-05/trisomie21";
import * as victoria from "./lot-05/victoria";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [cotes12, demivie64, diviseur, fibocolonnes, huitplanetes, hydrogene74, mediane, nombrepremier, pideroule, pourcent15, pythagore, son340, tempsfort, trisomie21, victoria];

export const LOT_05: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
