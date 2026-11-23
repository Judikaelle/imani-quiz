"use client";

import { DateLocale } from "@/components/ui/date-locale";
import { useTransition } from "react";
import { viderErreursAction } from "@/app/debug/actions";
import type { ErreurJournalisee } from "@/lib/erreurs/journal";

/**
 * Les dernières erreurs rencontrées, toutes machines confondues.
 *
 * Elles n'existaient que dans le journal de l'hébergeur, ce qui suppose d'aller
 * le consulter — donc de savoir qu'il s'est passé quelque chose. Ici, un coup
 * d'œil suffit à répondre à « ça a planté chez Tony hier soir ».
 *
 * La pile est repliée : c'est la ligne qui compte, la pile ne sert qu'une fois
 * qu'on a décidé de creuser.
 */
export function JournalErreurs({ erreurs, total }: { erreurs: ErreurJournalisee[]; total: number }) {
  const [enCours, demarrer] = useTransition();

  if (erreurs.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Aucune erreur remontée. C&apos;est bon signe — et si ça ne l&apos;est pas, c&apos;est que le rapport lui-même
        ne part plus.
      </p>
    );
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <p className="text-sm text-muted-foreground">
          {total} au journal, les {erreurs.length} plus récentes ci-dessous.
        </p>
        <button
          type="button"
          disabled={enCours}
          onClick={() => demarrer(async () => void (await viderErreursAction()))}
          className="candy-btn bg-card px-3 py-1.5 text-xs disabled:opacity-50"
        >
          {enCours ? "…" : "Vider le journal"}
        </button>
      </div>

      <ul className="flex flex-col gap-1.5">
        {erreurs.map((e) => (
          <li key={e.id} className="candy-panel px-4 py-2.5 text-sm">
            <details>
              <summary className="cursor-pointer list-none">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-black" style={{ color: "var(--candy-lose-texte)" }}>
                    {e.ou}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{e.message}</span>
                  <span className="font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
                    {e.username} · <DateLocale ms={e.createdAt.getTime()} options={{ dateStyle: "short", timeStyle: "medium" }} />
                  </span>
                </span>
              </summary>
              <div className="mt-2 flex flex-col gap-1 border-t-2 border-border pt-2 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
                {e.digest && <p>réf. {e.digest}</p>}
                {e.agent && <p className="truncate">{e.agent}</p>}
                {e.pile && <pre className="overflow-x-auto whitespace-pre-wrap break-words">{e.pile}</pre>}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
