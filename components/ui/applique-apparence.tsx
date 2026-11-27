"use client";

import { useEffect } from "react";
import { forcerLeMouvementReduit } from "@/lib/a11y/mouvement";
import { ATTRIBUTS, fondDe, POLICE_LISIBLE } from "@/lib/apparence";
import {
  readDecor,
  readFond,
  readMouvementReduit,
  readPoliceLisible,
  readTailleDeTexte,
  readTouche,
  sAbonnerAuxReglages,
} from "@/lib/settings";

/**
 * Pose le fond, la touche, le décor, la taille du texte, la police très
 * lisible et le mouvement réduit choisis sur <html>, et les suit quand ils changent dans Options — le
 * choix se voit à l'instant où on le fait.
 *
 * Le premier choix est posé plus tôt, par le script d'avant hydratation
 * (voir `scriptDApparence` dans lib/apparence.ts) : sans lui, chaque
 * chargement s'afficherait d'abord en bonbon nuit.
 *
 * Le mouvement réduit agit aussi sur les feuilles de style
 * (`forcerLeMouvementReduit`) : à leur arrivée, puis à chaque feuille qui
 * s'ajoute — une page peut en apporter une en route.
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
      const taille = readTailleDeTexte();
      if (taille === 100) h.removeAttribute(ATTRIBUTS.texte);
      else h.setAttribute(ATTRIBUTS.texte, String(taille));
      if (readPoliceLisible()) h.setAttribute(ATTRIBUTS.police, POLICE_LISIBLE.valeur);
      else h.removeAttribute(ATTRIBUTS.police);
      const reduit = readMouvementReduit();
      if (reduit) h.setAttribute(ATTRIBUTS.mouvement, "reduit");
      else h.removeAttribute(ATTRIBUTS.mouvement);
      forcerLeMouvementReduit(document.styleSheets, reduit);
    };
    poser();
    const desabonner = sAbonnerAuxReglages(poser);
    // Une feuille arrivée après coup — la page suivante, ou une feuille
    // encore en chargement au premier passage.
    const surveillance = new MutationObserver(() => forcerLeMouvementReduit(document.styleSheets, readMouvementReduit()));
    surveillance.observe(document.head, { childList: true });
    const auChargement = () => forcerLeMouvementReduit(document.styleSheets, readMouvementReduit());
    window.addEventListener("load", auChargement);
    return () => {
      desabonner();
      surveillance.disconnect();
      window.removeEventListener("load", auChargement);
    };
  }, []);
  return null;
}
