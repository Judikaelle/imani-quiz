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
/**
 * Jusqu'où la scène s'agrandit. Elle remplissait tout l'écran (×1,7 en
 * 1080p) ; Tony, le 22 décembre 2026 : « la grande tuile qui prend quasiment
 * tout l'écran, pas très joli », alors que le dessin au milieu reste petit.
 * La fenêtre épouse désormais sa scène, et le jeu se voit derrière, assombri.
 */
const ECHELLE_MAX = 1;
/**
 * La hauteur, en pixels de scène, de la plus haute des scènes composées en
 * large (« Ta confiance », mesurée à 767 le 22 décembre 2026). L'échelle et
 * la place des boutons se règlent sur elle, une fois pour toutes : la fenêtre
 * épouse chaque scène, mais ses boutons ne bougent plus d'une scène à
 * l'autre — centrée, elle les déplaçait de 170 px, et un clic tombait à côté
 * (un parcours sous Firefox l'a montré).
 */
const HAUTEUR_DE_REFERENCE = 780;

/**
 * L'habit de la fenêtre (Tony, 22 décembre 2026 : « il faut l'habiller, il
 * est trop vide », et rappeler la DA — ses fleurs, ses motifs). Le coin haut
 * gauche de SON grand dessin (public/decors/haut-gauche.webp), teinté et fondu
 * vers le centre, et quelques-uns de ses petits dessins au pointillé semés le
 * long du fondu. Derrière la scène, muet, sans rien d'interactif.
 */
const PETITS_DESSINS: { dessin: string; x: number; y: number; taille: number; rotation: number; teinte: string; vie: number }[] = [
  { dessin: "fleur", x: 33, y: 7, taille: 3.4, rotation: -12, teinte: "var(--candy-gold)", vie: 0 },
  { dessin: "feuille", x: 19, y: 40, taille: 2.6, rotation: 28, teinte: "var(--candy-win)", vie: 1.7 },
  { dessin: "coeur-vide", x: 41, y: 24, taille: 1.9, rotation: 10, teinte: "var(--candy-lose)", vie: 3.1 },
  { dessin: "etoile", x: 5, y: 52, taille: 2.3, rotation: -8, teinte: "var(--candy-gold)", vie: 0.9 },
  { dessin: "soleil", x: 50, y: 6, taille: 2.2, rotation: 0, teinte: "var(--candy-gold)", vie: 2.4 },
  // Un écho, en bas à droite : le coin d'en face ne reste pas vide.
  { dessin: "etoile", x: 91, y: 70, taille: 1.8, rotation: 14, teinte: "var(--candy-gold)", vie: 1.3 },
  { dessin: "coeur-vide", x: 84, y: 84, taille: 1.6, rotation: -10, teinte: "var(--candy-lose)", vie: 2.7 },
  { dessin: "feuille", x: 95, y: 86, taille: 2.2, rotation: -35, teinte: "var(--candy-win)", vie: 0.4 },
];

function HabitDuTuto() {
  return (
    <div className="tt-habit" aria-hidden="true">
      <span className="tt-habit-coin" />
      {PETITS_DESSINS.map((d, i) => (
        <span
          key={i}
          className="tt-habit-dessin"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${d.taille}rem`,
            height: `${d.taille}rem`,
            rotate: `${d.rotation}deg`,
            background: d.teinte,
            animationDelay: `-${d.vie}s`,
            maskImage: `url(/decors/${d.dessin}.webp)`,
            WebkitMaskImage: `url(/decors/${d.dessin}.webp)`,
          }}
        />
      ))}
    </div>
  );
}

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
  const narration = useRef<HTMLDivElement>(null);
  /** La plus haute scène vue depuis l'ouverture : elle ne fait que grandir. */
  const plusHaute = useRef(0);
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

  // La scène, composée à sa largeur, à sa hauteur naturelle, puis mise à
  // l'échelle de l'écran — sans dépasser ECHELLE_MAX —, et le cadre en prend
  // exactement la taille : la fenêtre épouse son contenu. Recalculée quand
  // l'écran ou la scène changent.
  useEffect(() => {
    const c = cadre.current;
    const sc = scene.current;
    if (!c || !sc) return;
    const ajuster = () => {
      const largeur = window.innerWidth < 760 ? LARGEUR_ETROITE : LARGEUR_DE_SCENE;
      sc.style.width = `${largeur}px`;
      plusHaute.current = Math.max(plusHaute.current, sc.offsetHeight);
      const reference = Math.max(plusHaute.current, largeur === LARGEUR_DE_SCENE ? HAUTEUR_DE_REFERENCE : 0);
      const pied = narration.current?.offsetHeight ?? 80;
      const dispoL = window.innerWidth - 32;
      const dispoH = window.innerHeight - 32 - pied;
      const k = Math.max(0.2, Math.min(ECHELLE_MAX, dispoL / largeur, dispoH / reference));
      echelle.current = k;
      sc.style.scale = String(k);
      c.style.width = `${Math.floor(largeur * k)}px`;
      c.style.height = `${Math.floor(sc.offsetHeight * k)}px`;
      // Ancrée par le bas, là où la plus haute scène serait centrée : les
      // boutons restent où ils sont, seul le haut de la fenêtre bouge.
      const d = boite.current;
      if (d) d.style.paddingBottom = `${Math.max(16, Math.floor((window.innerHeight - reference * k - pied) / 2))}px`;
    };
    const suivi = new ResizeObserver(ajuster);
    suivi.observe(sc);
    window.addEventListener("resize", ajuster);
    ajuster();
    return () => {
      suivi.disconnect();
      window.removeEventListener("resize", ajuster);
    };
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
      // Le jeu reste visible derrière, assombri : la fenêtre n'est plus tout
      // l'écran. Ancrée par le bas (le composant pose la marge du dessous).
      className="fixed inset-0 z-[60] flex flex-col items-center justify-end bg-black/85 px-4 pt-4"
    >
      <section className="tt-fenetre candy-card flex max-w-full flex-col" aria-label={m.ouvrir}>
        <div ref={cadre} className="tt-cadre">
          <HabitDuTuto />
          <div ref={scene} className="tt-scene" />
          <div className="absolute right-3 top-3 z-40">
            <CroixDeFermeture onFermer={onFermer} />
          </div>
        </div>
        <div ref={narration} className="tt-narration">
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
