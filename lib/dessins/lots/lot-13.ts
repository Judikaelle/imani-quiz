/**
 * Lot 13 des dessins — le neuvième pour les questions du CORPUS (25 novembre
 * 2026), sur le modèle des lots 05 à 12 : un fichier par dessin sous lot-13/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Des lois qu'on voit à l'œuvre : Beer-Lambert (8 rayons, puis 4, 2, 1),
 * Gay-Lussac, Lenz, Henry, Wien ; la goutte de Millikan qui ne porte que des
 * multiples de e, le pendule du Panthéon, la variance en carrés qu'on compte.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir dans
 * Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as biodalton from "./lot-13/biodalton";
import * as bioethylene from "./lot-13/bioethylene";
import * as chimiebeer from "./lot-13/chimiebeer";
import * as chimiecondsolide from "./lot-13/chimiecondsolide";
import * as chimiemillikan from "./lot-13/chimiemillikan";
import * as gaylussacboites from "./lot-13/gaylussacboites";
import * as henrybouteilles from "./lot-13/henrybouteilles";
import * as meissnerchamp from "./lot-13/meissnerchamp";
import * as physfoucault from "./lot-13/physfoucault";
import * as physfraunhofer from "./lot-13/physfraunhofer";
import * as physlenz from "./lot-13/physlenz";
import * as physoersted from "./lot-13/physoersted";
import * as regressionnotes from "./lot-13/regressionnotes";
import * as statvariance from "./lot-13/statvariance";
import * as wienpic from "./lot-13/wienpic";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [biodalton, bioethylene, chimiebeer, chimiecondsolide, chimiemillikan, gaylussacboites, henrybouteilles, meissnerchamp, physfoucault, physfraunhofer, physlenz, physoersted, regressionnotes, statvariance, wienpic];

export const LOT_13: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
