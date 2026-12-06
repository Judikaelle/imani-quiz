"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { BadgeDeSaignee, SangDeLaBarre, ScoreQuiSaigne, VignetteDeSaignee } from "@/components/quiz/saignee";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { couchesDeSaignee, SAIGNEE_PAR_DEFAUT, SAIGNEES } from "@/lib/animations";
import { etatDeSaignee, GRACE_MS } from "@/lib/duel/saignee-ecran";
import { readMouvementReduit, readSaignee, writeMouvementReduit, writeSaignee } from "@/lib/settings";
import { Toggle } from "@/components/quiz/options/controles";
import { MEDIA_MOUVEMENT_REDUIT } from "@/lib/a11y/mouvement";
import { useReglage } from "@/lib/use-reglage";

/**
 * La rubrique Animations : l'habit de la saignée. Le mouvement réduit est
 * passé dans Accessibilité, avec la taille du texte et la police.
 *
 * Une animation se choisit en la regardant, pas en lisant son nom : chaque
 * choix a son aperçu. La saignée coule en boucle, trois fois plus vite qu'en
 * partie, dans un cadre qui imite une question. Le passage du Battle Royale se
 * choisissait ici aussi, jusqu'au 10 octobre 2026 : ce sont désormais deux
 * volets jaunes, les mêmes pour tout le monde (lib/multi/passages.ts).
 */
export function SectionAnimations() {
  const t = useT().options.animations;
  return (
    <section className="candy-card flex flex-col gap-6 p-6">
      <h2 className="text-lg font-black">{t.titre}</h2>
      <ChoixDeLaSaignee />
    </section>
  );
}

function Pastille({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className="candy-btn px-4 py-2 text-sm"
      style={
        actif
          ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
          : { background: "var(--card)", borderColor: "var(--border)" }
      }
    >
      {children}
    </button>
  );
}

/**
 * Une horloge locale pour les aperçus : le temps écoulé depuis le lancement
 * `relance`, relu toutes les cinquante millisecondes tant qu'il y a quelque
 * chose à jouer.
 *
 * LA MESURE PORTE LE NUMÉRO DE SON LANCEMENT. Relancer pendant qu'un aperçu
 * joue gardait l'horloge en marche : l'aperçu repartait du milieu, et un autre
 * habit apparaissait déjà à moitié fermé. Une mesure d'un autre lancement vaut
 * zéro, dès le rendu qui monte le nouvel aperçu.
 */
function useChrono(actif: boolean, relance: number, periodeMs = 50): number {
  const [mesure, setMesure] = useState({ relance, ecoule: 0 });
  useEffect(() => {
    if (!actif) return;
    const debut = performance.now();
    const id = window.setInterval(() => setMesure({ relance, ecoule: performance.now() - debut }), periodeMs);
    return () => window.clearInterval(id);
  }, [actif, periodeMs, relance]);
  return actif && mesure.relance === relance ? mesure.ecoule : 0;
}

/** L'aperçu de la saignée : trois fois plus vite qu'en partie, en boucle — 2,4 s de chrono, puis 15 s de grâce. */
const VITESSE_D_APERCU = 3;
const CHRONO_D_APERCU_MS = 2_400;

function ChoixDeLaSaignee() {
  const t = useT().options;
  const saignee = useReglage(readSaignee, SAIGNEE_PAR_DEFAUT);
  const choisie = SAIGNEES.find((s) => s.id === saignee) ?? SAIGNEES[0];
  const [immobile] = useState(() => reducedMotion());
  const ecoule = useChrono(!immobile, 0, 100);
  const boucle = CHRONO_D_APERCU_MS + GRACE_MS / VITESSE_D_APERCU + 1_500;
  const dans = immobile ? CHRONO_D_APERCU_MS + 13_500 / VITESSE_D_APERCU : ecoule % boucle;
  const retardMs = (dans - CHRONO_D_APERCU_MS) * VITESSE_D_APERCU;
  const etat = retardMs >= 0 ? etatDeSaignee(retardMs) : null;
  // Deux aperçus : là où le score est caché (Duel, Multijoueur), et à
  // l'Entraînement, où il est à l'écran.
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-black">{t.animations.saignee}</p>
      <p className="-mt-2 text-xs text-muted-foreground">
        {t.animations.saigneeAide}
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.animations.saignee}>
        {SAIGNEES.map((s) => (
          <Pastille key={s.id} actif={saignee === s.id} onClick={() => writeSaignee(s.id)}>
            {t.saignees[s.id].nom}
          </Pastille>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t.saignees[choisie.id].quoi}</p>
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
        <ApercuDeSaignee quel="duel" titre={t.animations.apercuDuel} scoreVisible={false} etat={etat} dans={dans} />
        <ApercuDeSaignee quel="entrainement" titre={t.animations.apercuEntrainement} scoreVisible etat={etat} dans={dans} />
      </div>
    </div>
  );
}

function ApercuDeSaignee({
  quel,
  titre,
  scoreVisible,
  etat,
  dans,
}: {
  /** Ce qu'il montre, pour s'y retrouver sans lire le titre — qui change avec la langue. */
  quel: "duel" | "entrainement";
  titre: string;
  scoreVisible: boolean;
  etat: ReturnType<typeof etatDeSaignee> | null;
  dans: number;
}) {
  const t = useT().options.animations;
  const saignee = useReglage(readSaignee, SAIGNEE_PAR_DEFAUT);
  const couches = couchesDeSaignee(saignee, scoreVisible);
  const reste = Math.max(0, 1 - dans / CHRONO_D_APERCU_MS);
  return (
    <div className="candy-panel relative flex flex-col gap-2 overflow-hidden p-3" data-apercu-saignee={quel}>
      <div className="flex min-h-12 items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="font-black text-foreground">{titre}</span>
        {scoreVisible && couches.pieces ? (
          <ScoreQuiSaigne points={58} etat={etat} />
        ) : etat && couches.badge ? (
          <BadgeDeSaignee etat={etat} />
        ) : scoreVisible ? (
          <span>
            <span className="font-black" style={{ color: "var(--candy-gold)" }}>
              58
            </span>{" "}
            {t.pts}
          </span>
        ) : (
          <span>{t.ontValide}</span>
        )}
      </div>
      <div className="relative">
        <div className="h-3 w-full overflow-hidden rounded-full border-[3px] border-foreground/15">
          <div className="h-full rounded-full" style={{ width: `${reste * 100}%`, background: "var(--candy-lose)" }} />
        </div>
        {etat && couches.barre && <SangDeLaBarre etat={etat} />}
      </div>
      <p className="text-sm font-extrabold">{t.questionDApercu}</p>
      <p className="min-h-8 text-[calc(0.7rem*var(--echelle-texte,1))] font-black" style={{ color: "var(--candy-lose-texte)" }}>
        {etat
          ? t.phraseDeSaignee(etat.cumul)
          : " "}
      </p>
      {etat && couches.vignette && <VignetteDeSaignee etat={etat} contenue />}
    </div>
  );
}

/**
 * « Réduire les animations » : le réglage du système, offert dans le jeu —
 * l'application de Steam n'y donne pas accès (audit d'accessibilité du
 * 20 novembre 2026). Il fait valoir les règles que le jeu applique déjà sous
 * `prefers-reduced-motion`, voir lib/a11y/mouvement.ts.
 */
export function ReduireLesAnimations() {
  const t = useT().options.animations;
  const reduit = useReglage(readMouvementReduit, false);
  const [systeme] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(MEDIA_MOUVEMENT_REDUIT).matches);
  return (
    <Toggle
      nu
      on={reduit}
      onChange={() => writeMouvementReduit(!reduit)}
      icon="🐢"
      tone="var(--candy-gold)"
      label={t.reduire}
      hint={
        systeme
          ? t.reduireSysteme
          : t.reduireAide
      }
    />
  );
}
