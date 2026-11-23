"use client";

import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import { HAUTEUR_DE_REFERENCE, LARGEUR_DE_REFERENCE, SceneReelle } from "@/components/debug/banc/scene-reelle";
import { CoucheDeMacarons } from "@/components/quiz/reveal/macarons";
import { activeGroup, type RevealShown, shownAt, stepAt } from "@/lib/duel/reveal-script";
import { aimanter, boucleDuTemps, bornerBoucle, type Boucle } from "@/lib/reveal/boucle";
import { NOM_DU_CHAPITRE } from "@/lib/reveal/lexique";
import type { MacaronRendu } from "@/lib/reveal/macarons";
import type { QuestionDuBanc } from "@/lib/reveal/partie-fabriquee";
import type { ReglageReveal } from "@/lib/reveal/reglage";
import type { BlocDeScene } from "@/lib/reveal/vise";
import { marque, tempsVise, type DesignateurDeVise, type Vise } from "@/lib/reveal/vise";

/**
 * Ce que la page garde pour elle autour de la scène.
 *
 * Le choix du cas et le numéro de question au-dessus ; la piste des temps, le
 * transport et le choix du rythme en dessous. C'est cette place-là qui doit
 * rester visible sans faire défiler : le transport se touche à chaque essai,
 * et une scène qui le pousse hors de vue coûte un geste par réglage.
 */
const RESERVE_HORS_SCENE = "28rem";

/** Un énoncé assez long pour que la frappe ait le temps de se voir travailler. */
export const ENONCE_DU_BANC = "Quelle est la capitale de l'Australie, et pourquoi ce n'est pas celle qu'on croit ?";

/** Les couleurs de la piste, une par chapitre, pour lire le découpage d'un coup d'œil. */
const TEINTE_DU_GROUPE = [
  "color-mix(in srgb, var(--candy-gold) 14%, transparent)",
  "color-mix(in srgb, var(--candy-p2) 14%, transparent)",
  "color-mix(in srgb, var(--candy-p1) 16%, transparent)",
  "color-mix(in srgb, var(--candy-win) 16%, transparent)",
  "color-mix(in srgb, var(--candy-magic) 16%, transparent)",
];



/**
 * La scène du Banc : un projecteur réduit à ce qu'on y règle.
 *
 * Ce n'est PAS le vrai écran de duel — les capsules, le décompte terme à
 * terme et la course des temps ont leur propre onglet (Animations), et les
 * remonter ici aurait doublé un travail déjà fait. Ce qui est vrai, en
 * revanche, est ce qu'on vient régler : le découpage en temps vient de
 * `revealScript` avec le profil en cours, les macarons de `macaronsRendus`
 * avec le vrai contexte, et la frappe de `caracteresTapes`. Ce qu'on voit
 * bouger ici bougera pareil en partie.
 */
export function Apercu({
  q,
  macarons,
  t,
  onT,
  reglage,
  onVise,
  blocChoisi,
  onBlocChoisi,
  onSaisirMacaron,
  cadreRef,
  vise,
  questions,
  index,
  boucle,
  onBoucle,
  stickerImpose,
}: {
  q: QuestionDuBanc;
  /** Garde le sticker posé pendant qu'on le règle. */
  stickerImpose?: boolean;
  macarons: MacaronRendu[];
  t: number;
  onT: (ms: number) => void;
  /** Celui qu'on règle : la scène est le projecteur du jeu, elle le lit en entier. */
  reglage: ReglageReveal;
  onVise: DesignateurDeVise;
  /** Un bloc cliqué sur la scène : le panneau s'ouvre sur tous ses réglages. */
  onBlocChoisi: (bloc: BlocDeScene) => void;
  /** Celui dont le panneau montre les réglages, s'il y en a un. */
  blocChoisi: BlocDeScene | null;
  onSaisirMacaron: (m: MacaronRendu, e: ReactPointerEvent) => void;
  /**
   * Le cadre lui-même, et non son enveloppe : les macarons sont placés en
   * pourcentage de CE rectangle, et un glisser mesuré ailleurs se décalerait
   * de la hauteur de l'en-tête.
   */
  cadreRef: React.RefObject<HTMLDivElement | null>;
  /** Le réglage survolé dans le panneau, s'il y en a un. Voir lib/reveal/vise.ts. */
  vise: Vise;
  /** Toutes les questions fabriquées : le vrai projecteur les lit d'un bloc. */
  questions: QuestionDuBanc[];
  index: number;
  /** Le passage marqué pour être rejoué sans fin, s'il y en a un. */
  boucle: Boucle | null;
  onBoucle: (b: Boucle | null) => void;
}) {
  // La largeur du cadre donne l'échelle de la vraie scène : elle est dessinée
  // pour un écran, et le banc lui en laisse une part.
  const [largeur, setLargeur] = useState(0);
  /** Le point de départ du geste en cours sur la bande de boucle, en ms. */
  const departDuGeste = useRef<number | null>(null);
  useEffect(() => {
    const cadre = cadreRef.current;
    if (!cadre) return;
    const observateur = new ResizeObserver(([e]) => setLargeur(e.contentRect.width));
    observateur.observe(cadre);
    return () => observateur.disconnect();
  }, [cadreRef]);

  const shown: RevealShown = shownAt(q.script, stepAt(q.script, t));
  const groupe = activeGroup(shown);
  const total = q.script.totalMs;
  // Les temps du scénario affiché : la scène s'en sert pour qu'un bloc survolé
  // désigne SON temps, et non un générique qui n'y changerait rien.
  const cles = q.script.steps.map((e) => e.cle);

  return (
    <div className="flex flex-col gap-3">
      {/* Une seule scène, et c'est le projecteur du jeu.

          Il y en avait deux, au choix : la vraie, et une schématique faite de
          rectangles. La schématique se justifiait par une chose — elle seule
          désignait au survol le réglage qui pilote chaque bloc. La vraie sait
          le faire depuis qu'elle porte des repères `data-bloc`, et garder deux
          scènes revenait à régler sur l'une ce qu'on juge sur l'autre. */}
      {/* Le cadre garde les proportions d'un écran — c'est ce que le projecteur
          aura en partie — mais sa LARGEUR est bornée par la hauteur qui reste.

          Sans cette borne, un grand écran donnait un cadre seize-neuvièmes de
          toute la largeur disponible, donc très haut, qui poussait le transport
          et la piste sous la ligne de flottaison : on réglait un dixième de
          seconde en faisant défiler la page entre chaque essai. Borner la
          largeur plutôt que la hauteur garde le rapport intact — un cadre
          rogné en hauteur aurait rendu les bandes mortes sur les côtés. */}
      <div
        ref={cadreRef}
        className="relative mx-auto w-full overflow-hidden rounded-2xl border-[3px] border-border bg-background"
        style={{
          aspectRatio: `${LARGEUR_DE_REFERENCE} / ${HAUTEUR_DE_REFERENCE}`,
          maxWidth: `max(20rem, calc((100dvh - ${RESERVE_HORS_SCENE}) * ${LARGEUR_DE_REFERENCE} / ${HAUTEUR_DE_REFERENCE}))`,
        }}
      >
        <SceneReelle
          stickerImpose={stickerImpose}
          questions={questions}
          index={index}
          tMs={t}
          enonce={ENONCE_DU_BANC}
          largeurDuCadre={largeur}
          reglage={reglage}
          clesDuScenario={cles}
          onVise={onVise}
          blocChoisi={blocChoisi}
          onBlocChoisi={onBlocChoisi}
        />

        {/* Les macarons restent posés par-dessus : ce sont eux qu'on déplace,
            et leur position se mesure sur ce cadre. */}
        <CoucheDeMacarons
          macarons={macarons}
          dans="cadre"
          onSaisir={onSaisirMacaron}
          vise={vise?.quoi === "macaron" ? vise.id : undefined}
          apparence={reglage.apparence}
          placement={reglage.placements.macarons}
        />
      </div>

      {/* La piste : un segment par temps, à sa durée, coloré par son chapitre. */}
      <div className="flex flex-col gap-1.5">
        <div className="relative flex h-11 overflow-hidden rounded-xl border-2 border-border bg-card">
          {q.script.steps.map((s, i) => (
            <div
              key={`${i}-${s.ms}`}
              className={`flex min-w-0 flex-col justify-center border-r-2 border-border px-2 last:border-r-0${marque(tempsVise(vise, s.cle), "banc-vise-temps")}`}
              style={{ flex: s.ms, background: TEINTE_DU_GROUPE[activeGroup(shownAt(q.script, i))] }}
            >
              <span className="truncate text-[calc(0.65rem*var(--echelle-texte,1))] font-black">{nomDuTemps(q.script.steps[i].add, i, q.script.lastCall)}</span>
              <span className="font-mono text-[calc(0.6rem*var(--echelle-texte,1))] text-muted-foreground">{s.ms} ms</span>
            </div>
          ))}
          <input
            type="range"
            min={0}
            max={Math.max(1, total)}
            step={50}
            value={Math.min(t, total)}
            onChange={(e) => onT(Number(e.target.value))}
            aria-label="Position dans le reveal"
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          />
          {boucle && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 border-x-2"
              style={{
                left: `${(boucle.debut / Math.max(1, total)) * 100}%`,
                width: `${((boucle.fin - boucle.debut) / Math.max(1, total)) * 100}%`,
                borderColor: "var(--candy-magic)",
                background: "color-mix(in srgb, var(--candy-magic) 22%, transparent)",
              }}
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-[3px]"
            style={{ left: `${Math.min(100, (t / Math.max(1, total)) * 100)}%`, background: "var(--candy-gold)" }}
          />
        </div>

        {/*
          La bande de boucle, sous la piste et non dessus : le curseur de
          position occupe déjà toute la piste, et deux gestes sur le même
          rectangle donnent un outil où l'on n'ose plus rien toucher.

          Un clic marque LE temps qu'on désigne — c'est le geste de tous les
          jours — un glisser trace un passage libre, et un double-clic défait.
        */}
        {/*
          Un bouton, et non un curseur : `role="slider"` promettait des flèches
          qui ne faisaient rien. Ce qu'on fait ici est marquer et défaire, deux
          actions — le nom accessible dit laquelle, et dans quel état.
        */}
        <button
          type="button"
          aria-label={
            boucle
              ? `Passage rejoué de ${(boucle.debut / 1000).toFixed(1)} à ${(boucle.fin / 1000).toFixed(1)} secondes. Entrée marque le temps courant, Échap défait.`
              : "Aucun passage marqué. Entrée boucle le temps courant."
          }
          onKeyDown={(e) => {
            // Au clavier : le temps courant se boucle, Échap défait. Tracer un
            // intervalle à la flèche n'aurait servi personne.
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onBoucle(boucleDuTemps(q.bornes, total, t));
            }
            if (e.key === "Escape") onBoucle(null);
          }}
          onDoubleClick={() => onBoucle(null)}
          onPointerDown={(ev) => {
            const r = ev.currentTarget.getBoundingClientRect();
            const ms = aimanter(((ev.clientX - r.left) / r.width) * total, q.bornes, total * 0.02);
            departDuGeste.current = ms;
            ev.currentTarget.setPointerCapture(ev.pointerId);
          }}
          onPointerMove={(ev) => {
            const depart = departDuGeste.current;
            if (depart === null) return;
            const r = ev.currentTarget.getBoundingClientRect();
            const ms = aimanter(((ev.clientX - r.left) / r.width) * total, q.bornes, total * 0.02);
            onBoucle(bornerBoucle({ debut: depart, fin: ms }, total));
          }}
          onPointerUp={(ev) => {
            const depart = departDuGeste.current;
            departDuGeste.current = null;
            if (depart === null) return;
            const r = ev.currentTarget.getBoundingClientRect();
            const ms = aimanter(((ev.clientX - r.left) / r.width) * total, q.bornes, total * 0.02);
            // Un geste qui n'a pas bougé est un clic : on boucle le temps visé.
            if (Math.abs(ms - depart) < 100) onBoucle(boucleDuTemps(q.bornes, total, depart));
          }}
          className="relative h-5 w-full cursor-ew-resize rounded-lg border-2 border-border bg-card"
        >
          {boucle ? (
            <span
              aria-hidden="true"
              className="absolute inset-y-0 rounded-[0.3rem]"
              style={{
                left: `${(boucle.debut / Math.max(1, total)) * 100}%`,
                width: `${((boucle.fin - boucle.debut) / Math.max(1, total)) * 100}%`,
                background: "var(--candy-magic)",
              }}
            />
          ) : (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[calc(0.6rem*var(--echelle-texte,1))] font-bold text-muted-foreground">
              clic : boucler ce temps · glisser : tracer un passage
            </span>
          )}
        </button>
        <p className="flex flex-wrap items-baseline gap-x-4 text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
          <span className="font-mono">
            t = <b className="text-foreground">{(t / 1000).toFixed(1)}</b> / {(total / 1000).toFixed(1)} s
          </span>
          <span>
            chapitre : <b className="text-foreground">{NOM_DU_CHAPITRE[groupe]}</b>
          </span>
          <span>
            scénario : <b className="text-foreground">{q.script.id}</b>
          </span>
          {boucle && (
            <span>
              boucle :{" "}
              <b style={{ color: "var(--candy-magic)" }}>
                {(boucle.debut / 1000).toFixed(1)} → {(boucle.fin / 1000).toFixed(1)} s
              </b>
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * Ce qu'un temps introduit, dit en deux mots — le scénario ne les nomme pas.
 *
 * Le côté est précisé quand un seul est dévoilé : « le pari perdu » et « tout
 * les oppose » retournent les joueurs l'un après l'autre, et ce sont
 * justement ceux-là qu'on vient régler. Deux segments tous deux nommés
 * « réponses » ne disent pas lequel on allonge.
 */
function nomDuTemps(add: Partial<RevealShown>, rang: number, dernierAppel?: boolean): string {
  if (rang === 0 && dernierAppel) return "annonce";
  if (add.chart) return "courbe";
  if (add.timeline) return "frise";
  if (add.points) return "décompte";
  if (add.answer) return "verdict";
  const cote = (a?: boolean, b?: boolean) => (a && b ? "" : a ? " · toi" : " · adverse");
  if (add.bubbleA || add.bubbleB) return `réponse${cote(add.bubbleA, add.bubbleB)}`;
  if (add.stakeA || add.stakeB) return `mise${cote(add.stakeA, add.stakeB)}`;
  if (add.question) return "énoncé";
  return `temps ${rang + 1}`;
}
