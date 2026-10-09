"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import { avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { type FigureDeRoyale, type PalierDeRoyale, palierDeRoyale } from "@/lib/multi/royale-ecran";
import { ecartDuSaut, SAUT_DEPART_MS, salut } from "@/lib/multi/royale-scene";

/**
 * L'entre-deux-questions du Battle Royale : un gradin, et les rangs sont les vies.
 *
 * ---------------------------------------------------------------------------
 * LES RANGS SONT LES VIES
 * ---------------------------------------------------------------------------
 * Chaque terrasse porte celles et ceux qui ont ce nombre de vies. Perdre une
 * vie, c'est être un cran plus bas — la hauteur dit ce que trois cœurs de huit
 * pixels ne disaient pas. Le nombre de terrasses vient des données (`rang` le
 * plus haut occupé) et non d'un trois écrit en dur : les vies initiales se
 * règlent de 1 à 9 (`BORNES.vies`), et une terrasse que plus personne
 * n'occupe disparaît d'elle-même — le gradin se resserre avec la partie.
 *
 * ---------------------------------------------------------------------------
 * IL S'OUVRE RÉSOLU (octobre 2026)
 * ---------------------------------------------------------------------------
 * Le gradin balayait les figures une par une sous un projecteur — 420 ms
 * chacune, jusqu'à huit secondes à cinquante —, les faisait descendre d'une
 * terrasse ou tomber au ralenti, et disait « Toi : … » au passage de la
 * lumière. La trappe montre maintenant tout cela, chute par chute, juste
 * avant (lib/multi/trappe.ts) : le gradin s'ouvre donc sur l'état d'après —
 * qui sort du jeu n'y est plus, le cœur qu'on vient de perdre se brise —, et
 * ne fait plus que saluer celles qui restent.
 *
 * ---------------------------------------------------------------------------
 * LE SALUT
 * ---------------------------------------------------------------------------
 * Un saut en cascade, le compte en grand au centre, qui file se ranger dans
 * l'en-tête, puis la promotion — les figures grandissent en prenant la place
 * laissée vide (`salut`).
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Tout ce fichier est un état transitoire d'animation : il choisit des classes
 * à partir de décisions prises ailleurs (`figuresDeRoyale`, `salut`,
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

/**
 * Où cette figure se dessine — et 0 veut dire « pas sur le gradin ». Qui est
 * parti n'y est pas ; qui est hors jeu non plus : la trappe l'a vue tomber.
 */
function rangDe(f: FigureDeRoyale): number {
  if (f.ligne.abandonne || f.vies <= 0) return 0;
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
  balayageElapsedMs,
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
  /** L'horloge de la grille, servie par le serveur : zéro à son ouverture. */
  balayageElapsedMs: number;
}) {
  const chiffre = useRef<HTMLSpanElement>(null);
  const annonce = useRef<HTMLDivElement>(null);
  const annonceVue = useRef<string>("absente");

  const leSalut = salut(balayageElapsedMs, enLiceApres);

  /*
   * LE PALIER DE LA GRILLE N'EST PAS CELUI DE LA QUESTION. Pendant le début du
   * salut, elle garde celui d'AVANT : la promotion se joue au moment que le
   * salut lui donne, et les tailles y glissent au lieu de sauter (voir
   * `.royale-grandit`).
   */
  const palierDuMoment = palierDeRoyale(leSalut.promue ? enLiceApres : enLiceAvant);
  const mesures = MESURES[palierDuMoment];
  const surLeGradin = figures.filter((f) => rangDe(f) > 0);
  const rangMax = Math.max(1, ...surLeGradin.map(rangDe));
  const lignes: number[] = [];
  for (let r = rangMax; r >= 1; r--) lignes.push(r);

  const trouvee = parChoix[solution] ?? 0;
  const sorties = enLiceAvant - enLiceApres;

  // Les survivantes de ce tour, dans l'ordre du gradin : c'est l'ordre du saut.
  const survivantes = surLeGradin.filter((f) => f.revelee && !f.ligne.spectateur);
  const ecart = ecartDuSaut(survivantes.length);

  // L'annonce file se ranger dans l'en-tête, et le compteur l'accueille. Lu
  // dans le DOM après le rendu : la place du compteur vient de la mise en page.
  useLayoutEffect(() => {
    if (leSalut.annonce === annonceVue.current) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (leSalut.annonce === "au-rangement" && annonce.current && chiffre.current && !reduit) {
      const a = annonce.current.getBoundingClientRect();
      const c = chiffre.current.getBoundingClientRect();
      annonce.current.animate(
        [
          { translate: "0 0", scale: 1, opacity: 1 },
          {
            translate: `${c.left + c.width / 2 - (a.left + a.width / 2)}px ${c.top + c.height / 2 - (a.top + a.height / 2)}px`,
            scale: 0.18,
            opacity: 0,
          },
        ],
        { duration: 480, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "forwards" },
      );
      chiffre.current.animate([{ scale: 1.45 }, { scale: 1 }], {
        duration: 420,
        delay: 430,
        easing: "cubic-bezier(0.3, 1.5, 0.5, 1)",
      });
    }
    annonceVue.current = leSalut.annonce;
  });

  return (
    <div data-royale-grille="" className="royale-grille relative flex flex-col gap-4 pt-[max(5vh,4.5rem)]">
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
          <span ref={chiffre} className="royale-chiffre candy-title text-3xl leading-none" style={{ color: "var(--candy-gold)" }}>
            {enLiceApres}
          </span>
          <span className="text-[0.7rem] font-black uppercase tracking-widest text-muted-foreground">en lice</span>
          {sorties > 0 && (
            <span className="text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
              {sorties} {sorties > 1 ? "sorties" : "sortie"}
            </span>
          )}
        </div>
      </div>

      <div className="relative flex flex-col">
        {lignes.map((rang) => {
          const decor = decorDuRang(rang, rangMax);
          const dessus = surLeGradin.filter((f) => rangDe(f) === rang);
          return (
            <div
              key={rang}
              data-rang={rang}
              /* `min-height` ET NON `height` : une terrasse chargée passe à la
                 ligne plutôt que d'écraser ses figures les unes sur les autres.
                 À vingt-deux sur un même rang, une rangée unique donnait des
                 noms qui se chevauchaient. */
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
                  {dessus.map((f) => {
                    const k = survivantes.indexOf(f);
                    return (
                      <Figure
                        key={f.ligne.username}
                        f={f}
                        moi={f.ligne.username === monUsername}
                        mesures={mesures}
                        depuisOuverture={balayageElapsedMs}
                        saut={leSalut.cascade && k >= 0 ? balayageElapsedMs - (SAUT_DEPART_MS + k * ecart) : null}
                      />
                    );
                  })}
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

      {leSalut.annonce !== "absente" && (
        <div aria-hidden="true" className="royale-annonce">
          <span className="royale-annonce__rayons" />
          <div ref={annonce} className="royale-annonce__bloc">
            <span className="royale-annonce__chiffre candy-title">{enLiceApres}</span>
            <span className="royale-annonce__ruban">en lice</span>
          </div>
        </div>
      )}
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
  depuisOuverture,
  saut,
}: {
  f: FigureDeRoyale;
  moi: boolean;
  mesures: { figure: number; nom: number; coeur: number; largeur: number };
  /** Le temps écoulé depuis l'ouverture de la grille : l'anneau d'une réponse juste y éclot. */
  depuisOuverture: number;
  /** Où en est son saut du salut, ou null si elle ne saute pas. */
  saut: number | null;
}) {
  const heurtee = f.revelee && f.ligne.blesse;
  const juste = f.revelee && !f.ligne.blesse;
  const etat = heurtee ? "blesse" : f.revelee ? "en-jeu" : "attend";
  const nom = playerName(f.ligne.username);
  const mot = heurtee ? "perd une vie" : f.vies === 1 ? "dernière vie" : `${f.vies} vies`;
  const tailleBoite = Math.round(mesures.figure * 1.22);
  const corps: CSSProperties = saut !== null ? { animationName: "royale-salut", animationDuration: "620ms" } : {};

  return (
    <li
      data-figure={f.ligne.username}
      data-etat={etat}
      title={`${nom} — ${mot}`}
      aria-label={`${nom} — ${mot}`}
      className="royale-grandit royale-figure relative flex shrink-0 items-end justify-center"
      style={{ width: `${mesures.largeur}px` }}
    >
      <div
        ref={aLHeure(String(corps.animationName ?? ""), retard(saut ?? 0))}
        data-corps=""
        className="relative flex w-full flex-col items-center gap-1"
        style={corps}
      >
        <span
          data-boite=""
          className="royale-grandit relative flex items-center justify-center"
          style={{ width: `${tailleBoite}px`, height: `${tailleBoite}px` }}
        >
          {juste && (
            <span
              ref={aLHeure("anneau", retard(depuisOuverture))}
              className="royale-anneau-lent absolute inset-0 rounded-full border-2"
              style={{
                background: "color-mix(in srgb, var(--candy-win) 24%, transparent)",
                borderColor: "color-mix(in srgb, var(--candy-win) 70%, transparent)",
              }}
            />
          )}
          {moi && <span aria-hidden="true" className="royale-anneau-moi absolute -inset-1 rounded-full" />}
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

        {/* Le cœur qu'on vient de perdre est encore DESSINÉ, et se brise à
            l'ouverture : sans lui, la perte serait un cœur qui manque, ce qui
            ne se remarque pas. */}
        <div className="relative flex gap-0.5" aria-hidden="true" style={{ height: `${mesures.coeur}px` }}>
          {Array.from({ length: heurtee ? f.vies + 1 : f.vies }, (_, i) => (
            <Coeur key={i} taille={mesures.coeur} plein={i < f.vies} brise={i >= f.vies} />
          ))}
        </div>
      </div>
    </li>
  );
}
