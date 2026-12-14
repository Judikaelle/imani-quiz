"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { quitterPartieAction } from "@/app/multi/actions";
import { quitterPartieMatchAction } from "@/app/multi/match/actions";
import { MenuDesLangues } from "@/components/i18n/menu-des-langues";
import { BoutonDeFigure } from "@/components/figure/bouton-de-figure";
import { IconBack, IconCompress, IconExpand, IconGear, IconHome, IconVolume } from "@/components/ui/icons";
import { OUVRIR_LES_OPTIONS } from "@/components/ui/pause-menu";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { readMaster, useMasterVolume, writeMaster } from "@/lib/audio";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";
import { useConsequenceDuDepart, usePartieEnCours } from "@/lib/nav/partie";
import { abandonTargetOf, boutonsDeNavigation, demandeConfirmation, estAdministration, parentOf } from "@/lib/nav/routes";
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
 *
 * Entre les deux coins du haut, la bande libre accueille la pile des
 * stickers détachés (components/stickers/planche.tsx) : la barre la mesure
 * et la publie sur la racine, `--barre-gauche` et `--barre-droite`, en
 * pixels depuis chaque bord.
 */
const BOUTON =
  "flex size-10 items-center justify-center rounded-xl border-[3px] border-border bg-card text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground";

const VOLUME_STEP = 0.1;

/**
 * D'où l'adresse dit qu'on vient — `?depuis=historique` —, lu dans la barre
 * d'adresse plutôt que par useSearchParams : la barre vit dans la mise en page
 * racine, où ce dernier demanderait une frontière Suspense autour de tout.
 */
function useDepuis(): string | null {
  return useSyncExternalStore(
    (rappel) => {
      window.addEventListener("popstate", rappel);
      return () => window.removeEventListener("popstate", rappel);
    },
    () => new URLSearchParams(window.location.search).get("depuis"),
    () => null,
  );
}

export function SystemBar() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  // L'adresse dit qu'on est sur l'écran d'une partie ; seul l'état dit qu'elle
  // tourne encore. Le tableau des résultats vit à la même adresse que la
  // question précédente.
  const partieEnCours = usePartieEnCours();
  const consequence = useConsequenceDuDepart();
  const enPartie = demandeConfirmation(pathname, partieEnCours);
  const depuis = useDepuis();
  const boutons = boutonsDeNavigation(pathname, partieEnCours, depuis);
  // L'écran d'où l'on vient, indépendamment des boutons affichés : c'est aussi
  // la destination de B à la manette et du « Quitter la partie » du menu de
  // pause, qui doivent fonctionner même quand le retour n'est pas montré.
  const parent = parentOf(pathname, depuis);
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
  const coinGauche = useRef<HTMLElement>(null);
  const coinDroit = useRef<HTMLDivElement>(null);
  // Le niveau d'avant la coupure, pour que rétablir le son rende celui qu'on
  // avait choisi et non une valeur arbitraire.
  const avantCoupure = useRef(master > 0 ? master : 0.7);
  useEffect(() => {
    if (master > 0) avantCoupure.current = master;
  }, [master]);

  /**
   * L'abandon effectif, déduit de l'adresse.
   *
   * La confirmation annonce ce que le départ coûte aux autres : il faut donc
   * que le serveur le sache. Partir sans le lui dire laissait les autres
   * attendre devant un salon que plus personne ne regardait.
   */
  const abandonner = useCallback(async (): Promise<void> => {
    const cible = abandonTargetOf(pathname);
    if (!cible) return;
    if (cible.kind === "multi-match") await quitterPartieMatchAction(cible.id);
    else await quitterPartieAction(cible.id);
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

  // La bande libre entre les deux coins, pour la pile des stickers. Remesurée
  // quand un coin change de largeur — le retour qui apparaît, un bouton de
  // plus — et quand la fenêtre change.
  const avecRetour = retour !== null;
  const avecMenu = boutons?.menu ?? false;
  useLayoutEffect(() => {
    const racine = document.documentElement;
    const mesurer = () => {
      const largeur = racine.clientWidth;
      const gauche = coinGauche.current?.getBoundingClientRect();
      const droite = coinDroit.current?.getBoundingClientRect();
      racine.style.setProperty("--barre-gauche", `${Math.round((gauche ? gauche.right : 16) + 8)}px`);
      racine.style.setProperty("--barre-droite", `${Math.round((droite ? largeur - droite.left : 16) + 8)}px`);
    };
    mesurer();
    // À l'image suivante : la pile observe la bande que cette mesure redimensionne,
    // et deux observateurs qui se relancent dans la même image font lever au
    // navigateur une « ResizeObserver loop » — que le journal des erreurs recueille.
    let image = 0;
    const plusTard = () => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(mesurer);
    };
    const observateur = new ResizeObserver(plusTard);
    if (coinGauche.current) observateur.observe(coinGauche.current);
    if (coinDroit.current) observateur.observe(coinDroit.current);
    window.addEventListener("resize", plusTard);
    return () => {
      cancelAnimationFrame(image);
      observateur.disconnect();
      window.removeEventListener("resize", plusTard);
    };
  }, [avecMenu, avecRetour]);

  // L'administration a sa barre latérale : ni coins, ni langue.
  if (estAdministration(pathname)) return null;

  return (
    <>
      {/* Le menu d'abord, le retour à sa droite : le premier est le point de
          repère, le second n'existe qu'au deuxième cran. Pendant une partie le
          retour disparaît — on ne recule pas d'un clic distrait — mais le menu
          reste, et demande confirmation. */}
      {boutons && (
        <nav ref={coinGauche} aria-label={t.barre.navigation} className="fixed left-4 top-4 z-50 flex gap-2">
          {boutons.menu && (
            <button type="button" onClick={() => aller("/")} className={BOUTON} title={t.barre.menuPrincipal} aria-label={t.barre.allerAuMenu}>
              <IconHome />
            </button>
          )}
          {retour && (
            <button
              type="button"
              onClick={() => aller(retour.href)}
              className={BOUTON}
              title={t.barre.retourTitre(t.nav.destinations[retour.cle])}
              aria-label={t.barre.retourAria(t.nav.destinations[retour.cle])}
            >
              <IconBack />
            </button>
          )}
        </nav>
      )}

      <div ref={coinDroit} role="group" aria-label={t.barre.reglages} className="fixed right-4 top-4 z-50 flex items-center gap-2">
        {/* Ma figure, qui ouvre l'atelier — hors partie et hors salon, qui a
            son propre bouton. */}
        <BoutonDeFigure className={BOUTON} visible={!enPartie} />
        {/* Le cadre a la hauteur de ses voisins, et ce sont ses deux objets
            qui portent la cible (audit du 20 novembre 2026) : le bouton
            n'était que son icône de 18 px, et le curseur une bande de 6 px,
            dans un rembourrage qui ne réagissait pas au clic. Le bouton
            déborde donc sur la bordure du cadre pour faire 40 × 40, comme
            le plein écran et les options. */}
        <div className="flex h-10 items-center rounded-xl border-[3px] border-border bg-card pr-3">
          <button
            type="button"
            onClick={() => writeMaster(master > 0 ? 0 : avantCoupure.current)}
            className="-my-[3px] -ml-[3px] grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:text-foreground"
            title={master > 0 ? t.barre.couperLeSon : t.barre.retablirLeSon}
            aria-label={master > 0 ? t.barre.couperLeSon : t.barre.retablirLeSon}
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
            aria-label={t.barre.volume}
            title={t.barre.volumeEnPourcent(Math.round(master * 100))}
            className="h-8 w-20 cursor-pointer"
            style={{ accentColor: "var(--candy-gold)" }}
          />
        </div>

        {/* De droite à gauche : plein écran au coin, puis les options, puis
            le son — Tony, le 9 décembre 2026. Le drapeau a quitté ce coin
            pour celui d'en bas à gauche, plus bas.

            Les options, d'un clic, sur tous les écrans — Pierre, le 1er
            novembre 2026 : elles n'étaient atteignables que par la pause
            (Échap, Start) ou depuis le menu principal. Elles s'ouvrent dans
            la même fenêtre que la pause (components/ui/pause-menu.tsx). */}
        {!pathname.startsWith("/login") && (
          <button
            type="button"
            data-ouvrir-options=""
            onClick={() => window.dispatchEvent(new Event(OUVRIR_LES_OPTIONS))}
            className={BOUTON}
            title={t.barre.options}
            aria-label={t.barre.ouvrirLesOptions}
          >
            <IconGear />
          </button>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-pressed={fullscreen}
          className={BOUTON}
          title={fullscreen ? t.barre.quitterLePleinEcran : t.barre.passerEnPleinEcran}
          aria-label={fullscreen ? t.barre.quitterLePleinEcran : t.barre.passerEnPleinEcran}
          style={fullscreen ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)" } : undefined}
        >
          {fullscreen ? <IconCompress /> : <IconExpand />}
        </button>
      </div>

      {/* La langue, seule dans le coin d'en bas à gauche : elle se choisit
          une fois, et n'a rien à faire entre le son et les options. Son menu
          s'ouvre vers le haut. */}
      <div className="fixed bottom-4 left-4 z-50">
        <MenuDesLangues className={BOUTON} versLeHaut />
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
            <p id="titre-abandon" className="candy-title mb-2 text-3xl">{t.barre.quitterLaPartie}</p>
            <p className="mb-7 text-sm text-muted-foreground">
              {/* L'écran de jeu sait mieux que l'adresse ce que coûte le
                  départ — un hôte qui ferme son salon, un dernier adversaire
                  qui arrête la partie. À défaut, ce que l'adresse en dit. */}
              {consequence ?? t.barre.consequenceParDefaut}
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
                className="candy-btn px-6 py-3 text-base text-[var(--candy-ink)]"
                style={{ background: "var(--candy-lose)", borderColor: "var(--candy-p2-deep)" }}
              >
                {t.barre.quitter}
              </button>
              {/* Le choix sûr a le focus ET la cible de la manette. Sans la
                  seconde, la manette entrait par le premier bouton —
                  « Quitter » —, et le A que cette fenêtre devait absorber
                  abandonnait la partie (audit du 14 novembre 2026). */}
              <button
                type="button"
                autoFocus
                data-gamepad-default=""
                onClick={() => setAConfirmer(null)}
                className="candy-btn bg-card px-6 py-3 text-base"
              >
                {t.barre.continuer}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
