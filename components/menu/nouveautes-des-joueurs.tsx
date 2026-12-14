"use client";

import { useEffect } from "react";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { texteDuJournal } from "@/lib/changelog-texte";
import { LOCALE_INTL } from "@/lib/i18n/langues";
import { DERNIERES_NOUVEAUTES, ICONE_DE_SORTE, NOUVEAUTES } from "@/lib/nouveautes";
import { marquerJournalVu } from "@/lib/settings";

/**
 * Les Nouveautés des joueurs (lib/nouveautes.ts) : un jour, ce qui a changé,
 * une ligne par changement. Composant de navigateur pour une seule raison :
 * ouvrir l'écran éteint la pastille du menu.
 */
export function NouveautesDesJoueurs() {
  const langue = useLangue();
  const t = useT().pages.nouveautes;
  useEffect(() => marquerJournalVu(DERNIERES_NOUVEAUTES), []);

  return (
    <div className="flex flex-col gap-6">
      {NOUVEAUTES.map((jour) => (
        <section key={jour.date} className="candy-card p-7">
          <h2 className="mb-4 text-xl font-black">
            <time dateTime={jour.date}>
              {new Date(`${jour.date}T12:00:00Z`).toLocaleDateString(LOCALE_INTL[langue], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
            </time>
          </h2>
          <ul className="flex flex-col gap-3">
            {jour.nouveautes.map((n) => (
              <li key={n.fr} className="flex gap-3 text-base leading-relaxed">
                <span role="img" aria-label={t.sortes[n.sorte]} className="shrink-0">
                  {ICONE_DE_SORTE[n.sorte]}
                </span>
                <span className="min-w-0">{texteDuJournal(n[langue])}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
