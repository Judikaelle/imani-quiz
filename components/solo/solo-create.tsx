"use client";

import { useState, useTransition } from "react";
import { creerSeanceAction } from "@/app/solo/actions";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { Stepper } from "@/components/quiz/stepper";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { SOLO_QUESTION_COUNTS } from "@/lib/solo/queries";

/**
 * Trois réglages, et on part.
 *
 * Le temps par question n'est pas proposé : il vient du chrono ordinaire, et
 * s'allonge tout seul pour les questions longues (voir questionTimerSeconds).
 * Un réglage de plus sur un écran qu'on ouvre pour réviser dix minutes,
 * c'est un réglage qu'on subit.
 */
export function SoloCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const [count, setCount] = useState(10);
  const [theme, setTheme] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-3 font-black">Nouvelle séance</h2>
      <div className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Questions</span>
          <Stepper value={count} options={[...SOLO_QUESTION_COUNTS]} onChange={setCount} />
        </label>
        {/* Un <div> et non un <label> : un libellé autour d'un bouton lui vole
            son nom accessible. */}
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Matières</span>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </div>
      </div>

      <button
        type="button"
        disabled={enCours}
        data-gamepad-default=""
        onClick={() =>
          demarrer(async () => {
            setErreur(null);
            try {
              await creerSeanceAction({ count, theme });
            } catch (e) {
              // `redirect()` lève pour naviguer : ce n'est pas une panne.
              if (e instanceof Error && e.message.includes("NEXT_REDIRECT")) throw e;
              setErreur("Aucune question disponible pour ces matières — essaie un autre réglage.");
            }
          })
        }
        className="candy-btn px-6 py-2.5 text-sm text-white disabled:opacity-50"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        {enCours ? "On prépare…" : "Commencer"}
      </button>
      {erreur && <p className="mt-2 text-xs text-red-400">{erreur}</p>}
    </div>
  );
}
