"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { reducedMotion, useCountUp } from "@/components/quiz/use-count-up";
import {
  BARRES_MS,
  ECART_DES_BARRES_MS,
  EXTINCTION_MS,
  ordreDesBarres,
  ordreDesTuiles,
  pasDeLaRoulette,
  TITRE_DE_VERDICT_MS,
  VAGUE_MS,
} from "@/lib/multi/royale-scene";

/**
 * La bonne réponse, dite par une roulette.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ELLE RÉPARE
 * ---------------------------------------------------------------------------
 * Le Battle Royale était le SEUL mode sans révélation : l'Entraînement corrige
 * sur place, le Duel et le Multijoueur ont leur projecteur, et ici le seul
 * verdict était un cœur en moins. La première révélation disait tout dès
 * l'arrivée — le vert inondait la bonne tuile avant qu'on l'attende, et la
 * bonne réponse était rangée EN PREMIER, ce qui la trahissait avant même le
 * vert.
 *
 * ---------------------------------------------------------------------------
 * LA ROULETTE
 * ---------------------------------------------------------------------------
 * Les tuiles gardent l'ordre de la question, tel que CET écran l'a montré
 * (`ordreDesTuiles`), et partent toutes pareilles : ni vert, ni coche, ni barre
 * qui trahirait la bonne. Elles s'allument tour à tour, de plus en plus
 * lentement, comme une roue qui freine (1,2 s) ; la roue s'arrête sur la bonne
 * — elle sait où, `pasDeLaRoulette` a calculé son départ pour ça. Puis les
 * fausses s'éteignent, le vert monte dans la bonne comme un liquide avec une
 * petite vague, la coche se trace, et les barres poussent avec des compteurs
 * qui défilent. 4,6 s en tout (`DUREE_DE_REVELATION_MS`), dont le temps de lire
 * la répartition.
 *
 * Les durées sont celles des maquettes du 29 septembre 2026, et vivent dans
 * lib/multi/royale-scene.ts, où un test garde leur ordre.
 *
 * ---------------------------------------------------------------------------
 * ELLE ATTEND D'ÊTRE DÉCOUVERTE
 * ---------------------------------------------------------------------------
 * L'écran est posé sous le passage dès la bascule, et la roue ne part qu'une
 * fois le passage entièrement rouvert (`departDansMs`, qui vient de
 * `departDeRevelation`). Elle partait au montage, au début de la réouverture :
 * la roue tournait sous le voile qui remontait, et on ratait son premier
 * tiers.
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Le mouvement lui-même : un état transitoire d'animation, qui se regarde. Ce
 * qui décide — l'ordre des tuiles, le tour de la roue, l'ordre des barres — est
 * pur et testé. Sous `prefers-reduced-motion`, l'écran arrive directement sur
 * son état final, lisible.
 */
export function RevelationDeRoyale({
  solution,
  parChoix,
  monChoix,
  repondants,
  ordreAffiche,
  departDansMs = 0,
}: {
  solution: string;
  parChoix: Record<string, number>;
  /** Ce que ce joueur a répondu, ou null s'il s'est tu. */
  monChoix: string | null;
  repondants: number;
  /** L'ordre dans lequel la question a été montrée sur cet écran, s'il est connu. */
  ordreAffiche: readonly string[] | null;
  /**
   * Dans combien de temps le passage aura fini de se rouvrir : la roue attend
   * jusque-là. Lu une fois, au montage — l'horloge de la révélation est la
   * sienne, pas celle de l'écran.
   */
  departDansMs?: number;
}) {
  const tuiles = ordreDesTuiles(ordreAffiche, solution, parChoix);
  const pas = pasDeLaRoulette(tuiles.length, tuiles.indexOf(solution));
  const barres = ordreDesBarres(tuiles, solution, parChoix);

  /**
   * L'instant de la révélation où l'on en est, par jalons. Un minuteur par
   * jalon, et non une horloge : la roulette a des pas de 70 ms, plus fins que
   * le battement de cent de l'écran, et elle ne court que sur cet écran.
   */
  const [instant, setInstant] = useState(() => (reducedMotion() ? Number.POSITIVE_INFINITY : -1));
  const [attenteMs] = useState(() => Math.max(0, Math.round(departDansMs)));
  useEffect(() => {
    if (reducedMotion()) return;
    const jalons = [...new Set([...pas.map((p) => p.ms), TITRE_DE_VERDICT_MS, EXTINCTION_MS, VAGUE_MS])];
    const minuteurs = jalons.map((ms) =>
      window.setTimeout(() => setInstant((avant) => Math.max(avant, ms)), ms + attenteMs),
    );
    return () => minuteurs.forEach((m) => window.clearTimeout(m));
    // Monté une fois par tour : la clé de la scène change avec lui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allumee = instant >= VAGUE_MS ? null : ([...pas].reverse().find((p) => p.ms <= instant)?.tuile ?? null);
  const titreFinal = instant >= TITRE_DE_VERDICT_MS;
  const eteintes = instant >= EXTINCTION_MS;
  const gagne = instant >= VAGUE_MS;
  const reduit = instant === Number.POSITIVE_INFINITY;

  return (
    <div data-royale-revelation="" className="mx-auto flex w-full max-w-3xl flex-col gap-5 pt-[max(5vh,4.5rem)]">
      <div className="flex flex-wrap items-baseline gap-3">
        <span
          key={titreFinal ? "verdict" : "suspense"}
          data-titre-revelation={titreFinal ? "verdict" : "suspense"}
          className={`candy-title text-3xl leading-none ${titreFinal && !reduit ? "royale-roulette-titre" : ""}`}
          style={{ color: titreFinal ? "var(--candy-win)" : "var(--candy-gold)" }}
        >
          {titreFinal ? "La bonne réponse" : "Et la bonne réponse est…"}
        </span>
        {monChoix === null && (
          <span className="text-xs font-black uppercase tracking-widest" style={{ color: "var(--candy-lose)" }}>
            Tu n&apos;as pas répondu
          </span>
        )}
      </div>

      <div className="candy-card flex flex-col gap-5 p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {tuiles.map((choix, i) => (
            <Tuile
              key={choix}
              choix={choix}
              juste={choix === solution}
              mien={monChoix === choix}
              compte={parChoix[choix] ?? 0}
              repondants={repondants}
              allumee={allumee === i}
              arret={allumee === i && instant >= pas.at(-1)!.ms}
              eteinte={eteintes && choix !== solution}
              gagne={gagne && choix === solution}
              reduit={reduit}
              departBarreMs={attenteMs + BARRES_MS + barres.indexOf(choix) * ECART_DES_BARRES_MS}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Tuile({
  choix,
  juste,
  mien,
  compte,
  repondants,
  allumee,
  arret,
  eteinte,
  gagne,
  reduit,
  departBarreMs,
}: {
  choix: string;
  juste: boolean;
  mien: boolean;
  compte: number;
  repondants: number;
  allumee: boolean;
  /** La roue vient de s'arrêter sur elle : le halo bat une fois. */
  arret: boolean;
  eteinte: boolean;
  gagne: boolean;
  reduit: boolean;
  departBarreMs: number;
}) {
  const part = repondants > 0 ? Math.round((compte / repondants) * 100) : 0;
  // Les compteurs défilent, calés sur la barre qui pousse.
  const affiche = useCountUp(compte, 700, departBarreMs);
  const fini = affiche === compte;
  const monFaux = mien && !juste && (eteinte || reduit);

  const style: CSSProperties = {
    background: "var(--card)",
    borderColor: gagne
      ? "var(--candy-win)"
      : monFaux
        ? "var(--candy-lose)"
        : "color-mix(in srgb, var(--foreground) 15%, transparent)",
    boxShadow: gagne
      ? "0 5px 0 color-mix(in srgb, var(--candy-win) 40%, transparent)"
      : "0 5px 0 color-mix(in srgb, var(--foreground) 18%, transparent)",
    opacity: eteinte && !mien ? 0.52 : 1,
    filter: eteinte && !mien ? "grayscale(.55)" : undefined,
  };

  return (
    <div
      data-proposition-revelee={choix}
      data-juste={juste ? "" : undefined}
      data-mien={mien ? "" : undefined}
      data-allumee={allumee ? "" : undefined}
      className={`royale-roulette-tuile relative flex flex-col gap-3 overflow-hidden rounded-3xl border-[3px] p-4 ${
        gagne ? "royale-roulette-tuile--gagne" : ""
      } ${monFaux && !reduit ? "royale-tressaut" : ""}`}
      style={style}
    >
      {/* Le vert monte comme un liquide, avec une petite vague à sa surface. */}
      {juste && (gagne || reduit) && (
        <span className="royale-roulette-liquide absolute inset-0" style={{ background: "var(--candy-win-deep)" }}>
          <svg className="royale-roulette-vague" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 6 Q15 0 30 6 T60 6 T90 6 T120 6 V12 H0Z" fill="var(--candy-win-deep)" />
          </svg>
        </span>
      )}
      {/* Le halo de la roulette : la lumière qui passe de tuile en tuile. */}
      <span
        aria-hidden="true"
        className={`royale-roulette-halo absolute inset-0 rounded-[inherit] ${arret ? "royale-roulette-halo--arret" : ""}`}
        style={{ opacity: allumee ? 1 : 0 }}
      />

      <div className="relative flex items-center gap-3">
        {juste && (gagne || reduit) ? (
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="royale-roulette-marque shrink-0">
            <path
              className="royale-roulette-coche"
              d="M7 17.5 13 23.5 25.5 9.5"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="40"
              strokeDashoffset="0"
            />
          </svg>
        ) : monFaux ? (
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
            <path d="M9 9 23 23 M23 9 9 23" fill="none" stroke="var(--candy-lose)" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        ) : null}
        <span
          className="text-lg font-black"
          style={{ color: juste && (gagne || reduit) ? "#ffffff" : "var(--foreground)", transition: "color 500ms" }}
        >
          {choix}
        </span>
        {monFaux && (
          <span
            className="ml-auto shrink-0 text-[0.6rem] font-black uppercase tracking-widest"
            style={{ color: "var(--candy-lose)" }}
          >
            Ton choix
          </span>
        )}
      </div>

      <div className="relative flex flex-col gap-1.5">
        <div
          className="h-2.5 overflow-hidden rounded-full"
          style={{ background: juste && (gagne || reduit) ? "rgba(13,4,24,.35)" : "var(--accent)" }}
        >
          <div
            className="royale-roulette-part h-full rounded-full"
            style={{
              width: `${part}%`,
              animationDelay: `${departBarreMs}ms`,
              background: juste && (gagne || reduit) ? "#ffffff" : monFaux ? "var(--candy-lose)" : "var(--muted-foreground)",
            }}
          />
        </div>
        <span
          className="text-xs font-extrabold tabular-nums"
          style={{ color: juste && (gagne || reduit) ? "#ffffff" : "var(--muted-foreground)" }}
        >
          {affiche} sur {repondants}
          {fini && juste && compte > 0 ? (compte > 1 ? " l’ont trouvée" : " l’a trouvée") : ""}
        </span>
      </div>
    </div>
  );
}
