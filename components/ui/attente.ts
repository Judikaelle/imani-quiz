"use client";

import { useEffect, useState } from "react";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { finDeLAttente, reprendLAttente, VOILE_DE_SORTIE } from "@/lib/chargement";

/**
 * Les horloges partagées de l'attente et du décor, et le voile qui ferme une
 * attente — la part qui touche au navigateur. Ce qui décide vit dans
 * lib/chargement.ts, et se teste là-bas.
 *
 * ---------------------------------------------------------------------------
 * UNE HORLOGE, ET NON UNE ANIMATION PAR ÉLÉMENT
 * ---------------------------------------------------------------------------
 * Une animation CSS part quand son élément est posé. Deux écrans d'attente qui
 * se relaient, deux décors qui se succèdent d'une route à l'autre : chacun
 * repartait de zéro, et c'est ce qui se voyait. Le remède tient en une ligne
 * de l'API des animations : on donne à toutes la MÊME date de départ
 * (`startTime`), celle du premier élément de la lignée. Le suivant reprend
 * alors exactement où le précédent en était, lettre pour lettre, tache pour
 * tache. Les retards propres à chaque lettre restent les leurs : ils se
 * comptent depuis ce départ commun.
 */

function horlogeDuDocument(): number {
  const t = document.timeline.currentTime;
  return typeof t === "number" ? t : performance.now();
}

/** La date de départ déjà prise par l'une des animations, s'il y en a une. */
function departPris(animations: readonly Animation[]): number | null {
  for (const a of animations) if (typeof a.startTime === "number") return a.startTime;
  return null;
}

function aligner(animations: readonly Animation[], depart: number) {
  for (const a of animations) a.startTime = depart;
}

// L'attente en cours, pour toute la page. Un module et non un contexte : les
// écrans d'attente vivent dans des arbres différents — le chargement de la
// route et celui de la page ne se connaissent pas.
let montes = 0;
let departDeLAttente: number | null = null;
let finPrecedente: number | null = null;

/**
 * Inscrit un écran d'attente, et le cale sur l'attente en cours s'il la
 * reprend. Rend de quoi le désinscrire.
 */
export function rejoindreLAttente(el: HTMLElement): () => void {
  const animations = el.getAnimations({ subtree: true });
  if (departDeLAttente === null || !reprendLAttente({ montes, finPrecedenteMs: finPrecedente, maintenantMs: performance.now() })) {
    // Une nouvelle attente : elle part de ce premier élément — posé par le
    // serveur, il court peut-être déjà, et on ne le fait pas sauter.
    departDeLAttente = departPris(animations) ?? horlogeDuDocument();
  }
  aligner(animations, departDeLAttente);
  montes++;
  return () => {
    montes--;
    if (montes === 0) finPrecedente = performance.now();
  };
}

/** Depuis combien de temps l'attente en cours dure, ou zéro s'il n'y en a pas. */
export function dureeDeLAttente(): number {
  return departDeLAttente === null ? 0 : Math.max(0, horlogeDuDocument() - departDeLAttente);
}

// Le décor : une seule lignée pour toute la visite, qui part avec le premier.
let departDuDecor: number | null = null;

/** Cale les animations du décor sur celles du premier décor posé dans la page. */
export function alignerLeDecor(el: HTMLElement) {
  const animations = el.getAnimations({ subtree: true });
  if (animations.length === 0) return;
  departDuDecor ??= departPris(animations) ?? horlogeDuDocument();
  aligner(animations, departDuDecor);
}

const DOUX = "cubic-bezier(0.45, 0, 0.25, 1)";

/**
 * Le voile latéral qui ferme une attente : il entre par la gauche, couvre tout
 * l'écran, appelle `quandCouvert` au milieu de son temps tenu — c'est là que
 * l'écran change, dessous —, puis sort par la droite et se retire de lui-même.
 *
 * Posé hors de React, directement sur `<body>` : il doit survivre au
 * changement d'écran qu'il couvre, et aucun des deux écrans n'est son parent.
 * Rend de quoi l'annuler tant qu'il n'a pas encore couvert ; une fois l'écran
 * changé dessous, il finit sa course quoi qu'il arrive — le retirer d'un coup
 * serait la coupe franche qu'il vient remplacer.
 */
export function jouerLeVoileDeSortie(quandCouvert: () => void): () => void {
  const { couvreMs, tientMs, decouvreMs } = VOILE_DE_SORTIE;
  const total = couvreMs + tientMs + decouvreMs;
  const voile = document.createElement("div");
  voile.className = "voile-de-sortie";
  voile.setAttribute("aria-hidden", "true");
  voile.dataset.voileDeSortie = "";
  document.body.append(voile);
  const retirer = () => voile.remove();
  voile
    .animate(
      [
        { translate: "-112% 0", offset: 0, easing: DOUX },
        { translate: "0 0", offset: couvreMs / total },
        { translate: "0 0", offset: (couvreMs + tientMs) / total, easing: DOUX },
        { translate: "112% 0", offset: 1 },
      ],
      { duration: total, fill: "both" },
    )
    .finished.then(retirer, retirer);
  let couvert = false;
  const minuteur = window.setTimeout(() => {
    couvert = true;
    quandCouvert();
  }, couvreMs + tientMs / 2);
  return () => {
    window.clearTimeout(minuteur);
    if (!couvert) retirer();
  };
}

/**
 * L'écran est-il prêt à se montrer ?
 *
 * `pret` dit que les données sont là. Si l'attente s'est vue, l'écran ne se
 * montre qu'une fois le voile de sortie posé dessus ; sinon, aussitôt. Tant
 * que ce crochet rend faux, l'appelant garde son écran d'attente.
 */
export function useFinDeChargement(pret: boolean): boolean {
  const [leve, setLeve] = useState(pret);
  // Revenir en attente referme aussitôt : le voile ne sert qu'à en sortir.
  const [pretAvant, setPretAvant] = useState(pret);
  if (pret !== pretAvant) {
    setPretAvant(pret);
    if (!pret) setLeve(false);
  }

  useEffect(() => {
    if (!pret || leve) return;
    if (finDeLAttente(dureeDeLAttente(), reducedMotion()) === "coupe") {
      const id = window.setTimeout(() => setLeve(true), 0);
      return () => window.clearTimeout(id);
    }
    return jouerLeVoileDeSortie(() => setLeve(true));
  }, [pret, leve]);

  return pret && leve;
}
