"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { OptionsPanel } from "@/components/quiz/options/panneau";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { setPauseOuverte, useChronoArretable, usePartieEnCours, useSalon } from "@/lib/nav/partie";
import { autreFenetreOuverte } from "@/lib/a11y/fenetres";
import { echapPourLaPause, legendeDePause } from "@/lib/nav/pause";
import { demandeConfirmation, estAdministration } from "@/lib/nav/routes";
import { NAV_BACK } from "@/lib/nav/transition";
import { IconClose } from "@/components/ui/icons";

/**
 * L'événement qui ouvre les options sans passer par la pause : la roue
 * crantée de la barre système (components/ui/system-bar.tsx) le lance.
 */
export const OUVRIR_LES_OPTIONS = "duel:options";

/**
 * Le menu de pause, ouvert par Start à la manette ou par Échap au clavier.
 *
 * C'est la convention de tous les jeux, et elle répond à un vrai besoin :
 * atteindre les options ou quitter sans avoir à retrouver le bouton
 * correspondant à l'écran où l'on se trouve — ni à en sortir.
 *
 * À plusieurs, il ne met pas la partie en pause : le chrono est arbitré par
 * le serveur et les autres continuent de jouer. Le dire franchement vaut
 * mieux que laisser croire à une pause qui n'existe pas. À l'Entraînement,
 * si : personne n'est en face, et l'écran arrête son chrono tant que le menu
 * est ouvert (`setPauseOuverte`, pauseSolo).
 *
 * LES OPTIONS S'OUVRENT ICI MÊME, et non plus sur leur page : le lien quittait
 * l'écran, donc la partie — on allait baisser la musique et on en sortait.
 * Elles prennent la place du menu dans la même fenêtre, sans la rubrique du
 * compte (voir OptionsPanel) ; Échap ou B y reviennent au menu. Le volume
 * général et les Nouveautés en sont partis, le 14 octobre 2026 : le premier
 * est déjà dans la barre système, les secondes au menu principal.
 */
export function PauseMenu() {
  const t = useT();
  const [ouvert, setOuvert] = useState(false);
  const [vue, setVue] = useState<"menu" | "options">("menu");
  // Ouvertes par la roue crantée, les options n'ont pas de menu derrière
  // elles : en sortir les referme, au lieu de revenir à une pause qu'on n'a
  // pas demandée.
  const [direct, setDirect] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const enPartie = demandeConfirmation(pathname, usePartieEnCours());
  const salon = useSalon();
  const chronoArrete = useChronoArretable();
  /** Le voile de la pause : ouverte, elle est elle-même une fenêtre, et ne doit pas s'y voir. */
  const voile = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fermer = () => {
      setOuvert(false);
      setVue("menu");
      setDirect(false);
    };
    // Ne s'ouvre pas par-dessus une autre fenêtre — le tuto, la confirmation
    // d'abandon, « Tes signalements » : Échap ou Start y voulaient la
    // refermer, pas empiler la pause. Les `<dialog>` natifs comptent aussi,
    // eux qui ne portent pas `aria-modal` (lib/a11y/fenetres.ts). Ouverte, la
    // pause est elle-même une fenêtre : elle ne se compte pas.
    const bascule = () => {
      const autre = autreFenetreOuverte(document, voile.current);
      setOuvert((v) => !v && !autre);
      setVue("menu");
      setDirect(false);
    };
    const options = () => {
      setOuvert(true);
      setVue("options");
      setDirect(true);
    };
    // Dans les options, Échap et B reviennent au menu ; Start, lui, referme
    // tout, comme il l'a ouvert.
    const auClavier = (e: KeyboardEvent) => {
      // Ni un Échap déjà pris — le menu des emotes s'en referme —, ni celui
      // d'une autre fenêtre : un `preventDefault` ici empêchait le `<dialog>`
      // natif de se refermer.
      if (!echapPourLaPause(e, autreFenetreOuverte(document, voile.current))) return;
      e.preventDefault();
      if (vue === "options" && !direct) setVue("menu");
      else if (vue === "options") fermer();
      else bascule();
    };
    const retour = () => {
      if (vue === "options" && !direct) setVue("menu");
      else fermer();
    };
    window.addEventListener("duel:pause", bascule);
    window.addEventListener("duel:fermer", retour);
    window.addEventListener(OUVRIR_LES_OPTIONS, options);
    window.addEventListener("keydown", auClavier);
    return () => {
      window.removeEventListener("duel:pause", bascule);
      window.removeEventListener("duel:fermer", retour);
      window.removeEventListener(OUVRIR_LES_OPTIONS, options);
      window.removeEventListener("keydown", auClavier);
    };
  }, [vue, direct]);

  // Un changement d'écran referme le menu : le garder ouvert par-dessus la
  // page d'arrivée n'a aucun sens. Ajusté pendant le rendu et non dans un
  // effet — c'est le motif que React prévoit pour dériver un état d'une
  // valeur qui change, et le seul que la configuration eslint accepte.
  // `aria-modal` promet que rien n'existe derrière : le piège tient la
  // promesse, et rend le focus d'où il venait en se refermant.
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, ouvert);

  // L'écran de jeu l'apprend : l'Entraînement arrête son chrono tant que le
  // menu couvre la question. Les options ouvertes par la roue crantée
  // comptent aussi — c'est la même fenêtre, par-dessus la même question.
  // Ni sur la connexion, ni dans l'administration, qui n'a pas d'options de jeu à régler.
  const horsDuJeu = pathname.startsWith("/login") || estAdministration(pathname);
  const affiche = ouvert && !horsDuJeu;
  useEffect(() => {
    setPauseOuverte(affiche);
    return () => setPauseOuverte(false);
  }, [affiche]);

  const [dernierChemin, setDernierChemin] = useState(pathname);
  if (dernierChemin !== pathname) {
    setDernierChemin(pathname);
    setOuvert(false);
    setVue("menu");
    setDirect(false);
  }
  // Un clic à côté de la fenêtre la referme — s'il y a commencé : un glisser
  // parti d'un réglage et relâché dehors ne referme rien.
  const appuiACote = useRef(false);

  // En entrant dans les options, le curseur se pose sur la rubrique ouverte ;
  // en en revenant, sur « Options » — et non sur « Reprendre », qui
  // refermerait tout au premier A.
  const boutonOptions = useRef<HTMLButtonElement>(null);
  const dejaOuvertes = useRef(false);
  useEffect(() => {
    if (!ouvert) {
      dejaOuvertes.current = false;
      return;
    }
    if (vue === "options") {
      dejaOuvertes.current = true;
      boite.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    } else if (dejaOuvertes.current) {
      boutonOptions.current?.focus();
    }
  }, [ouvert, vue]);

  // Rien sur l'écran de connexion : ses deux liens y mèneraient vers des
  // pages qu'on n'a pas encore le droit de voir.
  if (!affiche) return null;

  const auMenu = pathname === "/";

  const lien = "candy-btn w-full px-6 py-4 text-lg";

  const fermerTout = () => {
    setOuvert(false);
    setVue("menu");
    setDirect(false);
  };

  return (
    <div
      ref={voile}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-pause"
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-6 py-6"
      onPointerDown={(e) => {
        appuiACote.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && appuiACote.current) fermerTout();
      }}
    >
      {vue === "options" ? (
        <div ref={boite} data-fenetre-options="" className="candy-card flex h-full max-h-[52rem] w-full max-w-4xl flex-col overflow-y-auto p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <p id="titre-pause" className="candy-title mr-auto text-4xl" style={{ color: "var(--candy-gold)" }}>
              {t.pause.options}
            </p>
            {!direct && (
              <button type="button" onClick={() => setVue("menu")} className="candy-btn bg-card px-5 py-2.5 text-sm">
                {t.pause.retour}
              </button>
            )}
            {/* La croix, en haut à droite, comme toute fenêtre qui se referme
                (Pierre, le 1er novembre 2026). */}
            <button
              type="button"
              onClick={fermerTout}
              className="flex size-11 items-center justify-center rounded-xl border-[3px] border-border bg-card text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground"
              aria-label={t.pause.fermerLesOptions}
              title={t.commun.fermer}
            >
              <IconClose size={20} />
            </button>
          </div>
          <OptionsPanel />
        </div>
      ) : (
        <div ref={boite} className="candy-card w-full max-w-sm p-8">
          <p id="titre-pause" className="candy-title mb-1 text-center text-4xl" style={{ color: "var(--candy-gold)" }}>
            {enPartie ? t.pause.pause : t.pause.menu}
          </p>
          <p className="mb-7 text-center text-xs text-muted-foreground">
            {legendeDePause(t.pause.legende, enPartie, salon, chronoArrete)}
          </p>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              // Le focus entre dans la fenêtre, sur ce qui la referme : sans
              // cela il resterait derrière, sur un écran devenu inatteignable.
              autoFocus
              onClick={() => setOuvert(false)}
              className={lien}
              style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)", color: "#fff" }}
            >
              {t.pause.reprendre}
            </button>

            <button ref={boutonOptions} type="button" onClick={() => setVue("options")} className={`${lien} bg-card`}>
              {t.pause.options}
            </button>

            {/* Déjà au menu principal : le bouton n'aurait nulle part où aller. */}
            {!auMenu && (
              <button
                type="button"
                onClick={() => {
                  setOuvert(false);
                  // La barre système porte déjà la confirmation d'abandon : on lui
                  // laisse la main plutôt que de dupliquer la garde ici.
                  if (enPartie) window.dispatchEvent(new Event("duel:back"));
                  else router.push("/", { transitionTypes: [NAV_BACK] });
                }}
                // En rouge en partie, comme le « Quitter » de la confirmation
                // qui suit : c'est un départ qui coûte. Hors partie, revenir au
                // menu ne coûte rien, et garde sa forme discrète.
                className={enPartie ? `${lien} text-[var(--candy-ink)]` : `${lien} bg-transparent text-muted-foreground`}
                style={
                  enPartie
                    ? { background: "var(--candy-lose)", borderColor: "var(--candy-p2-deep)" }
                    : { borderColor: "var(--border)", boxShadow: "none" }
                }
              >
                {enPartie ? t.pause.quitterLaPartie : t.commun.retourAuMenu}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
