"use client";

import { useSyncExternalStore } from "react";
import { sAbonnerAuxReglages } from "@/lib/settings";

/**
 * Un réglage d'appareil, lu sans casser l'hydratation.
 *
 * Le piège, et il était bien là : `useState(readMusicVolume)` lit le stockage
 * au premier rendu. Sur le serveur, ce stockage n'existe pas et la valeur par
 * défaut sort ; dans le navigateur, la valeur enregistrée sort. React compare
 * les deux rendus, ne les reconnaît pas, et lève une erreur d'hydratation —
 * « 100 % » côté serveur contre « 0 % » côté navigateur, sur l'écran Options
 * de quiconque avait touché au volume. C'est le journal des erreurs tout neuf
 * qui l'a remonté, dès la première exécution des parcours.
 *
 * `useSyncExternalStore` est fait pour ça : il rend l'instantané *serveur* au
 * premier passage, celui du navigateur ensuite, et React sait que la
 * différence est voulue. L'écriture, elle, prévient tous les abonnés — l'écran
 * Options écrit et affiche le même réglage à la même seconde.
 */
export function useReglage<T>(lire: () => T, parDefaut: T): T {
  return useSyncExternalStore(sAbonnerAuxReglages, lire, () => parDefaut);
}
