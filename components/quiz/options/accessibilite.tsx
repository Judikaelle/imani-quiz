"use client";

import Link from "next/link";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { ReduireLesAnimations } from "@/components/quiz/options/animations";
import { Toggle } from "@/components/quiz/options/controles";
import { POLICE_LISIBLE, POLICE_LUCIOLE, type PoliceId, TAILLES_DE_TEXTE } from "@/lib/apparence";
import { NAV_FORWARD } from "@/lib/nav/transition";
import { readEnonceEntier, readPolice, readTailleDeTexte, writeEnonceEntier, writePolice, writeTailleDeTexte } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * La rubrique Accessibilité : tout ce qui aide à lire, à suivre et à jouer à
 * son rythme, au même endroit.
 *
 * Ces réglages étaient éparpillés — la taille du texte et la police dans
 * Affichage, le mouvement réduit dans Animations — et le temps sans limite
 * de l'Entraînement n'était dit nulle part ici. Qui vient chercher de l'aide
 * ne devrait pas avoir à deviner sous quel nom elle se range (inspiré des
 * Pégases 2026, où Wednesdays a reçu le prix de la Meilleure accessibilité).
 *
 * Sans `lienVersLaPage`, pas de lien vers la page Accessibilité : c'est le
 * panneau que le menu de pause ouvre par-dessus une partie, et le suivre la
 * quitterait.
 */
export function SectionAccessibilite({ lienVersLaPage }: { lienVersLaPage: boolean }) {
  const t = useT().options.accessibilite;
  const enonceEntier = useReglage(readEnonceEntier, false);
  return (
    <>
      <ChoixDeLaTailleDuTexte />
      <ChoixDeLaPolice />
      <section className="candy-card flex flex-col gap-6 p-6">
        <ReduireLesAnimations />
        <Toggle
          nu
          on={enonceEntier}
          onChange={() => writeEnonceEntier(!enonceEntier)}
          icon="📜"
          tone="var(--candy-magic)"
          label={t.enonceEntier}
          hint={t.enonceEntierAide}
        />
      </section>
      <p className="text-sm leading-relaxed text-muted-foreground">⏳ {t.sansLimite}</p>
      {lienVersLaPage && (
        <Link href="/accessibilite" transitionTypes={[NAV_FORWARD]} className="self-start text-sm font-bold underline">
          {t.page}
        </Link>
      )}
    </>
  );
}

const STYLE_CHOISI = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
const STYLE_LIBRE = { background: "var(--card)", borderColor: "var(--border)" };

/**
 * La taille du texte, posée sur la racine (voir TAILLES_DE_TEXTE dans
 * lib/apparence.ts) : tout le jeu grandit d'un bloc, et le choix se voit à
 * l'instant où on le fait — y compris sur ce réglage. Jusqu'à 200 %, ce que
 * demandent les règles d'accessibilité du Web (WCAG 1.4.4).
 */
function ChoixDeLaTailleDuTexte() {
  const t = useT().options.tailleDuTexte;
  const taille = useReglage(readTailleDeTexte, 100);
  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black" id="titre-taille-du-texte">
        {t.titre}
      </p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{t.aide}</p>
      <div role="group" aria-labelledby="titre-taille-du-texte" className="flex flex-wrap gap-2">
        {TAILLES_DE_TEXTE.map((px) => (
          <button
            key={px}
            type="button"
            onClick={() => writeTailleDeTexte(px)}
            aria-pressed={taille === px}
            className="candy-btn px-5 py-2.5 text-sm"
            style={taille === px ? STYLE_CHOISI : STYLE_LIBRE}
          >
            {px} %
          </button>
        ))}
      </div>
    </div>
  );
}

/** Chaque police s'écrit dans ses propres lettres : elle se choisit en la voyant. */
const POLICES_PROPOSEES: { id: PoliceId; famille: string }[] = [
  { id: "origine", famille: "var(--font-geist-sans)" },
  { id: POLICE_LISIBLE.valeur, famille: `var(${POLICE_LISIBLE.variable})` },
  { id: POLICE_LUCIOLE.valeur, famille: `var(${POLICE_LUCIOLE.variable})` },
];

function ChoixDeLaPolice() {
  const t = useT().options.accessibilite;
  const police = useReglage(readPolice, "origine");
  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black" id="titre-police">
        {t.police}
      </p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{t.policeAide}</p>
      {/* Texte agrandi : les colonnes s'élargissent avec lui, plutôt que de couper « Hyperlegible ». */}
      <div role="group" aria-labelledby="titre-police" className="grid gap-2 sm:grid-cols-3 [html[data-taille-texte]_&]:grid-cols-[repeat(auto-fit,minmax(calc(10rem*var(--echelle-texte)),1fr))]">
        {POLICES_PROPOSEES.map(({ id, famille }) => (
          <button
            key={id}
            type="button"
            onClick={() => writePolice(id)}
            aria-pressed={police === id}
            className="candy-btn flex flex-col items-start gap-1 px-4 py-3 text-left"
            style={{ ...(police === id ? STYLE_CHOISI : STYLE_LIBRE), fontFamily: famille }}
          >
            <span className="text-base font-bold">{t.polices[id].nom}</span>
            <span className="text-xs opacity-80">{t.polices[id].quoi}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
