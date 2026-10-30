"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { creerPartieMatchAction, rejoindrePartieMatchAction } from "@/app/multi/match/actions";
import { Affiche, Ajustements, Tuile } from "@/components/quiz/affiche";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { COULEURS_DES_MODES, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import {
  ALL_THEMES,
  MATCH_ROUND_QUESTION_COUNTS,
  MATCH_THEME_MODE_LABELS,
  MATCH_THEME_MODES,
  type MatchThemeMode,
  RANDOM_THEME,
} from "@/lib/multi/match-format";
import { MULTI_MAX_JOUEURS } from "@/lib/multi/regles";
import { CRANS } from "@/lib/multi/reglages-du-salon";
import { NAV_FORWARD } from "@/lib/nav/transition";
import type { ThemeWithCount } from "@/lib/quiz/queries";

const TIMER_OPTIONS = CRANS.temps;
/** Même choix que l'écran de création d'une partie rapide. */
const BOT_COUNTS = [0, 1, 3, MULTI_MAX_JOUEURS - 1];

const inputClass =
  "rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-sm font-semibold outline-none transition focus:border-foreground/35";

/**
 * Créer des Playoffs à plusieurs.
 *
 * Calque de DuelMatchCreatePanel, à un écart près : « Lancer les Playoffs »
 * crée toujours le salon du match et s'arrête là, quel que soit le nombre de
 * bots — jamais la manche 1 toute seule. Un match a besoin de son propre
 * salon (voir creerPartieMatch dans lib/multi/match.ts), pour les mêmes
 * raisons qu'une partie rapide : lancer dès qu'il y a de quoi jouer
 * fermerait la porte à qui rejoint ensuite.
 *
 * Le format vient de l'écran Multijoueur (`MultiConfig`), qui le passe ici
 * avec sa tuile : `/multi/match` est le même écran, ouvert sur un BO3.
 */
export function MultiMatchCreatePanel({
  themes,
  format: maxRounds,
  tuileDuFormat,
  jaiUnCode,
}: {
  themes: ThemeWithCount[];
  format: number;
  tuileDuFormat: ReactNode;
  /** « J'ai un code », au bout du titre des réglages. */
  jaiUnCode: ReactNode;
}) {
  const router = useRouter();
  const [roundQuestions, setRoundQuestions] = useState(5);
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [bots, setBots] = useState(0);
  // Toutes les matières par défaut (Pierre, 27 octobre 2026) — voir MATCH_THEME_MODES.
  const [themeMode, setThemeMode] = useState<MatchThemeMode>("all");
  // Indexé par manche, jamais retaillé quand maxRounds change : les entrées
  // au-delà sont ignorées, et repasser à un format plus long retrouve ce qui
  // avait déjà été choisi.
  const [roundThemes, setRoundThemes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Un compte de démo joue sur le pool local, qui n'a pas de thèmes.
  const themesAvailable = themes.length > 0;

  const lancer = () => {
    setError(null);
    startTransition(async () => {
      try {
        const cree = await creerPartieMatchAction({
          maxRounds,
          roundQuestions,
          timerSeconds,
          bots,
          themeMode,
          themes: Array.from({ length: maxRounds }, (_, i) => roundThemes[i] ?? ALL_THEMES),
        });
        if ("refus" in cree) {
          // Le quota des comptes de démonstration (lib/securite/quota.ts) :
          // un refus qui se dit, pas une panne.
          setError(cree.refus);
          return;
        }
        const { id } = cree;
        router.push(`/multi/match/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible pour la manche 1 — essaie un autre réglage.");
      }
    });
  };

  return (
    <>
      <Affiche
        surtitre="Multijoueur"
        titre="Playoffs"
        accroche="Plusieurs manches, de deux à huit — la même table du début à la fin."
        teinte={COULEURS_DES_MODES.multi.teinte}
      >
        <PorteDeJeu
          titre="Lancer les Playoffs"
          note={bots > 0 ? `Tu reçois un code à partager — avec ${bots} bot${bots > 1 ? "s" : ""} déjà à table.` : "Tu reçois un code à partager."}
          resume={`BO${maxRounds} · ${roundQuestions} questions par manche · ${timerSeconds} s · ${MATCH_THEME_MODE_LABELS[themeMode].toLowerCase()}`}
          {...COULEURS_DES_MODES.multi}
          principal
          enCours={pending}
          onClick={lancer}
        />
        {error && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
      </Affiche>

      <Ajustements titre="Ajuster les Playoffs" action={jaiUnCode}>
        {tuileDuFormat}
        <Tuile nom="Questions" valeur={roundQuestions} note="par manche">
          <Crans value={roundQuestions} options={MATCH_ROUND_QUESTION_COUNTS} etiquette="Questions par manche" onChange={setRoundQuestions} />
        </Tuile>
        <Tuile nom="Temps" valeur={`${timerSeconds} s`} note="pour répondre">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Tuile>
        <Tuile nom="Bots" valeur={bots} note="déjà à la table">
          <Crans value={bots} options={BOT_COUNTS} etiquette="Bots à la table" onChange={setBots} />
        </Tuile>

        {themesAvailable && (
          <Tuile
            nom="Les matières"
            large
            note={
              themeMode === "all"
                ? "Chaque manche mélange des questions de toutes les matières."
                : themeMode === "random-per-round"
                  ? "Chaque manche tire une seule matière au hasard, révélée au début de la manche — même toi, tu ne la sais pas d'avance."
                  : "Chaque manche garde la sienne secrète jusqu'à ce qu'elle commence."
            }
          >
            <Crans
              value={themeMode}
              options={[...MATCH_THEME_MODES]}
              label={(v) => MATCH_THEME_MODE_LABELS[v]}
              etiquette="Le programme"
              onChange={setThemeMode}
            />
            {/* Les manches côte à côte, et non l'une sous l'autre : à sept, la
                colonne passait sous la ligne de flottaison. */}
            {themeMode === "manual" && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 text-left">
                {Array.from({ length: maxRounds }, (_, i) => (
                  <div key={i} className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[0.65rem] font-bold text-muted-foreground">Manche {i + 1}</span>
                    <span className="min-w-0">
                      <MatieresPicker
                        themes={themes}
                        sentinelles={[{ value: RANDOM_THEME, label: "🎲 Une matière au hasard" }]}
                        value={(roundThemes[i] ?? ALL_THEMES) === ALL_THEMES ? null : roundThemes[i]}
                        onChange={(v) => setRoundThemes((prev) => ({ ...prev, [i]: v ?? ALL_THEMES }))}
                        etiquette={`Manche ${i + 1}`}
                        court
                      />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Tuile>
        )}
      </Ajustements>
    </>
  );
}

export function MultiMatchJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const rejoindre = () => {
    setError(null);
    startTransition(async () => {
      const result = await rejoindrePartieMatchAction(code);
      if ("error" in result) {
        setError(
          result.error === "full"
            ? code.trim()
              ? "Cette table est complète."
              : "Ces Playoffs sont déjà complets — huit personnes, c'est le maximum."
            : code.trim()
              ? "Code introuvable, ou la partie a déjà commencé."
              : "Aucuns Playoffs en attente — crées-en.",
        );
        return;
      }
      // Le code mène où il mène : une partie rapide ou une royale aussi.
      router.push(result.ou, { transitionTypes: [NAV_FORWARD] });
    });
  };

  return (
    <div className="candy-panel p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
          On t&apos;a donné un code ?
        </h2>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="XXXXX"
          maxLength={5}
          aria-label="Code des Playoffs"
          className={`${inputClass} min-w-0 flex-1 text-center font-mono tracking-[0.35em] placeholder:text-border`}
        />
        <button
          type="button"
          disabled={pending}
          onClick={rejoindre}
          className="candy-btn px-5 py-2.5 text-sm disabled:opacity-50"
          style={{ background: "var(--candy-p2)", borderColor: "var(--candy-p2-deep)", color: "#3a0d24" }}
        >
          Rejoindre
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Sans code, tu rejoins les derniers Playoffs en attente.</p>
      {error && <p className="mt-2 text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
  );
}
