"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { type PlacementBloc, stylePlacement } from "@/lib/reveal/reglage";
import { type ChoixDEntree, classeDEntree } from "@/lib/reveal/entrees";
import { type Rarete, definitionDe } from "@/lib/reveal/rarete";

/**
 * The title card: rays turning slowly behind, a word extruded by a stack of
 * solid shadows, a ribbon slightly off-square. The joker rides along only on
 * the reversals — a claim that turned on the person who made it.
 */
export function Stinger({
  title,
  subtitle,
  tone,
  joker,
  playFx,
  onTear,
  autoTearMs,
  decollable = true,
  placement,
  depuisMs,
  expire,
  cote,
  entree,
  rarete = "commune",
}: {
  title: string;
  subtitle: string;
  tone: string;
  joker: boolean;
  playFx: (name: DuelSound, gain?: number) => void;
  onTear: () => void;
  /** Décolle la carte tout seul après ce délai. Le reveal l'omet — là, c'est le joueur qui donne le rythme. */
  autoTearMs?: number;
  /**
   * La carte se laisse-t-elle décoller ?
   *
   * Non au banc d'essai, où l'horloge est imposée : là, c'est la frise qui
   * décide de ce qui est à l'écran, et un clic sert à ouvrir les réglages du
   * bloc. Décoller y faisait disparaître pour toujours ce qu'on venait
   * justement de désigner.
   */
  decollable?: boolean;
  /** Où le profil pose la carte. Absent — le menu, les parcours — elle reste centrée. */
  placement?: PlacementBloc;
  /**
   * Depuis combien de temps la carte est posée, dans le temps du SCÉNARIO.
   *
   * Absent en partie : l'animation court alors sur l'horloge du navigateur,
   * ce qui est exactement ce qu'il faut — elle raconte toute la vie de la
   * carte, apparition, pause, effacement, et finit à opacité zéro.
   *
   * Au Banc, cette horloge-là est la mauvaise. On s'y arrête justement pour
   * regarder, et la carte s'effaçait deux secondes et demie plus tard, frise
   * immobile : on réglait un sticker qui n'était plus là. Donné, ce temps
   * POSITIONNE l'animation au lieu de la déclencher — même principe que la
   * course des temps et le décompte, et même conséquence : une graduation
   * donne toujours la même image.
   */
  depuisMs?: number;
  /**
   * La fenêtre que le scénario réservait au sticker vient de se refermer.
   *
   * Avant, `duel-reveal.tsx` démontait directement la carte à cet instant —
   * en plein milieu de l'animation de sortie si la fenêtre était plus
   * courte que celle-ci, ce qui la faisait sauter d'un coup au lieu de
   * s'effacer. `expire` passe plutôt par le même chemin que le clic : la
   * carte se déchire, joue son son, et ne disparaît vraiment que 600 ms
   * plus tard.
   */
  expire?: boolean;
  /**
   * Le côté où la carte se colle : celui du joueur qu'elle concerne (« Pari
   * perdu » sur la colonne de qui l'a perdu). Absent, elle reste centrée.
   */
  cote?: "mien" | "sien";
  /** L'entrée choisie au Banc, portée par la carte : l'arrivée d'origine continue sur le bouton. */
  entree?: ChoixDEntree;
  /**
   * Sa rareté, tirée par le projecteur — voir lib/reveal/rarete.ts. Commune,
   * elle reste mate ; les autres portent un reflet qui se balance, et la
   * légendaire sa dorure, son halo et ses étoiles.
   */
  rarete?: Rarete;
}) {
  const [torn, setTorn] = useState(false);

  // Mounted only while the card is up, and keyed by title upstream — so
  // mounting is the cue, and it can't fire twice for the same card.
  useEffect(() => {
    playFx("stinger");
    // Une légendaire se fait entendre en plus : le tintement d'une série
    // qui continue, le son le plus gratifiant que le jeu ait déjà.
    if (rarete === "legendaire") playFx("sparkle");
  }, [playFx, rarete]);

  // La mécanique commune au clic et à l'expiration naturelle : marquer la
  // carte déchirée, jouer le son aussitôt, et n'appeler `onTear` — le vrai
  // retrait — qu'une fois l'animation de déchirure terminée.
  const retirer = useCallback(() => {
    setTorn((deja) => {
      if (deja) return deja;
      playFx("tear");
      window.setTimeout(onTear, 600);
      return true;
    });
  }, [playFx, onTear]);

  const tear = useCallback(() => {
    if (!decollable) return;
    retirer();
  }, [decollable, retirer]);

  // L'expiration est calculée par `duel-reveal.tsx` depuis `elapsedMs`, pas
  // par un minuteur réel : elle reste donc correcte au Banc, à l'arrêt comme
  // en lecture, au lieu de courir sur l'horloge du navigateur. Un délai nul
  // suffit à sortir l'appel de l'effet lui-même — même schéma que le
  // minuteur ci-dessous, pour ne pas modifier un état React en plein rendu.
  const retirerRef = useRef(retirer);
  useEffect(() => {
    retirerRef.current = retirer;
  }, [retirer]);
  useEffect(() => {
    if (!expire) return;
    const id = window.setTimeout(() => retirerRef.current(), 0);
    return () => window.clearTimeout(id);
  }, [expire]);

  // Un sticker qui sert de transition ne doit pas attendre un clic : il se
  // décolle seul, et cliquer avant ne fait que l'accélérer.
  //
  // Le minuteur est armé une fois pour toutes, et appelle `tear` à travers
  // une référence. Le faire dépendre de `tear` semblait plus honnête et ne
  // marchait pas : `onTear` arrive de la salle de match sous forme de flèche
  // recréée à chaque rendu, or celle-ci sonde le serveur chaque seconde. Le
  // minuteur était donc désarmé et réarmé toutes les secondes sans jamais
  // atteindre son terme, et la carte restait à l'écran — le joueur se
  // croyait bloqué au début de la manche suivante.
  const tearRef = useRef(tear);
  useEffect(() => {
    tearRef.current = tear;
  }, [tear]);
  useEffect(() => {
    if (!autoTearMs) return;
    const id = window.setTimeout(() => tearRef.current(), autoTearMs);
    return () => window.clearTimeout(id);
  }, [autoTearMs]);

  const card = (
    <div
      className={`candy-stinger candy-sticker-peau sticker--${rarete} ${classeDEntree(entree)} relative grid place-items-center rounded-[2rem] border-4 border-foreground/15 px-10 py-8 shadow-[0_10px_0_var(--candy-shadow)]`}
      style={{
        ["--candy-tone" as string]: tone,
        // Du vinyle blanc, comme un autocollant : c'est sur lui que les
        // reflets des raretés se lisent.
        background: "#ffffff",
        ...(placement ? stylePlacement(placement) : {}),
      }}
    >
      <div className="candy-rays" />
      {rarete !== "commune" && (
        <div className="sticker-reflet" aria-hidden="true">
          <div className="sticker-reflet__fx" />
          {rarete === "legendaire" && <Etoiles />}
          <div className="sticker-reflet__lueur" />
        </div>
      )}
      {rarete !== "commune" && (
        <span className="sticker-marque">
          {definitionDe(rarete).marque} {definitionDe(rarete).nom}
        </span>
      )}
      <p className="candy-word text-center text-5xl sm:text-7xl">{title}</p>
      <p className="candy-ribbon mt-4 px-4 py-1.5 text-center text-base font-bold">{subtitle}</p>
      {joker && (
        <span className="candy-joker absolute -bottom-7 -right-5 text-7xl leading-none" aria-hidden="true">
          🃏
        </span>
      )}
    </div>
  );

  return (
    <div className="fixed inset-x-0 top-[18%] z-30 flex justify-center px-6">
      <div
        className={`flex w-full ${cote ? "max-w-5xl px-10" : ""} ${cote === "mien" ? "justify-start" : cote === "sien" ? "justify-end" : "justify-center"}`}
      >
      <button
        type="button"
        onClick={tear}
        // Le repère est ICI, et non sur la carte : la carte est rendue trois
        // fois — la visible, plus les deux moitiés en dents de scie — donc le
        // repère y paraissait en trois exemplaires. Le Banc dessinait trois
        // contours superposés, et un parcours qui visait le sticker tombait
        // sur un choix de trois éléments, ce qui l'a déjà rendu vert sur du
        // code faux.
        data-bloc="stickers"
        aria-label={`${title} — cliquer pour décoller`}
        className={`duel-stinger candy-tear ${torn ? "is-torn" : ""}`}
        // Un délai négatif place l'animation à l'instant voulu ; la mettre en
        // pause l'y laisse. C'est ce couple qui transforme une animation qui
        // court en une image qu'on choisit.
        style={depuisMs === undefined ? undefined : { animationDelay: `-${Math.max(0, depuisMs)}ms`, animationPlayState: "paused" }}
      >
        {/* La carte est rendue trois fois : une pour la place qu'elle occupe,
            deux copies découpées en dents de scie qui se séparent au clic. */}
        <span className={torn ? "invisible" : "block"}>{card}</span>
        <span className="candy-tear__half candy-tear__half--left" aria-hidden="true">
          {card}
        </span>
        <span className="candy-tear__half candy-tear__half--right" aria-hidden="true">
          {card}
        </span>
      </button>
      </div>
    </div>
  );
}

/** Des étoiles à place fixe : elles scintillent, elles ne bougent pas d'un rendu à l'autre. */
const ETOILES = [
  { x: 8, y: 18, t: 16, c: "#ffc63d", d: 0 },
  { x: 86, y: 14, t: 12, c: "#ff5fa8", d: 0.7 },
  { x: 74, y: 78, t: 18, c: "#ffc63d", d: 1.3 },
  { x: 16, y: 72, t: 11, c: "#1fb8de", d: 1.9 },
  { x: 50, y: 8, t: 10, c: "#a46bff", d: 0.4 },
  { x: 93, y: 52, t: 13, c: "#ffc63d", d: 2.2 },
];

function Etoiles() {
  return (
    <div className="sticker-etoiles absolute inset-0">
      {ETOILES.map((e) => (
        <i
          key={`${e.x}-${e.y}`}
          style={{
            left: `${e.x}%`,
            top: `${e.y}%`,
            fontSize: `${e.t}px`,
            ["--c" as string]: e.c,
            ["--d" as string]: `${e.d}s`,
          }}
        >
          ✦
        </i>
      ))}
    </div>
  );
}
