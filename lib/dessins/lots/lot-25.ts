/**
 * Lot 25 des dessins — le vingt et unième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 24 : un fichier par dessin sous lot-25/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * La route de Vasco de Gama autour de l'Afrique, le détour que le canal de
 * Suez épargne, le Royaume-Uni et ses quatre nations, le mur d'Hadrien, les
 * soixante-quinze volcans de l'Indonésie.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as gamaepices from "./lot-25/gamaepices";
import * as gamalusiades from "./lot-25/gamalusiades";
import * as golfebengale from "./lot-25/golfebengale";
import * as guineefrontiere from "./lot-25/guineefrontiere";
import * as indoarchipel from "./lot-25/indoarchipel";
import * as indovolcans from "./lot-25/indovolcans";
import * as marconipoldhu from "./lot-25/marconipoldhu";
import * as merjaponest from "./lot-25/merjaponest";
import * as murhadrien from "./lot-25/murhadrien";
import * as normandieplages from "./lot-25/normandieplages";
import * as panamahorn from "./lot-25/panamahorn";
import * as royaumecapitales from "./lot-25/royaumecapitales";
import * as royaumenations from "./lot-25/royaumenations";
import * as suezdetour from "./lot-25/suezdetour";
import * as sykespicotligne from "./lot-25/sykespicotligne";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [gamaepices, gamalusiades, golfebengale, guineefrontiere, indoarchipel, indovolcans, marconipoldhu, merjaponest, murhadrien, normandieplages, panamahorn, royaumecapitales, royaumenations, suezdetour, sykespicotligne];

export const LOT_25: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
