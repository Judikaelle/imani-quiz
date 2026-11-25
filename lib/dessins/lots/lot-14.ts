/**
 * Lot 14 des dessins — le dixième pour les questions du CORPUS (25 novembre
 * 2026), sur le modèle des lots 05 à 13 : un fichier par dessin sous lot-14/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Le carré de côté √π qu'aucun compas ne trace, les six personnes de Ramsey,
 * les étoiles de Vera Rubin qui tournent trop vite, la main d'Anna Bertha et
 * sa bague, la bactérie devenue mitochondrie. Dessinés par des agents,
 * regardés un à un sur une planche, et à voir dans Debug › Corpus, filtre
 * « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as bioarterepulmonaire from "./lot-14/bioarterepulmonaire";
import * as biocrispr from "./lot-14/biocrispr";
import * as bioendosymbiose from "./lot-14/bioendosymbiose";
import * as bioglycolyse from "./lot-14/bioglycolyse";
import * as chimiefluor from "./lot-14/chimiefluor";
import * as cosmoaccelere from "./lot-14/cosmoaccelere";
import * as cosmorubin from "./lot-14/cosmorubin";
import * as detecteurcharpak from "./lot-14/detecteurcharpak";
import * as ptolemeecordes from "./lot-14/ptolemeecordes";
import * as quadraturepi from "./lot-14/quadraturepi";
import * as ramseysix from "./lot-14/ramseysix";
import * as rayonsxmain from "./lot-14/rayonsxmain";
import * as sonfletcher from "./lot-14/sonfletcher";
import * as thermelezard from "./lot-14/thermelezard";
import * as tvidichotomie from "./lot-14/tvidichotomie";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [bioarterepulmonaire, biocrispr, bioendosymbiose, bioglycolyse, chimiefluor, cosmoaccelere, cosmorubin, detecteurcharpak, ptolemeecordes, quadraturepi, ramseysix, rayonsxmain, sonfletcher, thermelezard, tvidichotomie];

export const LOT_14: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
