/**
 * Lot 20 des dessins — le seizième pour les questions du CORPUS (27 novembre
 * 2026), sur le modèle des lots 05 à 19 : un fichier par dessin sous lot-20/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Andy Serkis et ses marqueurs sous Gollum, la Grande Muraille entière à
 * 21 196 km, le lac Volta sur 3,6 % du Ghana, l'effet du témoin, le
 * vitrail entre deux piles gothiques.
 * Dessinés par des agents, regardés un à un sur une planche, et à voir
 * dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as biofoie from "./lot-20/biofoie";
import * as biomitochondrie from "./lot-20/biomitochondrie";
import * as cinemaserkis from "./lot-20/cinemaserkis";
import * as diabetebeta from "./lot-20/diabetebeta";
import * as gothiquevitrail from "./lot-20/gothiquevitrail";
import * as infoclientserveur from "./lot-20/infoclientserveur";
import * as murailletotale from "./lot-20/murailletotale";
import * as physheisenberg from "./lot-20/physheisenberg";
import * as physiquecourbure from "./lot-20/physiquecourbure";
import * as psytemoin from "./lot-20/psytemoin";
import * as sportluge from "./lot-20/sportluge";
import * as tendonbiceps from "./lot-20/tendonbiceps";
import * as vaccinmemoire from "./lot-20/vaccinmemoire";
import * as voltaghana from "./lot-20/voltaghana";
import * as webclientserveur from "./lot-20/webclientserveur";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [biofoie, biomitochondrie, cinemaserkis, diabetebeta, gothiquevitrail, infoclientserveur, murailletotale, physheisenberg, physiquecourbure, psytemoin, sportluge, tendonbiceps, vaccinmemoire, voltaghana, webclientserveur];

export const LOT_20: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
