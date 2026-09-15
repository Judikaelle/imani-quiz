"use client";

import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";
import { REGLAGE_ACTIF } from "@/lib/reveal/reglage";

/**
 * D'où viennent les points, terme à terme.
 *
 * Le projecteur n'affichait qu'un total. Or le barème additionne cinq choses
 * et en retranche une sixième : voir « +11 » sans savoir que l'annonce en a
 * rapporté deux et la série un, c'est devoir croire le jeu sur parole. Or tout
 * l'intérêt d'annoncer sa certitude tient à ce qu'on en mesure le prix.
 *
 * Écrit en ligne, comme l'addition qu'il est, et non plus en colonne dans la
 * carte du joueur : là-bas trois choses de nature différente — la certitude,
 * la réponse, le décompte — se disputaient six centimètres de large, et le
 * décompte y arrivait en dernier, tassé. Sur une ligne il se lit de gauche à
 * droite et se termine sur son total.
 *
 * Les termes arrivent l'un après l'autre, décalés par leur seul délai
 * d'animation : aucun minuteur, donc rien qui puisse se désynchroniser d'un
 * écran à l'autre — les deux joueurs regardent la même chose au même instant.
 */
/** Le pas par défaut, quand personne ne le donne : celui du profil livré. */
const PAS_DEFAUT = REGLAGE_ACTIF.rythmes.decomptePasMs;

interface Terme {
  quoi: string;
  valeur: number;
  /** Un terme qui retranche se lit en rouge, quel que soit son signe apparent. */
  retranche?: boolean;
}

export function termesDe(detail: DuelPointsBreakdown): Terme[] {
  const termes: Terme[] = [{ quoi: "base", valeur: detail.base }];
  if (detail.correct) termes.push({ quoi: "bonne réponse", valeur: detail.correctBonus });
  if (detail.confidence) {
    const { emoji, label } = CONFIDENCE_BY_VALUE[detail.confidence];
    termes.push({ quoi: `${emoji} ${label}`, valeur: detail.confidenceBonus });
  }
  if (detail.speedBonus > 0) termes.push({ quoi: "le plus rapide", valeur: detail.speedBonus });
  if (detail.comboBonus > 0) termes.push({ quoi: `série de ${detail.combo}`, valeur: detail.comboBonus });
  if (detail.saignee > 0) {
    termes.push({
      quoi: `${Math.round(detail.retardMs / 1000)} s de retard`,
      valeur: -detail.saignee,
      retranche: true,
    });
  }
  return termes;
}

/** Le nombre signé d'un terme — le seul endroit où le « + » est écrit à la main. */
function signe(valeur: number): string {
  return `${valeur >= 0 ? "+" : "−"}${Math.abs(valeur)}`;
}

export function PointsBreakdown({
  detail,
  tone,
  /** Décale toute la ligne, pour que les deux joueurs ne s'additionnent pas en même temps. */
  retardMs = 0,
  facteur = 1,
  pasMs = PAS_DEFAUT,
}: {
  detail: DuelPointsBreakdown;
  tone: string;
  retardMs?: number;
  /** Le rythme du projecteur : les termes s'écrivent à la même vitesse que le reste. */
  facteur?: number;
  /** Le pas d'un terme au suivant, réglé au profil. */
  pasMs?: number;
}) {
  const termes = termesDe(detail);
  const net = detail.points - detail.saignee;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      {termes.map((terme, i) => (
        <span
          key={terme.quoi}
          className="duel-rise inline-flex items-baseline gap-1 rounded-full bg-accent px-2 py-0.5"
          style={{ animationDelay: `${retardMs + i * pasMs * facteur}ms` }}
        >
          <span className="text-muted-foreground">{terme.quoi}</span>
          <span
            className="font-black tabular-nums"
            style={{ color: terme.retranche || terme.valeur < 0 ? "var(--candy-lose)" : "var(--foreground)" }}
          >
            {signe(terme.valeur)}
          </span>
        </span>
      ))}
      <span
        className="duel-pop ml-auto text-xl font-black tabular-nums"
        style={{ color: tone, animationDelay: `${retardMs + termes.length * pasMs * facteur}ms` }}
      >
        {signe(net)}
      </span>
    </div>
  );
}
