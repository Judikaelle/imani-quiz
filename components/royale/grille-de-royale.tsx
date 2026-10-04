"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import { avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { enLiceAuFilDuBalayage, type FigureDeRoyale, type PalierDeRoyale, palierDeRoyale } from "@/lib/multi/royale-ecran";
import {
  CHUTE_LENTE_MS,
  ecartDuSaut,
  gelDeSortie,
  instantDeResolution,
  poursuite,
  SAUT_DEPART_MS,
  salut,
  TON_MOMENT_MS,
} from "@/lib/multi/royale-scene";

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
 * LA POURSUITE
 * ---------------------------------------------------------------------------
 * Le balayage passait à 250 ms par figure : on voyait une vague, pas des gens.
 * Maintenant la salle s'éteint, et un projecteur passe de figure en figure au
 * pas de 420 ms ; chacune se résout quand la lumière la touche. Sur une
 * sortie, l'image gèle, puis la chute part au ralenti, avec une traînée et des
 * éclats de cœur. Quand la lumière arrive sur toi, la grille se rapproche et
 * un bandeau dit ton sort. Les voisines d'une figure qui descend tiennent leur
 * place pendant qu'elle encaisse, puis glissent.
 *
 * Tout se joue sur l'horloge du balayage, servie par le serveur
 * (`poursuite`, `instantDeResolution`) : les animations sont montées avec un
 * retard négatif, le temps déjà écoulé depuis la résolution de leur figure —
 * posé une seule fois (`aLHeure`), sans quoi elles courraient deux fois trop
 * vite.
 *
 * ---------------------------------------------------------------------------
 * LE SALUT
 * ---------------------------------------------------------------------------
 * Le repos qui suit le balayage était un temps mort. Il salue maintenant
 * celles qui restent : un saut en cascade, le compte en grand au centre, qui
 * file se ranger dans l'en-tête, puis la promotion — les figures grandissent
 * en prenant la place laissée vide (`salut`).
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Tout ce fichier est un état transitoire d'animation : il choisit des classes
 * à partir de décisions prises ailleurs (`figuresDeRoyale`, `poursuite`,
 * `salut`, `palierDeRoyale`, tous purs et gardés). Ce qui reste à vérifier ici
 * se regarde, et se dit — pas de couverture en apparence.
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

/** Les sept éclats d'un cœur brisé, en éventail vers le haut. */
const ECLATS = Array.from({ length: 7 }, (_, k) => {
  const angle = -Math.PI / 2 + (k - 3) * 0.5;
  const rayon = 26 + (k % 3) * 10;
  return {
    dx: Math.round(Math.cos(angle) * rayon),
    dy: Math.round(Math.sin(angle) * rayon),
    tour: 120 + k * 40,
  };
});

export function GrilleDeRoyale({
  figures,
  monUsername,
  solution,
  parChoix,
  repondants,
  enLiceAvant,
  enLiceApres,
  ordre,
  balayageElapsedMs,
  cadenceMs,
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
  /** L'ordre du balayage : qui passe sous le projecteur, et quand. */
  ordre: string[];
  /** L'horloge du balayage, servie par le serveur. */
  balayageElapsedMs: number;
  cadenceMs: number;
}) {
  const racine = useRef<HTMLDivElement>(null);
  const terrasses = useRef<HTMLDivElement>(null);
  const projecteur = useRef<HTMLDivElement>(null);
  const chiffre = useRef<HTMLSpanElement>(null);
  const annonce = useRef<HTMLDivElement>(null);

  const n = ordre.length;
  const rangs = new Map(ordre.map((u, i) => [u, i]));
  const scene = poursuite(balayageElapsedMs, n, cadenceMs);
  const depuisFin = balayageElapsedMs - n * cadenceMs;
  const leSalut = salut(depuisFin, enLiceApres);

  /*
   * LE PALIER DE LA GRILLE N'EST PAS CELUI DE LA QUESTION. Tant qu'elle balaie
   * — et pendant le début du salut —, elle garde celui d'AVANT : sinon les
   * figures auraient déjà grandi avant que qui que ce soit ne tombe. La
   * promotion se joue au moment que le salut lui donne, et les tailles y
   * glissent au lieu de sauter (voir `.royale-grandit`).
   */
  const palierDuMoment = palierDeRoyale(leSalut.promue ? enLiceApres : enLiceAvant);
  const mesures = MESURES[palierDuMoment];
  const surLeGradin = figures.filter((f) => rangDe(f) > 0);
  const rangMax = Math.max(1, ...surLeGradin.map(rangDe));
  const lignes: number[] = [];
  for (let r = rangMax; r >= 1; r--) lignes.push(r);

  const trouvee = parChoix[solution] ?? 0;
  const sorties = enLiceAvant - enLiceApres;
  // Le compte suit le balayage plutôt que de sauter à l'arrivée : chaque figure
  // qui tombe en retire une, au moment où elle tombe.
  const enLiceMaintenant = enLiceAuFilDuBalayage(figures, enLiceAvant);

  // Mon moment : la lumière est arrivée sur moi.
  const monRang = rangs.get(monUsername);
  const depuisMoi = monRang === undefined ? null : balayageElapsedMs - instantDeResolution(monRang, cadenceMs);
  const monMoment = depuisMoi !== null && depuisMoi >= 0 && depuisMoi < TON_MOMENT_MS;
  // Le bandeau reste le temps de repartir : 320 ms après son moment.
  const bandeauVisible = depuisMoi !== null && depuisMoi >= 0 && depuisMoi < TON_MOMENT_MS + 320;

  // Les survivantes de ce tour, dans l'ordre du gradin : c'est l'ordre du saut.
  const survivantes = surLeGradin.filter((f) => f.revelee && !f.ligne.elimineIci && !f.ligne.spectateur);
  const ecart = ecartDuSaut(survivantes.length);

  /*
   * CE QUI SE MESURE : le projecteur suit une figure dont la place vient de la
   * mise en page, les voisines d'une figure qui descend glissent de leur
   * ancienne place à la nouvelle (FLIP), la grille se rapproche de ma figure,
   * l'annonce file vers le compteur. Rien de tout ça ne tient dans un état
   * React : c'est lu dans le DOM après chaque rendu, et animé directement.
   */
  const places = useRef(new Map<string, DOMRect>());
  const signature = useRef("");
  const dejaVus = useRef({ eclairee: -1, moi: false, annonce: "absente" as string, tombees: new Set<string>() });
  const signatureCourante = surLeGradin.map((f) => `${f.ligne.username}:${rangDe(f)}`).join("|");

  useLayoutEffect(() => {
    const el = racine.current;
    if (!el) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vus = dejaVus.current;
    const posDe = (username: string) =>
      el.querySelector<HTMLElement>(`[data-figure="${CSS.escape(username)}"] [data-boite]`)?.getBoundingClientRect();

    // Les voisines glissent quand une figure change de terrasse.
    const lis = [...el.querySelectorAll<HTMLElement>("li[data-figure]")];
    const nouvelles = new Map(lis.map((li) => [li.dataset.figure!, li.getBoundingClientRect()]));
    // Celles qui viennent d'être touchées : elles encaissent et descendent
    // elles-mêmes. Une figure blessée plus tôt, elle, est une voisine comme
    // les autres — sans quoi elle sautait de place quand une autre la
    // rejoignait sur sa terrasse.
    const touchees = new Set(
      lis.filter((l) => l.dataset.etat === "blesse" && !vus.tombees.has(l.dataset.figure!)).map((l) => l.dataset.figure!),
    );
    if (!reduit && signature.current && signature.current !== signatureCourante) {
      for (const li of lis) {
        const avant = places.current.get(li.dataset.figure!);
        const apres = nouvelles.get(li.dataset.figure!);
        if (!avant || !apres || touchees.has(li.dataset.figure!) || li.dataset.etat === "tombe") continue;
        const dx = avant.left - apres.left;
        const dy = avant.top - apres.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
        li.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }], {
          duration: 420,
          delay: 470,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "backwards",
        });
      }
      // La figure qui descend : elle encaisse à sa place d'avant, puis glisse
      // jusqu'à la nouvelle et s'écrase à l'atterrissage.
      for (const li of lis.filter((l) => touchees.has(l.dataset.figure!))) {
        const avant = places.current.get(li.dataset.figure!);
        const apres = nouvelles.get(li.dataset.figure!);
        vus.tombees.add(li.dataset.figure!);
        if (!avant || !apres) continue;
        const dx = avant.left - apres.left;
        const dy = avant.top - apres.top;
        li.querySelector<HTMLElement>("[data-corps]")?.animate(
          [
            { translate: `${dx}px ${dy}px`, scale: 1, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { offset: 0.08, translate: `${dx - 10}px ${dy}px`, scale: 1.18, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { offset: 0.17, translate: `${dx + 8}px ${dy}px`, scale: 1.08, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { offset: 0.26, translate: `${dx - 4}px ${dy}px`, scale: 1.03, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { offset: 0.36, translate: `${dx}px ${dy}px`, scale: 1, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
            { offset: 0.48, translate: `${dx}px ${dy - 14}px`, scale: 1.04, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)" },
            { offset: 0.74, translate: "0px 0px", scale: 1, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { offset: 0.84, translate: "0px 0px", scale: "1.08 0.88" },
            { translate: "0px 0px", scale: 1 },
          ],
          { duration: 1_300 },
        );
      }
    }
    signature.current = signatureCourante;
    places.current = nouvelles;

    // Les terrasses tremblent sous l'impact d'une sortie.
    for (const li of lis.filter((l) => l.dataset.etat === "tombe" && !vus.tombees.has(l.dataset.figure!))) {
      vus.tombees.add(li.dataset.figure!);
      if (!reduit) {
        terrasses.current?.animate(
          [{ translate: "0 0" }, { translate: "0 3px", offset: 0.3 }, { translate: "0 -2px", offset: 0.6 }, { translate: "0 0" }],
          { duration: 200 },
        );
      }
    }

    // Le projecteur passe à la figure éclairée.
    const p = projecteur.current;
    const t = terrasses.current;
    if (p && t && scene.eclairee !== null && scene.eclairee !== vus.eclairee) {
      const cible = posDe(ordre[scene.eclairee]);
      const tr = t.getBoundingClientRect();
      if (cible) {
        const vers = `${cible.left - tr.left + cible.width / 2 - p.offsetWidth / 2}px ${cible.top - tr.top + cible.height / 2 - p.offsetHeight / 2}px`;
        const depuis = p.style.translate;
        p.style.translate = vers;
        if (depuis && vus.eclairee >= 0 && !reduit) {
          p.animate([{ translate: depuis }, { translate: vers }], {
            duration: Math.max(60, Math.round((cadenceMs * 170) / 420)),
            easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          });
        }
      }
      vus.eclairee = scene.eclairee;
    }

    // Mon moment : la grille se rapproche de ma figure, puis revient.
    if (monMoment && !vus.moi) {
      vus.moi = true;
      const moi = posDe(monUsername);
      if (t && moi && !reduit) {
        const tr = t.getBoundingClientRect();
        t.style.transformOrigin = `${moi.left + moi.width / 2 - tr.left}px ${moi.top + moi.height / 2 - tr.top}px`;
        t.animate(
          [
            { scale: 1, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            { scale: 1.04, offset: 450 / (TON_MOMENT_MS + 520) },
            { scale: 1.04, offset: TON_MOMENT_MS / (TON_MOMENT_MS + 520), easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
            { scale: 1 },
          ],
          { duration: TON_MOMENT_MS + 520 },
        );
      }
    }

    // L'annonce file se ranger dans l'en-tête, et le compteur l'accueille.
    if (leSalut.annonce !== vus.annonce) {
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
      vus.annonce = leSalut.annonce;
    }
  });

  return (
    <div
      ref={racine}
      data-royale-grille=""
      data-nuit={scene.nuit ? "" : undefined}
      className="royale-grille relative flex flex-col gap-4 pt-[max(5vh,4.5rem)]"
    >
      {/* La salle qui s'éteint : un voile sombre derrière la grille, devant le décor. */}
      <div aria-hidden="true" className="royale-salle" style={{ opacity: scene.nuit ? 1 : 0 }} />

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
            ref={chiffre}
            key={enLiceMaintenant}
            className="royale-chiffre candy-title text-3xl leading-none"
            style={{ color: "var(--candy-gold)" }}
          >
            {enLiceMaintenant}
          </span>
          <span className="text-[0.7rem] font-black uppercase tracking-widest text-muted-foreground">en lice</span>
          {sorties > 0 && (
            <span className="text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
              {sorties} {sorties > 1 ? "sorties" : "sortie"}
            </span>
          )}
        </div>
      </div>

      <div ref={terrasses} className="relative flex flex-col">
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
              <div className="royale-decor flex w-14 shrink-0 flex-col items-center gap-1.5 pb-7 sm:w-20">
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
                    const rangBalaye = rangs.get(f.ligne.username);
                    const k = survivantes.indexOf(f);
                    return (
                      <Figure
                        key={f.ligne.username}
                        f={f}
                        moi={f.ligne.username === monUsername}
                        mesures={mesures}
                        nuit={scene.nuit}
                        depuisResolution={
                          rangBalaye === undefined ? null : balayageElapsedMs - instantDeResolution(rangBalaye, cadenceMs)
                        }
                        gelMs={gelDeSortie(cadenceMs)}
                        saut={leSalut.cascade && k >= 0 ? depuisFin - (SAUT_DEPART_MS + k * ecart) : null}
                        replie={leSalut.promue}
                        bandeau={f.ligne.username === monUsername && bandeauVisible ? (depuisMoi ?? 0) : null}
                      />
                    );
                  })}
                </ul>
                <div
                  className="royale-decor h-5 shrink-0 rounded-full border-t-4 box-border"
                  style={{ background: decor.sol, borderTopColor: decor.lisiere }}
                />
              </div>
            </div>
          );
        })}
        {/* Le projecteur : une tache de lumière chaude qui passe de figure en figure. */}
        <div
          ref={projecteur}
          aria-hidden="true"
          className="royale-projecteur"
          style={{ width: `${Math.round(mesures.largeur * 2.3)}px`, opacity: scene.nuit ? 1 : 0 }}
        />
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
  nuit,
  depuisResolution,
  gelMs,
  saut,
  replie,
  bandeau,
}: {
  f: FigureDeRoyale;
  moi: boolean;
  mesures: { figure: number; nom: number; coeur: number; largeur: number };
  /** La salle est éteinte : ce que le projecteur n'a pas encore touché reste dans l'ombre. */
  nuit: boolean;
  /** Le temps écoulé depuis que la lumière l'a atteinte ; null si elle n'est pas balayée. */
  depuisResolution: number | null;
  /** Le gel sur une sortie, au pas de ce balayage. */
  gelMs: number;
  /** Où en est son saut du salut, ou null si elle ne saute pas. */
  saut: number | null;
  /** La promotion est passée : une place laissée vide se replie. */
  replie: boolean;
  /** Le temps écoulé dans « mon moment », ou null hors de lui. */
  bandeau: number | null;
}) {
  const sort = f.revelee && f.ligne.elimineIci;
  const heurtee = f.revelee && f.ligne.blesse && !f.ligne.elimineIci;
  const juste = f.revelee && !f.ligne.blesse && !f.ligne.elimineIci;
  const etat = sort ? "tombe" : heurtee ? "blesse" : f.revelee ? "en-jeu" : "attend";
  /** Balayée CE tour-ci, et pas seulement posée là : c'est elle qu'on met en scène. */
  const enScene = depuisResolution !== null && depuisResolution >= 0;
  const d = depuisResolution ?? 0;

  /** Le balayage est passé ET cette figure a payé : c'est là qu'un cœur se brise. */
  const perdIci = f.revelee && (f.ligne.blesse || f.ligne.elimineIci);
  const nom = playerName(f.ligne.username);
  const mot = sort ? "sort du jeu" : heurtee ? "perd une vie" : f.vies === 1 ? "dernière vie" : `${f.vies} vies`;
  const emoji = avatarEmoji(f.ligne.avatar);
  const tailleBoite = Math.round(mesures.figure * 1.22);

  // Le corps : un bond si elle a juste, une chute au ralenti si elle sort.
  // La blessure, elle, se joue en FLIP depuis la grille — elle change de
  // terrasse, donc de place.
  const corps: CSSProperties = sort
    ? { animationName: "royale-sortie-lente", animationDuration: `${gelMs + CHUTE_LENTE_MS}ms` }
    : juste && enScene && d < 700
      ? { animationName: "royale-bond-lent", animationDuration: "620ms" }
      : saut !== null
        ? { animationName: "royale-salut", animationDuration: "620ms" }
        : {};
  const retardDuCorps = saut !== null && !sort && !(juste && enScene && d < 700) ? retard(saut) : retard(d);

  // Ton sort, dit en toutes lettres au-dessus de ta figure. Sur une blessure,
  // il voyage DANS le corps, qui descend d'une terrasse : posé sur la place
  // d'arrivée, il flottait là où la figure n'était pas encore.
  const leBandeau = bandeau !== null && (
    <span
      ref={aLHeure("bandeau", `${-Math.round(bandeau)}ms, ${TON_MOMENT_MS - Math.round(bandeau)}ms`)}
      aria-hidden="true"
      className={`royale-bandeau ${juste ? "" : "royale-bandeau--perd"}`}
    >
      {sort ? "Toi : hors jeu" : heurtee ? "Toi : −1 ♥" : "Toi : sauve ✓"}
    </span>
  );

  return (
    <li
      data-figure={f.ligne.username}
      data-etat={etat}
      title={`${nom} — ${mot}`}
      aria-label={`${nom} — ${mot}`}
      className={`royale-grandit royale-figure relative flex shrink-0 items-end justify-center ${
        sort && replie ? "royale-figure--repliee" : ""
      }`}
      style={{ width: `${mesures.largeur}px`, zIndex: sort ? 7 : undefined }}
    >
      {/* LA PLACE LAISSÉE VIDE. Elle paraît sous la figure qui vient de tomber,
          et c'est elle qui dit qu'il y avait quelqu'un là. */}
      {sort && (
        <span
          ref={aLHeure("trou", retard(d, 1_100))}
          aria-hidden="true"
          className="royale-trou absolute bottom-1 rounded-full border-2 border-dashed"
          style={{
            width: `${Math.round(mesures.figure * 0.9)}px`,
            height: `${Math.round(mesures.figure * 0.9)}px`,
            borderColor: "color-mix(in srgb, var(--foreground) 16%, transparent)",
            /* Après la chute, pas pendant : le trou dit ce qui vient de partir
               — son retard est posé par `aLHeure`, 1,1 s après l'impact. */
          }}
        />
      )}

      {/* La traînée d'une sortie : trois fantômes qui suivent la chute, un peu en retard. */}
      {sort &&
        [0.42, 0.26, 0.13].map((opacite, i) => (
          <span
            key={opacite}
            ref={aLHeure("fantome", retard(d, 70 * (i + 1)))}
            aria-hidden="true"
            className="royale-fantome absolute"
            style={{
              ["--fantome" as string]: String(opacite),
              width: `${tailleBoite}px`,
              height: `${tailleBoite}px`,
              bottom: `${mesures.coeur + mesures.nom + 10}px`,
              fontSize: `${mesures.figure}px`,
              animationDuration: `${gelMs + CHUTE_LENTE_MS}ms`,
            }}
          >
            {emoji}
          </span>
        ))}

      <div
        ref={aLHeure(String(corps.animationName ?? ""), retardDuCorps)}
        data-corps=""
        className={`royale-corps relative flex w-full flex-col items-center gap-1 ${nuit && !f.revelee ? "royale-corps--ombre" : ""}`}
        /* L'arrivée d'une sortie est l'ABSENCE, écrite en clair : sans
           mouvement, la grille montre exactement les survivantes. */
        style={{ opacity: sort ? 0 : 1, ...corps }}
      >
        <span
          ref={aLHeure(sort ? "secousse" : "", retard(d))}
          data-boite=""
          className={`royale-grandit relative flex items-center justify-center ${sort ? "royale-secousse" : ""}`}
          style={{ width: `${tailleBoite}px`, height: `${tailleBoite}px` }}
        >
          {juste && (
            <span
              ref={aLHeure("anneau", enScene ? retard(d) : "-10s")}
              className="royale-anneau-lent absolute inset-0 rounded-full border-2"
              style={{
                background: "color-mix(in srgb, var(--candy-win) 24%, transparent)",
                borderColor: "color-mix(in srgb, var(--candy-win) 70%, transparent)",
              }}
            />
          )}
          {/* L'éclair de l'encaissement passe DERRIÈRE la figure, et tient dans
              sa boîte. Sur une sortie, il tient pendant le gel. */}
          {(sort || heurtee) && (
            <span
              ref={aLHeure("eclair", retard(d))}
              className={`${sort ? "royale-eclair-gel" : "royale-eclair"} absolute inset-0 rounded-full bg-white opacity-0`}
            />
          )}
          {moi && <span aria-hidden="true" className="royale-anneau-moi absolute -inset-1 rounded-full" />}
          <span className="royale-grandit relative" style={{ fontSize: `${mesures.figure}px`, lineHeight: 1 }}>
            {emoji}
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
            lui, la perte serait un cœur qui manque, ce qui ne se remarque pas. */}
        <div className="relative flex gap-0.5" aria-hidden="true" style={{ height: `${mesures.coeur}px` }}>
          {Array.from({ length: perdIci ? f.vies + 1 : f.vies }, (_, i) => (
            <Coeur key={i} taille={mesures.coeur} plein={i < f.vies} brise={i >= f.vies} />
          ))}
        </div>
        {heurtee && leBandeau}
      </div>

      {/* Les éclats du dernier cœur, qui partent en éventail au bout du gel. */}
      {sort &&
        ECLATS.map((e, i) => (
          <span
            key={i}
            ref={aLHeure("eclat", retard(d, gelMs))}
            aria-hidden="true"
            className="royale-eclat absolute"
            style={{
              bottom: `${Math.round(mesures.coeur / 2)}px`,
              ["--eclat-dx" as string]: `${e.dx}px`,
              ["--eclat-dy" as string]: `${e.dy}px`,
              ["--eclat-tour" as string]: `${e.tour}deg`,
            }}
          />
        ))}

      {!heurtee && leBandeau}
    </li>
  );
}
