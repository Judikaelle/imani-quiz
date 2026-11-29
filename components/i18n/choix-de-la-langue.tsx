"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { ecrireLangue } from "@/lib/i18n/changer";
import { LANGUES, NOMS_DES_LANGUES } from "@/lib/i18n/langues";

/**
 * Le choix de la langue : chaque langue s'écrit dans la sienne, la courante est
 * marquée. On écrit le cookie, puis on redemande la page au serveur — qui la
 * rend dans la nouvelle langue sans quitter l'écran ni perdre la partie.
 * `compact` : sans carte ni explication, pour l'écran de connexion.
 */
export function ChoixDeLaLangue({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const langue = useLangue();
  const t = useT();
  const id = useId();

  const boutons = (
    <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
      {LANGUES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => {
            ecrireLangue(l);
            router.refresh();
          }}
          aria-pressed={langue === l}
          className={compact ? "candy-btn px-3 py-1.5 text-xs" : "candy-btn px-5 py-2.5 text-sm"}
          style={
            langue === l
              ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
              : { background: "var(--card)", borderColor: "var(--border)" }
          }
        >
          {NOMS_DES_LANGUES[l]}
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span id={id} className="sr-only">
          {t.langue.titre}
        </span>
        {boutons}
      </div>
    );
  }
  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black" id={id}>
        {t.langue.titre}
      </p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{t.langue.aide}</p>
      {boutons}
    </div>
  );
}
