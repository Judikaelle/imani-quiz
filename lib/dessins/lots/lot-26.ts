/**
 * Lot 26 des dessins — le vingt-deuxième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 25 : un fichier par dessin sous lot-26/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Un Africain sur sept au Nigeria, les six routes qui partent de Madrid,
 * Berne entre Zurich et Genève, le soleil de minuit sur la Norvège, et
 * Kaliningrad coupée de la Russie.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as algeriesoudan from "./lot-26/algeriesoudan";
import * as baltiquekaliningrad from "./lot-26/baltiquekaliningrad";
import * as congoforetsixpays from "./lot-26/congoforetsixpays";
import * as congokinshasa from "./lot-26/congokinshasa";
import * as espagnemadrid from "./lot-26/espagnemadrid";
import * as estonietallinn from "./lot-26/estonietallinn";
import * as jutlanddanemark from "./lot-26/jutlanddanemark";
import * as lettonieriga from "./lot-26/lettonieriga";
import * as merionienne from "./lot-26/merionienne";
import * as nigeriaabuja from "./lot-26/nigeriaabuja";
import * as nigeriaunsursept from "./lot-26/nigeriaunsursept";
import * as scandinaviesuede from "./lot-26/scandinaviesuede";
import * as slovaquiebratislava from "./lot-26/slovaquiebratislava";
import * as soleilminuitnorvege from "./lot-26/soleilminuitnorvege";
import * as suisseberne from "./lot-26/suisseberne";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [algeriesoudan, baltiquekaliningrad, congoforetsixpays, congokinshasa, espagnemadrid, estonietallinn, jutlanddanemark, lettonieriga, merionienne, nigeriaabuja, nigeriaunsursept, scandinaviesuede, slovaquiebratislava, soleilminuitnorvege, suisseberne];

export const LOT_26: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
