/**
 * Lot 21 des dessins — le dix-septième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 20 : un fichier par dessin sous lot-21/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Le mouvement contraire de deux voix, Reykjavik sur le parallèle de Nuuk,
 * l'Ukraine que la France ne couvre pas, le Mont-Saint-Michel et ses 15 m
 * de marée, le Lesotho enclavé dans l'Afrique du Sud.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as arabiefrontieres from "./lot-21/arabiefrontieres";
import * as fosseportorico from "./lot-21/fosseportorico";
import * as geog20pologne from "./lot-21/geog20pologne";
import * as geohispaniola from "./lot-21/geohispaniola";
import * as geokazakhstan from "./lot-21/geokazakhstan";
import * as geomontmichel from "./lot-21/geomontmichel";
import * as geonil from "./lot-21/geonil";
import * as georeykjavik from "./lot-21/georeykjavik";
import * as geoukraine from "./lot-21/geoukraine";
import * as geowellington from "./lot-21/geowellington";
import * as ilemanitoulin from "./lot-21/ilemanitoulin";
import * as lesothoenclave from "./lot-21/lesothoenclave";
import * as mathdescartes from "./lot-21/mathdescartes";
import * as mexicotexcoco from "./lot-21/mexicotexcoco";
import * as musiquecontraire from "./lot-21/musiquecontraire";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [arabiefrontieres, fosseportorico, geog20pologne, geohispaniola, geokazakhstan, geomontmichel, geonil, georeykjavik, geoukraine, geowellington, ilemanitoulin, lesothoenclave, mathdescartes, mexicotexcoco, musiquecontraire];

export const LOT_21: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
