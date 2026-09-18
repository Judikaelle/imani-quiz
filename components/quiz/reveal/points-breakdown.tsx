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

/**
 * La pastille d'un nombre de points.
 *
 * Les valeurs s'écrivaient en texte nu, à côté du terme qui les nomme, et
 * seule celle du point de vitesse avait droit à une pastille — mais dans la
 * course, deux blocs plus haut. On lisait donc les points sous deux formes
 * selon l'endroit où ils tombaient.
 *
 * Trois teintes, et pas une de plus : ce qui rapporte, ce qui retranche, et ce
 * qui ne fait ni l'un ni l'autre — une certitude moyenne vaut zéro, et la
 * peindre en or la ferait passer pour un gain.
 */
function Pastille({ valeur, retranche, teinte }: { valeur: number; retranche?: boolean; teinte?: string }) {
  const negatif = retranche || valeur < 0;
  const fond = teinte ?? (negatif ? "var(--candy-lose)" : valeur > 0 ? "var(--candy-gold)" : "var(--accent)");
  const encre = negatif || teinte ? "#fff" : valeur > 0 ? "var(--candy-ink)" : "var(--muted-foreground)";
  return (
    <span className="rounded-full px-1.5 py-0.5 font-black tabular-nums" style={{ background: fond, color: encre }}>
      {signe(valeur)}
    </span>
  );
}

export function PointsBreakdown({
  detail,
  tone,
  /** Décale toute la ligne, pour que les deux joueurs ne s'additionnent pas en même temps. */
  retardMs = 0,
  facteur = 1,
  pasMs = PAS_DEFAUT,
  depuisMs = null,
}: {
  detail: DuelPointsBreakdown;
  tone: string;
  retardMs?: number;
  /** Le rythme du projecteur : les termes s'écrivent à la même vitesse que le reste. */
  facteur?: number;
  /** Le pas d'un terme au suivant, réglé au profil. */
  pasMs?: number;
  /**
   * Depuis combien de temps l'addition est à l'écran, dans le temps du scénario.
   *
   * Absent en partie : les termes arrivent par leur seul délai d'animation, et
   * c'est ce qui les garde synchrones d'un écran à l'autre sans minuteur.
   *
   * Donné au Banc, où le temps ne passe pas. Le délai CSS part du montage, si
   * bien que se placer au milieu de l'addition ne montrait que sa fin — dans
   * la page même qui règle le pas et le décalage entre les deux joueurs.
   */
  depuisMs?: number | null;
}) {
  const termes = termesDe(detail);
  const net = detail.points - detail.saignee;
  const quand = (i: number) => retardMs + i * pasMs * facteur;
  // Position donnée : un terme est là quand son tour est passé, et le délai
  // d'animation retombe à zéro — il a déjà servi à décider de sa présence.
  const du = (i: number) => depuisMs === null || depuisMs >= quand(i);
  const delai = (i: number) => (depuisMs === null ? quand(i) : 0);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      {termes.map((terme, i) =>
        !du(i) ? null : (
        <span
          key={terme.quoi}
          className="duel-rise inline-flex items-center gap-1.5 rounded-full bg-accent py-0.5 pl-2 pr-0.5"
          style={{ animationDelay: `${delai(i)}ms` }}
        >
          <span className="text-muted-foreground">{terme.quoi}</span>
          <Pastille valeur={terme.valeur} retranche={terme.retranche} />
        </span>
        ),
      )}
      {du(termes.length) && (
        <span className="duel-pop ml-auto text-xl" style={{ animationDelay: `${delai(termes.length)}ms` }}>
          {/* Le total porte la couleur du joueur, pas celle d'un gain : c'est
              ce qui le distingue des termes qu'il additionne. */}
          <Pastille valeur={net} teinte={tone} />
        </span>
      )}
    </div>
  );
}
