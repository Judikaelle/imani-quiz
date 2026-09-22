"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { creerPartieAction, rejoindrePartieAction } from "@/app/multi/actions";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { IconeMulti, PorteContreLeBot, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { RangeeDeReglages, Reglage } from "@/components/quiz/reglages-en-rangee";
import { NAV_FORWARD } from "@/lib/nav/transition";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";

/** Les mêmes crans que le duel : on ne réapprend pas les réglages en changeant de mode. */
const QUESTION_COUNTS = [5, 10, 15, 20];
const TIMER_OPTIONS = [10, 15, 20, 30];

/**
 * Créer une partie à plusieurs, ou en rejoindre une.
 *
 * Le panneau du duel, et sa porte des bots — mais ici ils viennent à sept :
 * de quoi remplir la table seul, et voir ce que le projecteur raconte à huit.
 */
export function MultiCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const router = useRouter();
  const [count, setCount] = useState(10);
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [theme, setTheme] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const creer = (bots = 0) => {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await creerPartieAction({ count, timerSeconds, theme, bots });
        router.push(`/multi/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible pour ce thème — essaie un autre réglage.");
      }
    });
  };

  const resume = `${count} questions · ${timerSeconds} s · ${libelleDesMatieres(theme, (slug) => themes.find((t) => t.slug === slug)?.name)}`;

  return (
    <div className="flex flex-col gap-4">
      <RangeeDeReglages titre="Réglages de la partie">
        <Reglage nom="Questions" enveloppe="div">
          <Crans value={count} options={QUESTION_COUNTS} etiquette="Questions" onChange={setCount} />
        </Reglage>
        <Reglage nom="Temps" enveloppe="div">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Reglage>
        <Reglage nom="Matières" enveloppe="div" seul>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Reglage>
      </RangeeDeReglages>

      <div className="grid gap-4 sm:grid-cols-2">
        <PorteDeJeu
          titre="Créer une partie"
          note="Tu reçois un code à partager — jusqu'à huit personnes."
          resume={resume}
          teinte="var(--candy-gold)"
          bordure="#b8860b"
          encre="#2a1c00"
          principal
          enCours={pending}
          onClick={() => creer(0)}
        >
          <IconeMulti />
        </PorteDeJeu>
        {/* Sept bots, chacun son caractère : la table est pleine, et l'on
            peut encore en retirer ou faire entrer des amis avec le code. */}
        <PorteContreLeBot
          titre="Avec des bots"
          note="Sept bots à la table, tout de suite."
          enCours={pending}
          onClick={() => creer(7)}
        />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function MultiJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const rejoindre = () => {
    setError(null);
    startTransition(async () => {
      const result = await rejoindrePartieAction(code);
      if ("error" in result) {
        setError(
          result.error === "full"
            ? code.trim()
              ? "Cette partie est complète — huit personnes, c'est le maximum."
              : "Toutes les parties en attente sont complètes — crées-en une."
            : code.trim()
              ? "Code introuvable, ou la partie a déjà commencé."
              : "Aucune partie en attente — crées-en une.",
        );
        return;
      }
      router.push(`/multi/${result.id}`, { transitionTypes: [NAV_FORWARD] });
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
          aria-label="Code de la partie"
          className="min-w-0 flex-1 rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-center font-mono text-sm font-semibold tracking-[0.35em] outline-none transition placeholder:text-border focus:border-foreground/35"
        />
        <button
          type="button"
          disabled={pending}
          onClick={rejoindre}
          className="candy-btn px-5 py-2.5 text-sm disabled:opacity-50"
          style={{ background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }}
        >
          Rejoindre
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}
