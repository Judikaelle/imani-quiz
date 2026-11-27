/**
 * Lot 24 des dessins — le vingtième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 23 : un fichier par dessin sous lot-24/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * La fosse Calypso à 5 100 m, le lac Tchad qui a perdu plus de 90 % de son
 * eau, les quatorze voisins de la Chine, le bail de Hong Kong en 99 points,
 * le Bosphore entre l'Europe et l'Asie.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as altilapaz from "./lot-24/altilapaz";
import * as baffinespagne from "./lot-24/baffinespagne";
import * as bosphoreistanbul from "./lot-24/bosphoreistanbul";
import * as chinevoisins from "./lot-24/chinevoisins";
import * as detroitgibraltar from "./lot-24/detroitgibraltar";
import * as drapeauethiopie from "./lot-24/drapeauethiopie";
import * as drapeaukenya from "./lot-24/drapeaukenya";
import * as drapeaupologne from "./lot-24/drapeaupologne";
import * as geoarabie from "./lot-24/geoarabie";
import * as geomexico from "./lot-24/geomexico";
import * as geotamise from "./lot-24/geotamise";
import * as hongkongbail from "./lot-24/hongkongbail";
import * as lactchad from "./lot-24/lactchad";
import * as mercalypso from "./lot-24/mercalypso";
import * as quitopichincha from "./lot-24/quitopichincha";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [altilapaz, baffinespagne, bosphoreistanbul, chinevoisins, detroitgibraltar, drapeauethiopie, drapeaukenya, drapeaupologne, geoarabie, geomexico, geotamise, hongkongbail, lactchad, mercalypso, quitopichincha];

export const LOT_24: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
