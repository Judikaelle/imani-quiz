"use client";

import { useState, useTransition } from "react";
import { creerSeanceAction } from "@/app/solo/actions";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { RangeeDeReglages, Reglage } from "@/components/quiz/reglages-en-rangee";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { DUEL_TIMER_SECONDS } from "@/lib/duel/chrono";
import { SOLO_QUESTION_COUNTS } from "@/lib/solo/format";

/**
 * Deux réglages, et on part.
 *
 * Le temps par question n'est pas proposé : c'est le chrono ordinaire
 * (`DUEL_TIMER_SECONDS`), le même pour toutes les questions — la lecture de
 * l'énoncé a sa propre phase, avant qu'il ne parte.
 * Un réglage de plus sur un écran qu'on ouvre pour réviser dix minutes, c'est
 * un réglage qu'on subit.
 *
 * LA PORTE D'ABORD, LES RÉGLAGES ENSUITE. « Commencer » était un petit bouton
 * sous deux libellés, alors qu'il n'y a rien à arbitrer ici : une seule chose
 * à faire, donc une seule dalle, et elle dit ce qu'elle va lancer.
 */
export function SoloCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const [count, setCount] = useState(10);
  const [theme, setTheme] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  const commencer = () =>
    demarrer(async () => {
      setErreur(null);
      try {
        const refuse = await creerSeanceAction({ count, theme });
        // Le quota des comptes de démonstration (lib/securite/quota.ts) : un
        // refus qui se dit, pas une panne.
        if (refuse) setErreur(refuse.refus);
      } catch (e) {
        // `redirect()` lève pour naviguer : ce n'est pas une panne.
        if (e instanceof Error && e.message.includes("NEXT_REDIRECT")) throw e;
        setErreur("Aucune question disponible pour ces matières — essaie un autre réglage.");
      }
    });

  return (
    <div className="flex flex-col gap-4">
      {/* Les réglages d'abord, la dalle en bas — même ordre que le duel et
          les Playoffs. On lit ce qu'on va lancer, puis on le lance. */}
      <RangeeDeReglages titre="La séance">
        <Reglage nom="Questions" enveloppe="div">
          <Crans value={count} options={SOLO_QUESTION_COUNTS} etiquette="Questions" onChange={setCount} />
        </Reglage>
        <Reglage nom="Matières" enveloppe="div">
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Reglage>
      </RangeeDeReglages>

      {/* Sous les réglages et au-dessus de la dalle : c'est un réglage absent
          qu'on explique, pas une note de bas de page. */}
      <p className="text-xs text-muted-foreground">
        Pas de chrono à régler : chaque question te laisse {DUEL_TIMER_SECONDS} secondes, une fois l&apos;énoncé lu.
      </p>

      <button
        type="button"
        disabled={enCours}
        data-gamepad-default=""
        onClick={commencer}
        className="candy-btn flex items-center gap-5 px-8 py-7 text-left disabled:opacity-50"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)", color: "#06301b" }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#06301b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.4" fill="#06301b" />
        </svg>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-2xl leading-tight sm:text-3xl">
            {enCours ? "On prépare…" : "Commencer une séance"}
          </span>
          {/* Ce que la dalle va lancer, écrit sur elle : on n'a pas à relire
              les réglages en dessous pour savoir ce qu'on déclenche. */}
          <span className="text-sm font-bold opacity-75">
            {count} questions · {libelleDesMatieres(theme, (slug) => themes.find((t) => t.slug === slug)?.name)}
          </span>
        </span>
      </button>

      {erreur && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{erreur}</p>}
    </div>
  );
}
