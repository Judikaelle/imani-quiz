"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { useTween } from "@/components/quiz/use-count-up";
import { aLHeure } from "@/components/royale/a-l-heure";
import { type EtatDeSaignee, montantDuTic, perteSurLeScore } from "@/lib/duel/saignee-ecran";
import { SAIGNEE_INTERVAL_MS } from "@/lib/duel/scoring";

/**
 * La saignée, montrée qui coule — et plus seulement dite.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ELLE RÉPARE
 * ---------------------------------------------------------------------------
 * Passé le chrono, la question reste ouverte et le score saigne : un tic
 * toutes les trois secondes, un point de plus tous les trois tics, jusqu'à la
 * fin de la grâce. Rien ne bougeait au rythme des tics : une ligne de texte
 * rouge chiffrait la perte, et l'écran avait l'air figé — on croyait la
 * question bloquée.
 *
 * Quatre façons de la montrer, au choix (lib/animations.ts) :
 *
 * - le COMPTEUR — un badge rouge porte la perte ; son anneau se remplit en
 *   trois secondes jusqu'au tic suivant, et bondit à chaque tic ;
 * - la VIGNETTE — les bords de l'écran rougissent et se resserrent à mesure
 *   que la perte grandit, avec un battement à chaque tic ;
 * - la BARRE — la barre du chrono se remplit de rouge sombre depuis la droite,
 *   et chaque tic en détache une goutte qui tombe en portant son montant ;
 * - les PIÈCES — à l'Entraînement, où le score est à l'écran : autant de
 *   pièces que le montant s'échappent du score, qui décompte pièce par pièce.
 *
 * La phrase qui chiffre la perte reste toujours : elle lève le malentendu à
 * elle seule, pour qui lit.
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Le mouvement. Les nombres — la perte, le prochain tic, l'avancement de
 * l'anneau — viennent d'`etatDeSaignee`, pur et testé, qui lit le barème
 * lui-même. Chaque geste d'un tic est un élément dont la CLÉ est le numéro du
 * tic : React le remonte, et son animation repart.
 */

/** Le badge du compteur : combien, et quand le prochain tic tombera. */
export function BadgeDeSaignee({ etat }: { etat: EtatDeSaignee }) {
  const t = useT();
  const perte = etat.cumul > 0 ? `−${etat.cumul}` : "0";
  return (
    <span className="saignee-badge flex items-center gap-2" data-saignee-badge="" role="status" aria-live="off">
      <span className="grid gap-0.5 text-right leading-tight">
        <span className="text-xs font-black text-muted-foreground">{t.quiz.saignee.ouverte}</span>
        <span className="whitespace-nowrap text-xs font-black tabular-nums" style={{ color: "var(--candy-lose-texte)" }}>
          {/* Zéro ne veut pas dire « fermée » : la question reste ouverte, mais
              il n'y a plus rien à prendre (saigneeVue). */}
          {etat.prochain === null
            ? t.quiz.saignee.fermee
            : etat.prochain === 0
              ? t.quiz.saignee.plusRienAPerdre
              : t.quiz.saignee.prochain(etat.prochain)}
        </span>
      </span>
      <span key={etat.tics} className={`saignee-badge__rond ${etat.tics > 0 ? "saignee-badge__rond--tic" : ""}`}>
        <svg viewBox="0 0 60 60" aria-hidden="true" className="saignee-badge__svg">
          <circle className="saignee-badge__piste" cx="30" cy="30" r="26" />
          <circle
            ref={aLHeure(`tic-${etat.tics}`, `-${Math.round(etat.fraction * SAIGNEE_INTERVAL_MS)}ms`)}
            className="saignee-badge__arc"
            cx="30"
            cy="30"
            r="26"
            pathLength={100}
            style={
              etat.fermee
                ? { strokeDashoffset: 0, animation: "none" }
                : {
                    // L'état écrit en clair, que l'animation rejoint — et que
                    // `prefers-reduced-motion` montre tel quel.
                    strokeDashoffset: 100 - etat.fraction * 100,
                    animationDuration: `${SAIGNEE_INTERVAL_MS}ms`,
                  }
            }
          />
        </svg>
        <span className="saignee-badge__disque">
          <b className="saignee-badge__chiffre tabular-nums" aria-label={t.quiz.saignee.pointsPerdus(etat.cumul)}>
            {perte}
          </b>
        </span>
      </span>
    </span>
  );
}

/**
 * Les bords de l'écran qui rougissent. Posée en `fixed`, sous tout le reste et
 * sans rien intercepter : elle dit que ça dure, sans rien cacher de la question.
 */
export function VignetteDeSaignee({ etat, contenue = false }: { etat: EtatDeSaignee; contenue?: boolean }) {
  // `contenue` la pose dans son cadre plutôt que sur tout l'écran : l'aperçu
  // des Options, qui ne doit pas rougir la page entière.
  const cadre = contenue ? " saignee-vignette--contenue" : "";
  return (
    <>
      <div aria-hidden="true" className={`saignee-vignette${cadre}`} style={{ ["--p" as string]: etat.progres.toFixed(3) }} />
      {etat.tics > 0 && (
        <div
          key={etat.tics}
          aria-hidden="true"
          className={`saignee-vignette saignee-vignette--pouls${cadre}`}
          style={{ ["--p" as string]: etat.progres.toFixed(3) }}
        />
      )}
    </>
  );
}

/**
 * La barre du chrono qui saigne : posée PAR-DESSUS la barre, du côté droit, et
 * une goutte à chaque tic, qui tombe en portant son montant.
 *
 * À poser dans un parent `relative` qui enveloppe la barre : la goutte doit
 * pouvoir déborder dessous, ce que la barre — arrondie, `overflow: hidden` —
 * ne permet pas.
 */
export function SangDeLaBarre({ etat }: { etat: EtatDeSaignee }) {
  return (
    <>
      <span aria-hidden="true" className="saignee-sang" style={{ width: `calc(${(etat.progres * 100).toFixed(2)}% - 6px)` }} />
      {/* `etat.cumul > 0` : rien ne tombe quand rien n'est pris. L'état arrive
          plafonné par le score (saigneeVue), et la goutte annonçait sinon un
          montant que le barème n'aurait pas prélevé. */}
      {etat.tics > 0 && !etat.fermee && etat.cumul > 0 && (
        <span
          key={etat.tics}
          aria-hidden="true"
          className="saignee-goutte"
          style={{ right: `calc(${(etat.progres * 100).toFixed(2)}% - 12px)` }}
        >
          <i />
          <b>−{Math.min(montantDuTic(etat.tics), etat.cumul)}</b>
        </span>
      )}
    </>
  );
}

/**
 * Le score qui s'envole, pièce par pièce — à l'Entraînement, où il est à l'écran.
 *
 * LA SAIGNÉE SE PREND SUR LE SCORE DÉJÀ ACQUIS, et jamais au-delà
 * (`scoreSeance`, lib/solo/scoring.ts) : un score à zéro n'a rien à perdre.
 * L'affichage suit la même règle — sans elle, une première question laissée
 * filer montrait « −5 pts », un total que la correction n'aurait jamais
 * retenu. Le score descend donc de ce que chaque tic prend VRAIMENT, au
 * rythme des pièces (90 ms chacune), et une pièce ne part que pour un point
 * réellement perdu.
 */
export function ScoreQuiSaigne({ points, etat }: { points: number; etat: EtatDeSaignee | null }) {
  const t = useT();
  const { perte, pieces } = perteSurLeScore(points, etat);
  const affiche = useTween(points - perte, Math.max(90, pieces * 90));
  return (
    <span className="relative inline-flex items-baseline gap-1" data-score-qui-saigne="">
      <span
        key={etat?.tics ?? 0}
        className={`font-black tabular-nums ${pieces > 0 ? "saignee-score--tic" : ""}`}
        style={{ color: "var(--candy-gold)" }}
      >
        {affiche}
      </span>{" "}
      {t.commun.pts}
      {pieces > 0 &&
        Array.from({ length: pieces }, (_, i) => (
          <span
            key={`${etat!.tics}-${i}`}
            aria-hidden="true"
            className="saignee-piece"
            style={{
              animationDelay: `${i * 90}ms`,
              ["--piece-dx" as string]: String((i % 2 ? 1 : -1) * (18 + ((i * 23) % 40))),
            }}
          >
            <i />
          </span>
        ))}
    </span>
  );
}
