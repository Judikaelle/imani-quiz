/**
 * Lot 15 des dessins — le onzième pour les questions du CORPUS (26 novembre
 * 2026), sur le modèle des lots 05 à 14 : un fichier par dessin sous lot-15/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * La plume de Maât face au cœur sur la balance, les 104 pole positions de
 * Lewis Hamilton, l'électron qui est aussi une onde, l'interféromètre de
 * Michelson qui ne voit rien, cent carrés de cent personnes et leurs faux
 * positifs. Dessinés par des agents, regardés un à un sur une planche, et à
 * voir dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as biocalvin from "./lot-15/biocalvin";
import * as biocapillaire from "./lot-15/biocapillaire";
import * as biophotoeau from "./lot-15/biophotoeau";
import * as biosalivaires from "./lot-15/biosalivaires";
import * as chimieostwald from "./lot-15/chimieostwald";
import * as chimieoxydation from "./lot-15/chimieoxydation";
import * as chimieredox from "./lot-15/chimieredox";
import * as f1polesrecord from "./lot-15/f1polesrecord";
import * as keplerellipse from "./lot-15/keplerellipse";
import * as mathrsa from "./lot-15/mathrsa";
import * as mythomaat from "./lot-15/mythomaat";
import * as physiquebroglie from "./lot-15/physiquebroglie";
import * as physmichelson from "./lot-15/physmichelson";
import * as psytauxdebase from "./lot-15/psytauxdebase";
import * as tennisdjokovic from "./lot-15/tennisdjokovic";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [biocalvin, biocapillaire, biophotoeau, biosalivaires, chimieostwald, chimieoxydation, chimieredox, f1polesrecord, keplerellipse, mathrsa, mythomaat, physiquebroglie, physmichelson, psytauxdebase, tennisdjokovic];

export const LOT_15: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
