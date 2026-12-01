"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type Carte, coinSaisi, decisionAuLacher, deplacementComplet, enClipPath, type Point, pliDe } from "@/lib/reveal/pelage";
import { detacher, marquerDecolle } from "@/lib/stickers/planche";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { titreDAutocollant } from "@/lib/album/traduire";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/**
 * Un sticker qui se décolle — et qui ne s'en va jamais autrement.
 *
 * Tout ce qui retire un sticker passe par ici, et c'est toujours le même
 * geste, celui d'un autocollant physique : un coin se soulève, se replie
 * (lib/reveal/pelage.ts), la carte finit de se décoller, puis on la lâche et
 * elle tombe. Il n'y a plus ni déchirure ni fondu.
 *
 * Qui le décolle :
 * - la souris, en tirant un coin — au lâcher, decisionAuLacher dit s'il part
 *   ou se recolle ;
 * - un clic, qui le décolle depuis le coin le plus proche du clic ;
 * - le clavier et la manette, depuis le coin corné (en bas à droite) ;
 * - le jeu lui-même, pour les seules annonces (`decollerApresMs`,
 *   `decollerMaintenant`) : un sticker de jeu reste collé jusqu'à ce qu'un
 *   joueur l'enlève.
 *
 * Tenu en main, il ne part pas : un retrait demandé pendant ce temps attend
 * qu'on le lâche.
 *
 * `persistant` : s'il est encore collé quand son support disparaît, il s'en
 * détache et reste à l'écran, sur la planche (lib/stickers/planche.ts).
 */

/** En deçà, un appui reste un clic. */
const SEUIL_DE_GLISSE_PX = 5;
const DUREE_RECOLLE_MS = 220;
const DUREE_DECOLLE_MS = 450;
const DUREE_CHUTE_MS = 750;

type Phase = "colle" | "tenu" | "recolle" | "decolle" | "tombe" | "parti";
const EN_PARTANCE: readonly Phase[] = ["decolle", "tombe", "parti"];

export interface PelableProps {
  children: ReactNode;
  /** Ce qu'est le sticker, pour les lecteurs d'écran. */
  libelle: string;
  /** Le dos qu'il montre en se décollant : papier nu, ou l'impression à l'envers d'un transparent. */
  dos?: "papier" | "envers";
  /** Ce que son contour peint au-delà de sa boîte, en pixels — le liseré du vinyle. */
  marge?: number;
  /** Faux au Banc, où un clic ouvre les réglages du bloc au lieu de le décoller. */
  decollable?: boolean;
  /** À l'instant où il se détache : le son. */
  onDecolle?: () => void;
  /** Une fois tombé : le retirer pour de bon. */
  onParti?: () => void;
  /** Les annonces seulement : se décoller seul, après ce délai. */
  decollerApresMs?: number;
  /** Les annonces seulement : se décoller seul, maintenant — sa fenêtre s'est refermée. */
  decollerMaintenant?: boolean;
  /** S'il est encore collé quand il disparaît : se détacher sur la planche, sous cet identifiant, avec ce rendu. */
  persistant?: { id: string; rendu: ReactNode };
  className?: string;
  style?: CSSProperties;
  "data-bloc"?: string;
}

export function Pelable({
  children,
  libelle,
  dos = "papier",
  marge = 7.2,
  decollable = true,
  onDecolle,
  onParti,
  decollerApresMs,
  decollerMaintenant,
  persistant,
  className = "",
  style,
  "data-bloc": dataBloc,
}: PelableProps) {
  const t = useT();
  const [phase, setPhase] = useState<Phase>("colle");
  const [pli, setPli] = useState<{ carte: Carte; coin: Point; deplacement: Point } | null>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const prise = useRef<{ depart: Point; carte: Carte; coin: Point; echantillons: { t: number; d: Point }[] } | null>(null);
  /** Un geste qui a glissé ne doit pas finir en clic. */
  const aGlisse = useRef(false);
  /** Tenu en main, il ne part pas : le retrait attend qu'on le lâche. */
  const tenu = useRef(false);
  const retraitEnAttente = useRef(false);
  const animation = useRef<number | null>(null);
  const fini = useRef(false);

  // Les dernières valeurs, lues par des rappels posés une fois pour toutes.
  const phaseRef = useRef<Phase>(phase);
  const onPartiRef = useRef(onParti);
  const onDecolleRef = useRef(onDecolle);
  const persistantRef = useRef(persistant);
  useEffect(() => {
    phaseRef.current = phase;
    onPartiRef.current = onParti;
    onDecolleRef.current = onDecolle;
    persistantRef.current = persistant;
  });

  useEffect(
    () => () => {
      if (animation.current !== null) cancelAnimationFrame(animation.current);
    },
    [],
  );

  const carteDuBouton = useCallback((): Carte => {
    const b = boutonRef.current!;
    return { largeur: b.offsetWidth, hauteur: b.offsetHeight, marge };
  }, [marge]);

  /** Le coin corné : celui que le liseré soulève déjà, en bas à droite. */
  const coinCorne = (c: Carte): Point => ({ x: c.largeur + c.marge, y: c.hauteur + c.marge });

  const animer = useCallback((de: Point, vers: Point, duree: number, fin: () => void) => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    // Mouvement réduit : il va droit à sa place, sans voyage.
    const d = mouvementReduit() ? 1 : duree;
    const debut = performance.now();
    const pas = (maintenant: number) => {
      const t = Math.min(1, (maintenant - debut) / d);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      setPli((p) => (p ? { ...p, deplacement: { x: de.x + (vers.x - de.x) * e, y: de.y + (vers.y - de.y) * e } } : p));
      if (t < 1) animation.current = requestAnimationFrame(pas);
      else {
        animation.current = null;
        fin();
      }
    };
    animation.current = requestAnimationFrame(pas);
  }, []);

  const finir = useCallback(() => {
    if (fini.current) return;
    fini.current = true;
    setPhase("parti");
    const p = persistantRef.current;
    if (p) marquerDecolle(p.id);
    onPartiRef.current?.();
  }, []);

  /** Le décollement jusqu'au bout, depuis où en est le pli, puis la chute. */
  const decoller = useCallback(
    (coin: Point, depuis: Point, duree = DUREE_DECOLLE_MS) => {
      if (EN_PARTANCE.includes(phaseRef.current)) return;
      const carte = carteDuBouton();
      setPli({ carte, coin, deplacement: depuis });
      setPhase("decolle");
      phaseRef.current = "decolle";
      onDecolleRef.current?.();
      animer(depuis, deplacementComplet(carte, coin), duree, () => {
        setPhase("tombe");
        // Le filet si l'animation de chute ne joue pas (mouvement réduit).
        window.setTimeout(finir, DUREE_CHUTE_MS + 150);
      });
    },
    [animer, carteDuBouton, finir],
  );

  /** Un retrait demandé par le jeu — les annonces : depuis le coin corné, sauf s'il est en main. */
  const retraitAuto = useCallback(() => {
    if (tenu.current) {
      retraitEnAttente.current = true;
      return;
    }
    if (!boutonRef.current) return;
    decoller(coinCorne(carteDuBouton()), { x: 0, y: 0 });
  }, [carteDuBouton, decoller]);

  const retraitAutoRef = useRef(retraitAuto);
  useEffect(() => {
    retraitAutoRef.current = retraitAuto;
  }, [retraitAuto]);
  useEffect(() => {
    if (!decollerApresMs) return;
    const id = window.setTimeout(() => retraitAutoRef.current(), decollerApresMs);
    return () => window.clearTimeout(id);
  }, [decollerApresMs]);
  useEffect(() => {
    if (!decollerMaintenant) return;
    const id = window.setTimeout(() => retraitAutoRef.current(), 0);
    return () => window.clearTimeout(id);
  }, [decollerMaintenant]);

  // Se détacher sur la planche s'il disparaît encore collé. En
  // développement, React démonte puis remonte aussitôt pour vérifier les
  // effets : on attend un tour avant de conclure que c'était pour de bon.
  const monte = useRef(false);
  useLayoutEffect(() => {
    const el = boutonRef.current;
    monte.current = true;
    return () => {
      monte.current = false;
      const p = persistantRef.current;
      if (!p || !el || EN_PARTANCE.includes(phaseRef.current)) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const detache = {
        id: p.id,
        centre: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
        largeur: el.offsetWidth,
        hauteur: el.offsetHeight,
        rendu: p.rendu,
        dos,
        libelle,
      };
      window.setTimeout(() => {
        if (!monte.current) detacher(detache);
      }, 0);
    };
    // Mesuré au démontage seulement : les valeurs du moment sont dans les refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pointDans = (ev: { clientX: number; clientY: number }): Point => {
    const b = boutonRef.current!;
    const r = b.getBoundingClientRect();
    // Ramené à la taille de la mise en page : une animation d'arrivée met la
    // carte à l'échelle, et le pli se calcule dans la boîte, pas à l'écran.
    return {
      x: ((ev.clientX - r.left) * b.offsetWidth) / Math.max(1, r.width),
      y: ((ev.clientY - r.top) * b.offsetHeight) / Math.max(1, r.height),
    };
  };

  const saisir = (ev: PointerEvent<HTMLButtonElement>) => {
    if (phase !== "colle" || ev.button !== 0) return;
    const carte = carteDuBouton();
    const depart = pointDans(ev);
    prise.current = { depart, carte, coin: coinSaisi(carte, depart), echantillons: [{ t: ev.timeStamp, d: { x: 0, y: 0 } }] };
    aGlisse.current = false;
    tenu.current = true;
    boutonRef.current!.setPointerCapture(ev.pointerId);
    setPhase("tenu");
  };

  const tirer = (ev: PointerEvent<HTMLButtonElement>) => {
    const p = prise.current;
    if (!p) return;
    const ici = pointDans(ev);
    const d = { x: ici.x - p.depart.x, y: ici.y - p.depart.y };
    if (!aGlisse.current && Math.hypot(d.x, d.y) < SEUIL_DE_GLISSE_PX) return;
    aGlisse.current = true;
    p.echantillons = [...p.echantillons.filter((s) => ev.timeStamp - s.t < 100), { t: ev.timeStamp, d }];
    setPli({ carte: p.carte, coin: p.coin, deplacement: d });
  };

  const lacher = (ev: PointerEvent<HTMLButtonElement>) => {
    const p = prise.current;
    if (!p) return;
    prise.current = null;
    tenu.current = false;
    if (!aGlisse.current || !pli) {
      // Un simple appui : le clic qui suit s'en occupe.
      setPhase("colle");
      if (retraitEnAttente.current) retraitAuto();
      return;
    }
    const d = pli.deplacement;
    const avancement = pliDe(pli.carte, pli.coin, d)?.avancement ?? 0;
    // La vitesse dans le sens qui décolle : du coin vers le centre de la carte.
    const premier = p.echantillons[0];
    const dt = Math.max(1, ev.timeStamp - premier.t);
    const versLeCentre = { x: p.carte.largeur / 2 - p.coin.x, y: p.carte.hauteur / 2 - p.coin.y };
    const norme = Math.hypot(versLeCentre.x, versLeCentre.y) || 1;
    const vitesse = ((d.x - premier.d.x) * versLeCentre.x + (d.y - premier.d.y) * versLeCentre.y) / norme / dt;

    if (decisionAuLacher(avancement, vitesse) === "decoller") {
      decoller(p.coin, d, DUREE_DECOLLE_MS * 0.7);
    } else {
      setPhase("recolle");
      animer(d, { x: 0, y: 0 }, DUREE_RECOLLE_MS, () => {
        setPli(null);
        setPhase("colle");
        if (retraitEnAttente.current) retraitAuto();
      });
    }
  };

  const cliquer = (ev: MouseEvent<HTMLButtonElement>) => {
    // Le clic qui suit un geste glissé n'est pas un clic.
    if (aGlisse.current) {
      aGlisse.current = false;
      return;
    }
    if (!decollable) return;
    const carte = carteDuBouton();
    // `detail` vaut 0 quand le clic vient du clavier ou de la manette : il n'a
    // pas de position, on part du coin corné.
    decoller(ev.detail > 0 ? coinSaisi(carte, pointDans(ev)) : coinCorne(carte), { x: 0, y: 0 });
  };

  const plie = pli ? pliDe(pli.carte, pli.coin, pli.deplacement) : null;
  const enMain = phase === "tenu" || phase === "recolle" || phase === "decolle" || phase === "tombe";

  return (
    <button
      ref={boutonRef}
      type="button"
      onClick={cliquer}
      onPointerDown={decollable ? saisir : undefined}
      onPointerMove={decollable ? tirer : undefined}
      onPointerUp={decollable ? lacher : undefined}
      onPointerCancel={decollable ? lacher : undefined}
      data-bloc={dataBloc}
      data-pelage={phase}
      aria-label={t.collection.stickers.decoller(titreDAutocollant(t, libelle))}
      // Il prend toujours le pointeur, même posé sur une couche qui le laisse
      // passer — y compris au Banc, où un clic ouvre les réglages du bloc.
      className={`pointer-events-auto relative ${decollable ? "candy-pelable" : ""} ${className}`}
      // Tenu, puis en partance, il se fige : son animation d'arrivée ne doit
      // pas reprendre pendant qu'on le tient.
      style={enMain ? { ...style, animationPlayState: "paused" } : style}
    >
      <span className={plie || phase === "parti" ? "invisible block" : "block"}>{children}</span>
      {plie && phase !== "parti" && (
        <>
          {plie.reste.length >= 3 && (
            <span className="candy-pelage__reste" aria-hidden="true" style={{ clipPath: enClipPath(plie.reste) }}>
              {children}
            </span>
          )}
          {/* L'ombre (et la chute) sur le calque du dessus, le retournement
              dessous : une ombre retournée avec le rabat tomberait du mauvais
              côté. */}
          <span
            className={`candy-pelage__ombre ${phase === "tombe" ? "candy-pelage--tombe" : ""}`}
            aria-hidden="true"
            onAnimationEnd={(ev) => {
              if (ev.target === ev.currentTarget && ev.animationName === "candy-tombe") finir();
            }}
          >
            <span className="candy-pelage__rabat" style={{ transform: `matrix(${plie.matrice.join(", ")})` }}>
              <span className="candy-pelage__dos" style={{ clipPath: enClipPath(plie.rabat) }}>
                {dos === "envers" ? (
                  <span className="candy-pelage__envers">{children}</span>
                ) : (
                  <span className="candy-pelage__papier block">{children}</span>
                )}
              </span>
            </span>
          </span>
        </>
      )}
    </button>
  );
}
