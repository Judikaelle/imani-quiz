"use client";

import { useEffect, useState } from "react";
import { BadgeDeSaignee, SangDeLaBarre, ScoreQuiSaigne, VignetteDeSaignee } from "@/components/quiz/saignee";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import { PassageDeRoyale } from "@/components/royale/passage";
import { couchesDeSaignee, PASSAGE_PAR_DEFAUT, PASSAGES, SAIGNEE_PAR_DEFAUT, SAIGNEES } from "@/lib/animations";
import { etatDeSaignee, GRACE_MS } from "@/lib/duel/saignee-ecran";
import { avanceDeSortie, passageDeSortie, PROFILS_DE_PASSAGE } from "@/lib/multi/passages";
import { readPassage, readSaignee, writePassage, writeSaignee } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * La rubrique Animations : le passage du Battle Royale, et l'habit de la
 * saignée.
 *
 * Une animation se choisit en la regardant, pas en lisant son nom : chaque
 * choix a son aperçu. Le passage se joue en vrai, par-dessus l'écran entier,
 * avec le composant du jeu ; la saignée coule en boucle, trois fois plus vite
 * qu'en partie, dans un cadre qui imite une question.
 */
export function SectionAnimations() {
  return (
    <section className="candy-card flex flex-col gap-6 p-6">
      <h2 className="text-lg font-black">Animations</h2>
      <ChoixDuPassage />
      <hr className="border-t-2 border-border" />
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

function ChoixDuPassage() {
  const passage = useReglage(readPassage, PASSAGE_PAR_DEFAUT);
  const choisi = PASSAGES.find((p) => p.id === passage) ?? PASSAGES[0];
  const profil = PROFILS_DE_PASSAGE[passage];
  // Chaque lancement a son numéro : relancer pendant qu'un aperçu joue le reprend du début.
  const [lancement, setLancement] = useState(0);
  const enCours = lancement > 0;
  const ecoule = useChrono(enCours, lancement);
  // Le passage de sortie, qui finit de se rouvrir à zéro : on commence par la
  // fermeture, une durée entière plus tôt.
  const t = ecoule - avanceDeSortie(profil);
  const etat = passageDeSortie(profil, enCours ? t : -1e9);
  useEffect(() => {
    if (!enCours || t < 200) return;
    const id = window.setTimeout(() => setLancement(0), 0);
    return () => window.clearTimeout(id);
  }, [enCours, t]);
  const basculee = enCours && etat.basculee;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-black">Passage du Battle Royale</p>
      <p className="-mt-2 text-xs text-muted-foreground">
        Ce qui couvre le changement d&apos;écran : de la question vers la réponse, puis de la grille vers la question
        suivante. Il bascule au même instant pour toute la table, quel que soit l&apos;habit choisi.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Passage du Battle Royale">
        {PASSAGES.map((p) => (
          <Pastille
            key={p.id}
            actif={passage === p.id}
            onClick={() => {
              writePassage(p.id);
              if (!reducedMotion()) setLancement((n) => n + 1);
            }}
          >
            {p.nom}
          </Pastille>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {/* Le cadre de l'aperçu : une question qui cède la place à la grille. */}
        <div
          className="candy-panel relative grid h-24 w-44 place-items-center overflow-hidden"
          data-apercu-passage=""
          aria-hidden="true"
        >
          {passage === "travelling" && enCours && etat.phase === "ouvre" ? (
            <div className="royale-scenes size-full">
              <div className="royale-scenes__part size-full" ref={aLHeure("part", retard(etat.depuisPhaseMs))}>
                <MiniEcran quoi="question" />
              </div>
              <div className="royale-scenes__arrive size-full" ref={aLHeure("arrive", retard(etat.depuisPhaseMs))}>
                <MiniEcran quoi="grille" />
              </div>
            </div>
          ) : (
            <MiniEcran quoi={basculee ? "grille" : "question"} />
          )}
        </div>
        <div className="flex max-w-sm flex-col gap-1">
          <p className="text-xs text-muted-foreground">{choisi.quoi}</p>
          <button type="button" onClick={() => setLancement((n) => n + 1)} className="self-start text-xs underline">
            Voir le passage
          </button>
        </div>
      </div>
      {enCours && <PassageDeRoyale key={lancement} id={passage} etat={etat} cible={["[data-apercu-moi]"]} />}
    </div>
  );
}

function MiniEcran({ quoi }: { quoi: "question" | "grille" }) {
  return quoi === "question" ? (
    <div className="flex size-full flex-col justify-center gap-1.5 p-3">
      <span className="h-2 w-3/4 rounded-full bg-foreground/25" />
      <span className="grid grid-cols-2 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-3 rounded-full bg-foreground/15" />
        ))}
      </span>
      <span className="self-end text-lg leading-none" data-apercu-moi="">
        🐸
      </span>
    </div>
  ) : (
    <div className="flex size-full flex-wrap content-center items-end justify-center gap-1 p-2 text-lg leading-none">
      {["🦊", "🐙", "🐸", "🐼", "🦁", "🐨"].map((e) => (
        <span key={e} data-apercu-moi={e === "🐸" ? "" : undefined}>
          {e}
        </span>
      ))}
    </div>
  );
}

/** L'aperçu de la saignée : trois fois plus vite qu'en partie, en boucle — 2,4 s de chrono, puis 15 s de grâce. */
const VITESSE_D_APERCU = 3;
const CHRONO_D_APERCU_MS = 2_400;

function ChoixDeLaSaignee() {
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
      <p className="text-sm font-black">Saignée</p>
      <p className="-mt-2 text-xs text-muted-foreground">
        Passé le chrono, la question reste ouverte et le score saigne : un tic toutes les 3 s. Ce qui la montre, en plus
        de la phrase qui la chiffre.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Saignée">
        {SAIGNEES.map((s) => (
          <Pastille key={s.id} actif={saignee === s.id} onClick={() => writeSaignee(s.id)}>
            {s.nom}
          </Pastille>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{choisie.quoi}</p>
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
        <ApercuDeSaignee titre="Duel · Multijoueur" scoreVisible={false} etat={etat} dans={dans} />
        <ApercuDeSaignee titre="Entraînement" scoreVisible etat={etat} dans={dans} />
      </div>
    </div>
  );
}

function ApercuDeSaignee({
  titre,
  scoreVisible,
  etat,
  dans,
}: {
  titre: string;
  scoreVisible: boolean;
  etat: ReturnType<typeof etatDeSaignee> | null;
  dans: number;
}) {
  const saignee = useReglage(readSaignee, SAIGNEE_PAR_DEFAUT);
  const couches = couchesDeSaignee(saignee, scoreVisible);
  const reste = Math.max(0, 1 - dans / CHRONO_D_APERCU_MS);
  return (
    <div className="candy-panel relative flex flex-col gap-2 overflow-hidden p-3" data-apercu-saignee={titre}>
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
            pts
          </span>
        ) : (
          <span>2 sur 3 ont validé</span>
        )}
      </div>
      <div className="relative">
        <div className="h-3 w-full overflow-hidden rounded-full border-[3px] border-foreground/15">
          <div className="h-full rounded-full" style={{ width: `${reste * 100}%`, background: "var(--candy-lose)" }} />
        </div>
        {etat && couches.barre && <SangDeLaBarre etat={etat} />}
      </div>
      <p className="text-sm font-extrabold">Combien de cœurs a une pieuvre ?</p>
      <p className="min-h-8 text-[0.7rem] font-black" style={{ color: "var(--candy-lose)" }}>
        {etat
          ? `Temps écoulé, mais la question reste ouverte — −${etat.cumul} pt${etat.cumul > 1 ? "s" : ""} pour l’instant.`
          : " "}
      </p>
      {etat && couches.vignette && <VignetteDeSaignee etat={etat} contenue />}
    </div>
  );
}
