/**
 * Lot 12 des dessins — le huitième pour les questions du CORPUS (25 novembre
 * 2026), sur le modèle des lots 05 à 11 : un fichier par dessin sous lot-12/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * L'atome de Thomson puis celui de Rutherford, la lumière qui diffracte,
 * interfère, arrache des électrons ou reste piégée dans le verre, la presse
 * de Pascal, le cœur de fer des étoiles, et deux leçons d'harmonie.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir dans
 * Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as atomethomson from "./lot-12/atomethomson";
import * as biocleserrure from "./lot-12/biocleserrure";
import * as chimieionique from "./lot-12/chimieionique";
import * as chimierutherford from "./lot-12/chimierutherford";
import * as fusionfer from "./lot-12/fusionfer";
import * as geosemblables from "./lot-12/geosemblables";
import * as mathstopologie from "./lot-12/mathstopologie";
import * as musiqueaugmentation from "./lot-12/musiqueaugmentation";
import * as musiquerenversement from "./lot-12/musiquerenversement";
import * as ondediffraction from "./lot-12/ondediffraction";
import * as optiquereflexion from "./lot-12/optiquereflexion";
import * as photoeinstein from "./lot-12/photoeinstein";
import * as physiquebernoulli from "./lot-12/physiquebernoulli";
import * as physiqueyoung from "./lot-12/physiqueyoung";
import * as physpascal from "./lot-12/physpascal";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [atomethomson, biocleserrure, chimieionique, chimierutherford, fusionfer, geosemblables, mathstopologie, musiqueaugmentation, musiquerenversement, ondediffraction, optiquereflexion, photoeinstein, physiquebernoulli, physiqueyoung, physpascal];

export const LOT_12: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
