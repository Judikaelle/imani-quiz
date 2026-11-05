"use client";

import type { CSSProperties } from "react";
import type { LigneDeRecap } from "@/lib/multi/etat";
import { CHUTE_DE_LA_MISE, SAUT_DE_LA_MISE, type Trappes, tuileAllumee } from "@/lib/multi/trappes";

/**
 * Ce que les quatre scènes de tuiles du projecteur — le face-à-face, les
 * colonnes, les urnes, la foule — montrent des trappes : quand chaque tuile
 * tombe, la lumière du face-à-face, « Si c'est… », et ce que la mise fait à
 * la figure. Le calcul est dans lib/multi/trappes.ts, où il est testé.
 */

export type EtatDeLaTuile = "juste" | "fausse" | undefined;

/** L'état d'une tuile à l'instant `elapsed` : pas encore décidée, tombée, ou allumée. */
export function etatDeLaTuile(trappes: Trappes, tuile: string, juste: boolean, elapsed: number): EtatDeLaTuile {
  const t = trappes.quand[tuile];
  if (t === undefined || elapsed < t) return undefined;
  return juste ? "juste" : "fausse";
}

/** Les classes d'une tuile : son verdict, la lumière du face-à-face, la secousse d'un 🎯 qui tombe. */
export function classesDeLaTuile(trappes: Trappes, tuile: string, juste: boolean, elapsed: number): string {
  const etat = etatDeLaTuile(trappes, tuile, juste, elapsed);
  const face = trappes.face;
  const enFace = !!face && face.tuiles.includes(tuile) && elapsed >= face.debut && elapsed < trappes.verdict + 400;
  const choc = trappes.chutes.some((c) => c.choc && c.tuiles.includes(tuile) && elapsed >= c.t && elapsed < c.t + 700);
  return [
    etat === "juste" ? "multi-tuile--juste" : etat === "fausse" ? "multi-tuile--fausse" : "",
    tuileAllumee(face, elapsed) === tuile ? "multi-tuile--lumiere" : "",
    enFace ? "multi-tuile--en-face" : "",
    choc ? "multi-tuile--choc" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Ce que la mise fait à une figure quand sa tuile se décide : elle tombe de la
 * hauteur de sa mise, ou bondit d'autant. Un 🎲 raté ouvre son parachute — il
 * rapporte quand même 7 points.
 */
export function mouvementDuJeton(ligne: LigneDeRecap, u: string, etat: EtatDeLaTuile): { className: string; style?: CSSProperties } {
  const mise = ligne.reponses[u]?.confidence ?? "medium";
  if (etat === "fausse") {
    return {
      className: mise === "low" ? "multi-jeton--parachute" : "multi-jeton--chute",
      style: { "--chute": `${CHUTE_DE_LA_MISE[mise]}px` } as CSSProperties,
    };
  }
  if (etat === "juste") return { className: "multi-jeton--bond", style: { "--saut": `${SAUT_DE_LA_MISE[mise]}px` } as CSSProperties };
  return { className: "" };
}

/** « Si c'est ça : … », sous chacune des deux tuiles du face-à-face, le temps du face-à-face. */
export function BulleSi({ trappes, tuile, elapsed }: { trappes: Trappes; tuile: string; elapsed: number }) {
  const face = trappes.face;
  const k = face ? face.tuiles.indexOf(tuile) : -1;
  if (!face || k < 0 || elapsed < face.debut + 350 || elapsed >= face.fin + 100) return null;
  return (
    <span data-si="" className="multi-si">
      {face.si[k]}
    </span>
  );
}
