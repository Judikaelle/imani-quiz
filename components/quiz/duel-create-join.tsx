"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelAction, joinDuelAction, joinLatestDuelAction } from "@/app/duel/actions";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { Stepper } from "@/components/quiz/stepper";
import { NAV_FORWARD } from "@/lib/nav/transition";
import type { ThemeWithCount } from "@/lib/quiz/queries";

const QUESTION_COUNTS = [5, 10, 15, 20];
const TIMER_OPTIONS = [10, 15, 20, 30];

const inputClass =
  "rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-sm font-semibold outline-none transition focus:border-foreground/35";

// Split into two panels (rather than kept as one component showing both
// blocks) so app/(menu)/duel/page.tsx can slot each into its own tab —
// create and join are never needed on screen at the same time, so the
// small duplication of pending/error state below is simpler than sharing it.

export function DuelCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const router = useRouter();
  const [count, setCount] = useState(10);
  /**
   * Le mode reste « qcm », et le sélecteur a disparu.
   *
   * Les 127 questions en texte libre existent, mais aucune n'est rattachée à
   * un thème de culture générale — les vingt qu'offre le duel n'en portent pas
   * une seule. Choisir « Texte libre » échouait donc systématiquement sur
   * « Aucune question disponible », avec ou sans thème : l'interface promettait
   * un mode que le contenu ne pouvait pas honorer.
   *
   * Le moteur sait toujours le jouer, et les duels déjà enregistrés gardent
   * leur mode. Il suffira de rendre ces trois lignes le jour où des questions
   * libres seront rattachées à des thèmes cg-.
   */
  const mode = "qcm" as const;
  const [timerSeconds, setTimerSeconds] = useState(15);
  // Plusieurs matières possibles : la valeur est la colonne telle quelle,
  // slugs séparés par des virgules, ou null pour tout le corpus.
  const [theme, setTheme] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const create = (againstBot = false) => {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createDuelAction({ count, mode, timerSeconds, theme, againstBot });
        router.push(`/duel/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible pour ce thème/mode — essaie un autre réglage.");
      }
    });
  };

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-3 font-black">Créer un duel</h2>
      <div className="mb-3 grid grid-cols-2 gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Questions</span>
          <Stepper value={count} options={QUESTION_COUNTS} onChange={setCount} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Temps par question</span>
          <Stepper value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v}s`} onChange={setTimerSeconds} />
        </label>
        {/* Un <div> et non un <label> : voir la prop `etiquette` du
            sélecteur — un libellé autour d'un bouton lui vole son nom. */}
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Matières</span>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </div>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">Tu reçois un code à partager une fois créé.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => create(false)}
          // Le geste qu'on vient faire ici, plutôt que le premier réglage.
          data-gamepad-default=""
          className="candy-btn px-4 py-2.5 text-sm text-white disabled:opacity-50"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          Créer un duel
        </button>
        {/* Le bot répond, rien de plus : de quoi voir tourner une partie
            entière sans mobiliser quelqu'un en face. */}
        <button
          type="button"
          disabled={pending}
          onClick={() => create(true)}
          className="candy-btn bg-card px-4 py-2.5 text-sm disabled:opacity-50"
        >
          🤖 Contre le bot
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function DuelJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Sans code, on rejoint le dernier duel en attente — pratique tant qu'on
  // n'est que deux à jouer, à retirer si l'app s'ouvre à d'autres joueurs.
  const join = () => {
    setError(null);
    startTransition(async () => {
      const result = code.trim() ? await joinDuelAction(code) : await joinLatestDuelAction();
      if ("error" in result) {
        setError(
          result.error === "full"
            ? "Ce duel est déjà complet."
            : code.trim()
              ? "Code introuvable."
              : "Aucun duel en attente — crées-en un.",
        );
        return;
      }
      router.push(`/duel/${result.id}`, { transitionTypes: [NAV_FORWARD] });
    });
  };

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-2 font-black">Rejoindre un duel</h2>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Code (facultatif)"
          maxLength={5}
          className={`${inputClass} flex-1 tracking-[0.2em]`}
        />
        <button
          type="button"
          disabled={pending}
          onClick={join}
          className="candy-btn bg-card px-4 py-2.5 text-sm disabled:opacity-50"
        >
          Rejoindre
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}
