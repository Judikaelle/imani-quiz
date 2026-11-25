/**
 * Lot 11 des dessins — le septième pour les questions du CORPUS (25 novembre
 * 2026), sur le modèle des lots 05 à 10 : un fichier par dessin sous lot-11/,
 * chacun relié à sa question par son identifiant dans lib/dessins/corpus.ts.
 *
 * Des théorèmes de géométrie qu'on voit se vérifier (Varignon, Viviani, Pick,
 * Napoléon, Morley), des ondes et de la lumière, deux règles de musique et
 * deux d'abeilles. Dessinés par des agents, regardés un à un sur une planche,
 * et à voir dans Debug › Corpus, filtre « avec un dessin ».
 */

import type { Dessin, Vie, VieDeTexte } from "@/lib/dessins/pinceaux";
import type { LotDeDessins } from "@/lib/dessins/catalogue";
import * as abeilledanse from "./lot-11/abeilledanse";
import * as abeillesexe from "./lot-11/abeillesexe";
import * as adnokazaki from "./lot-11/adnokazaki";
import * as chimiefullerene from "./lot-11/chimiefullerene";
import * as geomorley from "./lot-11/geomorley";
import * as geonapoleon from "./lot-11/geonapoleon";
import * as geopick from "./lot-11/geopick";
import * as geovarignon from "./lot-11/geovarignon";
import * as geoviviani from "./lot-11/geoviviani";
import * as musiqueaccords from "./lot-11/musiqueaccords";
import * as musiquesyncope from "./lot-11/musiquesyncope";
import * as ondedoppler from "./lot-11/ondedoppler";
import * as ondesantibruit from "./lot-11/ondesantibruit";
import * as opticmalus from "./lot-11/opticmalus";
import * as optiquefermat from "./lot-11/optiquefermat";

const MODULES: ReadonlyArray<{ nom: string; dessin: Dessin; vie: Vie }> = [abeilledanse, abeillesexe, adnokazaki, chimiefullerene, geomorley, geonapoleon, geopick, geovarignon, geoviviani, musiqueaccords, musiquesyncope, ondedoppler, ondesantibruit, opticmalus, optiquefermat];

export const LOT_11: LotDeDessins = {
  DESSINS: Object.fromEntries(MODULES.map((m) => [m.nom, m.dessin])),
  VIES: Object.fromEntries(MODULES.map((m) => [m.nom, m.vie])),
  VIES_TEXTE: {} as Record<string, VieDeTexte>,
  QUESTIONS: [],
};
