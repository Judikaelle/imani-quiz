"use client";

import { useEffect } from "react";
import { rangerLaPlanche } from "@/lib/stickers/planche";

/**
 * Vide la planche des stickers en arrivant au menu — voir `rangerLaPlanche`.
 *
 * Posé dans la mise en page des écrans du menu, qui ne se remonte qu'en y
 * entrant depuis ailleurs : d'une partie, d'un classement. Passer d'un écran
 * du menu à l'autre ne la relance pas.
 */
export function RangeLaPlanche() {
  useEffect(() => rangerLaPlanche(), []);
  return null;
}
