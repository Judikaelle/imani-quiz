/**
 * Lot 17 des dessins — le treizième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 16 : un fichier par dessin sous lot-17/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Le chat de Schrödinger dans sa boîte, le phasme qu'on prend pour une
 * brindille, Berlin-Ouest refermé par 155 km de mur, Jupiter qui fait pencher
 * la balance face aux sept autres planètes, le Vésuve au-dessus de Pompéi.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as archiogive from "./lot-17/archiogive";
import * as astrojupiter from "./lot-17/astrojupiter";
import * as berlinilot from "./lot-17/berlinilot";
import * as biophasme from "./lot-17/biophasme";
import * as cerveauhypo from "./lot-17/cerveauhypo";
import * as chimiealambic from "./lot-17/chimiealambic";
import * as cinemafondu from "./lot-17/cinemafondu";
import * as decochrysler from "./lot-17/decochrysler";
import * as geotoba from "./lot-17/geotoba";
import * as gravinappe from "./lot-17/gravinappe";
import * as psychobougie from "./lot-17/psychobougie";
import * as quantiquechat from "./lot-17/quantiquechat";
import * as quantiquenuage from "./lot-17/quantiquenuage";
import * as vesuvecendres from "./lot-17/vesuvecendres";
import * as webresponsive from "./lot-17/webresponsive";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [archiogive, astrojupiter, berlinilot, biophasme, cerveauhypo, chimiealambic, cinemafondu, decochrysler, geotoba, gravinappe, psychobougie, quantiquechat, quantiquenuage, vesuvecendres, webresponsive];

export const LOT_17: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
