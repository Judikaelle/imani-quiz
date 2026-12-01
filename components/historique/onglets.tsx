"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";

/**
 * Les onglets de l'Historique — la maquette A, retenue par Pierre le
 * 30 octobre 2026 : des pilules sous le titre, chacune à sa couleur.
 *
 * Chaque onglet est une adresse, et non un état de la page : le retour du
 * navigateur, un lien direct ou un marque-page mènent au bon onglet, et les
 * anciennes adresses — /statistiques, /erreurs — y renvoient (next.config.ts).
 *
 * LB et RB passent d'un onglet à l'autre, comme dans l'atelier des figures —
 * sans que leurs touches soient dessinées : Pierre les voulait absentes.
 *
 * Questions porte une pastille, le nombre d'erreurs encore à revoir
 * (`aRevoir`, components/historique/pastille-a-revoir.tsx) ; les autres
 * onglets n'ont pas de nombre.
 */
export const ONGLETS = [
  { href: "/historique", id: "parties", teinte: "var(--candy-gold)" },
  { href: "/historique/statistiques", id: "statistiques", teinte: "var(--candy-p1)" },
  // Mes erreurs, devenu un filtre des questions rencontrées le 1er novembre 2026.
  { href: "/historique/questions", id: "questions", teinte: "var(--candy-lose)" },
  // L'album d'autocollants, le 30 octobre 2026 : ce que le projecteur a collé, gardé.
  { href: "/historique/album", id: "album", teinte: "var(--candy-win)" },
] as const;

export function OngletsDeLHistorique({ aRevoir }: { aRevoir?: ReactNode }) {
  const t = useT().collection.historique;
  const pathname = usePathname();
  const router = useRouter();
  const actif = ONGLETS.findIndex((o) => o.href === pathname);

  useEffect(() => {
    const aller = (pas: 1 | -1) => () => {
      // Une fenêtre ouverte — la pause — garde ses gâchettes pour elle. Le
      // sélecteur s'écrit sans guillemets doubles : lib/a11y/modales.test.ts
      // prend tout fichier qui les porte pour une fenêtre modale.
      if (document.querySelector("[aria-modal='true']")) return;
      const suivant = ONGLETS[(Math.max(0, actif) + pas + ONGLETS.length) % ONGLETS.length];
      router.push(suivant.href);
    };
    const precedent = aller(-1);
    const suivant = aller(1);
    window.addEventListener("duel:lb", precedent);
    window.addEventListener("duel:rb", suivant);
    return () => {
      window.removeEventListener("duel:lb", precedent);
      window.removeEventListener("duel:rb", suivant);
    };
  }, [actif, router]);

  return (
    <nav aria-label={t.navigation} className="w-full sm:w-auto sm:self-start">
      {/* Sur un téléphone, quatre onglets et la pastille débordaient : la bande
          défile plutôt que de couper le dernier. */}
      <ul className="flex gap-1.5 overflow-x-auto rounded-full border-[3px] border-foreground/15 bg-card/60 p-1.5 [scrollbar-width:none]">
        {ONGLETS.map((o, i) => (
          <li key={o.href} className="flex-1 sm:flex-none">
            <Link
              href={o.href}
              aria-current={i === actif ? "page" : undefined}
              className="group flex h-11 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-[calc(0.82rem*var(--echelle-texte,1))] font-black transition-colors sm:px-5 sm:text-base"
              style={i === actif ? { background: o.teinte, color: "var(--candy-ink)" } : { color: "var(--muted-foreground)" }}
            >
              {t.onglets[o.id]}
              {o.href === "/historique/questions" && aRevoir}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
