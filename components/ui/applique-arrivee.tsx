"use client";

import { useEffect } from "react";
import { ATTRIBUT_ARRIVEE } from "@/lib/arrivee";
import { readArrivee, sAbonnerAuxReglages } from "@/lib/settings";

/**
 * Pose l'animation d'arrivée choisie sur <html>, et la suit quand elle
 * change dans Options.
 *
 * Le premier choix est posé plus tôt, par un script d'avant hydratation (voir
 * app/layout.tsx) : sans lui, la première arrivée de la page jouait le posé
 * par défaut avant que ce composant ait lu le réglage.
 */
export function AppliqueArrivee() {
  useEffect(() => {
    const poser = () => document.documentElement.setAttribute(ATTRIBUT_ARRIVEE, readArrivee());
    poser();
    return sAbonnerAuxReglages(poser);
  }, []);
  return null;
}
