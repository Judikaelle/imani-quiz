/**
 * Lot 08 des dessins — le quatrième pour les questions du CORPUS (24 novembre
 * 2026), sur le modèle des lots 05 à 07 : un fichier par dessin sous lot-08/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Des questions moyennes, cette fois, qu'on compte encore : les quinze titres
 * d'Agostini, les 94 éléments naturels dont 11 nés de la radioactivité, le
 * vol du grêlon parti de 27. Dessinés par des agents, regardés un à un sur
 * une planche, et à voir dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as baikaleau from "./lot-08/baikaleau";
import * as bioretine from "./lot-08/bioretine";
import * as bioserpent from "./lot-08/bioserpent";
import * as chimiec14 from "./lot-08/chimiec14";
import * as chimienaturels from "./lot-08/chimienaturels";
import * as ecopareto from "./lot-08/ecopareto";
import * as goncourtdix from "./lot-08/goncourtdix";
import * as mathdodeca from "./lot-08/mathdodeca";
import * as mathsyracuse from "./lot-08/mathsyracuse";
import * as motoagostini from "./lot-08/motoagostini";
import * as physboyle from "./lot-08/physboyle";
import * as rallyeloeb from "./lot-08/rallyeloeb";
import * as sportbrady from "./lot-08/sportbrady";
import * as tunnelgothard from "./lot-08/tunnelgothard";
import * as vivantdomaines from "./lot-08/vivantdomaines";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [baikaleau, bioretine, bioserpent, chimiec14, chimienaturels, ecopareto, goncourtdix, mathdodeca, mathsyracuse, motoagostini, physboyle, rallyeloeb, sportbrady, tunnelgothard, vivantdomaines];

export const LOT_08: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
