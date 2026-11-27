/**
 * Lot 19 des dessins — le quinzième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 18 : un fichier par dessin sous lot-19/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Andromède à 2,5 millions d'années-lumière, les cinq solides de Platon, le
 * serpent d'ombre de Chichén Itzá, la particule alpha qui rebondit sur la
 * feuille d'or, le plan du métro de Londres redressé par Harry Beck.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as astroandromede from "./lot-19/astroandromede";
import * as baseballlosange from "./lot-19/baseballlosange";
import * as chimiebullesbiere from "./lot-19/chimiebullesbiere";
import * as ecoinstitutions from "./lot-19/ecoinstitutions";
import * as forcenewton from "./lot-19/forcenewton";
import * as hannibalalpes from "./lot-19/hannibalalpes";
import * as histokheops from "./lot-19/histokheops";
import * as mathplaton from "./lot-19/mathplaton";
import * as mayakukulkan from "./lot-19/mayakukulkan";
import * as metrobeck from "./lot-19/metrobeck";
import * as moscoviciminorite from "./lot-19/moscoviciminorite";
import * as ohmcircuit from "./lot-19/ohmcircuit";
import * as pluieacide from "./lot-19/pluieacide";
import * as psycorrelation from "./lot-19/psycorrelation";
import * as rutherfordecran from "./lot-19/rutherfordecran";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [astroandromede, baseballlosange, chimiebullesbiere, ecoinstitutions, forcenewton, hannibalalpes, histokheops, mathplaton, mayakukulkan, metrobeck, moscoviciminorite, ohmcircuit, pluieacide, psycorrelation, rutherfordecran];

export const LOT_19: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
