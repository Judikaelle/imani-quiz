/**
 * Lot 23 des dessins — le dix-neuvième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 22 : un fichier par dessin sous lot-23/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * La courbe de l'éléphant, le kula des îles Trobriand, Java et ses 56 %
 * d'habitants sur 7 % du territoire, la frontière Canada–États-Unis, le
 * détroit de Béring entre deux caps.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as anthropokula from "./lot-23/anthropokula";
import * as autricheacre from "./lot-23/autricheacre";
import * as bangladensite from "./lot-23/bangladensite";
import * as beringdetroit from "./lot-23/beringdetroit";
import * as cloudserveurs from "./lot-23/cloudserveurs";
import * as drapeauroyaumeuni from "./lot-23/drapeauroyaumeuni";
import * as drapeauturquie from "./lot-23/drapeauturquie";
import * as ecoelephant from "./lot-23/ecoelephant";
import * as fleuvemissouri from "./lot-23/fleuvemissouri";
import * as geobresiltropiques from "./lot-23/geobresiltropiques";
import * as geodanube from "./lot-23/geodanube";
import * as geofrontierecanada from "./lot-23/geofrontierecanada";
import * as geojava from "./lot-23/geojava";
import * as geomalte from "./lot-23/geomalte";
import * as littoralcanada from "./lot-23/littoralcanada";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [anthropokula, autricheacre, bangladensite, beringdetroit, cloudserveurs, drapeauroyaumeuni, drapeauturquie, ecoelephant, fleuvemissouri, geobresiltropiques, geodanube, geofrontierecanada, geojava, geomalte, littoralcanada];

export const LOT_23: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
