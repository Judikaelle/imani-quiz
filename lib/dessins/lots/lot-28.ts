/**
 * Lot 28 des dessins — le vingt-quatrième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 27 : un fichier par dessin sous lot-28/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Le Mékong et ses six pays, Chongqing aussi vaste que l'Autriche, l'Outback
 * vide au milieu de l'Australie, la bande de la Gambie dans le Sénégal, la
 * dorsale qui écarte l'Atlantique. Le dernier lot du corpus.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as atlantiquedorsale from "./lot-28/atlantiquedorsale";
import * as australieoutback from "./lot-28/australieoutback";
import * as banjulgambie from "./lot-28/banjulgambie";
import * as canariesteide from "./lot-28/canariesteide";
import * as chongqingautriche from "./lot-28/chongqingautriche";
import * as ethiopieerythree from "./lot-28/ethiopieerythree";
import * as g20egypte from "./lot-28/g20egypte";
import * as kalaharisavane from "./lot-28/kalaharisavane";
import * as kenyamont from "./lot-28/kenyamont";
import * as legnanoligue from "./lot-28/legnanoligue";
import * as mekongsixpays from "./lot-28/mekongsixpays";
import * as siciledetroit from "./lot-28/siciledetroit";
import * as tchadsansmer from "./lot-28/tchadsansmer";
import * as vietnamhanoi from "./lot-28/vietnamhanoi";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [atlantiquedorsale, australieoutback, banjulgambie, canariesteide, chongqingautriche, ethiopieerythree, g20egypte, kalaharisavane, kenyamont, legnanoligue, mekongsixpays, siciledetroit, tchadsansmer, vietnamhanoi];

export const LOT_28: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
