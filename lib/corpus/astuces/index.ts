import type { AstuceRendue } from "../lots";
import lot01 from "./lot-01.json";
import lot02 from "./lot-02.json";
import lot03 from "./lot-03.json";
import lot04 from "./lot-04.json";
import lot05 from "./lot-05.json";
import lot06 from "./lot-06.json";
import lot07 from "./lot-07.json";
import lot08 from "./lot-08.json";
import lot09 from "./lot-09.json";

/**
 * Les lots d'astuces rendus, tels que Debug › Astuces et le script
 * d'application les lisent.
 *
 * Un lot rendu s'ajoute ici en même temps que son fichier :
 * `astuces.test.ts` refuse un `lot-NN.json` qui n'y serait pas, sans quoi il
 * attendrait une relecture que personne ne pourrait faire.
 */
export interface LotDAstuces {
  numero: number;
  /** Qui l'a écrit — la relecture ne cherche pas la même chose chez une personne et chez des agents. */
  auteur: string;
  entrees: readonly AstuceRendue[];
}

export const LOTS_D_ASTUCES: readonly LotDAstuces[] = [
  { numero: 1, auteur: "Tony", entrees: lot01 as AstuceRendue[] },
  { numero: 2, auteur: "Pierre, avec des agents", entrees: lot02 as AstuceRendue[] },
  { numero: 3, auteur: "Pierre, avec des agents", entrees: lot03 as AstuceRendue[] },
  { numero: 4, auteur: "Pierre, avec des agents", entrees: lot04 as AstuceRendue[] },
  { numero: 5, auteur: "Pierre, avec des agents", entrees: lot05 as AstuceRendue[] },
  { numero: 6, auteur: "Pierre, avec des agents", entrees: lot06 as AstuceRendue[] },
  { numero: 7, auteur: "Pierre, avec des agents", entrees: lot07 as AstuceRendue[] },
  { numero: 8, auteur: "Pierre, avec des agents", entrees: lot08 as AstuceRendue[] },
  { numero: 9, auteur: "Pierre, avec des agents", entrees: lot09 as AstuceRendue[] },
];

export function lotDAstuces(numero: number): LotDAstuces | undefined {
  return LOTS_D_ASTUCES.find((l) => l.numero === numero);
}
