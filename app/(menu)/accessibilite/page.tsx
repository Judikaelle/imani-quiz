import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { enTexte } from "@/lib/apparence";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { alternatesDe } from "@/lib/seo/public";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";

/**
 * Tout ce que le jeu fait pour l'accessibilité, sur une page.
 *
 * Les réglages vivent dans Options › Accessibilité ; cette page dit le reste
 * — ce qui marche sans réglage, comme le lecteur d'écran ou la manette — à
 * qui se demande, avant de jouer, si le jeu est jouable pour soi. Elle
 * servira aussi à la fiche Steam, dont les étiquettes d'accessibilité
 * demandent de savoir précisément ce qui est fait.
 *
 * N'y écrire que ce qui est vrai aujourd'hui : une promesse d'accessibilité
 * qu'on ne tient pas coûte plus cher qu'une absence.
 */
const SECTIONS = [
  { id: "lire", icone: "👓", ton: "var(--candy-gold)" },
  { id: "rythme", icone: "⏳", ton: "var(--candy-p1)" },
  { id: "mouvement", icone: "🐢", ton: "var(--candy-win)" },
  { id: "commandes", icone: "🎮", ton: "var(--candy-magic)" },
  { id: "ecoute", icone: "🔊", ton: "var(--candy-p2)" },
  { id: "tous", icone: "🌈", ton: "var(--candy-gold)" },
] as const;

/** Une page publique : son titre, sa description et ses deux versions (lib/seo/public.ts). */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: t.nav.titres.accessibilite, description: t.meta.pages.accessibilite, alternates: alternatesDe("/accessibilite", langue) };
}

export default async function AccessibilitePage() {
  const t = (await traductions()).pages.accessibilite;
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10" data-clavier-lecture="">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            {t.titre}
          </h1>
          <p className="text-sm text-muted-foreground">{t.accroche}</p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((s, i) => (
            <section key={s.id} className="ui-arrivee candy-card flex flex-col gap-3 p-6" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="text-4xl leading-none" aria-hidden="true">
                {s.icone}
              </span>
              <h2 className="text-lg font-black" style={{ color: enTexte(s.ton) }}>
                {t.sections[s.id].titre}
              </h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
                {t.sections[s.id].points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <Link
          href="/options"
          transitionTypes={[NAV_FORWARD]}
          className="candy-btn mb-8 inline-block px-6 py-3 text-sm"
          style={{ background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }}
        >
          {t.options}
        </Link>

        {/* La licence de Luciole demande de citer ses auteurs (CC BY 4.0). */}
        <p className="text-xs text-muted-foreground">
          {t.luciole.intro}{" "}
          <a href={t.luciole.lienDeLicence} target="_blank" rel="noopener noreferrer" className="underline">
            {t.luciole.licence}
          </a>
          .
        </p>
      </div>
    </ViewTransition>
  );
}
