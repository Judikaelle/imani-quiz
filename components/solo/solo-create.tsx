"use client";

import { useState, useTransition } from "react";
import { creerSeanceAction } from "@/app/solo/actions";
import { Affiche, Ajustements, Tuile } from "@/components/quiz/affiche";
import { Crans } from "@/components/quiz/crans";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { COULEURS_DES_MODES, PorteDeJeu } from "@/components/quiz/portes-de-jeu";
import { nomDeMatiere } from "@/lib/i18n/matieres";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { LECTURES, type LectureId, RYTHME_PAR_DEFAUT, TEMPS_DE_REPONSE, type TempsDeReponse } from "@/lib/solo/rythme";
import { readRythmeSolo, writeRythmeSolo } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";
import { SOLO_QUESTION_COUNTS } from "@/lib/solo/format";
import { type EchecDeCreation, phraseDeLEchec } from "@/lib/solo/echec-de-creation";
import { AvisDEchec } from "@/components/ui/avis-d-echec";

/**
 * Quatre réglages, et on part.
 *
 * Le temps par question et la vitesse de lecture n'étaient pas proposés —
 * « un réglage de plus sur un écran qu'on ouvre pour réviser dix minutes,
 * c'est un réglage qu'on subit ». Mais l'écran promet « à ton rythme », et
 * quinze secondes imposées ne le tiennent pas pour tout le monde (audit
 * d'accessibilité du 20 novembre 2026). Ils sont donc là, retenus par
 * l'appareil : on les règle une fois, et on n'y pense plus.
 *
 * LA PORTE D'ABORD, LES RÉGLAGES ENSUITE — et depuis l'affiche du 27 octobre
 * 2026, la porte est en haut, au milieu de la bannière : il n'y a rien à
 * arbitrer ici, une seule chose à faire, et elle dit ce qu'elle va lancer.
 */
export function SoloCreatePanel({ themes }: { themes: ThemeWithCount[] }) {
  const langue = useLangue();
  const t = useT();
  const c = t.solo.creer;
  const nomDeLaMatiere = (slug: string) => {
    const t = themes.find((x) => x.slug === slug);
    return t && nomDeMatiere(t.slug, t.name, langue);
  };
  const [count, setCount] = useState(10);
  // Retenu par l'appareil (lib/settings.ts), et lu sans contredire le rendu serveur.
  const rythme = useReglage(readRythmeSolo, RYTHME_PAR_DEFAUT);
  const lectureChoisie = LECTURES.find((l) => l.id === rythme.lecture) ?? LECTURES[0];
  const [theme, setTheme] = useState<string | null>(null);
  // Un code, mis en phrase à l'affichage : l'action serveur ne parle pas notre langue.
  const [erreur, setErreur] = useState<EchecDeCreation | null>(null);
  const [enCours, demarrer] = useTransition();

  const commencer = () =>
    demarrer(async () => {
      setErreur(null);
      try {
        const refuse = await creerSeanceAction({ count, theme, rythme });
        // Le quota des comptes de démonstration (lib/securite/quota.ts) : un
        // refus qui se dit, pas une panne.
        if (refuse) setErreur(refuse.refus);
      } catch (leve) {
        // `redirect()` lève pour naviguer : ce n'est pas une panne. Le reste
        // en est une — la séance vide et la session perdue reviennent en
        // refus, avec leur phrase (lib/solo/echec-de-creation.ts).
        const phrase = phraseDeLEchec(leve);
        if (phrase === null) throw leve;
        setErreur(phrase);
      }
    });

  return (
    <>
      <Affiche
        titre={c.titre}
        accroche={c.accroche}
        teinte={COULEURS_DES_MODES.entrainement.teinte}
      >
        <PorteDeJeu
          titre={c.commencer}
          // Un réglage absent qu'on explique, sous la porte : pas une note de
          // bas de page.
          note={c.note(rythme.tempsDeReponse)}
          resume={c.resume(count, rythme.tempsDeReponse, c.lectures[lectureChoisie.id].toLowerCase(), libelleDesMatieres(theme, nomDeLaMatiere, t))}
          {...COULEURS_DES_MODES.entrainement}
          principal
          enCours={enCours}
          onClick={commencer}
        />
        <AvisDEchec texte={erreur && c.refus[erreur]} />
      </Affiche>

      <Ajustements titre={c.ajuster} colonnes={2}>
        <Tuile nom={c.questions} valeur={count} note={c.dansLaSeance}>
          <Crans value={count} options={SOLO_QUESTION_COUNTS} etiquette={c.questions} onChange={setCount} />
        </Tuile>
        <Tuile nom={c.tempsDeReponse} valeur={c.secondes(rythme.tempsDeReponse)} note={c.parQuestion}>
          <Crans
            value={rythme.tempsDeReponse}
            options={TEMPS_DE_REPONSE}
            label={c.secondes}
            etiquette={c.tempsDeReponse}
            onChange={(s: TempsDeReponse) => writeRythmeSolo({ ...readRythmeSolo(), tempsDeReponse: s })}
          />
        </Tuile>
        <Tuile nom={c.lecture} valeur={c.lectures[lectureChoisie.id]} note={c.vitesse}>
          <Crans
            value={rythme.lecture}
            options={LECTURES.map((l) => l.id)}
            label={(l) => c.lectures[l]}
            etiquette={c.lecture}
            onChange={(l: LectureId) => writeRythmeSolo({ ...readRythmeSolo(), lecture: l })}
          />
        </Tuile>
        <Tuile nom={c.sujets}>
          <MatieresPicker themes={themes} value={theme} onChange={setTheme} etiquette={c.sujets} />
        </Tuile>
      </Ajustements>
    </>
  );
}
