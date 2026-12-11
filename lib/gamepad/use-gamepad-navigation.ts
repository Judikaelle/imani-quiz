"use client";

import { useEffect, useRef } from "react";
import { getAdjustable } from "./adjustable-registry";
import { AUCUN_APPUI, doitAgir, frontsMontants } from "./attention";
import { CIBLES_DE_LA_MANETTE } from "./cibles";
import { choisirEntree, choisirManette, departSansCurseur, doitReprendreEntree } from "./choisir";
import { actionDuClavier } from "./clavier";
import { aUneActivite, lireDirection } from "./lecture";
import { FENETRES_MODALES } from "@/lib/a11y/fenetres";
import { CONTENU_ID } from "@/lib/nav/routes";

const REPEAT_DELAY_MS = 350; // pause before a held direction starts repeating
const REPEAT_RATE_MS = 120; // repeat interval once it does
/** How long navigator.getGamepads() can go quiet before we call it a disconnect — long enough to shrug off one missed frame, short enough to still read as "just unplugged it". */
const DISCONNECT_DEBOUNCE_MS = 800;

import type { Direction } from "./lecture";

/** Ce que la croix peut atteindre : voir lib/gamepad/cibles.ts. */
const FOCUSABLE_SELECTOR = CIBLES_DE_LA_MANETTE;

/**
 * L'élément est-il affiché ?
 *
 * `offsetParent` servait de test, et il ment pour tout élément lui-même en
 * `position: fixed` — il vaut alors `null`, affiché ou non. Les fenêtres
 * modales en sont toutes : la manette ne les voyait pas, et continuait de
 * naviguer dans l'écran caché derrière.
 */
function isVisible(el: HTMLElement): boolean {
  if (typeof el.checkVisibility === "function") return el.checkVisibility({ visibilityProperty: true });
  return el.offsetParent !== null || getComputedStyle(el).position === "fixed";
}

/**
 * La fenêtre modale ouverte, s'il y en a une.
 *
 * Tant qu'elle est là, rien d'autre n'existe pour la manette. La croix
 * cherchait sa cible dans tout le document : au bord du menu de pause, elle
 * passait sur les boutons de l'écran caché derrière le voile, et A les
 * activait sans qu'on les voie. `dialog:modal` couvre les `<dialog>` ouverts
 * par `showModal()`, qui ne portent pas `aria-modal`.
 */
function modaleOuverte(): HTMLElement | null {
  const modales = Array.from(document.querySelectorAll<HTMLElement>(FENETRES_MODALES)).filter(isVisible);
  if (modales.length === 0) return null;
  // Celle qui a déjà le curseur ; sinon la dernière rendue, qui est au-dessus.
  return modales.find((m) => m.contains(document.activeElement)) ?? modales[modales.length - 1];
}

function focalisablesDans(racine: ParentNode): HTMLElement[] {
  return Array.from(racine.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => isVisible(el) && !el.closest("[inert]"),
  );
}

function getFocusableElements(): HTMLElement[] {
  return focalisablesDans(modaleOuverte() ?? document);
}

/**
 * Où la manette se pose en arrivant sur un écran.
 *
 * Sans indication, elle prenait le premier élément dans l'ordre du document —
 * c'est-à-dire un bouton de la barre système, rendue avant le contenu. On
 * arrivait donc sur le menu principal avec le curseur posé sur le volume, et
 * il fallait redescendre pour atteindre le jeu. Un écran peut désigner sa
 * cible d'entrée par `data-gamepad-default`.
 */
function entreeParDefaut(): HTMLElement | null {
  // Ce qui porte `data-gamepad-pas-d-entree` — le drapeau « Signaler » — n'est
  // jamais le point d'entrée : voir choisirEntree.
  const pasDEntree = (el: HTMLElement) => el.hasAttribute("data-gamepad-pas-d-entree");
  // Une fenêtre ouverte est tout l'écran : on entre par elle, et par sa cible
  // déclarée s'il y en a une.
  const modale = modaleOuverte();
  if (modale) {
    const declaree = focalisablesDans(modale).find((el) => el.hasAttribute("data-gamepad-default")) ?? null;
    return choisirEntree(declaree, focalisablesDans(modale), pasDEntree);
  }
  // Plusieurs cibles peuvent coexister sur un écran dont les phases se
  // succèdent — les propositions puis la certitude, par exemple. On retient la
  // première qui accepte vraiment le focus : un bouton désactivé, comme « Je
  // suis en place » tant que personne n'a rejoint, l'absorberait sans rien
  // montrer.
  const declaree =
    Array.from(document.querySelectorAll<HTMLElement>("[data-gamepad-default]")).find(
      (el) => el.matches(FOCUSABLE_SELECTOR) && isVisible(el),
    ) ?? null;
  const contenu = document.getElementById(CONTENU_ID);
  const dansLeContenu = contenu
    ? Array.from(contenu.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isVisible)
    : [];
  return choisirEntree(declaree, dansLeContenu, pasDEntree);
}


/** L'élément est-il, au moins en partie, dans la hauteur de l'écran ? */
function dansLaVue(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
}

/** Porté par une couche fixe — la barre système, un sticker : elle ne défile pas avec le contenu. */
function surCoucheFixe(el: HTMLElement): boolean {
  for (let noeud: HTMLElement | null = el; noeud; noeud = noeud.parentElement) {
    const position = getComputedStyle(noeud).position;
    if (position === "fixed" || position === "sticky") return true;
  }
  return false;
}

function peutDefiler(defileur: Element, direction: "up" | "down"): boolean {
  return direction === "down"
    ? defileur.scrollTop + defileur.clientHeight < defileur.scrollHeight - 2
    : defileur.scrollTop > 2;
}

/** Plus d'un demi-écran au-delà du bord : entre les deux, il y a de quoi lire. */
function loinDuBord(el: HTMLElement, direction: "up" | "down"): boolean {
  const r = el.getBoundingClientRect();
  const marge = window.innerHeight / 2;
  return direction === "down" ? r.top > window.innerHeight + marge : r.bottom < -marge;
}

/**
 * La croix sait aussi faire défiler.
 *
 * Elle ne savait que sauter d'un bouton à l'autre : sur une longue page de
 * texte — les Nouveautés — il n'y en a plus passé les filtres du haut, et le
 * journal restait inatteignable à la manette. Haut et bas défilent donc quand
 * rien n'est à portée dans ce sens, ou que la prochaine cible est si loin
 * qu'y sauter ferait passer tout ce qu'il y a entre les deux.
 *
 * Rend vrai si le geste a été pris ici.
 */
function defilerAuBesoin(current: HTMLElement | null, cible: HTMLElement | null, direction: "up" | "down"): boolean {
  // Une fenêtre modale garde la navigation d'un bouton à l'autre : ce qu'elle
  // contient tient à l'écran, ou défile tout seul avec le focus.
  if (modaleOuverte()) return false;
  const defileur = document.scrollingElement;
  if (!defileur || !peutDefiler(defileur, direction)) return false;

  const pas = () => defileur.scrollBy({ top: (direction === "down" ? 1 : -1) * window.innerHeight * 0.6, behavior: "smooth" });

  // Le curseur est parti avec le défilement : on repart de ce qu'on voit,
  // plutôt que de sauter vers la barre système — qui, elle, reste à l'écran.
  if (current && !dansLaVue(current)) {
    const visibles = getFocusableElements().filter((el) => dansLaVue(el) && !surCoucheFixe(el));
    const pris = direction === "down" ? visibles[0] : visibles[visibles.length - 1];
    if (pris) pris.focus();
    else pas();
    return true;
  }

  if (!cible || loinDuBord(cible, direction)) {
    pas();
    return true;
  }
  return false;
}

/**
 * TV/console-style spatial navigation: from the focused element's rect,
 * picks the closest candidate in the pressed direction. Candidates are
 * filtered to the correct half-plane first (nothing behind you counts),
 * then scored by primary-axis distance plus a penalty for perpendicular
 * offset, so a slightly-offset element below doesn't lose to a much
 * further one directly below. No wrap-around at screen edges — simpler and
 * more predictable than looping back to the opposite side.
 */
function findNextFocusTarget(current: HTMLElement, direction: Direction): HTMLElement | null {
  const candidates = getFocusableElements();
  if (candidates.length === 0) return null;

  const from = current.getBoundingClientRect();
  const fromCenterX = from.left + from.width / 2;
  const fromCenterY = from.top + from.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const dx = rect.left + rect.width / 2 - fromCenterX;
    const dy = rect.top + rect.height / 2 - fromCenterY;

    let primary: number;
    let perpendicular: number;
    if (direction === "up") {
      if (dy >= -1) continue;
      primary = -dy;
      perpendicular = Math.abs(dx);
    } else if (direction === "down") {
      if (dy <= 1) continue;
      primary = dy;
      perpendicular = Math.abs(dx);
    } else if (direction === "left") {
      if (dx >= -1) continue;
      primary = -dx;
      perpendicular = Math.abs(dy);
    } else {
      if (dx <= 1) continue;
      primary = dx;
      perpendicular = Math.abs(dy);
    }

    // Perpendicular offset weighted more heavily than raw distance would
    // suggest — otherwise a far-away element directly ahead loses to a
    // close one that's mostly off to the side, which reads as the wrong
    // element "stealing" the move.
    const score = primary + perpendicular * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}


/**
 * Mounted once, globally (see components/gamepad/gamepad-navigator.tsx) —
 * polls the Gamepad API on a rAF loop for the component's whole lifetime,
 * translates D-pad/stick into spatial focus movement, A into a click on
 * whatever's focused, and B into "back". No per-screen wiring: every screen
 * in the app is built from real buttons/links/inputs already, so this works
 * uniformly everywhere without touching the screens themselves.
 *
 * Deliberately doesn't gate the loop behind "gamepadconnected" — Chrome
 * only fires that event on an actual button press, not on physical
 * connection, and won't refire it just because a fresh page/navigation
 * started while the pad was already connected. Gating the loop behind it
 * meant a press that happened to land outside the (short) window where a
 * listener was attached — e.g. around the post-login navigation — left
 * navigation dead until something else happened to trigger a re-check.
 * Reading navigator.getGamepads() every frame is cheap enough (a
 * synchronous property read) that there's no real cost to just always
 * polling instead of trying to be clever about when a pad might be there.
 *
 * Les écouteurs « gamepadconnected » sont malgré tout posés, et c'est
 * volontaire : sous Firefox, c'est leur présence qui met en route le service
 * de manettes du document. Sans eux, `getGamepads()` a beau être appelé
 * soixante fois par seconde, il rend un tableau vide — et il fallait
 * débrancher puis rebrancher pour que la manette apparaisse. Ils ne
 * commandent rien ; ils existent, et cela suffit à réveiller le service.
 *
 * "Gamepad mode" (`onStatusChange`) is driven by the same signal, for the
 * same reason: a pad merely being plugged in proves nothing about whether
 * anyone's using it, but an actual button press does. Once active, focus is
 * kept from ever going stale — every navigation (a page transition, a
 * conditional block mounting a different subtree) can leave
 * document.activeElement on <body> with nothing highlighted, which used to
 * read as "the controller stopped working" until the next direction press
 * happened to fall back to the first focusable element. Now that fallback
 * runs proactively, every frame, the moment focus is lost — not just
 * reactively on the next press.
 */
export function useGamepadNavigation(onStatusChange?: (active: boolean) => void) {
  const lastDirectionRef = useRef<Direction | null>(null);
  const nextRepeatAtRef = useRef(0);
  // Un seul repère pour les trois touches : il se remplace d'un bloc à chaque
  // image, y compris quand la page n'a pas la main — voir lib/gamepad/attention.ts.
  const appuisPrecedentsRef = useRef(AUCUN_APPUI);
  /**
   * L'index de la manette qu'on écoute.
   *
   * Il ne se déduit pas de la position dans le tableau : sous Linux, une même
   * manette s'y présente souvent deux fois, et le doublon muet tombait parfois
   * en premier — la manette semblait alors morte jusqu'à ce qu'on la
   * rebranche. Voir lib/gamepad/choisir.ts.
   */
  const choisieRef = useRef<number | null>(null);
  /**
   * L'élément que la reprise a focalisé d'elle-même.
   *
   * Il n'a pas la même valeur qu'un choix de la personne : tant qu'elle n'a
   * pas bougé le curseur, une meilleure cible peut encore le lui prendre.
   * Toute direction pressée l'efface.
   */
  const entreeAutoRef = useRef<HTMLElement | null>(null);
  /**
   * Le contrôle en cours de réglage, ou null.
   *
   * Sans ce mode, gauche/droite réglaient le contrôle focalisé dès qu'il
   * était réglable, et il devenait impossible de naviguer horizontalement :
   * sur un écran de configuration à deux colonnes de réglages, celui de
   * gauche restait inatteignable. On entre donc explicitement en réglage
   * avec A, et on en sort avec A ou B.
   */
  const engagedRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const lastSeenAtRef = useRef(0);
  // Read every frame from inside the loop without making the polling effect
  // depend on (and restart over) whatever function identity the caller
  // passes this render.
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    /** L'attribut est ce que la feuille de style met en évidence — voir app/globals.css. */
    function disengage() {
      const el = engagedRef.current;
      if (el) delete el.dataset.adjusting;
      engagedRef.current = null;
    }

    function engage(el: HTMLElement) {
      disengage();
      engagedRef.current = el;
      el.dataset.adjusting = "true";
    }

    function moveFocus(direction: Direction) {
      const active = document.activeElement;
      // document.activeElement defaults to <body> when nothing is
      // meaningfully focused — treat that the same as "nothing focused"
      // rather than as a real navigation origin.
      const current = active && active !== document.body ? (active as HTMLElement) : null;

      const engaged = engagedRef.current;
      if (engaged && engaged === current) {
        if (direction === "left" || direction === "right") {
          const adjust = getAdjustable(engaged.dataset.adjustId ?? "");
          if (adjust) {
            adjust(direction === "left" ? -1 : 1);
            return;
          }
        }
        // Haut/bas quitte le réglage et repart naviguer dans la foulée :
        // demander un appui sur B d'abord ferait deux gestes là où
        // l'intention est déjà sans ambiguïté.
        disengage();
      }

      // Rien sous le curseur : la direction ne dit rien d'où partir. Elle
      // prenait le premier bouton du document — « Aller au menu principal »,
      // dans la barre système — et, pendant la lecture d'une question, le
      // curseur y restait : arrivées, les propositions ne le reprenaient plus.
      // On entre donc par le contenu, comme la reprise ; s'il n'offre encore
      // rien, on ne fait rien, et la cible posée d'office le reste (audit
      // d'accessibilité du 20 novembre 2026).
      if (!current) {
        const contenu = modaleOuverte() ?? document.getElementById(CONTENU_ID);
        const depart = departSansCurseur(
          entreeParDefaut(),
          contenu ? focalisablesDans(contenu).length === 0 : true,
          getFocusableElements()[0] ?? null,
        );
        if (depart) {
          entreeAutoRef.current = depart;
          depart.focus();
        }
        return;
      }

      // La personne prend la main : le curseur n'est plus « posé par défaut ».
      entreeAutoRef.current = null;
      const cible = findNextFocusTarget(current, direction);
      if ((direction === "up" || direction === "down") && defilerAuBesoin(current, cible, direction)) return;
      cible?.focus();
    }

    /**
     * LE CLAVIER, PARTOUT DANS LE JEU : les flèches comme la croix, Retour
     * comme B, et Entrée qui pose le curseur quand rien ne l'a
     * (lib/gamepad/clavier.ts). La royale seule s'y jouait (27 octobre 2026) ;
     * le reste du jeu depuis le 11 décembre 2026, à la demande de Pierre — les
     * menus, le Multijoueur et l'Entraînement n'avaient que la tabulation.
     *
     * Sauf sur une page qu'on lit (`data-clavier-lecture` : l'accueil public,
     * les questions, les mentions…) : les flèches y font défiler, comme
     * partout sur le Web. Les crans gardent les leurs (`groupe`).
     */
    function auClavier(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (document.querySelector("[data-clavier-lecture]")) return;
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const action = actionDuClavier(e.key, {
        saisie:
          !!active &&
          (active.isContentEditable ||
            active.matches('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select')),
        groupe: !!active?.closest('[role="radiogroup"], [role="slider"], [role="tablist"], [role="listbox"], [role="menu"], [role="spinbutton"]'),
        rienAuCurseur: !active || active === document.body || active.tagName === "MAIN",
      });
      if (!action) return;
      e.preventDefault();
      if (action.quoi === "deplacer") moveFocus(action.direction);
      else if (action.quoi === "entrer") entreeParDefaut()?.focus();
      else {
        if (engagedRef.current) disengage();
        window.dispatchEvent(new Event(modaleOuverte() ? "duel:fermer" : "duel:back"));
      }
    }
    window.addEventListener("keydown", auClavier);

    function tick(gp: Gamepad, agit: boolean) {
      const now = performance.now();
      // Mis à jour même sans la main : sans ça, cinq minutes passées dans un
      // autre jeu se liraient au retour comme une manette débranchée.
      lastSeenAtRef.current = now;

      // Mapping standard : 9 est Start (Options sur PlayStation, Menu sur Xbox),
      // 3 est Y (Triangle), 4 et 5 sont les gâchettes hautes LB et RB.
      const appuis = {
        a: !!gp.buttons[0]?.pressed,
        b: !!gp.buttons[1]?.pressed,
        start: !!gp.buttons[9]?.pressed,
        y: !!gp.buttons[3]?.pressed,
        lb: !!gp.buttons[4]?.pressed,
        rb: !!gp.buttons[5]?.pressed,
      };
      const fronts = frontsMontants(appuisPrecedentsRef.current, appuis, agit);
      // Le repère suit dans tous les cas : une touche tenue pendant l'absence
      // est déjà connue enfoncée au retour, donc elle ne déclenche rien.
      appuisPrecedentsRef.current = appuis;

      if (!agit) {
        // Une direction tenue ailleurs ne doit pas non plus se répéter au
        // retour : on repart d'une page blanche côté navigation.
        lastDirectionRef.current = null;
        nextRepeatAtRef.current = 0;
        return;
      }

      const direction = lireDirection(gp);

      // N'importe quel geste allume le mode manette, et pas seulement les
      // touches dont le jeu se sert : appuyer sur X ou pousser une gâchette
      // ne produisait rien, et la manette paraissait morte alors qu'elle
      // était bien lue.
      if (!activeRef.current && aUneActivite(gp)) {
        activeRef.current = true;
        onStatusChangeRef.current?.(true);
      }

      // A page just loaded, or a conditional block just swapped its
      // subtree out from under the focused element — either way, nothing
      // is highlighted. Reclaim it immediately rather than waiting for the
      // next direction press to fall back to the first candidate.
      if (activeRef.current) {
        const current = document.activeElement;
        // La cible d'entrée peut arriver après coup : pendant le décompte, les
        // propositions sont désactivées, et le curseur se serait posé sur le
        // premier lien venu. Tant que la personne n'a pas bougé elle-même, on
        // laisse la vraie cible reprendre la main quand elle devient
        // atteignable.
        const mieux = current === entreeAutoRef.current ? entreeParDefaut() : null;
        if (doitReprendreEntree(current as HTMLElement | null, entreeAutoRef.current, mieux)) {
          entreeAutoRef.current = mieux;
          mieux?.focus();
        }
        // Le repère <main> compte comme « rien de focalisé » : c'est là que le
        // changement d'écran pose le focus pour les lecteurs d'écran (voir
        // components/ui/route-announcer.tsx), et s'en contenter laisserait la
        // manette sans curseur visible à chaque arrivée.
        // Une fenêtre vient de s'ouvrir sans prendre le curseur : il est resté
        // derrière le voile, sur le bouton qui l'a ouverte. On l'y fait entrer.
        const modale = modaleOuverte();
        const horsDeLaModale = !!modale && !modale.contains(current);
        if (horsDeLaModale || !current || current === document.body || (current as HTMLElement).tagName === "MAIN") {
          const entree = entreeParDefaut();
          if (entree) {
            entreeAutoRef.current = entree;
            entree.focus();
          }
        }
      }

      if (direction) {
        const isNewDirection = direction !== lastDirectionRef.current;
        if (isNewDirection || now >= nextRepeatAtRef.current) {
          moveFocus(direction);
          nextRepeatAtRef.current = now + (isNewDirection ? REPEAT_DELAY_MS : REPEAT_RATE_MS);
        }
        lastDirectionRef.current = direction;
      } else {
        lastDirectionRef.current = null;
        nextRepeatAtRef.current = 0;
      }

      // Le focus a pu partir ailleurs à la souris ou au clavier : le réglage
      // ne survit pas à un contrôle qu'on ne regarde plus.
      if (engagedRef.current && engagedRef.current !== document.activeElement) disengage();

      // Edge-triggered: a press fires once, not every frame it's held.
      if (fronts.a) {
        const current = document.activeElement as HTMLElement | null;
        if (engagedRef.current) disengage();
        else if (current?.dataset.adjustId) engage(current);
        // Un bouton peut demander que A valide l'écran plutôt que de le
        // cliquer : au projecteur, « Question suivante » coupe la carte à la
        // souris, mais le curseur s'y pose d'office — A doit y dérouler la
        // carte temps par temps, comme l'espace, et n'en passer qu'au bout.
        else if (current?.hasAttribute("data-gamepad-valider")) window.dispatchEvent(new Event("duel:valider"));
        else if (current && current !== document.body) current.click();
        // Rien sous le curseur : la croix vaut alors validation de l'écran,
        // annoncée comme le retour l'est sur B. Le projecteur s'en sert pour
        // enchaîner ses temps sans qu'on ait à viser un bouton.
        else window.dispatchEvent(new Event("duel:valider"));
      }

      if (fronts.b) {
        // B sort d'abord du réglage : revenir en arrière depuis un curseur
        // qu'on est en train de bouger n'est jamais ce qu'on voulait.
        //
        // Sinon c'est le retour — annoncé par un événement plutôt qu'exécuté
        // ici. history.back() suivait l'historique du navigateur, qui n'est
        // pas celui du jeu : après une redirection de connexion ou une arrivée
        // par lien direct, il sortait de l'app. La barre système sait, elle,
        // de quel écran on vient (voir lib/nav/routes.ts), et à la manette le
        // retour doit rester une pression, jamais une cible à atteindre.
        //
        // Une fenêtre ouverte se referme d'abord, comme sur toute console :
        // le retour de l'écran du dessous changeait de page — ou, en partie,
        // ouvrait « Quitter la partie ? » par-dessus la fenêtre.
        if (engagedRef.current) disengage();
        else window.dispatchEvent(new Event(modaleOuverte() ? "duel:fermer" : "duel:back"));
      }

      // Start ouvre le menu de pause, comme dans n'importe quel jeu : options,
      // son et sortie sans avoir à retrouver le bouton propre à l'écran. Une
      // fenêtre peut le prendre pour elle (`data-gamepad-start`) : dans
      // l'atelier des figures, Start garde la figure.
      if (fronts.start) {
        if (engagedRef.current) disengage();
        window.dispatchEvent(new Event(modaleOuverte()?.hasAttribute("data-gamepad-start") ? "duel:garder" : "duel:pause"));
      }

      // Y, LB et RB ne font rien d'eux-mêmes : ils s'annoncent, et l'écran
      // qui en a l'usage les écoute — l'atelier des figures.
      if (fronts.y) window.dispatchEvent(new Event("duel:y"));
      if (fronts.lb) window.dispatchEvent(new Event("duel:lb"));
      if (fronts.rb) window.dispatchEvent(new Event("duel:rb"));
    }

    function loop() {
      // Le tableau est à trous, et une manette débranchée y laisse parfois une
      // entrée marquée non connectée : les deux se retirent ici.
      const pads = navigator.getGamepads().filter((g): g is Gamepad => g !== null && g.connected);
      const index = choisirManette(pads, choisieRef.current);
      const gp = index === null ? undefined : pads.find((g) => g.index === index);
      choisieRef.current = index;
      // `hasFocus` plutôt que la seule visibilité : c'est lui qui tombe quand
      // une autre application prend le dessus, la fenêtre restant à l'écran.
      const agit = doitAgir({ focus: document.hasFocus(), visible: document.visibilityState === "visible" });
      if (gp) {
        tick(gp, agit);
      } else if (activeRef.current && performance.now() - lastSeenAtRef.current > DISCONNECT_DEBOUNCE_MS) {
        activeRef.current = false;
        onStatusChangeRef.current?.(false);
      }
      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);

    // Ces écouteurs ne gardent rien : ils réveillent. Voir le commentaire du
    // hook — sous Firefox, un document qui n'écoute pas ces événements ne voit
    // jamais de manette, quel que soit le nombre d'appels à getGamepads().
    function branchee() {
      lastSeenAtRef.current = performance.now();
      choisieRef.current = null;
    }
    function debranchee() {
      choisieRef.current = null;
    }
    window.addEventListener("gamepadconnected", branchee);
    window.addEventListener("gamepaddisconnected", debranchee);

    /**
     * Une lecture depuis un vrai geste de la personne qui joue.
     *
     * La boucle interroge l'API soixante fois par seconde, mais toujours
     * depuis une image d'animation — une pile d'appels sans activation
     * utilisateur. Certains navigateurs réservent l'accès aux périphériques
     * aux appels qui en descendent. Le résultat est ignoré : c'est l'appel
     * lui-même, et son contexte, qui comptent.
     */
    function auPremierGeste() {
      navigator.getGamepads?.();
      branchee();
    }
    window.addEventListener("pointerdown", auPremierGeste);
    window.addEventListener("keydown", auPremierGeste);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("gamepadconnected", branchee);
      window.removeEventListener("gamepaddisconnected", debranchee);
      window.removeEventListener("pointerdown", auPremierGeste);
      window.removeEventListener("keydown", auPremierGeste);
      window.removeEventListener("keydown", auClavier);
      disengage();
    };
  }, []);
}
