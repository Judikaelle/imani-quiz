/**
 * Lot 18 des dessins — le quatorzième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 17 : un fichier par dessin sous lot-18/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * L'ombre du trou noir de M87, les 100 000 km de vaisseaux autour de la
 * Terre, l'anneau du LHC surtout sous la France, la file devant la banque
 * d'une prophétie autoréalisatrice, les stomates des plantes en C4.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as anatolcr from "./lot-18/anatolcr";
import * as astrosupernova from "./lot-18/astrosupernova";
import * as biaisbiblio from "./lot-18/biaisbiblio";
import * as biolymphe from "./lot-18/biolymphe";
import * as botaniquec4 from "./lot-18/botaniquec4";
import * as botaniqueracine from "./lot-18/botaniqueracine";
import * as chimiepotcata from "./lot-18/chimiepotcata";
import * as coeurvaisseaux from "./lot-18/coeurvaisseaux";
import * as elastressort from "./lot-18/elastressort";
import * as mathcourbe from "./lot-18/mathcourbe";
import * as physiquelhc from "./lot-18/physiquelhc";
import * as probaindependants from "./lot-18/probaindependants";
import * as socioprophetie from "./lot-18/socioprophetie";
import * as trounoirm87 from "./lot-18/trounoirm87";
import * as vivantancetre from "./lot-18/vivantancetre";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [anatolcr, astrosupernova, biaisbiblio, biolymphe, botaniquec4, botaniqueracine, chimiepotcata, coeurvaisseaux, elastressort, mathcourbe, physiquelhc, probaindependants, socioprophetie, trounoirm87, vivantancetre];

export const LOT_18: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
