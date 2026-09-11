"use client";

import { type PointerEvent as ReactPointerEvent, useEffect, useState } from "react";
import { HAUTEUR_DE_REFERENCE, LARGEUR_DE_REFERENCE, SceneReelle } from "@/components/debug/banc/scene-reelle";
import { CoucheDeMacarons } from "@/components/quiz/reveal/stickers";
import { caracteresTapes } from "@/lib/duel/lecture";
import { activeGroup, type RevealShown, shownAt, stepAt } from "@/lib/duel/reveal-script";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import type { MacaronRendu } from "@/lib/reveal/macarons";
import type { QuestionDuBanc } from "@/lib/reveal/partie-fabriquee";
import type { ReglageApparence, ReglageCartons } from "@/lib/reveal/reglage";
import { type BlocDeScene, blocVise, marque, reglagePourBloc, tempsVise, type Vise } from "@/lib/reveal/vise";

/** Un énoncé assez long pour que la frappe ait le temps de se voir travailler. */
export const ENONCE_DU_BANC = "Quelle est la capitale de l'Australie, et pourquoi ce n'est pas celle qu'on croit ?";

const GROUPES = ["question", "confiance", "réponse", "tableau", "graphe"] as const;

/** Les couleurs de la piste, une par chapitre, pour lire le découpage d'un coup d'œil. */
const TEINTE_DU_GROUPE = [
  "color-mix(in srgb, var(--candy-gold) 14%, transparent)",
  "color-mix(in srgb, var(--candy-p2) 14%, transparent)",
  "color-mix(in srgb, var(--candy-p1) 16%, transparent)",
  "color-mix(in srgb, var(--candy-win) 16%, transparent)",
  "color-mix(in srgb, var(--candy-magic) 16%, transparent)",
];

function libelleCertitude(c: string | null): string {
  if (!c) return "sans annonce";
  const o = CONFIDENCE_OPTIONS.find((x) => x.value === c);
  return o ? `${o.emoji} ${o.label}` : c;
}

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
  cartons,
  apparence,
  onVise,
  onSaisirMacaron,
  cadreRef,
  vise,
  nomMien,
  nomSien,
  questions,
  index,
  reelle,
  onReelle,
}: {
  q: QuestionDuBanc;
  macarons: MacaronRendu[];
  t: number;
  onT: (ms: number) => void;
  cartons: ReglageCartons;
  apparence: ReglageApparence;
  onVise: (v: Vise) => void;
  onSaisirMacaron: (m: MacaronRendu, e: ReactPointerEvent) => void;
  /**
   * Le cadre lui-même, et non son enveloppe : les macarons sont placés en
   * pourcentage de CE rectangle, et un glisser mesuré ailleurs se décalerait
   * de la hauteur de l'en-tête.
   */
  cadreRef: React.RefObject<HTMLDivElement | null>;
  /** Le réglage survolé dans le panneau, s'il y en a un. Voir lib/reveal/vise.ts. */
  vise: Vise;
  nomMien: string;
  nomSien: string;
  /** Toutes les questions fabriquées : le vrai projecteur les lit d'un bloc. */
  questions: QuestionDuBanc[];
  index: number;
  /** La vraie scène, ou celle de réglage — voir le commentaire du bouton. */
  reelle: boolean;
  onReelle: (v: boolean) => void;
}) {
  // La largeur du cadre donne l'échelle de la vraie scène : elle est dessinée
  // pour un écran, et le banc lui en laisse un tiers.
  const [largeur, setLargeur] = useState(0);
  // La fenêtre garde les proportions d'un écran : c'est ce que le projecteur
  // aura en partie, et ça borne la hauteur du cadre.
  const hauteurReelle = largeur > 0 ? (largeur / LARGEUR_DE_REFERENCE) * HAUTEUR_DE_REFERENCE : 0;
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
  const bloc = blocVise(vise);
  // L'autre sens : survoler un élément désigne le réglage qui le pilote — et
  // celui du scénario affiché, pas un temps générique qui n'y changerait rien.
  const cles = q.script.steps.map((e) => e.cle);
  const designe = (b: BlocDeScene) => ({
    onMouseEnter: () => onVise(reglagePourBloc(b, cles)),
    onMouseLeave: () => onVise(null),
  });

  // Le premier temps de la question n'est pas toujours le premier du
  // scénario : « Dernière question ! » lui vole la place, en silence.
  const debutEnonce = q.script.lastCall ? q.script.steps[0].ms : 0;
  const tapes = caracteresTapes(ENONCE_DU_BANC, t - debutEnonce, cartons.frappeFenetreMs, cartons.frappeDebutMs);
  const enonce = ENONCE_DU_BANC.slice(0, tapes);
  const enTrainDEcrire = tapes > 0 && tapes < ENONCE_DU_BANC.length;

  const colonne = (mien: boolean) => {
    const vu = mien ? shown.stakeA : shown.stakeB;
    const bulle = mien ? shown.bubbleA : shown.bubbleB;
    const juste = mien ? q.facts.correctA : q.facts.correctB;
    const ms = mien ? q.facts.msA : q.facts.msB;
    const teinte = !shown.answer ? "var(--border)" : juste ? "var(--candy-win)" : "var(--candy-lose)";
    return (
      <div
        className={`flex min-w-0 flex-col gap-2 rounded-xl border-[3px] border-border bg-card p-3${marque(bloc === "colonnes")}`}
        style={{ fontSize: `${apparence.colonnesTexte}rem` }}
        {...designe("colonnes")}
      >
        <p className="flex items-baseline justify-between gap-2 text-sm font-black">
          <span className="truncate">{mien ? nomMien : nomSien}</span>
          <span className="font-mono text-[0.65rem] font-normal text-muted-foreground">
            {ms === null ? "—" : `${(ms / 1000).toFixed(1)} s`}
          </span>
        </p>
        <p className={`text-xs font-bold ${vu ? "text-muted-foreground" : "opacity-25"}`}>
          {libelleCertitude(mien ? q.facts.stakeA : q.facts.stakeB)}
        </p>
        <p
          className={`rounded-lg border-[3px] px-2 py-1.5 text-xs font-black ${bulle ? "" : "opacity-25"}`}
          style={{ borderColor: teinte, color: shown.answer ? teinte : "var(--foreground)" }}
        >
          {ms === null ? "sans réponse" : juste ? "bonne réponse" : "mauvaise réponse"}
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Deux façons de regarder la même seconde.
          « Réelle » montre le projecteur du jeu, seul juge de ce qu'on règle.
          « Réglage » garde la scène schématique : elle seule désigne au survol
          le réglage qui pilote chaque bloc, et la perdre reviendrait à régler
          à l'aveugle. */}
      <div className="flex items-center gap-2 text-xs">
        {[
          { v: true, l: "Réelle" },
          { v: false, l: "Réglage" },
        ].map(({ v, l }) => (
          <button
            key={l}
            type="button"
            onClick={() => onReelle(v)}
            aria-pressed={reelle === v}
            className="rounded-lg border-2 px-2.5 py-1 font-black"
            style={
              reelle === v
                ? { borderColor: "var(--candy-gold)", color: "var(--foreground)" }
                : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
            }
          >
            {l}
          </button>
        ))}
      </div>

      <div
        ref={cadreRef}
        className="relative min-h-[19rem] flex-1 overflow-hidden rounded-2xl border-[3px] border-border bg-background"
        style={reelle && hauteurReelle > 0 ? { minHeight: hauteurReelle } : undefined}
      >
        {reelle && (
          <SceneReelle
            questions={questions}
            index={index}
            tMs={t}
            enonce={ENONCE_DU_BANC}
            largeurDuCadre={largeur}
            apparence={apparence}
            clesDuScenario={cles}
            onVise={onVise}
          />
        )}
        <div className={reelle ? "invisible" : undefined}>
        {/* Le carton du scénario, quand il en a un et que son temps est venu. */}
        {q.script.label !== "" && (
          <p
            className={`absolute left-1/2 top-3 -translate-x-1/2 rounded-full border-2 px-3 py-0.5 text-[0.7rem] font-black${marque(bloc === "carton")}`}
            {...designe("carton")}
            style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}
          >
            {q.script.label}
          </p>
        )}

        <p
          className={`absolute inset-x-8 top-12 rounded-xl border-[3px] border-border bg-card px-4 py-3 font-black leading-snug${marque(bloc === "enonce")}`}
          style={{ fontSize: `${apparence.enonceTexte}rem` }}
          {...designe("enonce")}
        >
          {enonce}
          {enTrainDEcrire && <span className="duel-caret ml-0.5 inline-block h-[1em] w-[3px] align-[-2px]" style={{ background: "var(--candy-gold)" }} />}
        </p>

        <div className="absolute inset-x-8 top-32 grid grid-cols-2 gap-3">
          {colonne(true)}
          {colonne(false)}
        </div>

        <div
          className={`absolute inset-x-8 bottom-4 flex items-center justify-center gap-5 rounded-xl border-[3px] border-border bg-card px-4 py-2 font-black ${shown.points ? "" : "opacity-30"}${marque(bloc === "tableau")}`}
          {...designe("tableau")}
        >
          <span>
            {nomMien} <span className="font-mono">{shown.points ? q.apresMien : q.avantMien}</span>
          </span>
          <span className="text-xs text-muted-foreground">—</span>
          <span>
            {nomSien} <span className="font-mono">{shown.points ? q.apresSien : q.avantSien}</span>
          </span>
        </div>

        </div>

        {/* Les macarons restent visibles dans les deux vues : ce sont eux
            qu'on déplace, et leur position se mesure sur ce cadre. */}
        <CoucheDeMacarons
          macarons={macarons}
          dans="cadre"
          onSaisir={onSaisirMacaron}
          vise={vise?.quoi === "macaron" ? vise.id : undefined}
          apparence={apparence}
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
              <span className="truncate text-[0.65rem] font-black">{nomDuTemps(q.script.steps[i].add, i, q.script.lastCall)}</span>
              <span className="font-mono text-[0.6rem] text-muted-foreground">{s.ms} ms</span>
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
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-[3px]"
            style={{ left: `${Math.min(100, (t / Math.max(1, total)) * 100)}%`, background: "var(--candy-gold)" }}
          />
        </div>
        <p className="flex flex-wrap items-baseline gap-x-4 text-[0.7rem] text-muted-foreground">
          <span className="font-mono">
            t = <b className="text-foreground">{(t / 1000).toFixed(1)}</b> / {(total / 1000).toFixed(1)} s
          </span>
          <span>
            chapitre : <b className="text-foreground">{GROUPES[groupe]}</b>
          </span>
          <span>
            scénario : <b className="text-foreground">{q.script.id}</b>
          </span>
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
