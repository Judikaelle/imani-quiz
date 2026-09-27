import type { ReactNode } from "react";
import Link from "next/link";
import { plafondDe } from "@/lib/multi/regles";
import { NAV_FORWARD } from "@/lib/nav/transition";

/**
 * Une entrée de menu : la même tuile, sur le menu principal comme sur Jouer.
 *
 * `teinte` dit si l'entrée est colorée — les modes de jeu le sont, les écrans
 * de service restent sur la couleur des cartes. Le texte suit : blanc sur un
 * fond franc, la couleur du texte ailleurs.
 */
export interface EntreeMenu {
  href: string;
  icon: string;
  label: string;
  /**
   * Le mot posé à droite, quand il en faut un.
   *
   * Facultatif : sur l'accueil, les entrées n'en portent plus — « Options »,
   * « Statistiques » ou « Mes erreurs » se comprennent seuls, et cinq
   * sous-titres alignés à droite se lisaient comme une colonne à parcourir
   * alors qu'il n'y a rien à y choisir. Il reste là où il dit quelque chose
   * qu'on ne devine pas : le numéro de version des Nouveautés, et ce que
   * proposent les modes sur Jouer.
   */
  aside?: string;
  background: string;
  border: string;
  teinte?: boolean;
  /** Un signe posé après le libellé — la pastille des nouveautés, par exemple. */
  marque?: ReactNode;
}

/**
 * La liste verticale du menu, écrite une seule fois.
 *
 * Deux écrans la rendent désormais, et la dupliquer ferait diverger deux
 * détails qui comptent : le décalage d'animation d'une tuile à l'autre, et
 * surtout `data-gamepad-default` sur la première — sans lui, la manette pose
 * son curseur sur le premier bouton du document, qui est celui du volume.
 */
export function ListeDuMenu({ entrees, etiquette }: { entrees: EntreeMenu[]; etiquette: string }) {
  return (
    <nav aria-label={etiquette} className="flex flex-col gap-3.5">
      {entrees.map((entree, i) => (
        <Link
          key={entree.href}
          href={entree.href}
          data-gamepad-default={i === 0 ? "" : undefined}
          transitionTypes={[NAV_FORWARD]}
          className="ui-arrivee candy-btn flex items-center gap-4 px-7 py-5 text-xl"
          style={{
            background: entree.background,
            borderColor: entree.border,
            color: entree.teinte ? "#fff" : "var(--foreground)",
            animationDelay: `${120 + i * 90}ms`,
          }}
        >
          <span className="text-2xl leading-none">{entree.icon}</span>
          <span className="font-black">
            {entree.label}
            {entree.marque}
          </span>
          {entree.aside && <span className="ml-auto text-[0.7rem] font-bold opacity-70">{entree.aside}</span>}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Les modes de jeu, tels que l'écran Jouer les propose.
 *
 * Le Duel en est sorti : on joue à deux dans le Multijoueur, et ses Playoffs
 * sont devenus un format de sa configuration plutôt qu'une tuile de plus.
 * Quatre entrées pour deux façons de jouer se lisaient comme quatre choix à
 * peser, là où deux d'entre eux n'étaient qu'un réglage de l'autre.
 *
 * `/duel` et `/duel/match` restent servis et joignables par adresse directe —
 * `npm run e2e:duel` rejoue leurs parcours tels quels — mais rien n'y mène
 * plus depuis le jeu.
 *
 * Le Battle Royale s'insère ENTRE le Multijoueur et l'Entraînement — pas en
 * tête. `data-gamepad-default` va sur la première entrée (voir ci-dessous),
 * et c'est elle que la manette éclaire en arrivant sur Jouer : y ajouter le
 * Battle Royale en tête aurait déplacé ce curseur du Multijoueur vers un mode
 * que personne n'a demandé d'éclairer en premier.
 *
 * L'ORDRE EST PORTEUR : `data-gamepad-default` va sur la première entrée
 * (voir ListeDuMenu), et c'est elle que la manette éclaire en arrivant.
 */
export const MODES_DE_JEU: EntreeMenu[] = [
  { href: "/multi", icon: "🎉", label: "Multijoueur", aside: "de 2 à 8", background: "var(--candy-p2)", border: "var(--candy-p2-deep)", teinte: true },
  {
    href: "/royale",
    icon: "👑",
    label: "Battle Royale",
    aside: `jusqu’à ${plafondDe("royale")}`,
    background: "var(--candy-lose)",
    border: "color-mix(in srgb, var(--candy-lose) 65%, black)",
    teinte: true,
  },
  { href: "/solo", icon: "🎯", label: "Entraînement", aside: "seul, à ton rythme", background: "var(--candy-win)", border: "var(--candy-win-deep)", teinte: true },
];
