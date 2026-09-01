"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelMatchAction, joinDuelMatchAction, joinLatestDuelMatchAction } from "@/app/duel/match/actions";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { Stepper } from "@/components/quiz/stepper";
import {
  ALL_THEMES,
  MATCH_ROUND_COUNTS,
  MATCH_ROUND_QUESTION_COUNTS,
  MATCH_THEME_MODE_LABELS,
  MATCH_THEME_MODES,
  type MatchThemeMode,
  RANDOM_THEME,
  roundsToWin,
} from "@/lib/duel/match-format";
import { NAV_FORWARD } from "@/lib/nav/transition";
import type { ThemeWithCount } from "@/lib/quiz/queries";

const TIMER_OPTIONS = [10, 15, 20, 30];

const inputClass =
  "rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-sm font-semibold outline-none transition focus:border-foreground/35";

// Split into two panels — see the equivalent comment in duel-create-join.tsx.
// Themes are chosen here but resolved server-side (lib/duel/match.ts) and,
// whichever mode is picked, never shown to either player before the round
// they belong to actually starts.

export function DuelMatchCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const router = useRouter();
  const [maxRounds, setMaxRounds] = useState(3);
  const [roundQuestions, setRoundQuestions] = useState(5);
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
  const [themeMode, setThemeMode] = useState<MatchThemeMode>("random-per-round");
  // Indexé par manche, jamais retaillé quand maxRounds change : les entrées
  // au-delà sont ignorées, et repasser à un format plus long retrouve ce qui
  // avait déjà été choisi.
  const [roundThemes, setRoundThemes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Un compte de démo joue sur le pool local, qui n'a pas de thèmes : le
  // serveur les force à null, donc autant ne pas proposer le réglage.
  const themesAvailable = themes.length > 0;

  const create = (againstBot = false) => {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createDuelMatchAction({
          maxRounds,
          roundQuestions,
          mode,
          timerSeconds,
          againstBot,
          themeMode,
          themes: Array.from({ length: maxRounds }, (_, i) => roundThemes[i] ?? RANDOM_THEME),
        });
        router.push(`/duel/match/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible — essaie un autre réglage.");
      }
    });
  };

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-3 font-black">Créer des Playoffs</h2>

      <div className="mb-3 grid grid-cols-2 gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Manches</span>
          <Stepper value={maxRounds} options={MATCH_ROUND_COUNTS} label={(n) => `BO${n}`} onChange={setMaxRounds} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Questions par manche</span>
          <Stepper value={roundQuestions} options={MATCH_ROUND_QUESTION_COUNTS} onChange={setRoundQuestions} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Temps par question</span>
          <Stepper value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v}s`} onChange={setTimerSeconds} />
        </label>
      </div>

      {themesAvailable && (
        <div className="mb-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Thèmes</span>
            <Stepper
              value={themeMode}
              options={[...MATCH_THEME_MODES]}
              label={(v) => MATCH_THEME_MODE_LABELS[v]}
              onChange={setThemeMode}
            />
          </label>
          {/* Le troisième choix ne se devinait pas : un sélecteur qui affiche
              « Aléatoire par manche » n'annonce pas qu'il en cache un autre
              deux crans plus loin. On le dit, tant qu'on n'y est pas. */}
          {themeMode !== "manual" && (
            <p className="mt-1 text-xs text-muted-foreground">
              ▶ jusqu&apos;à « {MATCH_THEME_MODE_LABELS.manual} » pour fixer le thème de chaque manche.
            </p>
          )}

          {themeMode === "manual" && (
            // Pas de hauteur bornée ni de défilement ici : sept manches au
            // plus, ça tient. Le cadre coupait deux choses qui doivent en
            // sortir — le contour jaune de la sélection manette sur la
            // première ligne, et le menu déroulant des matières, qui se pose
            // sous son bouton et tombait donc hors du cadre.
            <div className="mt-2 space-y-1.5">
              {Array.from({ length: maxRounds }, (_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-xs text-muted-foreground">Manche {i + 1}</span>
                  <span className="min-w-0 flex-1">
                    {/* Le même sélecteur qu'à la création d'un duel : une
                        manche peut porter plusieurs matières, et « aléatoire »
                        reste une ligne du menu plutôt qu'un cran de plus dans
                        un pas-à-pas. ALL_THEMES et « rien de coché » disent la
                        même chose ici, on les traduit l'un en l'autre. */}
                    <MatieresPicker
                      themes={themes}
                      sentinelles={[{ value: RANDOM_THEME, label: "🎲 Aléatoire" }]}
                      value={
                        (roundThemes[i] ?? RANDOM_THEME) === ALL_THEMES ? null : (roundThemes[i] ?? RANDOM_THEME)
                      }
                      onChange={(v) => setRoundThemes((prev) => ({ ...prev, [i]: v ?? ALL_THEMES }))}
                      etiquette={`Manche ${i + 1}`}
                    />
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="mb-3 text-xs text-muted-foreground">
        Premier à {roundsToWin(maxRounds)} manches gagnées.{" "}
        {themeMode === "manual"
          ? "Chaque manche garde son thème secret jusqu'à ce qu'elle commence — ton adversaire ne verra pas le programme."
          : "Thème de chaque manche tiré au hasard, révélé seulement au début de celle-ci — même toi, tu ne le sais pas à l'avance."}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => create(false)}
          data-gamepad-default=""
          className="candy-btn px-4 py-2.5 text-sm text-white disabled:opacity-50"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          Créer les Playoffs
        </button>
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

export function DuelMatchJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Sans code, on rejoint les derniers Playoffs en attente — même raccourci
  // que côté duel, et pratique tant qu'on n'est que deux à jouer.
  const join = () => {
    setError(null);
    startTransition(async () => {
      const result = code.trim() ? await joinDuelMatchAction(code) : await joinLatestDuelMatchAction();
      if ("error" in result) {
        setError(
          result.error === "full"
            ? "Ces Playoffs sont déjà complets."
            : code.trim()
              ? "Code introuvable."
              : "Aucuns Playoffs en attente — crées-en.",
        );
        return;
      }
      router.push(`/duel/match/${result.id}`, { transitionTypes: [NAV_FORWARD] });
    });
  };

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-2 font-black">Rejoindre des Playoffs</h2>
      <p className="mb-3 text-xs text-muted-foreground">Sans code, tu rejoins les derniers Playoffs en attente.</p>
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
