/**
 * Lot 16 des dessins — le douzième pour les questions du CORPUS (26 novembre
 * 2026), sur le modèle des lots 05 à 15 : un fichier par dessin sous lot-16/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Le paradoxe de Simpson sur les calculs rénaux, le tablier du pont de
 * Huajiang à 625 m au-dessus de la rivière, la coupole de Brunelleschi qui
 * monte anneau par anneau, le rideau des chutes Victoria à l'échelle, et la
 * pellicule d'un plan-séquence d'un seul tenant. Dessinés par des agents,
 * regardés un à un sur une planche, et à voir dans Debug › Corpus, filtre
 * « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as analysebolzano from "./lot-16/analysebolzano";
import * as artcoupole from "./lot-16/artcoupole";
import * as biotransfert from "./lot-16/biotransfert";
import * as bioveineporte from "./lot-16/bioveineporte";
import * as chimiedalton from "./lot-16/chimiedalton";
import * as chutesvictoria from "./lot-16/chutesvictoria";
import * as cinemaplanseq from "./lot-16/cinemaplanseq";
import * as cinemascopefox from "./lot-16/cinemascopefox";
import * as coliseran from "./lot-16/coliseran";
import * as esportti10 from "./lot-16/esportti10";
import * as murailleming from "./lot-16/murailleming";
import * as pluiemawsynram from "./lot-16/pluiemawsynram";
import * as ponthuajiang from "./lot-16/ponthuajiang";
import * as psychomacro from "./lot-16/psychomacro";
import * as statsimpson from "./lot-16/statsimpson";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [analysebolzano, artcoupole, biotransfert, bioveineporte, chimiedalton, chutesvictoria, cinemaplanseq, cinemascopefox, coliseran, esportti10, murailleming, pluiemawsynram, ponthuajiang, psychomacro, statsimpson];

export const LOT_16: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
