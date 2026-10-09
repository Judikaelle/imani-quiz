"use client";

import { type CSSProperties, useEffect, useMemo, useRef } from "react";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import type { ResolutionDeTour } from "@/lib/multi/resolution";
import {
  ANNONCE_MS,
  comptesA,
  maSelectionA,
  type PlanDeTrappe,
  PLACE_DE_L_ORATEUR,
  planDeTrappe,
  poseA,
  tuileA,
  viesA,
} from "@/lib/multi/trappe";

/**
 * La bonne réponse d'une question de royale, dite par la trappe.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ON VOIT
 * ---------------------------------------------------------------------------
 * D'après la maquette « Le Fantôme à la trappe ». Une figure sort de chaque
 * colonne et rejoue sa sélection comme elle s'est faite : en courbe et en clics
 * à la souris, en sauts de case en case à la manette — les boules à anneau
 * doré sont des manettes, la mienne est bordée de blanc, et mon écran montre
 * ma sélection comme je l'ai vue, survol ou focus puis case choisie. Puis
 * l'annonce, et les trappes des mauvaises réponses s'ouvrent l'une après
 * l'autre, deux vantaux depuis le milieu : « Clac ! ». Qui s'y tenait tombe, et
 * son cœur se vide dans sa colonne. Au vert, la bonne case s'allume, les
 * figures sur leur dernière vie soufflent. Une personne qui a eu juste s'avance
 * et dit le mot de la fin — l'astuce, ou l'information complémentaire —, puis
 * chacune rentre dans sa colonne.
 *
 * ---------------------------------------------------------------------------
 * COMMENT C'EST PEINT
 * ---------------------------------------------------------------------------
 * Tout se décide dans lib/multi/trappe.ts, pur et testé : `planDeTrappe` une
 * fois, puis `poseA` à chaque image. React pose la scène une fois ; une boucle
 * d'animation écrit ensuite les positions directement dans le DOM. Cinquante
 * figures redessinées par React soixante fois par seconde, c'est cinquante
 * réconciliations par image pour des nombres qui changent seuls.
 *
 * La scène fait 16 sur 11 et sert de conteneur : figures, positions et textes
 * se mesurent en `cqw`, si bien qu'aucune mesure de l'écran n'est à faire, et
 * qu'un écran étroit montre la même scène en plus petit.
 *
 * ---------------------------------------------------------------------------
 * ELLE ATTEND D'ÊTRE DÉCOUVERTE
 * ---------------------------------------------------------------------------
 * Posée sous le passage dès la bascule, elle ne part qu'une fois le passage
 * entièrement rouvert (`departDansMs`) — comme la roulette qu'elle remplace.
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
}: {
  resolution: ResolutionDeTour;
  monUsername: string;
  /** L'ordre dans lequel CET écran a montré les propositions, s'il est connu. */
  ordreAffiche: readonly string[] | null;
  departDansMs?: number;
}) {
  const plan = useMemo(() => {
    const toutes = resolution.propositions.length > 0 ? resolution.propositions : [resolution.solution];
    // L'ordre de la question telle que CET écran l'a montrée : la grille qu'on
    // a encore en tête. Sinon, celui de la base.
    const affichees = ordreAffiche?.filter((p) => toutes.includes(p)) ?? [];
    const propositions = affichees.length === toutes.length ? affichees : toutes;
    return planDeTrappe({
      questionId: resolution.questionId,
      tour: resolution.tour,
      propositions,
      solution: resolution.solution,
      chronoMs: resolution.chronoMs,
      sorts: resolution.sorts,
      ordre: resolution.ordre,
      monUsername,
      mot: resolution.motDeLaFin,
    });
  }, [resolution, monUsername, ordreAffiche]);

  const scene = useRef<HTMLDivElement>(null);
  /** Lu une fois, au montage : l'horloge de la scène est la sienne, pas celle de l'écran. */
  const attente = useRef(Math.max(0, Math.round(departDansMs)));

  useEffect(() => {
    const racine = scene.current;
    if (!racine) return;
    const peintre = peintreDe(racine, plan);
    if (reducedMotion()) {
      peintre(plan.temps.mot ? plan.temps.mot.de + 1 : plan.temps.verdict + 1);
      return;
    }
    const depart = performance.now() + attente.current;
    let image = 0;
    const boucle = (maintenant: number) => {
      const t = Math.max(0, Math.min(plan.temps.fin, maintenant - depart));
      peintre(t);
      if (t < plan.temps.fin) image = requestAnimationFrame(boucle);
    };
    peintre(0);
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [plan]);

  const solution = resolution.solution;
  const monSort = resolution.sorts.find((s) => s.username === monUsername);

  return (
    <div data-royale-revelation="" className="mx-auto w-full max-w-6xl px-2 pt-[max(4vh,3.5rem)] sm:px-4">
      <div ref={scene} className="trappe-scene" data-trappe-scene="">
        <div className="trappe-haut">
          <span>Question {resolution.tour + 1} · rejouée</span>
          <b data-trappe-en-lice="">{plan.enLiceAvant} en lice</b>
        </div>
        <p className="trappe-enonce">{resolution.enonce}</p>
        <p className="trappe-titre" data-titre-revelation="suspense">
          Qui a choisi quoi ?
        </p>
        <span className="trappe-annonce candy-title" aria-hidden="true">
          Et la bonne réponse est…
        </span>

        {plan.cases.map((c, i) => {
          const r = plan.geometrie.cases[i];
          return (
            <div
              key={c.label}
              className="trappe-dalle"
              data-trappe-dalle={i}
              data-proposition-revelee={c.label}
              data-juste={c.juste ? "" : undefined}
              data-mien={monSort?.choix === c.label ? "" : undefined}
              style={rectEnStyle(r)}
            >
              <div className="trappe-trou">
                <span>{c.label}</span>
              </div>
              <div className="trappe-vantail trappe-vantail--g" />
              <div className="trappe-vantail trappe-vantail--d" />
              <div className="trappe-porte">
                <span className="trappe-porte__texte">{c.label}</span>
                <i className="trappe-porte__compte" data-trappe-compte={i}>
                  0
                </i>
              </div>
              <span className="trappe-clac candy-title" aria-hidden="true">
                Clac !
              </span>
            </div>
          );
        })}

        <div aria-hidden="true">
          {plan.figures.map((f) => (
            <div
              key={f.username}
              className="trappe-tuile"
              data-trappe-tuile={f.username}
              data-etat="pleine"
              data-moi={f.moi ? "" : undefined}
              data-par-rangee={f.tuile.parRangee}
              style={rectEnStyle(f.tuile)}
            >
              <span className="trappe-tuile__figure" style={{ fontSize: `${f.tuile.taille * 72}cqw` }}>
                {avatarEmoji(f.avatar)}
              </span>
              {f.tuile.parRangee < 3 && <span className="trappe-tuile__nom">{playerName(f.username)}</span>}
              <span className="trappe-tuile__coeurs">{"♥".repeat(Math.max(0, f.viesAvant))}</span>
            </div>
          ))}

          {plan.figures.map((f) => (
            <div
              key={f.username}
              className="trappe-boule"
              data-trappe-boule={f.username}
              data-moi={f.moi ? "" : undefined}
              data-manette={f.entree === "manette" ? "" : undefined}
              style={{ width: `${plan.diametre * 100}cqw`, opacity: 0 }}
            >
              <span className="trappe-boule__onde" />
              <span className="trappe-boule__figure" style={{ fontSize: `${plan.diametre * 62}cqw` }}>
                {avatarEmoji(f.avatar)}
              </span>
            </div>
          ))}

          {plan.bulles.map((b, i) => (
            <span key={i} className="trappe-bulle" data-trappe-bulle={i}>
              {b.texte}
            </span>
          ))}
        </div>

        {plan.mot && (
          <div
            className="trappe-mot"
            data-trappe-mot=""
            style={{ left: `${(PLACE_DE_L_ORATEUR.x + plan.diametre * 1.2) * 100}%` }}
          >
            <b>{plan.mot.quoi === "astuce" ? "Pour s'en souvenir" : "Le savais-tu ?"}</b>
            <span>{plan.mot.texte}</span>
          </div>
        )}
        <span className="sr-only">La bonne réponse est {solution}.</span>
      </div>
    </div>
  );
}

const rectEnStyle = (r: { x: number; y: number; w: number; h: number }): CSSProperties => ({
  left: `${r.x * 100}%`,
  top: `${r.y * 100}%`,
  width: `${r.w * 100}%`,
  height: `${r.h * 100}%`,
});

/** Une fraction de la hauteur de la scène, en `cqw` : la scène fait 16 sur 11. */
const HAUTEUR_EN_CQW = (11 / 16) * 100;

/**
 * Ce qui peint la scène à l'instant t : les éléments sont cherchés une fois,
 * puis seuls changent leurs styles et leurs attributs. Rien n'est écrit qui
 * n'ait changé — les cœurs, les comptes, les textes.
 */
function peintreDe(racine: HTMLElement, plan: PlanDeTrappe): (t: number) => void {
  const tous = (selecteur: string) => Array.from(racine.querySelectorAll<HTMLElement>(selecteur));
  const parNom = (attribut: string) => new Map(tous(`[${attribut}]`).map((el) => [el.getAttribute(attribut)!, el]));
  const boules = parNom("data-trappe-boule");
  const tuiles = parNom("data-trappe-tuile");
  const dalles = tous("[data-trappe-dalle]");
  const comptes = tous("[data-trappe-compte]");
  const bulles = tous("[data-trappe-bulle]");
  const titre = racine.querySelector<HTMLElement>("[data-titre-revelation]");
  const annonce = racine.querySelector<HTMLElement>(".trappe-annonce");
  const enLice = racine.querySelector<HTMLElement>("[data-trappe-en-lice]");
  const mot = racine.querySelector<HTMLElement>("[data-trappe-mot]");
  const ecrire = (el: HTMLElement | null | undefined, cle: string, valeur: string | null) => {
    if (!el) return;
    if (valeur === null) {
      if (el.hasAttribute(cle)) el.removeAttribute(cle);
    } else if (el.getAttribute(cle) !== valeur) el.setAttribute(cle, valeur);
  };
  const texte = (el: HTMLElement | null | undefined, valeur: string) => {
    if (el && el.textContent !== valeur) el.textContent = valeur;
  };
  const solution = plan.cases.find((c) => c.juste)?.label ?? "";

  return (t) => {
    const { annonce: tAnnonce, verdict, mot: tMot } = plan.temps;

    for (const f of plan.figures) {
      const boule = boules.get(f.username);
      if (boule) {
        const p = poseA(f, t, plan);
        boule.style.transform = `translate(${p.x * 100}cqw, ${p.y * HAUTEUR_EN_CQW}cqw) translate(-50%, -50%) scale(${p.s}) rotate(${p.rot}deg)`;
        boule.style.opacity = String(p.a);
        ecrire(boule, "data-eteinte", p.eteinte ? "" : null);
        ecrire(boule, "data-peur", f.stress && t >= tAnnonce && t < verdict && (f.tChute === null || t < f.tChute) ? "" : null);
        const onde = boule.firstElementChild as HTMLElement | null;
        if (onde) {
          onde.style.opacity = p.onde === null ? "0" : String(0.8 * (1 - p.onde));
          onde.style.transform = `scale(${p.onde === null ? 1 : 1 + 1.4 * p.onde})`;
        }
      }
      const tuile = tuiles.get(f.username);
      if (tuile) {
        ecrire(tuile, "data-etat", tuileA(f, t));
        texte(tuile.querySelector<HTMLElement>(".trappe-tuile__coeurs"), "♥".repeat(Math.max(0, viesA(f, t))));
      }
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
        bulle.style.transform = `translate(${p.x * 100}cqw, ${(p.y - plan.diametre * 1.1 * (16 / 11)) * HAUTEUR_EN_CQW}cqw) translate(-50%, -100%)`;
      }
    });

    const etape = t >= verdict ? "verdict" : t >= tAnnonce ? "annonce" : "rejeu";
    ecrire(titre, "data-titre-revelation", etape === "verdict" ? "verdict" : "suspense");
    ecrire(titre, "data-etape", etape);
    texte(titre, etape === "verdict" ? `La bonne réponse : ${solution}` : etape === "annonce" ? "Et la bonne réponse est…" : "Qui a choisi quoi ?");
    ecrire(annonce, "data-visible", t >= tAnnonce && t < tAnnonce + ANNONCE_MS ? "" : null);
    texte(enLice, `${t >= verdict + 700 ? plan.enLiceApres : plan.enLiceAvant} en lice`);
    ecrire(mot, "data-visible", tMot && t >= tMot.de && t < tMot.a + 300 ? "" : null);
  };
}
