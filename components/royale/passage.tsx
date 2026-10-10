"use client";

import type { CSSProperties } from "react";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import { type EtatDePassage, type PassageId, PROFILS_DE_PASSAGE } from "@/lib/multi/passages";

/**
 * Le passage d'écran du Battle Royale : le voile ou le rideau. Le
 * travelling n'a rien à peindre par-dessus — il fond un écran dans l'autre,
 * et c'est `ScenesDeRoyale` qui s'en charge.
 *
 * NE DÉCIDE RIEN. La phase et le temps qui s'y est écoulé viennent de
 * `passageDEntree` ou `passageDeSortie` (lib/multi/passages.ts), relus à
 * chaque battement de l'horloge. Chaque animation est montée avec un retard
 * NÉGATIF — le temps déjà passé dans sa phase —, posé UNE fois (`aLHeure`) :
 * réécrit à chaque battement, il la faisait courir deux fois trop vite.
 */
export function PassageDeRoyale({ id, etat }: { id: PassageId; etat: EtatDePassage }) {
  if (etat.phase === null || id === "travelling") return null;
  const profil = PROFILS_DE_PASSAGE[id];
  // Le temps depuis le début de la fermeture, pour ce qui court d'une phase à
  // l'autre sans s'arrêter à la frontière (le médaillon du rideau).
  const depuisDebut =
    etat.phase === "ferme" ? etat.depuisPhaseMs : etat.phase === "tient" ? profil.fermeMs + etat.depuisPhaseMs : null;

  if (id === "voile") return <Voile etat={etat} />;
  return <Rideau etat={etat} depuisDebut={depuisDebut} />;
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
