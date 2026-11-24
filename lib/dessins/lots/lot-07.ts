/**
 * Lot 07 des dessins — le troisième pour les questions du CORPUS (24 novembre
 * 2026), sur le modèle des lots 05 et 06 : un fichier par dessin sous lot-07/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Encore des questions faciles qu'on compte ou qu'on compare : dix fuseaux
 * d'un seul tenant, vingt-trois moutons pour cinq personnes, l'année de
 * Mercure et sa journée deux fois plus longue. Dessinés par des agents,
 * regardés un à un sur une planche, et à voir dans Debug › Corpus, filtre
 * « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as adnhelice from "./lot-07/adnhelice";
import * as drapeauchine from "./lot-07/drapeauchine";
import * as drapeautcheque from "./lot-07/drapeautcheque";
import * as eautroisetats from "./lot-07/eautroisetats";
import * as fuseauxrussie from "./lot-07/fuseauxrussie";
import * as homerunbases from "./lot-07/homerunbases";
import * as isotopecarbone from "./lot-07/isotopecarbone";
import * as mareelune from "./lot-07/mareelune";
import * as mathdivision from "./lot-07/mathdivision";
import * as mathregulier from "./lot-07/mathregulier";
import * as mercureannee from "./lot-07/mercureannee";
import * as moutonsnz from "./lot-07/moutonsnz";
import * as sonarecho from "./lot-07/sonarecho";
import * as sportcurling from "./lot-07/sportcurling";
import * as zeroabsolu from "./lot-07/zeroabsolu";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [adnhelice, drapeauchine, drapeautcheque, eautroisetats, fuseauxrussie, homerunbases, isotopecarbone, mareelune, mathdivision, mathregulier, mercureannee, moutonsnz, sonarecho, sportcurling, zeroabsolu];

export const LOT_07: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
