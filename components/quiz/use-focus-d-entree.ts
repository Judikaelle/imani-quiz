"use client";

import { type KeyboardEvent, useEffect } from "react";
import { doitPoserLeFocus, type Etape, ouEstLeFocus } from "@/lib/a11y/focus-d-entree";

/** La cible d'entrée de chaque étape : celle que la manette vise déjà. */
const CIBLE: Record<Etape, string> = {
  propositions: '[data-testid="proposition"][data-gamepad-default]',
  certitude: '[data-testid="certitude"][data-gamepad-default]',
};

/**
 * Pose le focus sur la cible d'entrée quand une étape de la question arrive.
 *
 * Le pourquoi et la règle sont dans lib/a11y/focus-d-entree.ts. `etape` vaut
 * null quand il n'y a rien à viser — la lecture de l'énoncé, une réponse
 * engagée, la royale ; `cle` change avec la question, pour qu'une nouvelle
 * question à la même étape soit reprise.
 */
export function useFocusDEntree(etape: Etape | null, cle: string): void {
  useEffect(() => {
    if (!etape) return;
    const actif = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const ou = ouEstLeFocus(actif ? { tag: actif.tagName, testid: actif.dataset.testid } : null);
    if (doitPoserLeFocus(etape, ou)) document.querySelector<HTMLElement>(CIBLE[etape])?.focus();
  }, [etape, cle]);
}

/**
 * Ignore une Entrée ou une Espace tenue, sur un bouton que le focus vient
 * d'atteindre de lui-même.
 *
 * Choisir une proposition au clavier fait arriver la certitude et y pose le
 * focus — dans la foulée du même appui. Une touche tenue se répète alors sur
 * la tuile « Au hasard » et engage la réponse au plus bas, sans qu'on l'ait
 * voulu. Un tremblement fait tenir la touche plus longtemps qu'on ne croit.
 */
export function ignorerLaRepetition(e: KeyboardEvent): void {
  if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
}
