"use client";

import type { ReactNode } from "react";
import { avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import type { FigureDeRoyale } from "@/lib/multi/royale-ecran";

/**
 * Les deux colonnes de figures qui encadrent la question, et la bande qui les
 * remplace quand l'écran est trop étroit pour trois colonnes.
 *
 * SANS TOUCHER `TourDeQuestion` : sa racine est un `mx-auto max-w-5xl`, donc
 * elle se recentre d'elle-même dans la cellule du milieu. C'est ce qui permet
 * d'habiller la royale sans risquer quoi que ce soit pour le duel et le
 * Multijoueur, qui partagent ce composant.
 *
 * TOUT CE QUI EST ICI EST UN ÉTAT TRANSITOIRE D'ANIMATION, donc rien ne s'y
 * teste : seule la normalisation qui CALCULE ces états est gardée
 * (`ligneDeGrilleRoyale`, `figuresDeRoyale`, `avatarsTombes` dans
 * lib/multi/royale-ecran.ts). Ce fichier choisit des classes à partir de
 * booléens déjà décidés ailleurs — ce qui reste à vérifier ici se regarde, et
 * c'est dit dans le rapport de la tranche plutôt que couvert en apparence.
 */
export function ColonnesDeRoyale({
  figures,
  monUsername,
  children,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  /** Le panneau de question, posé dans la cellule du milieu. */
  children: ReactNode;
}) {
  // Vingt-cinq par côté à table pleine, et la coupe suit l'ordre d'arrivée dans
  // la salle : la place de sa figure ne bouge donc pas d'une question à l'autre,
  // ce qui est la condition pour la retrouver d'un coup d'œil.
  const milieu = Math.ceil(figures.length / 2);
  const gauche = figures.slice(0, milieu);
  const droite = figures.slice(milieu);

  return (
    /*
     * `items-start` : les colonnes se posent en haut de leur cellule au lieu de
     * s'étirer sur la hauteur d'une question longue.
     *
     * LE DÉCOMPTE « 3, 2, 1 » DE `TourDeQuestion` EST UNE COUCHE
     * `fixed inset-0 z-40` : il RECOUVRIRA ces colonnes pendant les trois
     * premières secondes de la première question, et c'est accepté en
     * connaissance de cause. Trois raisons : il n'apparaît qu'à la question 0,
     * où les cinquante figures sont intactes et n'ont rien à raconter ; il est
     * `pointer-events-none`, donc il ne vole aucun clic ; et les faire arriver
     * après lui les ferait surgir d'un coup au moment exact où le chrono part.
     */
    <div className="lg:grid lg:grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_minmax(0,8.5rem)] lg:items-start lg:gap-1 xl:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)_minmax(0,11.5rem)] xl:gap-3">
      {/*
       * Sous `lg`, trois colonnes ne tiennent pas : une bande dense au-dessus de
       * la question, sans nom ni cœur — l'emoji seul, à dix par rangée. Cinquante
       * figures y prennent cinq rangées d'environ 2 rem au lieu des vingt-huit
       * qu'une colonne verticale demanderait. Le balayage reste visible, et c'est
       * tout ce qu'on lui demande sur un téléphone.
       *
       * `display: none` au-delà : l'élément sort alors de la grille et ne prend
       * aucune cellule.
       */}
      <BandeDeRoyale figures={figures} monUsername={monUsername} />
      <ColonneDeFigures figures={gauche} monUsername={monUsername} cote="gauche" />
      {/* Sur un téléphone, la bande porte déjà le décalage qui passe sous la
          barre système, et son bas est bien plus bas que ses 56 px : le
          décalage propre de `TourDeQuestion` ferait alors 72 px de vide entre
          les deux. On le reprend — et seulement là, la grille de `lg` remettant
          chaque colonne dans sa cellule. */}
      <div className="-mt-[max(5vh,4.5rem)] min-w-0 lg:mt-0">{children}</div>
      <ColonneDeFigures figures={droite} monUsername={monUsername} cote="droite" />
    </div>
  );
}

/** Où en est cette figure — c'est aussi ce que les parcours liront. */
function etatDeLaFigure(f: FigureDeRoyale): "parti" | "tombe" | "spectateur" | "blesse" | "en-jeu" {
  if (f.ligne.abandonne) return "parti";
  if (f.ligne.elimineIci && f.revelee) return "tombe";
  if (f.ligne.spectateur) return "spectateur";
  if (f.ligne.blesse && f.revelee) return "blesse";
  return "en-jeu";
}

/** Les classes d'animation, et elles seules : le gris et l'opacité vivent dans la tuile. */
const ANIMATION: Record<string, string> = { tombe: "royale-chute", blesse: "royale-blessure" };

/**
 * Une figure : l'emoji, le nom, et ses cœurs.
 *
 * `hors` couvre les trois façons de ne plus être en lice — parti, sorti à
 * l'instant, spectateur d'un tour précédent — et c'est lui qui porte le gris.
 * L'animation ne le porte pas : voir la note de `royale-chute` dans
 * globals.css.
 */
function Figure({
  f,
  monUsername,
  compacte = false,
}: {
  f: FigureDeRoyale;
  monUsername: string;
  /** La bande des écrans étroits : l'emoji seul, sans nom ni cœur. */
  compacte?: boolean;
}) {
  const etat = etatDeLaFigure(f);
  const hors = etat === "parti" || etat === "tombe" || etat === "spectateur";
  const moi = f.ligne.username === monUsername;

  return (
    <li
      data-figure={f.ligne.username}
      data-etat={etat}
      /* Le nom ET l'état, parce qu'à cette taille la figure ne porte pas son
         nom en clair sur la bande compacte, et que « ♥♥ » ne se lit pas. */
      title={`${playerName(f.ligne.username)} — ${LIBELLE[etat]}`}
      aria-label={`${playerName(f.ligne.username)} — ${LIBELLE[etat]}`}
      className={`flex flex-col items-center justify-center rounded-lg border-2 ${
        compacte ? "px-0 py-0.5" : "px-0.5 py-1"
      } ${ANIMATION[etat] ?? ""}`}
      style={{
        borderColor: moi ? "var(--candy-gold)" : hors ? "transparent" : "var(--border)",
        background: hors ? "transparent" : "color-mix(in srgb, var(--card) 70%, transparent)",
        opacity: etat === "parti" ? 0.2 : hors ? 0.4 : 1,
        filter: hors ? "grayscale(1)" : undefined,
      }}
    >
      <span className={compacte ? "text-base leading-none" : "text-lg leading-none"}>
        {avatarEmoji(f.ligne.avatar)}
      </span>
      {!compacte && (
        <>
          <span className="w-full truncate text-center text-[0.5rem] font-black leading-tight">
            {playerName(f.ligne.username)}
          </span>
          {/* Les cœurs, et rien quand il n'y en a plus : une rangée vide dirait
              « zéro vie » moins clairement que le gris de la tuile. */}
          <span aria-hidden="true" className="text-[0.55rem] leading-none" style={{ color: "var(--candy-lose)" }}>
            {"♥".repeat(f.vies)}
          </span>
        </>
      )}
    </li>
  );
}

const LIBELLE: Record<string, string> = {
  parti: "a quitté",
  tombe: "sort du jeu",
  spectateur: "regarde",
  blesse: "perd une vie",
  "en-jeu": "en lice",
};

function ColonneDeFigures({
  figures,
  monUsername,
  cote,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  cote: "gauche" | "droite";
}) {
  return (
    <ul
      data-colonne={cote}
      aria-label={cote === "gauche" ? "Les figures, première moitié" : "Les figures, seconde moitié"}
      /*
       * LES DEUX COLONNES PRENNENT LE MÊME DÉCALAGE HAUT QUE LA COLONNE DE JEU.
       *
       * La décision portait d'abord sur la colonne DROITE seule : la barre
       * système est fixe en haut à droite et descend jusqu'à 56 px ; à 1280 de
       * large, le panneau des réglages occupe x 1080→1264, soit en plein dans
       * cette colonne. Sans ce `pt-[max(5vh,4.5rem)]` — celui de
       * `TourDeQuestion`, à la valeur près — ses premières figures sont
       * recouvertes, et un clic destiné à l'une d'elles part au réglage du
       * volume. C'est exactement le défaut déjà vécu ici pour « Quitter ».
       *
       * Le prix annoncé était un désalignement avec la colonne gauche, réputée
       * libre. ELLE NE L'EST PAS, et c'est une mesure et non une intuition :
       * la barre système a AUSSI un bloc fixe en haut à gauche — `fixed left-4
       * top-4`, x 16→56, y 16→56 — et la première tuile de la colonne gauche
       * occupe x 0→59, y 0→49. Le recouvrement est le même, du même ordre, par
       * le bouton symétrique ; il a été vu à l'œil puis mesuré dans la page.
       *
       * Les deux colonnes s'écartent donc du haut, et le désalignement annoncé
       * n'a plus lieu d'être : le raisonnement qui l'acceptait — une figure
       * recouverte est un défaut, un désalignement est cosmétique — conduit
       * ici à n'avoir ni l'un ni l'autre.
       */
      className="hidden grid-cols-2 gap-1 px-1 lg:grid lg:pt-[max(5vh,4.5rem)] xl:grid-cols-3"
    >
      {figures.map((f) => (
        <Figure key={f.ligne.username} f={f} monUsername={monUsername} />
      ))}
    </ul>
  );
}

function BandeDeRoyale({ figures, monUsername }: { figures: FigureDeRoyale[]; monUsername: string }) {
  return (
    <ul
      data-colonne="bande"
      aria-label="Les figures"
      className="mx-auto grid w-full max-w-5xl grid-cols-10 gap-1 px-4 pt-[max(5vh,4.5rem)] lg:hidden"
    >
      {figures.map((f) => (
        <Figure key={f.ligne.username} f={f} monUsername={monUsername} compacte />
      ))}
    </ul>
  );
}
