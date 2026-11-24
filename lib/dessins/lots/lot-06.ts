/**
 * Lot 06 des dessins — le deuxième pour les questions du CORPUS (24 novembre
 * 2026), sur le modèle du lot 05 : un fichier par dessin sous lot-06/, chacun
 * relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Encore des questions faciles qu'on compte ou qu'on compare : les 253 paires
 * de 23 personnes, les deux tiers du CO₂, le ressort qui s'étire six fois
 * moins sur la Lune. Dessinés par des agents, regardés un à un sur une
 * planche, et à voir dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as drapeaugrece from "./lot-06/drapeaugrece";
import * as gazco2 from "./lot-06/gazco2";
import * as geomonaco from "./lot-06/geomonaco";
import * as hydrogeneun from "./lot-06/hydrogeneun";
import * as jeutetris from "./lot-06/jeutetris";
import * as massepoids from "./lot-06/massepoids";
import * as mathanniv from "./lot-06/mathanniv";
import * as mitosecopie from "./lot-06/mitosecopie";
import * as neutralisationsel from "./lot-06/neutralisationsel";
import * as notationsci from "./lot-06/notationsci";
import * as pascalsomme from "./lot-06/pascalsomme";
import * as phestomac from "./lot-06/phestomac";
import * as photosynthese6 from "./lot-06/photosynthese6";
import * as psydunning from "./lot-06/psydunning";
import * as varsoviereb from "./lot-06/varsoviereb";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [drapeaugrece, gazco2, geomonaco, hydrogeneun, jeutetris, massepoids, mathanniv, mitosecopie, neutralisationsel, notationsci, pascalsomme, phestomac, photosynthese6, psydunning, varsoviereb];

export const LOT_06: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
