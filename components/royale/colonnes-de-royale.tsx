"use client";

import { type CSSProperties, memo, type ReactNode, useEffect, useMemo } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { BulleDEmote } from "@/components/figure/bulle-d-emote";
import { FigureDuJoueur } from "@/components/figure/figure";
import { ParticulesDEmotes } from "@/components/figure/particules-d-emotes";
import { playerName } from "@/lib/duel/display";
import type { Dictionnaire } from "@/lib/i18n/fr";
import { reactionDeTouche } from "@/lib/figure/emotes";
import { estBot } from "@/lib/multi/bots";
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
 * risquent rien. Et la tuile change de TAILLE selon `palierDeRoyale` : portrait,
 * carte ou pastille — carrée dans les trois (Tony, 14 octobre 2026).
 *
 * ---------------------------------------------------------------------------
 * UNE PERSONNE ÉLIMINÉE RESTE À SA PLACE
 * ---------------------------------------------------------------------------
 * Les colonnes ne portaient que celles en lice, et les éliminées descendaient
 * dans la bande des sorties : c'était la condition pour que le palier
 * grandisse à mesure que le champ se vide. Depuis le 14 octobre 2026, à la
 * demande de Pierre, une éliminée reste sur SA case, grise, ses accessoires
 * abîmés (`abimee`, lib/figure/dessin.ts) — on la retrouve où on l'a toujours
 * vue, et la retombée de la trappe y aboutit. Le palier suit donc qui est à
 * table (`aTable`, lib/multi/royale-ecran.ts), et non plus qui est en lice.
 *
 * PERSONNE NE DISPARAÎT DE L'ÉCRAN — `e2e/royale.spec.ts` le garde. La bande
 * des sorties ne porte plus que qui a QUITTÉ la partie, à la taille d'une
 * trace, son nom dans `title` et `aria-label`.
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
  // Les cœurs, plus gros : on voyait mal une vie partir (Tony, 14 octobre 2026).
  portrait: { colonnes: "lg:grid-cols-2 xl:grid-cols-2", figure: "text-[4.2rem]", nom: "text-sm", coeur: 22 },
  carte: { colonnes: "lg:grid-cols-2 xl:grid-cols-3", figure: "text-[2.6rem]", nom: "text-[calc(0.7rem*var(--echelle-texte,1))]", coeur: 16 },
  pastille: { colonnes: "lg:grid-cols-3 xl:grid-cols-4", figure: "text-[2.1rem]", nom: "", coeur: 10 },
};

export function ColonnesDeRoyale({
  figures,
  monUsername,
  palier,
  children,
  onEmote,
  onEnvoyerEmote,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  palier: PalierDeRoyale;
  /** Le panneau de question, posé dans la cellule du milieu. */
  children: ReactNode;
  /** Ouvrir le menu d'emotes, accroché à SA figure (l'élément cliqué). */
  onEmote?: (ancre: HTMLElement) => void;
  /** Envoyer une réaction sans ouvrir le menu — les touches 1 à 0. */
  onEnvoyerEmote?: (texte: string) => void;
}) {
  useRaccourcisDEmotes(monUsername, onEmote, onEnvoyerEmote);

  // La coupe suit l'ordre d'arrivée dans la salle : la place de sa figure ne
  // bouge donc pas d'une question à l'autre, ce qui est la condition pour la
  // retrouver d'un coup d'œil.
  //
  // Mémoïsée, comme les colonnes plus bas : ce composant se redessine à
  // chaque battement de l'horloge de la question — dix par seconde —, mais
  // les figures ne changent qu'entre deux questions. Sans ça, les cinquante figures,
  // dessinées deux fois (bande et colonnes), se réconciliaient à chaque
  // battement pour un chrono qui seul bougeait.
  const { aTable, sorties, gauche, droite } = useMemo(() => {
    // À table : en lice ET éliminées, qui gardent leur case. Seul un départ
    // en sort.
    const aTable = figures.filter((f) => !f.ligne.abandonne);
    const milieu = Math.ceil(aTable.length / 2);
    return {
      aTable,
      sorties: figures.filter((f) => f.ligne.abandonne),
      gauche: aTable.slice(0, milieu),
      droite: aTable.slice(milieu),
    };
  }, [figures]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_minmax(0,13rem)] lg:items-start lg:gap-2 xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)_minmax(0,21rem)] xl:gap-4">
        {/* Sous `lg`, trois colonnes ne tiennent pas : une bande dense, l'emoji
            seul — SOUS la question. Au-dessus, à cinquante, elle faisait cinq
            rangées : à 200 % sur 1280 × 720, l'énoncé puis les propositions
            tombaient sous le bas de l'écran pendant que le chrono tournait
            (audit d'accessibilité du 20 novembre 2026). `display: none` au-delà
            de `lg`, donc l'élément sort de la grille et ne prend aucune cellule. */}
        <BandeDeRoyale figures={aTable} monUsername={monUsername} onEmote={onEmote} />

        <ColonneDeFigures figures={gauche} monUsername={monUsername} palier={palier} cote="gauche" onEmote={onEmote} />

        <div className="mx-auto w-full min-w-0 max-w-3xl">{children}</div>

        <ColonneDeFigures figures={droite} monUsername={monUsername} palier={palier} cote="droite" onEmote={onEmote} />
      </div>

      {sorties.length > 0 && <BandeDesSorties figures={sorties} />}

      <ParticulesDEmotes emotes={figures.map((f) => [f.ligne.username, f.ligne.emote] as const)} monUsername={monUsername} />
    </div>
  );
}

/**
 * Une personne entrée par le code : ni moi, ni un bot. Son cadre est bleu, et
 * son nom se lit à toutes les tailles (Pierre, 27 octobre 2026) — au milieu
 * de quarante bots, on ne retrouvait pas ses amis.
 */
function estAmi(username: string, monUsername: string): boolean {
  return username !== monUsername && !estBot(username);
}

/** Où en est cette figure — c'est aussi ce que les parcours liront. */
function etatDeLaFigure(f: FigureDeRoyale): "parti" | "tombe" | "spectateur" | "blesse" | "en-jeu" {
  if (f.ligne.abandonne) return "parti";
  if (f.ligne.elimineIci && f.revelee) return "tombe";
  if (f.ligne.spectateur) return "spectateur";
  if (f.ligne.blesse && f.revelee) return "blesse";
  return "en-jeu";
}

/** Éliminée, mais toujours à table : sur sa case, grise, ses accessoires abîmés. */
function estEliminee(etat: ReturnType<typeof etatDeLaFigure>): boolean {
  return etat === "tombe" || etat === "spectateur";
}

/**
 * Les raccourcis du labo, tant que les colonnes sont à l'écran : 1 à 9 puis 0
 * envoient une réaction, E ouvre le menu sur ma figure. Jamais pendant qu'on
 * tape (la réponse libre est un champ texte), ni avec un modificateur — Ctrl+1
 * appartient au navigateur.
 */
function useRaccourcisDEmotes(
  monUsername: string,
  onEmote: ((ancre: HTMLElement) => void) | undefined,
  onEnvoyerEmote: ((texte: string) => void) | undefined,
) {
  useEffect(() => {
    if (!onEmote && !onEnvoyerEmote) return;
    const touche = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
      const cible = ev.target instanceof HTMLElement ? ev.target : null;
      if (cible?.closest("input, textarea, select, [contenteditable='true']")) return;
      const reaction = reactionDeTouche(ev.key);
      if (reaction && onEnvoyerEmote) {
        ev.preventDefault();
        onEnvoyerEmote(reaction.texte);
        return;
      }
      if ((ev.key === "e" || ev.key === "E") && onEmote && !cible?.closest(".menu-emotes")) {
        // Deux exemplaires de ma figure existent (colonnes larges, bande
        // étroite) : seul celui qui est affiché a des rectangles.
        const visible = [
          ...document.querySelectorAll<HTMLElement>(`[data-figure="${CSS.escape(monUsername)}"] [data-ma-figure]`),
        ].find((el) => el.getClientRects().length > 0);
        if (!visible) return;
        ev.preventDefault();
        onEmote(visible);
      }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [monUsername, onEmote, onEnvoyerEmote]);
}

/** Le gris d'une éliminée — celui que la retombée de la trappe fait monter. */
const GRISE: CSSProperties = { filter: "grayscale(1)", opacity: 0.6 };

/**
 * La boîte d'une figure (`data-boite`, que la trappe mesure), avec ce que les
 * emotes y ajoutent : la bulle de l'emoji au-dessus de la tête, hors du gris
 * des éliminés pour rester lisible, et — sur MA figure seulement — un vrai
 * bouton qui ouvre le menu des gestes, au clic, au clavier comme à la manette.
 */
function FigureAEmote({
  className,
  emote,
  grise,
  onEmote,
  children,
}: {
  className: string;
  emote: string | null;
  grise: boolean;
  onEmote?: (ancre: HTMLElement) => void;
  children: ReactNode;
}) {
  const style = grise ? GRISE : undefined;
  const t = useT().royale.figures;
  return (
    <span data-boite="" className={`relative ${className}`}>
      {onEmote ? (
        <button
          type="button"
          onClick={(ev) => onEmote(ev.currentTarget)}
          data-ma-figure=""
          aria-label={t.emotesAria}
          title={t.emotesTitre}
          className="block cursor-pointer select-none rounded-full outline-offset-2 focus-visible:outline-3 focus-visible:outline-candy-gold"
          style={style}
        >
          {children}
        </button>
      ) : (
        <span className="block" style={style}>
          {children}
        </span>
      )}
      {emote && (
        <BulleDEmote key={emote} emote={emote} />
      )}
    </span>
  );
}

/** Le mot de l'état d'une figure, dans la langue de qui lit. */
function libelleDeLEtat(t: Dictionnaire["royale"]["figures"], etat: ReturnType<typeof etatDeLaFigure>): string {
  return t.etats[etat === "en-jeu" ? "enJeu" : etat];
}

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
  onEmote,
}: {
  f: FigureDeRoyale;
  monUsername: string;
  palier: PalierDeRoyale;
  /** Sa place dans la colonne : c'est elle qui décale son arrivée. */
  rang: number;
  /** Ouvrir le menu d'emotes quand c'est SA figure. */
  onEmote?: (ancre: HTMLElement) => void;
}) {
  const t = useT().royale.figures;
  const etat = etatDeLaFigure(f);
  const moi = f.ligne.username === monUsername;
  const ami = estAmi(f.ligne.username, monUsername);
  const mesures = MESURES[palier];
  const nom = playerName(f.ligne.username);
  const auBord = f.vies === 1;
  const eliminee = estEliminee(etat);

  const commun = {
    "data-figure": f.ligne.username,
    "data-etat": etat,
    "data-abimee": eliminee ? "" : undefined,
    "data-ami": ami ? "" : undefined,
    // Sur sa dernière vie, la tuile clignote en rouge — la mienne garde son or,
    // celle d'un ami son bleu : c'est leur cadre qui les fait retrouver.
    "data-derniere-vie": auBord && !moi && !ami && etat !== "tombe" ? "" : undefined,
    title: `${nom} — ${libelleDeLEtat(t, etat)}`,
    "aria-label": `${nom} — ${libelleDeLEtat(t, etat)}`,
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

  const bordure = moi
    ? "var(--candy-gold)"
    : ami
      ? "var(--candy-p1)"
      : auBord
        ? "color-mix(in srgb, var(--candy-lose) 55%, transparent)"
        : "var(--border)";
  // Le nom, à toutes les tailles pour un ami et pour moi : la pastille n'en
  // montre aucun, et c'est à cette taille-là, à cinquante, qu'on les cherche.
  const etiquette = mesures.nom !== "" ? nom : moi ? t.toi : ami ? nom : null;

  const coeurs = (
    <div className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: Math.max(f.vies, 1) }, (_, i) => (
        <Coeur key={i} taille={mesures.coeur} plein={i < f.vies} />
      ))}
    </div>
  );

  // Toutes les tuiles sont CARRÉES, quel que soit le palier : la figure en
  // haut, le nom puis les cœurs dessous. Le portrait était une rangée — la
  // figure à gauche, le nom à droite — pour remplir la colonne quand la table
  // s'est vidée ; le carré se lit mieux et c'est plus joli (Tony, 14 octobre
  // 2026), et le portrait passe à deux tuiles par rangée pour garder la place.
  return (
    <li
      {...commun}
      className={`royale-pose-figure flex aspect-square flex-col items-center justify-center gap-1 px-1 py-1.5 ${palier === "portrait" ? "rounded-[1.4rem] border-[3px]" : "rounded-2xl border-2"}`}
      style={{
        ...arrivee,
        borderColor: bordure,
        background: "color-mix(in srgb, var(--card) 70%, transparent)",
        boxShadow:
          (moi || ami) && palier === "portrait"
            ? `0 4px 0 color-mix(in srgb, ${moi ? "var(--candy-gold)" : "var(--candy-p1)"} 35%, transparent)`
            : undefined,
      }}
    >
      <FigureAEmote
        className={`${mesures.figure} leading-none`}
        emote={f.ligne.emote}
        grise={eliminee}
        onEmote={moi ? onEmote : undefined}
      >
        <FigureDuJoueur
          avatar={f.ligne.avatar}
          joueur={f.ligne.username}
          className="block size-[1.2em]"
          /* Vivante, éliminée comprise : toutes les figures bougent, partout
            dans la royale (Pierre, 27 octobre 2026). Le gris et les
            accessoires abîmés disent seuls qu'elle ne joue plus. */
          vivante
          abimee={eliminee}
          emote={f.ligne.emote}
        />
      </FigureAEmote>
      {etiquette !== null && (
        <span
          className={`${mesures.nom || "text-[calc(0.6rem*var(--echelle-texte,1))]"} w-full truncate text-center font-black leading-tight`}
          style={{
            color: moi ? "var(--candy-gold)" : ami ? "var(--candy-p1)" : eliminee ? "var(--muted-foreground)" : "var(--foreground)",
          }}
        >
          {etiquette}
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
  onEmote,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  palier: PalierDeRoyale;
  cote: "gauche" | "droite";
  onEmote?: (ancre: HTMLElement) => void;
}) {
  const t = useT().royale.figures;
  return (
    <ul
      data-colonne={cote}
      aria-label={cote === "gauche" ? t.premiereMoitie : t.secondeMoitie}
      /* LE MÊME DÉCALAGE HAUT QUE LA COLONNE DE JEU, DES DEUX CÔTÉS. La barre
         système a un bloc fixe en haut à gauche ET à droite, et sans ce
         décalage les premières figures sont recouvertes : un clic destiné à
         l'une d'elles part au bouton d'accueil ou au réglage du volume. Mesuré,
         pas supposé. */
      className={`hidden gap-1.5 px-1 lg:grid lg:pt-[max(5vh,4.5rem)] ${MESURES[palier].colonnes}`}
    >
      {figures.map((f, rang) => (
        <Figure key={f.ligne.username} f={f} monUsername={monUsername} palier={palier} rang={rang} onEmote={onEmote} />
      ))}
    </ul>
  );
});

/** Les écrans étroits : l'emoji seul, dix par rangée, et mes cœurs nulle part — la jauge les porte. */
const BandeDeRoyale = memo(function BandeDeRoyale({ figures, monUsername, onEmote }: { figures: FigureDeRoyale[]; monUsername: string; onEmote?: (ancre: HTMLElement) => void }) {
  const t = useT().royale.figures;
  return (
    <ul
      data-colonne="bande"
      aria-label={t.bande}
      className="order-last mx-auto grid w-full max-w-5xl grid-cols-10 gap-1 px-4 pb-6 lg:hidden"
    >
      {figures.map((f, rang) => {
        const nom = playerName(f.ligne.username);
        const etat = etatDeLaFigure(f);
        const eliminee = estEliminee(etat);
        return (
          <li
            key={f.ligne.username}
            data-figure={f.ligne.username}
            data-etat={etat}
            data-abimee={eliminee ? "" : undefined}
            data-ami={estAmi(f.ligne.username, monUsername) ? "" : undefined}
            data-derniere-vie={
              f.vies === 1 && f.ligne.username !== monUsername && !estAmi(f.ligne.username, monUsername) && etat !== "tombe"
                ? ""
                : undefined
            }
            title={`${nom} — ${libelleDeLEtat(t, etat)}`}
            aria-label={`${nom} — ${libelleDeLEtat(t, etat)}`}
            className="royale-pose-figure flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border-2 py-1"
            style={{
              ["--royale-rang" as string]: rang,
              borderColor:
                f.ligne.username === monUsername
                  ? "var(--candy-gold)"
                  : estAmi(f.ligne.username, monUsername)
                    ? "var(--candy-p1)"
                    : f.vies === 1
                    ? "color-mix(in srgb, var(--candy-lose) 55%, transparent)"
                    : "var(--border)",
              background: "color-mix(in srgb, var(--card) 70%, transparent)",
            }}
          >
            <FigureAEmote
              className="text-xl leading-none"
              emote={f.ligne.emote}
              grise={eliminee}
              onEmote={f.ligne.username === monUsername ? onEmote : undefined}
            >
              <FigureDuJoueur
                avatar={f.ligne.avatar}
                joueur={f.ligne.username}
                className="block size-[1.2em]"
                vivante
                abimee={eliminee}
                emote={f.ligne.emote}
              />
            </FigureAEmote>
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
 * Plus les éliminées depuis le 14 octobre 2026 : elles gardent leur case
 * (voir en tête). Qui part, en revanche, n'a plus de place à tenir.
 * `data-figure` et `data-etat` sont les mêmes qu'ailleurs, à la taille d'une
 * trace.
 */
const BandeDesSorties = memo(function BandeDesSorties({ figures }: { figures: FigureDeRoyale[] }) {
  const t = useT().royale.figures;
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 pt-2" data-colonne="sorties">
      {/* TOUT EN BAS ET CENTRÉE. Elle était collée à gauche derrière son
          étiquette, ce qui en faisait une ligne de plus à lire au lieu d'une
          rangée qu'on embrasse d'un coup d'œil. */}
      <span className="text-[calc(0.6rem*var(--echelle-texte,1))] font-black uppercase tracking-widest text-muted-foreground">{t.sorties}</span>
      <ul
        aria-label={t.sortiesListe}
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
              title={`${nom} — ${libelleDeLEtat(t, etat)}`}
              aria-label={`${nom} — ${libelleDeLEtat(t, etat)}`}
              className="text-lg leading-none"
              style={{ filter: "grayscale(1)", opacity: etat === "parti" ? 0.22 : 0.42 }}
            >
              <FigureDuJoueur avatar={f.ligne.avatar} joueur={f.ligne.username} className="inline-block size-[1.2em] align-[-0.25em]" vivante />
            </li>
          );
        })}
      </ul>
    </div>
  );
});
