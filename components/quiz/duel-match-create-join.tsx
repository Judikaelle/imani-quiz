"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelMatchAction, joinDuelMatchAction, joinLatestDuelMatchAction } from "@/app/duel/match/actions";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { IconePlayoffs, PorteContreLeBot, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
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
        const cree = await createDuelMatchAction({
          maxRounds,
          roundQuestions,
          mode,
          timerSeconds,
          againstBot,
          themeMode,
          themes: Array.from({ length: maxRounds }, (_, i) => roundThemes[i] ?? RANDOM_THEME),
        });
        if ("refus" in cree) {
          // Le quota des comptes de démonstration (lib/securite/quota.ts) :
          // un refus qui se dit, pas une panne.
          setError(cree.refus);
          return;
        }
        const { id } = cree;
        router.push(`/duel/match/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible — essaie un autre réglage.");
      }
    });
  };

  return (
    <div className="flex flex-col gap-4">

      {/* LE CHOIX QUI COMPTE, EN TROIS CARTES.

          Le format vivait dans un pas-à-pas « ◀ BO5 ▶ », à égalité visuelle
          avec le nombre de questions — alors que c'est lui qui décide de la
          longueur d'une soirée. Trois cartes le disent d'un coup, et chacune
          annonce ce qu'il faut gagner, ce qu'un « BO7 » ne dit à personne. */}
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
                onClick={() => setMaxRounds(n)}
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

      <RangeeDeReglages titre="Chaque manche">
        {/* Six durées de manche, contre quatre ailleurs : elles prennent la ligne. */}
        <Reglage nom="Questions" enveloppe="div" seul>
          <Crans value={roundQuestions} options={MATCH_ROUND_QUESTION_COUNTS} etiquette="Questions par manche" onChange={setRoundQuestions} />
        </Reglage>
        <Reglage nom="Temps" enveloppe="div">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Reglage>
      </RangeeDeReglages>

      {themesAvailable && (
        <div className="candy-panel p-4 text-sm">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
              Le programme
            </h2>
            {/* Deux crans plutôt que deux flèches : les deux choix tiennent
                sur une ligne, et une flèche cachait à l'autre qu'il existait.
                Le paragraphe dessous devait le dire à sa place. */}
            {/* Sans `min-w-0` : les deux libellés sont longs, et laisser le
                groupe rétrécir tronquait « Aléatoire par manche ». Il passe à
                la ligne plutôt que de se couper. */}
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
          {/* Le troisième choix ne se devinait pas : un sélecteur qui affiche
              « Aléatoire par manche » n'annonce pas qu'il en cache un autre
              deux crans plus loin. On le dit, tant qu'on n'y est pas. */}
          <p className="mt-2 text-xs text-muted-foreground">
            {themeMode === "manual"
              ? "Chaque manche garde son thème secret jusqu'à ce qu'elle commence — ton adversaire ne verra pas le programme."
              : "Tiré au hasard, révélé seulement au début de la manche — même toi, tu ne le sais pas à l'avance."}
          </p>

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

      <div className="grid gap-4 sm:grid-cols-2">
        <PorteDeJeu
          titre="Créer les Playoffs"
          note="Tu reçois un code à partager."
          resume={`BO${maxRounds} · ${roundQuestions} questions par manche · ${timerSeconds} s`}
          teinte="var(--candy-magic)"
          bordure="#6f3fd0"
          encre="#150a2c"
          principal
          enCours={pending}
          onClick={() => create(false)}
        >
          <IconePlayoffs />
        </PorteDeJeu>
        <PorteContreLeBot note="Tout de suite, sans attendre personne." enCours={pending} onClick={() => create(true)} />
      </div>
      {error && <p className="mt-2 text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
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
          onClick={join}
          className="candy-btn px-5 py-2.5 text-sm disabled:opacity-50"
          style={{ background: "var(--candy-p2)", borderColor: "var(--candy-p2-deep)", color: "#3a0d24" }}
        >
          Rejoindre
        </button>
      </div>
      {/* Sans code, on rejoint les derniers Playoffs en attente — dit ici
          plutôt qu'en titre, puisque c'est le repli et non le geste. */}
      <p className="mt-2 text-xs text-muted-foreground">Sans code, tu rejoins les derniers Playoffs en attente.</p>
      {error && <p className="mt-2 text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
  );
}
