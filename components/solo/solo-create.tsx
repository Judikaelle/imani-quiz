"use client";

import { useState, useTransition } from "react";
import { creerSeanceAction } from "@/app/solo/actions";
import { FigureDuJoueur } from "@/components/figure/figure";
import { Affiche, Ajustements, type Moi, Tuile } from "@/components/quiz/affiche";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { COULEURS_DES_MODES, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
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
 * LA PORTE D'ABORD, LES RÉGLAGES ENSUITE — et depuis l'affiche du 27 octobre
 * 2026, la porte est en haut, au milieu de la bannière : il n'y a rien à
 * arbitrer ici, une seule chose à faire, et elle dit ce qu'elle va lancer.
 */
export function SoloCreatePanel({ themes, moi }: { themes: ThemeWithCount[]; moi: Moi }) {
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
    <>
      <Affiche
        titre="Entraînement"
        accroche="Seul, à ton rythme, avec la correction après chaque question."
        teinte={COULEURS_DES_MODES.entrainement.teinte}
        visuel={<FigureDuJoueur avatar={moi.avatar} joueur={moi.joueur} className="size-24" vivante />}
      >
        <PorteDeJeu
          titre="Commencer une séance"
          // Un réglage absent qu'on explique, sous la porte : pas une note de
          // bas de page.
          note={`Pas de chrono à régler : chaque question te laisse ${DUEL_TIMER_SECONDS} secondes, une fois l’énoncé lu.`}
          resume={`${count} questions · ${libelleDesMatieres(theme, (slug) => themes.find((t) => t.slug === slug)?.name)}`}
          {...COULEURS_DES_MODES.entrainement}
          principal
          enCours={enCours}
          onClick={commencer}
        />
        {erreur && <p className="text-xs" style={{ color: "var(--candy-lose-texte)" }}>{erreur}</p>}
      </Affiche>

      <Ajustements titre="Ajuster la séance">
        <Tuile nom="Questions" valeur={count} note="dans la séance">
          <Crans value={count} options={SOLO_QUESTION_COUNTS} etiquette="Questions" onChange={setCount} />
        </Tuile>
        <Tuile nom="Matières">
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette="Matières" />
        </Tuile>
      </Ajustements>
    </>
  );
}
