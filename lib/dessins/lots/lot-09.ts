/**
 * Lot 09 des dessins — le cinquième pour les questions du CORPUS (25 novembre
 * 2026), sur le modèle des lots 05 à 08 : un fichier par dessin sous lot-09/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Des questions moyennes et expertes : la bande étroite du pH sanguin sous la
 * loupe, les deux tiers de Monty Hall, 8 et 9 seules puissances consécutives,
 * les cinq partitions de trois éléments. Dessinés par des agents, regardés un
 * à un sur une planche, et à voir dans Debug › Corpus, filtre « avec un
 * dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as bellpartitions from "./lot-09/bellpartitions";
import * as bioarthropodes from "./lot-09/bioarthropodes";
import * as biogrenouille from "./lot-09/biogrenouille";
import * as catalanhuitneuf from "./lot-09/catalanhuitneuf";
import * as chimieazote from "./lot-09/chimieazote";
import * as chimiebrome from "./lot-09/chimiebrome";
import * as fusionhelium from "./lot-09/fusionhelium";
import * as keplerorange from "./lot-09/keplerorange";
import * as luneganymede from "./lot-09/luneganymede";
import * as musiquesixhuit from "./lot-09/musiquesixhuit";
import * as phsangetroit from "./lot-09/phsangetroit";
import * as probamonty from "./lot-09/probamonty";
import * as quarksix from "./lot-09/quarksix";
import * as tclgalton from "./lot-09/tclgalton";
import * as uraniumdose from "./lot-09/uraniumdose";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [bellpartitions, bioarthropodes, biogrenouille, catalanhuitneuf, chimieazote, chimiebrome, fusionhelium, keplerorange, luneganymede, musiquesixhuit, phsangetroit, probamonty, quarksix, tclgalton, uraniumdose];

export const LOT_09: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
