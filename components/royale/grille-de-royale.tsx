"use client";

import type { CSSProperties } from "react";
import { avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import {
  enLiceAuFilDuBalayage,
  type FigureDeRoyale,
  type PalierDeRoyale,
  palierDuBalayage,
} from "@/lib/multi/royale-ecran";

/**
 * L'entre-deux-questions du Battle Royale : un gradin, et les rangs sont les vies.
 *
 * ---------------------------------------------------------------------------
 * POURQUOI UN ÉCRAN, ET PLUS UNE COUCHE SOUS LA QUESTION SUIVANTE
 * ---------------------------------------------------------------------------
 * Le balayage se jouait sous `TourDeQuestion` pendant sa phase de lecture :
 * carte vide, barre de chrono pleine, compteur déjà incrémenté. Le moment le
 * plus fort du mode se déroulait par-dessus autre chose. Il a maintenant sa
 * place, choisie par `tempsDeRoyale`.
 *
 * ---------------------------------------------------------------------------
 * LES RANGS SONT LES VIES
 * ---------------------------------------------------------------------------
 * Chaque terrasse porte celles et ceux qui ont ce nombre de vies. Perdre une
 * vie, c'est DESCENDRE d'un cran — la hauteur dit ce que trois cœurs de huit
 * pixels ne disaient pas. Perdre la dernière, c'est quitter l'écran par le bas
 * et laisser sa place vide.
 *
 * Le nombre de terrasses vient des données (`rang` le plus haut occupé) et non
 * d'un trois écrit en dur : les vies initiales se règlent de 1 à 9
 * (`BORNES.vies`), et une terrasse que plus personne n'occupe disparaît d'elle
 * même — le gradin se resserre avec la partie.
 *
 * ---------------------------------------------------------------------------
 * OÙ CHAQUE FIGURE EST DESSINÉE, ET POURQUOI C'EST DÉJÀ CALCULÉ
 * ---------------------------------------------------------------------------
 * `FigureDeRoyale.vies` vaut les vies À AFFICHER selon que le balayage est
 * passé sur cette figure ou pas (voir `figuresDeRoyale`) : avant, ses vies
 * d'avant ; après, ses vies d'après. C'est donc exactement la terrasse où la
 * dessiner, sans un calcul de plus ici.
 *
 * Et comme une figure heurtée CHANGE de terrasse au moment où le balayage
 * l'atteint, elle change de conteneur : React la remonte, et son animation part
 * de son premier temps — c'est-à-dire de sa terrasse d'avant, que
 * `--royale-saut` porte. Rien à synchroniser à la main.
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Tout ce fichier est un état transitoire d'animation : il choisit des classes
 * à partir de booléens décidés ailleurs (`figuresDeRoyale`, `tempsDeRoyale`,
 * `palierDeRoyale`, tous purs et gardés). Ce qui reste à vérifier ici se
 * regarde, et se dit — pas de couverture en apparence.
 */

/** Ce qu'une terrasse mesure, et à quelle taille on y dessine, selon le palier. */
const MESURES: Record<
  PalierDeRoyale,
  { terrasse: number; figure: number; nom: number; coeur: number; largeur: number }
> = {
  portrait: { terrasse: 206, figure: 50, nom: 12, coeur: 14, largeur: 96 },
  carte: { terrasse: 164, figure: 38, nom: 10, coeur: 12, largeur: 82 },
  pastille: { terrasse: 132, figure: 30, nom: 0, coeur: 9, largeur: 60 },
};

/** Le décor d'une terrasse : la plus basse est au bord, et ça se voit. */
function decorDuRang(rang: number, rangMax: number): { sol: string; lisiere: string; teinte: string; mot: string } {
  if (rang === 1) {
    return { sol: "#241540", lisiere: "rgba(255,90,99,.85)", teinte: "#ff8a90", mot: "Au bord" };
  }
  if (rang === rangMax) {
    return { sol: "#33215d", lisiere: "rgba(255,198,61,.8)", teinte: "var(--candy-gold)", mot: "Au large" };
  }
  return { sol: "#2b1b4e", lisiere: "rgba(255,234,246,.32)", teinte: "var(--muted-foreground)", mot: "Entamée" };
}

/** Où cette figure se dessine — et 0 veut dire « pas sur le gradin ». */
function rangDe(f: FigureDeRoyale): number {
  if (f.ligne.abandonne) return 0;
  // Sortie À L'INSTANT : elle reste dessinée sur la terrasse qu'elle occupait,
  // d'où elle tombe. Une vie perdue par question, donc cette terrasse est la 1.
  if (f.vies <= 0) return f.ligne.elimineIci ? 1 : 0;
  return f.vies;
}

export function GrilleDeRoyale({
  figures,
  monUsername,
  solution,
  parChoix,
  repondants,
  enLiceAvant,
  enLiceApres,
}: {
  figures: FigureDeRoyale[];
  monUsername: string;
  /** La bonne réponse du tour qui vient de fermer, rappelée au-dessus du gradin. */
  solution: string;
  parChoix: Record<string, number>;
  /** Combien ont répondu — le dénominateur de « 23 sur 41 ». */
  repondants: number;
  enLiceAvant: number;
  enLiceApres: number;
}) {
  /*
   * LE PALIER DE LA GRILLE N'EST PAS CELUI DE LA QUESTION. Tant qu'elle balaie,
   * elle garde celui d'AVANT — sinon les figures auraient déjà grandi avant que
   * qui que ce soit ne tombe. La promotion se joue une fois le dernier pas
   * passé, dans le repos qui le suit, et les tailles y glissent au lieu de
   * sauter (voir `.royale-grandit`).
   */
  const palierDuMoment = palierDuBalayage(figures, enLiceAvant, enLiceApres);
  const mesures = MESURES[palierDuMoment];
  const surLeGradin = figures.filter((f) => rangDe(f) > 0);
  const rangMax = Math.max(1, ...surLeGradin.map(rangDe));
  const rangs: number[] = [];
  for (let r = rangMax; r >= 1; r--) rangs.push(r);

  const trouvee = parChoix[solution] ?? 0;
  const sorties = enLiceAvant - enLiceApres;
  // Le compte suit le balayage plutôt que de sauter à l'arrivée : chaque figure
  // qui tombe en retire une, au moment où elle tombe.
  const enLiceMaintenant = enLiceAuFilDuBalayage(figures, enLiceAvant);

  return (
    <div data-royale-grille="" className="flex flex-col gap-4 pt-[max(5vh,4.5rem)]">
      <div className="flex flex-wrap items-center justify-center gap-3 px-4">
        <div
          className="candy-panel flex items-center gap-3 px-4 py-2"
          style={{ borderColor: "color-mix(in srgb, var(--candy-win) 40%, transparent)" }}
        >
          <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true">
            <path
              d="M7 17.5 13 23.5 25.5 9.5"
              fill="none"
              stroke="var(--candy-win)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-base font-black" style={{ color: "var(--candy-win)" }}>
            {solution}
          </span>
          {repondants > 0 && (
            <span className="text-xs font-bold text-muted-foreground">
              {trouvee} sur {repondants}
            </span>
          )}
        </div>

        <div className="candy-panel flex items-center gap-3 px-4 py-2">
          {/* La `key` est le nombre lui-même : React remonte le chiffre à chaque
              changement, et son animation repart de son premier temps. C'est ce
              qui fait qu'un décompte se VOIT au lieu de se lire. */}
          <span
            key={enLiceMaintenant}
            className="royale-chiffre candy-title text-3xl leading-none"
            style={{ color: "var(--candy-gold)" }}
          >
            {enLiceMaintenant}
          </span>
          <span className="text-[0.7rem] font-black uppercase tracking-widest text-muted-foreground">en lice</span>
          {sorties > 0 && (
            <span className="text-xs font-black" style={{ color: "var(--candy-lose)" }}>
              {sorties} {sorties > 1 ? "sorties" : "sortie"}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        {rangs.map((rang) => {
          const decor = decorDuRang(rang, rangMax);
          const dessus = surLeGradin.filter((f) => rangDe(f) === rang);
          return (
            <div
              key={rang}
              data-rang={rang}
              /* `min-height` ET NON `height` : une terrasse chargée passe à la
                 ligne plutôt que d'écraser ses figures les unes sur les autres.
                 À vingt-deux sur un même rang, une rangée unique donnait des
                 noms qui se chevauchaient. La terrasse grandit alors, et
                 `--royale-saut` garde sa valeur nominale — l'écart de quelques
                 dizaines de pixels sur la descente ne se voit pas. */
              className="royale-grandit flex items-end gap-3 px-3"
              style={{ minHeight: `${mesures.terrasse}px` }}
            >
              <div className="flex w-14 shrink-0 flex-col items-center gap-1.5 pb-7 sm:w-20">
                <div className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: rang }, (_, i) => (
                    <Coeur key={i} taille={mesures.coeur} plein />
                  ))}
                </div>
                <span
                  className="text-center text-[0.55rem] font-black uppercase leading-tight tracking-wider"
                  style={{ color: decor.teinte }}
                >
                  {decor.mot}
                </span>
              </div>

              <div className="flex min-w-0 flex-grow flex-col">
                <ul
                  aria-label={rang === 1 ? "Une vie restante" : `${rang} vies restantes`}
                  className="flex min-h-0 flex-grow flex-wrap items-end justify-center gap-x-1 gap-y-2 pb-2"
                >
                  {dessus.map((f) => (
                    <Figure
                      key={f.ligne.username}
                      f={f}
                      moi={f.ligne.username === monUsername}
                      mesures={mesures}
                      sautPx={mesures.terrasse}
                    />
                  ))}
                </ul>
                <div
                  className="h-5 shrink-0 rounded-full border-t-4 box-border"
                  style={{ background: decor.sol, borderTopColor: decor.lisiere }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Coeur({ taille, plein, brise }: { taille: number; plein: boolean; brise?: boolean }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={brise ? "royale-brise" : undefined}
    >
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
 * Une figure sur le gradin.
 *
 * `data-etat` est le même vocabulaire que les colonnes, et c'est ce que les
 * parcours lisent : ils n'ont jamais à regarder une animation.
 */
function Figure({
  f,
  moi,
  mesures,
  sautPx,
}: {
  f: FigureDeRoyale;
  moi: boolean;
  mesures: { figure: number; nom: number; coeur: number; largeur: number };
  sautPx: number;
}) {
  const sort = f.revelee && f.ligne.elimineIci;
  const heurtee = f.revelee && f.ligne.blesse && !f.ligne.elimineIci;
  const juste = f.revelee && !f.ligne.blesse && !f.ligne.elimineIci;
  const etat = sort ? "tombe" : heurtee ? "blesse" : f.revelee ? "en-jeu" : "attend";

  const mouvement = sort ? "royale-sortie" : heurtee ? "royale-heurt" : juste ? "royale-bond" : "";
  /** Le balayage est passé ET cette figure a payé : c'est là qu'un cœur se brise. */
  const perdIci = f.revelee && (f.ligne.blesse || f.ligne.elimineIci);
  const nom = playerName(f.ligne.username);
  const mot = sort ? "sort du jeu" : heurtee ? "perd une vie" : f.vies === 1 ? "dernière vie" : `${f.vies} vies`;

  return (
    <li
      data-figure={f.ligne.username}
      data-etat={etat}
      title={`${nom} — ${mot}`}
      aria-label={`${nom} — ${mot}`}
      className="royale-grandit relative flex shrink-0 items-end justify-center"
      style={{ width: `${mesures.largeur}px` }}
    >
      {/* LA PLACE LAISSÉE VIDE. Elle paraît sous la figure qui vient de tomber,
          et c'est elle qui dit qu'il y avait quelqu'un là — sans elle, une
          sortie est un trou qu'on ne remarque pas. `royale-trou` était écrite
          et commentée dans la feuille de style, et référencée nulle part : son
          intention était morte dans le CSS. */}
      {sort && (
        <span
          aria-hidden="true"
          className="royale-trou absolute bottom-1 rounded-full border-2 border-dashed"
          style={{
            width: `${Math.round(mesures.figure * 0.9)}px`,
            height: `${Math.round(mesures.figure * 0.9)}px`,
            borderColor: "color-mix(in srgb, var(--foreground) 16%, transparent)",
            /* Après la chute, pas pendant : le trou dit ce qui vient de partir. */
            animationDelay: "900ms",
          }}
        />
      )}
      <div
        className={`flex w-full flex-col items-center gap-1 ${mouvement}`}
        /* L'arrivée d'une sortie est l'ABSENCE, écrite en clair : sans
           mouvement, la grille montre exactement les survivantes. */
        style={{ opacity: sort ? 0 : 1, ["--royale-saut" as string]: `-${sautPx}px` } as CSSProperties}
      >
        {/*
          UNE BOÎTE DE TAILLE FIXE, ET C'EST LA MOITIÉ DU CORRECTIF. L'anneau
          vert était posé en `-inset-2` sur une boîte qui épousait l'emoji : il
          débordait donc de huit pixels dans toutes les directions, par-dessus
          le nom et les cœurs juste en dessous. Ici il ne peut plus sortir de
          son cadre, par construction.

          Et ce n'est plus un cerceau : un disque plein et tendre DERRIÈRE la
          figure, qui la pose sur un fond vert au lieu de l'encercler. La figure
          passe devant — c'est elle qu'on regarde, pas la décoration.
        */}
        <span
          className="royale-grandit relative flex items-center justify-center"
          style={{ width: `${Math.round(mesures.figure * 1.22)}px`, height: `${Math.round(mesures.figure * 1.22)}px` }}
        >
          {juste && (
            <span
              className="royale-anneau absolute inset-0 rounded-full border-2"
              style={{
                background: "color-mix(in srgb, var(--candy-win) 24%, transparent)",
                borderColor: "color-mix(in srgb, var(--candy-win) 70%, transparent)",
              }}
            />
          )}
          {/* L'éclair de l'encaissement passe DERRIÈRE la figure, et tient dans
              sa boîte. Devant et débordant, il blanchissait la figure, son nom
              et ses cœurs au moment précis où l'on veut voir qui prend le
              coup. */}
          {(sort || heurtee) && <span className="royale-eclair absolute inset-0 rounded-full bg-white opacity-0" />}
          <span className="royale-grandit relative" style={{ fontSize: `${mesures.figure}px`, lineHeight: 1 }}>
            {avatarEmoji(f.ligne.avatar)}
          </span>
        </span>

        {mesures.nom > 0 && (
          <span
            /* `w-full` ET `truncate` : sans la largeur, le nom élargissait la
               colonne qui le contient, et « Circuit 3 » passait par-dessus son
               voisin au lieu d'être coupé. */
            className="w-full truncate px-0.5 text-center font-black leading-tight"
            style={{ fontSize: `${mesures.nom}px`, color: moi ? "var(--candy-gold)" : "var(--foreground)" }}
          >
            {nom}
          </span>
        )}

        {/* Le cœur qu'on vient de perdre est encore DESSINÉ, et se brise : sans
            lui, la perte serait un cœur qui manque, ce qui ne se remarque pas.
            Tant que le balayage n'est pas passé, `f.vies` porte déjà les vies
            d'avant — il n'y a donc rien de plus à montrer. */}
        <div className="flex gap-0.5" aria-hidden="true" style={{ height: `${mesures.coeur}px` }}>
          {Array.from({ length: perdIci ? f.vies + 1 : f.vies }, (_, i) => (
            <Coeur key={i} taille={mesures.coeur} plein={i < f.vies} brise={i >= f.vies} />
          ))}
        </div>
      </div>
    </li>
  );
}
