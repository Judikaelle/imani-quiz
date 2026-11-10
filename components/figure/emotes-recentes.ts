"use client";

import { useSyncExternalStore } from "react";
import { MAX_EMOTES_RECENTES, emoteParTexte, type Emote } from "@/lib/figure/emotes";

/**
 * Les emotes récemment jouées, la plus récente en tête — les quatre que le
 * menu montre tout en haut (Labo de la trappe).
 *
 * Rien ne part sur le serveur : ça vit dans le navigateur. Un petit magasin
 * externe, lu par useSyncExternalStore, pour que le menu se mette à jour dès
 * qu'une emote part — y compris par les touches 1 à 0, menu fermé.
 */

const CLE = "tricky-emotes-recentes";

let recentes: readonly string[] | null = null;
const abonnes = new Set<() => void>();

function lire(): readonly string[] {
  if (recentes !== null) return recentes;
  try {
    const brut = JSON.parse(window.localStorage.getItem(CLE) ?? "[]");
    recentes = Array.isArray(brut) ? brut.filter((t): t is string => typeof t === "string") : [];
  } catch {
    recentes = [];
  }
  recentes = recentes.filter((t) => emoteParTexte(t) !== null).slice(0, MAX_EMOTES_RECENTES);
  return recentes;
}

const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
};

const RIEN: readonly string[] = [];

/** Ajoute une emote en tête des récentes. */
export function ajouterEmoteRecente(texte: string) {
  recentes = [texte, ...lire().filter((t) => t !== texte)].slice(0, MAX_EMOTES_RECENTES);
  try {
    window.localStorage.setItem(CLE, JSON.stringify(recentes));
  } catch {
    /* stockage refusé (navigation privée) : les récentes vivent le temps de la page */
  }
  abonnes.forEach((f) => f());
}

/** Les emotes récentes, vivantes : la plus récente en tête. */
export function useEmotesRecentes(): Emote[] {
  // Même référence tant que rien ne change : useSyncExternalStore l'exige.
  const textes = useSyncExternalStore(abonner, lire, () => RIEN);
  return textes.map((t) => emoteParTexte(t)).filter((e): e is Emote => e !== null);
}
