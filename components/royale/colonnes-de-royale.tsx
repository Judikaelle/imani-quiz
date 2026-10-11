"use client";

import { type CSSProperties, memo, type ReactNode, useMemo } from "react";
import { FigureDuJoueur } from "@/components/figure/figure";
import { playerName } from "@/lib/duel/display";
import type { FigureDeRoyale, PalierDeRoyale } from "@/lib/multi/royale-ecran";

/**
 * Les deux colonnes de figures qui encadrent la question, et la bande qui les
 * remplace quand l'écran est trop étroit pour trois colonnes.
 *
 * ---------------------------------------------------------------------------
 * LA PLACE PERDUE, ET OÙ ELLE ÉTAIT
 * ---------------------------------------------------------------------------
 * La colonne faisait 8,5 rem, sa sous-grille deux ou trois colonnes FIXES quel
 * que soit le monde restant : à six joueurs, six tuiles de 56 px flottaient
 * dans 184 px, pour une figure de 18 px et un nom de 8 px illisible.
 *
 * Deux choses changent. La colonne passe à 21 rem, financée par la question
 * qu'un parent `max-w-3xl` ramène de 1024 à 768 px — `TourDeQuestion` garde son
 * `mx-auto max-w-5xl`, donc le Duel et le Multijoueur qui le partagent ne
 * risquent rien. Et la tuile change de FORME selon `palierDeRoyale` : portrait,
 * carte ou pastille.
 *
 * ---------------------------------------------------------------------------
 * LES COLONNES NE PORTENT QUE CELLES EN LICE
 * ---------------------------------------------------------------------------
 * C'est la condition pour que le palier grandisse : sans ça, cinquante tuiles
 * restent à l'écran quand dix personnes jouent, et les figures ne grossissent
 * jamais.
 *
 * MAIS PERSONNE NE DISPARAÎT DE L'ÉCRAN — `e2e/royale.spec.ts` le garde, et
 * c'était déjà une décision prise. Les sorties descendent dans une bande dédiée
 * en bas, à la taille d'une trace, leur nom dans `title` et `aria-label`. Ce qui
 * change est l'endroit, pas la promesse.
 *
 * ---------------------------------------------------------------------------
 * PLUS DE MARGE NÉGATIVE
 * ---------------------------------------------------------------------------
 * Le bloc de question portait `-mt-[max(5vh,4.5rem)]` pour rattraper le
 * décalage que `TourDeQuestion` se donne. Sous 1024 px, où le conteneur n'est
 * pas une grille, ce tirage s'appliquait en flux normal et le bloc RECOUVRAIT la
 * bande : un clic destiné à une figure partait au milieu. Le tirage est retiré.
 * Le prix est un peu de vide entre la bande et la question sur un téléphone, et
 * c'est le bon sens du dépôt : « une figure recouverte est un défaut, un
 * désalignement est cosmétique ».
 *
 * Tout ce fichier choisit des classes à partir de booléens décidés ailleurs
 * (`figuresDeRoyale`, `palierDeRoyale`, purs et gardés). Ce qui reste à
 * vérifier ici se regarde, et se dit.
 */

/**
 * Combien de tuiles par rangée dans une colonne, et à quelle taille.
 *
 * LES CLASSES SONT ÉCRITES EN ENTIER, jamais assemblées : Tailwind lit les
 * sources au build et ne génère que ce qu'il y voit littéralement. Un
 * `xl:${variable}` produirait une classe qui n'existe pas dans la feuille, et
 * la colonne retomberait silencieusement sur une seule rangée.
 */
const MESURES: Record<PalierDeRoyale, { colonnes: string; figure: string; nom: string; coeur: number }> = {
  portrait: { colonnes: "lg:grid-cols-1 xl:grid-cols-1", figure: "text-5xl", nom: "text-sm", coeur: 18 },
  carte: { colonnes: "lg:grid-cols-2 xl:grid-cols-3", figure: "text-[2.6rem]", nom: "text-[0.7rem]", coeur: 12 },
  pastille: { colonnes: "lg:grid-cols-3 xl:grid-cols-4", figure: "text-[2.1rem]", nom: "", coeur: 7 },
};

export function ColonnesDeRoyale({
  figures,
  monUsername,
  palier,
  children,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  palier: PalierDeRoyale;
  /** Le panneau de question, posé dans la cellule du milieu. */
  children: ReactNode;
}) {
  // La coupe suit l'ordre d'arrivée dans la salle : la place de sa figure ne
  // bouge donc pas d'une question à l'autre, ce qui est la condition pour la
  // retrouver d'un coup d'œil.
  //
  // Mémoïsée, comme les colonnes plus bas : ce composant se redessine à
  // chaque battement de l'horloge de la question — dix par seconde —, mais
  // les figures ne changent qu'entre deux questions. Sans ça, les cinquante figures,
  // dessinées deux fois (bande et colonnes), se réconciliaient à chaque
  // battement pour un chrono qui seul bougeait.
  const { enLice, sorties, gauche, droite } = useMemo(() => {
    const enLice = figures.filter((f) => !f.ligne.abandonne && f.vies > 0);
    const milieu = Math.ceil(enLice.length / 2);
    return {
      enLice,
      sorties: figures.filter((f) => f.ligne.abandonne || f.vies <= 0),
      gauche: enLice.slice(0, milieu),
      droite: enLice.slice(milieu),
    };
  }, [figures]);

  return (
    <div className="flex flex-col gap-3">
      <div className="lg:grid lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_minmax(0,13rem)] lg:items-start lg:gap-2 xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)_minmax(0,21rem)] xl:gap-4">
        {/* Sous `lg`, trois colonnes ne tiennent pas : une bande dense au-dessus
            de la question, l'emoji seul. `display: none` au-delà, donc l'élément
            sort de la grille et ne prend aucune cellule. */}
        <BandeDeRoyale figures={enLice} monUsername={monUsername} />

        <ColonneDeFigures figures={gauche} monUsername={monUsername} palier={palier} cote="gauche" />

        <div className="mx-auto min-w-0 max-w-3xl">{children}</div>

        <ColonneDeFigures figures={droite} monUsername={monUsername} palier={palier} cote="droite" />
      </div>

      {sorties.length > 0 && <BandeDesSorties figures={sorties} />}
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

const LIBELLE: Record<string, string> = {
  parti: "a quitté",
  tombe: "sort du jeu",
  spectateur: "regarde",
  blesse: "perd une vie",
  "en-jeu": "en lice",
};

function Coeur({ taille, plein }: { taille: number; plein: boolean }) {
  return (
    <svg data-coeur="" width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 21S3 14.5 3 8.8C3 5.6 5.5 3.5 8.2 3.5c1.8 0 3.1 1 3.8 2 .7-1 2-2 3.8-2C18.5 3.5 21 5.6 21 8.8 21 14.5 12 21 12 21Z"
        fill={plein ? "var(--candy-lose)" : "color-mix(in srgb, var(--foreground) 14%, transparent)"}
        stroke="var(--candy-ink)"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/**
 * Une figure en lice : l'emoji, le nom, ses cœurs.
 *
 * AUCUNE ANIMATION ICI : la blessure et la chute se jouent dans la trappe, qui
 * pose ces mêmes colonnes et y écrit elle-même — `data-trappe-tuile` sur la
 * figure, `data-vide` sur un cœur (`data-coeur`), qu'elle retrouve par
 * `data-figure` et `data-boite`. Pendant une question, les colonnes montrent
 * l'état posé du tour — c'est ce qu'on veut regarder du coin de l'œil en
 * cherchant sa réponse.
 */
function Figure({
  f,
  monUsername,
  palier,
  rang,
}: {
  f: FigureDeRoyale;
  monUsername: string;
  palier: PalierDeRoyale;
  /** Sa place dans la colonne : c'est elle qui décale son arrivée. */
  rang: number;
}) {
  const etat = etatDeLaFigure(f);
  const moi = f.ligne.username === monUsername;
  const mesures = MESURES[palier];
  const nom = playerName(f.ligne.username);
  const auBord = f.vies === 1;

  const commun = {
    "data-figure": f.ligne.username,
    "data-etat": etat,
    // Sur sa dernière vie, la tuile clignote en rouge — la mienne garde son or.
    "data-derniere-vie": auBord && !moi && etat !== "tombe" ? "" : undefined,
    title: `${nom} — ${LIBELLE[etat]}`,
    "aria-label": `${nom} — ${LIBELLE[etat]}`,
  };

  /*
   * LA CASCADE EST L'INFORMATION. Quarante-cinq millisecondes entre deux
   * voisines : à vingt-cinq figures, la colonne se remplit en un peu plus
   * d'une seconde au lieu d'apparaître d'un bloc — et on compte les gens en
   * les regardant se poser, au lieu de lire un nombre.
   *
   * Ce fichier n'avait AUCUNE animation, dans trois cent trente lignes ; c'est
   * la moitié de l'écran pendant une question.
   */
  const arrivee = { "--royale-rang": rang } as CSSProperties;

  const bordure = moi ? "var(--candy-gold)" : auBord ? "color-mix(in srgb, var(--candy-lose) 55%, transparent)" : "var(--border)";

  const coeurs = (
    <div className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: Math.max(f.vies, 1) }, (_, i) => (
        <Coeur key={i} taille={mesures.coeur} plein={i < f.vies} />
      ))}
    </div>
  );

  // Le portrait est une RANGÉE : la figure en grand à gauche, le nom et les
  // cœurs à droite. C'est ce qui remplit la colonne sans vide quand la table
  // s'est vidée, là où des tuiles carrées laisseraient la moitié de la hauteur.
  if (palier === "portrait") {
    return (
      <li
        {...commun}
        className="royale-pose-figure flex items-center gap-3 rounded-[1.4rem] border-[3px] px-3 py-2.5"
        style={{
          ...arrivee,
          borderColor: bordure,
          background: "color-mix(in srgb, var(--card) 70%, transparent)",
          boxShadow: moi ? "0 4px 0 color-mix(in srgb, var(--candy-gold) 35%, transparent)" : undefined,
        }}
      >
        <span data-boite="" className={`${mesures.figure} shrink-0 leading-none`}>
          <FigureDuJoueur avatar={f.ligne.avatar} joueur={f.ligne.username} className="block size-[1.2em]" />
        </span>
        <div className="flex min-w-0 flex-grow flex-col gap-1.5">
          <span
            className={`${mesures.nom} truncate font-black leading-tight`}
            style={{ color: moi ? "var(--candy-gold)" : "var(--foreground)" }}
          >
            {nom}
          </span>
          {coeurs}
        </div>
      </li>
    );
  }

  return (
    <li
      {...commun}
      className="royale-pose-figure flex flex-col items-center justify-center gap-1 rounded-2xl border-2 px-0.5 py-1.5"
      style={{ ...arrivee, borderColor: bordure, background: "color-mix(in srgb, var(--card) 70%, transparent)" }}
    >
      <span data-boite="" className={`${mesures.figure} leading-none`}>
        <FigureDuJoueur avatar={f.ligne.avatar} joueur={f.ligne.username} className="block size-[1.2em]" />
      </span>
      {mesures.nom !== "" && (
        <span
          className={`${mesures.nom} w-full truncate text-center font-black leading-tight`}
          style={{ color: moi ? "var(--candy-gold)" : "var(--foreground)" }}
        >
          {nom}
        </span>
      )}
      {coeurs}
    </li>
  );
}

const ColonneDeFigures = memo(function ColonneDeFigures({
  figures,
  monUsername,
  palier,
  cote,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  palier: PalierDeRoyale;
  cote: "gauche" | "droite";
}) {
  return (
    <ul
      data-colonne={cote}
      aria-label={cote === "gauche" ? "Les figures, première moitié" : "Les figures, seconde moitié"}
      /* LE MÊME DÉCALAGE HAUT QUE LA COLONNE DE JEU, DES DEUX CÔTÉS. La barre
         système a un bloc fixe en haut à gauche ET à droite, et sans ce
         décalage les premières figures sont recouvertes : un clic destiné à
         l'une d'elles part au bouton d'accueil ou au réglage du volume. Mesuré,
         pas supposé. */
      className={`hidden gap-1.5 px-1 lg:grid lg:pt-[max(5vh,4.5rem)] ${MESURES[palier].colonnes}`}
    >
      {figures.map((f, rang) => (
        <Figure key={f.ligne.username} f={f} monUsername={monUsername} palier={palier} rang={rang} />
      ))}
    </ul>
  );
});

/** Les écrans étroits : l'emoji seul, dix par rangée, et mes cœurs nulle part — la jauge les porte. */
const BandeDeRoyale = memo(function BandeDeRoyale({ figures, monUsername }: { figures: FigureDeRoyale[]; monUsername: string }) {
  return (
    <ul
      data-colonne="bande"
      aria-label="Les figures"
      className="mx-auto grid w-full max-w-5xl grid-cols-10 gap-1 px-4 pt-[max(5vh,4.5rem)] lg:hidden"
    >
      {figures.map((f, rang) => {
        const nom = playerName(f.ligne.username);
        const etat = etatDeLaFigure(f);
        return (
          <li
            key={f.ligne.username}
            data-figure={f.ligne.username}
            data-etat={etat}
            data-derniere-vie={f.vies === 1 && f.ligne.username !== monUsername && etat !== "tombe" ? "" : undefined}
            title={`${nom} — ${LIBELLE[etat]}`}
            aria-label={`${nom} — ${LIBELLE[etat]}`}
            className="royale-pose-figure flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 py-1"
            style={{
              ["--royale-rang" as string]: rang,
              borderColor:
                f.ligne.username === monUsername
                  ? "var(--candy-gold)"
                  : f.vies === 1
                    ? "color-mix(in srgb, var(--candy-lose) 55%, transparent)"
                    : "var(--border)",
              background: "color-mix(in srgb, var(--card) 70%, transparent)",
            }}
          >
            <span data-boite="" className="text-xl leading-none">
              <FigureDuJoueur avatar={f.ligne.avatar} joueur={f.ligne.username} className="block size-[1.2em]" />
            </span>
            <div className="flex gap-0.5" aria-hidden="true">
              {Array.from({ length: Math.max(f.vies, 1) }, (_, i) => (
                <span
                  key={i}
                  data-coeur=""
                  className="size-1.5 rounded-full"
                  style={{
                    background:
                      i < f.vies ? "var(--candy-lose)" : "color-mix(in srgb, var(--foreground) 14%, transparent)",
                  }}
                />
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
});

/**
 * Celles et ceux qui ont quitté la partie : hors des colonnes, mais à l'écran.
 *
 * C'est ce qui permet aux colonnes de ne porter que les vivantes — donc au
 * palier de grandir — sans rien retirer de l'écran. `data-figure` et
 * `data-etat` sont les mêmes qu'ailleurs, à la taille d'une trace.
 */
const BandeDesSorties = memo(function BandeDesSorties({ figures }: { figures: FigureDeRoyale[] }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 pt-2" data-colonne="sorties">
      {/* TOUT EN BAS ET CENTRÉE. Elle était collée à gauche derrière son
          étiquette, ce qui en faisait une ligne de plus à lire au lieu d'une
          rangée qu'on embrasse d'un coup d'œil. */}
      <span className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">Sorties</span>
      <ul
        aria-label="Les figures sorties du jeu"
        className="flex max-w-full flex-wrap items-center justify-center gap-1"
      >
        {figures.map((f) => {
          const nom = playerName(f.ligne.username);
          const etat = etatDeLaFigure(f);
          return (
            <li
              key={f.ligne.username}
              data-figure={f.ligne.username}
              data-etat={etat}
              title={`${nom} — ${LIBELLE[etat]}`}
              aria-label={`${nom} — ${LIBELLE[etat]}`}
              className="text-lg leading-none"
              style={{ filter: "grayscale(1)", opacity: etat === "parti" ? 0.22 : 0.42 }}
            >
              <FigureDuJoueur avatar={f.ligne.avatar} joueur={f.ligne.username} className="inline-block size-[1.2em] align-[-0.25em]" />
            </li>
          );
        })}
      </ul>
    </div>
  );
});
