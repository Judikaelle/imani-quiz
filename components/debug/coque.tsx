import Link from "next/link";
import type { ReactNode } from "react";
import { lienDOnglet, lienDuContenu } from "@/lib/debug/onglets";
import { playerName } from "@/lib/duel/display";
import { ADRESSE_DU_SITE, HOTE_D_ADMINISTRATION, HOTE_DE_PREPROD } from "@/lib/seo/public";

/**
 * Le cadre de l'administration (/debug) : une barre latérale fixe — la
 * marque, l'environnement, les sections, le compte — et la vue à côté.
 * D'après la maquette validée par Pierre le 14 décembre 2026 ; les couleurs
 * vivent dans `.admin` (app/globals.css).
 *
 * Rien du jeu ne s'y pose : la barre système, la signature, « Un retour ? » et
 * le menu de pause se retirent d'eux-mêmes sur /debug (`estAdministration`,
 * lib/nav/routes.ts), et la page ne monte plus le décor.
 */

/** Les entrées du menu ; « questions » et « astuces » sont deux vues de l'onglet Contenu. */
export type EntreeActive = "tableau" | "boite" | "erreurs" | "joueurs" | "questions" | "astuces" | "journal" | "outils";

const trace = (d: string, extra?: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" className="size-4 flex-none">
    <path d={d} />
    {extra}
  </svg>
);

const ICONES: Record<EntreeActive, ReactNode> = {
  tableau: trace("M3 12l9-8 9 8M5 10v10h14V10"),
  boite: trace("M4 4h16v12H8l-4 4z"),
  erreurs: trace("M12 9v4m0 4h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"),
  joueurs: trace("M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M21.5 20a6.5 6.5 0 00-4-6", <circle cx="9" cy="8" r="3.5" />),
  questions: trace("M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5"),
  astuces: trace("M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"),
  journal: trace("M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4"),
  outils: trace("M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"),
};

const GROUPES: { titre: string | null; entrees: { id: EntreeActive; label: string; href: string }[] }[] = [
  {
    titre: null,
    entrees: [
      { id: "tableau", label: "Tableau de bord", href: lienDOnglet("tableau") },
      { id: "boite", label: "À traiter", href: lienDOnglet("boite") },
      { id: "erreurs", label: "Erreurs", href: lienDOnglet("erreurs") },
    ],
  },
  {
    titre: "Le jeu",
    entrees: [
      { id: "joueurs", label: "Joueurs et parties", href: lienDOnglet("joueurs") },
      { id: "questions", label: "Questions", href: lienDuContenu("corpus") },
      { id: "astuces", label: "Astuces et dessins", href: lienDuContenu("astuces") },
    ],
  },
  {
    titre: "L’équipe",
    entrees: [
      { id: "journal", label: "Journal", href: lienDOnglet("journal") },
      { id: "outils", label: "Outils", href: lienDOnglet("outils") },
    ],
  },
];

/** Où l'on est : la production, la préproduction, ou ni l'une ni l'autre (en local). */
function environnement(hote: string): "production" | "preprod" | null {
  const nom = hote.replace(/:\d+$/, "").toLowerCase();
  return nom === HOTE_D_ADMINISTRATION ? "production" : nom === HOTE_DE_PREPROD ? "preprod" : null;
}

export function Coque({
  actif,
  hote,
  chemin,
  aTraiter,
  pannes,
  username,
  children,
}: {
  actif: EntreeActive;
  /** L'hôte de la requête, pour savoir quel environnement est enfoncé. */
  hote: string;
  /** /debug et ses paramètres : l'autre environnement s'ouvre sur la même vue. */
  chemin: string;
  aTraiter: number;
  /** Les pannes du serveur des dernières 24 heures. */
  pannes: number;
  username: string;
  children: ReactNode;
}) {
  const ici = environnement(hote);
  const nom = playerName(username);
  return (
    <div className="admin grid min-h-dvh w-full grid-cols-[232px_minmax(0,1fr)] max-[820px]:grid-cols-1">
      <aside className="sticky top-0 flex h-dvh flex-col gap-[22px] border-r border-(--trait) px-3.5 py-5 max-[820px]:static max-[820px]:h-auto max-[820px]:border-r-0 max-[820px]:border-b">
        <div className="flex items-baseline gap-2 px-2">
          <b className="font-display text-[30px] leading-[.8] font-normal tracking-[.5px] text-(--or)">Imani</b>
          <span className="text-xs text-(--pale)">administration</span>
        </div>

        <div role="group" aria-label="Environnement" className="grid grid-cols-2 gap-[3px] rounded-[10px] border border-(--trait) bg-(--plan) p-[3px]">
          {(
            [
              ["production", "Production", HOTE_D_ADMINISTRATION],
              ["preprod", "Préprod", HOTE_DE_PREPROD],
            ] as const
          ).map(([id, label, h]) => (
            <a
              key={id}
              href={`https://${h}${chemin}`}
              aria-current={ici === id ? "true" : undefined}
              className="rounded-[7px] py-1.5 text-center text-[12.5px] text-(--doux) hover:text-(--texte) aria-[current=true]:bg-(--plan-2) aria-[current=true]:text-(--texte) aria-[current=true]:shadow-[inset_0_0_0_1px_var(--trait)]"
            >
              {label}
            </a>
          ))}
        </div>

        <nav aria-label="Sections du debug" className="flex flex-col">
          {GROUPES.map((g) => (
            <div key={g.titre ?? "accueil"}>
              {g.titre && <div className="px-2.5 pt-3.5 pb-1.5 text-xs text-(--pale)">{g.titre}</div>}
              <ul className="flex flex-col gap-0.5">
                {g.entrees.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={e.href}
                      aria-current={actif === e.id ? "page" : undefined}
                      className="group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-(--doux) hover:bg-(--plan) hover:text-(--texte) aria-[current=page]:bg-(--plan-2) aria-[current=page]:text-(--texte) [&[aria-current=page]_svg]:text-(--violet)"
                    >
                      {ICONES[e.id]}
                      {e.label}
                      {e.id === "boite" && aTraiter > 0 && (
                        <span aria-label={`${aTraiter} à traiter`} className="ml-auto rounded-full bg-[rgba(255,198,61,.14)] px-[7px] py-px text-xs font-semibold text-(--or)">
                          {aTraiter}
                        </span>
                      )}
                      {e.id === "erreurs" && pannes > 0 && (
                        <span
                          aria-label={`${pannes} pannes du serveur en 24 heures`}
                          className="ml-auto rounded-full bg-[rgba(255,90,99,.16)] px-[7px] py-px text-xs font-semibold text-(--rouge)"
                        >
                          {pannes}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-auto flex items-center gap-2.5 border-t border-(--trait) p-2.5 text-[13px] text-(--doux)">
          <i
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-full bg-linear-135 from-(--violet) to-(--rose) text-xs font-bold text-white not-italic"
          >
            {nom.charAt(0).toUpperCase()}
          </i>
          {nom}
          {/* L'administration ne sert pas le jeu : on l'ouvre sur son adresse publique. */}
          <Link href={ici === "production" ? ADRESSE_DU_SITE : "/"} className="ml-auto text-xs text-(--pale) hover:text-(--texte)">
            {ici === "production" ? "Ouvrir le jeu" : "Retour au jeu"}
          </Link>
        </div>
      </aside>

      <div className="w-full max-w-[1320px] min-w-0 px-9 pt-7 pb-12 max-[820px]:p-5">{children}</div>
    </div>
  );
}

/** L'en-tête d'une vue : un titre en phrase, une ligne d'explication, et ses gestes à droite. */
export function EnTete({ titre, children, actions }: { titre: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-[26px] flex items-start justify-between gap-6 max-[820px]:flex-col">
      <div className="min-w-0">
        <h1 className="m-0 text-[26px] font-semibold tracking-[-.01em]">{titre}</h1>
        {children && <p className="mt-1.5 text-(--doux)">{children}</p>}
      </div>
      {actions && <div className="flex flex-none gap-2">{actions}</div>}
    </div>
  );
}

/** Un plan : un en-tête (titre, compte, lien à droite) et son contenu. */
export function Bloc({
  titre,
  nb,
  lien,
  entete,
  children,
  className = "",
  ...rest
}: {
  titre: string;
  nb?: ReactNode;
  lien?: { href: string; label: string };
  /** Ce qui se glisse dans l'en-tête, après le compte : des filtres, une légende. */
  entete?: ReactNode;
  children: ReactNode;
  className?: string;
} & Record<`data-${string}`, string>) {
  return (
    <section className={`min-w-0 rounded-[14px] border border-(--trait) bg-(--plan) ${className}`} {...rest}>
      <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-(--trait) px-[18px] py-3.5">
        <h2 className="m-0 text-[15px] font-semibold">{titre}</h2>
        {nb != null && <span className="text-[13px] text-(--pale)">{nb}</span>}
        {entete}
        {lien && (
          <Link href={lien.href} className="ml-auto text-[13px] text-(--violet) hover:underline">
            {lien.label}
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

/** Les deux tailles de bouton de la maquette. */
export const BOUTON =
  "inline-flex items-center gap-2 rounded-lg border border-(--trait) bg-(--plan) px-3 py-2 text-[13px] text-(--texte) hover:bg-(--plan-2) disabled:opacity-60";
export const BOUTON_PLEIN =
  "inline-flex items-center gap-2 rounded-lg border border-(--violet) bg-(--violet) px-3 py-2 text-[13px] font-semibold text-[#160b28] hover:brightness-110";
export const PETIT_BOUTON =
  "rounded-[7px] border border-(--trait) bg-(--plan-2) px-[9px] py-[5px] text-[12.5px] whitespace-nowrap hover:border-(--violet) disabled:opacity-60";

/** Des onglets en pastilles — les vues d'un écran, en liens. */
export function Pastilles({ label, items }: { label: string; items: { href: string; label: ReactNode; actif: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-5 flex flex-wrap gap-1">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.actif ? "page" : undefined}
          className="rounded-full px-3 py-1 text-[13px] text-(--doux) hover:text-(--texte) aria-[current=page]:bg-(--plan-2) aria-[current=page]:text-(--texte) aria-[current=page]:shadow-[inset_0_0_0_1px_var(--trait)]"
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
