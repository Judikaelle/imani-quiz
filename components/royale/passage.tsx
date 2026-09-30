"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import { type EtatDePassage, type PassageId, PROFILS_DE_PASSAGE } from "@/lib/multi/passages";

/**
 * Le passage d'écran du Battle Royale : le voile, le rideau ou l'iris. Le
 * travelling n'a rien à peindre par-dessus — il fond un écran dans l'autre,
 * et c'est `ScenesDeRoyale` qui s'en charge.
 *
 * NE DÉCIDE RIEN. La phase et le temps qui s'y est écoulé viennent de
 * `passageDEntree` ou `passageDeSortie` (lib/multi/passages.ts), relus à
 * chaque battement de l'horloge. Chaque animation est montée avec un retard
 * NÉGATIF — le temps déjà passé dans sa phase —, posé UNE fois (`aLHeure`) :
 * réécrit à chaque battement, il la faisait courir deux fois trop vite.
 *
 * `cible` désigne, pour l'iris, l'élément sur lequel se refermer puis se
 * rouvrir : la figure du joueur, sa tuile — une liste de sélecteurs, par
 * ordre de préférence, dont on prend le premier élément VISIBLE (une figure
 * existe deux fois, dans la bande étroite et dans les colonnes, et l'une des
 * deux est cachée). Introuvable, l'iris se referme sur le centre de l'écran.
 */
export function PassageDeRoyale({
  id,
  etat,
  cible,
}: {
  id: PassageId;
  etat: EtatDePassage;
  cible?: readonly string[];
}) {
  if (etat.phase === null || id === "travelling") return null;
  const profil = PROFILS_DE_PASSAGE[id];
  // Le temps depuis le début de la fermeture, pour ce qui court d'une phase à
  // l'autre sans s'arrêter à la frontière (le médaillon du rideau).
  const depuisDebut =
    etat.phase === "ferme" ? etat.depuisPhaseMs : etat.phase === "tient" ? profil.fermeMs + etat.depuisPhaseMs : null;

  if (id === "voile") return <Voile etat={etat} />;
  if (id === "rideau") return <Rideau etat={etat} depuisDebut={depuisDebut} />;
  return <Iris etat={etat} cible={cible} />;
}

function Voile({ etat }: { etat: EtatDePassage }) {
  const { fermeMs, ouvreMs } = PROFILS_DE_PASSAGE.voile;
  const style: CSSProperties =
    etat.phase === "tient" ? {} : { animationDuration: `${etat.phase === "ferme" ? fermeMs : ouvreMs}ms` };
  return (
    <div
      ref={aLHeure(etat.phase ?? "", retard(etat.depuisPhaseMs))}
      aria-hidden="true"
      data-passage="voile"
      data-phase={etat.phase}
      className="royale-voile"
      style={style}
    >
      <span className="candy-title text-5xl" style={{ color: "var(--candy-ink)" }}>
        Royale
      </span>
    </div>
  );
}

/**
 * Le rideau de théâtre : deux pans de velours sous leur lambrequin, un
 * médaillon « Royale » au milieu pendant qu'il tient fermé.
 *
 * Le médaillon éclot juste avant que les pans ne se rejoignent et tient tant
 * que le rideau tient : son horloge court par-dessus la frontière des deux
 * phases, d'où `depuisDebut`. Ses instants se déduisent du profil — écrits en
 * dur, ils étaient ceux du rideau de 3,4 s, et le médaillon aurait éclos
 * après la réouverture du rideau raccourci.
 */
/** Le temps que met le médaillon à éclore, et le lambrequin à tomber ou remonter. */
const ECLOSION_MS = 300;
const LAMBREQUIN_MS = 400;

function Rideau({ etat, depuisDebut }: { etat: EtatDePassage; depuisDebut: number | null }) {
  const { fermeMs, ouvreMs } = PROFILS_DE_PASSAGE.rideau;
  const ouvre = etat.phase === "ouvre";
  const pan = (cote: "g" | "d"): CSSProperties =>
    etat.phase === "tient"
      ? {}
      : { animationName: `rideau-${ouvre ? "ouvre" : "ferme"}-${cote}`, animationDuration: `${ouvre ? ouvreMs : fermeMs}ms` };
  const lambrequin: CSSProperties = { animationName: ouvre ? "rideau-lambrequin-monte" : "rideau-lambrequin-tombe" };
  const medaillon: CSSProperties = ouvre
    ? { animationName: "rideau-medaillon-part", animationDuration: "220ms" }
    : { animationName: "rideau-medaillon-eclot", animationDuration: `${ECLOSION_MS}ms` };
  // Le lambrequin remonte en dernier, quand les pans ont presque fini de s'ouvrir.
  const remonteApresMs = Math.max(0, ouvreMs - LAMBREQUIN_MS);

  return (
    <div aria-hidden="true" data-passage="rideau" data-phase={etat.phase} className="royale-rideau">
      <div
        ref={aLHeure(etat.phase ?? "", retard(etat.depuisPhaseMs))}
        className="royale-rideau__pan royale-rideau__pan--g"
        style={pan("g")}
      />
      <div
        ref={aLHeure(etat.phase ?? "", retard(etat.depuisPhaseMs))}
        className="royale-rideau__pan royale-rideau__pan--d"
        style={pan("d")}
      />
      <div
        ref={aLHeure(ouvre ? "monte" : "tombe", ouvre ? retard(etat.depuisPhaseMs, remonteApresMs) : retard(depuisDebut ?? 0))}
        className="royale-rideau__lambrequin"
        style={{ ...lambrequin, animationDuration: `${LAMBREQUIN_MS}ms` }}
      />
      <div
        ref={aLHeure(
          ouvre ? "part" : "eclot",
          ouvre ? retard(etat.depuisPhaseMs) : retard(depuisDebut ?? 0, Math.max(0, fermeMs - ECLOSION_MS / 2)),
        )}
        className="royale-rideau__medaillon"
        style={medaillon}
      >
        <span className="candy-title">Royale</span>
      </div>
    </div>
  );
}

/**
 * L'iris : un cercle qui se referme sur ta figure, comme une caméra qui te
 * cherche dans la salle, puis se rouvre sur l'écran suivant.
 *
 * LA POSITION SE MESURE, ELLE NE SE CALCULE PAS : la figure est là où la mise
 * en page l'a posée. On la lit au début de chaque phase qui bouge — la
 * fermeture sur l'écran qui part, la réouverture sur celui qui arrive —, et on
 * l'écrit directement dans les variables CSS de l'iris : aucun état React à
 * tenir, aucun rendu de plus.
 */
function premierVisible(selecteurs: readonly string[]): HTMLElement | null {
  for (const selecteur of selecteurs) {
    for (const el of document.querySelectorAll<HTMLElement>(selecteur)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

function Iris({ etat, cible }: { etat: EtatDePassage; cible?: readonly string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const phase = etat.phase;
  const depuis = etat.depuisPhaseMs;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || phase === "tient") return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const vise = cible ? premierVisible(cible) : null;
    const r = vise?.getBoundingClientRect();
    const x = r && r.width > 0 ? r.left + r.width / 2 : W / 2;
    const y = r && r.height > 0 ? r.top + r.height / 2 : H / 2;
    const petit = Math.max(28, Math.max(r?.width ?? 0, r?.height ?? 0) * 0.95);
    const grand = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 8;
    el.style.setProperty("--iris-x", `${x}px`);
    el.style.setProperty("--iris-y", `${y}px`);
    el.style.setProperty("--iris-petit", `${petit}px`);
    el.style.setProperty("--iris-grand", `${grand}px`);
    // La figure visée grossit un instant quand le cercle s'arrête sur elle —
    // aux deux tiers de la fermeture, là où `iris-ferme` pose son petit rayon.
    const arretMs = Math.round((PROFILS_DE_PASSAGE.iris.fermeMs * 2) / 3);
    if (phase === "ferme" && vise && depuis < arretMs && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      vise.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], {
        duration: 240,
        delay: arretMs - depuis,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      });
    }
    // Mesuré une fois par phase : la figure ne bouge pas pendant qu'on la vise,
    // et relire la mise en page à chaque battement ne servirait à rien.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, cible?.join(",")]);

  const { fermeMs, ouvreMs } = PROFILS_DE_PASSAGE.iris;
  const style: CSSProperties =
    phase === "tient"
      ? {}
      : {
          animationName: phase === "ferme" ? "iris-ferme" : "iris-ouvre",
          animationDuration: `${phase === "ferme" ? fermeMs : ouvreMs}ms`,
        };
  const alHeure = aLHeure(phase ?? "", retard(depuis));
  return (
    <div
      ref={(el) => {
        ref.current = el;
        alHeure(el);
      }}
      aria-hidden="true"
      data-passage="iris"
      data-phase={phase}
      className="royale-iris"
      style={style}
    >
      <span className="royale-iris__anneau" />
    </div>
  );
}
