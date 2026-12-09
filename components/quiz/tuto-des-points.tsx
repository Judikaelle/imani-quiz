"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { createPortal } from "react-dom";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { CroixDeFermeture } from "@/components/ui/croix-de-fermeture";
import { FigureSvg } from "@/components/figure/figure";
import { creerMoteur, ARRET, type Moteur } from "@/components/tuto/moteur";
import { SCENES } from "@/components/tuto/scenes";
import { DUEL_POINTS_BASE } from "@/lib/duel/scoring";
import type { Figure } from "@/lib/figure/figure";
import {
  CLE_TUTO_VU,
  SCENE_D_OUVERTURE,
  baremeDuTuto,
  doitSOuvrirSeul,
  etapeDe,
  libelleDeSuivant,
  scenePrecedente,
  sceneSuivante,
  type IdDeScene,
} from "@/lib/tuto/parcours";

/**
 * Comment on marque des points — le tuto animé.
 *
 * Posé dans le salon : c'est le seul temps mort du jeu — on attend les autres,
 * on ne fait rien — et c'est juste avant que ça compte. Le salon est aussi
 * l'écran où se règle la partie depuis le 30 octobre 2026.
 *
 * Il remplace le tuto en trois pages (le barème, la certitude, le temps) par
 * la maquette animée du 23 novembre 2026 : ton avatar te guide, en bulles.
 * Un seul chemin, sans onglets (lib/tuto/parcours.ts) : **le principe**,
 * qui s'ouvre seul à la première visite et ne propose qu'à la fin de
 * **comprendre les points**, puis **les bonus**. La fenêtre prend tout
 * l'écran, et la scène s'y met à l'échelle.
 *
 * Aucun nombre n'est écrit ici : tout vient du barème (baremeDuTuto).
 */

/** Le salon s'installe d'abord : le tuto qui s'ouvre seul attend qu'on l'ait vu. */
const ATTENTE_AVANT_OUVERTURE_MS = 700;

export function TutoDesPoints({
  figure,
  nom,
  enBulle = false,
}: {
  figure: Figure;
  nom: string;
  /**
   * Ta figure qui propose le tuto dans une bulle, le bouton à côté — le
   * salon, depuis la piste A du 9 décembre 2026. Tony ne voulait pas d'un
   * barème mis en avant, seulement d'une porte vers l'explication.
   */
  enBulle?: boolean;
}) {
  const m = useT().multi.tuto;
  const [ouvert, setOuvert] = useState<IdDeScene | null>(null);

  // La première visite : une seule fois par navigateur, et seulement là.
  useEffect(() => {
    let stockage: Storage | null = null;
    try {
      stockage = window.localStorage;
    } catch {
      stockage = null;
    }
    if (!doitSOuvrirSeul(stockage)) return;
    const id = setTimeout(() => {
      try {
        stockage?.setItem(CLE_TUTO_VU, "1");
      } catch {
        // Stockage refusé : doitSOuvrirSeul l'aurait déjà dit ; rien à garder.
      }
      setOuvert(SCENE_D_OUVERTURE);
    }, ATTENTE_AVANT_OUVERTURE_MS);
    return () => clearTimeout(id);
  }, []);

  const bouton = enBulle ? (
    <button
      type="button"
      onClick={() => setOuvert(SCENE_D_OUVERTURE)}
      className="candy-btn shrink-0 bg-card px-5 py-3 text-sm"
      style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}
    >
      {m.ouvrir} ›
    </button>
  ) : null;

  return (
    <>
      {enBulle ? (
        <div className="tuto-en-bulle candy-card flex min-w-0 flex-1 items-center gap-4 px-5 py-3">
          <FigureSvg figure={figure} className="size-16 shrink-0" vivante />
          <p className="tuto-en-bulle__bulle relative min-w-0 flex-1 rounded-2xl border-[3px] px-4 py-2 text-sm font-bold leading-snug">
            {m.bulle}
          </p>
          {bouton}
        </div>
      ) : (
      <button
        type="button"
        onClick={() => setOuvert(SCENE_D_OUVERTURE)}
        className="candy-btn flex items-center gap-2.5 bg-card px-4 py-2 text-xs"
      >
        <span
          className="grid size-5 place-items-center rounded-full text-[calc(0.7rem*var(--echelle-texte,1))] font-black"
          style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}
          aria-hidden="true"
        >
          ?
        </span>
        {m.ouvrir}
      </button>
      )}

      {/* RENDUE DANS <body>, ET NON SUR PLACE. Le bouton vit dans des écrans
          posés en `relative z-10` — le salon —, et ce conteneur bornait la
          fenêtre : son z-60 n'y valait qu'à l'intérieur, si bien que la barre
          système, les stickers et la légende de la manette passaient
          par-dessus le voile, et restaient cliquables. */}
      {ouvert &&
        createPortal(
          <FenetreDuTuto
            depart={ouvert}
            figure={figure}
            nom={nom}
            onFermer={() => setOuvert(null)}
          />,
          document.body,
        )}
    </>
  );
}

/**
 * La largeur, en pixels de scène, à laquelle les scènes sont composées. La
 * scène est dessinée à cette taille puis mise à l'échelle pour remplir la
 * fenêtre : plus l'écran est grand, plus tout est grand — le guide, ses
 * bulles, les blocs (Tony, 24 novembre 2026 : « un visuel plus grand, qui
 * prend toute la page »). En étroit, la composition resserrée de la maquette.
 */
const LARGEUR_DE_SCENE = 1100;
const LARGEUR_ETROITE = 480;

function FenetreDuTuto({ depart, figure, nom, onFermer }: { depart: IdDeScene; figure: Figure; nom: string; onFermer: () => void }) {
  const t = useT();
  const m = t.multi.tuto;
  const certitudes = t.commun.certitudes;
  // `aria-modal` promet que rien n'existe derrière : la tabulation ressortait
  // pourtant vers « Lancer la partie », caché sous le voile.
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, true);
  const cadre = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const lu = useRef<HTMLParagraphElement>(null);
  const moteur = useRef<Moteur | null>(null);
  /** L'échelle de la scène, lue par le moteur à chaque mesure. */
  const echelle = useRef(1);
  // La figure de l'ouverture, gardée : le salon la recalcule à chaque sondage,
  // et une figure « neuve » referait le moteur — la scène en cours repartait de zéro.
  const [guide] = useState(() => ({ figure, nom }));

  const [courante, setCourante] = useState<IdDeScene>(depart);
  /** Relancer la même scène (« Rejouer ») : un compteur, puisque la scène ne change pas. */
  const [jeu, setJeu] = useState(0);
  const [finie, setFinie] = useState(false);
  const [enPause, setEnPause] = useState(false);

  const lancer = (id: IdDeScene) => {
    setCourante(id);
    setJeu((j) => j + 1);
    setFinie(false);
    setEnPause(false);
  };
  const basculerLaPause = () => {
    const m = moteur.current;
    if (!m) return;
    if (m.enPause) m.reprendre();
    else m.pause();
    setEnPause(m.enPause);
  };

  // La scène, composée à sa largeur, mise à l'échelle du cadre : la plus grande
  // qui tienne, centrée. Recalculée quand la fenêtre ou la scène changent.
  useEffect(() => {
    const c = cadre.current;
    const sc = scene.current;
    if (!c || !sc) return;
    const ajuster = () => {
      const largeur = c.clientWidth < 760 ? LARGEUR_ETROITE : LARGEUR_DE_SCENE;
      sc.style.width = `${largeur}px`;
      // Aussi haute que le cadre, à l'échelle de sa largeur : le sol de la
      // scène est le bas de la fenêtre, sans bande vide dessous. Si le contenu
      // dépasse, la scène grandit, et l'échelle baisse pour la faire tenir.
      const k0 = c.clientWidth / largeur;
      sc.style.minHeight = `${Math.max(420, Math.floor(c.clientHeight / k0))}px`;
      const k = Math.max(0.2, Math.min(k0, c.clientHeight / sc.offsetHeight));
      echelle.current = k;
      sc.style.scale = String(k);
      sc.style.left = `${Math.max(0, (c.clientWidth - largeur * k) / 2)}px`;
      sc.style.top = `${Math.max(0, (c.clientHeight - sc.offsetHeight * k) / 2)}px`;
    };
    const suivi = new ResizeObserver(ajuster);
    suivi.observe(c);
    suivi.observe(sc);
    ajuster();
    return () => suivi.disconnect();
  }, []);

  // Le moteur vit autant que la fenêtre.
  const histoire = m.histoire;
  useEffect(() => {
    if (!scene.current || !lu.current) return;
    const bareme = baremeDuTuto();
    const m = creerMoteur({
      scene: scene.current,
      lu: lu.current,
      figure: guide.figure,
      nom: guide.nom,
      bareme: { ...bareme, niveaux: bareme.niveaux.map((n) => ({ ...n, label: certitudes[n.value as keyof typeof certitudes] ?? n.label })) },
      textes: histoire,
      echelle: () => echelle.current,
    });
    moteur.current = m;
    const recadrer = () => m.recadrer();
    window.addEventListener("resize", recadrer);
    return () => {
      window.removeEventListener("resize", recadrer);
      m.detruire();
      moteur.current = null;
    };
  }, [guide, histoire, certitudes]);

  // Chaque scène, jouée de bout en bout ; une autre l'interrompt.
  useEffect(() => {
    const m = moteur.current;
    if (!m) return;
    const mien = m.vider();
    SCENES[courante](m, { plusLoin: () => setFinie(true) })
      .then(() => {
        if (m.enCours(mien)) setFinie(true);
      })
      .catch((ev: unknown) => {
        if (ev !== ARRET) console.error(ev);
      });
  }, [courante, jeu, histoire, certitudes]);

  // Échap referme, comme toute fenêtre du jeu ; B à la manette aussi. P met en pause.
  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
      if ((e.key === "p" || e.key === "P") && !(e.target instanceof HTMLInputElement)) {
        const m = moteur.current;
        if (!m) return;
        if (m.enPause) m.reprendre();
        else m.pause();
        setEnPause(m.enPause);
      }
    };
    window.addEventListener("keydown", auClavier);
    window.addEventListener("duel:fermer", onFermer);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("duel:fermer", onFermer);
    };
  }, [onFermer]);

  const titre = courante === "repondre" ? m.repondre(DUEL_POINTS_BASE) : m.titres[courante];
  const etape = etapeDe(courante);
  const suivante = sceneSuivante(courante);
  const precedente = scenePrecedente(courante);
  // Au principe, « Comprendre les points » n'arrive qu'à la fin : d'abord
  // l'idée, ensuite, si l'on veut, le détail. Ailleurs, on peut passer.
  const auPrincipe = courante === SCENE_D_OUVERTURE;

  return (
    <div
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-tuto"
      className="fixed inset-0 z-[60] flex bg-black/80 p-2 sm:p-3"
    >
      <section className="tt-fenetre candy-card flex min-h-0 w-full flex-col" aria-label={m.ouvrir}>
        <div ref={cadre} className="tt-cadre">
          <div ref={scene} className="tt-scene" />
          <div className="absolute right-3 top-3 z-40">
            <CroixDeFermeture onFermer={onFermer} />
          </div>
        </div>
        <div className="tt-narration">
          <h2 id="titre-tuto" className="candy-title text-3xl" style={{ color: "var(--candy-gold)" }}>
            {titre}
            {etape && <small className="tt-etape-de"> · {etape}</small>}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {precedente && !auPrincipe && (
              <button type="button" onClick={() => lancer(precedente)} className="candy-btn bg-card px-4 py-2 text-sm">
                {m.precedent}
              </button>
            )}
            {!finie && (
              <button
                type="button"
                aria-pressed={enPause}
                onClick={basculerLaPause}
                // Au principe, c'est le seul bouton tant qu'il joue : le focus
                // y entre (il restait sinon derrière le voile).
                autoFocus={auPrincipe}
                data-gamepad-default={auPrincipe ? "" : undefined}
                className="candy-btn bg-card px-4 py-2 text-sm"
              >
                {enPause ? m.reprendre : m.pause}
              </button>
            )}
            <button type="button" onClick={() => lancer(courante)} className="candy-btn bg-card px-4 py-2 text-sm">
              {m.rejouer}
            </button>
            {(!auPrincipe || finie) && (
              <button
                type="button"
                data-gamepad-default=""
                // La scène le retrouve pour le montrer : la fin du principe y mène son chemin de grains.
                data-tt-suite=""
                autoFocus
                onClick={() => (suivante ? lancer(suivante) : onFermer())}
                className={`candy-btn px-5 py-2 text-sm text-[var(--candy-ink)]${finie ? " tt-appel" : ""}`}
                style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
              >
                {libelleDeSuivant(courante, m)}
              </button>
            )}
          </div>
        </div>
        <p ref={lu} className="sr-only" aria-live="polite" />
      </section>
    </div>
  );
}
