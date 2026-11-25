/**
 * Lot 10 des dessins — le sixième pour les questions du CORPUS (25 novembre
 * 2026), sur le modèle des lots 05 à 09 : un fichier par dessin sous lot-10/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Le vivant, la physique, et quelques records : le marsupial qui naît à 12 %
 * de son développement, deux trous noirs de 36 et 29 masses solaires qui en
 * font 62, les cent centuries de Tendulkar. Dessinés par des agents, regardés
 * un à un sur une planche, et à voir dans Debug › Corpus, filtre « avec un
 * dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as aabachanson from "./lot-10/aabachanson";
import * as archimedeacier from "./lot-10/archimedeacier";
import * as cricketcent from "./lot-10/cricketcent";
import * as crococoeur from "./lot-10/crococoeur";
import * as curlingcanada from "./lot-10/curlingcanada";
import * as drepanofaucille from "./lot-10/drepanofaucille";
import * as entomodeuxtiers from "./lot-10/entomodeuxtiers";
import * as gammaplomb from "./lot-10/gammaplomb";
import * as glaceiceberg from "./lot-10/glaceiceberg";
import * as haberbosch from "./lot-10/haberbosch";
import * as marsupialnaissance from "./lot-10/marsupialnaissance";
import * as matricediag from "./lot-10/matricediag";
import * as metamorphosenymphe from "./lot-10/metamorphosenymphe";
import * as ondesligo from "./lot-10/ondesligo";
import * as ozonecfc from "./lot-10/ozonecfc";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [aabachanson, archimedeacier, cricketcent, crococoeur, curlingcanada, drepanofaucille, entomodeuxtiers, gammaplomb, glaceiceberg, haberbosch, marsupialnaissance, matricediag, metamorphosenymphe, ondesligo, ozonecfc];

export const LOT_10: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
