"use client";

import { useEffect } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { Pelable } from "@/components/stickers/pelable";
import { type ChoixDEntree, classeDEntree } from "@/lib/reveal/entrees";
import { type Rarete, definitionDe } from "@/lib/reveal/rarete";
import { REGLAGE_ACTIF, type PlacementBloc, stylePlacement } from "@/lib/reveal/reglage";
import type { Vinyle } from "@/lib/reveal/vinyle";

/** Le liseré du vinyle déborde de la carte : 0,45 rem (voir `.candy-sticker-peau`). */
const MARGE_DU_LISERE_PX = 7.2;

/**
 * The title card: rays turning slowly behind, a word extruded by a stack of
 * solid shadows, a ribbon slightly off-square. The joker rides along only on
 * the reversals — a claim that turned on the person who made it.
 *
 * Elle ne s'en va jamais que décollée — voir components/stickers/pelable.tsx.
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
  vinyle = REGLAGE_ACTIF.stickers.vinyle,
  persistant,
}: {
  title: string;
  subtitle: string;
  tone: string;
  joker: boolean;
  playFx: (name: DuelSound, gain?: number) => void;
  /** Une fois décollée et tombée : la retirer pour de bon. */
  onTear: () => void;
  /**
   * Les annonces seulement (« Manche 2 ») : se décoller toute seule après ce
   * délai. Un sticker de jeu, lui, reste collé jusqu'à ce qu'un joueur
   * l'enlève.
   */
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
   * Absent en partie : l'animation d'arrivée court sur l'horloge du
   * navigateur. Au Banc, on s'y arrête pour regarder : donné, ce temps
   * POSITIONNE l'animation au lieu de la déclencher — même principe que la
   * course des temps et le décompte, et même conséquence : une graduation
   * donne toujours la même image.
   */
  depuisMs?: number;
  /**
   * Les annonces seulement (« Dernière question ! ») : la fenêtre que le
   * scénario leur réservait vient de se refermer, elles se décollent.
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
  /** Blanc, ou transparent là où il était blanc — voir lib/reveal/vinyle.ts. Absent : celui du profil actif. */
  vinyle?: Vinyle;
  /**
   * L'identifiant sous lequel la carte reste à l'écran si le projecteur
   * disparaît alors qu'elle est encore collée — voir lib/stickers/planche.ts.
   * Absent (Banc, annonces), elle disparaît avec lui.
   */
  persistant?: string;
}) {
  // Mounted only while the card is up, and keyed by title upstream — so
  // mounting is the cue, and it can't fire twice for the same card.
  useEffect(() => {
    playFx("stinger");
    // Une légendaire se fait entendre en plus : le tintement d'une série
    // qui continue, le son le plus gratifiant que le jeu ait déjà.
    if (rarete === "legendaire") playFx("sparkle");
  }, [playFx, rarete]);

  const carte = (avecEntree: boolean) => (
    <CarteDeSticker
      title={title}
      subtitle={subtitle}
      tone={tone}
      joker={joker}
      rarete={rarete}
      vinyle={vinyle}
      placement={placement}
      entree={avecEntree ? entree : undefined}
    />
  );

  return (
    // La bande entière est traversée par le pointeur : seule la carte le
    // prend. Une carte restée collée ne doit pas rendre inerte, sur toute la
    // largeur de l'écran, ce qui est sous sa bande.
    <div className="pointer-events-none fixed inset-x-0 top-[18%] z-30 flex justify-center px-6">
      <div
        className={`flex w-full ${cote ? "max-w-5xl px-10" : ""} ${cote === "mien" ? "justify-start" : cote === "sien" ? "justify-end" : "justify-center"}`}
      >
        <Pelable
          libelle={title}
          // Le repère est sur le bouton, et non sur la carte : la carte est
          // rendue plusieurs fois pendant un décollement (ce qui reste collé,
          // le rabat), et un parcours qui visait le sticker tombait sur un
          // choix de plusieurs éléments.
          data-bloc="stickers"
          className="duel-stinger"
          // Un délai négatif place l'animation à l'instant voulu ; la mettre en
          // pause l'y laisse. C'est ce couple qui transforme une animation qui
          // court en une image qu'on choisit.
          style={depuisMs === undefined ? undefined : { animationDelay: `-${Math.max(0, depuisMs)}ms`, animationPlayState: "paused" }}
          dos={vinyle === "transparent" ? "envers" : "papier"}
          marge={MARGE_DU_LISERE_PX}
          decollable={decollable}
          decollerApresMs={autoTearMs}
          decollerMaintenant={expire}
          onDecolle={() => playFx("tear")}
          onParti={onTear}
          persistant={persistant ? { id: persistant, rendu: carte(false) } : undefined}
        >
          {carte(true)}
        </Pelable>
      </div>
    </div>
  );
}

/**
 * Ce qu'on voit d'un sticker : la carte seule, sans sa place ni son geste.
 *
 * Séparée de Stinger pour pouvoir la reposer telle quelle sur la planche
 * quand le projecteur disparaît — sans son entrée, puisqu'elle est déjà posée.
 */
export function CarteDeSticker({
  title,
  subtitle,
  tone,
  joker,
  rarete,
  vinyle,
  placement,
  entree,
}: {
  title: string;
  subtitle: string;
  tone: string;
  joker: boolean;
  rarete: Rarete;
  vinyle: Vinyle;
  placement?: PlacementBloc;
  entree?: ChoixDEntree;
}) {
  return (
    <div
      className={`candy-stinger candy-sticker-peau sticker--${rarete} sticker--vinyle-${vinyle} ${classeDEntree(entree)} relative grid place-items-center rounded-[2rem] border-4 border-foreground/15 px-10 py-8 shadow-[0_10px_0_var(--candy-shadow)]`}
      style={{
        ["--candy-tone" as string]: tone,
        // Du vinyle blanc, comme un autocollant : c'est sur lui que les
        // reflets des raretés se lisent. Transparent, il n'y a plus de fond
        // du tout — voir `.sticker--vinyle-transparent`.
        background: vinyle === "transparent" ? "transparent" : "#ffffff",
        ...(placement ? stylePlacement(placement) : {}),
      }}
    >
      <div className="candy-rays" />
      {vinyle === "transparent" && <div className="sticker-brillance" aria-hidden="true" />}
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
