"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelAction, joinDuelAction, joinLatestDuelAction } from "@/app/duel/actions";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { IconeDuel, PorteContreLeBot, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { RangeeDeReglages, Reglage } from "@/components/quiz/reglages-en-rangee";
import { NAV_FORWARD } from "@/lib/nav/transition";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";

const QUESTION_COUNTS = [5, 10, 15, 20];
const TIMER_OPTIONS = [10, 15, 20, 30];

const inputClass =
  "rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-sm font-semibold outline-none transition focus:border-foreground/35";

// Split into two panels (rather than kept as one component showing both
// blocks) so app/(menu)/duel/page.tsx can place each where it belongs —
// create and join are never the same intent, so the small duplication of
// pending/error state below is simpler than sharing it.

/**
 * Les deux façons de lancer un duel, de même poids.
 *
 * « Créer un duel » était une pilule en bas du panneau, sous deux curseurs
 * qu'on ne touche presque jamais : le geste qu'on vient faire était le plus
 * petit objet de l'écran, et le réglage le plus gros. Les deux portes passent
 * donc au-dessus, à la taille de ce qu'elles engagent, et les réglages en
 * dessous sur une seule rangée.
 *
 * Deux portes et non une par défaut : attendre quelqu'un et jouer tout de
 * suite ne sont pas le même geste, et rien ne dit lequel on veut en arrivant.
 */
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
        const cree = await createDuelAction({ count, mode, timerSeconds, theme, againstBot });
        if ("refus" in cree) {
          // Le quota des comptes de démonstration (lib/securite/quota.ts) :
          // un refus qui se dit, pas une panne.
          setError(cree.refus);
          return;
        }
        const { id } = cree;
        router.push(`/duel/${id}`, { transitionTypes: [NAV_FORWARD] });
      } catch {
        setError("Aucune question disponible pour ce thème/mode — essaie un autre réglage.");
      }
    });
  };

  const resume = `${count} questions · ${timerSeconds} s · ${libelleDesMatieres(theme, (slug) => themes.find((t) => t.slug === slug)?.name)}`;

  return (
    <div className="flex flex-col gap-4">
      {/* Les réglages d'abord, la porte en bas — même ordre que les Playoffs
          et que l'entraînement. On lit ce qu'on va lancer, puis on le lance :
          le geste final est au même endroit sur les trois écrans, et on ne le
          cherche plus. */}
      <RangeeDeReglages titre="Réglages de la partie">
        {/* Un <div> et non un <label> : un `radiogroup` porte son propre nom
            accessible, et l'envelopper d'un libellé le lui volerait. */}
        <Reglage nom="Questions" enveloppe="div">
          <Crans value={count} options={QUESTION_COUNTS} etiquette="Questions" onChange={setCount} />
        </Reglage>
        <Reglage nom="Temps" enveloppe="div">
          <Crans value={timerSeconds} options={TIMER_OPTIONS} label={(v) => `${v} s`} etiquette="Temps par question" onChange={setTimerSeconds} />
        </Reglage>
        {/* Un <div> et non un <label> : voir la prop `etiquette` du
            sélecteur — un libellé autour d'un bouton lui vole son nom. */}
        <Reglage nom="Matières" enveloppe="div" seul>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Reglage>
      </RangeeDeReglages>


      <div className="grid gap-4 sm:grid-cols-2">
        <PorteDeJeu
          titre="Créer un duel"
          note="Tu reçois un code à partager."
          resume={resume}
          teinte="var(--candy-p1)"
          bordure="var(--candy-p1-deep)"
          encre="#06232c"
          principal
          enCours={pending}
          onClick={() => create(false)}
        >
          <IconeDuel />
        </PorteDeJeu>
        {/* Le bot répond, rien de plus : de quoi voir tourner une partie
            entière sans mobiliser quelqu'un en face. */}
        <PorteContreLeBot note="Tout de suite, sans attendre personne." enCours={pending} onClick={() => create(true)} />
      </div>

      {error && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
  );
}

/**
 * Rejoindre : le cas où l'on a déjà un code, donc une rangée et non un pavé.
 *
 * Il occupait un panneau entier en tête de colonne, à égalité avec la création
 * — alors qu'on ne rejoint que si quelqu'un vient de nous envoyer cinq lettres.
 */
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
          aria-label="Code du duel"
          className={`${inputClass} min-w-0 flex-1 text-center font-mono tracking-[0.35em] placeholder:text-border`}
        />
        <button
          type="button"
          disabled={pending}
          onClick={join}
          className="candy-btn px-5 py-2.5 text-sm disabled:opacity-50"
          style={{ background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }}
        >
          Rejoindre
        </button>
      </div>
      {error && <p className="mt-2 text-xs" style={{ color: "var(--candy-lose-texte)" }}>{error}</p>}
    </div>
  );
}
