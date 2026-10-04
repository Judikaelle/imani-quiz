"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { abandonDuelAction } from "@/app/duel/actions";
import { abandonDuelMatchAction } from "@/app/duel/match/actions";
import { quitterPartieAction } from "@/app/multi/actions";
import { quitterPartieMatchAction } from "@/app/multi/match/actions";
import { IconBack, IconCompress, IconExpand, IconHome, IconVolume } from "@/components/ui/icons";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { readMaster, useMasterVolume, writeMaster } from "@/lib/audio";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";
import { useConsequenceDuDepart, usePartieEnCours } from "@/lib/nav/partie";
import { abandonTargetOf, boutonsDeNavigation, demandeConfirmation, parentOf } from "@/lib/nav/routes";
import { NAV_BACK } from "@/lib/nav/transition";
import { toggleFullscreen, useIsFullscreen } from "@/lib/fullscreen";

/**
 * La barre système, aux quatre coins de l'écran.
 *
 * Les coins portent ce qui appartient à l'application — revenir, rentrer,
 * régler le son, passer en plein écran — et le centre reste au jeu. Toujours
 * aux mêmes endroits, quel que soit l'écran : c'est ce qui permet d'y aller
 * sans regarder.
 *
 * Le retour remplace les liens « ← Menu » que chaque page posait à sa façon,
 * avec un libellé et une position qui changeaient d'un écran à l'autre.
 */
const BOUTON =
  "flex size-10 items-center justify-center rounded-xl border-[3px] border-border bg-card text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground";

const VOLUME_STEP = 0.1;

export function SystemBar() {
  const pathname = usePathname();
  const router = useRouter();
  // L'adresse dit qu'on est sur l'écran d'une partie ; seul l'état dit qu'elle
  // tourne encore. Le tableau des résultats vit à la même adresse que la
  // question précédente.
  const partieEnCours = usePartieEnCours();
  const consequence = useConsequenceDuDepart();
  const enPartie = demandeConfirmation(pathname, partieEnCours);
  const boutons = boutonsDeNavigation(pathname, partieEnCours);
  // L'écran d'où l'on vient, indépendamment des boutons affichés : c'est aussi
  // la destination de B à la manette et du « Quitter la partie » du menu de
  // pause, qui doivent fonctionner même quand le retour n'est pas montré.
  const parent = parentOf(pathname);
  // Extrait du rendu : TypeScript ne suit pas le rétrécissement d'un champ
  // à travers une expression JSX.
  const retour = boutons?.retour ?? null;
  const master = useMasterVolume();
  const fullscreen = useIsFullscreen();
  const [aConfirmer, setAConfirmer] = useState<string | null>(null);
  // La confirmation promet, par `aria-modal`, que rien n'existe derrière elle :
  // un Tab en sortait pourtant vers les propositions de la question, qu'on ne
  // voit pas, et la refermer laissait le focus sur <body>. Même piège que le
  // menu de pause.
  const confirmation = useRef<HTMLDivElement>(null);
  usePiegeAFocus(confirmation, aConfirmer !== null);
  const adjustId = useId();
  // Le niveau d'avant la coupure, pour que rétablir le son rende celui qu'on
  // avait choisi et non une valeur arbitraire.
  const avantCoupure = useRef(master > 0 ? master : 0.7);
  useEffect(() => {
    if (master > 0) avantCoupure.current = master;
  }, [master]);

  /**
   * L'abandon effectif, déduit de l'adresse.
   *
   * La confirmation annonce que la partie sera abandonnée et l'adversaire
   * averti : il faut donc que ce soit vrai. Partir sans le dire au serveur
   * laissait l'autre attendre devant un salon que plus personne ne regardait.
   */
  const abandonner = useCallback(async (): Promise<void> => {
    const cible = abandonTargetOf(pathname);
    if (!cible) return;
    if (cible.kind === "match") await abandonDuelMatchAction(cible.id);
    else if (cible.kind === "multi-match") await quitterPartieMatchAction(cible.id);
    else if (cible.kind === "multi") await quitterPartieAction(cible.id);
    else await abandonDuelAction(cible.id);
  }, [pathname]);

  // Quitter une salle, c'est abandonner la partie. Ailleurs, demander
  // confirmation serait une friction gratuite.
  const aller = useCallback(
    (href: string) => {
      if (enPartie) setAConfirmer(href);
      else router.push(href, { transitionTypes: [NAV_BACK] });
    },
    [enPartie, router],
  );

  // La manette n'a pas à naviguer jusqu'au bouton : B est le retour, où qu'on
  // soit. Le navigateur émet l'événement, la barre sait où aller.
  useEffect(() => {
    const retour = () => {
      if (parent) aller(parent.href);
    };
    window.addEventListener("duel:back", retour);
    return () => window.removeEventListener("duel:back", retour);
  }, [parent, aller]);

  // B dans la confirmation l'annule — il la redemandait. Échap aussi, qui
  // ouvrait le menu de pause par-dessus.
  useEffect(() => {
    if (!aConfirmer) return;
    const annuler = () => setAConfirmer(null);
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") annuler();
    };
    window.addEventListener("duel:fermer", annuler);
    window.addEventListener("keydown", auClavier);
    return () => {
      window.removeEventListener("duel:fermer", annuler);
      window.removeEventListener("keydown", auClavier);
    };
  }, [aConfirmer]);

  useEffect(
    () => registerAdjustable(adjustId, (delta) => writeMaster(readMaster() + delta * VOLUME_STEP)),
    [adjustId],
  );

  return (
    <>
      {/* Le menu d'abord, le retour à sa droite : le premier est le point de
          repère, le second n'existe qu'au deuxième cran. Pendant une partie le
          retour disparaît — on ne recule pas d'un clic distrait — mais le menu
          reste, et demande confirmation. */}
      {boutons && (
        <nav aria-label="Navigation du jeu" className="fixed left-4 top-4 z-50 flex gap-2">
          {boutons.menu && (
            <button type="button" onClick={() => aller("/")} className={BOUTON} title="Menu principal" aria-label="Aller au menu principal">
              <IconHome />
            </button>
          )}
          {retour && (
            <button
              type="button"
              onClick={() => aller(retour.href)}
              className={BOUTON}
              title={`Retour — ${retour.label}`}
              aria-label={`Retour vers ${retour.label}`}
            >
              <IconBack />
            </button>
          )}
        </nav>
      )}

      <div role="group" aria-label="Réglages" className="fixed right-4 top-4 z-50 flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border-[3px] border-border bg-card px-3 py-1.5">
          <button
            type="button"
            onClick={() => writeMaster(master > 0 ? 0 : avantCoupure.current)}
            className="text-muted-foreground transition-colors hover:text-foreground"
            title={master > 0 ? "Couper le son" : "Rétablir le son"}
            aria-label={master > 0 ? "Couper le son" : "Rétablir le son"}
          >
            <IconVolume level={master} />
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={master}
            onChange={(e) => writeMaster(Number(e.target.value))}
            data-adjust-id={adjustId}
            aria-label="Volume général"
            title={`Volume général : ${Math.round(master * 100)} %`}
            className="h-1.5 w-20 cursor-pointer"
            style={{ accentColor: "var(--candy-gold)" }}
          />
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-pressed={fullscreen}
          className={BOUTON}
          title={fullscreen ? "Quitter le plein écran" : "Passer en plein écran"}
          aria-label={fullscreen ? "Quitter le plein écran" : "Passer en plein écran"}
          style={fullscreen ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)" } : undefined}
        >
          {fullscreen ? <IconCompress /> : <IconExpand />}
        </button>
      </div>

      {aConfirmer && (
        <div
          ref={confirmation}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="titre-abandon"
          className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-6"
        >
          <div className="candy-card max-w-md p-8 text-center">
            <p id="titre-abandon" className="candy-title mb-2 text-3xl">Quitter la partie ?</p>
            <p className="mb-7 text-sm text-muted-foreground">
              {/* L'écran de jeu sait mieux que l'adresse ce que coûte le
                  départ — un hôte qui ferme son salon, un dernier adversaire
                  qui arrête la partie. À défaut, ce que l'adresse en dit. */}
              {consequence ??
                (abandonTargetOf(pathname)?.kind === "multi" || abandonTargetOf(pathname)?.kind === "multi-match"
                  ? "Tu la quittes ; elle continue sans toi."
                  : "Elle sera abandonnée, et ton adversaire en sera averti.")}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  const h = aConfirmer;
                  setAConfirmer(null);
                  // L'abandon d'abord, la navigation ensuite : partir avant
                  // que le serveur l'ait enregistré rend l'écran suivant plus
                  // rapide et l'information fausse.
                  await abandonner();
                  router.push(h, { transitionTypes: [NAV_BACK] });
                }}
                className="candy-btn px-6 py-3 text-base text-white"
                style={{ background: "var(--candy-lose)", borderColor: "var(--candy-p2-deep)" }}
              >
                Quitter
              </button>
              <button type="button" autoFocus onClick={() => setAConfirmer(null)} className="candy-btn bg-card px-6 py-3 text-base">
                Continuer à jouer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
