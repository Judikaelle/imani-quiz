"use client";

import { useEffect } from "react";
import { ATTRIBUTS, fondDe } from "@/lib/apparence";
import { readDecor, readFond, readTouche, sAbonnerAuxReglages } from "@/lib/settings";

/**
 * Pose le fond, la touche et le décor choisis sur <html>, et les suit quand
 * ils changent dans Options — le choix se voit à l'instant où on le fait.
 *
 * Le premier choix est posé plus tôt, par le script d'avant hydratation
 * (voir `scriptDApparence` dans lib/apparence.ts) : sans lui, chaque
 * chargement s'afficherait d'abord en bonbon nuit.
 */
export function AppliqueApparence() {
  useEffect(() => {
    const poser = () => {
      const h = document.documentElement;
      const fond = readFond();
      h.setAttribute(ATTRIBUTS.fond, fond);
      h.setAttribute(ATTRIBUTS.ton, fondDe(fond).clair ? "clair" : "sombre");
      h.setAttribute(ATTRIBUTS.touche, readTouche());
      h.setAttribute(ATTRIBUTS.decor, readDecor());
    };
    poser();
    return sAbonnerAuxReglages(poser);
  }, []);
  return null;
}
