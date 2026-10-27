"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { creerPartieMatchAction, rejoindrePartieMatchAction } from "@/app/multi/match/actions";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { IconePlayoffs, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { RangeeDeReglages, Reglage } from "@/components/quiz/reglages-en-rangee";
import {
  ALL_THEMES,
  MATCH_ROUND_COUNTS,
  MATCH_ROUND_QUESTION_COUNTS,
  MATCH_THEME_MODE_LABELS,
  MATCH_THEME_MODES,
  type MatchThemeMode,
  RANDOM_THEME,
  roundsToWin,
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
 * Créer des Playoffs à plusieurs, ou en rejoindre.
 *
 * Calque de DuelMatchCreatePanel, à un écart près : « Lancer les Playoffs »
 * crée toujours le salon du match et s'arrête là, quel que soit le nombre de
 * bots — jamais la manche 1 toute seule. Un match a besoin de son propre
 * salon (voir creerPartieMatch dans lib/multi/match.ts), pour les mêmes
 * raisons qu'une partie rapide : lancer dès qu'il y a de quoi jouer
 * fermerait la porte à qui rejoint ensuite.
 *
 * @param format Le nombre de manches, quand il est déjà choisi ailleurs.
 *
 * L'écran Multijoueur porte désormais le format en tête de sa configuration,
 * et passe ici celui qu'on y a pris ; le panneau n'affiche alors pas ses
 * propres cartes, qui feraient deux fois le même choix sur un seul écran.
 * Laissé vide — c'est le cas de `/multi/match`, qui reste servi pour les liens
 * directs — le panneau garde ses trois cartes et son état, comme avant.
 */
export function MultiMatchCreatePanel({ themes, format }: { themes: ThemeWithCount[]; format?: number }) {
  const router = useRouter();
  const [maxRoundsLocal, setMaxRoundsLocal] = useState(3);
  const maxRounds = format ?? maxRoundsLocal;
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
    <div className="flex flex-col gap-4">
      {/* LE CHOIX QUI COMPTE, EN TROIS CARTES — voir DuelMatchCreatePanel. */}
      {format === undefined && (
      <fieldset className="mb-4 border-0 p-0">
        <legend className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
          Le format
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {MATCH_ROUND_COUNTS.map((n) => {
            const choisi = n === maxRounds;
            return (
              <button
                key={n}
                type="button"
                aria-pressed={choisi}
                onClick={() => setMaxRoundsLocal(n)}
                className="candy-card flex flex-col gap-1 p-4 text-left transition"
                style={
                  choisi
                    ? { background: "color-mix(in srgb, var(--candy-magic) 22%, var(--card))", borderColor: "var(--candy-magic)" }
                    : undefined
                }
              >
                <span className="candy-title text-3xl leading-none" style={{ color: choisi ? "var(--foreground)" : "var(--muted-foreground)" }}>
                  BO{n}
                </span>
                <span className="text-xs font-bold text-muted-foreground">Le premier à {roundsToWin(n)} manches.</span>
                <span aria-hidden="true" className="mt-1 flex gap-1">
                  {Array.from({ length: n }, (_, i) => (
                    <span
                      key={i}
                      className="h-2 w-5 rounded"
                      style={{ background: choisi ? "var(--candy-magic)" : "var(--border)" }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
      )}

      <RangeeDeReglages titre="Chaque manche">
        <Reglage nom="Questions" enveloppe="div">
          <Crans value={roundQuestions} options={MATCH_ROUND_QUESTION_COUNTS} etiquette="Questions par manche" onChange={setRoundQuestions} />
        </Reglage>
        <Reglage nom="Temps" enveloppe="div">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Reglage>
        <Reglage nom="Bots" enveloppe="div" seul>
          <Crans value={bots} options={BOT_COUNTS} etiquette="Bots à la table" onChange={setBots} />
        </Reglage>
      </RangeeDeReglages>

      {themesAvailable && (
        <div className="candy-panel p-4 text-sm">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
              Le programme
            </h2>
            <span className="ml-auto">
              <Crans
                value={themeMode}
                options={[...MATCH_THEME_MODES]}
                label={(v) => MATCH_THEME_MODE_LABELS[v]}
                etiquette="Le programme"
                onChange={setThemeMode}
              />
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {themeMode === "all"
              ? "Chaque manche mélange des questions de toutes les matières."
              : themeMode === "random-per-round"
                ? "Chaque manche tire une seule matière au hasard, révélée au début de la manche — même toi, tu ne la sais pas d'avance."
                : "Une matière par manche, ou toutes, ou une au hasard. Chaque manche garde la sienne secrète jusqu'à ce qu'elle commence."}
          </p>

          {themeMode === "manual" && (
            <div className="mt-2 space-y-1.5">
              {Array.from({ length: maxRounds }, (_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-xs text-muted-foreground">Manche {i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <MatieresPicker
                      themes={themes}
                      sentinelles={[{ value: RANDOM_THEME, label: "🎲 Une matière au hasard" }]}
                      value={(roundThemes[i] ?? ALL_THEMES) === ALL_THEMES ? null : roundThemes[i]}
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

      <PorteDeJeu
        titre="Lancer les Playoffs"
        note={bots > 0 ? `Tu reçois un code à partager — avec ${bots} bot${bots > 1 ? "s" : ""} déjà à table.` : "Tu reçois un code à partager."}
        resume={`BO${maxRounds} · ${roundQuestions} questions par manche · ${timerSeconds} s`}
        teinte="var(--candy-magic)"
        bordure="#6f3fd0"
        encre="#150a2c"
        principal
        enCours={pending}
        onClick={lancer}
      >
        <IconePlayoffs />
      </PorteDeJeu>
      {error && <p className="mt-2 text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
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
            ? "Ces Playoffs sont déjà complets — huit personnes, c'est le maximum."
            : code.trim()
              ? "Code introuvable, ou les Playoffs ont déjà commencé."
              : "Aucuns Playoffs en attente — crées-en.",
        );
        return;
      }
      router.push(`/multi/match/${result.id}`, { transitionTypes: [NAV_FORWARD] });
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
