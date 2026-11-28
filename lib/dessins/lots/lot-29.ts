/**
 * Lot 29 des dessins — le vingt-cinquième pour les questions du CORPUS, et le
 * premier pour des questions nouvelles (28 novembre 2026), sur le modèle des
 * lots 05 à 28 : un fichier par dessin sous lot-29/, chacun relié à sa
 * question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Les huit dessins des vingt premières questions NÉES DANS TRICKY QUIZ
 * (lib/corpus/nouvelles/2026-11-28-fiertes.json) : le drapeau arc-en-ciel de
 * huit bandes à six, le drapeau trans de Monica Helms, les quatre mariages
 * d'Amsterdam à minuit, Stonewall, la grâce de Turing, les fragments de
 * Sappho, l'orbite de Sally Ride, l'obélisque de la Concorde coiffé de rose.
 * Dessinés par des agents, regardés un à un sur une planche.
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as arcencielsixbandes from "./lot-29/arcencielsixbandes";
import * as mariageamsterdam from "./lot-29/mariageamsterdam";
import * as sapphofragments from "./lot-29/sapphofragments";
import * as sidaobelisque from "./lot-29/sidaobelisque";
import * as spatialsallyride from "./lot-29/spatialsallyride";
import * as stonewallnewyork from "./lot-29/stonewallnewyork";
import * as transhelms from "./lot-29/transhelms";
import * as turinggrace from "./lot-29/turinggrace";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [arcencielsixbandes, mariageamsterdam, sapphofragments, sidaobelisque, spatialsallyride, stonewallnewyork, transhelms, turinggrace];

export const LOT_29: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
