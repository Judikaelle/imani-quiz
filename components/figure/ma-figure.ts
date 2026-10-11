"use client";

import { useEffect, useSyncExternalStore } from "react";
import { garderMaFigureAction, maFigureAction } from "@/app/figure/actions";

/**
 * Ma figure, pour tous les écrans qui la montrent : la barre système, le
 * salon, Options. Lue une fois auprès du serveur — elle vit dans le compte
 * (lib/figure/compte.ts) —, puis tenue ici et mise à jour à chaque « Garder ».
 *
 * Un petit magasin plutôt qu'un contexte, comme lib/stickers/planche.ts : la
 * barre et les écrans n'ont pas d'ancêtre commun qui la porterait.
 */
export interface MaFigure {
  joueur: string;
  /** Encodée — voir `encoderFigure`. */
  figure: string;
}

let figure: MaFigure | null = null;
let chargee = false;
let enCours = false;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());
const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
};

function charger() {
  if (chargee || enCours) return;
  enCours = true;
  maFigureAction()
    .then((f) => {
      figure = f;
      chargee = true;
      prevenir();
    })
    .catch(() => {
      /* hors ligne : on réessaiera au prochain écran */
    })
    .finally(() => {
      enCours = false;
    });
}

/**
 * Relit la figure : en entrant sur l'écran de connexion comme en en sortant,
 * la personne n'est peut-être plus celle d'avant. La relecture part tout de
 * suite — attendre un nouveau rendu ne suffit pas : sans session, la figure
 * lue était déjà vide, et rien ne changeait à l'écran pour le provoquer.
 */
export function relireMaFigure() {
  figure = null;
  chargee = false;
  prevenir();
  charger();
}

/** Ma figure et mon nom — `null` tant qu'elle n'est pas lue, ou sans session. */
export function useMaFigure(): MaFigure | null {
  useEffect(charger);
  return useSyncExternalStore(
    abonner,
    () => figure,
    () => null,
  );
}

/** Garde ma figure sur le compte ; vrai si le serveur l'a écrite. */
export async function garderMaFigure(texte: string): Promise<boolean> {
  const ok = await garderMaFigureAction(texte);
  if (ok && figure) {
    figure = { ...figure, figure: texte };
    prevenir();
  }
  return ok;
}
