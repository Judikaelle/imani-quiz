import type { Metadata } from "next";
import { ViewTransition } from "react";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { MENTIONS } from "@/lib/legal/mentions";
import { alternatesDe } from "@/lib/seo/public";
import { navTransition } from "@/lib/nav/transition";

/** Mentions légales et confidentialité — le texte vit dans lib/legal/mentions.ts. */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: t.nav.titres.mentionsLegales, description: t.meta.pages.mentionsLegales, alternates: alternatesDe("/mentions-legales", langue) };
}

export default async function MentionsLegalesPage() {
  const m = MENTIONS[await langueDeLaRequete()];
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-3xl px-10 py-10" data-clavier-lecture="">
        <div className="mb-8 flex flex-col gap-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            {m.titre}
          </h1>
          <p className="text-sm text-muted-foreground">{m.accroche}</p>
        </div>
        <div className="flex flex-col gap-4">
          {m.sections.map((s) => (
            <section key={s.titre} className="candy-card flex flex-col gap-2 p-6">
              <h2 className="text-lg font-black">{s.titre}</h2>
              {s.paragraphes.map((p) => (
                <p key={p} className="text-sm leading-relaxed text-muted-foreground">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">{m.misAJour}</p>
      </div>
    </ViewTransition>
  );
}
