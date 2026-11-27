/**
 * Lot 27 des dessins — le vingt-troisième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 26 : un fichier par dessin sous lot-27/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * La Bolivie privée de sa côte, les 7 000 km des Andes, la baie d'Hudson qui
 * gèle mois après mois, l'Empire mongol d'un seul tenant, et les frontières
 * déroulées du Kazakhstan et du Canada.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as andescordillere from "./lot-27/andescordillere";
import * as bolivielittoral from "./lot-27/bolivielittoral";
import * as capitalewashington from "./lot-27/capitalewashington";
import * as desertmojave from "./lot-27/desertmojave";
import * as empiremongol from "./lot-27/empiremongol";
import * as exclavenakhitchevan from "./lot-27/exclavenakhitchevan";
import * as frontierekazakhe from "./lot-27/frontierekazakhe";
import * as hudsonglace from "./lot-27/hudsonglace";
import * as isthmenicaragua from "./lot-27/isthmenicaragua";
import * as ouzbektachkent from "./lot-27/ouzbektachkent";
import * as pacifiqueceinturefeu from "./lot-27/pacifiqueceinturefeu";
import * as siberieplaine from "./lot-27/siberieplaine";
import * as surinamepetit from "./lot-27/surinamepetit";
import * as usasecession from "./lot-27/usasecession";
import * as ushuaiabeagle from "./lot-27/ushuaiabeagle";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [andescordillere, bolivielittoral, capitalewashington, desertmojave, empiremongol, exclavenakhitchevan, frontierekazakhe, hudsonglace, isthmenicaragua, ouzbektachkent, pacifiqueceinturefeu, siberieplaine, surinamepetit, usasecession, ushuaiabeagle];

export const LOT_27: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
