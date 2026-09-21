"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconVolume } from "@/components/ui/icons";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { readMaster, useMasterVolume, writeMaster } from "@/lib/audio";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";
import { usePartieEnCours } from "@/lib/nav/partie";
import { demandeConfirmation } from "@/lib/nav/routes";
import { NAV_BACK, NAV_FORWARD } from "@/lib/nav/transition";

/**
 * Le menu de pause, ouvert par Start à la manette ou par Échap au clavier.
 *
 * C'est la convention de tous les jeux, et elle répond à un vrai besoin :
 * atteindre les options, couper le son ou quitter sans avoir à retrouver le
 * bouton correspondant à l'écran où l'on se trouve — ni à en sortir.
 *
 * Il ne met pas la partie en pause pour autant : le chrono est arbitré par le
 * serveur et l'adversaire continue de jouer. Le dire franchement vaut mieux
 * que laisser croire à une pause qui n'existe pas.
 */
export function PauseMenu() {
  const [ouvert, setOuvert] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const master = useMasterVolume();
  const enPartie = demandeConfirmation(pathname, usePartieEnCours());

  useEffect(() => {
    // Ne s'ouvre pas par-dessus une autre fenêtre — le tuto, la confirmation
    // d'abandon : Échap ou Start y voulaient la refermer, pas empiler la pause.
    // Lue avant la mise à jour : ouvert, le menu est lui-même cette fenêtre.
    const bascule = () => {
      const autre = document.querySelector('[aria-modal="true"]');
      setOuvert((v) => !v && !autre);
    };
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); bascule(); }
    };
    // B à la manette : refermer, comme partout où une fenêtre est ouverte.
    const fermer = () => setOuvert(false);
    window.addEventListener("duel:pause", bascule);
    window.addEventListener("duel:fermer", fermer);
    window.addEventListener("keydown", auClavier);
    return () => {
      window.removeEventListener("duel:pause", bascule);
      window.removeEventListener("duel:fermer", fermer);
      window.removeEventListener("keydown", auClavier);
    };
  }, []);

  // Le curseur de volume se règle à la manette comme celui de la barre : sans
  // cet enregistrement, A n'y faisait rien et ◀ ▶ quittaient le curseur.
  const volumeId = useId();
  useEffect(() => registerAdjustable(volumeId, (delta) => writeMaster(readMaster() + delta * 0.1)), [volumeId]);

  // Un changement d'écran referme le menu : le garder ouvert par-dessus la
  // page d'arrivée n'a aucun sens. Ajusté pendant le rendu et non dans un
  // effet — c'est le motif que React prévoit pour dériver un état d'une
  // valeur qui change, et le seul que la configuration eslint accepte.
  // `aria-modal` promet que rien n'existe derrière : le piège tient la
  // promesse, et rend le focus d'où il venait en se refermant.
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, ouvert);

  const [dernierChemin, setDernierChemin] = useState(pathname);
  if (dernierChemin !== pathname) {
    setDernierChemin(pathname);
    setOuvert(false);
  }

  // Rien sur l'écran de connexion : ses deux liens y mèneraient vers des
  // pages qu'on n'a pas encore le droit de voir.
  if (!ouvert || pathname.startsWith("/login")) return null;

  const auMenu = pathname === "/";

  const lien = "candy-btn w-full px-6 py-4 text-lg";

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titre-pause" className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-6">
      <div ref={boite} className="candy-card w-full max-w-sm p-8">
        <p id="titre-pause" className="candy-title mb-1 text-center text-4xl" style={{ color: "var(--candy-gold)" }}>
          {enPartie ? "Pause" : "Menu"}
        </p>
        <p className="mb-7 text-center text-xs text-muted-foreground">
          {enPartie ? "Le chrono continue de tourner — l'arbitrage est côté serveur." : "Start ou Échap pour refermer."}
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
            Reprendre
          </button>

          <div className="candy-panel flex items-center gap-3 px-5 py-3">
            <button
              type="button"
              onClick={() => writeMaster(master > 0 ? 0 : 0.7)}
              aria-label={master > 0 ? "Couper le son" : "Rétablir le son"}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <IconVolume level={master} size={22} />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={master}
              onChange={(e) => writeMaster(Number(e.target.value))}
              aria-label="Volume général"
              data-adjust-id={volumeId}
              className="h-1.5 flex-1 cursor-pointer"
              style={{ accentColor: "var(--candy-gold)" }}
            />
            <span className="w-10 text-right text-xs font-black tabular-nums text-muted-foreground">
              {Math.round(master * 100)}&nbsp;%
            </span>
          </div>

          <Link href="/options" transitionTypes={[NAV_FORWARD]} className={`${lien} bg-card text-center`}>
            Options
          </Link>
          <Link href="/nouveautes" transitionTypes={[NAV_FORWARD]} className={`${lien} bg-card text-center`}>
            Nouveautés
          </Link>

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
            className={`${lien} bg-transparent text-muted-foreground`}
            style={{ borderColor: "var(--border)", boxShadow: "none" }}
          >
            {enPartie ? "Quitter la partie" : "Retour au menu"}
          </button>
          )}
        </div>
      </div>
    </div>
  );
}
