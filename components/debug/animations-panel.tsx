"use client";

import { type ReactNode, useState } from "react";
import { ProjecteurPanel } from "@/components/debug/debug-panel";
import { ChoixDuRythme } from "@/components/quiz/choix-du-rythme";
import { Decompte } from "@/components/quiz/reveal/decompte";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { ScoreBoard } from "@/components/quiz/reveal/score-board";
import { TimeDuel } from "@/components/quiz/reveal/time-duel";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";

/** Assez long pour qu'on voie la frappe faire son travail. */
const ENONCE_DEMO = "Quelle est la capitale de l'Australie, et pourquoi ce n'est pas celle qu'on croit ?";

/**
 * Les animations du jeu, rejouables une à une.
 *
 * Sur son propre onglet : elles n'ont rien à voir avec le projecteur, dont
 * elles partageaient l'écran, et un outil de mise au point qui empile trois
 * sujets sans rapport fait perdre le temps qu'il prétend gagner.
 *
 * Le remontage est la relance — passer par `null` le temps d'un rendu, sans
 * quoi reposer la même classe ne rejoue rien.
 */
const ANIMATIONS = [
  "duel-boing",
  "duel-drop",
  "duel-rise",
  "duel-pop",
  "duel-slam",
  "duel-shake",
  "duel-wobble",
  "duel-flash",
  "duel-from-left",
  "duel-from-right",
  "duel-gain",
  "duel-curtain",
] as const;


/**
 * Un cadre de démonstration : un titre, un bouton qui rejoue, et la pièce.
 *
 * La relance passe par une clé qui change — remonter est le seul moyen sûr de
 * rejouer une animation CSS, et c'est aussi ce que fait le jeu quand il change
 * de question.
 */
function Cadre({ titre, quoi, children }: { titre: string; quoi: string; children: (prise: number) => ReactNode }) {
  const [prise, setPrise] = useState(0);
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-3">
        <h3 className="font-black">{titre}</h3>
        <p className="flex-1 text-xs text-muted-foreground">{quoi}</p>
        <button
          type="button"
          onClick={() => setPrise((n) => n + 1)}
          className="candy-btn px-3 py-1.5 text-xs"
          style={{ background: "var(--card)", borderColor: "var(--border)" }}
        >
          ↻ Rejouer
        </button>
      </div>
      <div className="relative overflow-hidden rounded-2xl border-[3px] border-border p-4">{children(prise)}</div>
    </section>
  );
}

/** Un décompte crédible : cinq termes et une saignée, de quoi voir la ligne entière. */
function detailDemo(points: number, serie: number, vitesse: number): DuelPointsBreakdown {
  return {
    base: 5,
    correct: true,
    correctBonus: 5,
    confidence: "high",
    confidenceBonus: 1,
    speedBonus: vitesse,
    combo: serie,
    comboBonus: Math.max(0, serie - 1),
    answeredAtMs: 6_000,
    limitMs: 15_000,
    retardMs: 0,
    saignee: 0,
    points,
  };
}

export function AnimationsPanel() {
  const [anim, setAnim] = useState<string | null>(null);
  const bouton = "candy-btn px-4 py-2 text-sm";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
    <div className="flex flex-col gap-8">
      {/* Le projecteur monté élément par élément : le sticker, les deux
          colonnes, leur peinture. C'est ici qu'il a sa place — on y regarde
          une pièce isolée, pas une partie. */}
      <ProjecteurPanel />

      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-xl font-black">Les pièces du reveal</h2>
          {/* Le rythme se règle ici aussi : on veut pouvoir en changer sans
              quitter ce qu'on est en train de regarder. */}
          <ChoixDuRythme compact />
        </div>

        <Cadre titre="Le décompte" quoi="L'addition terme à terme, décalée d'un joueur à l'autre.">
          {(prise) => (
            <Decompte
              key={prise}
              mien={detailDemo(13, 3, 1)}
              sien={detailDemo(11, 1, 0)}
              me="Toi"
              them="L'autre"
              avatarMien="renard"
              avatarSien="poulpe"
            />
          )}
        </Cadre>

        <Cadre titre="La course des temps" quoi="Deux couloirs, deux allures : celui qui s'arrête le premier a gagné.">
          {(prise) => (
            <TimeDuel
              key={prise}
              myMs={6_000}
              theirMs={9_000}
              limitMs={15_000}
              me="Toi"
              them="L'autre"
              avatarMien="renard"
              avatarSien="poulpe"
              vainqueur="Toi"
              graine={`debug-${prise}`}
            />
          )}
        </Cadre>

        <Cadre titre="Le tableau des scores" quoi="Les totaux qui montent, et le gain qui se pose à côté.">
          {(prise) => (
            <ScoreBoard key={prise} mine={36} theirs={33} me="Toi" them="L'autre" gainedMine={13} gainedTheirs={11} showGains />
          )}
        </Cadre>

        <Cadre titre="La machine à écrire" quoi="L'énoncé qui s'écrit derrière sa tête de lecture, comme en partie.">
          {(prise) => <MachineAEcrire key={prise} texte={ENONCE_DEMO} depuisMs={0} className="text-xl font-extrabold" />}
        </Cadre>

        <Cadre titre="Les macarons" quoi="La pile des marges, à gauche du projecteur. Ils se montrent ici en place.">
          {(prise) => (
            <div className="grid min-h-40 place-items-center">
              <span key={prise} className="duel-pop block" style={{ transform: "rotate(-6deg)" }}>
                <span
                  className="duel-wobble flex size-24 flex-col items-center justify-center rounded-full border-[5px] text-center"
                  style={{
                    background: "var(--candy-gold)",
                    borderColor: "rgba(255,255,255,0.9)",
                    color: "var(--candy-ink)",
                    boxShadow: "0 6px 0 rgba(0,0,0,0.28)",
                  }}
                >
                  <span className="text-3xl leading-none">🔥</span>
                  <span className="mt-0.5 text-lg font-black leading-none">×3</span>
                </span>
              </span>
            </div>
          )}
        </Cadre>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">Les animations, une à une</h2>
        <div className="flex flex-wrap gap-2">
          {ANIMATIONS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                setAnim(null);
                // Le temps d'un rendu sans l'élément : sans ce passage par
                // null, remonter la même classe ne relance rien.
                requestAnimationFrame(() => setAnim(a));
              }}
              className={bouton}
              style={anim === a ? actif : inactif}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-4 grid min-h-24 place-items-center rounded-2xl border-[3px] border-border">
          {anim && (
            <span key={anim} className={`${anim} candy-btn px-8 py-4 text-lg`} style={{ background: "var(--card)" }}>
              {anim}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
