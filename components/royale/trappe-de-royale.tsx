"use client";

import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { ColonnesDeRoyale } from "@/components/royale/colonnes-de-royale";
import { JaugeDeRoyale } from "@/components/royale/jauge-de-royale";
import { avatarEmoji } from "@/lib/duel/avatars";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import type { ResolutionDeTour } from "@/lib/multi/resolution";
import type { FigureDeRoyale, PalierDeRoyale } from "@/lib/multi/royale-ecran";
import {
  ANNONCE_MS,
  capaciteDeTrappe,
  comptesA,
  type EntreeDeTrappe,
  FIN_DU_REJEU_MS,
  type GeometrieDeTrappe,
  maSelectionA,
  type PlanDeTrappe,
  planDeTrappe,
  poseA,
  SORTIE_MS,
  tuileA,
  viesA,
} from "@/lib/multi/trappe";

/**
 * La bonne réponse d'une question de royale, dite par la trappe.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ON VOIT
 * ---------------------------------------------------------------------------
 * D'après la maquette « Le Fantôme à la trappe ». L'écran est celui de la
 * question — ses colonnes, sa carte, ses propositions, à leur taille —, et la
 * scène se joue dessus. Une figure sort de chaque colonne et rejoue sa
 * sélection comme elle s'est faite : en courbe et en clics à la souris, en
 * sauts de case en case à la manette — les boules à anneau doré sont des
 * manettes, la mienne est bordée de blanc, et mon écran montre ma sélection
 * comme je l'ai vue, survol ou focus puis case choisie. Puis l'annonce, et le
 * plancher des mauvaises réponses s'ouvre l'une après l'autre, deux vantaux
 * depuis le milieu : « Clac ! ». Qui s'y tenait tombe, et son cœur se vide
 * dans sa colonne. Au vert, la bonne case s'allume, les figures sur leur
 * dernière vie soufflent. Une personne qui a eu juste vient dire le mot de la
 * fin — l'astuce, ou l'information complémentaire —, puis chacune rentre dans
 * sa colonne.
 *
 * ELLE AVAIT SA SCÈNE À ELLE, de 16 sur 11, plus petite que la question et
 * dessinée autrement ; Pierre a demandé le 10 octobre 2026 que la réponse ait
 * le même dessin et la même taille que la question. Les classes de la carte,
 * de la grille et des propositions sont donc celles de `TourDeQuestion`, et
 * chaque proposition gagne seulement, sous son texte, le plancher où la foule
 * se tient — c'est lui qui s'ouvre.
 *
 * ---------------------------------------------------------------------------
 * COMMENT C'EST PEINT
 * ---------------------------------------------------------------------------
 * Tout se décide dans lib/multi/trappe.ts, pur et testé : `planDeTrappe` une
 * fois, puis `poseA` à chaque image. React pose l'écran ; on MESURE ensuite où
 * la mise en page a mis les planchers, leurs places, les figures des colonnes
 * et la place de l'orateur (`mesurer`), et une boucle d'animation écrit les
 * positions directement dans le DOM. Cinquante figures redessinées par React
 * soixante fois par seconde, c'est cinquante réconciliations par image pour
 * des nombres qui changent seuls. Un écran qui change de taille est remesuré,
 * et la scène reprend à la même heure.
 *
 * Les colonnes sont celles de la question (`ColonnesDeRoyale`), et la trappe y
 * écrit : `data-trappe-tuile` sur la figure partie ou sortie, `data-vide` sur
 * le cœur perdu.
 *
 * ---------------------------------------------------------------------------
 * ELLE ATTEND D'ÊTRE DÉCOUVERTE
 * ---------------------------------------------------------------------------
 * Posée sous le passage dès la bascule, elle ne part qu'une fois le passage
 * entièrement rouvert (`departDansMs`). Un départ déjà passé — un onglet
 * rouvert en pleine scène — la reprend où elle en est, et non du début.
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Le mouvement lui-même, un état transitoire, qui se regarde. Sous
 * `prefers-reduced-motion`, la scène arrive arrêtée sur le verdict et le mot
 * de la fin, lisible.
 */
export function TrappeDeRoyale({
  resolution,
  monUsername,
  ordreAffiche,
  departDansMs = 0,
  figures,
  palier,
  sortie,
}: {
  resolution: ResolutionDeTour;
  monUsername: string;
  /** L'ordre dans lequel CET écran a montré les propositions, s'il est connu. */
  ordreAffiche: readonly string[] | null;
  /** Dans combien de temps la scène part ; négatif, elle est déjà en route. */
  departDansMs?: number;
  /** Les figures des colonnes, telles que la question les montrait : d'avant le tour. */
  figures: FigureDeRoyale[];
  palier: PalierDeRoyale;
  /** Le bouton « Quitter » de l'en-tête, comme à la question. */
  sortie?: ReactNode;
}) {
  const entree = useMemo((): EntreeDeTrappe => {
    const toutes = resolution.propositions.length > 0 ? resolution.propositions : [resolution.solution];
    // L'ordre de la question telle que CET écran l'a montrée : la grille qu'on
    // a encore en tête. Sinon, celui de la base.
    const affichees = ordreAffiche?.filter((p) => toutes.includes(p)) ?? [];
    return {
      questionId: resolution.questionId,
      tour: resolution.tour,
      propositions: affichees.length === toutes.length ? affichees : toutes,
      solution: resolution.solution,
      chronoMs: resolution.chronoMs,
      sorts: resolution.sorts,
      ordre: resolution.ordre,
      monUsername,
      mot: resolution.motDeLaFin,
    };
  }, [resolution, monUsername, ordreAffiche]);

  const capacite = capaciteDeTrappe(entree);
  const enScene = useMemo(() => {
    const enJeu = new Set(entree.ordre);
    return entree.sorts.filter((s) => enJeu.has(s.username));
  }, [entree]);
  const monSort = resolution.sorts.find((s) => s.username === monUsername);

  const racine = useRef<HTMLDivElement>(null);
  const [geometrie, setGeometrie] = useState<GeometrieDeTrappe | null>(null);
  const plan = useMemo(() => (geometrie ? planDeTrappe(entree, geometrie) : null), [entree, geometrie]);

  // La jauge de l'en-tête : en lice et mes vies, d'avant puis d'après le tour.
  const enLiceAvant = enScene.length;
  const mesViesAvant = monSort ? monSort.viesAvant : 0;
  const [jauge, setJauge] = useState({ enLice: enLiceAvant, mesVies: mesViesAvant });

  const capaciteRef = useRef(capacite);
  /**
   * L'horloge de la scène est la sienne, pas celle de l'écran : son départ est
   * lu une fois, au montage, et posé à la première image — une remesure la
   * reprend donc à la même heure.
   */
  const depart = useRef<number | null>(null);
  const departVoulu = useRef(departDansMs);

  // MESURER, puis remesurer quand l'écran change de taille. Avant la première
  // peinture : la scène est encore sous le passage, et rien ne doit sauter.
  useLayoutEffect(() => {
    const el = racine.current;
    if (!el) return;
    let image = 0;
    const remesurer = () => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => setGeometrie(mesurer(el, capaciteRef.current)));
    };
    setGeometrie(mesurer(el, capaciteRef.current));
    const observateur = new ResizeObserver(remesurer);
    observateur.observe(el);
    // Les polices d'emoji arrivent parfois après le premier rendu, et changent
    // la taille des figures dans les colonnes.
    document.fonts?.ready.then(remesurer).catch(() => {});
    return () => {
      observateur.disconnect();
      cancelAnimationFrame(image);
    };
  }, []);

  useEffect(() => {
    const el = racine.current;
    if (!el || !plan) return;
    const peintre = peintreDe(el, plan);
    const moi = plan.figures.find((f) => f.moi);
    const derniere = { enLice: -1, mesVies: -1 };
    const peindre = (t: number) => {
      peintre(t);
      const enLice = t >= plan.temps.verdict + 700 ? plan.enLiceApres : plan.enLiceAvant;
      const mesVies = moi ? viesA(moi, t) : mesViesAvant;
      if (enLice !== derniere.enLice || mesVies !== derniere.mesVies) {
        derniere.enLice = enLice;
        derniere.mesVies = mesVies;
        setJauge({ enLice, mesVies });
      }
    };
    if (reducedMotion()) {
      peindre(plan.temps.mot ? plan.temps.mot.de + 1 : plan.temps.verdict + 1);
      return;
    }
    let image = 0;
    const boucle = (maintenant: number) => {
      depart.current ??= maintenant + departVoulu.current;
      const t = Math.max(0, Math.min(plan.temps.fin, maintenant - depart.current));
      peindre(t);
      if (t < plan.temps.fin) image = requestAnimationFrame(boucle);
    };
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [plan, mesViesAvant]);

  const solution = resolution.solution;
  const enonce = resolution.enonce;

  return (
    <div
      ref={racine}
      data-royale-revelation=""
      data-trappe-scene=""
      className="trappe-scene relative"
      style={{ "--trappe-d": diametreDesFigures(capacite), "--trappe-rangs": rangsDeLaFoule(capacite) } as CSSProperties}
    >
      <ColonnesDeRoyale figures={figures} monUsername={monUsername} palier={palier}>
        {/* Les classes de `TourDeQuestion`, une à une : la réponse a le dessin
            et la taille de la question. */}
        <div className="mx-auto w-full max-w-5xl px-10 pb-12 pt-[max(5vh,4.5rem)]">
          <div className="mb-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-2.5">
              <span>Question {resolution.tour + 1}</span>
              {/* Là où la question porte son drapeau : l'étape de la scène. */}
              <span className="trappe-etape" data-titre-revelation="suspense" data-etape="rejeu">
                Qui a choisi quoi ?
              </span>
            </span>
            <JaugeDeRoyale enLice={jauge.enLice} mesVies={jauge.mesVies} />
            {sortie}
          </div>
          {/* Le chrono, rejoué avec la question : plein au départ, vide à la
              fin du rejeu. */}
          <div className="relative mb-4">
            <div
              aria-hidden="true"
              className="h-4 w-full overflow-hidden rounded-full border-[3px] border-foreground/15"
              style={{ background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }}
            >
              <div data-trappe-chrono="" className="h-full rounded-full" style={{ width: "100%", background: "var(--candy-p1)" }} />
            </div>
          </div>
          {/* Le mot de la fin se pose SUR la carte, à la fin : sous les
              propositions, il tombait hors de l'écran dès que la question
              était longue. */}
          <div className="relative mb-5">
            <div className="candy-card px-8 py-7">
              {resolution.image && (
                // eslint-disable-next-line @next/next/no-img-element -- remote illustration (Wikimedia), not an optimizable local asset
                <img
                  src={resolution.image}
                  alt=""
                  className="mb-3 max-h-48 w-auto rounded-xl border-[3px] border-foreground/15 object-contain"
                />
              )}
              <p className={`break-words font-extrabold leading-snug ${tailleDEnonce(enonce)}`}>{enonce}</p>
            </div>
            {resolution.motDeLaFin && (
              <div className="trappe-mot candy-card" data-trappe-mot="">
                <span className="trappe-mot__tribune" data-trappe-tribune="" aria-hidden="true">
                  💡
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <b>{resolution.motDeLaFin.quoi === "astuce" ? "Pour s'en souvenir" : "Le savais-tu ?"}</b>
                  <span>{resolution.motDeLaFin.texte}</span>
                </div>
              </div>
            )}
          </div>

          <div className="relative mb-5 grid gap-3 sm:grid-cols-2">
            {entree.propositions.map((label, i) => (
              <div
                key={label}
                className={`trappe-dalle candy-btn block w-full break-words bg-card px-6 pb-2.5 pt-5 text-left ${tailleDeProposition(label)}`}
                data-trappe-dalle={i}
                data-proposition-revelee={label}
                data-juste={label === solution ? "" : undefined}
                data-mien={monSort?.choix === label ? "" : undefined}
              >
                <span className="trappe-dalle__texte">{label}</span>
                <i className="trappe-compte" data-trappe-compte={i} aria-hidden="true">
                  0
                </i>
                <div className="trappe-plancher" data-trappe-plancher={i} aria-hidden="true">
                  <div className="trappe-trou" />
                  <div className="trappe-vantail trappe-vantail--g" />
                  <div className="trappe-vantail trappe-vantail--d" />
                  {/* Invisible : de quoi lire, en pixels, le diamètre des figures. */}
                  <span className="trappe-place" data-trappe-place="" />
                  <span className="trappe-clac candy-title">Clac !</span>
                </div>
              </div>
            ))}
            <span className="trappe-annonce candy-title" aria-hidden="true">
              Et la bonne réponse est…
            </span>
          </div>

          <span className="sr-only">La bonne réponse est {solution}.</span>
        </div>
      </ColonnesDeRoyale>

      {/* Par-dessus tout l'écran, colonnes comprises : les figures en sortent
          et y reviennent. */}
      <div className="trappe-calque" aria-hidden="true">
        {enScene.map((s) => (
          <div
            key={s.username}
            className="trappe-boule"
            data-trappe-boule={s.username}
            data-moi={s.username === monUsername ? "" : undefined}
            data-manette={s.trajet.at(-1)?.entree === "manette" ? "" : undefined}
            style={{ opacity: 0 }}
          >
            <span className="trappe-boule__onde" />
            <span className="trappe-boule__figure">{avatarEmoji(s.avatar)}</span>
          </div>
        ))}
        {plan?.bulles.map((b, i) => (
          <span key={i} className="trappe-bulle" data-trappe-bulle={i}>
            {b.texte}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Le diamètre des figures sur les cases, selon la case la plus pleine : trois
 * figures se voient de loin, trente tiennent encore sous leur proposition.
 */
function diametreDesFigures(capacite: number): string {
  if (capacite <= 6) return "2.2rem";
  if (capacite <= 16) return "1.9rem";
  return "1.6rem";
}

/**
 * La foule tient sur UNE rangée, qui se serre : chaque rangée de plus allonge
 * toutes les propositions, et l'écran de la question n'a pas cette hauteur à
 * donner. Deux au-delà de douze figures sur une case, sans quoi elles ne
 * seraient plus qu'une tache.
 */
function rangsDeLaFoule(capacite: number): number {
  return capacite > 12 ? 2 : 1;
}

/**
 * Les places d'un plancher, la première arrivée à gauche : côte à côte tant
 * qu'elles tiennent, puis serrées jusqu'à se chevaucher — une foule. Centrées,
 * pour qu'une figure seule soit au milieu de sa case.
 */
function placesDuPlancher(plancher: { x: number; y: number; w: number; h: number }, capacite: number, d: number, rangs: number) {
  const parRangee = Math.max(1, Math.ceil(capacite / rangs));
  const marge = d * 0.2;
  const libre = Math.max(0, plancher.w - 2 * marge - d);
  const pas = parRangee > 1 ? Math.min(d * 1.12, libre / (parRangee - 1)) : 0;
  const largeur = d + pas * (parRangee - 1);
  const x0 = plancher.x + (plancher.w - largeur) / 2 + d / 2;
  const hauteurDesRangs = rangs > 1 ? (plancher.h - 2 * marge - d) / (rangs - 1) : 0;
  return Array.from({ length: capacite }, (_, k) => {
    const rang = Math.floor(k / parRangee);
    return {
      x: x0 + (k % parRangee) * pas,
      y: rangs > 1 ? plancher.y + marge + d / 2 + rang * hauteurDesRangs : plancher.y + plancher.h / 2,
    };
  });
}

/**
 * Où la mise en page a posé ce que la scène traverse, en pixels depuis le coin
 * de la scène.
 *
 * Une figure existe deux fois — dans la bande des écrans étroits et dans les
 * colonnes — et l'une des deux est cachée : on prend celle qui a une taille.
 */
function mesurer(racine: HTMLElement, capacite: number): GeometrieDeTrappe {
  const o = racine.getBoundingClientRect();
  const rect = (r: DOMRect) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
  const centre = (r: DOMRect) => ({ x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 });
  const unePlace = racine.querySelector<HTMLElement>("[data-trappe-place]")?.getBoundingClientRect();
  const diametre = unePlace && unePlace.width > 0 ? unePlace.width : 34;
  const rangs = rangsDeLaFoule(capacite);
  const cases = Array.from(racine.querySelectorAll<HTMLElement>("[data-trappe-plancher]")).map((el) => {
    const plancher = rect(el.getBoundingClientRect());
    return { plancher, places: placesDuPlancher(plancher, capacite, diametre, rangs) };
  });
  const maisons: GeometrieDeTrappe["maisons"] = {};
  for (const el of racine.querySelectorAll<HTMLElement>("[data-figure]")) {
    const nom = el.dataset.figure;
    if (!nom || maisons[nom]) continue;
    const boite = (el.querySelector<HTMLElement>("[data-boite]") ?? el).getBoundingClientRect();
    if (boite.width === 0 || boite.height === 0) continue;
    maisons[nom] = { ...centre(boite), taille: Math.min(boite.width, boite.height) };
  }
  const tribune = racine.querySelector<HTMLElement>("[data-trappe-tribune]")?.getBoundingClientRect();
  const orateur =
    tribune && tribune.width > 0
      ? { ...centre(tribune), taille: tribune.width }
      : { x: o.width / 2, y: o.height - diametre, taille: diametre * 1.4 };
  return { cases, diametre, maisons, orateur };
}

/**
 * Ce qui peint la scène à l'instant t : les éléments sont cherchés une fois,
 * puis seuls changent leurs styles et leurs attributs. Rien n'est écrit qui
 * n'ait changé — les cœurs, les comptes, les textes.
 */
function peintreDe(racine: HTMLElement, plan: PlanDeTrappe): (t: number) => void {
  const tous = (selecteur: string) => Array.from(racine.querySelectorAll<HTMLElement>(selecteur));
  const boules = new Map(tous("[data-trappe-boule]").map((el) => [el.dataset.trappeBoule!, el]));
  // Les figures des colonnes : deux par personne, la bande étroite et la colonne.
  const tuiles = new Map<string, HTMLElement[]>();
  for (const el of tous("[data-figure]")) tuiles.set(el.dataset.figure!, [...(tuiles.get(el.dataset.figure!) ?? []), el]);
  const dalles = tous("[data-trappe-dalle]");
  const comptes = tous("[data-trappe-compte]");
  const bulles = tous("[data-trappe-bulle]");
  const chrono = racine.querySelector<HTMLElement>("[data-trappe-chrono]");
  const titre = racine.querySelector<HTMLElement>("[data-titre-revelation]");
  const annonce = racine.querySelector<HTMLElement>(".trappe-annonce");
  const mot = racine.querySelector<HTMLElement>("[data-trappe-mot]");
  const ecrire = (el: HTMLElement | Element | null | undefined, cle: string, valeur: string | null) => {
    if (!el) return;
    if (valeur === null) {
      if (el.hasAttribute(cle)) el.removeAttribute(cle);
    } else if (el.getAttribute(cle) !== valeur) el.setAttribute(cle, valeur);
  };
  const texte = (el: HTMLElement | null | undefined, valeur: string) => {
    if (el && el.textContent !== valeur) el.textContent = valeur;
  };
  const D = plan.diametre;
  for (const boule of boules.values()) boule.style.width = `${D}px`;

  return (t) => {
    const { annonce: tAnnonce, verdict, mot: tMot } = plan.temps;

    for (const f of plan.figures) {
      const boule = boules.get(f.username);
      if (boule) {
        const p = poseA(f, t, plan);
        boule.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${p.s}) rotate(${p.rot}deg)`;
        boule.style.opacity = String(p.a);
        ecrire(boule, "data-eteinte", p.eteinte ? "" : null);
        ecrire(boule, "data-peur", f.stress && t >= tAnnonce && t < verdict && (f.tChute === null || t < f.tChute) ? "" : null);
        const onde = boule.firstElementChild as HTMLElement | null;
        if (onde) {
          onde.style.opacity = p.onde === null ? "0" : String(0.8 * (1 - p.onde));
          onde.style.transform = `scale(${p.onde === null ? 1 : 1 + 1.4 * p.onde})`;
        }
      }
      const etat = tuileA(f, t);
      const vies = viesA(f, t);
      for (const tuile of tuiles.get(f.username) ?? []) {
        ecrire(tuile, "data-trappe-tuile", etat === "pleine" ? null : etat);
        tuile.querySelectorAll("[data-coeur]").forEach((coeur, i) => ecrire(coeur, "data-vide", i >= vies ? "" : null));
      }
    }

    // Le chrono rejoué : plein au départ du rejeu, vide à sa fin.
    if (chrono) {
      const reste = 1 - Math.max(0, Math.min(1, (t - SORTIE_MS) / (FIN_DU_REJEU_MS - SORTIE_MS)));
      const largeur = `${reste * 100}%`;
      if (chrono.style.width !== largeur) chrono.style.width = largeur;
      const teinte = reste < 0.25 ? "var(--candy-lose)" : "var(--candy-p1)";
      if (chrono.style.background !== teinte) chrono.style.background = teinte;
    }

    const ma = maSelectionA(plan, t);
    plan.cases.forEach((c, i) => {
      const dalle = dalles[i];
      ecrire(dalle, "data-ouverte", c.ouverture !== null && t >= c.ouverture ? "" : null);
      ecrire(dalle, "data-tremble", !c.juste && t >= tAnnonce + ANNONCE_MS * 0.5 && (c.ouverture === null || t < c.ouverture) ? "" : null);
      ecrire(dalle, "data-verte", c.juste && t >= verdict ? "" : null);
      ecrire(dalle, "data-clac", c.ouverture !== null && c.effectif > 0 && t >= c.ouverture + 60 && t < c.ouverture + 760 ? "" : null);
      ecrire(dalle, "data-survol", ma.survol === i ? "" : null);
      ecrire(dalle, "data-focus", ma.focus === i ? "" : null);
      ecrire(dalle, "data-choisie", ma.choisie === i ? "" : null);
    });
    comptesA(plan, t).forEach((n, i) => texte(comptes[i], String(n)));

    plan.bulles.forEach((b, i) => {
      const bulle = bulles[i];
      const f = plan.figures.find((x) => x.username === b.username);
      if (!bulle || !f) return;
      const visible = t >= b.de && t < b.a;
      ecrire(bulle, "data-visible", visible ? "" : null);
      if (visible) {
        const p = poseA(f, t, plan);
        bulle.style.transform = `translate(${p.x}px, ${p.y - D * 0.65 * p.s}px) translate(-50%, -100%)`;
      }
    });

    const etape = t >= verdict ? "verdict" : t >= tAnnonce ? "annonce" : "rejeu";
    ecrire(titre, "data-titre-revelation", etape === "verdict" ? "verdict" : "suspense");
    ecrire(titre, "data-etape", etape);
    texte(titre, etape === "verdict" ? "La bonne réponse" : etape === "annonce" ? "Et la bonne réponse est…" : "Qui a choisi quoi ?");
    ecrire(annonce, "data-visible", t >= tAnnonce && t < tAnnonce + ANNONCE_MS ? "" : null);
    ecrire(mot, "data-visible", tMot && t >= tMot.de && t < tMot.a + 300 ? "" : null);
  };
}
