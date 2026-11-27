/**
 * Lot 22 des dessins — le dix-huitième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 21 : un fichier par dessin sous lot-22/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * L'Elbrouz au-dessus du mont Blanc, les 230 pyramides du Soudan, la
 * Caspienne à côté de l'Allemagne, la lettre qui part du Nebraska, la
 * Nouvelle-Guinée devant les îles de Nouvelle-Zélande et la Tasmanie.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as alaskatroisetats from "./lot-22/alaskatroisetats";
import * as budapestfusion from "./lot-22/budapestfusion";
import * as cetaceshippo from "./lot-22/cetaceshippo";
import * as drapeaubelgique from "./lot-22/drapeaubelgique";
import * as drapeauislande from "./lot-22/drapeauislande";
import * as drapeauslovaquie from "./lot-22/drapeauslovaquie";
import * as equateurecuador from "./lot-22/equateurecuador";
import * as geocaspienne from "./lot-22/geocaspienne";
import * as geovredefort from "./lot-22/geovredefort";
import * as ilesoceanie from "./lot-22/ilesoceanie";
import * as lasercpa from "./lot-22/lasercpa";
import * as liechtensteinmer from "./lot-22/liechtensteinmer";
import * as montelbrouz from "./lot-22/montelbrouz";
import * as psypetitmonde from "./lot-22/psypetitmonde";
import * as pyramidessoudan from "./lot-22/pyramidessoudan";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [alaskatroisetats, budapestfusion, cetaceshippo, drapeaubelgique, drapeauislande, drapeauslovaquie, equateurecuador, geocaspienne, geovredefort, ilesoceanie, lasercpa, liechtensteinmer, montelbrouz, psypetitmonde, pyramidessoudan];

export const LOT_22: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
