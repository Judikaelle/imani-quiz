"use client";

import { FigureDuJoueur } from "@/components/figure/figure";
import { type ChoixDEntree, classeDEntree } from "@/lib/reveal/entrees";
import { CONFIDENCE_BY_VALUE, type Confidence } from "@/lib/quiz/confidence";
import { tailleDeCapsule } from "@/lib/quiz/typo";
import { REGLAGE_ACTIF, stylePlacement, type PlacementBloc, type ReglageApparence } from "@/lib/reveal/reglage";

/**
 * Les taches de peinture de la capsule, écrites en dur plutôt que tirées.
 *
 * Un tirage donnerait une éclaboussure différente à chaque rendu — et le
 * projecteur se rejoue, se met en pause, se reprend. Fixées, les deux joueurs
 * voient la même chose et le retour en arrière ne redessine rien.
 *
 * Petites, et volontairement : à trois centimètres de diamètre sur une capsule
 * qui en fait quatre, une tache ne se lit plus comme une éclaboussure mais
 * comme un rectangle aux coins mous — ce qu'on a pris pour un bug d'affichage
 * était cet état transitoire, avant que la vague ne recouvre.
 *
 * Et retardées d'un demi-second : la capsule se pose d'abord, se peint
 * ensuite. Les deux occupaient deux temps du projecteur, ils n'en occupent
 * plus qu'un — mais l'ordre reste, porté par l'animation.
 */
const TACHES = [
  { x: 16, y: 38, r: 1.5, d: 540 },
  { x: 44, y: 62, r: 1.9, d: 610 },
  { x: 66, y: 30, r: 1.2, d: 660 },
  { x: 86, y: 58, r: 1.4, d: 710 },
];

/**
 * Le panneau d'un joueur pendant le projecteur.
 *
 * Il se remplit au fil des temps — la mise, puis la réponse — et ne se vide
 * jamais. C'est tout l'écart avec la version où chaque chapitre prenait la
 * vedette au centre puis était rétrogradé en pastille : on voyait
 * l'information en grand, puis elle filait se ranger, et il fallait la relire
 * ailleurs pour comparer les deux joueurs.
 *
 * Le décompte des points, lui, n'est plus ici : il tenait dans la même carte
 * que la réponse et la certitude, si bien que trois choses de nature
 * différente se disputaient six centimètres. Il a son panneau (voir
 * components/quiz/reveal/decompte.tsx), sous les colonnes, où il a la place
 * de se lire.
 */
export function PlayerColumn({
  who,
  avatar,
  tone,
  apparence: apparenceDonnee,
  placementCapsule,
  entree,
  entreeCapsule,
  side,
  stake,
  choice,
  correct,
  showStake,
  showChoice,
}: {
  who: string;
  avatar: string | null;
  tone: string;
  /**
   * L'apparence réglée, ou celle du profil actif.
   *
   * Passée en prop plutôt que lue ici : le banc d'essai en essaie une autre
   * que celle du jeu, et il faut pouvoir les faire coexister à l'écran.
   */
  apparence?: ReglageApparence;
  /** Le décalage propre à la capsule, réglé depuis le banc. Le profil actif sinon. */
  placementCapsule?: PlacementBloc;
  /** L'entrée choisie au Banc pour la colonne, et pour sa capsule. Voir lib/reveal/entrees.ts. */
  entree?: ChoixDEntree;
  entreeCapsule?: ChoixDEntree;
  side: "left" | "right";
  stake: Confidence | null;
  choice: string | null;
  correct: boolean | null;
  showStake: boolean;
  showChoice: boolean;
}) {
  const apparence = apparenceDonnee ?? REGLAGE_ACTIF.apparence;
  const placeCapsule = placementCapsule ?? REGLAGE_ACTIF.placements.capsule;
  const verdict = correct === null ? null : correct ? apparence.couleurJuste : apparence.couleurRate;

  return (
    <div
      data-bloc="colonnes"
      className={`${classeDEntree(entree) || (side === "left" ? "duel-from-left" : "duel-from-right")} candy-card flex flex-col gap-2 px-5 py-3`}
      style={{ borderColor: tone, borderRadius: `${apparence.blocRayon}rem`, fontSize: `${apparence.colonnesTexte}rem` }}
    >
      <div className="flex items-center gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-[1.25em] leading-[1.4]"
          style={{ background: tone }}
          aria-hidden="true"
        >
          <FigureDuJoueur avatar={avatar} joueur={who} className="size-[1.45em]" />
        </span>
        <span className="truncate text-[1.125em] font-black leading-[1.5556]">{who}</span>
        {/* Le macaron de série ne vit plus ici : un autocollant se colle et
            reste collé, et celui-ci ne paraissait qu'à l'instant où la série
            rapportait des points. Il est passé dans les marges du projecteur,
            où il tient tant que la série tient — voir
            components/quiz/reveal/macarons.tsx. */}
      </div>

      {/* La certitude, à la taille de la question.
          Elle tenait dans une pastille de onze pixels au coin du panneau,
          alors que c'est elle que le duel met en jeu : ce qu'on a osé
          annoncer avant de savoir. Elle occupe donc une ligne à elle, et sa
          place est tenue dès le départ pour que son arrivée ne décale pas la
          réponse en dessous. */}
      <div className="flex min-h-12 items-center gap-3">
        {showStake && stake && (
          <>
            <span className="duel-pop text-[2.25em] leading-none" aria-hidden="true">
              {CONFIDENCE_BY_VALUE[stake].emoji}
            </span>
            <span className="duel-rise text-[1.25em] font-black leading-tight sm:text-[1.5em]" style={{ color: "var(--candy-gold)" }}>
              {CONFIDENCE_BY_VALUE[stake].label}
            </span>
          </>
        )}
      </div>

      {/* La capsule se pose dès que la réponse s'affiche, bordée de gris :
          c'est le temps où l'on ne sait pas encore. Elle ne se peint qu'au
          temps suivant, celui de la bonne réponse. La hauteur est réservée
          avant même son arrivée, sinon tout se décalerait. */}
      <div className="flex min-h-12 items-center">
        {showChoice && (
          <p
            data-bloc="capsule"
            key={entreeCapsule || undefined}
            className={`duel-capsule ${classeDEntree(entreeCapsule)} w-full break-words px-4 py-2 text-center font-black leading-snug ${tailleDeCapsule(
              choice ?? "",
            )}${verdict ? " duel-capsule--verdict" : ""}`}
            /*
              Le placement passe APRÈS l'atterrissage : `duel-capsule-land`
              anime elle aussi la transformation, et une animation l'emporte
              sur un style en ligne tant qu'elle court. La capsule décalée
              atterrit donc à sa place d'origine avant de rejoindre la sienne
              — c'est visible, et c'est le prix d'un réglage qu'on n'utilisera
              que pour de petits décalages.
            */
            style={{
              ...stylePlacement(placeCapsule),
              ...(verdict ? ({ ["--duel-verdict" as string]: verdict } as React.CSSProperties) : {}),
            }}
          >
            {verdict && (
              <span aria-hidden="true" className="duel-wash">
                {TACHES.map((t) => (
                  <i
                    key={t.d}
                    style={{
                      left: `${t.x}%`,
                      top: `${t.y}%`,
                      width: `${t.r}rem`,
                      height: `${t.r}rem`,
                      marginLeft: `${-t.r / 2}rem`,
                      marginTop: `${-t.r / 2}rem`,
                      animationDelay: `${t.d}ms`,
                    }}
                  />
                ))}
              </span>
            )}
            <span className="duel-texte">{choice ? `« ${choice} »` : "Pas de réponse"}</span>
          </p>
        )}
      </div>

      {/* Le temps de réponse ne se lit plus ici.
          Il s'affichait au pied de la colonne, sous la réponse, alors que la
          course en fait un événement quelques secondes plus tard : deux
          endroits pour la même information, et le plus discret arrivait le
          premier. Il reste dans la course, voir components/quiz/reveal/time-duel.tsx. */}
    </div>
  );
}
